import { useMemo, useState } from "react";
import logoUrl from "../../mmlogo.png";
import { categoryFilters, formatPrice } from "../data/storefront.js";
import UserAccessPanel from "./UserAccessPanel.jsx";
import OrdersPanel from "./OrdersPanel.jsx";
import "../styles/admin.css";

const PRODUCT_CATEGORIES = categoryFilters.filter((category) => category !== "all");
const FALLBACK_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='96' viewBox='0 0 96 96'%3E%3Crect width='96' height='96' fill='%23f3f4f6'/%3E%3Ctext x='50%25' y='52%25' dominant-baseline='middle' text-anchor='middle' fill='%239ca3af' font-family='sans-serif' font-size='11'%3ENo image%3C/text%3E%3C/svg%3E";

const NAV_ITEMS = [
  {
    id: "overview",
    section: "Monitoring",
    label: "Overview",
    icon: "M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z",
  },
  {
    id: "orders",
    section: "Monitoring",
    label: "Orders",
    icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4",
  },
  {
    id: "products",
    section: "Monitoring",
    label: "Products",
    icon: "M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4",
  },
  {
    id: "activity",
    section: "Monitoring",
    label: "Activity Log",
    icon: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
  },
  {
    id: "access",
    section: "Administration",
    label: "User Access",
    icon: "M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z",
  },
  {
    id: "system",
    section: "Administration",
    label: "System Status",
    icon: "M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z",
  },
];

