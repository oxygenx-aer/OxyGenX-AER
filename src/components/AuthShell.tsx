import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { AlgaeBackdropCanvas, AuthPageFrame } from "@/components/AuthPageFrame";

interface AuthShellProps {
  kicker?: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthShell({ kicker, title, subtitle, children }: AuthShellProps) {
  return (
    <AuthPageFrame>
      <div className="auth-split-shell">
        <aside className="auth-brand-pane" aria-label="OxyGenX manifesto quote">
          <AlgaeBackdropCanvas />

          <div className="auth-brand-pane-top">
            <Link href="/" className="auth-brand" aria-label="OxyGenX AER Home">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/oxygenx/oxygenx-aer-logo-dark.png"
                alt="OxyGenX AER"
                width={1360}
                height={506}
                className="auth-brand-logo"
              />
            </Link>
          </div>

          <figure className="auth-quote-figure">
            <blockquote className="auth-quote" aria-label="Better Air. Living Nature. Cleaner Today. Greener Future.">
              <span className="auth-quote-line">Better Air.</span>
              <span className="auth-quote-line auth-quote-highlight-word">Living Nature.</span>
              <span className="auth-quote-line">Cleaner Today.</span>
              <span className="auth-quote-line auth-quote-highlight-word">Greener Future.</span>
            </blockquote>

            <figcaption className="auth-quote-caption">
              OxyGenX AER — Powered by Nature, Engineered by Biotechnology.
            </figcaption>
          </figure>
        </aside>

        <main className="auth-form-pane">
          <div className="auth-form-pane-top">
            <Link href="/" className="btn auth-back-btn">
              <ArrowLeft size={15} strokeWidth={2} />
              <span>Back to OxyGenX AER</span>
            </Link>
          </div>

          <div className="auth-form-center">
            <section className="auth-form-panel" aria-labelledby="auth-panel-title">
              <div className="auth-panel-head">
                {kicker ? <div className="auth-kicker">{kicker}</div> : null}
                <h1 id="auth-panel-title">{title}</h1>
                <p className="auth-subtitle">{subtitle}</p>
              </div>
              {children}
            </section>
          </div>

          <footer className="auth-pane-footer">
            <span>© 2026 OxyGenX AER</span>
            <nav aria-label="Quick site links">
              <Link href="/">Home</Link>
              <Link href="/#technology">Technology</Link>
              <Link href="/#contact">Contact</Link>
            </nav>
          </footer>
        </main>
      </div>
    </AuthPageFrame>
  );
}
