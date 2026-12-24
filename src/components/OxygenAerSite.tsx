"use client";

import Link from "next/link";
import { ChevronDown, User } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type SyntheticEvent,
} from "react";
import {
  ENQUIRY_OPTIONS,
  EnquirySelect,
  type EnquiryOption,
} from "@/components/EnquirySelect";
import { HoverFieldHint } from "@/components/HoverFieldHint";
import { STORE_CONFIG } from "@/constants/store";
import { AER_FAQS } from "@/lib/seo";

const TOTAL_FRAMES = 240;
const getFrameUrl = (idx: number) => `/aer/frames/f_${String(idx).padStart(3, "0")}.webp`;

const POINTERS: [string, number, number, 0 | 1][] = [
  ["Top cover", 640, 68, 0],
  ["Algae chamber", 640, 190, 1],
  ["Connector plate", 640, 284, 0],
  ["Mesh filter ring", 640, 320, 1],
  ["Pleated filter", 640, 385, 0],
  ["Fan and motor", 640, 447, 1],
  ["Perforated housing", 640, 540, 0],
  ["Control board", 640, 608, 1],
  ["Base", 640, 637, 0],
];

const AER_SPEC_ROWS: ReadonlyArray<readonly [string, string]> = [
  ["System architecture", "HEPA 13 + Microalgae Photobioreactor Bio-Hybrid"],
  ["Coverage area", "350 – 450 sq.ft. (target indoor envelope)"],
  [
    "Filtration stage",
    "Replaceable multi-stage mechanical HEPA 13 + activated carbon architecture",
  ],
  [
    "Biological core",
    "Photosynthetic microalgae photobioreactor (CO₂ absorption & O₂ release)",
  ],
  ["Power consumption", "Low energy (filtration fan & cultivation lighting)"],
  ["Noise level", "< 35 dB (quiet operation target)"],
  [
    "Availability status",
    "Active prototype development, grant-backed R&D & patent application in progress",
  ],
  [
    "Dimensions, weight & CADR",
    "Pending final production unit & certified chamber testing",
  ],
];

const FOUNDERS = [
  {
    index: "01",
    name: "Paramrajsinh Dodiya",
    role: "Founder | Business & Strategy Lead",
    bio: "Leading the vision and strategic direction of OxyGenX AER, with a focus on business development, leadership, management, marketing, strategic partnerships and networking.",
  },
  {
    index: "02",
    name: "Jaydhvajsinh Chauhan",
    role: "Co-Founder | Technical & Operations Lead",
    bio: "Driving technical development, product engineering, experimentation and operational execution to transform innovative concepts into functional systems.",
  },
  {
    index: "03",
    name: "Darshit Tailor",
    role: "Co-Founder | Research Analyst",
    bio: "Contributing to scientific research, literature reviews, data analysis and research-based insights to support technology development and innovation.",
  },
] as const;

type CompareState = "yes" | "no" | "partial";

const COMPARISON_ROWS: ReadonlyArray<{
  feature: string;
  conventional: CompareState;
  algae: CompareState;
  oxygenx: CompareState;
  conventionalLabel?: string;
  algaeLabel?: string;
  oxygenxLabel?: string;
}> = [
  { feature: "Mechanical Filtration", conventional: "yes", algae: "partial", algaeLabel: "Limited", oxygenx: "yes" },
  { feature: "True H13 HEPA", conventional: "yes", algae: "no", algaeLabel: "Not inherent", oxygenx: "yes" },
  { feature: "Activated Carbon", conventional: "yes", algae: "no", algaeLabel: "Not inherent", oxygenx: "yes" },
  { feature: "Microalgae", conventional: "no", algae: "yes", oxygenx: "yes" },
  { feature: "CO₂ Uptake", conventional: "no", algae: "yes", oxygenx: "yes" },
  { feature: "Photosynthetic O₂ Generation", conventional: "no", algae: "yes", oxygenx: "yes" },
  {
    feature: "Biological + Mechanical",
    conventional: "no",
    algae: "no",
    algaeLabel: "Not inherent",
    oxygenx: "yes",
  },
  {
    feature: "All-in-One Biohybrid Concept",
    conventional: "no",
    algae: "no",
    algaeLabel: "Not inherent",
    oxygenx: "yes",
  },
];

const KEY_FEATURES = [
  "Multi Stage Advanced Air Filtration + Microalgae Hybrid Technology",
  "High-Efficiency Air Purification",
  "Natural Oxygen Enrichment",
  "Sustainable Biotechnology",
  "Low Energy Consumption",
  "Quiet Operation",
  "Eco-Friendly Design",
  "Replaceable Filter System",
] as const;

const SYSTEM_BENEFITS = [
  "Absorbs CO₂ and generates oxygen",
  "Target filtration for VOCs, SOx, NOx, PM2.5 & PM10*",
  "Removes fine dust and airborne particles",
  "Helps reduce indoor air pollutants",
  "Supports healthier indoor environments",
  "Promotes sustainable air purification",
  "Modern & compact design",
  "Easy maintenance",
] as const;

const APPLICATIONS = [
  {
    num: "01",
    title: "Homes & Residential Spaces",
    detail: "Living rooms, bedrooms, apartments and enclosed residential environments.",
  },
  {
    num: "02",
    title: "Corporate Offices",
    detail: "Workstations, meeting rooms, cabins, conference halls and shared workspaces.",
  },
  {
    num: "03",
    title: "Low-Ventilation Environments",
    detail: "Indoor spaces with limited fresh-air exchange and inadequate ventilation.",
  },
  {
    num: "04",
    title: "Stuffy & Enclosed Spaces",
    detail: "Rooms experiencing stagnant airflow and prolonged indoor occupancy.",
  },
  {
    num: "05",
    title: "Educational Institutions",
    detail: "Classrooms, libraries, lecture halls and laboratories.",
  },
  {
    num: "06",
    title: "Healthcare Facilities",
    detail: "Clinics, hospitals, waiting rooms and other indoor healthcare environments.",
  },
  {
    num: "07",
    title: "Commercial Spaces",
    detail: "Shops, showrooms, malls, business establishments and customer areas.",
  },
  {
    num: "08",
    title: "Research & Industrial Workspaces",
    detail:
      "Biotechnology laboratories, research facilities and selected industrial indoor environments.",
  },
  {
    num: "09",
    title: "Public & Shared Spaces",
    detail: "Reception areas, lounges, community spaces and indoor waiting areas.",
  },
] as const;

