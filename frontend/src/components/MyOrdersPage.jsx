import { useCallback, useEffect, useRef, useState } from "react";
import { formatPrice } from "../data/storefront.js";
import { fetchMyOrders, trackCustomerOrder } from "../utils/customerApi.js";
import { downloadOrderReceiptPdf } from "../utils/orderReceiptPdf.js";
import "../styles/customer.css";

const PROGRESS_STEPS = [
  { key: "pending", label: "Order Placed" },
  { key: "confirmed", label: "Confirmed" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
];

function getStepIndex(status) {
  const index = PROGRESS_STEPS.findIndex((step) => step.key === status);
  return index === -1 ? 0 : index;
}

function formatDate(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "Just now";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function MyOrdersPage({
  user,
  onUnauthorized,
  onLogout,
  onShopNow,
}) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [trackCode, setTrackCode] = useState("");
  const [trackedOrder, setTrackedOrder] = useState(null);
  const [trackError, setTrackError] = useState("");
  const [tracking, setTracking] = useState(false);

  const onUnauthorizedRef = useRef(onUnauthorized);
  useEffect(() => {
    onUnauthorizedRef.current = onUnauthorized;
  }, [onUnauthorized]);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchMyOrders();
      setOrders(Array.isArray(data.orders) ? data.orders : []);
    } catch (err) {
      if (err.status === 401) {
        onUnauthorizedRef.current?.();
        return;
      }
      setError(err.message || "Could not load your orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  async function handleTrackSubmit(event) {
    event.preventDefault();
    const code = trackCode.trim();
    if (!code) {
      setTrackedOrder(null);
      setTrackError("");
      return;
    }

    setTracking(true);
    setTrackError("");
    setTrackedOrder(null);
    try {
      const data = await trackCustomerOrder(code);
      setTrackedOrder(data.order);
    } catch (err) {
      if (err.status === 401) {
        onUnauthorizedRef.current?.();
        return;
      }
      setTrackError(err.message || "No order found with that ID on your account.");
    } finally {
      setTracking(false);
    }
  }

  function renderOrderCard(order) {
    const isCancelled = order.status === "cancelled";
    const activeStep = getStepIndex(order.status);

    return (
      <article className="cust-order-card" key={order.id}>
        <div className="cust-order-head">
          <div>
            <span className="cust-order-label">Order ID</span>
            <code className="cust-order-code">{order.order_code}</code>
          </div>
          <div className="cust-order-head-right">
            <span className={`cust-status-badge is-${order.status}`}>
              {order.status[0].toUpperCase() + order.status.slice(1)}
            </span>
            <span className="cust-order-date">{formatDate(order.created_at)}</span>
          </div>
        </div>

        {isCancelled ? (
          <div className="cust-cancelled-banner" role="status">
            This order was cancelled. Place a new order anytime from the storefront.
          </div>
        ) : (
          <ol className="cust-stepper" aria-label={`Order progress for ${order.order_code}`}>
            {PROGRESS_STEPS.map((step, index) => {
              const isDone = index < activeStep || (order.status === "delivered" && index === activeStep);
              const isCurrent = index === activeStep && order.status !== "delivered";
              return (
                <li
                  key={step.key}
                  className={`cust-step${isDone ? " is-done" : ""}${isCurrent ? " is-current" : ""}`}
                >
                  <span className="cust-step-dot" aria-hidden="true">
                    {isDone ? "✓" : index + 1}
                  </span>
                  <span className="cust-step-label">{step.label}</span>
                </li>
              );
            })}
          </ol>
        )}

        <div className="cust-order-items">
          {(order.items || []).map((item, idx) => (
            <div className="cust-order-item-row" key={`${order.id}-${idx}`}>
              <span>
                {item.name} <strong>&times; {item.quantity}</strong>
              </span>
              <span>{formatPrice(item.subtotal ?? item.price * item.quantity)}</span>
            </div>
          ))}
        </div>

        <div className="cust-order-foot">
          <div className="cust-order-customer">
            <span>{order.customer_name || user?.name}</span>
            {order.customer_phone && <span> &middot; {order.customer_phone}</span>}
          </div>
          <div className="cust-order-foot-right">
            <button
              type="button"
              className="cust-receipt-btn"
              onClick={() => downloadOrderReceiptPdf(order)}
            >
              Download PDF Receipt
            </button>
            <div className="cust-order-total">
              <span>Total</span>
              <strong>{formatPrice(order.total_amount)}</strong>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <main className="cust-orders-page">
      <div className="cust-orders-container">
        <header className="cust-orders-header">
          <div>
            <span className="cust-eyebrow">Customer Account</span>
            <h1>My Orders &amp; Tracking</h1>
            <p className="cust-orders-sub">
              Signed in as <strong>{user?.name}</strong> ({user?.email})
            </p>
          </div>
          <div className="cust-orders-actions">
            <button type="button" className="cust-btn-ghost" onClick={loadOrders} disabled={loading}>
              Refresh Status
            </button>
            <button type="button" className="cust-btn-ghost" onClick={onShopNow}>
              Shop More
            </button>
            <button type="button" className="cust-btn-danger-outline" onClick={onLogout}>
              Sign Out
            </button>
          </div>
        </header>

        <section className="cust-track-box" aria-labelledby="track-heading">
          <h2 id="track-heading">Track by Order ID</h2>
          <form className="cust-track-form" onSubmit={handleTrackSubmit}>
            <input
              type="text"
              placeholder="Enter order ID (e.g. mumbai482913)"
              value={trackCode}
              onChange={(event) => setTrackCode(event.target.value)}
              aria-label="Order ID"
            />
            <button type="submit" className="btn cust-track-btn" disabled={tracking}>
              {tracking ? "Tracking..." : "Track Order"}
            </button>
            {trackedOrder && (
              <button
                type="button"
                className="cust-btn-ghost"
                onClick={() => {
                  setTrackCode("");
                  setTrackedOrder(null);
                  setTrackError("");
                }}
              >
                Clear
              </button>
            )}
          </form>
          {trackError && (
            <p className="cust-error" role="alert">
              {trackError}
            </p>
          )}
          {trackedOrder && (
            <div className="cust-track-result">
              <p className="cust-track-found">Live status for your tracked order:</p>
              {renderOrderCard(trackedOrder)}
            </div>
          )}
        </section>

        <section aria-labelledby="history-heading">
          <div className="cust-history-head">
            <h2 id="history-heading">Your Order History</h2>
            <span className="cust-count-pill">
              {orders.length} order{orders.length === 1 ? "" : "s"}
            </span>
          </div>

          {error && (
            <div className="cust-error" role="alert">
              {error}
            </div>
          )}

          {loading ? (
            <p className="cust-empty">Loading your orders...</p>
          ) : orders.length === 0 ? (
            <div className="cust-empty-card">
              <h3>No orders yet</h3>
              <p>Add items to your cart and click Proceed to Checkout to book your first order.</p>
              <button type="button" className="btn cust-track-btn" onClick={onShopNow}>
                Browse Products
              </button>
            </div>
          ) : (
            <div className="cust-orders-list">
              {orders.map((order) => renderOrderCard(order))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
