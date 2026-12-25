"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  Download,
  Eye,
  EyeOff,
  Info,
  LayoutGrid,
  Lock,
  LogOut,
  MapPin,
  Package,
  Pencil,
  Plus,
  Search,
  Shield,
  ShieldCheck,
  Upload,
  User,
  Wind,
} from "lucide-react";
import {
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  AddressDrawer,
  CommandPaletteModal,
  ConfirmDialog,
  LegalModal,
  OrderDetailsModal,
  OrderStatusBadge,
  type AddressFormValues,
  type CommandActionItem,
  type LegalDocKey,
} from "@/components/account/AccountModals";
import {
  copyTextWithFallback,
  downloadTextFile,
  formatAddressPlain,
  getFirstName,
  getInitials,
  getOrderPrimaryTitle,
  ORDER_STATUS_LABEL,
  parseBrowserSessionLabel,
  PAYMENT_STATUS_LABEL,
  VALID_ACCOUNT_ROUTES,
  validatePhoneInput,
  type AccountBundle,
  type AccountRoute,
} from "@/components/account/types";
import { STORE_CONFIG } from "@/constants/store";
import { signOutAction } from "@/features/auth/actions";
import {
  changePasswordAction,
  refreshAccountBundleAction,
  removeAddressAction,
  removeAvatarAction,
  saveProfileDetailsAction,
  setDefaultAddressAction,
  uploadAvatarAction,
  upsertAddressAction,
} from "@/features/auth/profile-actions";
import { formatDate, formatINR } from "@/lib/utils/format";
import type { AddressRow } from "@/types/database";
import type { OrderWithItems } from "@/types/domain";
import "@/styles/account-dashboard.css";

const NAV_ITEMS: ReadonlyArray<{
  route: AccountRoute;
  label: string;
  icon: (className?: string) => ReactNode;
}> = [
  { route: "overview", label: "Overview", icon: (cls) => <LayoutGrid size={17} className={cls} /> },
  { route: "profile", label: "My Profile", icon: (cls) => <User size={17} className={cls} /> },
  { route: "orders", label: "My Orders", icon: (cls) => <Package size={17} className={cls} /> },
  {
    route: "addresses",
    label: "Saved Addresses",
    icon: (cls) => <MapPin size={17} className={cls} />,
  },
  {
    route: "settings",
    label: "Account Settings",
    icon: (cls) => <Shield size={17} className={cls} />,
  },
];

function AerEmptySilhouette() {
  return (
    <svg
      width="72"
      height="88"
      viewBox="0 0 72 88"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect x="20" y="6" width="32" height="6" rx="3" fill="#092B20" />
      <rect
        x="21"
        y="13"
        width="30"
        height="38"
        rx="4"
        fill="#F4F8F0"
        stroke="#C5D3C2"
        strokeWidth="1.3"
      />
      <path
        d="M22.5 27C27 25.5 31 28.5 36 27C41 25.5 45 28.5 49.5 27V49.5C49.5 50.3 48.8 51 48 51H24C23.2 51 22.5 50.3 22.5 49.5V27Z"
        fill="#8CC63F"
        fillOpacity="0.34"
      />
      <rect x="20" y="51" width="32" height="4" rx="1.5" fill="#B6C0B8" />
      <rect x="20" y="55" width="32" height="26" rx="4" fill="#092B20" />
      <circle cx="30" cy="67" r="1.2" fill="#8CC63F" opacity="0.7" />
      <circle cx="36" cy="67" r="1.2" fill="#8CC63F" opacity="0.7" />
      <circle cx="42" cy="67" r="1.2" fill="#8CC63F" opacity="0.7" />
      <circle cx="30" cy="73" r="1.2" fill="#8CC63F" opacity="0.5" />
      <circle cx="36" cy="73" r="1.2" fill="#8CC63F" opacity="0.5" />
      <circle cx="42" cy="73" r="1.2" fill="#8CC63F" opacity="0.5" />
    </svg>
  );
}

function AvatarDisplay({
  src,
  alt,
  initials,
  sizeClass,
}: {
  src: string | null;
  alt: string;
  initials: string;
  sizeClass: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImg = Boolean(src) && src !== failedSrc;

  return (
    <span className={`ox-avatar ${sizeClass}`}>
      {showImg ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src!} alt={alt} onError={() => setFailedSrc(src)} />
      ) : (
        <span>{initials}</span>
      )}
    </span>
  );
}

function OrdersEmptyState({ compact }: { compact?: boolean }) {
  return (
    <div className={`ox-empty${compact ? " ox-empty--compact" : ""}`}>
      <AerEmptySilhouette />
      <div style={{ display: "flex", flexDirection: "column", gap: 6, maxWidth: 360 }}>
        <h3 className="ox-empty-title">Your journey with OxyGenX starts here.</h3>
        <p className="ox-empty-copy">
          You haven&apos;t placed an order yet. Explore OxyGenX AER and discover our approach to
          cleaner air.
        </p>
      </div>
      <Link href="/#product" className="ox-ctrl ox-ctrl--primary">
        <span>Explore OxyGenX AER</span>
        <span aria-hidden="true">→</span>
      </Link>
    </div>
  );
}