const UN_SDGS = [
  {
    num: "SDG 03",
    title: "Good Health and Well-Being",
    detail: "Improves indoor air quality and promotes better respiratory health and well-being.",
  },
  {
    num: "SDG 09",
    title: "Industry, Innovation and Infrastructure",
    detail:
      "Innovative integration of HEPA filtration and microalgae photobioreactor driving sustainable innovation.",
  },
  {
    num: "SDG 11",
    title: "Sustainable Cities and Communities",
    detail:
      "Contributes to cleaner, healthier indoor environments in homes, offices, schools, hospitals and public spaces.",
  },
  {
    num: "SDG 12",
    title: "Responsible Consumption and Production",
    detail:
      "Promotes eco-friendly solutions and reduces reliance on conventional air purification consumables.",
  },
  {
    num: "SDG 13",
    title: "Climate Action",
    detail:
      "Microalgae naturally assimilate CO₂ and release oxygen, supporting climate action.",
  },
] as const;

const MILESTONES = [
  {
    title: "Startup Foundation",
    detail:
      "OxyGenX AER began with a vision to rethink conventional air purification by bringing together biotechnology and engineering.",
  },
  {
    title: "The First Prototype",
    detail:
      "Built the original OxyGenX AER bio-hybrid prototype uniting mechanical filtration with an illuminated microalgae photobioreactor.",
  },
  {
    title: "SSIP Grant Recipient",
    detail:
      "Received support under the Student Startup and Innovation Policy (SSIP) for further development of our innovation.",
  },
  {
    title: "Winner – Venture Tank 2026 (IAR University)",
    detail:
      "Secured First Position at Venture Tank 2026, an innovation and entrepreneurship competition organized at the Institute of Advanced Research (IAR), Gandhinagar, for our bio-hybrid air purification concept.",
  },
  {
    title: "First Runner-Up – Biothon 2026 (Darshan University)",
    detail:
      "OxyGenX AER secured First Runner-Up at Biothon 2026, held as part of Frolic 2026 – State-Level Tech Fest, organized by Darshan University, Rajkot.",
  },
  {
    title: "Patent Application in Progress",
    detail:
      "Advancing our novel bio-hybrid approach through a design and process patent application alongside ongoing prototype testing.",
  },
] as const;

function CompareCell({ state, label }: { state: CompareState; label?: string }) {
  if (state === "yes") {
    return (
      <span className="cmp-status cmp-status--yes">
        <span aria-hidden="true">✓</span>
        <span>{label ?? "Included"}</span>
      </span>
    );
  }
  if (state === "partial") {
    return (
      <span className="cmp-status cmp-status--partial">
        <span aria-hidden="true">!</span>
        <span>{label ?? "Partial"}</span>
      </span>
    );
  }
  return (
    <span className="cmp-status cmp-status--no">
      <span aria-hidden="true">✕</span>
      <span>{label ?? "No"}</span>
    </span>
  );
}

const NAV_ITEMS = [
  { id: "home", label: "Home" },
  { id: "about", label: "About" },
  { id: "technology", label: "Technology" },
  { id: "product", label: "Product" },
  { id: "research", label: "Research" },
  { id: "journey", label: "Journey" },
  { id: "contact", label: "Contact" },
  { id: "faq", label: "FAQ" },
];

function SplitText({
  text,
  as = "h2",
  inCap = false,
}: {
  text: string;
  as?: "h1" | "h2";
  inCap?: boolean;
}) {
  const words = text.split(" ");
  const content = words.map((word, j) => (
    <span key={`${word}-${j}`}>
      <span className="w">
        <span style={{ transitionDelay: `${j * 60}ms` }}>{word}</span>
      </span>
      {j < words.length - 1 ? " " : ""}
    </span>
  ));

  const cls = inCap ? undefined : "split";
  return as === "h1" ? <h1 className={cls}>{content}</h1> : <h2 className={cls}>{content}</h2>;
}

