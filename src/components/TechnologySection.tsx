"use client";

import { ChevronLeft, ChevronRight, FlaskConical, Layers, Leaf } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

type AirflowKey = "quiet" | "balanced" | "boost";
type RenderMode = "cutaway" | "blueprint";

interface FlowStep {
  readonly tabLabel: string;
  readonly badge: string;
  readonly title: string;
  readonly body: string;
  readonly linkedPillar: number;
}

interface TechPillar {
  readonly code: string;
  readonly icon: "leaf" | "flask" | "layers";
  readonly title: string;
  readonly body: string;
  readonly targetStep: number;
}

interface AirParticle {
  side: -1 | 1;
  isDust: boolean;
  t: number;
  entryFrac: number;
  lane: number;
  speedVar: number;
  phase: number;
  r: number;
}

interface Bubble {
  lane: number;
  life: number;
  r: number;
  speed: number;
  wobble: number;
  phase: number;
}

interface CaptureRing {
  x: number;
  y: number;
  life: number;
}

interface AmbientDot {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  a: number;
}

interface ColumnGeometry {
  cx: number;
  colW: number;
  halfW: number;
  capY: number;
  capH: number;
  bioY: number;
  bioH: number;
  collarY: number;
  collarH: number;
  impY: number;
  impH: number;
  baseY: number;
  baseH: number;
  filterWallW: number;
  innerPlenumHalfW: number;
  zones: Array<{ step: number; y1: number; y2: number }>;
}

const FLOW_STEPS: ReadonlyArray<FlowStep> = [
  {
    tabLabel: "01 Intake",
    badge: "STEP 01 / AIR INTAKE",
    title: "Indoor air enters the base.",
    body: "Ambient room air is drawn evenly through the 360° perforated lower cylindrical housing toward the internal filtration stage.",
    linkedPillar: 2,
  },
  {
    tabLabel: "02 Filter",
    badge: "STEP 02 / FILTRATION STAGE",
    title: "Air passes through layered filtration.",
    body: "Incoming air moves radially through the 360° pleated cylindrical filter media, physically capturing airborne particles while clean air enters the central impeller core.",
    linkedPillar: 2,
  },
  {
    tabLabel: "03 Algae",
    badge: "STEP 03 / PHOTOBIOREACTOR",
    title: "Living microalgae utilise CO₂.",
    body: "Filtered air is sparged upward through the illuminated microalgae culture inside the transparent borosilicate vessel as part of natural photosynthesis.",
    linkedPillar: 0,
  },
  {
    tabLabel: "04 Release",
    badge: "STEP 04 / TREATED AIR RELEASE",
    title: "Treated air leaves smoothly.",
    body: "Processed air rises from the liquid surface into the upper glass headspace and exits quietly through the recessed top matte diffuser cap.",
    linkedPillar: 1,
  },
];

const TECH_PILLARS: ReadonlyArray<TechPillar> = [
  {
    code: "01 / MICROALGAE",
    icon: "leaf",
    title: "Living Photosynthesis",
    body: "Microalgae are microscopic aquatic organisms that naturally utilise dissolved CO₂ under calibrated light inside an observable closed culture.",
    targetStep: 2,
  },
  {
    code: "02 / PHOTOBIOREACTOR",
    icon: "flask",
    title: "Transparent Chamber",
    body: "The upper borosilicate cylinder delivers gentle internal illumination and balanced aeration, making biological air renewal calm and visible.",
    targetStep: 3,
  },
  {
    code: "03 / FILTRATION",
    icon: "layers",
    title: "360° Mechanical Stage",
    body: "Seated inside the matte lower shell, the removable pleated cartridge supports physical capture of airborne particles prior to the biological stage.",
    targetStep: 1,
  },
];

const AIRFLOW_PROFILES: Record<AirflowKey, { speed: number; rpm: number }> = {
  quiet: { speed: 0.62, rpm: 2.2 },
  balanced: { speed: 1.0, rpm: 3.6 },
  boost: { speed: 1.48, rpm: 5.4 },
};

const HEADLINE_WORDS: ReadonlyArray<{ text: string; algae?: boolean }> = [
  { text: "Filtration" },
  { text: "and" },
  { text: "photosynthesis,", algae: true },
  { text: "in" },
  { text: "one" },
  { text: "column." },
];

const CYCLE_DURATION_MS = 5600;

function spawnAirParticle(seedT = 0): AirParticle {
  return {
    side: Math.random() < 0.5 ? -1 : 1,
    isDust: Math.random() < 0.44,
    t: seedT,
    entryFrac: 0.14 + Math.random() * 0.72,
    lane: (Math.random() - 0.5) * 0.72,
    speedVar: 0.85 + Math.random() * 0.34,
    phase: Math.random() * Math.PI * 2,
    r: 1.8 + Math.random() * 0.9,
  };
}

