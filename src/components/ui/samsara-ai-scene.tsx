import { BookOpenText, FileText, FolderOpen, ListTodo, Search } from "lucide-react";
import { SamsaraCircle } from "@/components/ui/samsara-circle";

export function SamsaraAiScene() {
  return (
    <section aria-labelledby="samsara-ai-title" className="samsara-public-ai">
      <div className="samsara-public-ai-sticky">
        <div aria-hidden="true" className="samsara-public-ai-grain" />

        <div className="samsara-public-ai-frame">
          <header className="samsara-public-ai-copy">
            <p className="samsara-public-ai-index">
              <span>05</span>
              <i />
              <span>MEMORY INTELLIGENCE</span>
            </p>
            <h2 id="samsara-ai-title">ASK SAMSARA</h2>
            <p className="samsara-public-ai-question">
              <Search aria-hidden="true" />
              <span>“What was I thinking about last year?”</span>
            </p>
          </header>

          <div
            aria-label="Representative Samsara memory search across diary, documents, files, and tasks"
            className="samsara-public-ai-map"
            role="img"
          >
            <svg
              aria-hidden="true"
              className="samsara-public-ai-links"
              preserveAspectRatio="none"
              viewBox="0 0 720 520"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path d="M 108 78 C 222 78 250 260 360 260" pathLength="1" />
              <path d="M 612 78 C 498 78 470 260 360 260" pathLength="1" />
              <path d="M 108 442 C 222 442 250 260 360 260" pathLength="1" />
              <path d="M 612 442 C 498 442 470 260 360 260" pathLength="1" />
              <circle cx="108" cy="78" r="3" />
              <circle cx="612" cy="78" r="3" />
              <circle cx="108" cy="442" r="3" />
              <circle cx="612" cy="442" r="3" />
            </svg>

            <div aria-hidden="true" className="samsara-public-ai-core">
              <SamsaraCircle />
              <div className="samsara-public-ai-core-label">
                <span>S</span>
                <small>MEMORY CORE</small>
              </div>
            </div>

            <aside className="samsara-public-ai-source samsara-public-ai-source-diary">
              <BookOpenText aria-hidden="true" />
              <span>
                <small>DIARY</small>
                Patterns of attention
              </span>
            </aside>

            <aside className="samsara-public-ai-source samsara-public-ai-source-documents">
              <FileText aria-hidden="true" />
              <span>
                <small>DOCUMENTS</small>
                Learning systems
              </span>
            </aside>

            <aside className="samsara-public-ai-source samsara-public-ai-source-files">
              <FolderOpen aria-hidden="true" />
              <span>
                <small>FILES</small>
                Reading notes.pdf
              </span>
            </aside>

            <aside className="samsara-public-ai-source samsara-public-ai-source-tasks">
              <ListTodo aria-hidden="true" />
              <span>
                <small>TASKS</small>
                Review and synthesize
              </span>
            </aside>
          </div>

          <aside className="samsara-public-ai-synthesis">
            <div>
              <span className="samsara-public-ai-pulse" />
              <small>MEMORY SYNTHESIS</small>
            </div>
            <p>
              A pattern emerges: you were exploring how attention, systems,
              and daily practice shape long-term learning.
            </p>
          </aside>
        </div>
      </div>
    </section>
  );
}
