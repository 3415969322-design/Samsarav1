import { FileText, Link2, Pin, Quote } from "lucide-react";
import { SamsaraCircle } from "@/components/ui/samsara-circle";

export function SamsaraMemoryScene() {
  return (
    <section
      aria-labelledby="samsara-memory-title"
      className="samsara-public-memory"
    >
      <div className="samsara-public-memory-sticky">
        <div aria-hidden="true" className="samsara-public-memory-grain" />
        <div aria-hidden="true" className="samsara-public-memory-circle">
          <SamsaraCircle />
        </div>

        <div className="samsara-public-memory-frame">
          <div
            aria-label="Representative Samsara documents and knowledge interface"
            className="samsara-public-memory-map"
            role="img"
          >
            <svg
              aria-hidden="true"
              className="samsara-public-memory-links"
              viewBox="0 0 720 620"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path d="M 358 302 C 256 250 196 186 126 112" pathLength="1" />
              <path d="M 358 302 C 470 246 546 184 614 108" pathLength="1" />
              <path d="M 358 302 C 476 366 550 430 620 510" pathLength="1" />
              <path d="M 358 302 C 258 372 190 432 116 514" pathLength="1" />
              <circle cx="358" cy="302" r="4" />
              <circle cx="126" cy="112" r="3" />
              <circle cx="614" cy="108" r="3" />
              <circle cx="620" cy="510" r="3" />
              <circle cx="116" cy="514" r="3" />
            </svg>

            <article className="samsara-public-memory-document">
              <header>
                <span>
                  <FileText aria-hidden="true" /> DOCUMENT 03
                </span>
                <span>
                  <Pin aria-hidden="true" /> PINNED
                </span>
              </header>
              <div>
                <p>KNOWLEDGE NOTE</p>
                <h3>The architecture of attention</h3>
                <p>
                  A thought becomes useful when it can be revisited, connected,
                  and understood in a new context.
                </p>
                <div className="samsara-public-memory-document-line" />
                <footer>
                  <span>reflection</span>
                  <span>systems</span>
                </footer>
              </div>
            </article>

            <aside className="samsara-public-memory-node samsara-public-memory-node-note">
              <small>NOTE</small>
              <strong>Attention &amp; time</strong>
              <span>6 connected ideas</span>
            </aside>

            <aside className="samsara-public-memory-node samsara-public-memory-node-idea">
              <small>IDEA</small>
              <strong>Learning in layers</strong>
              <span>Updated today</span>
            </aside>

            <aside className="samsara-public-memory-node samsara-public-memory-node-reference">
              <Link2 aria-hidden="true" />
              <span>
                <small>REFERENCE</small>
                Patterns worth keeping
              </span>
            </aside>

            <aside className="samsara-public-memory-node samsara-public-memory-node-quote">
              <Quote aria-hidden="true" />
              <span>One idea can illuminate another.</span>
            </aside>
          </div>

          <header className="samsara-public-memory-copy">
            <p className="samsara-public-memory-index">
              <span>03</span>
              <i />
              <span>KNOWLEDGE</span>
            </p>
            <h2 id="samsara-memory-title">
              EVERY THOUGHT
              <br />
              BECOMES MEMORY.
            </h2>
            <p>
              Documents, notes, and ideas do not live in isolation. Samsara
              preserves their context so knowledge can keep growing with you.
            </p>
          </header>
        </div>
      </div>
    </section>
  );
}
