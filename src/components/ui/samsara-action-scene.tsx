import { ArrowRight, Circle } from "lucide-react";
import { SamsaraCircle } from "@/components/ui/samsara-circle";

const representativeTasks = [
  "Build Samsara",
  "Write journal",
  "Review ideas",
];

export function SamsaraActionScene() {
  return (
    <section
      aria-labelledby="samsara-action-title"
      className="samsara-public-action"
    >
      <div className="samsara-public-action-sticky">
        <div aria-hidden="true" className="samsara-public-action-grain" />
        <div aria-hidden="true" className="samsara-public-action-circle">
          <SamsaraCircle />
        </div>

        <div className="samsara-public-action-frame">
          <header className="samsara-public-action-copy">
            <p className="samsara-public-action-index">
              <span>04</span>
              <i />
              <span>ACTION</span>
            </p>
            <h2 id="samsara-action-title">
              EVERY INTENTION
              <br />
              BECOMES ACTION.
            </h2>
            <p>
              Intentions become real through small, deliberate steps. Samsara
              keeps each action close to the thought that gave it meaning.
            </p>
          </header>

          <div
            aria-label="Representative Samsara Todo interface"
            className="samsara-public-action-visual"
            role="img"
          >
            <div aria-hidden="true" className="samsara-public-action-intentions">
              <span className="samsara-public-action-intention samsara-public-action-intention-build">
                <i /> BUILD
              </span>
              <span className="samsara-public-action-intention samsara-public-action-intention-reflect">
                <i /> REFLECT
              </span>
              <span className="samsara-public-action-intention samsara-public-action-intention-review">
                <i /> REVIEW
              </span>
            </div>

            <svg
              aria-hidden="true"
              className="samsara-public-action-flow"
              viewBox="0 0 640 500"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path d="M 90 118 C 220 118 244 170 342 170" pathLength="1" />
              <path d="M 66 250 C 214 250 242 250 342 250" pathLength="1" />
              <path d="M 90 382 C 220 382 244 330 342 330" pathLength="1" />
              <circle cx="90" cy="118" r="3" />
              <circle cx="66" cy="250" r="3" />
              <circle cx="90" cy="382" r="3" />
            </svg>

            <article className="samsara-public-action-today">
              <header>
                <div>
                  <p>TODAY</p>
                  <span>Tuesday, 18 August</span>
                </div>
                <span className="samsara-public-action-state">
                  INTENTION <ArrowRight aria-hidden="true" /> ACTION
                </span>
              </header>

              <ul>
                {representativeTasks.map((task, index) => (
                  <li key={task}>
                    <Circle aria-hidden="true" />
                    <span>{task}</span>
                    <small>0{index + 1}</small>
                  </li>
                ))}
              </ul>

              <footer>
                <span>3 open</span>
                <i />
                <span>One clear next step</span>
              </footer>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}
