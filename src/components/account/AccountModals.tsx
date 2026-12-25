"use client";

import { Download, Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  copyTextWithFallback,
  downloadTextFile,
  formatShippingSnapshot,
  getOrderPrimaryTitle,
  ORDER_STATUS_LABEL,
  PAYMENT_STATUS_LABEL,
  validatePhoneInput,
} from "@/components/account/types";
import { STORE_CONFIG } from "@/constants/store";
import { formatDate, formatINR } from "@/lib/utils/format";
import type { AddressRow, OrderStatus } from "@/types/database";
import type { OrderWithItems } from "@/types/domain";

const STATUS_BADGE_CLASS: Record<OrderStatus, string> = {
  pending: "ox-badge ox-badge--amber",
  confirmed: "ox-badge ox-badge--sky",
  processing: "ox-badge ox-badge--sky",
  shipped: "ox-badge ox-badge--indigo",
  delivered: "ox-badge ox-badge--success",
  cancelled: "ox-badge ox-badge--danger",
  refunded: "ox-badge ox-badge--surface",
};

const ORDER_STAGES: readonly OrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
];

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={STATUS_BADGE_CLASS[status] ?? "ox-badge"}>
      {ORDER_STATUS_LABEL[status] ?? status}
    </span>
  );
}

/* --------------------------------------------------------------------------
   Address Slide-Over Drawer (Add / Edit)
   -------------------------------------------------------------------------- */
export interface AddressFormValues {
  id?: string;
  full_name: string;
  phone: string;
  address_line_1: string;
  address_line_2: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  is_default: boolean;
}

