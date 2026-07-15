# A/B testing harness

A small, dependency-free harness for running experiments in the app. It assigns
each visitor a stable variant and emits exposure/conversion events you can
forward to any analytics backend.

## Concepts

- **Unit id** — a random, persistent per-visitor id stored in `localStorage`
  (`ab_unit_id`). Bucketing is keyed off it, so a visitor keeps their variant.
- **Deterministic bucketing** — assignment uses an FNV-1a hash of
  `experimentId + unitId`, so the split is stable and reproducible without a
  server round-trip. Assignments are cached under `ab_assign:<id>`.
- **Weights & traffic** — variants may declare relative `weight`s; an experiment
  may sample only a fraction of visitors via `traffic` (0..1). Held-out visitors
  get the control with `inSample: false`.

## Using the hook

```tsx
import { useExperiment } from "@/hooks/useExperiment";

function Hero() {
  const cta = useExperiment({
    id: "hero_cta_copy",
    variants: [
      { id: "control", value: "Get started" },
      { id: "treatment", value: "Start free trial", weight: 1 },
    ],
  });

  return (
    <button onClick={() => cta.trackConversion("cta_click")}>
      {cta.value}
    </button>
  );
}
```

The hook fires a single `exposure` event on mount and exposes:

- `variant` — assigned variant id
- `value` — the variant's payload
- `inSample` — whether the visitor is in the experiment sample
- `isVariant(id)` — convenience predicate
- `trackConversion(goal, { value?, metadata? })` — record a goal completion

## Forwarding events

Register a sink once during bootstrap (see `src/App.tsx`):

```ts
import { configureABTesting } from "@/lib/abTesting";

configureABTesting({
  onEvent: (event) => {
    // forward to Supabase / your analytics table
  },
});
```

When no sink is registered, events are dispatched as a `window` `CustomEvent`
named `ab:event`, so listeners can observe them without tight coupling:

```ts
window.addEventListener("ab:event", (e) => console.log((e as CustomEvent).detail));
```

## Files

- `src/lib/abTesting.ts` — assignment, persistence, and event emission
- `src/hooks/useExperiment.ts` — React hook wrapper
