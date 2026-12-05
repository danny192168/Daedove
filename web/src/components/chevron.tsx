import type { SVGProps } from "react";

export function Chevron(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 10 10"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      width="10"
      height="10"
      aria-hidden
      {...props}
    >
      <path d="M2.35 5l3 3 3-3" />
    </svg>
  );
}
