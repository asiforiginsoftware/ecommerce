import { useState } from "react";
import { formatPrice } from "../data/storefront.js";
import { downloadOrderReceiptPdf } from "../utils/orderReceiptPdf.js";

export default function CartDrawer({
  cart,
  isOpen,
  customerUser,
  isCheckingOut,
  checkoutError,
  lastOrder,
  onClose,
  onRemove,
  onCheckout,
  onRequireLogin,
  onTrackOrder,
  onDismissOrder,
}) {
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  async function handleCheckoutClick() {
    if (!customerUser) {
      onRequireLogin?.();
      return;
    }

    const succeeded = await onCheckout({
      customer_name: customerName.trim() || customerUser.name || undefined,
      customer_phone: customerPhone.trim() || customerUser.phone || undefined,
      customer_address: customerAddress.trim() || undefined,
    });
    if (succeeded) {
      setCustomerName("");
      setCustomerPhone("");
      setCustomerAddress("");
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
                Track live delivery updates anytime in <strong>My Orders</strong>.
              </p>
              <button
                type="button"
                className="checkout-btn"
                onClick={() => downloadOrderReceiptPdf(lastOrder)}
              >
                Download Booking Confirmation (PDF)
              </button>
              <button
                type="button"
                className="cart-receipt-track-btn"
                onClick={() => {
                  onDismissOrder?.();
                  onTrackOrder?.();
                }}
              >
                Track My Order &rarr;
              </button>
              <button
                type="button"
                className="cart-secondary-btn"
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
            {customerUser ? (
              <div className="cart-customer-fields">
                <input
                  type="text"
                  placeholder={`Name (${customerUser.name})`}
                  value={customerName}
                  onChange={(event) => setCustomerName(event.target.value)}
                  maxLength={100}
                  disabled={isCheckingOut}
                  aria-label="Customer name (optional)"
                />
                <input
                  type="tel"
                  placeholder={
                    customerUser.phone
                      ? `Mobile (${customerUser.phone})`
                      : "Mobile number (optional)"
                  }
                  value={customerPhone}
                  onChange={(event) => setCustomerPhone(event.target.value)}
                  maxLength={20}
                  disabled={isCheckingOut}
                  aria-label="Mobile number (optional)"
                />
                <input
                  type="text"
                  placeholder="Delivery address (optional)"
                  value={customerAddress}
                  onChange={(event) => setCustomerAddress(event.target.value)}
                  maxLength={500}
                  disabled={isCheckingOut}
                  aria-label="Delivery address (optional)"
                />
              </div>
            ) : (
              <p className="cart-auth-prompt">
                Please sign in or create a free account to book your order and track its
                status.
              </p>
            )}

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
              {!customerUser
                ? "Sign In / Register to Checkout"
                : isCheckingOut
                  ? "Placing Order..."
                  : "Proceed to Checkout"}
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
