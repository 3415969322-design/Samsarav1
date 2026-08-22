import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SamsaraCircle } from "@/components/ui/samsara-circle";

type SamsaraReturnSceneProps = {
  loginLabel: string;
  registerLabel: string;
};

const echoes = [
  { className: "trace", index: "01", label: "TRACE" },
  { className: "memory", index: "02", label: "MEMORY" },
  { className: "action", index: "03", label: "ACTION" },
  { className: "intelligence", index: "04", label: "INTELLIGENCE" },
];

export function SamsaraReturnScene({
  loginLabel,
  registerLabel,
}: SamsaraReturnSceneProps) {
  return (
    <section aria-labelledby="samsara-return-title" className="samsara-public-return">
      <div className="samsara-public-return-sticky">
        <div aria-hidden="true" className="samsara-public-return-grain" />

        <div className="samsara-public-return-frame">
          <p className="samsara-public-return-index">
            <span>06</span>
            <i />
            <span>THE CYCLE CONTINUES</span>
          </p>

          <div
            aria-label="Trace, memory, action, and intelligence returning to the Samsara Circle"
            className="samsara-public-return-field"
            role="img"
          >
            <svg
              aria-hidden="true"
              className="samsara-public-return-paths"
              preserveAspectRatio="none"
              viewBox="0 0 720 420"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path d="M 102 72 C 226 72 252 210 360 210" pathLength="1" />
              <path d="M 618 72 C 494 72 468 210 360 210" pathLength="1" />
              <path d="M 102 348 C 226 348 252 210 360 210" pathLength="1" />
              <path d="M 618 348 C 494 348 468 210 360 210" pathLength="1" />
            </svg>

            {echoes.map((echo) => (
              <span
                aria-hidden="true"
                className={`samsara-public-return-echo samsara-public-return-echo-${echo.className}`}
                key={echo.label}
              >
                <small>{echo.index}</small>
                {echo.label}
              </span>
            ))}

            <div aria-hidden="true" className="samsara-public-return-circle">
              <SamsaraCircle />
            </div>
          </div>

          <div className="samsara-public-return-copy">
            <h2 id="samsara-return-title">
              Everything returns
              <span>to you.</span>
            </h2>
            <p>Your memories. Your intentions. One quiet place to return.</p>
            <div className="samsara-public-return-actions">
              <Link className="samsara-public-return-primary" href="/login">
                <span>{loginLabel}</span>
                <ArrowRight aria-hidden="true" />
              </Link>
              <Link className="samsara-public-return-secondary" href="/register">
                {registerLabel}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
