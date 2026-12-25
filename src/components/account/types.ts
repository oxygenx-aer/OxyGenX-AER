import type { AddressRow, OrderStatus, PaymentStatus, UserRole } from "@/types/database";
import type { OrderWithItems } from "@/types/domain";

export type AccountRoute = "overview" | "profile" | "orders" | "addresses" | "settings";

export const VALID_ACCOUNT_ROUTES: readonly AccountRoute[] = [
  "overview",
  "profile",
  "orders",
  "addresses",
  "settings",
];

export interface AccountUserSummary {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  avatarUrl: string | null;
  emailConfirmed: boolean;
  status: string;
  authMethod: string;
  hasPasswordAuth: boolean;
  lastSignInAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  role: UserRole;
}

export interface AccountBundle {
  user: AccountUserSummary;
  orders: OrderWithItems[];
  addresses: AddressRow[];
}

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  pending: "Pending",
  authorized: "Authorized",
  paid: "Paid",
  failed: "Failed",
  refunded: "Refunded",
};

export function getInitials(name: string, email?: string): string {
  const clean = (name || "").trim();
  if (clean) {
    const parts = clean.split(/\s+/);
    return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? parts[0]?.[1] ?? "")).toUpperCase();
  }
  const mailPrefix = (email || "").split("@")[0]?.trim() || "";
  if (mailPrefix.length >= 2) return mailPrefix.slice(0, 2).toUpperCase();
  return "OX";
}

export function getFirstName(name: string, email?: string): string {
  const clean = (name || "").trim();
  if (clean) {
    return clean.split(/\s+/)[0] || "Member";
  }
  const mailPrefix = (email || "").split("@")[0]?.trim();
  if (mailPrefix) return mailPrefix;
  return "Member";
}

export function validatePhoneInput(value: string, required = false): string {
  const clean = value.trim();
  if (!clean) return required ? "Please enter a phone number." : "";
  if (!/^\+?[0-9\s-]{8,15}$/.test(clean)) return "Enter a valid phone number.";
  return "";
}

export function getOrderPrimaryTitle(order: OrderWithItems): string {
  if (order.items.length === 0) return "OxyGenX AER Order";
  if (order.items.length === 1) return order.items[0].product_name;
  return `${order.items[0].product_name} + ${order.items.length - 1} more`;
}

export function formatShippingSnapshot(snapshot: OrderWithItems["shipping_address"]): string {
  if (!snapshot) return "";
  return [
    snapshot.full_name,
    snapshot.address_line_1,
    snapshot.address_line_2,
    `${snapshot.city}, ${snapshot.state} – ${snapshot.postal_code}`,
    snapshot.country,
  ]
    .filter(Boolean)
    .join(", ");
}

export function formatAddressPlain(addr: AddressRow): string {
  return [
    addr.full_name,
    addr.address_line_1,
    addr.address_line_2,
    `${addr.city}, ${addr.state} ${addr.postal_code}`,
    addr.country,
    addr.phone,
  ]
    .filter(Boolean)
    .join("\n");
}

export function parseBrowserSessionLabel(): string {
  if (typeof navigator === "undefined") return "Current Browser";
  const ua = navigator.userAgent || "";
  let browser = "Web Browser";
  if (/Edg\//.test(ua)) browser = "Microsoft Edge";
  else if (/Chrome\//.test(ua) && !/Chromium/.test(ua)) browser = "Google Chrome";
  else if (/Safari\//.test(ua) && !/Chrome/.test(ua)) browser = "Safari";
  else if (/Firefox\//.test(ua)) browser = "Firefox";

  let os = "Desktop";
  if (/Android/i.test(ua)) os = "Android";
  else if (/iPhone|iPad|iPod/i.test(ua)) os = "iOS";
  else if (/Mac OS X/i.test(ua)) os = "macOS";
  else if (/Windows/i.test(ua)) os = "Windows";
  else if (/Linux/i.test(ua)) os = "Linux";
  return `${browser} on ${os}`;
}

export function downloadTextFile(filename: string, content: string, mimeType: string): boolean {
  try {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return true;
  } catch {
    return false;
  }
}

export function copyTextWithFallback(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    return navigator.clipboard
      .writeText(text)
      .then(() => true)
      .catch(() => legacyCopy(text));
  }
  return Promise.resolve(legacyCopy(text));
}

function legacyCopy(text: string): boolean {
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-9999px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