function spawnBubble(seed = 0): Bubble {
  return {
    lane: (Math.random() - 0.5) * 0.76,
    life: seed,
    r: 1.3 + Math.random() * 1.8,
    speed: 0.24 + Math.random() * 0.2,
    wobble: 2 + Math.random() * 2,
    phase: Math.random() * Math.PI * 2,
  };
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rw: number,
  rh: number,
  r: number,
) {
  const rad = Math.min(r, rw * 0.5, rh * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + rw - rad, y);
  ctx.quadraticCurveTo(x + rw, y, x + rw, y + rad);
  ctx.lineTo(x + rw, y + rh - rad);
  ctx.quadraticCurveTo(x + rw, y + rh, x + rw - rad, y + rh);
  ctx.lineTo(x + rad, y + rh);
  ctx.quadraticCurveTo(x, y + rh, x, y + rh - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export function TechnologySection({ children }: { children?: React.ReactNode }) {
  const sectionRef = useRef<HTMLElement>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement>(null);
  const simCanvasRef = useRef<HTMLCanvasElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const tablistRef = useRef<HTMLDivElement>(null);
  const gliderRef = useRef<HTMLSpanElement>(null);
  const cycleFillRef = useRef<HTMLDivElement>(null);
  const readoutRef = useRef<HTMLDivElement>(null);
  const tabBtnRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const [step, setStep] = useState(2);
  const [airflow, setAirflow] = useState<AirflowKey>("balanced");
  const [renderMode, setRenderMode] = useState<RenderMode>("cutaway");
  const [autoCycle, setAutoCycle] = useState(true);
  const [swapTick, setSwapTick] = useState(0);

  const engineRef = useRef({
    step: 2,
    airflow: "balanced" as AirflowKey,
    renderMode: "cutaway" as RenderMode,
    autoCycle: true,
    cycleElapsed: 0,
    stageHovered: false,
    isVisible: false,
    reducedMotion: false,
    curSpeed: 1.0,
    curBlueprint: 0.0,
    impellerAngle: 0,
    hoverZone: -1,
  });

  const positionGlider = useCallback((idx: number) => {
    const glider = gliderRef.current;
    const btn = tabBtnRefs.current[idx];
    if (!glider || !btn) return;
    glider.style.left = `${btn.offsetLeft}px`;
    glider.style.top = `${btn.offsetTop}px`;
    glider.style.width = `${btn.offsetWidth}px`;
    glider.style.height = `${btn.offsetHeight}px`;
    glider.style.opacity = "1";
  }, []);

  const selectStep = useCallback(
    (idx: number, animate = true) => {
      const safeIdx = ((idx % FLOW_STEPS.length) + FLOW_STEPS.length) % FLOW_STEPS.length;
      engineRef.current.step = safeIdx;
      engineRef.current.cycleElapsed = 0;
      if (cycleFillRef.current) {
        cycleFillRef.current.style.width = "0%";
      }
      setStep(safeIdx);
      if (animate) {
        setSwapTick((prev) => prev + 1);
      }
      positionGlider(safeIdx);
    },
    [positionGlider],
  );

  // Sync control state refs for the unified 60fps canvas loop
  useEffect(() => {
    engineRef.current.airflow = airflow;
  }, [airflow]);

  useEffect(() => {
    engineRef.current.renderMode = renderMode;
  }, [renderMode]);

  useEffect(() => {
    engineRef.current.autoCycle = autoCycle;
    if (!autoCycle && cycleFillRef.current) {
      cycleFillRef.current.style.width = "0%";
    }
  }, [autoCycle]);

  // Keep animated tab glider aligned on step change
  useEffect(() => {
    positionGlider(step);
  }, [step, positionGlider]);

  // Retrigger step-swap animation cleanly on step change
  useEffect(() => {
    if (swapTick === 0) return;
    const readout = readoutRef.current;
    if (!readout) return;
    readout.classList.remove("tech-v2-swap-enter");
    void readout.offsetWidth;
    readout.classList.add("tech-v2-swap-enter");
  }, [swapTick]);

  // Unified high-efficiency bio-physics simulator, ambient #fx canvas, reveals & spotlights
  useEffect(() => {
    const sec = sectionRef.current;
    const simCanvas = simCanvasRef.current;
    const fxCanvas = fxCanvasRef.current;
    const stage = stageRef.current;
    if (!sec || !simCanvas) return;

    const simCtx = simCanvas.getContext("2d");
    const fxCtx = fxCanvas?.getContext("2d") ?? null;
    if (!simCtx) return;

    // Resolve Next.js font family string for Canvas 2D (CSS var() is unsupported in ctx.font)
    const kickerEl = sec.querySelector<HTMLElement>(".tech-v2-kicker");
    let monoFontFamily = kickerEl
      ? window.getComputedStyle(kickerEl).fontFamily || '"IBM Plex Mono", monospace'
      : '"IBM Plex Mono", monospace';

    const state = engineRef.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    state.reducedMotion = reduced;
    let initReducedRaf = 0;
    if (reduced) {
      state.autoCycle = false;
      initReducedRaf = window.requestAnimationFrame(() => setAutoCycle(false));
    }

    // 1. Pre-allocated particle pools (zero GC churn)
    const MAX_AIR = 54;
    const airParticles: AirParticle[] = Array.from({ length: MAX_AIR }, (_, i) =>
      spawnAirParticle(i / MAX_AIR),
    );
    const MAX_BUBBLES = 28;
    const bubbles: Bubble[] = Array.from({ length: MAX_BUBBLES }, (_, i) =>
      spawnBubble(i / MAX_BUBBLES),
    );
    const captureRings: CaptureRing[] = Array.from({ length: 14 }, () => ({
      x: 0,
      y: 0,
      life: 0,
    }));
    let ringIdx = 0;

    let simW = 360;
    let simH = 390;
    let geo: ColumnGeometry | null = null;

    const computeGeometry = () => {
      const cx = simW * 0.48;
      const colW = Math.min(simW * 0.42, 156);
      const halfW = colW * 0.5;

      const padTop = simH * 0.14;
      const padBot = simH * 0.08;
      const usableH = simH - padTop - padBot;

      const capY = padTop;
      const capH = usableH * 0.065;

      const bioY = capY + capH + 4;
      const bioH = usableH * 0.41;

      const collarY = bioY + bioH;
      const collarH = usableH * 0.048;

      const impY = collarY + collarH;
      const impH = usableH * 0.085;

      const baseY = impY + impH;
      const baseH = usableH * 0.36;

      const filterWallW = colW * 0.18;
      const innerPlenumHalfW = halfW - filterWallW - 5;

      geo = {
        cx,
        colW,
        halfW,
        capY,
        capH,
        bioY,
        bioH,
        collarY,
        collarH,
        impY,
        impH,
        baseY,
        baseH,
        filterWallW,
        innerPlenumHalfW,
        zones: [
          { step: 3, y1: 0, y2: bioY },
          { step: 2, y1: bioY, y2: collarY + collarH },
          { step: 1, y1: collarY + collarH, y2: baseY + baseH * 0.62 },
          { step: 0, y1: baseY + baseH * 0.62, y2: simH },
        ],
      };
    };

    const resizeSim = () => {
      const rect = simCanvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      simW = rect.width;
      simH = rect.height;
      simCanvas.width = Math.round(simW * dpr);
      simCanvas.height = Math.round(simH * dpr);
      simCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      computeGeometry();
    };

    const zoneAtY = (y: number) => {
      if (!geo) return -1;
      for (const z of geo.zones) {
        if (y >= z.y1 && y <= z.y2) return z.step;
      }
      return -1;
    };

    const pushCaptureRing = (x: number, y: number) => {
      const ring = captureRings[ringIdx];
      ring.x = x;
      ring.y = y;
      ring.life = 1;
      ringIdx = (ringIdx + 1) % captureRings.length;
    };

    const drawRightCallout = (
      g: ColumnGeometry,
      y: number,
      num: string,
      label: string,
      stepIdx: number,
      monoFont: string,
    ) => {
      const active = state.step === stepIdx;
      const hovered = state.hoverZone === stepIdx;
      const xStart = g.cx + g.halfW + 10;
      const compact = simW < 360;
      const tickLen = compact ? 10 : 16;

      simCtx.save();
      simCtx.strokeStyle = active
        ? "#A7D94B"
        : hovered
          ? "rgba(167,217,75,0.55)"
          : "rgba(220,232,217,0.22)";
      simCtx.lineWidth = active ? 1.4 : 1;
      simCtx.beginPath();
      simCtx.moveTo(xStart, y);
      simCtx.lineTo(xStart + tickLen, y);
      simCtx.stroke();

      simCtx.beginPath();
      simCtx.arc(xStart, y, active ? 2.4 : 1.6, 0, Math.PI * 2);
      simCtx.fillStyle = active ? "#A7D94B" : "rgba(220,232,217,0.35)";
      simCtx.fill();

      simCtx.font = `${active ? "600" : "400"} ${compact ? 9 : 9.5}px ${monoFont}`;
      simCtx.textAlign = "left";
      simCtx.textBaseline = "middle";
      simCtx.fillStyle = active ? "#A7D94B" : "rgba(220,232,217,0.52)";
      simCtx.fillText(compact ? num : `${num} ${label}`, xStart + tickLen + 6, y);
      simCtx.restore();
    };

    const updateAndDrawSim = (dtSec: number, timeSec: number) => {
      const g = geo;
      if (!g) return;
      const {
        cx,
        colW,
        halfW,
        capY,
        capH,
        bioY,
        bioH,
        collarY,
        collarH,
        impY,
        impH,
        baseY,
        baseH,
        filterWallW,
        innerPlenumHalfW,
      } = g;

      const bp = state.curBlueprint;
      const speed = state.curSpeed;
      const af = AIRFLOW_PROFILES[state.airflow];

      simCtx.clearRect(0, 0, simW, simH);

      // Subtle central architectural axis line
      simCtx.save();
      simCtx.strokeStyle = `rgba(220, 232, 217, ${(0.07 + bp * 0.14).toFixed(3)})`;
      simCtx.lineWidth = 1;
      simCtx.setLineDash([3, 5]);
      simCtx.beginPath();
      simCtx.moveTo(cx, capY - 26);
      simCtx.lineTo(cx, baseY + baseH + 8);
      simCtx.stroke();
      simCtx.restore();

      // 1. Lower matte shell (360° intake + concentric pleated filter + impeller)
      const lowerTop = impY;
      const lowerH = baseY + baseH - lowerTop;

      simCtx.save();
      roundRectPath(simCtx, cx - halfW, lowerTop, colW, lowerH, 12);
      if (bp < 0.95) {
        const shellGrad = simCtx.createLinearGradient(cx - halfW, 0, cx + halfW, 0);
        shellGrad.addColorStop(0, `rgba(12, 22, 18, ${(0.92 * (1 - bp * 0.78)).toFixed(3)})`);
        shellGrad.addColorStop(0.5, `rgba(20, 34, 28, ${(0.88 * (1 - bp * 0.78)).toFixed(3)})`);
        shellGrad.addColorStop(1, `rgba(10, 18, 15, ${(0.92 * (1 - bp * 0.78)).toFixed(3)})`);
        simCtx.fillStyle = shellGrad;
        simCtx.fill();
      }
      simCtx.strokeStyle =
        state.step === 0 || state.step === 1
          ? "rgba(167, 217, 75, 0.72)"
          : bp > 0.35
            ? "rgba(167, 217, 75, 0.45)"
            : "rgba(220, 232, 217, 0.24)";
      simCtx.lineWidth = 1.3;
      simCtx.stroke();

      // 360° perforation intake ports
      const portCount = 8;
      simCtx.fillStyle = state.step === 0 ? "#A7D94B" : "rgba(220, 232, 217, 0.34)";
      for (let i = 0; i < portCount; i++) {
        const py = baseY + 12 + (i / (portCount - 1)) * (baseH - 24);
        simCtx.fillRect(cx - halfW - 1, py, 4, 2);
        simCtx.fillRect(cx + halfW - 3, py, 4, 2);
      }

      // Horizontal intake streamlines
      simCtx.strokeStyle = state.step === 0 ? "rgba(167, 217, 75, 0.65)" : "rgba(220, 232, 217, 0.2)";
      simCtx.lineWidth = 1.1;
      simCtx.setLineDash([4, 5]);
      simCtx.lineDashOffset = -timeSec * 24 * speed;
      ([-1, 1] as const).forEach((dir) => {
        for (let k = 0; k < 3; k++) {
          const ay = baseY + baseH * (0.24 + k * 0.26);
          simCtx.beginPath();
          simCtx.moveTo(cx + dir * (halfW + 30), ay);
          simCtx.lineTo(cx + dir * (halfW + 3), ay);
          simCtx.stroke();
        }
      });
      simCtx.setLineDash([]);

      // Concentric 360° pleated filter walls
      const fTop = baseY + 6;
      const fH = baseH - 14;
      const leftWallX = cx - halfW + 5;
      const rightWallX = cx + innerPlenumHalfW;

      [leftWallX, rightWallX].forEach((wx) => {
        roundRectPath(simCtx, wx, fTop, filterWallW, fH, 4);
        simCtx.fillStyle =
          state.step === 1
            ? "rgba(220, 232, 217, 0.16)"
            : bp > 0.45
              ? "rgba(167, 217, 75, 0.06)"
              : "rgba(220, 232, 217, 0.09)";
        simCtx.fill();
        simCtx.strokeStyle = state.step === 1 ? "#A7D94B" : "rgba(220, 232, 217, 0.36)";
        simCtx.lineWidth = state.step === 1 ? 1.3 : 1;
        simCtx.stroke();

        simCtx.beginPath();
        const pleats = 10;
        for (let p = 0; p < pleats; p++) {
          const py = fTop + 5 + (p / (pleats - 1)) * (fH - 10);
          const xA = wx + 3;
          const xB = wx + filterWallW - 3;
          if (p === 0) simCtx.moveTo(xA, py);
          else simCtx.lineTo(p % 2 === 1 ? xB : xA, py);
        }
        simCtx.strokeStyle =
          state.step === 1 ? "rgba(200, 245, 104, 0.6)" : "rgba(220, 232, 217, 0.28)";
        simCtx.lineWidth = 1;
        simCtx.stroke();
      });

      // Brushless radial impeller
      const impW = innerPlenumHalfW * 1.9;
      roundRectPath(simCtx, cx - impW * 0.5, impY + 4, impW, impH - 6, 5);
      simCtx.fillStyle = bp > 0.5 ? "rgba(167, 217, 75, 0.08)" : "rgba(9, 21, 17, 0.9)";
      simCtx.fill();
      simCtx.strokeStyle =
        state.step === 0 || state.step === 1
          ? "rgba(167, 217, 75, 0.7)"
          : "rgba(220, 232, 217, 0.3)";
      simCtx.lineWidth = 1.1;
      simCtx.stroke();

      if (!state.reducedMotion) {
        state.impellerAngle = (state.impellerAngle + dtSec * af.rpm) % (Math.PI * 2);
      }
      const bladeN = 10;
      for (let b = 0; b < bladeN; b++) {
        const ang = (b / bladeN) * Math.PI + (state.impellerAngle % (Math.PI / bladeN));
        const bx = cx - Math.cos(ang) * (impW * 0.44);
        const alpha = 0.2 + Math.sin(ang) * 0.55;
        simCtx.strokeStyle = `rgba(167, 217, 75, ${alpha.toFixed(3)})`;
        simCtx.lineWidth = 1.3;
        simCtx.beginPath();
        simCtx.moveTo(bx, impY + 6);
        simCtx.lineTo(bx - 1.5, impY + impH - 4);
        simCtx.stroke();
      }
      simCtx.restore();

      // 2. Brushed metallic collar & micro-bubble sparger ring
      simCtx.save();
      roundRectPath(simCtx, cx - halfW * 0.94, collarY, colW * 0.94, collarH, 4);
      const collarGrad = simCtx.createLinearGradient(cx - halfW, 0, cx + halfW, 0);
      collarGrad.addColorStop(0, "#44504B");
      collarGrad.addColorStop(0.35, "#B8C4BD");
      collarGrad.addColorStop(0.7, "#75827C");
      collarGrad.addColorStop(1, "#3A443F");
      simCtx.fillStyle = bp > 0.5 ? "rgba(167, 217, 75, 0.14)" : collarGrad;
      simCtx.fill();
      simCtx.strokeStyle = "rgba(220, 232, 217, 0.36)";
      simCtx.lineWidth = 1;
      simCtx.stroke();
      simCtx.restore();

      // 3. Transparent borosilicate photobioreactor (living algae core)
      simCtx.save();
      const glowR = colW * 0.95;
      const aura = simCtx.createRadialGradient(
        cx,
        bioY + bioH * 0.64,
        6,
        cx,
        bioY + bioH * 0.64,
        glowR,
      );
      aura.addColorStop(0, `rgba(167, 217, 75, ${(state.step === 2 ? 0.2 : 0.11).toFixed(3)})`);
      aura.addColorStop(1, "rgba(167, 217, 75, 0)");
      simCtx.fillStyle = aura;
      simCtx.fillRect(cx - glowR, bioY - 20, glowR * 2, bioH + 40);

      simCtx.save();
      roundRectPath(simCtx, cx - halfW + 3, bioY + 3, colW - 6, bioH - 6, 10);
      simCtx.clip();

      const liquidTop = bioY + bioH * 0.24;
      const waveAmp = (1.8 + speed * 1.1) * (1 - bp * 0.45);
      simCtx.beginPath();
      simCtx.moveTo(cx - halfW, liquidTop);
      for (let x = -halfW; x <= halfW; x += 6) {
        const wy = liquidTop + Math.sin(timeSec * (2 + speed) + x * 0.06) * waveAmp;
        simCtx.lineTo(cx + x, wy);
      }
      simCtx.lineTo(cx + halfW, bioY + bioH);
      simCtx.lineTo(cx - halfW, bioY + bioH);
      simCtx.closePath();

      const liqAlpha = 1 - bp * 0.78;
      const liqGrad = simCtx.createLinearGradient(0, liquidTop, 0, bioY + bioH);
      liqGrad.addColorStop(0, `rgba(155, 220, 74, ${(0.76 * liqAlpha).toFixed(3)})`);
      liqGrad.addColorStop(0.55, `rgba(42, 152, 58, ${(0.88 * liqAlpha).toFixed(3)})`);
      liqGrad.addColorStop(1, `rgba(18, 86, 35, ${(0.95 * liqAlpha).toFixed(3)})`);
      simCtx.fillStyle = liqGrad;
      simCtx.fill();

      // Upward internal PAR LED illumination cone
      const cone = simCtx.createRadialGradient(
        cx,
        bioY + bioH - 4,
        3,
        cx,
        bioY + bioH * 0.56,
        halfW * 1.05,
      );
      cone.addColorStop(0, "rgba(244, 255, 214, 0.58)");
      cone.addColorStop(0.5, "rgba(167, 217, 75, 0.22)");
      cone.addColorStop(1, "rgba(167, 217, 75, 0)");
      simCtx.fillStyle = cone;
      simCtx.fillRect(cx - halfW, bioY, colW, bioH);

      // Rising sparged micro-bubbles
      for (let i = 0; i < MAX_BUBBLES; i++) {
        const b = bubbles[i];
        if (!state.reducedMotion) {
          b.life += dtSec * b.speed * speed;
          if (b.life >= 1) {
            b.life = 0;
            b.lane = (Math.random() - 0.5) * 0.76;
          }
        }
        const bx = cx + b.lane * (halfW - 10) + Math.sin(timeSec * b.wobble + b.phase) * 2.5;
        const by = bioY + bioH - 8 - b.life * (bioH * 0.72);
        const alpha = Math.sin(b.life * Math.PI) * 0.72;
        simCtx.beginPath();
        simCtx.arc(bx, by, b.r, 0, Math.PI * 2);
        simCtx.fillStyle = `rgba(242, 255, 222, ${alpha.toFixed(3)})`;
        simCtx.fill();
      }

      // Bottom micro-sparger & LED bar
      simCtx.fillStyle = "rgba(244, 255, 220, 0.82)";
      roundRectPath(simCtx, cx - halfW * 0.52, bioY + bioH - 8, colW * 0.52, 3.5, 2);
      simCtx.fill();
      simCtx.restore();

      // Borosilicate outer glass outline & specular highlight
      roundRectPath(simCtx, cx - halfW, bioY, colW, bioH, 12);
      simCtx.strokeStyle = state.step === 2 ? "#A7D94B" : "rgba(167, 217, 75, 0.48)";
      simCtx.lineWidth = state.step === 2 ? 1.8 : 1.25;
      simCtx.stroke();

      if (bp < 0.7) {
        simCtx.fillStyle = `rgba(255, 255, 255, ${(0.16 * (1 - bp)).toFixed(3)})`;
        roundRectPath(simCtx, cx - halfW + 7, bioY + 10, 4, bioH - 20, 2);
        simCtx.fill();
      }
      simCtx.restore();

      // 4. Recessed matte top diffuser cap (Stage 04)
      simCtx.save();
      roundRectPath(simCtx, cx - halfW * 1.02, capY, colW * 1.02, capH, 8);
      simCtx.fillStyle = bp > 0.5 ? "rgba(167, 217, 75, 0.12)" : "#121C18";
      simCtx.fill();
      simCtx.strokeStyle = state.step === 3 ? "#A7D94B" : "rgba(220, 232, 217, 0.3)";
      simCtx.lineWidth = 1.3;
      simCtx.stroke();

      // Laminar treated air plumes leaving top cap
      simCtx.strokeStyle =
        state.step === 3 ? "rgba(167, 217, 75, 0.72)" : "rgba(167, 217, 75, 0.3)";
      simCtx.lineWidth = 1.25;
      simCtx.setLineDash([4, 5]);
      simCtx.lineDashOffset = -timeSec * 26 * speed;
      [-0.36, 0, 0.36].forEach((off) => {
        const sx = cx + off * halfW;
        simCtx.beginPath();
        simCtx.moveTo(sx, capY - 2);
        simCtx.quadraticCurveTo(sx + off * 14, capY - 18, sx + off * 32, capY - 32);
        simCtx.stroke();
      });
      simCtx.setLineDash([]);
      simCtx.restore();

      // 5. Physically accurate air & particulate streamlines
      const yExitTop = capY - 30;
      const bioLiquidMid = bioY + bioH * 0.48;

      for (let i = 0; i < MAX_AIR; i++) {
        const p = airParticles[i];
        if (!state.reducedMotion) {
          p.t += dtSec * 0.165 * p.speedVar * speed;
        }

        if (p.isDust && p.t >= 0.22) {
          const trapX = cx + p.side * (halfW - 5 - filterWallW * 0.45);
          const trapY = baseY + baseH * p.entryFrac;
          pushCaptureRing(trapX, trapY);
          Object.assign(p, spawnAirParticle(0));
          continue;
        }

        if (p.t >= 1) {
          Object.assign(p, spawnAirParticle(0));
          continue;
        }

        let px = cx;
        let py = baseY + baseH * p.entryFrac;
        let color = "rgba(140, 184, 168, 0.8)";

        if (p.t < 0.26) {
          const k = p.t / 0.26;
          const startX = cx + p.side * (halfW + 32);
          const endX = cx + p.lane * (innerPlenumHalfW * 0.72);
          px = startX + (endX - startX) * k;
          py = baseY + baseH * p.entryFrac;
          if (p.isDust) color = "rgba(217, 167, 106, 0.9)";
        } else if (p.t < 0.86) {
          const k = (p.t - 0.26) / 0.6;
          const yStart = baseY + baseH * p.entryFrac;
          py = yStart + (capY - yStart) * k;
          const sway = py < collarY ? Math.sin(timeSec * 2.6 + p.phase + k * 6) * 4 : 0;
          const spread = py < collarY ? halfW * 0.64 : innerPlenumHalfW * 0.68;
          px = cx + p.lane * spread + sway;

          if (py < bioLiquidMid) {
            color = "rgba(182, 236, 88, 0.95)";
          } else if (py < collarY) {
            color = "rgba(167, 217, 75, 0.88)";
          }
        } else {
          const k = (p.t - 0.86) / 0.14;
          px = cx + p.lane * (halfW * 0.64 + k * 34);
          py = capY + (yExitTop - capY) * k;
          color = `rgba(182, 236, 88, ${(0.95 * (1 - k * 0.7)).toFixed(3)})`;
        }

        simCtx.beginPath();
        simCtx.arc(px, py, p.r, 0, Math.PI * 2);
        simCtx.fillStyle = color;
        simCtx.fill();
      }

      // Micro-capture rings on pleated filtration walls
      for (let i = 0; i < captureRings.length; i++) {
        const r = captureRings[i];
        if (r.life <= 0) continue;
        r.life = Math.max(0, r.life - dtSec * 2.8);
        simCtx.beginPath();
        simCtx.arc(r.x, r.y, (1 - r.life) * 6 + 1.5, 0, Math.PI * 2);
        simCtx.strokeStyle = `rgba(217, 167, 106, ${(r.life * 0.65).toFixed(3)})`;
        simCtx.lineWidth = 1;
        simCtx.stroke();
      }

      // 6. Right-margin architectural callouts
      drawRightCallout(g, capY + capH * 0.5, "04", "RELEASE", 3, monoFontFamily);
      drawRightCallout(g, bioY + bioH * 0.52, "03", "ALGAE", 2, monoFontFamily);
      drawRightCallout(g, baseY + baseH * 0.34, "02", "FILTER", 1, monoFontFamily);
      drawRightCallout(g, baseY + baseH * 0.78, "01", "INTAKE", 0, monoFontFamily);
    };

    // 2. Ambient floating microalgae particles (#fx)
    let fxW = 0;
    let fxH = 0;
    let dots: AmbientDot[] = [];

    const resizeFx = () => {
      if (!fxCanvas || !fxCtx || reduced) return;
      // Soft ambient dots need only 1x backing resolution to avoid excessive full-section clearRect fill-rate.
      fxW = sec.clientWidth;
      fxH = sec.clientHeight;
      if (fxW <= 0 || fxH <= 0) return;
      fxCanvas.width = Math.round(fxW);
      fxCanvas.height = Math.round(fxH);
      fxCtx.setTransform(1, 0, 0, 1, 0, 0);

      const count = fxW < 768 ? 16 : 28;
      dots = Array.from({ length: count }, () => ({
        x: Math.random() * fxW,
        y: Math.random() * fxH,
        r: Math.random() * 1.8 + 0.8,
        vx: (Math.random() - 0.5) * 0.12,
        vy: -(Math.random() * 0.2 + 0.05),
        a: Math.random() * 0.24 + 0.1,
      }));
    };

    const drawFx = (dtSec: number) => {
      if (!fxCtx || reduced || fxW <= 0 || fxH <= 0) return;
      fxCtx.clearRect(0, 0, fxW, fxH);
      const dtScale = dtSec * 60;
      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        d.x += d.vx * dtScale;
        d.y += d.vy * dtScale;
        if (d.y < -8) {
          d.y = fxH + 8;
          d.x = Math.random() * fxW;
        }
        if (d.x < -8) d.x = fxW + 8;
        if (d.x > fxW + 8) d.x = -8;
        fxCtx.beginPath();
        fxCtx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        fxCtx.fillStyle = `rgba(167, 217, 75, ${d.a})`;
        fxCtx.fill();
      }
    };

    // 3. Direct canvas zone hover & click
    const onSimMove = (e: PointerEvent) => {
      const rect = simCanvas.getBoundingClientRect();
      state.hoverZone = zoneAtY(e.clientY - rect.top);
    };
    const onSimLeave = () => {
      state.hoverZone = -1;
    };
    const onSimClick = (e: MouseEvent) => {
      const rect = simCanvas.getBoundingClientRect();
      const z = zoneAtY(e.clientY - rect.top);
      if (z !== -1) selectStep(z, true);
    };
    simCanvas.addEventListener("pointermove", onSimMove, { passive: true });
    simCanvas.addEventListener("pointerleave", onSimLeave);
    simCanvas.addEventListener("click", onSimClick);

    // 4. Stage hover pause for auto-cycle
    const onStageEnter = () => {
      state.stageHovered = true;
    };
    const onStageLeave = () => {
      state.stageHovered = false;
    };
    stage?.addEventListener("pointerenter", onStageEnter);
    stage?.addEventListener("pointerleave", onStageLeave);

    // 5. Scoped pointer spotlights
    const spotlightEls = Array.from(sec.querySelectorAll<HTMLElement>(".tech-v2-spotlight"));
    const spotlightHandlers = spotlightEls.map((el) => {
      const move = (e: PointerEvent) => {
        const rect = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${(e.clientX - rect.left).toFixed(1)}px`);
        el.style.setProperty("--my", `${(e.clientY - rect.top).toFixed(1)}px`);
        el.style.setProperty("--spot-opacity", "1");
      };
      const leave = () => {
        el.style.setProperty("--spot-opacity", "0");
      };
      el.addEventListener("pointermove", move, { passive: true });
      el.addEventListener("pointerleave", leave);
      return { el, move, leave };
    });

    // 6. Scoped scroll-triggered kinetic reveals
    const revealEls = Array.from(sec.querySelectorAll<HTMLElement>(".tech-v2-rv, .tech-v2-split"));
    const revealIo = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            revealIo.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 },
    );
    revealEls.forEach((el) => {
      if (reduced) el.classList.add("is-in");
      else revealIo.observe(el);
    });

    // 7. Scoped keyboard shortcuts (1–4, ArrowLeft/ArrowRight when #technology is visible)
    const onKeyDown = (e: KeyboardEvent) => {
      if (!state.isVisible) return;
      const active = document.activeElement;
      const tag = active?.tagName;
      if (tag && ["INPUT", "TEXTAREA", "SELECT", "SUMMARY"].includes(tag)) return;
      if (active?.getAttribute("role") === "tab" && !sec.contains(active)) return;
      if (e.key >= "1" && e.key <= "4") {
        selectStep(Number(e.key) - 1, true);
      } else if (e.key === "ArrowRight") {
        selectStep(state.step + 1, true);
      } else if (e.key === "ArrowLeft") {
        selectStep(state.step - 1, true);
      }
    };
    document.addEventListener("keydown", onKeyDown);

    // 8. ResizeObserver + font-ready glider & canvas sync
    let resizeRaf = 0;
    const handleResize = () => {
      if (resizeRaf) window.cancelAnimationFrame(resizeRaf);
      resizeRaf = window.requestAnimationFrame(() => {
        resizeRaf = 0;
        resizeSim();
        resizeFx();
        positionGlider(state.step);
        if (reduced) updateAndDrawSim(0, 0);
      });
    };
    window.addEventListener("resize", handleResize, { passive: true });
    let ro: ResizeObserver | null = null;
    if ("ResizeObserver" in window) {
      ro = new ResizeObserver(handleResize);
      if (viewportRef.current) ro.observe(viewportRef.current);
      if (tablistRef.current) ro.observe(tablistRef.current);
    }
    document.fonts?.ready
      .then(() => {
        if (kickerEl) {
          monoFontFamily = window.getComputedStyle(kickerEl).fontFamily || monoFontFamily;
        }
        positionGlider(state.step);
        if (reduced) updateAndDrawSim(0, 0);
      })
      .catch(() => {});

    // 9. Unified 60fps scheduler paused when offscreen or document.hidden
    let rafId = 0;
    let lastTime = performance.now();

    const masterFrame = (now: number) => {
      if (!state.isVisible || document.hidden) {
        rafId = 0;
        return;
      }

      const dtMs = Math.min(50, Math.max(1, now - lastTime));
      const dtSec = dtMs * 0.001;
      const timeSec = now * 0.001;
      lastTime = now;

      const smooth = 1 - Math.exp(-dtSec * 6.5);
      state.curSpeed += (AIRFLOW_PROFILES[state.airflow].speed - state.curSpeed) * smooth;
      state.curBlueprint += ((state.renderMode === "blueprint" ? 1 : 0) - state.curBlueprint) * smooth;

      if (state.autoCycle && !state.stageHovered && !state.reducedMotion) {
        state.cycleElapsed += dtMs;
        if (state.cycleElapsed >= CYCLE_DURATION_MS) {
          selectStep(state.step + 1, true);
        }
      }
      if (cycleFillRef.current) {
        const pct = state.autoCycle
          ? Math.min(100, (state.cycleElapsed / CYCLE_DURATION_MS) * 100)
          : 0;
        cycleFillRef.current.style.width = `${pct.toFixed(1)}%`;
      }

      updateAndDrawSim(dtSec, timeSec);
      drawFx(dtSec);

      rafId = window.requestAnimationFrame(masterFrame);
    };

    const startLoop = () => {
      if (reduced) {
        updateAndDrawSim(0, 0);
        return;
      }
      if (!rafId && state.isVisible && !document.hidden) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(masterFrame);
      }
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const visIo = new IntersectionObserver(
      (entries) => {
        const visible = Boolean(entries[0]?.isIntersecting);
        state.isVisible = visible;
        if (visible) startLoop();
        else stopLoop();
      },
      { threshold: 0.02 },
    );
    visIo.observe(sec);

    const onVisibilityChange = () => {
      if (document.hidden) stopLoop();
      else if (state.isVisible) startLoop();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    // Initial sizing & static render
    resizeSim();
    resizeFx();
    updateAndDrawSim(0, 0);
    const gliderInitRaf = window.requestAnimationFrame(() => positionGlider(state.step));

    return () => {
      stopLoop();
      if (initReducedRaf) window.cancelAnimationFrame(initReducedRaf);
      if (resizeRaf) window.cancelAnimationFrame(resizeRaf);
      window.cancelAnimationFrame(gliderInitRaf);
      visIo.disconnect();
      revealIo.disconnect();
      ro?.disconnect();
      window.removeEventListener("resize", handleResize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      document.removeEventListener("keydown", onKeyDown);
      simCanvas.removeEventListener("pointermove", onSimMove);
      simCanvas.removeEventListener("pointerleave", onSimLeave);
      simCanvas.removeEventListener("click", onSimClick);
      stage?.removeEventListener("pointerenter", onStageEnter);
      stage?.removeEventListener("pointerleave", onStageLeave);
      spotlightHandlers.forEach(({ el, move, leave }) => {
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerleave", leave);
      });
    };
  }, [positionGlider, selectStep]);

  const activeFlow = FLOW_STEPS[step] ?? FLOW_STEPS[2];

  const activatePillar = (targetStep: number) => {
    selectStep(targetStep, true);
    stageRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  return (
    <section
      id="technology"
      ref={sectionRef}
      data-theme="dark"
      className="s d tech-v2-section"
    >
      <canvas id="fx" ref={fxCanvasRef} className="tech-v2-fx" aria-hidden="true" />

      <div className="tech-v2-inner tech-v2-root">
        {/* Editorial Header */}
        <div className="tech-v2-header-grid">
          <div className="tech-v2-header-title">
            <div className="tech-v2-rv tech-v2-kicker">
              <span className="tech-v2-kicker-dot" aria-hidden="true" />
              <span>03 / Technology</span>
            </div>

            <h2 className="tech-v2-split tech-v2-headline">
              {HEADLINE_WORDS.map((word, idx) => (
                <span key={`${word.text}-${idx}`}>
                  <span className="tech-v2-w">
                    <span style={{ transitionDelay: `${(idx * 0.045).toFixed(3)}s` }}>
                      {word.algae ? (
                        <span className="tech-v2-algae">{word.text}</span>
                      ) : (
                        word.text
                      )}
                    </span>
                  </span>
                  {idx < HEADLINE_WORDS.length - 1 ? " " : ""}
                </span>
              ))}
            </h2>
          </div>

          <div className="tech-v2-header-copy">
            <p className="tech-v2-rv tech-v2-intro" style={{ transitionDelay: "0.08s" }}>
              Microalgae use calibrated light to utilise dissolved CO₂ and water through natural
              photosynthesis. OxyGenX AER houses a living culture in a transparent photobioreactor
              seated directly above a modular mechanical filtration stage.
            </p>
          </div>
        </div>

        {/* Interactive Column Architecture Stage */}
        <div
          id="pathway-stage"
          ref={stageRef}
          className="tech-v2-rv tech-v2-stage tech-v2-spotlight"
        >
          {/* Left: High-DPI Physical Cutaway Simulator */}
          <div className="tech-v2-sim-col">
            <div
              id="sim-viewport"
              ref={viewportRef}
              data-mode={renderMode}
              className="tech-v2-viewport"
            >
              <canvas
                id="column-sim-canvas"
                ref={simCanvasRef}
                className="tech-v2-sim-canvas"
                role="img"
                aria-label="Accurate vertical cross-section of OxyGenX AER showing 360 degree lower intake, concentric pleated filtration walls trapping particulates, central radial impeller, illuminated microalgae bubble column converting CO2 to O2, and recessed top diffuser release"
              />
            </div>

            {/* Control Bar */}
            <div className="tech-v2-controls-bar">
              <div className="tech-v2-seg-group" role="group" aria-label="Airflow speed">
                <button
                  type="button"
                  data-airflow="quiet"
                  aria-pressed={airflow === "quiet"}
                  className="airflow-btn tech-v2-seg-btn"
                  onClick={() => setAirflow("quiet")}
                >
                  Quiet
                </button>
                <button
                  type="button"
                  data-airflow="balanced"
                  aria-pressed={airflow === "balanced"}
                  className="airflow-btn tech-v2-seg-btn"
                  onClick={() => setAirflow("balanced")}
                >
                  Normal
                </button>
                <button
                  type="button"
                  data-airflow="boost"
                  aria-pressed={airflow === "boost"}
                  className="airflow-btn tech-v2-seg-btn"
                  onClick={() => setAirflow("boost")}
                >
                  Boost
                </button>
              </div>

              <div className="tech-v2-seg-group" role="group" aria-label="Diagram view">
                <button
                  id="mode-cutaway-btn"
                  type="button"
                  aria-pressed={renderMode === "cutaway"}
                  className="tech-v2-seg-btn"
                  onClick={() => setRenderMode("cutaway")}
                >
                  Cutaway
                </button>
                <button
                  id="mode-blueprint-btn"
                  type="button"
                  aria-pressed={renderMode === "blueprint"}
                  className="tech-v2-seg-btn"
                  onClick={() => setRenderMode("blueprint")}
                >
                  X-Ray
                </button>
              </div>
            </div>
          </div>

          {/* Right: Step Selector & Scientific Readout */}
          <div className="tech-v2-info-col">
            <div
              id="flow-tablist"
              ref={tablistRef}
              className="tech-v2-tablist"
              role="tablist"
              aria-label="Purification Pathway Steps"
            >
              <span id="tab-glider" ref={gliderRef} className="tech-v2-tab-glider" aria-hidden="true" />
              {FLOW_STEPS.map((flow, idx) => {
                const isActive = idx === step;
                return (
                  <button
                    key={flow.badge}
                    ref={(el) => {
                      tabBtnRefs.current[idx] = el;
                    }}
                    type="button"
                    data-flow-step={idx}
                    role="tab"
                    id={`tech-flow-tab-${idx}`}
                    aria-selected={isActive}
                    aria-controls="flow-readout"
                    className={`flow-step-btn tech-v2-tab-btn${isActive ? " is-active" : ""}`}
                    onClick={() => selectStep(idx, true)}
                  >
                    {flow.tabLabel}
                  </button>
                );
              })}
            </div>

            <div
              id="flow-readout"
              ref={readoutRef}
              role="tabpanel"
              aria-labelledby={`tech-flow-tab-${step}`}
              className="tech-v2-readout"
            >
              <span id="flow-badge" className="tech-v2-flow-badge">
                {activeFlow.badge}
              </span>
              <h3 id="flow-title" className="tech-v2-flow-title">
                {activeFlow.title}
              </h3>
              <p id="flow-body" className="tech-v2-flow-body">
                {activeFlow.body}
              </p>
            </div>

            <div className="tech-v2-meta-foot">
              <div className="tech-v2-meta-row">
                <div className="tech-v2-legend">
                  <span className="tech-v2-legend-item">
                    <span className="tech-v2-swatch tech-v2-swatch--dust" aria-hidden="true" />
                    Dust
                  </span>
                  <span className="tech-v2-legend-item">
                    <span className="tech-v2-swatch tech-v2-swatch--co2" aria-hidden="true" />
                    CO₂
                  </span>
                  <span className="tech-v2-legend-item">
                    <span className="tech-v2-swatch tech-v2-swatch--air" aria-hidden="true" />
                    Treated Air
                  </span>
                </div>

                <div className="tech-v2-cycle-controls">
                  <button
                    id="cycle-toggle-btn"
                    type="button"
                    aria-pressed={autoCycle}
                    className="tech-v2-cycle-btn"
                    onClick={() => setAutoCycle((prev) => !prev)}
                  >
                    <span
                      id="cycle-dot"
                      className={`tech-v2-cycle-dot${autoCycle ? " is-on" : ""}`}
                      aria-hidden="true"
                    />
                    <span id="cycle-label">{autoCycle ? "Auto" : "Manual"}</span>
                  </button>
                  <button
                    id="step-prev-btn"
                    type="button"
                    aria-label="Previous step"
                    className="tech-v2-nav-btn"
                    onClick={() => selectStep(step - 1, true)}
                  >
                    <ChevronLeft size={14} strokeWidth={2} aria-hidden="true" />
                  </button>
                  <button
                    id="step-next-btn"
                    type="button"
                    aria-label="Next step"
                    className="tech-v2-nav-btn"
                    onClick={() => selectStep(step + 1, true)}
                  >
                    <ChevronRight size={14} strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="tech-v2-progress-track">
                <div id="cycle-progress-fill" ref={cycleFillRef} className="tech-v2-progress-fill" />
              </div>

              <p className="tech-v2-disclaimer">
                Illustrative cross-section. Final certified filter grade and quantitative
                performance metrics will be published only after formal independent testing.
              </p>
            </div>
          </div>
        </div>

        {/* 3 Scientific Pillar Cards */}
        <div className="tech-v2-pillars-grid" id="tech-pillars-grid">
          {TECH_PILLARS.map((pillar, idx) => (
            <article
              key={pillar.code}
              tabIndex={0}
              role="button"
              data-pillar-idx={idx}
              data-target-step={pillar.targetStep}
              data-linked-active={String(activeFlow.linkedPillar === idx)}
              aria-label={`Inspect ${pillar.title} in column diagram`}
              className="tech-v2-rv tech-v2-pillar tech-v2-spotlight"
              style={{ transitionDelay: `${(0.06 * idx).toFixed(2)}s` }}
              onClick={() => activatePillar(pillar.targetStep)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  activatePillar(pillar.targetStep);
                }
              }}
            >
              <div className="tech-v2-pillar-head">
                <span className="tech-v2-pillar-code">{pillar.code}</span>
                {pillar.icon === "leaf" ? (
                  <Leaf size={16} strokeWidth={1.85} className="tech-v2-pillar-icon" aria-hidden="true" />
                ) : pillar.icon === "flask" ? (
                  <FlaskConical size={16} strokeWidth={1.85} className="tech-v2-pillar-icon" aria-hidden="true" />
                ) : (
                  <Layers size={16} strokeWidth={1.85} className="tech-v2-pillar-icon" aria-hidden="true" />
                )}
              </div>

              <div className="tech-v2-pillar-body">
                <h3 className="tech-v2-pillar-title">{pillar.title}</h3>
                <p className="tech-v2-pillar-copy">{pillar.body}</p>
              </div>

              <span className="tech-v2-pillar-laser" aria-hidden="true" />
            </article>
          ))}
        </div>
      </div>

      {children ? <div className="tech-v2-extras">{children}</div> : null}
    </section>
  );
}
