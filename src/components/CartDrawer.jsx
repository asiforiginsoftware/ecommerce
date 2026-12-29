import { useState } from "react";
import { formatPrice } from "../data/storefront.js";

export default function CartDrawer({
  cart,
  isOpen,
  isCheckingOut,
  checkoutError,
  lastOrder,
  onClose,
  onRemove,
  onCheckout,
  onDismissOrder,
}) {
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  async function handleCheckoutClick() {
    const succeeded = await onCheckout({
      customer_name: customerName.trim() || undefined,
      customer_phone: customerPhone.trim() || undefined,
    });
    if (succeeded) {
      setCustomerName("");
      setCustomerPhone("");
    }
  }

  return (
    <>
      <div
        className={`cart-overlay${isOpen ? " active" : ""}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        id="cartDrawer"
        className={`cart-drawer${isOpen ? " active" : ""}`}
        role="dialog"
        aria-modal={isOpen}
        aria-labelledby="cartHeading"
        aria-hidden={!isOpen}
      >
        <div className="cart-header">
          <h2 id="cartHeading">Your Shopping Cart</h2>
          <button className="close-cart" type="button" aria-label="Close cart" onClick={onClose}>
            &times;
          </button>
        </div>

        <div className="cart-items">
          {lastOrder && cart.length === 0 ? (
            <div className="order-confirm-card" role="status" aria-live="polite">
              <span className="order-confirm-badge">Order Confirmed</span>
              <h3>Thank you for your order!</h3>
              <p className="order-confirm-sub">Your unique order ID is:</p>
              <code className="order-confirm-code">{lastOrder.order_code}</code>
              <div className="order-confirm-meta">
                <span>
                  {lastOrder.item_count} item{lastOrder.item_count === 1 ? "" : "s"}
                </span>
                <strong>{formatPrice(lastOrder.total_amount)}</strong>
              </div>
              <p className="order-confirm-note">
                This order is now visible in your Admin Dashboard under <strong>Orders</strong>.
              </p>
              <button
                type="button"
                className="checkout-btn"
                onClick={() => {
                  onDismissOrder?.();
                  onClose();
                }}
              >
                Continue Shopping
              </button>
            </div>
          ) : cart.length === 0 ? (
            <p className="cart-message">Your cart is empty!</p>
          ) : (
            cart.map((item) => (
              <div className="cart-item" key={item.name}>
                <div>
                  <h4>{item.name}</h4>
                  <p>
                    {formatPrice(item.price)} × {item.quantity}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRemove(item.name)}
                  disabled={isCheckingOut}
                >
                  Remove
                </button>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="cart-footer">
            <div className="cart-customer-fields">
              <input
                type="text"
                placeholder="Your name (optional)"
                value={customerName}
                onChange={(event) => setCustomerName(event.target.value)}
                maxLength={100}
                disabled={isCheckingOut}
                aria-label="Customer name (optional)"
              />
              <input
                type="tel"
                placeholder="Mobile number (optional)"
                value={customerPhone}
                onChange={(event) => setCustomerPhone(event.target.value)}
                maxLength={20}
                disabled={isCheckingOut}
                aria-label="Mobile number (optional)"
              />
            </div>

            {checkoutError && (
              <p className="cart-error" role="alert">
                {checkoutError}
              </p>
            )}

            <h3>
              Total: <span className="cart-total">{formatPrice(total)}</span>
            </h3>
            <button
              className="checkout-btn"
              type="button"
              onClick={handleCheckoutClick}
              disabled={isCheckingOut}
            >
              {isCheckingOut ? "Placing Order..." : "Proceed to Checkout"}
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
