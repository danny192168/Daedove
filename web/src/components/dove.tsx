"use client";

import { useId } from "react";

const BODY =
  "M170 790 C240 776 310 742 372 686 C446 618 512 534 592 474 C652 428 716 400 780 392 C806 389 824 404 822 430 C819 458 796 476 770 482 C716 494 676 520 640 558 C598 602 566 656 522 700 C472 750 416 788 352 806 C300 820 250 812 214 792 Z";
const WING =
  "M470 672 C470 528 506 392 574 284 C604 232 642 194 690 166 C676 270 656 364 632 452 C606 560 552 642 470 672 Z";
const BEAK = "M778 394 L872 414 L780 440 Z";
const EYE = { cx: 752, cy: 420, r: 12 };

type DoveProps = {
  size?: number;
  className?: string;
  /** Render the bird in the current text color. Disable the beak for flat marks. */
  beak?: boolean;
  /** Accessible label. When omitted the mark is treated as decoration. */
  title?: string;
};

/**
 * The Daedove dove. One geometric mark, reused everywhere. The eye is a real
 * cut-out (a mask) so the glyph sits on any background.
 */
export function Dove({ size = 32, className, beak = true, title }: DoveProps) {
  const raw = useId();
  const maskId = `dove-${raw.replace(/:/g, "")}`;

  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 1024 1024"
      fill="none"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">
          <rect width="1024" height="1024" fill="#fff" />
          <circle cx={EYE.cx} cy={EYE.cy} r={EYE.r} fill="#000" />
        </mask>
      </defs>
      <g mask={`url(#${maskId})`}>
        <path d={BODY} fill="currentColor" />
        <path d={WING} fill="currentColor" />
        {beak ? <path d={BEAK} fill="var(--terracotta-bright, #e26d4a)" /> : null}
      </g>
    </svg>
  );
}
