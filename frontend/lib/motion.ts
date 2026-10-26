// Shared motion tokens for this project.
// Use these instead of inline arrays/numbers so timing stays consistent.

export const EASE = {
  /** Page-entry / initial mount (smooth, slightly linear-leaning ease-out). */
  out: [0.22, 0.61, 0.36, 1] as const,
  /** WhileInView reveals (snappier ease-out-quart). */
  reveal: [0.22, 1, 0.36, 1] as const,
} as const;

export const DURATION = {
  /** Micro-interactions: hover, rotate, color shift. */
  fast: 0.22,
  /** Page-entry / initial mounts. */
  base: 0.32,
  /** WhileInView content reveals. */
  slow: 0.45,
} as const;

/** Standard fade-in-up transition used by hero / page entries. */
export const HERO_TRANSITION = {
  duration: DURATION.base,
  ease: EASE.out,
} as const;

/** Standard whileInView reveal transition. */
export const REVEAL_TRANSITION = {
  duration: DURATION.slow,
  ease: EASE.reveal,
} as const;
