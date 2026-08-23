import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

type SamsaraAnchorVariant = "ambient" | "auth" | "mobile" | "page" | "sidebar";

type SamsaraAnchorProps = {
  className?: string;
  opacity?: number;
  size?: number;
  variant?: SamsaraAnchorVariant;
};

export function SamsaraAnchor({
  className,
  opacity,
  size,
  variant = "page",
}: SamsaraAnchorProps) {
  const style = {
    ...(opacity === undefined ? {} : { "--samsara-anchor-opacity": opacity }),
    ...(size === undefined
      ? {}
      : {
          "--samsara-anchor-size": `${size}px`,
        }),
  } as CSSProperties;

  return (
    <span
      aria-hidden="true"
      className={cn("samsara-anchor", `samsara-anchor-${variant}`, className)}
      style={style}
    >
      <svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <g className="samsara-anchor-orbit samsara-anchor-orbit-outer">
          <circle cx="60" cy="60" r="52" />
          <path d="M21 67a41 41 0 0 1 71-28" />
          <circle className="samsara-anchor-node" cx="24" cy="22" r="2.2" />
          <circle className="samsara-anchor-node" cx="105" cy="60" r="1.8" />
        </g>
        <g className="samsara-anchor-orbit samsara-anchor-orbit-inner">
          <circle cx="60" cy="60" r="34" />
          <path d="M38 43a28 28 0 0 1 43 35" />
        </g>
        <circle className="samsara-anchor-core-ring" cx="60" cy="60" r="15" />
        <circle className="samsara-anchor-core" cx="60" cy="60" r="2.6" />
      </svg>
    </span>
  );
}