export function AccountDashboard({ initialBundle }: { initialBundle: AccountBundle }) {
  const router = useRouter();
  const [user, setUser] = useState(initialBundle.user);
  const [orders, setOrders] = useState<OrderWithItems[]>(initialBundle.orders);
  const [addresses, setAddresses] = useState<AddressRow[]>(initialBundle.addresses);

  const [route, setRoute] = useState<AccountRoute>("overview");
  const [sessionExpired, setSessionExpired] = useState(false);
  const [refreshError, setRefreshError] = useState("");
  const [retrying, setRetrying] = useState(false);

  // Header menu
  const [menuOpen, setMenuOpen] = useState(false);
  const menuWrapRef = useRef<HTMLDivElement>(null);

  // Sliding sidebar rail
  const sidebarNavRef = useRef<HTMLElement>(null);
  const navBtnRefs = useRef<Partial<Record<AccountRoute, HTMLButtonElement | null>>>({});
  const [railStyle, setRailStyle] = useState<{ top: number; height: number; opacity: number }>({
    top: 0,
    height: 20,
    opacity: 0,
  });

  // Overview inline edit
  const [ovEditing, setOvEditing] = useState(false);
  const [ovName, setOvName] = useState(initialBundle.user.fullName);
  const [ovPhone, setOvPhone] = useState(initialBundle.user.phone);
  const [ovErrors, setOvErrors] = useState<{ name?: string; phone?: string }>({});
  const [ovSaving, setOvSaving] = useState(false);

  // Full Profile edit
  const [profName, setProfName] = useState(initialBundle.user.fullName);
  const [profPhone, setProfPhone] = useState(initialBundle.user.phone);
  const [profErrors, setProfErrors] = useState<{ name?: string; phone?: string }>({});
  const [profFormError, setProfFormError] = useState("");
  const [profSaving, setProfSaving] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const profPhoneRef = useRef<HTMLInputElement>(null);

  // Orders filter
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>("all");
  const [selectedOrder, setSelectedOrder] = useState<OrderWithItems | null>(null);

  // Addresses state
  const [addressSearch, setAddressSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<AddressRow | null>(null);
  const [settingDefaultId, setSettingDefaultId] = useState<string | null>(null);

  // Password form state
  const [pwCurrent, setPwCurrent] = useState("");
  const [pwNew, setPwNew] = useState("");
  const [pwConfirm, setPwConfirm] = useState("");
  const [pwShowCurrent, setPwShowCurrent] = useState(false);
  const [pwShowNew, setPwShowNew] = useState(false);
  const [pwShowConfirm, setPwShowConfirm] = useState(false);
  const [pwErrors, setPwErrors] = useState<Record<string, string>>({});
  const [pwFormError, setPwFormError] = useState("");
  const [pwSaving, setPwSaving] = useState(false);

  // Modals & notifications
  const [cmdOpen, setCmdOpen] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocKey>(null);
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    message: string;
    confirmLabel: string;
    destructive: boolean;
    busy: boolean;
    action: (() => Promise<void>) | null;
  }>({
    open: false,
    title: "",
    message: "",
    confirmLabel: "Confirm",
    destructive: false,
    busy: false,
    action: null,
  });

  const [toast, setToast] = useState<{ visible: boolean; message: string; isError: boolean }>({
    visible: false,
    message: "",
    isError: false,
  });
  const toastTimerRef = useRef<number | null>(null);

  // Client-only session label & year (prevents SSR mismatch)
  const [sessionEnv, setSessionEnv] = useState("Current Browser");
  const [footerYear, setFooterYear] = useState(2026);

  const showToast = useCallback((message: string, isError = false) => {
    setToast({ visible: true, message, isError });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, 3200);
  }, []);

  useEffect(() => {
    const label = parseBrowserSessionLabel();
    const year = new Date().getFullYear();
    const frame = window.requestAnimationFrame(() => {
      setSessionEnv(label);
      setFooterYear(year);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const navigateTo = useCallback((nextRoute: AccountRoute, updateHash = true) => {
    setRoute(nextRoute);
    setMenuOpen(false);
    if (updateHash && typeof window !== "undefined" && window.location.hash !== `#${nextRoute}`) {
      try {
        window.history.replaceState(null, "", `#${nextRoute}`);
      } catch {
        // Ignore history restriction
      }
    }
  }, []);

  // Hash route sync
  useEffect(() => {
    const applyHash = () => {
      const hash = window.location.hash.replace("#", "") as AccountRoute;
      if (VALID_ACCOUNT_ROUTES.includes(hash)) {
        setRoute(hash);
      }
    };
    const frame = window.requestAnimationFrame(applyHash);
    window.addEventListener("hashchange", applyHash);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", applyHash);
    };
  }, []);

  // Position sidebar active indicator rail
  const updateRail = useCallback(() => {
    const btn = navBtnRefs.current[route];
    if (!btn || btn.offsetHeight === 0) return;
    const barH = 20;
    setRailStyle({
      top: btn.offsetTop + (btn.offsetHeight - barH) / 2,
      height: barH,
      opacity: 1,
    });
  }, [route]);

  useEffect(() => {
    const raf = window.requestAnimationFrame(updateRail);
    window.addEventListener("resize", updateRail, { passive: true });
    document.fonts?.ready.then(updateRail).catch(() => {});
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", updateRail);
    };
  }, [updateRail, orders.length, addresses.length, sessionExpired]);

  // Global keyboard shortcuts (Cmd/Ctrl+K, Escape) & outside-click menu close
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        if (sessionExpired) return;
        e.preventDefault();
        setCmdOpen((prev) => !prev);
        return;
      }
      if (e.key === "Escape") {
        setMenuOpen(false);
        setCmdOpen(false);
        setDrawerOpen(false);
        setSelectedOrder(null);
        setLegalDoc(null);
        setConfirmState((prev) => (prev.busy ? prev : { ...prev, open: false }));
      }
    };

    const onDocClick = (e: MouseEvent) => {
      if (menuWrapRef.current && !menuWrapRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };

    const onOffline = () => showToast("You appear to be offline", true);
    const onOnline = () => showToast("Connection restored");

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("click", onDocClick);
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("click", onDocClick);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, [sessionExpired, showToast]);

  // Lock body scroll when any modal/drawer is open
  const anyOverlayOpen =
    drawerOpen || Boolean(selectedOrder) || Boolean(legalDoc) || cmdOpen || confirmState.open;

  useEffect(() => {
    if (!anyOverlayOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [anyOverlayOpen]);

  // Computed identity values
  const displayName = user.fullName.trim() || user.email || "OxyGenX Member";
  const firstName = getFirstName(user.fullName, user.email);
  const initials = getInitials(user.fullName, user.email);

  // Account readiness strictly from real saved data
  const readinessChecks = useMemo(
    () => [
      { done: Boolean(user.fullName.trim()), label: "Add your name", action: "profile" as const },
      { done: user.emailConfirmed, label: "Verify email", action: "profile" as const },
      { done: Boolean(user.phone.trim()), label: "Add phone number", action: "profile" as const },
      {
        done: addresses.length > 0,
        label: "Add delivery address",
        action: "add-address" as const,
      },
    ],
    [user.fullName, user.emailConfirmed, user.phone, addresses.length]
  );

  const readinessDone = readinessChecks.filter((c) => c.done).length;
  const readinessPct = Math.round((readinessDone / readinessChecks.length) * 100);
  const ringCircumference = 113.1;
  const ringDashOffset = ringCircumference - (readinessPct / 100) * ringCircumference;

  // Profile dirty tracking
  const profileDirty =
    profName.trim() !== user.fullName.trim() || profPhone.trim() !== user.phone.trim();

  // Filtered orders
  const orderFilterOptions = useMemo(() => {
    const statuses = Array.from(new Set(orders.map((o) => o.order_status)));
    return ["all", ...statuses];
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((order) => {
      const matchStatus = orderStatusFilter === "all" || order.order_status === orderStatusFilter;
      const matchQuery =
        !q ||
        order.order_number.toLowerCase().includes(q) ||
        order.items.some((item) => item.product_name.toLowerCase().includes(q));
      return matchStatus && matchQuery;
    });
  }, [orders, orderSearch, orderStatusFilter]);

  // Filtered addresses
  const filteredAddresses = useMemo(() => {
    const q = addressSearch.trim().toLowerCase();
    if (!q) return addresses;
    return addresses.filter((addr) =>
      [
        addr.full_name,
        addr.address_line_1,
        addr.address_line_2 ?? "",
        addr.city,
        addr.state,
        addr.postal_code,
        addr.country,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [addresses, addressSearch]);

  const defaultAddress = useMemo(
    () => addresses.find((a) => a.is_default) ?? addresses[0] ?? null,
    [addresses]
  );

  // Password strength evaluation
  const pwRules = useMemo(
    () => ({
      len: pwNew.length >= 8,
      case: /[a-z]/.test(pwNew) && /[A-Z]/.test(pwNew),
      num: /\d/.test(pwNew),
      sym: /[^A-Za-z0-9]/.test(pwNew),
    }),
    [pwNew]
  );
  const pwScore = Object.values(pwRules).filter(Boolean).length;
  const pwStrengthMeta = [
    { text: "Weak", color: "#C54B4B" },
    { text: "Fair", color: "#C98A2E" },
    { text: "Good", color: "#4B8E55" },
    { text: "Strong", color: "#0D3B2C" },
  ][Math.max(0, pwScore - 1)];

  // Handlers
  const syncUserState = (nextUser: AccountBundle["user"]) => {
    setUser(nextUser);
    setOvName(nextUser.fullName);
    setOvPhone(nextUser.phone);
    setProfName(nextUser.fullName);
    setProfPhone(nextUser.phone);
  };

  const handleRetryRefresh = async () => {
    setRetrying(true);
    setRefreshError("");
    try {
      const res = await refreshAccountBundleAction();
      if (res.unauthenticated) {
        setSessionExpired(true);
        return;
      }
      if (!res.ok || !res.bundle) {
        setRefreshError(res.message || "Unable to refresh account details right now.");
        showToast(res.message || "Unable to refresh account details", true);
        return;
      }
      syncUserState(res.bundle.user);
      setOrders(res.bundle.orders);
      setAddresses(res.bundle.addresses);
      showToast("Account details refreshed");
    } finally {
      setRetrying(false);
    }
  };

  const handleOverviewSave = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = ovName.trim();
    const trimmedPhone = ovPhone.trim();
    const nextErrors: { name?: string; phone?: string } = {};
    if (trimmedName.length < 2) nextErrors.name = "Please enter your full name.";
    const pErr = validatePhoneInput(trimmedPhone, false);
    if (pErr) nextErrors.phone = pErr;
    setOvErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setOvSaving(true);
    try {
      const res = await saveProfileDetailsAction({ fullName: trimmedName, phone: trimmedPhone });
      if (!res.ok || !res.user) {
        showToast(res.message || "Could not save changes", true);
        return;
      }
      syncUserState(res.user);
      setOvEditing(false);
      showToast("Profile details updated");
    } finally {
      setOvSaving(false);
    }
  };

  const handleProfileSave = async (e: FormEvent) => {
    e.preventDefault();
    setProfFormError("");
    const trimmedName = profName.trim();
    const trimmedPhone = profPhone.trim();
    const nextErrors: { name?: string; phone?: string } = {};
    if (trimmedName.length < 2) {
      nextErrors.name = "Please enter your full name (at least 2 characters).";
    }
    const pErr = validatePhoneInput(trimmedPhone, false);
    if (pErr) nextErrors.phone = pErr;
    setProfErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setProfSaving(true);
    try {
      const res = await saveProfileDetailsAction({ fullName: trimmedName, phone: trimmedPhone });
      if (!res.ok || !res.user) {
        setProfFormError(res.message || "Unable to update profile right now.");
        if (res.fieldErrors) {
          setProfErrors({
            name: res.fieldErrors.fullName,
            phone: res.fieldErrors.phone,
          });
        }
        return;
      }
      syncUserState(res.user);
      showToast("Personal information saved");
    } finally {
      setProfSaving(false);
    }
  };

  const handleAvatarChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      showToast("Only JPG, PNG, and WebP images are supported", true);
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast("Image must be 2 MB or smaller", true);
      return;
    }

    setAvatarBusy(true);
    try {
      const fd = new FormData();
      fd.set("avatar", file);
      const res = await uploadAvatarAction(fd);
      if (!res.ok) {
        showToast(res.message || "Unable to upload profile photo", true);
        return;
      }
      setUser((prev) => ({ ...prev, avatarUrl: res.avatarUrl ?? null }));
      showToast("Profile portrait updated");
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleAvatarRemove = async () => {
    setAvatarBusy(true);
    try {
      const res = await removeAvatarAction();
      if (!res.ok) {
        showToast(res.message || "Unable to remove profile photo", true);
        return;
      }
      setUser((prev) => ({ ...prev, avatarUrl: null }));
      showToast("Profile portrait removed");
    } finally {
      setAvatarBusy(false);
    }
  };

  const openAddAddress = () => {
    setEditingAddress(null);
    setDrawerOpen(true);
  };

  const openEditAddress = (addr: AddressRow) => {
    setEditingAddress(addr);
    setDrawerOpen(true);
  };

  const handleSaveAddress = async (values: AddressFormValues) => {
    const res = await upsertAddressAction(values);
    if (!res.ok) {
      return { ok: false, message: res.message, fieldErrors: res.fieldErrors };
    }
    if (res.addresses) {
      setAddresses(res.addresses);
    }
    showToast(values.id ? "Shipping address updated" : "Shipping address saved");
    return { ok: true };
  };

  const handleSetDefaultAddress = async (addressId: string) => {
    setSettingDefaultId(addressId);
    try {
      const res = await setDefaultAddressAction(addressId);
      if (!res.ok) {
        showToast(res.message || "Unable to update default address", true);
        return;
      }
      if (res.addresses) setAddresses(res.addresses);
      showToast("Default delivery address updated");
    } finally {
      setSettingDefaultId(null);
    }
  };

  const promptDeleteAddress = (addr: AddressRow) => {
    setConfirmState({
      open: true,
      title: "Delete Address",
      message: `Remove the shipping address for ${addr.full_name}? This action cannot be undone.`,
      confirmLabel: "Delete Address",
      destructive: true,
      busy: false,
      action: async () => {
        const res = await removeAddressAction(addr.id);
        if (!res.ok) {
          showToast(res.message || "Unable to delete address", true);
          return;
        }
        if (res.addresses) setAddresses(res.addresses);
        showToast("Shipping address deleted");
      },
    });
  };

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPwFormError("");
    const nextErrors: Record<string, string> = {};
    if (!pwCurrent) nextErrors.currentPassword = "Please enter your current password.";
    if (pwNew.length < 8) nextErrors.newPassword = "New password must be at least 8 characters.";
    if (pwConfirm !== pwNew) nextErrors.confirmPassword = "Passwords do not match.";
    setPwErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setPwSaving(true);
    try {
      const res = await changePasswordAction({
        currentPassword: pwCurrent,
        newPassword: pwNew,
        confirmPassword: pwConfirm,
      });
      if (!res.ok) {
        if (res.fieldErrors) setPwErrors(res.fieldErrors);
        setPwFormError(res.message || "Unable to update password.");
        return;
      }
      setPwCurrent("");
      setPwNew("");
      setPwConfirm("");
      setPwErrors({});
      showToast("Password updated successfully");
    } finally {
      setPwSaving(false);
    }
  };

  const exportAccountJson = useCallback(() => {
    const snapshot = {
      exportedAt: new Date().toISOString(),
      brand: STORE_CONFIG.brandName,
      profile: {
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        status: user.status,
        emailVerified: user.emailConfirmed,
        authMethod: user.authMethod,
      },
      savedAddresses: addresses.map((a) => ({
        recipientName: a.full_name,
        phone: a.phone,
        addressLine1: a.address_line_1,
        addressLine2: a.address_line_2 ?? "",
        city: a.city,
        state: a.state,
        pinCode: a.postal_code,
        country: a.country,
        isDefault: a.is_default,
      })),
      orders: orders.map((o) => ({
        orderNumber: o.order_number,
        createdAt: o.created_at,
        status: ORDER_STATUS_LABEL[o.order_status],
        paymentStatus: PAYMENT_STATUS_LABEL[o.payment_status],
        subtotal: o.subtotal,
        shippingAmount: o.shipping_amount,
        taxAmount: o.tax_amount,
        totalAmount: o.total_amount,
        currency: o.currency,
        items: o.items.map((item) => ({
          productName: item.product_name,
          quantity: item.quantity,
          unitPrice: item.unit_price,
          subtotal: item.subtotal,
        })),
      })),
    };
    const ok = downloadTextFile(
      "OxyGenX-Account-Data.json",
      JSON.stringify(snapshot, null, 2),
      "application/json;charset=utf-8"
    );
    showToast(ok ? "Account data exported as JSON" : "Download unavailable in this browser", !ok);
  }, [addresses, orders, showToast, user]);

  const promptSignOut = () => {
    setMenuOpen(false);
    setConfirmState({
      open: true,
      title: "Sign Out",
      message: "Sign out of your OxyGenX account on this browser?",
      confirmLabel: "Sign Out",
      destructive: false,
      busy: false,
      action: async () => {
        startTransition(() => {
          void signOutAction();
        });
      },
    });
  };

  const handleConfirmProceed = async () => {
    if (!confirmState.action) return;
    const action = confirmState.action;
    setConfirmState((prev) => ({ ...prev, busy: true }));
    try {
      await action();
      setConfirmState((prev) => ({ ...prev, open: false, busy: false, action: null }));
    } catch {
      setConfirmState((prev) => ({ ...prev, busy: false }));
      showToast("Action failed. Please try again.", true);
    }
  };

  const commandItems = useMemo<CommandActionItem[]>(
    () => [
      {
        id: "overview",
        label: "Go to Overview",
        hint: "Dashboard",
        icon: <LayoutGrid size={15} />,
        run: () => navigateTo("overview"),
      },
      {
        id: "profile",
        label: "Go to My Profile",
        hint: "Personal Info",
        icon: <User size={15} />,
        run: () => navigateTo("profile"),
      },
      {
        id: "orders",
        label: "Go to My Orders",
        hint: "Purchases",
        icon: <Package size={15} />,
        run: () => navigateTo("orders"),
      },
      {
        id: "addresses",
        label: "Go to Saved Addresses",
        hint: "Delivery",
        icon: <MapPin size={15} />,
        run: () => navigateTo("addresses"),
      },
      {
        id: "settings",
        label: "Go to Account Settings",
        hint: "Security",
        icon: <Shield size={15} />,
        run: () => navigateTo("settings"),
      },
      {
        id: "add-address",
        label: "Add New Shipping Address",
        hint: "Action",
        icon: <Plus size={15} />,
        run: () => {
          navigateTo("addresses");
          openAddAddress();
        },
      },
      {
        id: "export-json",
        label: "Download Account Data (JSON)",
        hint: "Export",
        icon: <Download size={15} />,
        run: exportAccountJson,
      },
      {
        id: "main-site",
        label: "Back to OxyGenX AER Website",
        hint: "Main Site",
        icon: <ArrowUpRight size={15} />,
        run: () => {
          router.push("/");
        },
      },
    ],
    [exportAccountJson, navigateTo, router]
  );

  return (
    <div className="ox-acct">
      <a href="#account-main" className="ox-sr-only ox-skip-link">
        Skip to account content
      </a>

      {/* Toast Notification */}
      <div
        role="status"
        aria-live="polite"
        className={`ox-toast${toast.visible ? "" : " is-hidden"}`}
      >
        <span className={`ox-toast-dot${toast.isError ? " ox-toast-dot--err" : ""}`} />
        <span>{toast.message}</span>
      </div>

      {/* 1. Sticky Header — Preserves Official OxyGenX Logo & Existing .btn.auth-back-btn */}
      <header className="ox-header">
        <div className="ox-header-inner">
          <Link href="/" className="auth-brand" aria-label="OxyGenX AER Home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/oxygenx/oxygenx-aer-logo-light.png"
              alt="OxyGenX AER"
              width={1360}
              height={506}
              className="auth-brand-logo"
            />
          </Link>

          <div className="ox-header-actions">
            {!sessionExpired ? (
              <button
                type="button"
                className="ox-cmd-trigger"
                aria-label="Quick navigation search (Command K)"
                onClick={() => setCmdOpen(true)}
              >
                <Search size={14} />
                <span>Quick Jump</span>
                <kbd className="ox-kbd">⌘K</kbd>
              </button>
            ) : null}

            <Link href="/" className="btn auth-back-btn">
              <ArrowLeft size={14} aria-hidden="true" />
              <span className="ox-back-label-full">Back to OxyGenX AER</span>
              <span className="ox-back-label-short">OxyGenX AER</span>
            </Link>

            {!sessionExpired ? (
              <div ref={menuWrapRef} className="ox-header-menu-wrap">
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  aria-controls="ox-header-menu"
                  className="ox-header-menu-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    setMenuOpen((prev) => !prev);
                  }}
                >
                  <AvatarDisplay
                    src={user.avatarUrl}
                    alt={displayName}
                    initials={initials}
                    sizeClass="ox-avatar--xs"
                  />
                  <span className="ox-header-first">{firstName}</span>
                  <ChevronDown size={14} style={{ color: "var(--ox-secondary)" }} />
                </button>

                <div
                  id="ox-header-menu"
                  role="menu"
                  className={`ox-dropdown${menuOpen ? "" : " is-closed"}`}
                >
                  <div className="ox-dropdown-head">
                    <p className="ox-dropdown-name" style={{ margin: 0 }}>
                      {displayName}
                    </p>
                    <p className="ox-dropdown-email" style={{ margin: 0 }}>
                      {user.email}
                    </p>
                  </div>
                  <div className="ox-dropdown-group">
                    {NAV_ITEMS.map((item) => (
                      <button
                        key={item.route}
                        type="button"
                        role="menuitem"
                        className="ox-dropdown-item"
                        onClick={() => navigateTo(item.route)}
                      >
                        {item.icon()}
                        <span>{item.label}</span>
                      </button>
                    ))}
                  </div>
                  <div className="ox-dropdown-footer">
                    <button
                      type="button"
                      role="menuitem"
                      className="ox-dropdown-item ox-dropdown-item--danger"
                      onClick={promptSignOut}
                    >
                      <LogOut size={15} />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </header>

      {/* Protected Signed-Out View (when live session expires) */}
      {sessionExpired ? (
        <section id="account-main" className="ox-signed-out">
          <div className="ox-signed-out-card ox-enter">
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <span className="ox-kicker ox-kicker--sm">Protected Account</span>
              <h1
                className="ox-serif"
                style={{ fontSize: "1.875rem", fontWeight: 500, color: "var(--ox-forest)", margin: 0 }}
              >
                Sign in to OxyGenX
              </h1>
              <p style={{ fontSize: 14, lineHeight: 1.6, color: "var(--ox-secondary)", margin: 0 }}>
                Your session has ended. Sign in again to access your profile, orders, and saved
                delivery addresses.
              </p>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <Link href="/auth/login?next=/account" className="ox-ctrl ox-ctrl--primary">
                <span>Sign In to Account</span>
                <ArrowRight size={15} />
              </Link>
              <Link href="/" className="ox-ctrl ox-ctrl--outline">
                <span>Return to OxyGenX AER</span>
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <main id="account-main" className="ox-main">
          {/* 2. Welcome Introduction */}
          <section aria-label="Account Introduction" className="ox-welcome ox-enter">
            <div className="ox-welcome-top">
              <div>
                <p className="ox-kicker">YOUR OXYGENX ACCOUNT</p>
                <h1 className="ox-welcome-title">Welcome back, {firstName}.</h1>
                <p className="ox-welcome-sub">
                  Manage your personal details, orders, and delivery preferences in one place.
                </p>
              </div>

              <div className="ox-welcome-right">
                <div className="ox-identity">
                  <AvatarDisplay
                    src={user.avatarUrl}
                    alt={`${displayName} portrait`}
                    initials={initials}
                    sizeClass="ox-avatar--sm"
                  />
                  <div className="ox-identity-meta">
                    <div className="ox-identity-row">
                      <span className="ox-identity-name">{displayName}</span>
                      <span
                        className={`ox-badge ${user.emailConfirmed ? "ox-badge--success" : "ox-badge--amber"}`}
                      >
                        {user.status}
                      </span>
                    </div>
                    <div className="ox-identity-email">{user.email}</div>
                  </div>
                </div>

                <button
                  type="button"
                  className="ox-ctrl ox-ctrl--danger-outline"
                  onClick={promptSignOut}
                >
                  <LogOut size={14} />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
            <hr className="ox-divider" />
          </section>

          {/* 3. Mobile Horizontal Pill Navigation */}
          <nav aria-label="Account sections" className="ox-mobile-nav">
            <div className="ox-mobile-tabs">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.route}
                  type="button"
                  aria-current={route === item.route ? "page" : undefined}
                  className="ox-mobile-tab"
                  onClick={() => navigateTo(item.route)}
                >
                  {item.icon()}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </nav>

          {/* 4. Desktop Sidebar + Content Workspace */}
          <div className="ox-workspace">
            <aside className="ox-sidebar ox-enter ox-stagger-1">
              <nav
                ref={sidebarNavRef}
                aria-label="Account Dashboard Navigation"
                className="ox-sidebar-nav"
              >
                <span
                  aria-hidden="true"
                  className="ox-sidebar-rail"
                  style={{
                    top: `${railStyle.top}px`,
                    height: `${railStyle.height}px`,
                    opacity: railStyle.opacity,
                  }}
                />
                {NAV_ITEMS.map((item) => {
                  const count =
                    item.route === "orders"
                      ? orders.length
                      : item.route === "addresses"
                        ? addresses.length
                        : 0;
                  return (
                    <button
                      key={item.route}
                      ref={(el) => {
                        navBtnRefs.current[item.route] = el;
                      }}
                      type="button"
                      aria-current={route === item.route ? "page" : undefined}
                      className="ox-nav-link"
                      onClick={() => navigateTo(item.route)}
                    >
                      <span className="ox-nav-link-inner">
                        {item.icon("ox-nav-icon")}
                        <span>{item.label}</span>
                      </span>
                      {count > 0 ? <span className="ox-nav-count">{count}</span> : null}
                    </button>
                  );
                })}
              </nav>

              <div className="ox-support-card">
                <p className="ox-kicker ox-kicker--sm">OxyGenX Support</p>
                <p className="ox-support-copy">
                  Need help with an order or delivery preference? Reach our team directly.
                </p>
                <a href={`mailto:${STORE_CONFIG.supportEmail}`} className="ox-support-link">
                  <span>{STORE_CONFIG.supportEmail}</span>
                  <ArrowUpRight size={13} />
                </a>
              </div>
            </aside>

            <div className="ox-content">
              {/* Inline Fetch / Retry Banner */}
              {refreshError ? (
                <div role="alert" className="ox-error-banner">
                  <div className="ox-error-banner-body">
                    <AlertCircle size={17} style={{ color: "var(--ox-danger)", flexShrink: 0, marginTop: 2 }} />
                    <div>
                      <p style={{ margin: 0, fontSize: 13.5, fontWeight: 600, color: "var(--ox-ink)" }}>
                        Unable to refresh account details
                      </p>
                      <p style={{ margin: "2px 0 0", fontSize: 12, color: "var(--ox-secondary)" }}>
                        {refreshError}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="ox-ctrl ox-ctrl--primary ox-ctrl--sm"
                    disabled={retrying}
                    onClick={handleRetryRefresh}
                  >
                    {retrying ? (
                      <>
                        <span className="ox-spinner" aria-hidden="true" />
                        <span>Retrying...</span>
                      </>
                    ) : (
                      <span>Retry</span>
                    )}
                  </button>
                </div>
              ) : null}

              {/* SECTION A: OVERVIEW */}
              {route === "overview" ? (
                <section aria-label="Account Overview" className="ox-enter">
                  <div className="ox-overview-grid">
                    {/* Left Column */}
                    <div className="ox-col-stack">
                      {/* Profile Overview Card */}
                      <article className="ox-card ox-card--hover">
                        <div className="ox-profile-row">
                          <AvatarDisplay
                            src={user.avatarUrl}
                            alt={`${displayName} portrait`}
                            initials={initials}
                            sizeClass="ox-avatar--md"
                          />
                          <div className="ox-profile-meta">
                            <h2 className="ox-profile-name">{displayName}</h2>
                            <p className="ox-profile-email">{user.email}</p>
                            {user.phone ? (
                              <p className="ox-profile-phone ox-tabular">{user.phone}</p>
                            ) : null}
                          </div>
                        </div>

                        <div className="ox-card-foot">
                          <span style={{ fontSize: 12, color: "var(--ox-secondary)" }}>
                            Account Profile
                          </span>
                          <button
                            type="button"
                            className="ox-ctrl ox-ctrl--canvas ox-ctrl--sm"
                            onClick={() => navigateTo("profile")}
                          >
                            <Pencil size={13} />
                            <span>Edit Profile</span>
                          </button>
                        </div>
                      </article>

                      {/* Inline Personal Information Card */}
                      <article className="ox-card">
                        <div className="ox-card-head-row" style={{ marginBottom: 18 }}>
                          <div>
                            <h2 className="ox-card-title">Personal Information</h2>
                            <p className="ox-card-sub">Primary contact details on your account.</p>
                          </div>
                          {!ovEditing ? (
                            <button
                              type="button"
                              className="ox-link-btn"
                              onClick={() => {
                                setOvName(user.fullName);
                                setOvPhone(user.phone);
                                setOvErrors({});
                                setOvEditing(true);
                              }}
                            >
                              Edit
                            </button>
                          ) : null}
                        </div>

                        <form className="ox-form-stack" noValidate onSubmit={handleOverviewSave}>
                          <div className="ox-field">
                            <label htmlFor="ox-ov-name" className="ox-label">
                              Full Name
                            </label>
                            <input
                              id="ox-ov-name"
                              type="text"
                              disabled={!ovEditing}
                              className="ox-input"
                              aria-invalid={Boolean(ovErrors.name)}
                              value={ovName}
                              onChange={(e) => setOvName(e.target.value)}
                            />
                            {ovErrors.name ? (
                              <p className="ox-field-error">{ovErrors.name}</p>
                            ) : null}
                          </div>

                          <div className="ox-field">
                            <div className="ox-label-row">
                              <label htmlFor="ox-ov-email" className="ox-label">
                                Email Address
                              </label>
                              <span className="ox-label-meta">
                                <Lock size={11} />
                                <span>Read-only</span>
                              </span>
                            </div>
                            <input
                              id="ox-ov-email"
                              type="email"
                              readOnly
                              className="ox-input"
                              value={user.email}
                            />
                          </div>

                          <div className="ox-field">
                            <label htmlFor="ox-ov-phone" className="ox-label">
                              Phone Number
                            </label>
                            <input
                              id="ox-ov-phone"
                              type="tel"
                              disabled={!ovEditing}
                              placeholder="Add a contact phone number"
                              className="ox-input ox-tabular"
                              aria-invalid={Boolean(ovErrors.phone)}
                              value={ovPhone}
                              onChange={(e) => setOvPhone(e.target.value)}
                            />
                            {ovErrors.phone ? (
                              <p className="ox-field-error">{ovErrors.phone}</p>
                            ) : null}
                          </div>

                          {ovEditing ? (
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "flex-end",
                                gap: 10,
                                paddingTop: 6,
                              }}
                            >
                              <button
                                type="button"
                                className="ox-ctrl ox-ctrl--outline ox-ctrl--sm"
                                onClick={() => {
                                  setOvName(user.fullName);
                                  setOvPhone(user.phone);
                                  setOvErrors({});
                                  setOvEditing(false);
                                }}
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                className="ox-ctrl ox-ctrl--primary ox-ctrl--sm"
                                disabled={ovSaving}
                              >
                                {ovSaving ? (
                                  <>
                                    <span className="ox-spinner" aria-hidden="true" />
                                    <span>Saving...</span>
                                  </>
                                ) : (
                                  <span>Save Changes</span>
                                )}
                              </button>
                            </div>
                          ) : null}
                        </form>
                      </article>
                    </div>

                    {/* Right Column */}
                    <div className="ox-col-stack">
                      {/* Account Readiness Card */}
                      <article className="ox-card">
                        <div className="ox-card-head-row" style={{ alignItems: "center" }}>
                          <div>
                            <p className="ox-kicker ox-kicker--sm">Account Readiness</p>
                            <h2 className="ox-card-title ox-card-title--sm" style={{ marginTop: 4 }}>
                              {readinessPct === 100
                                ? "Your account is ready"
                                : "Complete your account"}
                            </h2>
                            <p className="ox-card-sub">
                              {readinessPct === 100
                                ? "Contact details and shipping preferences are saved for seamless checkout."
                                : `${readinessDone} of ${readinessChecks.length} essentials set for smoother OxyGenX AER delivery.`}
                            </p>
                          </div>

                          <div className="ox-ring-wrap">
                            <svg className="ox-ring-svg" viewBox="0 0 44 44" aria-hidden="true">
                              <circle
                                cx="22"
                                cy="22"
                                r="18"
                                fill="none"
                                stroke="#E7EBE4"
                                strokeWidth="3.2"
                              />
                              <circle
                                className="ox-ring-fill"
                                cx="22"
                                cy="22"
                                r="18"
                                fill="none"
                                stroke={readinessPct === 100 ? "#8CC63F" : "#0D3B2C"}
                                strokeWidth="3.2"
                                strokeLinecap="round"
                                strokeDasharray={ringCircumference}
                                strokeDashoffset={ringDashOffset}
                              />
                            </svg>
                            <span className="ox-ring-label">{readinessPct}%</span>
                          </div>
                        </div>

                        <div className="ox-pill-row">
                          {readinessPct === 100 ? (
                            <span className="ox-badge ox-badge--success">
                              <Check size={12} />
                              <span>Checkout Ready</span>
                            </span>
                          ) : (
                            readinessChecks
                              .filter((c) => !c.done)
                              .map((c) => (
                                <button
                                  key={c.label}
                                  type="button"
                                  className="ox-pill"
                                  onClick={() => {
                                    if (c.action === "add-address") {
                                      navigateTo("addresses");
                                      openAddAddress();
                                    } else {
                                      navigateTo("profile");
                                      window.setTimeout(() => profPhoneRef.current?.focus(), 80);
                                    }
                                  }}
                                >
                                  <Plus size={12} style={{ color: "var(--ox-botanical)" }} />
                                  <span>{c.label}</span>
                                </button>
                              ))
                          )}
                        </div>
                      </article>

                      {/* Order Overview Card */}
                      <article className="ox-card">
                        <div className="ox-card-head-row" style={{ marginBottom: 14 }}>
                          <div>
                            <h2 className="ox-card-title">Order Overview</h2>
                            <p className="ox-card-sub">Summary of your OxyGenX purchases.</p>
                          </div>
                          <button
                            type="button"
                            className="ox-link-btn"
                            onClick={() => navigateTo("orders")}
                          >
                            <span>View All Orders</span>
                            <ArrowRight size={13} />
                          </button>
                        </div>

                        {orders.length === 0 ? (
                          <OrdersEmptyState compact />
                        ) : (
                          <div>
                            <div className="ox-orders-summary-grid">
                              <div className="ox-stat-tile">
                                <span className="ox-stat-label">Total Orders</span>
                                <span className="ox-stat-value">{orders.length}</span>
                              </div>
                              <div className="ox-stat-tile">
                                <span className="ox-stat-label">Last Order Date</span>
                                <span className="ox-stat-date">
                                  {formatDate(orders[0].created_at)}
                                </span>
                              </div>
                            </div>
                            <div style={{ paddingTop: 16, display: "flex", flexDirection: "column", gap: 10 }}>
                              <div className="ox-card-head-row">
                                <div style={{ minWidth: 0 }}>
                                  <p
                                    className="ox-mono"
                                    style={{ margin: 0, fontSize: 11, color: "var(--ox-secondary)" }}
                                  >
                                    {orders[0].order_number}
                                  </p>
                                  <p
                                    style={{
                                      margin: "3px 0 0",
                                      fontSize: 14,
                                      fontWeight: 600,
                                      color: "var(--ox-ink)",
                                    }}
                                  >
                                    {getOrderPrimaryTitle(orders[0])}
                                  </p>
                                </div>
                                <OrderStatusBadge status={orders[0].order_status} />
                              </div>
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "space-between",
                                  fontSize: 12.5,
                                }}
                              >
                                <span className="ox-tabular" style={{ fontWeight: 600 }}>
                                  {formatINR(orders[0].total_amount)}
                                </span>
                                <button
                                  type="button"
                                  className="ox-link-btn"
                                  onClick={() => setSelectedOrder(orders[0])}
                                >
                                  View Details →
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </article>

                      {/* Default Delivery Address Snapshot */}
                      <article className="ox-card">
                        <div className="ox-card-head-row">
                          <div>
                            <h2 className="ox-card-title">Default Delivery Address</h2>
                            <p className="ox-card-sub">Used automatically at checkout.</p>
                          </div>
                          <button
                            type="button"
                            className="ox-link-btn"
                            onClick={() => navigateTo("addresses")}
                          >
                            Manage
                          </button>
                        </div>

                        {!defaultAddress ? (
                          <div
                            className="ox-snapshot-box"
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              gap: 12,
                              flexWrap: "wrap",
                            }}
                          >
                            <span style={{ color: "var(--ox-secondary)" }}>
                              No saved delivery address on file yet.
                            </span>
                            <button
                              type="button"
                              className="ox-link-btn"
                              onClick={() => {
                                navigateTo("addresses");
                                openAddAddress();
                              }}
                            >
                              + Add New Address
                            </button>
                          </div>
                        ) : (
                          <div className="ox-snapshot-box">
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 8,
                                flexWrap: "wrap",
                              }}
                            >
                              <MapPin size={14} style={{ color: "var(--ox-botanical)" }} />
                              <span style={{ fontWeight: 600, color: "var(--ox-ink)" }}>
                                {defaultAddress.full_name}
                              </span>
                              {defaultAddress.is_default ? (
                                <span className="ox-badge ox-badge--success">Default</span>
                              ) : null}
                            </div>
                            <p
                              style={{
                                margin: "6px 0 0",
                                paddingLeft: 22,
                                color: "var(--ox-secondary)",
                              }}
                            >
                              {defaultAddress.address_line_1}
                              {defaultAddress.address_line_2
                                ? `, ${defaultAddress.address_line_2}`
                                : ""}
                              , {defaultAddress.city}, {defaultAddress.state} –{" "}
                              <span className="ox-tabular">{defaultAddress.postal_code}</span>,{" "}
                              {defaultAddress.country}
                            </p>
                            <p
                              className="ox-tabular"
                              style={{
                                margin: "4px 0 0",
                                paddingLeft: 22,
                                color: "var(--ox-secondary)",
                              }}
                            >
                              {defaultAddress.phone}
                            </p>
                          </div>
                        )}
                      </article>
                    </div>
                  </div>
                </section>
              ) : null}

              {/* SECTION B: MY PROFILE */}
              {route === "profile" ? (
                <section aria-label="My Profile" className="ox-enter ox-col-stack">
                  <div>
                    <h2 className="ox-section-title">Personal Information</h2>
                    <p className="ox-section-sub">Keep your account details up to date.</p>
                  </div>

                  <div className="ox-card ox-card--lg" style={{ display: "flex", flexDirection: "column", gap: 28 }}>
                    {/* Profile Portrait Row */}
                    <div className="ox-portrait-row">
                      <div className="ox-profile-row">
                        <AvatarDisplay
                          src={user.avatarUrl}
                          alt={`${displayName} portrait`}
                          initials={initials}
                          sizeClass="ox-avatar--lg"
                        />
                        <div>
                          <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: "var(--ox-ink)" }}>
                            Profile Portrait
                          </p>
                          <p style={{ margin: "3px 0 0", fontSize: 12, color: "var(--ox-secondary)" }}>
                            JPG, PNG, or WebP (max 2 MB). Stored securely in your OxyGenX profile.
                          </p>
                        </div>
                      </div>

                      <div className="ox-portrait-actions">
                        <label className="ox-file-btn">
                          {avatarBusy ? (
                            <span className="ox-spinner" aria-hidden="true" />
                          ) : (
                            <Upload size={13} style={{ color: "var(--ox-secondary)" }} />
                          )}
                          <span>{avatarBusy ? "Updating..." : "Upload Photo"}</span>
                          <input
                            ref={avatarInputRef}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            disabled={avatarBusy}
                            className="ox-sr-only"
                            onChange={handleAvatarChange}
                          />
                        </label>
                        {user.avatarUrl ? (
                          <button
                            type="button"
                            disabled={avatarBusy}
                            className="ox-ctrl ox-ctrl--ghost ox-ctrl--sm"
                            onClick={handleAvatarRemove}
                          >
                            Remove
                          </button>
                        ) : null}
                      </div>
                    </div>

                    {/* Full Personal Information Form */}
                    <form className="ox-form-stack" style={{ gap: 20 }} noValidate onSubmit={handleProfileSave}>
                      <div className="ox-label-row">
                        <p className="ox-helper">
                          Fields marked <span className="ox-req">*</span> are required.
                        </p>
                        {profileDirty ? (
                          <span className="ox-badge ox-badge--amber">
                            <span className="ox-badge-dot" />
                            <span>Unsaved changes</span>
                          </span>
                        ) : null}
                      </div>

                      <div className="ox-form-grid">
                        <div className="ox-field ox-span-2">
                          <label htmlFor="ox-prof-name" className="ox-label">
                            Full Name <span className="ox-req">*</span>
                          </label>
                          <input
                            id="ox-prof-name"
                            type="text"
                            required
                            placeholder="Enter your full name"
                            className="ox-input"
                            aria-invalid={Boolean(profErrors.name)}
                            value={profName}
                            onChange={(e) => {
                              setProfName(e.target.value);
                              if (profErrors.name) setProfErrors((p) => ({ ...p, name: undefined }));
                            }}
                          />
                          {profErrors.name ? (
                            <p className="ox-field-error">{profErrors.name}</p>
                          ) : null}
                        </div>

                        <div className="ox-field">
                          <div className="ox-label-row">
                            <label htmlFor="ox-prof-email" className="ox-label">
                              Email Address
                            </label>
                            <span className="ox-label-meta">
                              <Lock size={11} />
                              <span>{user.emailConfirmed ? "Verified sign-in email" : "Read-only"}</span>
                            </span>
                          </div>
                          <input
                            id="ox-prof-email"
                            type="email"
                            readOnly
                            className="ox-input"
                            value={user.email}
                          />
                          <p className="ox-helper">
                            Email address changes are protected and cannot be modified directly.
                          </p>
                        </div>

                        <div className="ox-field">
                          <label htmlFor="ox-prof-phone" className="ox-label">
                            Phone Number
                          </label>
                          <input
                            ref={profPhoneRef}
                            id="ox-prof-phone"
                            type="tel"
                            placeholder="+91 98765 43210"
                            className="ox-input ox-tabular"
                            aria-invalid={Boolean(profErrors.phone)}
                            value={profPhone}
                            onChange={(e) => {
                              setProfPhone(e.target.value);
                              if (profErrors.phone) setProfErrors((p) => ({ ...p, phone: undefined }));
                            }}
                          />
                          {profErrors.phone ? (
                            <p className="ox-field-error">{profErrors.phone}</p>
                          ) : null}
                          <p className="ox-helper">
                            Used for order delivery coordination when provided.
                          </p>
                        </div>
                      </div>

                      {profFormError ? (
                        <div role="alert" className="ox-alert">
                          {profFormError}
                        </div>
                      ) : null}

                      <div className="ox-card-foot" style={{ marginTop: 4 }}>
                        <p className="ox-helper">
                          {user.updatedAt ? `Last updated ${formatDate(user.updatedAt)}` : ""}
                        </p>
                        <div style={{ display: "flex", gap: 10 }}>
                          <button
                            type="button"
                            className="ox-ctrl ox-ctrl--outline"
                            disabled={!profileDirty || profSaving}
                            onClick={() => {
                              setProfName(user.fullName);
                              setProfPhone(user.phone);
                              setProfErrors({});
                              setProfFormError("");
                              showToast("Changes discarded");
                            }}
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="ox-ctrl ox-ctrl--primary"
                            disabled={!profileDirty || profSaving}
                          >
                            {profSaving ? (
                              <>
                                <span className="ox-spinner" aria-hidden="true" />
                                <span>Saving...</span>
                              </>
                            ) : (
                              <span>Save Changes</span>
                            )}
                          </button>
                        </div>
                      </div>
                    </form>
                  </div>
                </section>
              ) : null}

              {/* SECTION C: MY ORDERS */}
              {route === "orders" ? (
                <section aria-label="My Orders" className="ox-enter ox-col-stack">
                  <div>
                    <h2 className="ox-section-title">My Orders</h2>
                    <p className="ox-section-sub">Track and manage your OxyGenX purchases.</p>
                  </div>

                  {orders.length > 0 ? (
                    <div className="ox-toolbar">
                      <div className="ox-search-box">
                        <Search size={15} className="ox-input-lead-icon" />
                        <input
                          type="search"
                          placeholder="Search by order ID or product"
                          aria-label="Search orders"
                          className="ox-input ox-input--search"
                          value={orderSearch}
                          onChange={(e) => setOrderSearch(e.target.value)}
                        />
                      </div>

                      <div className="ox-filter-row" role="group" aria-label="Filter orders by status">
                        {orderFilterOptions.map((st) => (
                          <button
                            key={st}
                            type="button"
                            aria-pressed={orderStatusFilter === st}
                            className="ox-pill"
                            onClick={() => setOrderStatusFilter(st)}
                          >
                            {st === "all"
                              ? "All"
                              : ORDER_STATUS_LABEL[st as keyof typeof ORDER_STATUS_LABEL] ?? st}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  <div className="ox-card ox-card--flush">
                    {orders.length === 0 ? (
                      <OrdersEmptyState />
                    ) : filteredOrders.length === 0 ? (
                      <div className="ox-empty">
                        <p className="ox-empty-title">No matching orders found</p>
                        <p className="ox-empty-copy">
                          Try clearing your search or selecting another status filter.
                        </p>
                      </div>
                    ) : (
                      <>
                        <div className="ox-table-wrap">
                          <table className="ox-table">
                            <thead>
                              <tr>
                                <th>Order ID</th>
                                <th>Product</th>
                                <th>Date</th>
                                <th>Amount</th>
                                <th>Payment</th>
                                <th>Status</th>
                                <th style={{ textAlign: "right" }}>Action</th>
                              </tr>
                            </thead>
                            <tbody>
                              {filteredOrders.map((order) => (
                                <tr key={order.id}>
                                  <td className="ox-mono" style={{ fontSize: 12 }}>
                                    {order.order_number}
                                  </td>
                                  <td>
                                    <div className="ox-order-prod">
                                      <span className="ox-order-thumb">
                                        <Wind size={16} />
                                      </span>
                                      <span style={{ fontWeight: 500 }}>
                                        {getOrderPrimaryTitle(order)}
                                      </span>
                                    </div>
                                  </td>
                                  <td style={{ fontSize: 12.5, color: "var(--ox-secondary)" }}>
                                    {formatDate(order.created_at)}
                                  </td>
                                  <td className="ox-tabular" style={{ fontWeight: 500 }}>
                                    {formatINR(order.total_amount)}
                                  </td>
                                  <td style={{ fontSize: 12.5, color: "var(--ox-secondary)" }}>
                                    {PAYMENT_STATUS_LABEL[order.payment_status] ??
                                      order.payment_status}
                                  </td>
                                  <td>
                                    <OrderStatusBadge status={order.order_status} />
                                  </td>
                                  <td style={{ textAlign: "right" }}>
                                    <button
                                      type="button"
                                      className="ox-link-btn"
                                      onClick={() => setSelectedOrder(order)}
                                    >
                                      View Details
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        <div className="ox-orders-mobile">
                          {filteredOrders.map((order) => (
                            <article key={order.id} className="ox-order-card">
                              <div className="ox-card-head-row">
                                <div>
                                  <p
                                    className="ox-mono"
                                    style={{ margin: 0, fontSize: 11, color: "var(--ox-secondary)" }}
                                  >
                                    {order.order_number}
                                  </p>
                                  <p style={{ margin: "3px 0 0", fontSize: 14, fontWeight: 600 }}>
                                    {getOrderPrimaryTitle(order)}
                                  </p>
                                </div>
                                <OrderStatusBadge status={order.order_status} />
                              </div>
                              <div
                                style={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                  gap: 8,
                                  fontSize: 12,
                                  color: "var(--ox-secondary)",
                                }}
                              >
                                <span>
                                  {formatDate(order.created_at)} ·{" "}
                                  {PAYMENT_STATUS_LABEL[order.payment_status] ??
                                    order.payment_status}
                                </span>
                                <span
                                  className="ox-tabular"
                                  style={{ fontWeight: 600, color: "var(--ox-ink)" }}
                                >
                                  {formatINR(order.total_amount)}
                                </span>
                              </div>
                              <div>
                                <button
                                  type="button"
                                  className="ox-link-btn"
                                  onClick={() => setSelectedOrder(order)}
                                >
                                  View Details →
                                </button>
                              </div>
                            </article>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </section>
              ) : null}

              {/* SECTION D: SAVED ADDRESSES */}
              {route === "addresses" ? (
                <section aria-label="Saved Addresses" className="ox-enter ox-col-stack">
                  <div className="ox-section-head">
                    <div>
                      <h2 className="ox-section-title">Saved Addresses</h2>
                      <p className="ox-section-sub">
                        Manage your delivery addresses for a smoother checkout.
                      </p>
                    </div>
                    <button
                      type="button"
                      className="ox-ctrl ox-ctrl--primary"
                      onClick={openAddAddress}
                    >
                      <Plus size={15} />
                      <span>Add New Address</span>
                    </button>
                  </div>

                  {addresses.length >= 3 ? (
                    <div className="ox-search-box">
                      <Search size={15} className="ox-input-lead-icon" />
                      <input
                        type="search"
                        placeholder="Filter by recipient, city, or PIN"
                        aria-label="Filter saved addresses"
                        className="ox-input ox-input--search"
                        value={addressSearch}
                        onChange={(e) => setAddressSearch(e.target.value)}
                      />
                    </div>
                  ) : null}

                  {addresses.length === 0 ? (
                    <div className="ox-card">
                      <div className="ox-empty">
                        <span className="ox-empty-icon">
                          <MapPin size={20} />
                        </span>
                        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                          <h3 className="ox-empty-title">No saved addresses yet.</h3>
                          <p className="ox-empty-copy">
                            Add a delivery address to make your future purchases easier.
                          </p>
                        </div>
                        <button
                          type="button"
                          className="ox-ctrl ox-ctrl--primary"
                          onClick={openAddAddress}
                        >
                          <span>+ Add New Address</span>
                        </button>
                      </div>
                    </div>
                  ) : filteredAddresses.length === 0 ? (
                    <div className="ox-card">
                      <div className="ox-empty">
                        <p className="ox-empty-title">No addresses match your search</p>
                        <p className="ox-empty-copy">Try another name, city, or PIN code.</p>
                      </div>
                    </div>
                  ) : (
                    <div className="ox-two-col-grid">
                      {filteredAddresses.map((addr) => (
                        <article
                          key={addr.id}
                          className={`ox-card ox-card--hover${addr.is_default ? " ox-card--default" : ""}`}
                          style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}
                        >
                          <div>
                            <div className="ox-card-head-row">
                              <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                                <span className="ox-addr-icon">
                                  <MapPin size={15} />
                                </span>
                                <div style={{ minWidth: 0 }}>
                                  <h3
                                    style={{
                                      margin: 0,
                                      fontSize: 14,
                                      fontWeight: 600,
                                      color: "var(--ox-ink)",
                                      overflow: "hidden",
                                      textOverflow: "ellipsis",
                                      whiteSpace: "nowrap",
                                    }}
                                  >
                                    {addr.full_name}
                                  </h3>
                                </div>
                              </div>

                              <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                                {addr.is_default ? (
                                  <span className="ox-badge ox-badge--success">Default</span>
                                ) : null}
                                <button
                                  type="button"
                                  title="Copy formatted address"
                                  aria-label={`Copy address for ${addr.full_name}`}
                                  className="ox-icon-btn ox-icon-btn--flat"
                                  onClick={() => {
                                    void copyTextWithFallback(formatAddressPlain(addr)).then((ok) =>
                                      showToast(
                                        ok
                                          ? "Shipping address copied"
                                          : "Copy unavailable in this browser",
                                        !ok
                                      )
                                    );
                                  }}
                                >
                                  <Copy size={14} />
                                </button>
                              </div>
                            </div>

                            <div className="ox-addr-lines">
                              <span style={{ color: "var(--ox-ink)" }}>{addr.address_line_1}</span>
                              {addr.address_line_2 ? <span>{addr.address_line_2}</span> : null}
                              <span>
                                {addr.city}, {addr.state}{" "}
                                <span className="ox-mono ox-tabular" style={{ fontSize: 12, color: "var(--ox-ink)" }}>
                                  {addr.postal_code}
                                </span>
                              </span>
                              <span>{addr.country}</span>
                              <span className="ox-tabular" style={{ fontSize: 12, marginTop: 4 }}>
                                {addr.phone}
                              </span>
                            </div>
                          </div>

                          <div className="ox-card-foot">
                            <div>
                              {addr.is_default ? (
                                <span style={{ fontSize: 11.5, color: "var(--ox-secondary)" }}>
                                  Primary delivery address
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  disabled={settingDefaultId === addr.id}
                                  className="ox-link-btn"
                                  onClick={() => handleSetDefaultAddress(addr.id)}
                                >
                                  {settingDefaultId === addr.id ? "Updating..." : "Set as Default"}
                                </button>
                              )}
                            </div>

                            <div style={{ display: "flex", gap: 8 }}>
                              <button
                                type="button"
                                className="ox-ctrl ox-ctrl--outline ox-ctrl--sm"
                                onClick={() => openEditAddress(addr)}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="ox-ctrl ox-ctrl--danger-outline ox-ctrl--sm"
                                onClick={() => promptDeleteAddress(addr)}
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </section>
              ) : null}

              {/* SECTION E: ACCOUNT SETTINGS */}
              {route === "settings" ? (
                <section aria-label="Account Settings" className="ox-enter ox-col-stack">
                  <div>
                    <h2 className="ox-section-title">Account Settings</h2>
                    <p className="ox-section-sub">
                      Manage your password, account summary, data portability, and active session.
                    </p>
                  </div>

                  {/* Change Password */}
                  <article className="ox-card ox-card--lg" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                    <div>
                      <h3 className="ox-card-title">Change Password</h3>
                      <p className="ox-card-sub">
                        Use a strong password of at least 8 characters to keep your account protected.
                      </p>
                    </div>

                    {!user.hasPasswordAuth ? (
                      <div className="ox-alert ox-alert--info">
                        This account signs in using <strong>{user.authMethod}</strong>. Password
                        management is handled by that provider. To add an email password reset link,
                        you can use{" "}
                        <Link
                          href="/auth/forgot-password"
                          style={{ color: "var(--ox-forest)", fontWeight: 500 }}
                        >
                          Forgot password
                        </Link>
                        .
                      </div>
                    ) : (
                      <form
                        className="ox-form-stack"
                        style={{ maxWidth: 480 }}
                        noValidate
                        onSubmit={handlePasswordSubmit}
                      >
                        <div className="ox-field">
                          <label htmlFor="ox-pw-current" className="ox-label">
                            Current Password
                          </label>
                          <div className="ox-input-wrap">
                            <input
                              id="ox-pw-current"
                              type={pwShowCurrent ? "text" : "password"}
                              autoComplete="current-password"
                              className="ox-input ox-input--pw"
                              aria-invalid={Boolean(pwErrors.currentPassword)}
                              value={pwCurrent}
                              onChange={(e) => {
                                setPwCurrent(e.target.value);
                                if (pwErrors.currentPassword) {
                                  setPwErrors((p) => ({ ...p, currentPassword: "" }));
                                }
                              }}
                            />
                            <button
                              type="button"
                              aria-label="Toggle current password visibility"
                              className="ox-pw-toggle"
                              onClick={() => setPwShowCurrent((prev) => !prev)}
                            >
                              {pwShowCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                          </div>
                          {pwErrors.currentPassword ? (
                            <p className="ox-field-error">{pwErrors.currentPassword}</p>
                          ) : null}
                        </div>

                        <div className="ox-field">
                          <div className="ox-label-row">
                            <label htmlFor="ox-pw-new" className="ox-label">
                              New Password
                            </label>
                            {pwNew ? (
                              <span
                                style={{
                                  fontSize: 11,
                                  fontWeight: 500,
                                  color: pwStrengthMeta.color,
                                }}
                              >
                                {pwStrengthMeta.text}
                              </span>
                            ) : null}
                          </div>
                          <div className="ox-input-wrap">
                            <input
                              id="ox-pw-new"
                              type={pwShowNew ? "text" : "password"}
                              autoComplete="new-password"
                              className="ox-input ox-input--pw"
                              aria-invalid={Boolean(pwErrors.newPassword)}
                              value={pwNew}
                              onChange={(e) => {
                                setPwNew(e.target.value);
                                if (pwErrors.newPassword) {
                                  setPwErrors((p) => ({ ...p, newPassword: "" }));
                                }
                              }}
                            />
                            <button
                              type="button"
                              aria-label="Toggle new password visibility"
                              className="ox-pw-toggle"
                              onClick={() => setPwShowNew((prev) => !prev)}
                            >
                              {pwShowNew ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                          </div>

                          {pwNew ? (
                            <div>
                              <div className="ox-pw-segs" aria-hidden="true">
                                {[1, 2, 3, 4].map((seg) => (
                                  <span
                                    key={seg}
                                    className="ox-pw-seg"
                                    style={{
                                      backgroundColor:
                                        seg <= pwScore ? pwStrengthMeta.color : undefined,
                                    }}
                                  />
                                ))}
                              </div>
                              <ul className="ox-pw-rules">
                                <li className={`ox-pw-rule${pwRules.len ? " is-ok" : ""}`}>
                                  <span className="ox-pw-dot" />
                                  8+ characters
                                </li>
                                <li className={`ox-pw-rule${pwRules.case ? " is-ok" : ""}`}>
                                  <span className="ox-pw-dot" />
                                  Upper &amp; lowercase
                                </li>
                                <li className={`ox-pw-rule${pwRules.num ? " is-ok" : ""}`}>
                                  <span className="ox-pw-dot" />
                                  At least one number
                                </li>
                                <li className={`ox-pw-rule${pwRules.sym ? " is-ok" : ""}`}>
                                  <span className="ox-pw-dot" />
                                  Special character
                                </li>
                              </ul>
                            </div>
                          ) : null}

                          {pwErrors.newPassword ? (
                            <p className="ox-field-error">{pwErrors.newPassword}</p>
                          ) : null}
                        </div>

                        <div className="ox-field">
                          <label htmlFor="ox-pw-confirm" className="ox-label">
                            Confirm New Password
                          </label>
                          <div className="ox-input-wrap">
                            <input
                              id="ox-pw-confirm"
                              type={pwShowConfirm ? "text" : "password"}
                              autoComplete="new-password"
                              className="ox-input ox-input--pw"
                              aria-invalid={Boolean(pwErrors.confirmPassword)}
                              value={pwConfirm}
                              onChange={(e) => {
                                setPwConfirm(e.target.value);
                                if (pwErrors.confirmPassword) {
                                  setPwErrors((p) => ({ ...p, confirmPassword: "" }));
                                }
                              }}
                            />
                            <button
                              type="button"
                              aria-label="Toggle confirm password visibility"
                              className="ox-pw-toggle"
                              onClick={() => setPwShowConfirm((prev) => !prev)}
                            >
                              {pwShowConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                          </div>
                          {pwErrors.confirmPassword ? (
                            <p className="ox-field-error">{pwErrors.confirmPassword}</p>
                          ) : null}
                        </div>

                        {pwFormError ? (
                          <div role="alert" className="ox-alert">
                            {pwFormError}
                          </div>
                        ) : null}

                        <div style={{ paddingTop: 6 }}>
                          <button
                            type="submit"
                            className="ox-ctrl ox-ctrl--primary"
                            disabled={pwSaving}
                          >
                            {pwSaving ? (
                              <>
                                <span className="ox-spinner" aria-hidden="true" />
                                <span>Updating...</span>
                              </>
                            ) : (
                              <span>Update Password</span>
                            )}
                          </button>
                        </div>
                      </form>
                    )}
                  </article>

                  {/* Account Information & Current Browser Session */}
                  <div className="ox-two-col-grid">
                    <article
                      className="ox-card"
                      style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 20 }}
                    >
                      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <Info size={16} style={{ color: "var(--ox-botanical)" }} />
                          <h3 className="ox-card-title ox-card-title--sm">Account Information</h3>
                        </div>

                        <dl className="ox-dl">
                          <div className="ox-dl-row">
                            <dt>Registered Email</dt>
                            <dd>{user.email}</dd>
                          </div>
                          <div className="ox-dl-row">
                            <dt>Authentication</dt>
                            <dd>{user.authMethod}</dd>
                          </div>
                          <div className="ox-dl-row">
                            <dt>Account Status</dt>
                            <dd
                              style={{
                                color: user.emailConfirmed
                                  ? "var(--ox-success-text)"
                                  : "#92400e",
                              }}
                            >
                              {user.status}
                            </dd>
                          </div>
                        </dl>
                      </div>

                      <div className="ox-card-foot" style={{ marginTop: 0 }}>
                        <span style={{ fontSize: 11.5, color: "var(--ox-secondary)" }}>
                          Export your saved profile &amp; addresses
                        </span>
                        <button
                          type="button"
                          className="ox-ctrl ox-ctrl--canvas ox-ctrl--sm"
                          onClick={exportAccountJson}
                        >
                          <Download size={13} />
                          <span>Download JSON</span>
                        </button>
                      </div>
                    </article>

                    <article
                      className="ox-card"
                      style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 20 }}
                    >
                      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <ShieldCheck size={16} style={{ color: "var(--ox-botanical)" }} />
                          <h3 className="ox-card-title ox-card-title--sm">
                            Current Browser Session
                          </h3>
                        </div>

                        <div className="ox-session-box">
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              gap: 8,
                            }}
                          >
                            <span style={{ fontWeight: 500, color: "var(--ox-ink)" }}>
                              {sessionEnv}
                            </span>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 5,
                                fontSize: 10.5,
                                fontWeight: 500,
                                color: "var(--ox-success-text)",
                              }}
                            >
                              <span className="ox-live-dot" />
                              <span>Active now</span>
                            </span>
                          </div>
                          <span style={{ fontSize: 11, color: "var(--ox-secondary)" }}>
                            {user.lastSignInAt
                              ? `Session verified · ${formatDate(user.lastSignInAt)}`
                              : "Authenticated session"}
                          </span>
                        </div>

                        <p style={{ margin: 0, fontSize: 12, lineHeight: 1.55, color: "var(--ox-secondary)" }}>
                          Always sign out when accessing your OxyGenX account from a shared or
                          public device.
                        </p>
                      </div>

                      <div>
                        <button
                          type="button"
                          className="ox-ctrl ox-ctrl--danger-outline"
                          style={{
                            borderColor: "var(--ox-danger-border)",
                            backgroundColor: "rgba(255, 241, 242, 0.45)",
                          }}
                          onClick={promptSignOut}
                        >
                          <LogOut size={14} />
                          <span>Sign Out of This Session</span>
                        </button>
                      </div>
                    </article>
                  </div>
                </section>
              ) : null}
            </div>
          </div>
        </main>
      )}

      {/* Subtle Branded Footer */}
      <footer className="ox-footer">
        <div className="ox-footer-inner">
          <div className="ox-footer-top">
            <div>
              <p className="ox-serif" style={{ margin: 0, fontSize: 18, fontWeight: 500, color: "var(--ox-forest)" }}>
                OxyGenX AER
              </p>
              <p style={{ margin: "4px 0 0", fontSize: 12, color: "var(--ox-secondary)" }}>
                Powered by Nature. Engineered by Biotechnology.
              </p>
            </div>

            <nav aria-label="Footer Navigation" className="ox-footer-nav">
              <Link href="/#home">Home</Link>
              <Link href="/#technology">Technology</Link>
              <Link href="/#contact">Contact</Link>
              <button type="button" onClick={() => setLegalDoc("privacy")}>
                Privacy Policy
              </button>
              <button type="button" onClick={() => setLegalDoc("terms")}>
                Terms &amp; Conditions
              </button>
            </nav>
          </div>

          <div className="ox-footer-bottom">
            <span>© {footerYear} OxyGenX. All rights reserved.</span>
            <span>Breathe Cleaner. Live Better.</span>
          </div>
        </div>
      </footer>

      {/* Drawers & Modals */}
      <AddressDrawer
        open={drawerOpen}
        editing={editingAddress}
        defaultName={user.fullName}
        defaultPhone={user.phone}
        hasAnyAddresses={addresses.length > 0}
        onClose={() => setDrawerOpen(false)}
        onSave={handleSaveAddress}
      />

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        destructive={confirmState.destructive}
        busy={confirmState.busy}
        onCancel={() => {
          if (!confirmState.busy) {
            setConfirmState((prev) => ({ ...prev, open: false, action: null }));
          }
        }}
        onConfirm={handleConfirmProceed}
      />

      <OrderDetailsModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onToast={showToast}
      />

      <LegalModal docKey={legalDoc} onClose={() => setLegalDoc(null)} />

      <CommandPaletteModal
        open={cmdOpen}
        items={commandItems}
        onClose={() => setCmdOpen(false)}
      />
    </div>
  );
}
