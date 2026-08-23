import Link from "next/link";
import { SamsaraAnchor } from "@/components/ui/samsara-anchor";
import { cn } from "@/lib/utils";

type AuthShellProps = {
  children: React.ReactNode;
  className?: string;
};

export function AuthShell({ children, className }: AuthShellProps) {
  return (
    <main className="samsara-auth-shell">
      <div aria-hidden="true" className="samsara-auth-atmosphere" />
      <Link className="samsara-auth-home" href="/">
        <SamsaraAnchor variant="mobile" />
        <span>
          <strong>SAMSARA</strong>
          <small>THE CYCLE OF MEMORY</small>
        </span>
      </Link>

      <div className="samsara-auth-layout">
        <div className="samsara-auth-brand-stage">
          <SamsaraAnchor variant="auth" />
          <div className="samsara-auth-brand-copy">
            <p>THE CYCLE OF MEMORY</p>
            <h2>Your life,<br />in one system.</h2>
            <span>Memory · Intention · Action</span>
          </div>
        </div>
        <section
          className={cn(
            "samsara-auth-card samsara-page-enter",
            className,
          )}
        >
          {children}
        </section>
      </div>
    </main>
  );
}
