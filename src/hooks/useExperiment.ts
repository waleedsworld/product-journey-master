import { useCallback, useMemo, useRef, useEffect } from "react";
import {
  getAssignment,
  trackConversion as trackConversionEvent,
  trackExposure,
  type ExperimentConfig,
} from "@/lib/abTesting";

export type UseExperimentResult<TValue = unknown> = {
  /** The assigned variant id (e.g. "control" | "treatment"). */
  variant: string;
  /** Optional payload declared on the assigned variant. */
  value: TValue | undefined;
  /** Whether the visitor entered the experiment sample (vs. held-out control). */
  inSample: boolean;
  /** Convenience predicate: `isVariant("treatment")`. */
  isVariant: (id: string) => boolean;
  /** Fire a conversion event for this experiment's active variant. */
  trackConversion: (
    goal: string,
    options?: { value?: number; metadata?: Record<string, unknown> },
  ) => void;
};

/**
 * React hook that resolves a stable variant for the current visitor and fires a
 * single exposure event on mount. Assignment is deterministic and persisted, so
 * re-renders and reloads keep the same variant.
 *
 * @example
 *   const cta = useExperiment({
 *     id: "hero_cta_copy",
 *     variants: [
 *       { id: "control", value: "Get started" },
 *       { id: "treatment", value: "Start free trial" },
 *     ],
 *   });
 *   return <Button onClick={() => cta.trackConversion("cta_click")}>{cta.value}</Button>;
 */
export function useExperiment<TValue = unknown>(
  config: ExperimentConfig<TValue>,
): UseExperimentResult<TValue> {
  // Resolve assignment once per config identity. Weights/variants rarely change
  // at runtime; keying on id keeps the result referentially stable.
  const assignment = useMemo(
    () => getAssignment(config),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [config.id],
  );

  const exposedFor = useRef<string | null>(null);

  useEffect(() => {
    // Emit exactly one exposure per experiment per mount lifecycle.
    if (exposedFor.current === config.id) return;
    exposedFor.current = config.id;
    trackExposure(config.id, assignment.variant.id, {
      inSample: assignment.inSample,
    });
  }, [config.id, assignment.variant.id, assignment.inSample]);

  const trackConversion = useCallback(
    (goal: string, options?: { value?: number; metadata?: Record<string, unknown> }) => {
      trackConversionEvent(config.id, assignment.variant.id, goal, options);
    },
    [config.id, assignment.variant.id],
  );

  return {
    variant: assignment.variant.id,
    value: assignment.variant.value,
    inSample: assignment.inSample,
    isVariant: (id: string) => assignment.variant.id === id,
    trackConversion,
  };
}
