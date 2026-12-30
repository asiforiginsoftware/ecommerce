import { useCallback, useEffect, useRef, useState } from "react";
import Header from "./components/Header.jsx";
import Hero from "./components/Hero.jsx";
import CategoryFilter from "./components/CategoryFilter.jsx";
import ProductCarousel from "./components/ProductCarousel.jsx";
import FeaturedProducts from "./components/FeaturedProducts.jsx";
import Footer from "./components/Footer.jsx";
import AboutPage from "./components/AboutPage.jsx";
import CustomerAuthPage from "./components/CustomerAuthPage.jsx";
import MyOrdersPage from "./components/MyOrdersPage.jsx";
import CartDrawer from "./components/CartDrawer.jsx";
import Toast from "./components/Toast.jsx";
import AdminDashboard from "./components/AdminDashboard.jsx";
import AdminLogin from "./components/AdminLogin.jsx";
import { readSavedCart } from "./utils/cartStorage.js";
import {
  clearAdminToken,
  fetchAdminDashboard,
  fetchCurrentAdmin,
  getAdminToken,
  loginAdmin,
  logoutAdmin,
} from "./utils/adminApi.js";
import {
  clearCustomerToken,
  fetchCurrentCustomer,
  getCustomerToken,
  loginCustomer,
  logoutCustomer,
  placeCustomerOrder,
  registerCustomer,
} from "./utils/customerApi.js";
import {
  clearAnalytics,
  readAnalytics,
  recordEvent,
} from "./utils/analytics.js";
import { apparelProducts } from "./data/storefront.js";
import {
  readStoredProducts,
  resetStoredProducts,
  saveProducts,
} from "./utils/productStorage.js";

const getCurrentPage = () => {
  const hash = window.location.hash;
  if (hash === "#admin") return "admin";
  if (hash === "#about") return "about";
  if (hash === "#account") return "account";
  if (hash === "#orders") return "orders";
  return "store";
};

