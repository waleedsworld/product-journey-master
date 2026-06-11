/**
 * Lightweight, dependency-free A/B testing harness.
 *
 * Responsibilities:
 *  - Assign a stable variant per visitor for a named experiment (deterministic,
 *    weight-aware bucketing so the same visitor always sees the same variant).
 *  - Persist assignments in localStorage so a variant survives reloads.
 *  - Emit `exposure` and `conversion` events to a pluggable sink, so the host
 *    app can forward them to its own analytics pipeline (Supabase, etc.).
 *
 * No external dependencies are used. The module is SSR/no-window safe: when
 * `localStorage` is unavailable it falls back to an in-memory store.
 */

export type ExperimentVariant<TValue = unknown> = {
  /** Stable identifier for the variant, e.g. "control" or "treatment". */
  id: string;
  /**
   * Relative sampling weight. Defaults to 1 (equal split). A variant with
   * weight 3 is three times as likely to be assigned as one with weight 1.
   */
  weight?: number;
  /** Optional payload returned to the caller when this variant is active. */
  value?: TValue;
};

export type ExperimentConfig<TValue = unknown> = {
  /** Unique, stable experiment key. Used for storage and event tagging. */
  id: string;
  /** At least one variant. The first variant is treated as the control. */
  variants: ExperimentVariant<TValue>[];
  /**
   * Fraction of visitors (0..1) that enter the experiment at all. Visitors
   * outside the sample are assigned the control and flagged `inSample: false`.
   * Defaults to 1 (everyone is sampled).
   */
  traffic?: number;
};

export type ABEventType = "exposure" | "conversion";

export type ABEvent = {
  type: ABEventType;
  experimentId: string;
  variantId: string;
  /** Stable per-visitor unit id used for bucketing. */
  unitId: string;
  /** Present on conversion events. */
  goal?: string;
  /** Arbitrary numeric value attached to a conversion (revenue, count, ...). */
  value?: number;
  /** Free-form context supplied by the caller. */
  metadata?: Record<string, unknown>;
  timestamp: string;
};

export type ABEventSink = (event: ABEvent) => void;

type Assignment = {
  variantId: string;
  inSample: boolean;
};

const UNIT_ID_KEY = "ab_unit_id";
const ASSIGNMENT_PREFIX = "ab_assign:";

/** In-memory fallback used when localStorage is not available. */
const memoryStore = new Map<string, string>();

function safeGet(key: string): string | null {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      return window.localStorage.getItem(key);
    }
  } catch {
    /* access denied (private mode / SSR) — fall through */
  }
  return memoryStore.has(key) ? (memoryStore.get(key) as string) : null;
}

function safeSet(key: string, value: string): void {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(key, value);
      return;
    }
  } catch {
    /* access denied — fall through to memory */
  }
  memoryStore.set(key, value);
}

function generateId(): string {
  try {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
      return crypto.randomUUID();
    }
  } catch {
    /* ignore and fall back */
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Returns the stable per-visitor unit id, creating and persisting one on first
 * use. Bucketing is keyed off this value so a visitor keeps their variant.
 */
export function getUnitId(): string {
  let id = safeGet(UNIT_ID_KEY);
  if (!id) {
    id = generateId();
    safeSet(UNIT_ID_KEY, id);
  }
  return id;
}

/**
 * Deterministic 32-bit FNV-1a hash → float in [0, 1). Pure function: identical
 * inputs always yield the same bucket, which is what makes assignment sticky
 * across devices when the same unit id is used.
 */
function hashToUnit(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    // 32-bit FNV prime multiply via shifts to stay in integer range.
    hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
  }
  // Force to unsigned 32-bit then normalise.
  return (hash >>> 0) / 0x100000000;
}

