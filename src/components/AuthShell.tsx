import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { AlgaeBackdropCanvas, AuthPageFrame } from "@/components/AuthPageFrame";
import "@/styles/auth-redesign.css";

interface AuthShellProps {
  kicker?: string;
  title: string;
  subtitle: string;
  stageKey?: string;
  children: ReactNode;
}

export function AuthShell({ kicker, title, subtitle, stageKey, children }: AuthShellProps) {
  return (
    <AuthPageFrame>
      <div className="ox-auth">
        <div className="auth-split-shell">
          <aside className="auth-brand-pane" aria-label="OxyGenX brand manifesto">
            <div className="auth-atmo-layer" aria-hidden="true">
              <div className="auth-atmo-glow auth-atmo-glow--lime" />
              <div className="auth-atmo-glow auth-atmo-glow--emerald" />
              <div className="auth-sci-grid" />
              <div className="auth-orbital-ring auth-orbital-ring--outer" />
              <div className="auth-orbital-ring auth-orbital-ring--inner" />
            </div>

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

              <span className="auth-status-tag">
                <span className="auth-status-dot" aria-hidden="true" />
                <span>Bio-Hybrid Air</span>
              </span>
            </div>

            <figure className="auth-quote-figure">
              <span className="auth-quote-eyebrow">Living Air Architecture</span>

              <blockquote
                className="auth-quote"
                aria-label="Better Air. Living Nature. Cleaner Today. Greener Future."
              >
                <span className="auth-quote-mask">
                  <span className="auth-quote-line">Better Air.</span>
                </span>
                <span className="auth-quote-mask">
                  <span className="auth-quote-line auth-quote-highlight-word">Living Nature.</span>
                </span>
                <span className="auth-quote-mask">
                  <span className="auth-quote-line">Cleaner Today.</span>
                </span>
                <span className="auth-quote-mask">
                  <span className="auth-quote-line auth-quote-highlight-word">Greener Future.</span>
                </span>
              </blockquote>

              <span className="auth-quote-rule" aria-hidden="true" />

              <figcaption className="auth-quote-caption">
                OxyGenX AER — Powered by Nature, Engineered by Biotechnology.
              </figcaption>
            </figure>

            <div className="auth-brand-rail" aria-hidden="true">
              <span className="auth-pillar">
                <span className="auth-pillar-idx">01</span>
                <span>HEPA 13 Filtration</span>
              </span>
              <span className="auth-pillar">
                <span className="auth-pillar-idx">02</span>
                <span>Microalgae PBR</span>
              </span>
              <span className="auth-pillar">
                <span className="auth-pillar-idx">03</span>
                <span>Natural O₂ Output</span>
              </span>
            </div>
          </aside>

          <main className="auth-form-pane">
            <div className="auth-form-pane-top">
              <Link href="/" className="btn auth-back-btn">
                <ArrowLeft size={14} strokeWidth={2} />
                <span>Back to OxyGenX AER</span>
              </Link>
            </div>

            <div className="auth-form-center">
              <section className="auth-form-panel" aria-labelledby="auth-panel-title">
                <div key={stageKey ?? title} className="auth-form-stage">
                  <div className="auth-panel-head">
                    {kicker ? <div className="auth-kicker">{kicker}</div> : null}
                    <h1 id="auth-panel-title">{title}</h1>
                    <p className="auth-subtitle">{subtitle}</p>
                  </div>
                  {children}
                </div>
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
      </div>
    </AuthPageFrame>
  );
}
