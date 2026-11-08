import type { CSSProperties } from "react";
/** Sets the stagger index used by `[data-reveal]` and `.rise` (delay = index × 80–90 ms). */
export const stagger = (i: number) => ({ "--i": i }) as CSSProperties;
