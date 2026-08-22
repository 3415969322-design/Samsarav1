import { CalendarDays, CloudSun, Heart, Paperclip } from "lucide-react";
import { SamsaraCircle } from "@/components/ui/samsara-circle";

export function SamsaraTraceScene() {
  return (
    <section
      aria-labelledby="samsara-trace-title"
      className="samsara-public-trace"
    >
      <div className="samsara-public-trace-sticky">
        <div aria-hidden="true" className="samsara-public-trace-grain" />
        <div aria-hidden="true" className="samsara-public-trace-circle">
          <SamsaraCircle />
        </div>

        <div className="samsara-public-trace-frame">
          <header className="samsara-public-trace-copy">
            <p className="samsara-public-trace-index">
              <span>02</span>
              <i />
              <span>JOURNAL</span>
            </p>
            <h2 id="samsara-trace-title">
              EVERY DAY
              <br />
              LEAVES A TRACE.
            </h2>
            <p>
              Moments become memory when you give them a place to remain.
              Samsara keeps each day connected to the life around it.
            </p>
          </header>

          <div className="samsara-public-trace-ui" role="img" aria-label="Representative Samsara journal interface">
            <aside className="samsara-public-trace-float samsara-public-trace-float-date">
              <CalendarDays aria-hidden="true" />
              <span>
                <small>AUGUST</small>
                18
              </span>
            </aside>

            <article className="samsara-public-trace-journal">
              <header>
                <div>
                  <p>Tuesday, 18 August</p>
                  <span>Saved just now</span>
                </div>
                <Heart aria-hidden="true" />
              </header>

              <div className="samsara-public-trace-journal-body">
                <p className="samsara-public-trace-journal-label">DAILY NOTE</p>
                <h3>A quiet beginning</h3>
                <p>
                  The day felt slower than usual. I kept one thought close:
                  attention is how a moment becomes part of us.
                </p>
                <blockquote>
                  “What we choose to remember quietly shapes what comes next.”
                </blockquote>
              </div>

              <footer>
                <span>
                  <CloudSun aria-hidden="true" /> Clear
                </span>
                <span>Reflective</span>
                <span>
                  <Paperclip aria-hidden="true" /> 2 files
                </span>
              </footer>
            </article>

            <aside className="samsara-public-trace-float samsara-public-trace-float-state">
              <span className="samsara-public-trace-pulse" />
              <p>
                <small>MEMORY STATE</small>
                Connected
              </p>
            </aside>
          </div>
        </div>
      </div>
    </section>
  );
}