export function AddressDrawer({
  open,
  editing,
  defaultName,
  defaultPhone,
  hasAnyAddresses,
  onClose,
  onSave,
}: {
  open: boolean;
  editing: AddressRow | null;
  defaultName: string;
  defaultPhone: string;
  hasAnyAddresses: boolean;
  onClose: () => void;
  onSave: (
    values: AddressFormValues
  ) => Promise<{ ok: boolean; message?: string; fieldErrors?: Record<string, string> }>;
}) {
  const [values, setValues] = useState<AddressFormValues>(() =>
    editing
      ? {
          id: editing.id,
          full_name: editing.full_name,
          phone: editing.phone,
          address_line_1: editing.address_line_1,
          address_line_2: editing.address_line_2 ?? "",
          city: editing.city,
          state: editing.state,
          postal_code: editing.postal_code,
          country: editing.country || "India",
          is_default: editing.is_default,
        }
      : {
          full_name: defaultName,
          phone: defaultPhone,
          address_line_1: "",
          address_line_2: "",
          city: "",
          state: "",
          postal_code: "",
          country: "India",
          is_default: !hasAnyAddresses,
        }
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const firstInputRef = useRef<HTMLInputElement>(null);

  const sessionKey = open ? `${editing?.id ?? "new"}:${defaultName}:${defaultPhone}:${hasAnyAddresses}` : "closed";
  const [prevSessionKey, setPrevSessionKey] = useState(sessionKey);
  if (sessionKey !== prevSessionKey) {
    setPrevSessionKey(sessionKey);
    if (open) {
      setErrors({});
      setFormError("");
      setValues(
        editing
          ? {
              id: editing.id,
              full_name: editing.full_name,
              phone: editing.phone,
              address_line_1: editing.address_line_1,
              address_line_2: editing.address_line_2 ?? "",
              city: editing.city,
              state: editing.state,
              postal_code: editing.postal_code,
              country: editing.country || "India",
              is_default: editing.is_default,
            }
          : {
              full_name: defaultName,
              phone: defaultPhone,
              address_line_1: "",
              address_line_2: "",
              city: "",
              state: "",
              postal_code: "",
              country: "India",
              is_default: !hasAnyAddresses,
            }
      );
    }
  }

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => firstInputRef.current?.focus(), 80);
    return () => window.clearTimeout(timer);
  }, [open]);

  const previewText = useMemo(() => {
    if (!values.address_line_1.trim() && !values.city.trim()) return "";
    return [
      values.address_line_1.trim(),
      values.address_line_2.trim(),
      [values.city.trim(), values.state.trim()].filter(Boolean).join(", "),
      values.postal_code.trim(),
      values.country.trim(),
    ]
      .filter(Boolean)
      .join(" · ");
  }, [values]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError("");
    const nextErrors: Record<string, string> = {};

    if (values.full_name.trim().length < 2) {
      nextErrors.full_name = "Recipient name is required.";
    }
    const phoneErr = validatePhoneInput(values.phone, true);
    if (phoneErr) nextErrors.phone = phoneErr;
    if (values.address_line_1.trim().length < 5) {
      nextErrors.address_line_1 = "Please enter a street address (at least 5 characters).";
    }
    if (values.city.trim().length < 2) nextErrors.city = "City is required.";
    if (values.state.trim().length < 2) nextErrors.state = "State is required.";
    if (!/^[1-9][0-9]{5}$/.test(values.postal_code.trim())) {
      nextErrors.postal_code = "Enter a valid 6-digit Indian PIN code.";
    }
    if (values.country.trim().length < 2) nextErrors.country = "Country is required.";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      const res = await onSave({
        ...values,
        full_name: values.full_name.trim(),
        phone: values.phone.trim(),
        address_line_1: values.address_line_1.trim(),
        address_line_2: values.address_line_2.trim(),
        city: values.city.trim(),
        state: values.state.trim(),
        postal_code: values.postal_code.trim(),
        country: values.country.trim() || "India",
      });
      if (!res.ok) {
        if (res.fieldErrors) setErrors(res.fieldErrors);
        setFormError(res.message || "Could not save shipping address.");
        return;
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const updateField = <K extends keyof AddressFormValues>(key: K, value: AddressFormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ox-address-drawer-title"
      aria-hidden={!open}
      className={`ox-drawer-backdrop${open ? " is-open" : ""}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="ox-drawer-panel">
        <div className="ox-modal-head">
          <div>
            <p className="ox-kicker ox-kicker--sm">Delivery Preferences</p>
            <h3 id="ox-address-drawer-title" className="ox-card-title" style={{ marginTop: 4 }}>
              {editing ? "Edit Shipping Address" : "Add Shipping Address"}
            </h3>
          </div>
          <button
            type="button"
            className="ox-icon-btn"
            aria-label="Close address drawer"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>

        <form id="ox-address-form" className="ox-drawer-body" noValidate onSubmit={handleSubmit}>
          <div className="ox-field">
            <span className="ox-label">Address Label</span>
            <div className="ox-pill-row" style={{ marginTop: 0 }} role="group" aria-label="Address label (not stored in current schema)">
              {["Home", "Office", "Studio", "Other"].map((label) => (
                <button
                  key={label}
                  type="button"
                  disabled
                  aria-pressed="false"
                  className="ox-pill"
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="ox-helper">
              Address labels are not persisted yet because the current addresses table does not include a label column.
            </p>
          </div>

          <div className="ox-form-grid">
            <div className="ox-field">
              <label htmlFor="ox-addr-recipient" className="ox-label">
                Recipient Name <span className="ox-req">*</span>
              </label>
              <input
                ref={firstInputRef}
                id="ox-addr-recipient"
                type="text"
                className="ox-input"
                placeholder="Full name"
                aria-invalid={Boolean(errors.full_name)}
                value={values.full_name}
                onChange={(e) => updateField("full_name", e.target.value)}
              />
              {errors.full_name ? <p className="ox-field-error">{errors.full_name}</p> : null}
            </div>

            <div className="ox-field">
              <label htmlFor="ox-addr-phone" className="ox-label">
                Phone Number <span className="ox-req">*</span>
              </label>
              <input
                id="ox-addr-phone"
                type="tel"
                className="ox-input ox-tabular"
                placeholder="+91 98765 43210"
                aria-invalid={Boolean(errors.phone)}
                value={values.phone}
                onChange={(e) => updateField("phone", e.target.value)}
              />
              {errors.phone ? <p className="ox-field-error">{errors.phone}</p> : null}
            </div>
          </div>

          <div className="ox-field">
            <label htmlFor="ox-addr-line1" className="ox-label">
              Address Line 1 <span className="ox-req">*</span>
            </label>
            <input
              id="ox-addr-line1"
              type="text"
              className="ox-input"
              placeholder="House / Flat number, building, street"
              aria-invalid={Boolean(errors.address_line_1)}
              value={values.address_line_1}
              onChange={(e) => updateField("address_line_1", e.target.value)}
            />
            {errors.address_line_1 ? (
              <p className="ox-field-error">{errors.address_line_1}</p>
            ) : null}
          </div>

          <div className="ox-field">
            <label htmlFor="ox-addr-line2" className="ox-label">
              Address Line 2 <span style={{ color: "var(--ox-secondary)", fontWeight: 400 }}>(optional)</span>
            </label>
            <input
              id="ox-addr-line2"
              type="text"
              className="ox-input"
              placeholder="Apartment, locality, or landmark"
              value={values.address_line_2}
              onChange={(e) => updateField("address_line_2", e.target.value)}
            />
          </div>

          <div className="ox-form-grid">
            <div className="ox-field">
              <label htmlFor="ox-addr-city" className="ox-label">
                City <span className="ox-req">*</span>
              </label>
              <input
                id="ox-addr-city"
                type="text"
                className="ox-input"
                placeholder="City"
                aria-invalid={Boolean(errors.city)}
                value={values.city}
                onChange={(e) => updateField("city", e.target.value)}
              />
              {errors.city ? <p className="ox-field-error">{errors.city}</p> : null}
            </div>

            <div className="ox-field">
              <label htmlFor="ox-addr-state" className="ox-label">
                State <span className="ox-req">*</span>
              </label>
              <input
                id="ox-addr-state"
                type="text"
                className="ox-input"
                placeholder="State / Province"
                aria-invalid={Boolean(errors.state)}
                value={values.state}
                onChange={(e) => updateField("state", e.target.value)}
              />
              {errors.state ? <p className="ox-field-error">{errors.state}</p> : null}
            </div>
          </div>

          <div className="ox-form-grid">
            <div className="ox-field">
              <label htmlFor="ox-addr-pin" className="ox-label">
                PIN Code <span className="ox-req">*</span>
              </label>
              <input
                id="ox-addr-pin"
                type="text"
                inputMode="numeric"
                className="ox-input ox-tabular"
                placeholder="e.g. 380009"
                aria-invalid={Boolean(errors.postal_code)}
                value={values.postal_code}
                onChange={(e) => updateField("postal_code", e.target.value)}
              />
              {errors.postal_code ? <p className="ox-field-error">{errors.postal_code}</p> : null}
            </div>

            <div className="ox-field">
              <label htmlFor="ox-addr-country" className="ox-label">
                Country <span className="ox-req">*</span>
              </label>
              <input
                id="ox-addr-country"
                type="text"
                className="ox-input"
                aria-invalid={Boolean(errors.country)}
                value={values.country}
                onChange={(e) => updateField("country", e.target.value)}
              />
              {errors.country ? <p className="ox-field-error">{errors.country}</p> : null}
            </div>
          </div>

          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              cursor: "pointer",
              fontSize: 12.5,
              fontWeight: 500,
              color: "var(--ox-ink)",
              paddingTop: 4,
            }}
          >
            <input
              type="checkbox"
              checked={values.is_default}
              onChange={(e) => updateField("is_default", e.target.checked)}
              style={{ width: 16, height: 16, accentColor: "var(--ox-forest)" }}
            />
            <span>Set as default shipping address</span>
          </label>

          {previewText ? (
            <div className="ox-snapshot-box" style={{ marginTop: 4 }}>
              <span className="ox-kicker ox-kicker--sm" style={{ color: "var(--ox-secondary)" }}>
                Formatted Preview
              </span>
              <p style={{ margin: "6px 0 0", color: "var(--ox-ink)", lineHeight: 1.55 }}>
                {previewText}
              </p>
            </div>
          ) : null}

          {formError ? (
            <div role="alert" className="ox-alert">
              {formError}
            </div>
          ) : null}
        </form>

        <div className="ox-modal-foot">
          <button type="button" className="ox-ctrl ox-ctrl--outline" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            form="ox-address-form"
            className="ox-ctrl ox-ctrl--primary"
            disabled={saving}
          >
            {saving ? (
              <>
                <span className="ox-spinner" aria-hidden="true" />
                <span>Saving...</span>
              </>
            ) : (
              <span>Save Address</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------------
   Confirmation Dialog
   -------------------------------------------------------------------------- */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  destructive,
  busy,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  destructive: boolean;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ox-confirm-title"
      aria-hidden={!open}
      className={`ox-modal-backdrop${open ? " is-open" : ""}`}
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onCancel();
      }}
    >
      <div className="ox-modal-panel ox-modal-panel--sm" style={{ padding: 24 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <h3 id="ox-confirm-title" className="ox-card-title">
            {title}
          </h3>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: "var(--ox-secondary)" }}>
            {message}
          </p>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: 10,
            marginTop: 22,
          }}
        >
          <button
            type="button"
            className="ox-ctrl ox-ctrl--outline"
            disabled={busy}
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className={`ox-ctrl ${destructive ? "ox-ctrl--danger" : "ox-ctrl--primary"}`}
            disabled={busy}
            onClick={onConfirm}
          >
            {busy ? (
              <>
                <span className="ox-spinner" aria-hidden="true" />
                <span>Working...</span>
              </>
            ) : (
              <span>{confirmLabel}</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------------
   Order Details Modal
   -------------------------------------------------------------------------- */
export function OrderDetailsModal({
  order,
  onClose,
  onToast,
}: {
  order: OrderWithItems | null;
  onClose: () => void;
  onToast: (message: string, isError?: boolean) => void;
}) {
  const open = Boolean(order);
  const currentStageIdx = order ? ORDER_STAGES.indexOf(order.order_status) : -1;
  const isTerminalIssue = order?.order_status === "cancelled" || order?.order_status === "refunded";
  const formattedAddress = order ? formatShippingSnapshot(order.shipping_address) : "";

  const handleDownloadSummary = () => {
    if (!order) return;
    const itemLines = order.items.map(
      (item) =>
        `  - ${item.product_name} × ${item.quantity} (${formatINR(item.unit_price)} each) = ${formatINR(item.subtotal)}`
    );
    const lines = [
      "OXYGENX AER — ORDER SUMMARY",
      `Order Number: ${order.order_number}`,
      `Order Date: ${formatDate(order.created_at)}`,
      `Status: ${ORDER_STATUS_LABEL[order.order_status]}`,
      `Payment Status: ${PAYMENT_STATUS_LABEL[order.payment_status]}`,
      "",
      "Items:",
      ...(itemLines.length > 0 ? itemLines : ["  - OxyGenX AER"]),
      "",
      `Subtotal: ${formatINR(order.subtotal)}`,
      `Shipping: ${order.shipping_amount === 0 ? "Free" : formatINR(order.shipping_amount)}`,
      `Tax (GST): ${formatINR(order.tax_amount)}`,
      `Total: ${formatINR(order.total_amount)}`,
      formattedAddress ? `Shipping Address: ${formattedAddress}` : "",
    ].filter((line) => line !== undefined);

    const ok = downloadTextFile(
      `OxyGenX-Order-${order.order_number}.txt`,
      lines.join("\n"),
      "text/plain;charset=utf-8"
    );
    onToast(ok ? "Order summary downloaded" : "Download unavailable in this browser", !ok);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ox-order-modal-title"
      aria-hidden={!open}
      className={`ox-modal-backdrop${open ? " is-open" : ""}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="ox-modal-panel ox-modal-panel--lg">
        <div className="ox-modal-head">
          <div style={{ minWidth: 0 }}>
            <p className="ox-kicker ox-kicker--sm" style={{ color: "var(--ox-secondary)" }}>
              Order Summary
            </p>
            <h3 id="ox-order-modal-title" className="ox-card-title" style={{ marginTop: 4 }}>
              {order ? getOrderPrimaryTitle(order) : "Order Details"}
            </h3>
          </div>
          <button
            type="button"
            className="ox-icon-btn"
            aria-label="Close order details"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>

        {order ? (
          <div className="ox-modal-body">
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                paddingBottom: 14,
                borderBottom: "1px solid var(--ox-hairline)",
                flexWrap: "wrap",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span className="ox-mono" style={{ fontSize: 12.5, color: "var(--ox-ink)" }}>
                  {order.order_number}
                </span>
                <button
                  type="button"
                  className="ox-link-btn"
                  onClick={() => {
                    void copyTextWithFallback(order.order_number).then((ok) =>
                      onToast(ok ? "Order ID copied" : "Copy unavailable in this browser", !ok)
                    );
                  }}
                >
                  Copy
                </button>
              </div>
              <OrderStatusBadge status={order.order_status} />
            </div>

            {isTerminalIssue ? (
              <div className="ox-alert">
                This order has been {order.order_status === "refunded" ? "refunded" : "cancelled"}.
              </div>
            ) : (
              <div className="ox-stepper" aria-label="Order progress">
                {ORDER_STAGES.map((stage, idx) => {
                  const done = currentStageIdx >= idx;
                  return (
                    <div key={stage}>
                      <div className={`ox-step-bar${done ? " is-done" : ""}`} />
                      <span className={`ox-step-label${done ? " is-done" : ""}`}>
                        {ORDER_STATUS_LABEL[stage]}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {order.items.length > 0 ? (
              <div className="ox-snapshot-box" style={{ marginTop: 0 }}>
                <span className="ox-kicker ox-kicker--sm" style={{ color: "var(--ox-secondary)" }}>
                  Items
                </span>
                <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 8 }}>
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 12,
                        fontSize: 12.5,
                      }}
                    >
                      <span style={{ color: "var(--ox-ink)" }}>
                        {item.product_name} × {item.quantity}
                      </span>
                      <span className="ox-tabular" style={{ fontWeight: 500, color: "var(--ox-ink)" }}>
                        {formatINR(item.subtotal)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <dl className="ox-dl">
              <div className="ox-dl-row">
                <dt>Order Date</dt>
                <dd>{formatDate(order.created_at)}</dd>
              </div>
              <div className="ox-dl-row">
                <dt>Subtotal</dt>
                <dd className="ox-tabular">{formatINR(order.subtotal)}</dd>
              </div>
              <div className="ox-dl-row">
                <dt>Shipping</dt>
                <dd className="ox-tabular">
                  {order.shipping_amount === 0 ? "Free" : formatINR(order.shipping_amount)}
                </dd>
              </div>
              <div className="ox-dl-row">
                <dt>Tax (GST)</dt>
                <dd className="ox-tabular">{formatINR(order.tax_amount)}</dd>
              </div>
              <div className="ox-dl-row">
                <dt style={{ fontWeight: 600, color: "var(--ox-ink)" }}>Total Amount</dt>
                <dd className="ox-tabular" style={{ fontWeight: 600, color: "var(--ox-forest)" }}>
                  {formatINR(order.total_amount)}
                </dd>
              </div>
              <div className="ox-dl-row">
                <dt>Payment Status</dt>
                <dd>{PAYMENT_STATUS_LABEL[order.payment_status] ?? order.payment_status}</dd>
              </div>
              {formattedAddress ? (
                <div className="ox-dl-row" style={{ alignItems: "flex-start" }}>
                  <dt>Delivery Address</dt>
                  <dd style={{ maxWidth: 280 }}>{formattedAddress}</dd>
                </div>
              ) : null}
            </dl>

            <div
              style={{
                paddingTop: 12,
                borderTop: "1px solid var(--ox-hairline)",
                display: "flex",
                justifyContent: "flex-end",
              }}
            >
              <button
                type="button"
                className="ox-ctrl ox-ctrl--canvas ox-ctrl--sm"
                onClick={handleDownloadSummary}
              >
                <Download size={14} />
                <span>Download Summary</span>
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------------
   Legal Policy Modal
   -------------------------------------------------------------------------- */
export type LegalDocKey = "privacy" | "terms" | null;

export function LegalModal({
  docKey,
  onClose,
}: {
  docKey: LegalDocKey;
  onClose: () => void;
}) {
  const open = Boolean(docKey);
  const title = docKey === "terms" ? "Terms & Conditions" : "Privacy Policy";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ox-legal-title"
      aria-hidden={!open}
      className={`ox-modal-backdrop${open ? " is-open" : ""}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="ox-modal-panel ox-modal-panel--lg">
        <div className="ox-modal-head">
          <h3 id="ox-legal-title" className="ox-card-title">
            {title}
          </h3>
          <button
            type="button"
            className="ox-icon-btn"
            aria-label="Close policy dialog"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>
        <div
          className="ox-modal-body"
          style={{ fontSize: 13.5, lineHeight: 1.65, color: "var(--ox-secondary)" }}
        >
          {docKey === "terms" ? (
            <>
              <p style={{ margin: 0 }}>
                By accessing the OxyGenX AER customer account portal, you agree to keep your login
                credentials confidential and provide accurate contact and shipping information for
                order deliveries.
              </p>
              <p style={{ margin: 0 }}>
                Product availability, delivery schedules, and specification updates remain governed
                by the confirmed terms provided at the time of purchase.
              </p>
              <p style={{ margin: 0 }}>
                Questions regarding these terms may be directed to{" "}
                <a
                  href={`mailto:${STORE_CONFIG.supportEmail}`}
                  style={{ color: "var(--ox-forest)", fontWeight: 500 }}
                >
                  {STORE_CONFIG.supportEmail}
                </a>
                .
              </p>
            </>
          ) : (
            <>
              <p style={{ margin: 0 }}>
                OxyGenX respects your privacy and collects only the account, contact, and delivery
                information necessary to manage your OxyGenX AER purchases and support requests.
              </p>
              <p style={{ margin: 0 }}>
                Your personal details and saved shipping addresses are used strictly for order
                fulfillment, customer communication, and account security. We never sell customer
                personal information to third parties.
              </p>
              <p style={{ margin: 0 }}>
                For data access or deletion requests, contact{" "}
                <a
                  href={`mailto:${STORE_CONFIG.supportEmail}`}
                  style={{ color: "var(--ox-forest)", fontWeight: 500 }}
                >
                  {STORE_CONFIG.supportEmail}
                </a>
                .
              </p>
            </>
          )}
        </div>
        <div className="ox-modal-foot">
          <button type="button" className="ox-ctrl ox-ctrl--primary ox-ctrl--sm" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------------
   Quick Jump Command Palette (Cmd/Ctrl + K)
   -------------------------------------------------------------------------- */
export interface CommandActionItem {
  id: string;
  label: string;
  hint: string;
  icon: React.ReactNode;
  run: () => void;
}

export function CommandPaletteModal({
  open,
  items,
  onClose,
}: {
  open: boolean;
  items: CommandActionItem[];
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) => item.label.toLowerCase().includes(q) || item.hint.toLowerCase().includes(q)
    );
  }, [items, query]);

  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setQuery("");
      setActiveIdx(0);
    }
  }

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => window.clearTimeout(timer);
  }, [open]);

  const safeActiveIdx = filtered.length === 0 ? 0 : Math.min(activeIdx, filtered.length - 1);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick Account Navigation"
      aria-hidden={!open}
      className={`ox-modal-backdrop ox-modal-backdrop--top${open ? " is-open" : ""}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="ox-modal-panel" style={{ maxWidth: 452 }}>
        <div className="ox-cmd-input-row">
          <Search size={16} style={{ color: "var(--ox-secondary)", flexShrink: 0 }} />
          <input
            ref={inputRef}
            type="text"
            autoComplete="off"
            placeholder="Jump to section or action..."
            className="ox-cmd-input"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            onKeyDown={(e) => {
              if (filtered.length === 0) return;
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                const dir = e.key === "ArrowDown" ? 1 : -1;
                setActiveIdx((prev) => (prev + dir + filtered.length) % filtered.length);
              } else if (e.key === "Enter") {
                e.preventDefault();
                const chosen = filtered[safeActiveIdx];
                onClose();
                chosen?.run();
              }
            }}
          />
          <kbd className="ox-kbd">ESC</kbd>
        </div>

        <ul className="ox-cmd-list" role="listbox">
          {filtered.length === 0 ? (
            <li
              style={{
                padding: "24px 16px",
                textAlign: "center",
                fontSize: 12.5,
                color: "var(--ox-secondary)",
              }}
            >
              No matching actions found.
            </li>
          ) : (
            filtered.map((item, idx) => (
              <li key={item.id}>
                <button
                  type="button"
                  data-active={idx === safeActiveIdx ? "true" : "false"}
                  className="ox-cmd-item"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => {
                    onClose();
                    item.run();
                  }}
                >
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
                    <span style={{ color: "var(--ox-secondary)", display: "inline-flex" }}>
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </span>
                  <span className="ox-mono" style={{ fontSize: 10, color: "var(--ox-secondary)" }}>
                    {item.hint}
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>

        <div className="ox-cmd-foot">
          <span>Use ↑ ↓ to navigate · Enter to select</span>
          <span className="ox-mono" style={{ fontSize: 10 }}>
            OxyGenX Portal
          </span>
        </div>
      </div>
    </div>
  );
}
