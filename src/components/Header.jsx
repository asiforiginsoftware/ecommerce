import heroVideoUrl from "../../company.mp4";
import logoUrl from "../../mmlogo.png";

export default function Header({
  itemCount,
  isCartOpen,
  customerUser,
  activePage,
  onOpenCart,
  onOpenAccount,
  onOpenOrders,
  onNavigateStore,
  onOpenAbout,
}) {
  function handleNavClick(event, sectionId) {
    if (!onNavigateStore) return;
    event.preventDefault();
    onNavigateStore(sectionId);
  }

  return (
    <header className="navbar">
      <div className="logo">
        <a
          href="#home"
          aria-label="Mumbai Made home"
          onClick={(event) => handleNavClick(event, "home")}
        >
          <img src={logoUrl} alt="Mumbai Made" />
        </a>
        <video
          className="nav-logo-video"
          autoPlay
          muted
          loop
          playsInline
          aria-hidden="true"
          tabIndex={-1}
        >
          <source src={heroVideoUrl} type="video/mp4" />
        </video>
      </div>
      <nav className="nav" aria-label="Main">
        <a href="#home" onClick={(event) => handleNavClick(event, "home")}>
          Home
        </a>
        <a href="#categories" onClick={(event) => handleNavClick(event, "categories")}>
          Categories
        </a>
        <a href="#products" onClick={(event) => handleNavClick(event, "products")}>
          Products
        </a>
        <a
          href="#about"
          className={activePage === "about" ? "is-active" : undefined}
          aria-current={activePage === "about" ? "page" : undefined}
          onClick={(event) => {
            if (!onOpenAbout) return;
            event.preventDefault();
            onOpenAbout();
          }}
        >
          About
        </a>
        <a
          href="#orders"
          className={activePage === "orders" ? "is-active" : undefined}
          aria-current={activePage === "orders" ? "page" : undefined}
          onClick={(event) => {
            if (!onOpenOrders) return;
            event.preventDefault();
            onOpenOrders();
          }}
        >
          My Orders
        </a>
      </nav>
      <div className="header-actions">
        <button
          className={`login-toggle${customerUser ? " is-signed-in" : ""}`}
          type="button"
          onClick={customerUser ? onOpenOrders : onOpenAccount}
          aria-label={customerUser ? "View your orders" : "Sign in or register"}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4zm0 2c-4.42 0-8 2.24-8 5v1h16v-1c0-2.76-3.58-5-8-5z" />
          </svg>
          <span>{customerUser ? customerUser.name.split(" ")[0] : "Login"}</span>
        </button>
        <button
          className="cart-toggle"
          type="button"
          aria-controls="cartDrawer"
          aria-expanded={isCartOpen}
          onClick={onOpenCart}
        >
          Cart <span className="cart-count">{itemCount}</span>
        </button>
      </div>
    </header>
  );
}