export default function App() {
  const [cart, setCart] = useState(readSavedCart);
  const [catalog, setCatalog] = useState(readStoredProducts);
  const [analytics, setAnalytics] = useState(readAnalytics);
  const [page, setPage] = useState(getCurrentPage);
  const isAdminView = page === "admin";
  const isAboutView = page === "about";
  const isAccountView = page === "account";
  const isOrdersView = page === "orders";

  // Admin auth state
  const [adminUser, setAdminUser] = useState(null);
  const [adminAuthChecking, setAdminAuthChecking] = useState(false);
  const [adminAuthError, setAdminAuthError] = useState("");
  const [serverSummary, setServerSummary] = useState(null);

  // Customer auth state
  const [customerUser, setCustomerUser] = useState(null);
  const [authNotice, setAuthNotice] = useState("");
  const [postAuthTarget, setPostAuthTarget] = useState("orders");
  const [activeFilter, setActiveFilter] = useState("all");
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [lastOrder, setLastOrder] = useState(null);
  const [message, setMessage] = useState("");
  const viewRecordedRef = useRef(false);

  useEffect(() => {
    const handleHashChange = () => {
      const nextPage = getCurrentPage();
      setPage(nextPage);
      if (nextPage === "admin") setIsCartOpen(false);
    };
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  useEffect(() => {
    const token = getCustomerToken();
    if (!token) return;
    const controller = new AbortController();
    fetchCurrentCustomer({ signal: controller.signal })
      .then((data) => {
        setCustomerUser(data.user);
      })
      .catch((error) => {
        if (error?.name === "AbortError") return;
        clearCustomerToken();
        setCustomerUser(null);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === "mumbaiCart") setCart(readSavedCart());
      if (event.key === "mumbaiProducts") setCatalog(readStoredProducts());
      if (event.key === "mumbaiAnalytics") setAnalytics(readAnalytics());
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  useEffect(() => {
    if (isAdminView || viewRecordedRef.current) return;
    viewRecordedRef.current = true;
    setAnalytics(recordEvent("page_view"));
  }, [isAdminView]);

  useEffect(() => {
    if (!isAdminView) {
      setAdminAuthChecking(false);
      return;
    }

    if (adminUser) {
      setAdminAuthChecking(false);
      return;
    }

    const existingToken = getAdminToken();
    if (!existingToken) {
      setAdminAuthChecking(false);
      return;
    }

    const controller = new AbortController();
    let cancelled = false;
    setAdminAuthChecking(true);
    setAdminAuthError("");

    fetchCurrentAdmin({ signal: controller.signal })
      .then((data) => {
        if (cancelled) return;
        setAdminUser(data.admin);
        setAdminAuthChecking(false);
      })
      .catch((error) => {
        if (cancelled || error?.name === "AbortError") return;
        clearAdminToken();
        setAdminUser(null);
        setServerSummary(null);
        setAdminAuthChecking(false);
        if (error.status !== 401) {
          setAdminAuthError(error.message || "Could not verify admin session.");
        }
      });

    return () => {
      cancelled = true;
      controller.abort();
      setAdminAuthChecking(false);
    };
  }, [isAdminView, adminUser]);

  useEffect(() => {
    if (!isAdminView || !adminUser) return;
    let cancelled = false;
    fetchAdminDashboard()
      .then((dashboard) => {
        if (!cancelled) setServerSummary(dashboard.server || null);
      })
      .catch(() => {
        if (!cancelled) setServerSummary(null);
      });
    return () => {
      cancelled = true;
    };
  }, [isAdminView, adminUser]);

  useEffect(() => {
    document.body.classList.toggle("cart-open", !isAdminView && isCartOpen);
    return () => document.body.classList.remove("cart-open");
  }, [isAdminView, isCartOpen]);

  useEffect(() => {
    if (!isCartOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setIsCartOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isCartOpen]);

  useEffect(() => {
    if (!message) return undefined;
    const timeout = window.setTimeout(() => setMessage(""), 2000);
    return () => window.clearTimeout(timeout);
  }, [message]);

  function updateCart(nextCart) {
    setCart(nextCart);
    try {
      localStorage.setItem("mumbaiCart", JSON.stringify(nextCart));
      return true;
    } catch (error) {
      console.error("Could not save the cart.", error);
      setMessage("Your cart could not be saved on this device.");
      return false;
    }
  }

  function openCart() {
    setIsCartOpen(true);
    setAnalytics(recordEvent("cart_open"));
  }

  function handleFilterChange(category) {
    setActiveFilter(category);
    setAnalytics(recordEvent("filter_click", { category }));
  }

  function addToCart(product) {
    const existing = cart.find((item) => item.name === product.name);
    const nextCart = existing
      ? cart.map((item) =>
          item.name === product.name ? { ...item, quantity: item.quantity + 1 } : item,
        )
      : [...cart, { name: product.name, price: product.price, quantity: 1 }];

    if (updateCart(nextCart)) {
      setMessage(`${product.name} added to cart!`);
      setAnalytics(recordEvent("add_to_cart", { name: product.name }));
    }
  }

  function removeFromCart(name) {
    if (updateCart(cart.filter((item) => item.name !== name))) {
      setMessage("Product removed!");
      setAnalytics(recordEvent("remove_from_cart", { name }));
    }
  }

  async function handleCheckout(customerDetails = {}) {
    if (cart.length === 0) {
      setMessage("Your cart is empty!");
      return false;
    }

    if (!customerUser) {
      openCustomerAuth("Sign in or create an account to book your order.", "cart");
      return false;
    }

    setIsCheckingOut(true);
    setCheckoutError("");
    setAnalytics(recordEvent("checkout_attempt", { isEmpty: false, items: itemCount }));

    try {
      const data = await placeCustomerOrder({
        ...customerDetails,
        items: cart.map((item) => ({
          name: item.name,
          price: item.price,
          quantity: item.quantity,
        })),
      });

      const placedOrder = data.order;
      setLastOrder(placedOrder);
      updateCart([]);
      setMessage(`Order placed: ${placedOrder.order_code}`);
      if (serverSummary) {
        setServerSummary((prev) =>
          prev
            ? {
                ...prev,
                total_orders: (prev.total_orders || 0) + 1,
                pending_orders: (prev.pending_orders || 0) + 1,
                total_revenue: (prev.total_revenue || 0) + placedOrder.total_amount,
              }
            : prev,
        );
      }
      return true;
    } catch (error) {
      if (error.status === 401) {
        clearCustomerToken();
        setCustomerUser(null);
        openCustomerAuth("Your session expired. Please sign in again to book.", "cart");
        return false;
      }
      setCheckoutError(error.message || "Could not place order. Please try again.");
      return false;
    } finally {
      setIsCheckingOut(false);
    }
  }

  function handleAddProduct(product) {
    const nextCatalog = [product, ...catalog];
    setCatalog(nextCatalog);
    if (saveProducts(nextCatalog)) {
      setAnalytics(recordEvent("product_added", { name: product.name }));
      setMessage(`${product.name} added to catalog.`);
    }
  }

  function handleUpdateProduct(originalName, updatedProduct) {
    const nextCatalog = catalog.map((item) =>
      item.name === originalName ? updatedProduct : item,
    );
    setCatalog(nextCatalog);
    if (saveProducts(nextCatalog)) {
      const nextCart = cart.map((item) =>
        item.name === originalName
          ? { ...item, name: updatedProduct.name, price: updatedProduct.price }
          : item,
      );
      if (nextCart.some((item, index) => item !== cart[index])) updateCart(nextCart);
      setAnalytics(recordEvent("product_updated", { name: updatedProduct.name }));
      setMessage(`${updatedProduct.name} updated.`);
    }
  }

  function handleDeleteProduct(name) {
    const nextCatalog = catalog.filter((item) => item.name !== name);
    setCatalog(nextCatalog);
    if (saveProducts(nextCatalog)) {
      setAnalytics(recordEvent("product_deleted", { name }));
      setMessage(`${name} deleted.`);
    }
  }

  function handleResetCatalog() {
    const defaults = resetStoredProducts();
    setCatalog(defaults);
    setAnalytics(recordEvent("catalog_reset"));
    setMessage("Catalog reset to defaults.");
  }

  function handleClearAnalytics() {
    setAnalytics(clearAnalytics());
    setMessage("Telemetry cleared.");
  }

  function openAdminView() {
    window.location.hash = "#admin";
    setPage("admin");
    setIsCartOpen(false);
    setAnalytics(readAnalytics());
    window.scrollTo({ top: 0 });
  }

  function exitAdminView() {
    window.location.hash = "#home";
    setPage("store");
    window.scrollTo({ top: 0 });
  }

  function openAboutView() {
    window.location.hash = "#about";
    setPage("about");
    setIsCartOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openCustomerAuth(notice = "", target = "orders") {
    setAuthNotice(notice);
    setPostAuthTarget(target);
    setIsCartOpen(false);
    window.location.hash = "#account";
    setPage("account");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openOrdersView() {
    if (!customerUser) {
      openCustomerAuth("Sign in or register to track your order status.", "orders");
      return;
    }
    setIsCartOpen(false);
    window.location.hash = "#orders";
    setPage("orders");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function navigateToStoreSection(sectionId = "home") {
    const wasAway = page !== "store";
    setPage("store");
    window.location.hash = `#${sectionId}`;
    if (sectionId === "home") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
      }, wasAway ? 40 : 0);
    });
  }

  async function handleCustomerLogin(credentials) {
    const data = await loginCustomer(credentials);
    setCustomerUser(data.user);
    setAuthNotice("");
    setMessage(`Welcome back, ${data.user.name}!`);
    if (postAuthTarget === "cart") {
      setPage("store");
      window.location.hash = "#products";
      setIsCartOpen(true);
    } else {
      setPage("orders");
      window.location.hash = "#orders";
    }
  }

  async function handleCustomerRegister(payload) {
    const data = await registerCustomer(payload);
    setCustomerUser(data.user);
    setAuthNotice("");
    setMessage(`Account created! Welcome, ${data.user.name}.`);
    if (postAuthTarget === "cart") {
      setPage("store");
      window.location.hash = "#products";
      setIsCartOpen(true);
    } else {
      setPage("orders");
      window.location.hash = "#orders";
    }
  }

  async function handleCustomerLogout() {
    await logoutCustomer();
    setCustomerUser(null);
    setLastOrder(null);
    setMessage("You have been signed out.");
    setPage("store");
    window.location.hash = "#home";
  }

  const handleCustomerUnauthorized = useCallback(() => {
    clearCustomerToken();
    setCustomerUser(null);
    setAuthNotice("Your session expired. Please sign in again.");
    setPostAuthTarget("orders");
    setPage("account");
    window.location.hash = "#account";
  }, []);

  function handleShopCategoryFromAbout(category) {
    handleFilterChange(category);
    navigateToStoreSection("products");
  }

  async function handleAdminLogin(credentials) {
    const data = await loginAdmin(credentials);
    setAdminAuthError("");
    setAdminAuthChecking(false);
    setAdminUser(data.admin);
    setMessage(`Welcome back, ${data.admin.name}!`);
    try {
      const dashboard = await fetchAdminDashboard();
      setServerSummary(dashboard.server || null);
    } catch {
      setServerSummary(null);
    }
  }

  async function handleAdminLogout() {
    await logoutAdmin();
    setAdminUser(null);
    setServerSummary(null);
    setAdminAuthError("");
    setMessage("Signed out of admin console.");
  }

  const handleAdminUnauthorized = useCallback(() => {
    clearAdminToken();
    setAdminUser(null);
    setServerSummary(null);
    setAdminAuthError("Your session expired. Please sign in again.");
  }, []);

  const handleOrderSummaryChange = useCallback((summary) => {
    setServerSummary((prev) => ({ ...(prev || {}), ...summary }));
  }, []);

  const handleNotify = useCallback((msg) => {
    setMessage(msg);
  }, []);

  function handleRefreshAdmin() {
    setAnalytics(readAnalytics());
    fetchAdminDashboard()
      .then((dashboard) => setServerSummary(dashboard.server || null))
      .catch((error) => {
        if (error.status === 401) {
          handleAdminUnauthorized();
        }
      });
  }

  const visibleProducts = catalog.filter(
    (product) => activeFilter === "all" || product.category === activeFilter,
  );
  const itemCount = cart.reduce((total, item) => total + item.quantity, 0);

  if (isAdminView) {
    if (adminAuthChecking && !adminUser) {
      return (
        <div className="admin-auth-loading" role="status" aria-live="polite">
          <div className="admin-spinner" aria-hidden="true" />
          <p>Verifying admin session...</p>
          <button
            type="button"
            className="admin-auth-cancel"
            onClick={() => {
              clearAdminToken();
              setAdminAuthChecking(false);
              setAdminAuthError("");
            }}
          >
            Go to Login
          </button>
        </div>
      );
    }

    if (!adminUser) {
      return (
        <>
          <AdminLogin
            onLogin={handleAdminLogin}
            onExit={exitAdminView}
            initialError={adminAuthError}
          />
          <Toast message={message} />
        </>
      );
    }

    return (
      <>
        <AdminDashboard
          products={catalog}
          cart={cart}
          analytics={analytics}
          adminUser={adminUser}
          serverSummary={serverSummary}
          onExit={exitAdminView}
          onLogout={handleAdminLogout}
          onUnauthorized={handleAdminUnauthorized}
          onNotify={handleNotify}
          onOrderSummaryChange={handleOrderSummaryChange}
          onAddProduct={handleAddProduct}
          onUpdateProduct={handleUpdateProduct}
          onDeleteProduct={handleDeleteProduct}
          onResetCatalog={handleResetCatalog}
          onClearAnalytics={handleClearAnalytics}
          onRefreshAnalytics={handleRefreshAdmin}
        />
        <Toast message={message} />
      </>
    );
  }

  return (
    <>
      <Header
        itemCount={itemCount}
        isCartOpen={isCartOpen}
        customerUser={customerUser}
        activePage={page}
        onOpenCart={openCart}
        onOpenAccount={() => openCustomerAuth("", "orders")}
        onOpenOrders={openOrdersView}
        onNavigateStore={navigateToStoreSection}
        onOpenAbout={openAboutView}
      />
      {isAboutView ? (
        <AboutPage
          products={catalog}
          onShopCategory={handleShopCategoryFromAbout}
          onNavigateStore={navigateToStoreSection}
        />
      ) : isAccountView ? (
        <CustomerAuthPage
          onLogin={handleCustomerLogin}
          onRegister={handleCustomerRegister}
          onBack={() => navigateToStoreSection("home")}
          notice={authNotice}
        />
      ) : isOrdersView ? (
        customerUser ? (
          <MyOrdersPage
            user={customerUser}
            onUnauthorized={handleCustomerUnauthorized}
            onLogout={handleCustomerLogout}
            onShopNow={() => navigateToStoreSection("products")}
          />
        ) : (
          <CustomerAuthPage
            onLogin={handleCustomerLogin}
            onRegister={handleCustomerRegister}
            onBack={() => navigateToStoreSection("home")}
            notice="Sign in or create an account to track your orders."
          />
        )
      ) : (
        <main>
          <Hero />
          <ProductCarousel products={apparelProducts} onAddToCart={addToCart} />
          <CategoryFilter activeFilter={activeFilter} onFilterChange={handleFilterChange} />
          <FeaturedProducts products={visibleProducts} onAddToCart={addToCart} />
        </main>
      )}
      <Footer
        itemCount={itemCount}
        onSelectCategory={handleFilterChange}
        onOpenCart={openCart}
        onOpenAdmin={openAdminView}
        onOpenAbout={openAboutView}
        onOpenOrders={openOrdersView}
        onNavigateStore={navigateToStoreSection}
      />
      <CartDrawer
        cart={cart}
        isOpen={isCartOpen}
        customerUser={customerUser}
        isCheckingOut={isCheckingOut}
        checkoutError={checkoutError}
        lastOrder={lastOrder}
        onClose={() => setIsCartOpen(false)}
        onRemove={removeFromCart}
        onCheckout={handleCheckout}
        onRequireLogin={() =>
          openCustomerAuth("Sign in or create an account to finish booking your order.", "cart")
        }
        onTrackOrder={openOrdersView}
        onDismissOrder={() => setLastOrder(null)}
      />
      <Toast message={message} />
    </>
  );
}