function pickVariant<TValue>(
  config: ExperimentConfig<TValue>,
  unitId: string,
): Assignment {
  const variants = config.variants;
  if (!variants || variants.length === 0) {
    throw new Error(`Experiment "${config.id}" must declare at least one variant`);
  }

  const traffic = clamp01(config.traffic ?? 1);
  // Independent hash streams for the sampling gate and the variant split so
  // changing traffic does not reshuffle which variant a sampled user sees.
  const sampleRoll = hashToUnit(`${config.id}:${unitId}:sample`);
  if (sampleRoll >= traffic) {
    return { variantId: variants[0].id, inSample: false };
  }

  const totalWeight = variants.reduce((sum, v) => sum + normaliseWeight(v.weight), 0);
  const target = hashToUnit(`${config.id}:${unitId}:variant`) * totalWeight;

  let cumulative = 0;
  for (const variant of variants) {
    cumulative += normaliseWeight(variant.weight);
    if (target < cumulative) {
      return { variantId: variant.id, inSample: true };
    }
  }
  // Floating-point guard: fall back to the last variant.
  return { variantId: variants[variants.length - 1].id, inSample: true };
}

function normaliseWeight(weight: number | undefined): number {
  if (weight === undefined || !Number.isFinite(weight) || weight < 0) return 1;
  return weight;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(1, Math.max(0, value));
}

/**
 * Resolves the variant for the current visitor. The assignment is cached in
 * localStorage keyed by experiment id, so it is stable across reloads even if
 * the config's weights later change.
 */
export function getAssignment<TValue = unknown>(
  config: ExperimentConfig<TValue>,
): { variant: ExperimentVariant<TValue>; inSample: boolean; unitId: string } {
  const unitId = getUnitId();
  const storageKey = `${ASSIGNMENT_PREFIX}${config.id}`;

  let variantId: string | null = null;
  let inSample = true;

  const stored = safeGet(storageKey);
  if (stored) {
    try {
      const parsed = JSON.parse(stored) as Assignment;
      // Honour a stored assignment only if the variant still exists.
      if (config.variants.some((v) => v.id === parsed.variantId)) {
        variantId = parsed.variantId;
        inSample = parsed.inSample;
      }
    } catch {
      /* corrupt entry — reassign below */
    }
  }

  if (!variantId) {
    const assignment = pickVariant(config, unitId);
    variantId = assignment.variantId;
    inSample = assignment.inSample;
    safeSet(storageKey, JSON.stringify(assignment));
  }

  const variant =
    config.variants.find((v) => v.id === variantId) ?? config.variants[0];
  return { variant, inSample, unitId };
}

let eventSink: ABEventSink | null = null;

/**
 * Registers the sink that receives exposure/conversion events. Call once during
 * app bootstrap to forward events into your analytics backend. When no sink is
 * configured, events are dispatched as a `window` CustomEvent named
 * `ab:event` so listeners can still observe them without tight coupling.
 */
export function configureABTesting(options: { onEvent: ABEventSink }): void {
  eventSink = options.onEvent;
}

/** Clears the registered sink. Primarily useful in tests. */
export function resetABTesting(): void {
  eventSink = null;
}

function emit(event: ABEvent): void {
  if (eventSink) {
    try {
      eventSink(event);
    } catch (error) {
      console.error("[abTesting] event sink threw:", error);
    }
    return;
  }
  try {
    if (typeof window !== "undefined" && typeof CustomEvent === "function") {
      window.dispatchEvent(new CustomEvent<ABEvent>("ab:event", { detail: event }));
    }
  } catch {
    /* non-browser environment — nothing to dispatch to */
  }
}

/** Records that the visitor was exposed to a given variant. */
export function trackExposure(
  experimentId: string,
  variantId: string,
  metadata?: Record<string, unknown>,
): void {
  emit({
    type: "exposure",
    experimentId,
    variantId,
    unitId: getUnitId(),
    metadata,
    timestamp: new Date().toISOString(),
  });
}

/** Records a conversion / goal completion for a given variant. */
export function trackConversion(
  experimentId: string,
  variantId: string,
  goal: string,
  options?: { value?: number; metadata?: Record<string, unknown> },
): void {
  emit({
    type: "conversion",
    experimentId,
    variantId,
    unitId: getUnitId(),
    goal,
    value: options?.value,
    metadata: options?.metadata,
    timestamp: new Date().toISOString(),
  });
}
