"use client";

import { useId } from "react";

import { BEAK, BODY, EYE, FILL, VIEWBOX, WING, placement } from "../../../brand/dove.mjs";

type DoveProps = {
  size?: number;
  className?: string;
  /** How much of the square the bird occupies. Defaults to the splash framing. */
  fill?: number;
  /** Draw the beak in the accent. */
  beak?: boolean;
  /** Accessible label. When omitted the mark is treated as decoration. */
  title?: string;
};

/**
 * The Daedove dove, drawn from the same geometry as the launcher icon and the
 * in-app mark (`brand/dove.mjs`). The eye is a real cut-out so the glyph sits
 * on any background.
 */
export function Dove({
  size = 32,
  className,
  fill = FILL.glyph,
  beak = true,
  title,
}: DoveProps) {
  const raw = useId();
  const maskId = `dove${raw.replace(/[^a-zA-Z0-9]/g, "")}`;
  const { transform } = placement(fill, VIEWBOX);

  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox={`0 0 ${VIEWBOX} ${VIEWBOX}`}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x={-2000} y={-2000} width={6144} height={6144}>
          <rect x={-2000} y={-2000} width={6144} height={6144} fill="#fff" />
          <circle cx={EYE.cx} cy={EYE.cy} r={EYE.r} fill="#000" />
        </mask>
      </defs>
      <g transform={transform}>
        <g mask={`url(#${maskId})`}>
          <path d={BODY} fill="currentColor" />
          <path d={WING} fill="currentColor" />
          {beak ? <path d={BEAK} fill="var(--accent)" /> : null}
        </g>
      </g>
    </svg>
  );
}