export function OxygenAerSite() {
  const rootRef = useRef<HTMLDivElement>(null);
  const homeRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labsRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLSpanElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const linksRef = useRef<HTMLDivElement>(null);
  const indRef = useRef<HTMLElement>(null);
  const techRef = useRef<HTMLElement>(null);
  const fxRef = useRef<HTMLCanvasElement>(null);
  const tlRef = useRef<HTMLOListElement>(null);
  const journeyGridRef = useRef<HTMLDivElement>(null);
  const journeyMediaRef = useRef<HTMLElement>(null);
  const loadRef = useRef<HTMLDivElement>(null);
  const loadBarRef = useRef<HTMLElement>(null);

  const [status, setStatus] = useState(
    "This form does not send yet. It copies your enquiry so you can paste it into an email."
  );
  const [submitting, setSubmitting] = useState(false);
  const [enquiryType, setEnquiryType] = useState<EnquiryOption>(ENQUIRY_OPTIONS[0]);
  const [showAllFaqs, setShowAllFaqs] = useState(false);
  const [activeFaqIndex, setActiveFaqIndex] = useState<number | null>(null);

  const initialFaqs = AER_FAQS.slice(0, 8);
  const extraFaqs = AER_FAQS.slice(8);

  const handleFaqSummaryClick = (
    event: ReactMouseEvent<HTMLElement>,
    faqIndex: number
  ) => {
    event.preventDefault();
    setActiveFaqIndex((prev) => (prev === faqIndex ? null : faqIndex));
  };

  const handleFaqToggle = (
    event: SyntheticEvent<HTMLDetailsElement>,
    faqIndex: number
  ) => {
    const isNowOpen = event.currentTarget.open;
    setActiveFaqIndex((prev) => {
      if (isNowOpen) {
        return prev === faqIndex ? prev : faqIndex;
      }
      return prev === faqIndex ? null : prev;
    });
  };

  const [authSession, setAuthSession] = useState<{
    authenticated: boolean;
    fullName: string;
  }>({ authenticated: false, fullName: "" });

  useEffect(() => {
    let active = true;
    const loadAuthSession = async () => {
      try {
        const res = await fetch("/api/auth/session", { cache: "no-store" });
        if (!active || !res.ok) return;
        const data = (await res.json()) as {
          authenticated?: boolean;
          user?: { fullName?: string; email?: string } | null;
        };
        setAuthSession({
          authenticated: Boolean(data.authenticated),
          fullName: data.user?.fullName || data.user?.email || "",
        });
      } catch {
        // Ignore transient session lookup failures on initial page load
      }
    };
    void loadAuthSession();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const cv = canvasRef.current;
    const cx = cv?.getContext("2d");
    const hEl = homeRef.current;
    const stEl = stageRef.current;
    if (!root || !cv || !cx || !hEl || !stEl) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const caps = Array.from(root.querySelectorAll<HTMLElement>(".cap"));
    const labEls = Array.from(root.querySelectorAll<HTMLElement>(".lab"));
    const navLinks = Array.from(root.querySelectorAll<HTMLAnchorElement>(".aer-nav-links a"));
    const sections = Array.from(root.querySelectorAll<HTMLElement>("section"));

    // 1. Pre-decode all 240 WebP frames upfront (matching OxyGenX AER.html) so scrolling never stalls or skips
    const images: (HTMLImageElement | null)[] = Array.from({ length: TOTAL_FRAMES }, () => null);
    const loaded: boolean[] = Array.from({ length: TOTAL_FRAMES }, () => false);
    let settledCount = 0;
    let loadDone = false;

    const finishLoad = () => {
      if (loadDone) return;
      loadDone = true;
      loadRef.current?.classList.add("done");
      caps.forEach((c) => c.classList.add("split"));
      requestDraw(true);
    };

    const getNearestFrame = (idx: number): HTMLImageElement | null => {
      const clamped = Math.max(0, Math.min(TOTAL_FRAMES - 1, idx));
      if (loaded[clamped] && images[clamped]) return images[clamped];
      for (let off = 1; off < TOTAL_FRAMES; off++) {
        if (clamped - off >= 0 && loaded[clamped - off] && images[clamped - off]) {
          return images[clamped - off];
        }
        if (clamped + off < TOTAL_FRAMES && loaded[clamped + off] && images[clamped + off]) {
          return images[clamped + off];
        }
      }
      return null;
    };

    let cancelled = false;
    const loadOne = (idx: number): Promise<void> =>
      new Promise((resolve) => {
        if (cancelled) {
          resolve();
          return;
        }
        const img = new Image();
        img.decoding = "async";
        img.src = getFrameUrl(idx);

        const markSettled = (ok: boolean) => {
          if (cancelled) {
            resolve();
            return;
          }
          if (ok) {
            images[idx] = img;
            loaded[idx] = true;
          }
          settledCount += 1;

          if (loadBarRef.current) {
            loadBarRef.current.style.width = `${Math.round((settledCount / TOTAL_FRAMES) * 100)}%`;
          }

          if (idx === 0 || (ok && loadDone)) {
            requestDraw(false, true);
          }

          if (settledCount >= TOTAL_FRAMES) {
            finishLoad();
          }
          resolve();
        };

        img.onload = () => {
          if (typeof img.decode === "function") {
            img.decode().then(() => markSettled(true)).catch(() => markSettled(true));
          } else {
            markSettled(true);
          }
        };
        img.onerror = () => markSettled(false);
      });

    const preloadAllFrames = async () => {
      await loadOne(0);
      if (cancelled) return;

      let nextIdx = 1;
      const worker = async () => {
        while (!cancelled && nextIdx < TOTAL_FRAMES) {
          const idx = nextIdx++;
          await loadOne(idx);
        }
      };

      await Promise.all(Array.from({ length: 16 }, worker));
      if (!cancelled) {
        finishLoad();
      }
    };

    const failSafeTimer = window.setTimeout(finishLoad, 6000);
    void preloadAllFrames();

    // 2. Cached offscreen canvases & feather mask (zero per-frame canvas/gradient allocations)
    const ambientCanvas = document.createElement("canvas");
    ambientCanvas.width = 48;
    ambientCanvas.height = 27;
    const ambientCtx = ambientCanvas.getContext("2d");

    const featherCanvas = document.createElement("canvas");
    featherCanvas.width = 1280;
    featherCanvas.height = 720;
    const featherCtx = featherCanvas.getContext("2d");

    const maskCanvas = document.createElement("canvas");
    maskCanvas.width = 1280;
    maskCanvas.height = 720;
    const maskCtx = maskCanvas.getContext("2d");
    if (maskCtx) {
      const grad = maskCtx.createLinearGradient(0, 0, 1280, 0);
      grad.addColorStop(0, "#0000");
      grad.addColorStop(0.1, "#000");
      grad.addColorStop(0.9, "#000");
      grad.addColorStop(1, "#0000");
      maskCtx.fillStyle = grad;
      maskCtx.fillRect(0, 0, 1280, 720);
    }

    let drawFloat: number | undefined;
    let journeyFloat: number | undefined;
    let journeyTravelFloat: number | undefined;
    let lastTime = performance.now();
    let rafDrawId = 0;
    let dirtyScroll = true;
    let dirtyFrame = true;
    let lastDrawnK = -1;
    let prevW = -1;
    let prevH = -1;
    let prevCvTop = -1;
    let prevActiveId = "";
    let prevCapIdx = -1;
    let prevLabsShow = false;
    let lastNavLink: HTMLAnchorElement | null = null;
    const unrevealed = new Set<HTMLElement>();

    const draw = (now = performance.now()) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      // READ PHASE: measure DOM geometry upfront with zero interleaved DOM writes
      const hTop = hEl.getBoundingClientRect().top;
      const hH = hEl.offsetHeight;
      const stH = stEl.offsetHeight;
      const W = cv.clientWidth;
      const H = cv.clientHeight;
      const cvTop = cv.offsetTop;
      const winH = window.innerHeight;
      const d = Math.min(2, window.devicePixelRatio || 1);

      const syncUi = dirtyScroll;
      dirtyScroll = false;

      let activeId = "home";
      let tlProg: number | null = null;
      let jViewGoal: number | null = null;
      let jTravelGoal: number | null = null;
      const newlyRevealed: HTMLElement[] = [];

      if (journeyGridRef.current) {
        const gRect = journeyGridRef.current.getBoundingClientRect();
        jViewGoal = Math.min(1, Math.max(0, (winH - gRect.top) / Math.max(1, winH + gRect.height)));
        jTravelGoal = Math.min(
          1,
          Math.max(0, (winH * 0.65 - gRect.top) / Math.max(1, gRect.height - winH * 0.35)),
        );
      }

      if (syncUi) {
        for (const sec of sections) {
          if (sec.getBoundingClientRect().top < winH * 0.4) {
            activeId = sec.id;
          }
        }
        if (tlRef.current) {
          const lRect = tlRef.current.getBoundingClientRect();
          tlProg = Math.min(1, Math.max(0, (winH * 0.7 - lRect.top) / Math.max(1, lRect.height)));
        }
        if (unrevealed.size > 0) {
          for (const el of unrevealed) {
            if (el.getBoundingClientRect().top < winH * 0.94) {
              newlyRevealed.push(el);
            }
          }
        }
      }

      const denom = Math.max(1, hH - stH - 50);
      const t = Math.min(1, Math.max(0, -hTop / denom));
      const goal = still ? (t < 0.5 ? 0 : TOTAL_FRAMES - 1) : Math.min(1, t / 0.92) * (TOTAL_FRAMES - 1);

      // Same 0.16@60fps short glide as OxyGenX AER.html, frame-rate normalized
      if (still || drawFloat === undefined) {
        drawFloat = goal;
      } else {
        const alpha = 1 - Math.exp(-10.5 * dt);
        drawFloat += (goal - drawFloat) * alpha;
        if (Math.abs(goal - drawFloat) < 0.4) {
          drawFloat = goal;
        } else {
          requestDraw(false);
        }
      }

      if (jViewGoal !== null) {
        if (still || journeyFloat === undefined) {
          journeyFloat = jViewGoal;
        } else {
          const jAlpha = 1 - Math.exp(-10.5 * dt);
          journeyFloat += (jViewGoal - journeyFloat) * jAlpha;
          if (Math.abs(jViewGoal - journeyFloat) < 0.001) {
            journeyFloat = jViewGoal;
          } else {
            requestDraw(false);
          }
        }
      }

      if (jTravelGoal !== null) {
        if (still || journeyTravelFloat === undefined) {
          journeyTravelFloat = jTravelGoal;
        } else {
          const jAlpha = 1 - Math.exp(-10.5 * dt);
          journeyTravelFloat += (jTravelGoal - journeyTravelFloat) * jAlpha;
          if (Math.abs(jTravelGoal - journeyTravelFloat) < 0.001) {
            journeyTravelFloat = jTravelGoal;
          } else {
            requestDraw(false);
          }
        }
      }

      const k = Math.max(0, Math.min(TOTAL_FRAMES - 1, Math.round(drawFloat)));
      const sizeChanged = W !== prevW || H !== prevH || cvTop !== prevCvTop;

      // CANVAS + WRITE PHASE
      if (W > 0 && H > 0) {
        const targetW = Math.round(W * d);
        const targetH = Math.round(H * d);
        const bitmapResized = cv.width !== targetW || cv.height !== targetH;
        if (bitmapResized) {
          cv.width = targetW;
          cv.height = targetH;
        }

        const s = Math.min(Math.max(W / 1280, H / 720), H / 720);
        const x = (W - 1280 * s) / 2;
        const y = (H - 720 * s) / 2;
        const w = 1280 * s;
        const ih = 720 * s;

        if (k !== lastDrawnK || sizeChanged || bitmapResized || dirtyFrame) {
          dirtyFrame = false;
          const img = getNearestFrame(k);
          if (img && img.complete && img.naturalWidth) {
            lastDrawnK = k;
            cx.setTransform(d, 0, 0, d, 0, 0);

            if (x > 1 && ambientCtx && featherCtx) {
              ambientCtx.drawImage(img, 0, 0, 48, 27);
              const c2 = Math.max(W / 1280, H / 720);
              cx.drawImage(ambientCanvas, (W - 1280 * c2) / 2, (H - 720 * c2) / 2, 1280 * c2, 720 * c2);

              featherCtx.globalCompositeOperation = "copy";
              featherCtx.drawImage(img, 0, 0, 1280, 720);
              featherCtx.globalCompositeOperation = "destination-in";
              featherCtx.drawImage(maskCanvas, 0, 0);
              cx.drawImage(featherCanvas, x, y, w, ih);
            } else {
              cx.drawImage(img, x, y, w, ih);
            }
          }
        }

        if (sizeChanged) {
          prevW = W;
          prevH = H;
          prevCvTop = cvTop;
          labEls.forEach((e, j) => {
            const p = POINTERS[j];
            if (!p) return;
            const px = x + p[1] * s;
            const py = y + p[2] * s + cvTop;
            const lw = Math.min(110, W * 0.1);
            const off = 74 * s;
            e.style.setProperty("--w", `${lw}px`);
            e.style.top = `${py}px`;
            if (p[3]) {
              e.style.left = `${px + off}px`;
              e.style.right = "auto";
            } else {
              e.style.right = `${W - px + off}px`;
              e.style.left = "auto";
            }
          });
        }
      }

      const cIdx = t < 0.18 ? 0 : t < 0.34 ? 1 : t < 0.47 ? 2 : t < 0.6 ? 3 : t < 0.72 ? 4 : 5;
      if (cIdx !== prevCapIdx) {
        prevCapIdx = cIdx;
        caps.forEach((e, j) => e.classList.toggle("on", j === cIdx));
      }

      const labsShow = k > TOTAL_FRAMES * 0.82;
      if (labsShow !== prevLabsShow && labsRef.current) {
        prevLabsShow = labsShow;
        labsRef.current.className = labsShow ? "show" : "";
      }

      if (!still && journeyMediaRef.current) {
        if (journeyFloat !== undefined) {
          journeyMediaRef.current.style.setProperty("--jp", journeyFloat.toFixed(4));
        }
        if (journeyTravelFloat !== undefined) {
          journeyMediaRef.current.style.setProperty("--jt", journeyTravelFloat.toFixed(4));
        }
      }

      if (syncUi) {
        if (barRef.current) {
          barRef.current.style.transform = `scaleX(${t})`;
        }
        if (hintRef.current) {
          hintRef.current.style.opacity = t < 0.03 ? "1" : "0";
        }
        if (tlProg !== null && tlRef.current) {
          tlRef.current.style.setProperty("--p", String(tlProg));
        }
        if (newlyRevealed.length > 0) {
          for (const el of newlyRevealed) {
            el.classList.add("in");
            unrevealed.delete(el);
            io.unobserve(el);
          }
        }
        if (activeId !== prevActiveId || sizeChanged) {
          prevActiveId = activeId;
          let activeAnchor: HTMLAnchorElement | null = null;
          navLinks.forEach((a) => {
            const isOn = a.hash === `#${activeId}`;
            a.classList.toggle("on", isOn);
            if (isOn) activeAnchor = a;
          });
          if (activeAnchor && indRef.current) {
            const anchor = activeAnchor as HTMLAnchorElement;
            const left = anchor.offsetLeft;
            const width = anchor.offsetWidth;
            indRef.current.style.left = `${left}px`;
            indRef.current.style.width = `${width}px`;
            if (anchor !== lastNavLink && linksRef.current) {
              lastNavLink = anchor;
              linksRef.current.scrollTo({
                left: left - linksRef.current.clientWidth / 2 + width / 2,
                behavior: "smooth",
              });
            }
          }
        }
      }
    };

    function requestDraw(isScroll = false, isFrame = false) {
      if (isScroll) dirtyScroll = true;
      if (isFrame) dirtyFrame = true;
      if (!rafDrawId) {
        rafDrawId = window.requestAnimationFrame((now) => {
          rafDrawId = 0;
          draw(now);
        });
      }
    }

    // 3. IntersectionObserver reveals matching the exact reference .s h2 & .rv choreography
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const el = entry.target as HTMLElement;
            el.classList.add("in");
            unrevealed.delete(el);
            io.unobserve(el);
          }
        });
      },
      { threshold: 0.02, rootMargin: "0px 0px -3% 0px" }
    );

    root.querySelectorAll<HTMLElement>(".s h2").forEach((el) => {
      unrevealed.add(el);
      io.observe(el);
    });

    if (!still) {
      root
        .querySelectorAll<HTMLElement>(
          ".s p, .g > div, .founders-grid > div, .tech-pillar, .tech-compare-wrap, .chip-list li, .apps-grid > div, .sdg-card, .subhead, .journey-frame, .journey-caption, .contact-aside > div, img, ol li, details, dl, form",
        )
        .forEach((el) => {
          if (
            el.id === "st" ||
            el.id === "journey-img" ||
            el.classList.contains("faq-extra-item") ||
            el.classList.contains("brand-logo-img") ||
            (el.closest("details") && el.tagName !== "DETAILS")
          ) {
            return;
          }
          el.classList.add("rv");
          const siblings = el.parentElement ? Array.from(el.parentElement.children) : [];
          el.style.transitionDelay = `${(siblings.indexOf(el) % 4) * 90}ms`;
          unrevealed.add(el);
          io.observe(el);
        });
    }

    const onScroll = () => requestDraw(true);
    const onResize = () => requestDraw(true);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    document.fonts?.ready
      .then(() => {
        if (!cancelled) {
          prevActiveId = "";
          prevW = -1;
          requestDraw(true);
        }
      })
      .catch(() => {});
    requestDraw(true);

    labEls.forEach((el, j) => el.style.setProperty("--d", `${j * 80}ms`));

    // Magnetic button hover on fine pointers
    const pointerHandlers: Array<{ el: HTMLElement; move: (e: PointerEvent) => void; leave: () => void }> = [];
    if (!still && window.matchMedia("(pointer: fine)").matches) {
      root.querySelectorAll<HTMLElement>(".btn").forEach((b) => {
        const move = (e: PointerEvent) => {
          const r = b.getBoundingClientRect();
          b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.2}px, ${(e.clientY - r.top - r.height / 2) * 0.3}px)`;
        };
        const leave = () => {
          b.style.transform = "";
        };
        b.addEventListener("pointermove", move);
        b.addEventListener("pointerleave", leave);
        pointerHandlers.push({ el: b, move, leave });
      });
    }

    // 5. Drifting algae cells canvas inside #technology (active only when visible)
    let algaeVis = false;
    let algaeRaf = 0;
    let algaeObserver: IntersectionObserver | null = null;
    const fx = fxRef.current;
    const g = fx?.getContext("2d");
    const dots = Array.from({ length: 45 }, (_, idx) => [
      ((idx * 53) % 100) / 100,
      ((idx * 29) % 100) / 100,
      1 + (idx % 3),
    ]);

    const tickAlgae = (t: number) => {
      if (!algaeVis || !fx || !g) return;
      const W = fx.clientWidth;
      const H = fx.clientHeight;
      if (W > 0 && H > 0) {
        if (fx.width !== W || fx.height !== H) {
          fx.width = W;
          fx.height = H;
        }
        g.clearRect(0, 0, W, H);
        g.fillStyle = "#A7D94B55";
        for (const d of dots) {
          g.beginPath();
          g.arc(
            d[0] * W + Math.sin(t / 2400 + d[1] * 9) * 18,
            (((d[1] - (t * d[2]) / 400000) % 1) + 1) % 1 * H,
            d[2],
            0,
            Math.PI * 2
          );
          g.fill();
        }
      }
      algaeRaf = window.requestAnimationFrame(tickAlgae);
    };

    if (!still && techRef.current) {
      algaeObserver = new IntersectionObserver((entries) => {
        const v = entries[0]?.isIntersecting ?? false;
        if (v && !algaeVis) {
          algaeVis = true;
          algaeRaf = window.requestAnimationFrame(tickAlgae);
        } else if (!v) {
          algaeVis = false;
          window.cancelAnimationFrame(algaeRaf);
        }
      });
      algaeObserver.observe(techRef.current);
    }

    return () => {
      cancelled = true;
      window.clearTimeout(failSafeTimer);
      window.cancelAnimationFrame(rafDrawId);
      window.cancelAnimationFrame(algaeRaf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      io.disconnect();
      algaeObserver?.disconnect();
      pointerHandlers.forEach(({ el, move, leave }) => {
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerleave", leave);
      });
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);
    const name = String(formData.get("Name") ?? "");
    const email = String(formData.get("Email") ?? "");
    const subject = String(formData.get("Type") ?? "Product demo");
    const message = String(formData.get("Message") ?? "");

    setSubmitting(true);
    setStatus("Sending…");

    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, subject, message }),
      });

      if (res.ok) {
        setStatus("Enquiry sent and saved.");
        form.reset();
        setEnquiryType(ENQUIRY_OPTIONS[0]);
        return;
      }

      const text = [...formData.entries()].map((x) => `${x[0]}: ${x[1]}`).join("\n");
      await navigator.clipboard.writeText(text);
      setStatus("Enquiry copied. Paste it into an email to send it.");
    } catch {
      try {
        const text = [...formData.entries()].map((x) => `${x[0]}: ${x[1]}`).join("\n");
        await navigator.clipboard.writeText(text);
        setStatus("Enquiry copied. Paste it into an email to send it.");
      } catch {
        setStatus("Copy was blocked. Select your message text and copy it manually.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div ref={rootRef} className="aer-root">
      <div id="load" ref={loadRef}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/oxygenx/oxygenx-aer-logo-dark.png"
          alt="OxyGenX AER"
          width={1360}
          height={506}
          className="aer-load-logo brand-logo-img"
          loading="eager"
          decoding="sync"
        />
        <i ref={loadBarRef} />
      </div>

      <nav ref={navRef} className="aer-nav">
        <a href="#home" className="aer-brand-link" aria-label="OxyGenX AER — Home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/oxygenx/oxygenx-aer-logo-light.png"
            alt="OxyGenX AER"
            width={1360}
            height={506}
            className="aer-nav-logo brand-logo-img"
            loading="eager"
            decoding="sync"
          />
        </a>
        <div ref={linksRef} className="aer-nav-links">
          {NAV_ITEMS.map((item) => (
            <a key={item.id} href={`#${item.id}`}>
              {item.label}
            </a>
          ))}
          <i id="ind" ref={indRef} />
        </div>
        <div className="aer-nav-actions">
          <Link
            href={authSession.authenticated ? "/account" : "/auth/login?next=/"}
            className="nav-icon-btn nav-profile-btn"
            aria-label={authSession.authenticated ? "Manage account" : "Sign in or register"}
            title={authSession.authenticated ? authSession.fullName || "Account" : "Sign in"}
          >
            <User size={18} strokeWidth={1.85} />
            {authSession.authenticated ? <span className="nav-auth-dot" aria-hidden="true" /> : null}
          </Link>
        </div>
      </nav>

      <main>
        <section id="home" ref={homeRef}>
        <div id="stage" ref={stageRef}>
          <canvas
            ref={canvasRef}
            aria-label="OxyGenX AER separating into its components"
          />
          <div id="labs" ref={labsRef}>
            {POINTERS.map((p) => (
              <div key={p[0]} className={`lab${p[3] ? "" : " l"}`}>
                <i />
                {p[0]}
              </div>
            ))}
          </div>

          <div className="cap on">
            <SplitText text="The future of air is alive." as="h1" inCap />
            <p>Meet OxyGenX AER, where living biology meets intelligent air purification.</p>
            <a className="btn" href="#product">
              Explore OxyGenX AER
            </a>
            <a className="btn" href="#technology">
              Discover our technology
            </a>
          </div>

          <div className="cap">
            <SplitText text="Living microalgae" inCap />
            <p>An active biological core designed around the natural capabilities of microalgae.</p>
          </div>

          <div className="cap">
            <SplitText text="Engineered architecture" inCap />
            <p>
              Purpose-designed components work together to support the air purification process.
            </p>
          </div>

          <div className="cap">
            <SplitText text="Advanced filtration" inCap />
            <p>The filtration stage is designed to support the removal of airborne particles.</p>
          </div>

          <div className="cap">
            <SplitText text="Airflow engineering" inCap />
            <p>
              An engineered system designed to support controlled air movement through the
              purifier.
            </p>
          </div>

          <div className="cap">
            <SplitText text="Every component. One living system." inCap />
          </div>

          <span id="hint" ref={hintRef}>
            Scroll to open it up
          </span>
          <div id="bar" ref={barRef} />
        </div>
      </section>

      <section className="s" id="about">
        <span className="section-kicker">
          Redefining Air Purification Through Nature and Biotechnology
        </span>
        <SplitText text="Better air begins with a different way of thinking." />
        <p>
          OxyGenX AER is a biotechnology-driven innovation venture developing a bio-hybrid indoor
          air purification system. By combining mechanical filtration with microalgae-based
          photobioreactor technology, we aim to address indoor air quality challenges through an
          integrated approach to particulate filtration and biological CO₂ utilization.
        </p>
        <div className="g">
          <div>
            <h3>Our Approach</h3>
            <p>
              What started as an idea to rethink conventional purifiers grew into a multidisciplinary
              team uniting environmental biotechnology and air-handling design.
            </p>
          </div>
          <div>
            <h3>Our Vision</h3>
            <p>
              To advance biotechnology-driven solutions for cleaner, healthier and more sustainable
              indoor environments.
            </p>
          </div>
          <div>
            <h3>Our Mission</h3>
            <p>
              To develop innovative bio-hybrid technologies through scientific research, engineering
              and continuous experimentation.
            </p>
          </div>
          <div>
            <h3>Global Alignment</h3>
            <p>
              Designed around five United Nations Sustainable Development Goals spanning respiratory
              health, clean innovation, urban resilience, responsible materials, and climate action.
            </p>
          </div>
        </div>

        <h3 className="subhead">Meet Our Founders</h3>
        <p className="sublead">
          Three innovators united by a vision to combine biotechnology and engineering for a
          cleaner, more sustainable future.
        </p>
        <div className="founders-grid">
          {FOUNDERS.map((founder) => (
            <div key={founder.name} className="founder-card">
              <span className="founder-index">{founder.index}</span>
              <h3>{founder.name}</h3>
              <span className="founder-role">{founder.role}</span>
              <p>{founder.bio}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="s d" id="technology" ref={techRef}>
        <canvas id="fx" ref={fxRef} aria-hidden="true" />
        <span className="section-kicker">Two Technologies. One Vision.</span>
        <SplitText text="Nature-Inspired Science. Engineered Innovation." />
        <p>
          OxyGenX AER integrates two complementary technologies into a unified bio-hybrid air
          purification system, pairing physical particulate filtration with a living microalgae
          photobioreactor.
        </p>

        <div className="tech-hero-grid">
          <div className="tech-pillars">
            <div className="tech-pillar">
              <h3>Mechanical Air Filtration</h3>
              <p>Captures airborne particulate pollutants through an advanced filtration system.</p>
            </div>
            <div className="tech-pillar">
              <h3>Microalgae Biotechnology</h3>
              <p>
                Utilizes photosynthetic microalgae to absorb CO₂ and release oxygen through
                photosynthesis.
              </p>
            </div>
            <div className="tech-pillar">
              <h3>Bio-Hybrid Integration</h3>
              <p>
                Combines mechanical filtration and biological processes into one integrated system
                for sustainable air purification.
              </p>
            </div>
          </div>

          <svg
            className="tech-diagram"
            viewBox="0 0 340 390"
            role="img"
            aria-label="Illustrative air path: intake, filtration, algae chamber, release"
          >
            <path
              id="p"
              d="M20 350H170V40H320"
              fill="none"
              stroke="#DCE8D955"
              strokeWidth="2"
              strokeDasharray="4 6"
            />
            <g fill="#0B211B" stroke="#A7D94B">
              <rect x="100" y="80" width="140" height="100" rx="8" />
              <rect x="100" y="220" width="140" height="60" rx="8" />
            </g>
            <g fill="#F6F6F0" fontSize="13" textAnchor="middle">
              <text x="170" y="135">
                Algae uses CO₂
              </text>
              <text x="170" y="254">
                Filtration
              </text>
              <text x="70" y="375">
                Indoor air enters
              </text>
              <text x="270" y="25">
                Treated air leaves
              </text>
            </g>
            <circle r="5" fill="#A7D94B">
              <animateMotion dur="5s" repeatCount="indefinite">
                <mpath href="#p" />
              </animateMotion>
            </circle>
          </svg>
        </div>

        <h3 className="subhead">What Makes OxyGenX AER Different?</h3>
        <p className="sublead">
          Two Technologies. One Integrated Solution — mechanical particulate filtration paired with
          living microalgae biotechnology.
        </p>

        <div className="tech-compare-wrap">
          <table className="tech-compare">
            <thead>
              <tr>
                <th scope="col">Feature</th>
                <th scope="col">Conventional</th>
                <th scope="col">Algae-Based</th>
                <th scope="col" className="is-highlight">
                  OxyGenX AER
                </th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.feature}>
                  <td>{row.feature}</td>
                  <td>
                    <CompareCell state={row.conventional} label={row.conventionalLabel} />
                  </td>
                  <td>
                    <CompareCell state={row.algae} label={row.algaeLabel} />
                  </td>
                  <td className="is-highlight">
                    <CompareCell state={row.oxygenx} label={row.oxygenxLabel} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p style={{ marginTop: 22 }}>
          <small>
            Illustrative airflow path. Underlying biological CO₂ utilization and mechanical
            filtration principles are supported by scientific research; integrated system performance
            remains subject to prototype testing and validation.
          </small>
        </p>
      </section>

      <section className="s" id="product">
        <span className="section-kicker">Cleaner Air. Healthier Living. Greener Future.</span>
        <SplitText text="OxyGenX AER" />
        <p className="product-lead">
          OxyGenX AER brings together engineering and biotechnology in a single innovative system,
          integrating advanced air filtration with living microalgae to tackle indoor air pollution
          while supporting a more sustainable approach to air purification.
        </p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          id="hero"
          src="/aer/stills/img_0.webp"
          width={1376}
          height={768}
          alt="OxyGenX AER assembled on a wooden table"
        />
        <div className="g">
          <div>
            <h3>Living chamber</h3>
            <p>A transparent photobioreactor vessel that keeps the green culture in view.</p>
          </div>
          <div>
            <h3>Layered filtration</h3>
            <p>Multi-stage mechanical filtration and activated carbon pathway built in.</p>
          </div>
          <div>
            <h3>Where it fits</h3>
            <p>Designed for homes, offices, classrooms, clinics, laboratories and public rooms.</p>
          </div>
        </div>
        <div className="g">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            id="g1"
            src="/aer/stills/img_1.webp"
            width={1376}
            height={768}
            alt="Chamber lifted from the base"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            id="g2"
            src="/aer/stills/img_2.webp"
            width={1376}
            height={768}
            alt="Full exploded view"
          />
        </div>

        <h3 className="subhead">Key Features</h3>
        <ul className="chip-list">
          {KEY_FEATURES.map((feat) => (
            <li key={feat}>
              <span className="chip-mark" aria-hidden="true">
                ✓
              </span>
              <span>{feat}</span>
            </li>
          ))}
        </ul>

        <h3 className="subhead">Benefits &amp; Design Intent</h3>
        <ul className="chip-list">
          {SYSTEM_BENEFITS.map((benefit) => (
            <li key={benefit}>
              <span className="chip-mark" aria-hidden="true">
                +
              </span>
              <span>{benefit}</span>
            </li>
          ))}
        </ul>
        <p className="benefits-note">
          *Target filtration performance for VOCs, SOx, and NOx, as well as integrated system CADR,
          is subject to ongoing prototype testing and laboratory validation.
        </p>

        <h3 className="subhead">Potential Applications</h3>
        <div className="apps-grid">
          {APPLICATIONS.map((app) => (
            <div key={app.num}>
              <span className="app-num">{app.num}</span>
              <h3>{app.title}</h3>
              <p>{app.detail}</p>
            </div>
          ))}
        </div>

        <h3 className="subhead">Specifications</h3>
        <dl id="spec">
          {AER_SPEC_ROWS.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <a className="btn" href="#contact">
          Request a demo
        </a>
      </section>

      <section className="s so" id="research">
        <span className="section-kicker">Science, Validation &amp; Global Impact</span>
        <SplitText text="What we are validating." />
        <div className="g">
          <div>
            <h3>Microalgae Photobioreactor</h3>
            <p>
              Cultivating photosynthetic microalgae under controlled lighting and liquid conditions
              to convert CO₂ and light into biomass and released oxygen.
            </p>
          </div>
          <div>
            <h3>Bio-Hybrid Engineering</h3>
            <p>
              Integrating mechanical HEPA 13 particulate capture and activated carbon pathways with
              an illuminated biological chamber in one compact enclosure.
            </p>
          </div>
          <div>
            <h3>Scientific Grounding &amp; Validation</h3>
            <p>
              Microalgal photosynthesis and mechanical filtration are established scientific fields;
              OxyGenX AER&apos;s combined system performance is actively evaluated during
              prototype testing.
            </p>
          </div>
          <div>
            <h3>Recognition &amp; IP Progress</h3>
            <p>
              Supported by an SSIP grant, recognized at Venture Tank 2026 (Winner) and Biothon 2026
              (First Runner-Up), with design and process patent filings in progress.
            </p>
          </div>
        </div>

        <h3 className="subhead">OxyGenX AER Supports 5 UN Sustainable Development Goals</h3>
        <p className="sublead">
          Our innovation aligns with five UN Sustainable Development Goals (SDGs), promoting
          healthier indoor environments, sustainable biotechnology and responsible environmental
          practices.
        </p>
        <div className="sdg-grid">
          {UN_SDGS.map((sdg) => (
            <div key={sdg.num} className="sdg-card">
              <span className="sdg-num">{sdg.num}</span>
              <h3>{sdg.title}</h3>
              <p>{sdg.detail}</p>
            </div>
          ))}
        </div>
        <p className="sdg-tagline">
          <span className="soft-highlight">Made in India</span>
          <span>
            Designed, researched, and engineered in India — powered by nature, engineered by
            biotechnology.
          </span>
        </p>
      </section>

      <section className="s" id="journey">
        <span className="section-kicker">From an Idea to an Innovation</span>
        <SplitText text="Our journey" />
        <div className="journey-grid" ref={journeyGridRef}>
          <div className="journey-content">
            <div className="journey-intro">
              <p>
                OxyGenX AER began with a vision to rethink conventional air purification by bringing
                together biotechnology and engineering. What started as an innovative idea gradually
                evolved into a bio-hybrid air purification project through research, teamwork and
                continuous development.
              </p>
            </div>

            <h3 className="subhead" style={{ marginTop: 0 }}>
              Our Milestones &amp; Achievements
            </h3>
            <ol id="tl" ref={tlRef}>
              {MILESTONES.map((milestone) => (
                <li key={milestone.title}>
                  <h3>{milestone.title}</h3>
                  <p>{milestone.detail}</p>
                </li>
              ))}
            </ol>
          </div>

          <figure className="journey-media" ref={journeyMediaRef}>
            <div className="journey-frame">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                id="journey-img"
                src="/images/oxygenx/journey-first-prototype.jpg"
                width={1600}
                height={900}
                alt="Our Journey — The First Prototype of OxyGenX AER in the laboratory"
              />
            </div>
            <figcaption className="journey-caption">
              Our Journey — The original OxyGenX AER prototype uniting perforated mechanical
              filtration with an illuminated microalgae photobioreactor.
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="s d" id="contact">
        <span className="section-kicker">Contact Us</span>
        <SplitText text="Let's Connect for a Cleaner Tomorrow" />
        <p className="contact-lead">
          Have questions about OxyGenX AER, interested in our technology, or looking for
          collaboration opportunities? Whether you&apos;re an investor, researcher, industry
          professional or innovation enthusiast, connect with us and be part of our journey towards
          sustainable air purification.
        </p>
        <div className="contact-grid">
          <form onSubmit={handleSubmit}>
            <label>
              Name
              <span className="field-wrap field-wrap--text">
                <input name="Name" placeholder=" " required />
                <HoverFieldHint text="Enter your name" />
              </span>
            </label>
            <label>
              Email
              <span className="field-wrap field-wrap--text">
                <input name="Email" type="email" placeholder=" " required />
                <HoverFieldHint text="Enter your email" />
              </span>
            </label>
            <label>
              Phone number
              <span className="field-wrap field-wrap--text">
                <input name="Phone" type="tel" placeholder=" " />
                <HoverFieldHint text="Enter your phone number" />
              </span>
            </label>
            <label>
              Organisation
              <span className="field-wrap field-wrap--text">
                <input name="Organisation" placeholder=" " />
                <HoverFieldHint text="Enter your organisation" />
              </span>
            </label>
            <EnquirySelect value={enquiryType} onChange={setEnquiryType} />
            <label>
              Message
              <span className="field-wrap field-wrap--text field-wrap--area">
                <textarea name="Message" rows={4} placeholder=" " required />
                <HoverFieldHint text="Enter your message" />
              </span>
            </label>
            <div>
              <button className="btn" type="submit" disabled={submitting}>
                {submitting ? "Sending…" : "Copy enquiry"}
              </button>
            </div>
            <p id="st" role="status">
              {status}
            </p>
          </form>

          <aside className="contact-aside" aria-label="Direct contact details">
            <div className="contact-block">
              <div className="contact-kicker">Get in Touch</div>
              <div className="contact-row">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/oxygenx/oxygenx-aer-logo-dark.png"
                  alt={STORE_CONFIG.brandName}
                  width={1360}
                  height={506}
                  className="contact-brand-logo brand-logo-img"
                />
                <a className="contact-link" href="tel:+919825901278">
                  Mobile: +91 98259 01278
                </a>
                <a className="contact-link" href={`mailto:${STORE_CONFIG.supportEmail}`}>
                  Email: {STORE_CONFIG.supportEmail}
                </a>
                <a
                  className="contact-link"
                  href={STORE_CONFIG.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Instagram: {STORE_CONFIG.instagramHandle}
                </a>
                <p className="contact-note">
                  Product demonstrations, institutional enquiries, and research collaborations.
                </p>
              </div>
            </div>

            <div className="contact-block">
              <div className="contact-kicker">Direct Team Contacts</div>
              {STORE_CONFIG.founderContacts.map((person) => (
                <div key={person.name} className="contact-row">
                  <span className="contact-name">{person.name}</span>
                  <a
                    className="contact-link"
                    href={`tel:${person.phone.replace(/\s+/g, "")}`}
                  >
                    {person.phone}
                  </a>
                  <a className="contact-link" href={`mailto:${person.email}`}>
                    {person.email}
                  </a>
                </div>
              ))}
            </div>

            <div className="contact-block">
              <div className="contact-kicker">Follow Our Journey</div>
              <div className="contact-row">
                <p className="contact-note">
                  Stay connected with OxyGenX AER for updates on our innovations, research,
                  achievements and future developments.
                </p>
                <p className="contact-note">{STORE_CONFIG.tagline}</p>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section className="s" id="faq">
        <div className="faq-layout">
          <div className="faq-side">
            <span className="section-kicker">FAQ</span>
            <SplitText text="Frequently Asked Questions" />
            <p className="faq-side-copy">
              Clear answers on bio-hybrid air purification, microalgae biology, system maintenance,
              and research collaborations.
            </p>
          </div>

          <div className="faq-main">
            <div id="q">
              {initialFaqs.map(([q, a], idx) => {
                const isOpen = activeFaqIndex === idx;
                const answerId = `faq-answer-${idx}`;
                return (
                  <details
                    key={q}
                    open={isOpen}
                    onToggle={(event) => handleFaqToggle(event, idx)}
                  >
                    <summary
                      aria-expanded={isOpen}
                      aria-controls={answerId}
                      onClick={(event) => handleFaqSummaryClick(event, idx)}
                    >
                      {q}
                    </summary>
                    <p id={answerId}>{a}</p>
                  </details>
                );
              })}

              {extraFaqs.length > 0 ? (
                <div
                  id="faq-more-list"
                  className={`faq-more-panel${showAllFaqs ? " is-open" : ""}`}
                  aria-hidden={!showAllFaqs}
                  inert={!showAllFaqs}
                >
                  <div className="faq-more-inner">
                    {extraFaqs.map(([q, a], idx) => {
                      const faqIndex = initialFaqs.length + idx;
                      const isOpen = activeFaqIndex === faqIndex;
                      const answerId = `faq-answer-${faqIndex}`;
                      return (
                        <details
                          key={q}
                          open={isOpen}
                          onToggle={(event) => handleFaqToggle(event, faqIndex)}
                          className="faq-extra-item"
                          style={{ transitionDelay: showAllFaqs ? `${idx * 45}ms` : "0ms" }}
                        >
                          <summary
                            aria-expanded={isOpen}
                            aria-controls={answerId}
                            onClick={(event) => handleFaqSummaryClick(event, faqIndex)}
                          >
                            {q}
                          </summary>
                          <p id={answerId}>{a}</p>
                        </details>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>

            {extraFaqs.length > 0 ? (
              <div className="faq-actions">
                <button
                  type="button"
                  className="btn faq-toggle-btn"
                  aria-expanded={showAllFaqs}
                  aria-controls="faq-more-list"
                  onClick={() => {
                    const nextShowAll = !showAllFaqs;
                    setShowAllFaqs(nextShowAll);
                    if (
                      !nextShowAll &&
                      activeFaqIndex !== null &&
                      activeFaqIndex >= initialFaqs.length
                    ) {
                      setActiveFaqIndex(null);
                    }
                  }}
                >
                  <span>
                    {showAllFaqs ? "Show less" : `More questions (${extraFaqs.length})`}
                  </span>
                  <ChevronDown className="faq-toggle-chevron" size={16} aria-hidden="true" />
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </section>
      </main>
    </div>
  );
}