function isSafeImageUrl(url) {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("/") || trimmed.startsWith("./")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function formatTime(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "Just now";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getEventGroup(type) {
  if (type.includes("cart") || type === "checkout_attempt") return "cart";
  if (type.startsWith("product_") || type === "catalog_reset") return "catalog";
  return "navigation";
}

function getEventBadgeLabel(type) {
  const group = getEventGroup(type);
  if (group === "cart") return "Cart";
  if (group === "catalog") return "Catalog";
  return "Store";
}

function createEmptyForm() {
  return {
    name: "",
    category: PRODUCT_CATEGORIES[0] || "electronics",
    price: "",
    image: "",
    alt: "",
  };
}

export default function AdminDashboard({
  products,
  cart,
  analytics,
  adminUser,
  serverSummary,
  onExit,
  onLogout,
  onUnauthorized,
  onNotify,
  onOrderSummaryChange,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onResetCatalog,
  onClearAnalytics,
  onRefreshAnalytics,
}) {
  const [activeTab, setActiveTab] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Products tab state
  const [productSearch, setProductSearch] = useState("");
  const [productCategoryFilter, setProductCategoryFilter] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editingOriginalName, setEditingOriginalName] = useState(null);
  const [form, setForm] = useState(createEmptyForm);
  const [formError, setFormError] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const [deletingName, setDeletingName] = useState(null);

  // Activity tab state
  const [activityFilter, setActivityFilter] = useState("all");
  const [activitySearch, setActivitySearch] = useState("");
  const [confirmClearLogs, setConfirmClearLogs] = useState(false);

  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotalValue = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const addRate =
    analytics.pageViews > 0
      ? Math.round((analytics.addToCartCount / analytics.pageViews) * 100)
      : 0;

  const categoryChartData = useMemo(() => {
    const entries = categoryFilters.map((cat) => ({
      name: cat[0].toUpperCase() + cat.slice(1),
      count: analytics.filterClicks[cat] || 0,
    }));
    const max = Math.max(...entries.map((entry) => entry.count), 1);
    return entries.map((entry) => ({
      ...entry,
      percent: Math.round((entry.count / max) * 100),
    }));
  }, [analytics.filterClicks]);

  const topProducts = useMemo(() => {
    const entries = Object.entries(analytics.productAdds || {})
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    const max = Math.max(...entries.map(([, count]) => count), 1);
    return entries.map(([name, count]) => ({
      name,
      count,
      percent: Math.round((count / max) * 100),
    }));
  }, [analytics.productAdds]);

  const filteredProducts = useMemo(() => {
    const query = productSearch.trim().toLowerCase();
    return products.filter((product) => {
      const matchesCategory =
        productCategoryFilter === "all" || product.category === productCategoryFilter;
      const matchesSearch =
        query === "" ||
        product.name.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [products, productCategoryFilter, productSearch]);

  const filteredEvents = useMemo(() => {
    const query = activitySearch.trim().toLowerCase();
    return analytics.events.filter((event) => {
      const matchesGroup = activityFilter === "all" || getEventGroup(event.type) === activityFilter;
      const matchesQuery = query === "" || event.label.toLowerCase().includes(query);
      return matchesGroup && matchesQuery;
    });
  }, [analytics.events, activityFilter, activitySearch]);

  function switchTab(tabId) {
    setActiveTab(tabId);
    setSidebarOpen(false);
    setConfirmClearLogs(false);
    setConfirmReset(false);
    setDeletingName(null);
  }

  function openNewProductForm() {
    setEditingOriginalName(null);
    setForm(createEmptyForm());
    setFormError("");
    setFormOpen(true);
  }

  function openEditProductForm(product) {
    setEditingOriginalName(product.name);
    setForm({
      name: product.name,
      category: product.category,
      price: String(product.price),
      image: product.image || "",
      alt: product.alt || product.name,
    });
    setFormError("");
    setFormOpen(true);
  }

  function handleFormSubmit(event) {
    event.preventDefault();
    const name = form.name.trim();
    const price = Number(form.price);
    const image = form.image.trim();
    const alt = form.alt.trim() || name;

    if (!name) {
      setFormError("Product name is required.");
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      setFormError("Enter a valid price greater than 0.");
      return;
    }
    if (!isSafeImageUrl(image)) {
      setFormError("Image URL must start with https://, http://, or /.");
      return;
    }

    const duplicate = products.some(
      (product) =>
        product.name.toLowerCase() === name.toLowerCase() &&
        product.name !== editingOriginalName,
    );
    if (duplicate) {
      setFormError("A product with that name already exists.");
      return;
    }

    const payload = {
      name,
      category: form.category,
      price: Math.round(price),
      image: image || FALLBACK_IMAGE,
      alt,
    };

    if (editingOriginalName) {
      onUpdateProduct(editingOriginalName, payload);
    } else {
      onAddProduct(payload);
    }

    setFormOpen(false);
    setEditingOriginalName(null);
    setForm(createEmptyForm());
    setFormError("");
  }

  const activeTitle =
    NAV_ITEMS.find((item) => item.id === activeTab)?.label || "Dashboard";

  return (
    <div className="admin-shell">
      {sidebarOpen && (
        <div
          className="admin-backdrop"
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`admin-sidebar${sidebarOpen ? " is-open" : ""}`}>
        <div className="admin-brand">
          <div className="admin-logo-wrap">
            <img src={logoUrl} alt="Mumbai Made" />
          </div>
          <span className="admin-brand-pill">Admin Console</span>
        </div>

        <nav className="admin-nav" aria-label="Admin sections">
          {["Monitoring", "Administration"].map((section) => (
            <div key={section}>
              <div className="admin-nav-section-label">{section}</div>
              {NAV_ITEMS.filter((item) => item.section === section).map((item) => {
                const isOutline = item.id !== "overview";
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`admin-nav-btn${activeTab === item.id ? " is-active" : ""}`}
                    aria-current={activeTab === item.id ? "page" : undefined}
                    onClick={() => switchTab(item.id)}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                      className={isOutline ? "icon-stroke" : "icon-fill"}
                    >
                      <path d={item.icon} />
                    </svg>
                    <span>{item.label}</span>
                    {item.id === "orders" && (serverSummary?.pending_orders || 0) > 0 && (
                      <span className="admin-nav-count">{serverSummary.pending_orders}</span>
                    )}
                    {item.id === "activity" && analytics.events.length > 0 && (
                      <span className="admin-nav-count">{analytics.events.length}</span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="admin-sidebar-footer">
          {adminUser && (
            <div className="admin-user-card">
              <strong>{adminUser.name}</strong>
              <span>{adminUser.email}</span>
            </div>
          )}
          <div className="admin-env-note">
            <span className="admin-dot is-live" aria-hidden="true" />
            <span>
              {serverSummary ? "Laravel API connected" : "Local browser telemetry"}
            </span>
          </div>
          {onLogout && (
            <button type="button" className="admin-logout-btn" onClick={onLogout}>
              Sign Out
            </button>
          )}
          <button type="button" className="admin-back-btn" onClick={onExit}>
            &larr; Back to Store
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              type="button"
              className="admin-menu-toggle"
              aria-label="Toggle navigation menu"
              onClick={() => setSidebarOpen((open) => !open)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <div>
              <h1>{activeTitle}</h1>
              <p className="admin-subtitle">
                Mumbai Made storefront monitoring &amp; catalog control
              </p>
            </div>
          </div>

          <div className="admin-topbar-actions">
            <button
              type="button"
              className="admin-btn admin-btn-ghost"
              onClick={onRefreshAnalytics}
            >
              Refresh
            </button>
          </div>
        </header>

        <main className="admin-content">
          {activeTab === "overview" && (
            <>
              <div className="admin-banner">
                <strong>Browser-local monitoring active:</strong> Metrics below reflect real
                interactions recorded in this browser (<code>localStorage</code>). Connect a
                server API to aggregate all visitors and <code>mm.php</code> MySQL records.
              </div>

              <section className="admin-kpi-grid" aria-label="Key metrics">
                <article className="admin-kpi-card">
                  <span className="admin-kpi-label">Store Views</span>
                  <strong className="admin-kpi-value">{analytics.pageViews}</strong>
                  <span className="admin-kpi-meta">
                    {analytics.cartOpens} cart drawer opens
                  </span>
                </article>
                <article className="admin-kpi-card">
                  <span className="admin-kpi-label">Active Cart Value</span>
                  <strong className="admin-kpi-value">{formatPrice(cartTotalValue)}</strong>
                  <span className="admin-kpi-meta">
                    {cartItemCount} item{cartItemCount === 1 ? "" : "s"} in cart now
                  </span>
                </article>
                <article className="admin-kpi-card">
                  <span className="admin-kpi-label">Add-to-Cart Events</span>
                  <strong className="admin-kpi-value">{analytics.addToCartCount}</strong>
                  <span className="admin-kpi-meta">
                    {analytics.pageViews > 0
                      ? `${addRate}% ratio to views · ${analytics.removeFromCartCount} removed`
                      : `${analytics.removeFromCartCount} removed`}
                  </span>
                </article>
                <article className="admin-kpi-card">
                  <span className="admin-kpi-label">Orders Placed</span>
                  <strong className="admin-kpi-value">
                    {serverSummary?.total_orders ?? 0}
                  </strong>
                  <span className="admin-kpi-meta">
                    {serverSummary?.pending_orders ?? 0} pending &middot;{" "}
                    {formatPrice(serverSummary?.total_revenue ?? 0)} revenue
                  </span>
                </article>
              </section>

              <div className="admin-grid-2">
                <section className="admin-panel" aria-labelledby="cat-chart-title">
                  <div className="admin-panel-head">
                    <h2 id="cat-chart-title">Category Filter Interest</h2>
                    <span className="admin-panel-tag">Live clicks</span>
                  </div>
                  <div className="admin-bar-list">
                    {categoryChartData.map((entry) => (
                      <div className="admin-bar-row" key={entry.name}>
                        <div className="admin-bar-meta">
                          <span>{entry.name}</span>
                          <strong>{entry.count}</strong>
                        </div>
                        <div className="admin-bar-track">
                          <div
                            className="admin-bar-fill"
                            style={{ width: `${entry.count > 0 ? Math.max(entry.percent, 6) : 0}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="admin-panel" aria-labelledby="top-prod-title">
                  <div className="admin-panel-head">
                    <h2 id="top-prod-title">Most Added Products</h2>
                    <span className="admin-panel-tag">By events</span>
                  </div>
                  {topProducts.length === 0 ? (
                    <p className="admin-empty">
                      No add-to-cart events recorded yet. Add items from the storefront to
                      see product demand here.
                    </p>
                  ) : (
                    <div className="admin-bar-list">
                      {topProducts.map((item) => (
                        <div className="admin-bar-row" key={item.name}>
                          <div className="admin-bar-meta">
                            <span>{item.name}</span>
                            <strong>{item.count}</strong>
                          </div>
                          <div className="admin-bar-track">
                            <div
                              className="admin-bar-fill is-dark"
                              style={{ width: `${Math.max(item.percent, 8)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              <div className="admin-grid-2">
                <section className="admin-panel" aria-labelledby="active-cart-title">
                  <div className="admin-panel-head">
                    <h2 id="active-cart-title">Active Cart Snapshot</h2>
                    <span className="admin-panel-tag">
                      {formatPrice(cartTotalValue)}
                    </span>
                  </div>
                  {cart.length === 0 ? (
                    <p className="admin-empty">The shopper cart is currently empty.</p>
                  ) : (
                    <ul className="admin-compact-list">
                      {cart.map((item) => (
                        <li key={item.name}>
                          <div>
                            <strong>{item.name}</strong>
                            <span>
                              {formatPrice(item.price)} &times; {item.quantity}
                            </span>
                          </div>
                          <strong className="admin-row-amount">
                            {formatPrice(item.price * item.quantity)}
                          </strong>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <section className="admin-panel" aria-labelledby="recent-activity-title">
                  <div className="admin-panel-head">
                    <h2 id="recent-activity-title">Recent Activity</h2>
                    <button
                      type="button"
                      className="admin-text-link"
                      onClick={() => switchTab("activity")}
                    >
                      View all &rarr;
                    </button>
                  </div>
                  {analytics.events.length === 0 ? (
                    <p className="admin-empty">No events captured yet.</p>
                  ) : (
                    <ul className="admin-compact-list">
                      {analytics.events.slice(0, 6).map((event) => (
                        <li key={event.id}>
                          <div>
                            <strong>{event.label}</strong>
                            <span>{formatTime(event.timestamp)}</span>
                          </div>
                          <span className={`admin-tag is-${getEventGroup(event.type)}`}>
                            {getEventBadgeLabel(event.type)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            </>
          )}

          {activeTab === "orders" && (
            <OrdersPanel
              onUnauthorized={onUnauthorized || onLogout}
              onNotify={(msg) => onNotify?.(msg)}
              onSummaryChange={onOrderSummaryChange}
            />
          )}

          {activeTab === "products" && (
            <section className="admin-panel" aria-labelledby="catalog-title">
              <div className="admin-panel-head is-wrap">
                <div>
                  <h2 id="catalog-title">Product Catalog</h2>
                  <p className="admin-panel-sub">
                    Changes sync immediately with the storefront in this browser.
                  </p>
                </div>
                <div className="admin-head-actions">
                  {confirmReset ? (
                    <div className="admin-inline-confirm">
                      <span>Reset all products?</span>
                      <button
                        type="button"
                        className="admin-btn admin-btn-danger"
                        onClick={() => {
                          onResetCatalog();
                          setConfirmReset(false);
                        }}
                      >
                        Yes, reset
                      </button>
                      <button
                        type="button"
                        className="admin-btn admin-btn-ghost"
                        onClick={() => setConfirmReset(false)}
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="admin-btn admin-btn-ghost"
                      onClick={() => setConfirmReset(true)}
                    >
                      Reset Defaults
                    </button>
                  )}
                  <button
                    type="button"
                    className="admin-btn admin-btn-primary"
                    onClick={openNewProductForm}
                  >
                    + Add Product
                  </button>
                </div>
              </div>

              {formOpen && (
                <form className="admin-form" onSubmit={handleFormSubmit}>
                  <h3>{editingOriginalName ? "Edit Product" : "Add New Product"}</h3>
                  {formError && (
                    <p className="admin-form-error" role="alert">
                      {formError}
                    </p>
                  )}
                  <div className="admin-form-grid">
                    <label>
                      <span>Product Name</span>
                      <input
                        type="text"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        placeholder="e.g. Leather Backpack"
                        maxLength={80}
                        required
                      />
                    </label>
                    <label>
                      <span>Category</span>
                      <select
                        value={form.category}
                        onChange={(e) => setForm({ ...form, category: e.target.value })}
                      >
                        {PRODUCT_CATEGORIES.map((category) => (
                          <option key={category} value={category}>
                            {category[0].toUpperCase() + category.slice(1)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      <span>Price (₹)</span>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={form.price}
                        onChange={(e) => setForm({ ...form, price: e.target.value })}
                        placeholder="1499"
                        required
                      />
                    </label>
                    <label>
                      <span>Image URL</span>
                      <input
                        type="text"
                        value={form.image}
                        onChange={(e) => setForm({ ...form, image: e.target.value })}
                        placeholder="https://images.unsplash.com/..."
                      />
                    </label>
                  </div>
                  <div className="admin-form-actions">
                    <button type="submit" className="admin-btn admin-btn-primary">
                      {editingOriginalName ? "Save Changes" : "Create Product"}
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-ghost"
                      onClick={() => {
                        setFormOpen(false);
                        setFormError("");
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              <div className="admin-toolbar">
                <input
                  type="search"
                  className="admin-search"
                  placeholder="Search products by name or category..."
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  aria-label="Search products"
                />
                <select
                  className="admin-select"
                  value={productCategoryFilter}
                  onChange={(e) => setProductCategoryFilter(e.target.value)}
                  aria-label="Filter catalog by category"
                >
                  {categoryFilters.map((filter) => (
                    <option key={filter} value={filter}>
                      {filter === "all"
                        ? "All Categories"
                        : filter[0].toUpperCase() + filter.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th>Cart Adds</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="admin-table-empty">
                          No matching products found.
                        </td>
                      </tr>
                    ) : (
                      filteredProducts.map((product) => (
                        <tr key={product.name}>
                          <td>
                            <div className="admin-prod-cell">
                              <img
                                src={product.image || FALLBACK_IMAGE}
                                alt={product.alt || product.name}
                                onError={(e) => {
                                  e.currentTarget.src = FALLBACK_IMAGE;
                                }}
                              />
                              <strong>{product.name}</strong>
                            </div>
                          </td>
                          <td>
                            <span className="admin-tag is-store">
                              {product.category[0].toUpperCase() + product.category.slice(1)}
                            </span>
                          </td>
                          <td>{formatPrice(product.price)}</td>
                          <td>{analytics.productAdds[product.name] || 0}</td>
                          <td>
                            <div className="admin-row-actions">
                              <button
                                type="button"
                                className="admin-btn admin-btn-sm admin-btn-ghost"
                                onClick={() => openEditProductForm(product)}
                              >
                                Edit
                              </button>
                              {deletingName === product.name ? (
                                <>
                                  <button
                                    type="button"
                                    className="admin-btn admin-btn-sm admin-btn-danger"
                                    onClick={() => {
                                      onDeleteProduct(product.name);
                                      setDeletingName(null);
                                    }}
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    className="admin-btn admin-btn-sm admin-btn-ghost"
                                    onClick={() => setDeletingName(null)}
                                  >
                                    Cancel
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  className="admin-btn admin-btn-sm admin-btn-ghost is-danger-text"
                                  onClick={() => setDeletingName(product.name)}
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activeTab === "activity" && (
            <section className="admin-panel" aria-labelledby="activity-title">
              <div className="admin-panel-head is-wrap">
                <div>
                  <h2 id="activity-title">Activity Log</h2>
                  <p className="admin-panel-sub">
                    Showing {filteredEvents.length} of {analytics.events.length} recorded
                    events (max 50 retained).
                  </p>
                </div>
                {confirmClearLogs ? (
                  <div className="admin-inline-confirm">
                    <span>Clear all recorded stats?</span>
                    <button
                      type="button"
                      className="admin-btn admin-btn-danger"
                      onClick={() => {
                        onClearAnalytics();
                        setConfirmClearLogs(false);
                      }}
                    >
                      Yes, clear
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-ghost"
                      onClick={() => setConfirmClearLogs(false)}
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="admin-btn admin-btn-ghost is-danger-text"
                    onClick={() => setConfirmClearLogs(true)}
                  >
                    Clear Telemetry
                  </button>
                )}
              </div>

              <div className="admin-toolbar">
                <input
                  type="search"
                  className="admin-search"
                  placeholder="Filter events..."
                  value={activitySearch}
                  onChange={(e) => setActivitySearch(e.target.value)}
                  aria-label="Search activity log"
                />
                <select
                  className="admin-select"
                  value={activityFilter}
                  onChange={(e) => setActivityFilter(e.target.value)}
                  aria-label="Filter events by group"
                >
                  <option value="all">All Events</option>
                  <option value="cart">Cart &amp; Checkout</option>
                  <option value="navigation">Store Navigation</option>
                  <option value="catalog">Catalog Changes</option>
                </select>
              </div>

              {filteredEvents.length === 0 ? (
                <p className="admin-empty">No events match your current filter.</p>
              ) : (
                <ul className="admin-compact-list">
                  {filteredEvents.map((event) => (
                    <li key={event.id}>
                      <div>
                        <strong>{event.label}</strong>
                        <span>{formatTime(event.timestamp)}</span>
                      </div>
                      <span className={`admin-tag is-${getEventGroup(event.type)}`}>
                        {getEventBadgeLabel(event.type)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {activeTab === "access" && (
            <UserAccessPanel
              currentAdminId={adminUser?.id}
              onUnauthorized={onUnauthorized || onLogout}
              onNotify={(msg) => onNotify?.(msg)}
            />
          )}

          {activeTab === "system" && (
            <div className="admin-grid-2">
              <section className="admin-panel" aria-labelledby="status-live-title">
                <div className="admin-panel-head">
                  <h2 id="status-live-title">Connected Components</h2>
                  <span className="admin-panel-tag">Status</span>
                </div>
                <ul className="admin-status-list">
                  <li>
                    <div>
                      <strong>React Storefront (Vite)</strong>
                      <span>Products, categories, cart drawer, and footer active</span>
                    </div>
                    <span className="admin-pill is-green">Live</span>
                  </li>
                  <li>
                    <div>
                      <strong>Local Telemetry &amp; Analytics</strong>
                      <span>
                        Tracking visits, filter clicks, cart adds/removes in{" "}
                        <code>localStorage</code>
                      </span>
                    </div>
                    <span className="admin-pill is-green">Live</span>
                  </li>
                  <li>
                    <div>
                      <strong>Product Catalog Overrides</strong>
                      <span>Create, edit, delete, or reset storefront products</span>
                    </div>
                    <span className="admin-pill is-green">Live</span>
                  </li>
                  <li>
                    <div>
                      <strong>Last Telemetry Update</strong>
                      <span>{formatTime(analytics.lastUpdated)}</span>
                    </div>
                    <span className="admin-pill is-neutral">Synced</span>
                  </li>
                </ul>
              </section>

              <section className="admin-panel" aria-labelledby="status-backend-title">
                <div className="admin-panel-head">
                  <h2 id="status-backend-title">Backend Integrations Pending</h2>
                  <span className="admin-panel-tag">Roadmap</span>
                </div>
                <ul className="admin-status-list">
                  <li>
                    <div>
                      <strong>Admin Authentication (Laravel Sanctum)</strong>
                      <span>
                        {serverSummary
                          ? `Laravel ${serverSummary.laravel_version} · PHP ${serverSummary.php_version} · DB: ${serverSummary.database_driver}`
                          : "Authenticated via /api/admin/login"}
                      </span>
                    </div>
                    <span className="admin-pill is-green">Live</span>
                  </li>
                  <li>
                    <div>
                      <strong>Active Admin Accounts &amp; Sessions</strong>
                      <span>
                        {serverSummary
                          ? `${serverSummary.admin_count} admin${serverSummary.admin_count === 1 ? "" : "s"} · ${serverSummary.active_tokens} active token${serverSummary.active_tokens === 1 ? "" : "s"}`
                          : "Refresh to fetch latest server metrics"}
                      </span>
                    </div>
                    <span className="admin-pill is-neutral">
                      {serverSummary ? "Synced" : "Pending"}
                    </span>
                  </li>
                  <li>
                    <div>
                      <strong>Customer Database (<code>mm.php</code>)</strong>
                      <span>
                        <code>employee.customer_details</code> MySQL table needs a JSON API
                        endpoint before records can appear here.
                      </span>
                    </div>
                    <span className="admin-pill is-amber">Needs API</span>
                  </li>
                  <li>
                    <div>
                      <strong>Orders &amp; Checkout</strong>
                      <span>
                        Storefront checkout creates persisted orders with unique{" "}
                        <code>mumbai...</code> IDs in Laravel.
                      </span>
                    </div>
                    <span className="admin-pill is-green">Live</span>
                  </li>
                </ul>
              </section>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
