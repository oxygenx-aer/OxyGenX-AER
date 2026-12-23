"use client";

import Link from "next/link";
import { Minus, Plus, ShoppingCart, Trash2, X } from "lucide-react";
import type { CartState, StorefrontProduct } from "@/types/domain";
import { formatINR } from "@/lib/utils/format";

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartState | null;
  product: StorefrontProduct | null;
  authenticated: boolean;
  busy: boolean;
  error: string | null;
  onAddProduct: (productId: string) => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
}

export function CartDrawer({
  open,
  onClose,
  cart,
  product,
  authenticated,
  busy,
  error,
  onAddProduct,
  onUpdateQuantity,
}: CartDrawerProps) {
  if (!open) return null;

  const items = cart?.items ?? [];
  const totals = cart?.totals;
  const canAddCatalogProduct =
    Boolean(product) &&
    product?.dataSource === "database" &&
    product.is_active &&
    product.stock_quantity > 0 &&
    product.price > 0;

  return (
    <div
      className="cart-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="cart-drawer">
        <div className="cart-head">
          <div className="cart-title-wrap">
            <ShoppingCart size={18} strokeWidth={1.8} />
            <h2 id="cart-drawer-title">Your Cart</h2>
            {totals && totals.itemCount > 0 ? (
              <span className="cart-pill">{totals.itemCount}</span>
            ) : null}
          </div>
          <button
            type="button"
            className="cart-close"
            onClick={onClose}
            aria-label="Close shopping cart"
          >
            <X size={18} />
          </button>
        </div>

        <div className="cart-body">
          {error ? (
            <p className="cart-alert" role="alert">
              {error}
            </p>
          ) : null}

          {cart?.warnings.map((warn) => (
            <p key={warn} className="cart-alert">
              {warn}
            </p>
          ))}

          {items.length === 0 ? (
            <div className="cart-empty">
              <h3>Your cart is empty</h3>
              <p>
                Explore the OxyGenX AER system or request a private prototype demonstration with our
                team.
              </p>
              {canAddCatalogProduct && product ? (
                <button
                  type="button"
                  className="btn"
                  disabled={busy}
                  onClick={() => onAddProduct(product.id)}
                >
                  {busy ? "Adding…" : `Add ${product.name} — ${formatINR(product.price)}`}
                </button>
              ) : (
                <a className="btn" href="#contact" onClick={onClose}>
                  Request a demo
                </a>
              )}
            </div>
          ) : (
            <ul className="cart-items">
              {items.map((item) => (
                <li key={item.productId} className="cart-item">
                  <div className="cart-item-top">
                    <div>
                      <div className="cart-item-name">{item.name}</div>
                      <div className="cart-item-sku">{item.sku}</div>
                    </div>
                    <div className="cart-item-price">{formatINR(item.lineTotal)}</div>
                  </div>
                  <div className="cart-item-controls">
                    <div className="cart-qty">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onUpdateQuantity(item.productId, item.quantity - 1)}
                        aria-label={`Decrease quantity for ${item.name}`}
                      >
                        <Minus size={14} />
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        type="button"
                        disabled={busy || item.quantity >= item.stockQuantity}
                        onClick={() => onUpdateQuantity(item.productId, item.quantity + 1)}
                        aria-label={`Increase quantity for ${item.name}`}
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                    <button
                      type="button"
                      className="cart-remove"
                      disabled={busy}
                      onClick={() => onUpdateQuantity(item.productId, 0)}
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="cart-foot">
          {totals && items.length > 0 ? (
            <div className="cart-summary">
              <div>
                <span>Subtotal</span>
                <span>{formatINR(totals.subtotal)}</span>
              </div>
              <div>
                <span>Shipping</span>
                <span>
                  {totals.shippingAmount === 0 ? "Free" : formatINR(totals.shippingAmount)}
                </span>
              </div>
              <div>
                <span>GST (18%)</span>
                <span>{formatINR(totals.taxAmount)}</span>
              </div>
              <div className="cart-total-row">
                <span>Total</span>
                <span>{formatINR(totals.totalAmount)}</span>
              </div>
            </div>
          ) : null}

          <div className="cart-foot-actions">
            {authenticated ? (
              <Link href="/account" className="btn" onClick={onClose}>
                Account &amp; Orders
              </Link>
            ) : (
              <Link href="/auth/login?next=/" className="btn" onClick={onClose}>
                Sign in / Account
              </Link>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
