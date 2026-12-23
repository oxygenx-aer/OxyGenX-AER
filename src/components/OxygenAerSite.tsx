"use client";

import Link from "next/link";
import { ShoppingCart, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CartDrawer } from "@/components/CartDrawer";
import { HoverFieldHint } from "@/components/HoverFieldHint";
import { STORE_CONFIG } from "@/constants/store";
import { AER_FAQS } from "@/lib/seo";
import type { CartState, StorefrontProduct } from "@/types/domain";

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

const SPECS = [
  "Dimensions",
  "Weight",
  "Chamber volume",
  "Filter grade",
  "Airflow / CADR",
  "Power",
  "Noise level",
  "Coverage area",
];

const TIMELINE = [
  "Startup foundation",
  "Initial research",
  "Product concept",
  "Prototype development",
  "Testing and development",
  "Exhibitions",
  "Grants and recognitions",
  "Future goals",
];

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
  const loadRef = useRef<HTMLDivElement>(null);
  const loadBarRef = useRef<HTMLElement>(null);

  const [status, setStatus] = useState(
    "This form does not send yet. It copies your enquiry so you can paste it into an email."
  );
  const [submitting, setSubmitting] = useState(false);

  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<CartState | null>(null);
  const [product, setProduct] = useState<StorefrontProduct | null>(null);
  const [cartBusy, setCartBusy] = useState(false);
  const [cartError, setCartError] = useState<string | null>(null);
  const [authSession, setAuthSession] = useState<{
    authenticated: boolean;
    fullName: string;
  }>({ authenticated: false, fullName: "" });

  useEffect(() => {
    let active = true;
    const loadStoreState = async () => {
      const [cartRes, prodRes, authRes] = await Promise.allSettled([
        fetch("/api/cart", { cache: "no-store" }),
        fetch("/api/products"),
        fetch("/api/auth/session", { cache: "no-store" }),
      ]);
      if (!active) return;

      if (cartRes.status === "fulfilled" && cartRes.value.ok) {
        setCart((await cartRes.value.json()) as CartState);
      }
      if (prodRes.status === "fulfilled" && prodRes.value.ok) {
        const data = (await prodRes.value.json()) as { product?: StorefrontProduct };
        if (data.product) setProduct(data.product);
      }
      if (authRes.status === "fulfilled" && authRes.value.ok) {
        const data = (await authRes.value.json()) as {
          authenticated?: boolean;
          user?: { fullName?: string; email?: string } | null;
        };
        setAuthSession({
          authenticated: Boolean(data.authenticated),
          fullName: data.user?.fullName || data.user?.email || "",
        });
      }
    };
    void loadStoreState();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!cartOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCartOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cartOpen]);

  const handleAddProduct = async (productId: string) => {
    setCartBusy(true);
    setCartError(null);
    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity: 1 }),
      });
      const data = (await res.json()) as CartState & { error?: string };
      if (!res.ok) {
        setCartError(data.error ?? "Unable to add item to cart.");
      } else {
        setCart(data);
      }
    } catch {
      setCartError("Unable to reach cart service.");
    } finally {
      setCartBusy(false);
    }
  };

  const handleUpdateQuantity = async (productId: string, quantity: number) => {
    setCartBusy(true);
    setCartError(null);
    try {
      const res = await fetch("/api/cart", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity }),
      });
      const data = (await res.json()) as CartState & { error?: string };
      if (!res.ok) {
        setCartError(data.error ?? "Unable to update quantity.");
      } else {
        setCart(data);
      }
    } catch {
      setCartError("Unable to reach cart service.");
    } finally {
      setCartBusy(false);
    }
  };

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
      const newlyRevealed: HTMLElement[] = [];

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
        .querySelectorAll<HTMLElement>(".s p, .g > div, .contact-aside > div, img, ol li, details, dl, form")
        .forEach((el) => {
          if (el.id === "st" || (el.closest("details") && el.tagName !== "DETAILS")) return;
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

  const cartCount = cart?.totals.itemCount ?? 0;

  return (
    <div ref={rootRef} className="aer-root">
      <div id="load" ref={loadRef}>
        OxyGenX<i ref={loadBarRef} />
      </div>

      <nav ref={navRef} className="aer-nav">
        <b>OxyGenX</b>
        <div ref={linksRef} className="aer-nav-links">
          {NAV_ITEMS.map((item) => (
            <a key={item.id} href={`#${item.id}`}>
              {item.label}
            </a>
          ))}
          <i id="ind" ref={indRef} />
        </div>
        <div className="aer-nav-actions">
          <button
            type="button"
            className="nav-icon-btn nav-cart-btn"
            onClick={() => setCartOpen(true)}
            aria-label="Open shopping cart"
          >
            <ShoppingCart size={18} strokeWidth={1.85} />
            {cartCount > 0 ? <span className="nav-badge">{cartCount}</span> : null}
          </button>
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

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        product={product}
        authenticated={authSession.authenticated}
        busy={cartBusy}
        error={cartError}
        onAddProduct={handleAddProduct}
        onUpdateQuantity={handleUpdateQuantity}
      />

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
        <SplitText text="Better air begins with a different way of thinking." />
        <p>
          OxyGenX brings the power of living nature into the future of clean air. We are a
          biotechnology startup exploring what an air purifier can become when part of it is alive.
        </p>
        <div className="g">
          <div>
            <h3>Our story</h3>
            <p>[Add why and how OxyGenX was founded]</p>
          </div>
          <div>
            <h3>Vision</h3>
            <p>Living technology as a natural part of indoor spaces.</p>
          </div>
          <div>
            <h3>Mission</h3>
            <p>Combine microalgae science with careful product design.</p>
          </div>
          <div>
            <h3>Sustainability</h3>
            <p>[Add your verified commitments]</p>
          </div>
        </div>
      </section>

      <section className="s d" id="technology" ref={techRef}>
        <canvas id="fx" ref={fxRef} aria-hidden="true" />
        <SplitText text="Filtration and photosynthesis, in one column." />
        <p>
          Microalgae use light to turn CO₂ and water into biomass and oxygen. AER holds a culture
          in a transparent photobioreactor above a mechanical filtration stage.
        </p>
        <svg
          viewBox="0 0 340 390"
          style={{ maxWidth: 420, width: "100%", marginTop: 30 }}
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
        <p>
          <small>
            Illustrative flow. The actual air path, filter grade and performance are to be
            confirmed by testing.
          </small>
        </p>
      </section>

      <section className="s" id="product">
        <SplitText text="OxyGenX AER" />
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
            <p>A transparent vessel that keeps the green culture in view.</p>
          </div>
          <div>
            <h3>Layered filtration</h3>
            <p>A mesh ring and pleated cylindrical filter.</p>
          </div>
          <div>
            <h3>Where it fits</h3>
            <p>Intended for homes, offices, studios and reception spaces.</p>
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
        <h3 style={{ marginTop: 50 }}>Specifications</h3>
        <dl id="spec">
          {SPECS.map((k) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>To be confirmed</dd>
            </div>
          ))}
        </dl>
        <a className="btn" href="#contact">
          Request a demo
        </a>
      </section>

      <section className="s so" id="research">
        <SplitText text="What we are testing." />
        <div className="g">
          <div>
            <h3>Microalgae experiments</h3>
            <p>[Species, growth conditions and results]</p>
          </div>
          <div>
            <h3>Product development</h3>
            <p>[Prototype versions and lab activity]</p>
          </div>
          <div>
            <h3>Testing and validation</h3>
            <p>[Test method, lab and measured data]</p>
          </div>
          <div>
            <h3>Achievements and next steps</h3>
            <p>[Verified achievements and future work]</p>
          </div>
        </div>
      </section>

      <section className="s" id="journey">
        <SplitText text="Our journey" />
        <ol id="tl" ref={tlRef}>
          {TIMELINE.map((k) => (
            <li key={k}>
              <h3>{k}</h3>
              <p>[Date and details]</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="s d" id="contact">
        <SplitText text="Talk to us about AER." />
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
            <label>
              Enquiry type
              <span className="field-wrap">
                <select name="Type">
                  <option>Product demo</option>
                  <option>Partnership</option>
                  <option>Research</option>
                  <option>Other</option>
                </select>
              </span>
            </label>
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
              <div className="contact-kicker">Official Email</div>
              <div className="contact-row">
                <span className="contact-name">{STORE_CONFIG.brandName}</span>
                <a className="contact-link" href={`mailto:${STORE_CONFIG.supportEmail}`}>
                  {STORE_CONFIG.supportEmail}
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
              <div className="contact-kicker">Ideal Applications</div>
              <div className="contact-row">
                <p className="contact-note">
                  Homes • Offices • Educational Institutions • Healthcare Facilities • Laboratories • Hotels
                </p>
                <p className="contact-note">{STORE_CONFIG.tagline}</p>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section className="s" id="faq">
        <SplitText text="Questions" />
        <div id="q">
          {AER_FAQS.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
      </main>
    </div>
  );
}
