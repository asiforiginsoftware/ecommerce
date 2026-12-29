import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatPrice } from "../data/storefront.js";
import {
  deleteAdminOrder,
  fetchAdminOrders,
  updateAdminOrderStatus,
} from "../utils/adminApi.js";

const ORDER_STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"];

function formatOrderTime(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "Just now";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getStatusPillClass(status) {
  if (status === "delivered") return "is-green";
  if (status === "cancelled") return "is-red";
  if (status === "shipped" || status === "confirmed") return "is-dark";
  return "is-amber";
}

export default function OrdersPanel({ onUnauthorized, onNotify, onSummaryChange }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [busyId, setBusyId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const onUnauthorizedRef = useRef(onUnauthorized);
  const onSummaryChangeRef = useRef(onSummaryChange);
  useEffect(() => {
    onUnauthorizedRef.current = onUnauthorized;
  }, [onUnauthorized]);
  useEffect(() => {
    onSummaryChangeRef.current = onSummaryChange;
  }, [onSummaryChange]);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchAdminOrders();
      const nextOrders = Array.isArray(data.orders) ? data.orders : [];
      setOrders(nextOrders);
      if (data.summary && onSummaryChangeRef.current) {
        onSummaryChangeRef.current(data.summary);
      }
    } catch (err) {
      if (err.status === 401) {
        onUnauthorizedRef.current?.();
        return;
      }
      setError(err.message || "Could not load orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const summary = useMemo(() => {
    const pending = orders.filter((order) => order.status === "pending").length;
    const delivered = orders.filter((order) => order.status === "delivered").length;
    const revenue = orders
      .filter((order) => order.status !== "cancelled")
      .reduce((sum, order) => sum + order.total_amount, 0);
    return {
      total_orders: orders.length,
      pending_orders: pending,
      delivered_orders: delivered,
      total_revenue: revenue,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesStatus = statusFilter === "all" || order.status === statusFilter;
      const matchesItems = Array.isArray(order.items)
        ? order.items.some((item) => item.name.toLowerCase().includes(query))
        : false;
      const matchesQuery =
        query === "" ||
        order.order_code.toLowerCase().includes(query) ||
        (order.customer_name || "").toLowerCase().includes(query) ||
        (order.customer_phone || "").toLowerCase().includes(query) ||
        matchesItems;
      return matchesStatus && matchesQuery;
    });
  }, [orders, search, statusFilter]);

  async function handleStatusChange(order, nextStatus) {
    setBusyId(order.id);
    try {
      const data = await updateAdminOrderStatus(order.id, nextStatus);
      const updated = orders.map((item) => (item.id === order.id ? data.order : item));
      setOrders(updated);
      onSummaryChange?.({
        total_orders: updated.length,
        pending_orders: updated.filter((item) => item.status === "pending").length,
        total_revenue: updated
          .filter((item) => item.status !== "cancelled")
          .reduce((sum, item) => sum + item.total_amount, 0),
      });
      onNotify(data.message || `Order ${order.order_code} updated.`);
    } catch (err) {
      if (err.status === 401) {
        onUnauthorized();
        return;
      }
      setError(err.message || "Could not update order status.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(order) {
    setBusyId(order.id);
    try {
      const data = await deleteAdminOrder(order.id);
      const updated = orders.filter((item) => item.id !== order.id);
      setOrders(updated);
      setConfirmDeleteId(null);
      onSummaryChange?.({
        total_orders: updated.length,
        pending_orders: updated.filter((item) => item.status === "pending").length,
        total_revenue: updated
          .filter((item) => item.status !== "cancelled")
          .reduce((sum, item) => sum + item.total_amount, 0),
      });
      onNotify(data.message || "Order deleted.");
    } catch (err) {
      if (err.status === 401) {
        onUnauthorized();
        return;
      }
      setError(err.message || "Could not delete order.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="admin-panel" aria-labelledby="orders-title">
      <div className="admin-panel-head is-wrap">
        <div>
          <h2 id="orders-title">Orders &amp; Checkout</h2>
          <p className="admin-panel-sub">
            Live orders placed from the storefront cart with unique <code>mumbai...</code>{" "}
            order IDs.
          </p>
        </div>
        <button
          type="button"
          className="admin-btn admin-btn-ghost"
          onClick={loadOrders}
          disabled={loading}
        >
          Reload Orders
        </button>
      </div>

      <div className="admin-access-summary">
        <div className="admin-mini-stat">
          <span>Total Orders</span>
          <strong>{summary.total_orders}</strong>
        </div>
        <div className="admin-mini-stat">
          <span>Pending</span>
          <strong>{summary.pending_orders}</strong>
        </div>
        <div className="admin-mini-stat">
          <span>Delivered</span>
          <strong>{summary.delivered_orders}</strong>
        </div>
        <div className="admin-mini-stat">
          <span>Revenue (excl. cancelled)</span>
          <strong>{formatPrice(summary.total_revenue)}</strong>
        </div>
      </div>

      {error && (
        <div className="admin-form-error" role="alert">
          {error}
        </div>
      )}

      <div className="admin-toolbar">
        <input
          type="search"
          className="admin-search"
          placeholder="Search by order ID (mumbai...), customer, or product..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Search orders"
        />
        <select
          className="admin-select"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          aria-label="Filter orders by status"
        >
          <option value="all">All Statuses</option>
          {ORDER_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status[0].toUpperCase() + status.slice(1)}
            </option>
          ))}
        </select>
      </div>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Customer</th>
              <th>Items</th>
              <th>Total</th>
              <th>Status</th>
              <th>Placed</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="admin-table-empty">
                  Loading orders from Laravel API...
                </td>
              </tr>
            ) : filteredOrders.length === 0 ? (
              <tr>
                <td colSpan={7} className="admin-table-empty">
                  No orders yet. Add a product on the storefront and click{" "}
                  <strong>Proceed to Checkout</strong>.
                </td>
              </tr>
            ) : (
              filteredOrders.map((order) => {
                const isBusy = busyId === order.id;
                return (
                  <tr key={order.id}>
                    <td>
                      <code className="admin-order-code">{order.order_code}</code>
                    </td>
                    <td>
                      <div className="admin-user-meta">
                        <strong>{order.customer_name || "Guest shopper"}</strong>
                        <span>{order.customer_phone || "No phone provided"}</span>
                      </div>
                    </td>
                    <td>
                      <div className="admin-order-items">
                        {(order.items || []).map((item, idx) => (
                          <span key={`${order.id}-${idx}`}>
                            {item.name} &times; {item.quantity}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td>
                      <strong>{formatPrice(order.total_amount)}</strong>
                    </td>
                    <td>
                      <div className="admin-status-control">
                        <span className={`admin-pill ${getStatusPillClass(order.status)}`}>
                          {order.status[0].toUpperCase() + order.status.slice(1)}
                        </span>
                        <select
                          className="admin-status-select"
                          value={order.status}
                          onChange={(event) => handleStatusChange(order, event.target.value)}
                          disabled={isBusy}
                          aria-label={`Status for ${order.order_code}`}
                        >
                          {ORDER_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status[0].toUpperCase() + status.slice(1)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td className="admin-order-date">{formatOrderTime(order.created_at)}</td>
                    <td>
                      <div className="admin-row-actions">
                        {confirmDeleteId === order.id ? (
                          <>
                            <button
                              type="button"
                              className="admin-btn admin-btn-sm admin-btn-danger"
                              onClick={() => handleDelete(order)}
                              disabled={isBusy}
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              className="admin-btn admin-btn-sm admin-btn-ghost"
                              onClick={() => setConfirmDeleteId(null)}
                              disabled={isBusy}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="admin-btn admin-btn-sm admin-btn-ghost is-danger-text"
                            onClick={() => setConfirmDeleteId(order.id)}
                            disabled={isBusy}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
