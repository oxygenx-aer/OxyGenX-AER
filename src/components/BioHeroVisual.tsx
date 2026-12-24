"use client";

import { useEffect, useRef, useState } from "react";

const HERO_WORDS: ReadonlyArray<{ text: string; em?: boolean }> = [
  { text: "Powered" },
  { text: "by" },
  { text: "Nature." },
  { text: "Engineered" },
  { text: "by" },
  { text: "Biotechnology.", em: true },
];

const HERO_BUBBLES: ReadonlyArray<{
  left: string;
  size: number;
  dur: string;
  delay: string;
}> = [
  { left: "6%", size: 10, dur: "14s", delay: "-3s" },
  { left: "13%", size: 22, dur: "18s", delay: "-11s" },
  { left: "21%", size: 8, dur: "11s", delay: "-5s" },
  { left: "28%", size: 16, dur: "16s", delay: "-13s" },
  { left: "36%", size: 12, dur: "13s", delay: "-1s" },
  { left: "43%", size: 25, dur: "20s", delay: "-8s" },
  { left: "51%", size: 7, dur: "10s", delay: "-14s" },
  { left: "58%", size: 19, dur: "17s", delay: "-4s" },
  { left: "65%", size: 14, dur: "12s", delay: "-9s" },
  { left: "72%", size: 24, dur: "21s", delay: "-2s" },
  { left: "79%", size: 9, dur: "15s", delay: "-12s" },
  { left: "86%", size: 17, dur: "13.5s", delay: "-6s" },
  { left: "91%", size: 11, dur: "19s", delay: "-10s" },
  { left: "95%", size: 20, dur: "14.5s", delay: "-7s" },
];

export function BioHeroVisual() {
  const cardRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLAnchorElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const card = cardRef.current;
    const video = videoRef.current;
    if (!card || !video) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    video.muted = true;

    if (still) {
      video.pause();
      const raf = window.requestAnimationFrame(() => setIsVisible(true));
      return () => window.cancelAnimationFrame(raf);
    }

    let revealDone = false;
    let rafId = 0;

    const updateParallax = () => {
      rafId = 0;
      const rect = card.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const centerProgress =
        (rect.top + rect.height / 2 - vh / 2) / Math.max(1, (vh + rect.height) / 2);
      const clamped = Math.max(-1, Math.min(1, centerProgress));
      // Keep vertical drift within +/-5% of video height (inside the 6% top/bottom slack).
      video.style.transform = `translate3d(0, ${(clamped * -5).toFixed(2)}%, 0)`;
    };

    const requestParallax = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateParallax);
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          if (!revealDone) {
            revealDone = true;
            setIsVisible(true);
          }
          const playAttempt = video.play();
          if (playAttempt && typeof playAttempt.catch === "function") {
            playAttempt.catch(() => {});
          }
          requestParallax();
        } else {
          video.pause();
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px 4% 0px" },
    );

    io.observe(card);
    window.addEventListener("scroll", requestParallax, { passive: true });
    window.addEventListener("resize", requestParallax, { passive: true });
    updateParallax();

    const cleanupPointer: Array<() => void> = [];

    if (canHover) {
      const glow = glowRef.current;
      if (glow) {
        const onCardMove = (e: PointerEvent) => {
          const r = card.getBoundingClientRect();
          const x = e.clientX - r.left;
          const y = e.clientY - r.top;
          glow.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
          glow.classList.add("is-active");
        };
        const onCardLeave = () => {
          glow.classList.remove("is-active");
        };
        card.addEventListener("pointermove", onCardMove);
        card.addEventListener("pointerleave", onCardLeave);
        cleanupPointer.push(() => {
          card.removeEventListener("pointermove", onCardMove);
          card.removeEventListener("pointerleave", onCardLeave);
        });
      }

      const btn = btnRef.current;
      if (btn) {
        const onBtnMove = (e: PointerEvent) => {
          const r = btn.getBoundingClientRect();
          const dx = (e.clientX - r.left - r.width / 2) * 0.12;
          const dy = (e.clientY - r.top - r.height / 2) * 0.25;
          btn.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;
        };
        const onBtnLeave = () => {
          btn.style.transform = "";
        };
        btn.addEventListener("pointermove", onBtnMove);
        btn.addEventListener("pointerleave", onBtnLeave);
        cleanupPointer.push(() => {
          btn.removeEventListener("pointermove", onBtnMove);
          btn.removeEventListener("pointerleave", onBtnLeave);
        });
      }
    }

    return () => {
      io.disconnect();
      window.removeEventListener("scroll", requestParallax);
      window.removeEventListener("resize", requestParallax);
      if (rafId) window.cancelAnimationFrame(rafId);
      cleanupPointer.forEach((fn) => fn());
    };
  }, []);

  return (
    <div
      ref={cardRef}
      className={`bio-hero-card${isVisible ? " is-visible" : ""}`}
      role="region"
      aria-label="OxyGenX AER bio-hybrid air purification visual"
    >
      <video
        ref={videoRef}
        className="bio-hero-bg"
        src="/aer/bio-hero-bg.mp4"
        poster="/aer/bio-hero-poster.jpg"
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden="true"
      />
      <div className="bio-hero-shade" aria-hidden="true" />
      <div className="bio-hero-glow" ref={glowRef} aria-hidden="true" />
      <div className="bio-hero-bubbles" aria-hidden="true">
        {HERO_BUBBLES.map((b, i) => (
          <span
            key={i}
            className="bio-hero-bubble"
            style={{
              left: b.left,
              width: `${b.size}px`,
              height: `${b.size}px`,
              animationDuration: b.dur,
              animationDelay: b.delay,
            }}
          />
        ))}
      </div>

      <div className="bio-hero-content">
        <div className="bio-hero-tag bio-hero-glass">Bio-hybrid air purification</div>
        <h3 className="bio-hero-title">
          {HERO_WORDS.map((word, i) => (
            <span key={`${word.text}-${i}`}>
              {word.em ? (
                <em
                  className="bio-hero-word bio-hero-em"
                  style={{ animationDelay: `${i * 0.1}s` }}
                >
                  {word.text}
                </em>
              ) : (
                <span className="bio-hero-word" style={{ animationDelay: `${i * 0.1}s` }}>
                  {word.text}
                </span>
              )}
              {i < HERO_WORDS.length - 1 ? " " : ""}
            </span>
          ))}
        </h3>
        <div className="bio-hero-copy">
          Discover a new approach to air purification, bringing together advanced filtration and
          living biotechnology.
        </div>
        <a ref={btnRef} className="bio-hero-btn bio-hero-glass" href="#technology">
          Discover Our Technology
        </a>
        <small className="bio-hero-small">Breathe Cleaner. Live Better.</small>
      </div>
    </div>
  );
}
