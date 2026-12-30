import logoUrl from "../../mmlogo.png";
import { categoryFilters } from "../data/storefront.js";

const formatLabel = (value) =>
  value === "all" ? "All Products" : value[0].toUpperCase() + value.slice(1);

export default function Footer({
  itemCount,
  onSelectCategory,
  onOpenCart,
  onOpenAdmin,
  onOpenAbout,
  onOpenOrders,
  onNavigateStore,
}) {
  function handleCategoryClick(event, filter) {
    event.preventDefault();
    onSelectCategory(filter);
    if (onNavigateStore) {
      onNavigateStore("products");
    } else {
      document.getElementById("products")?.scrollIntoView({ behavior: "smooth" });
    }
  }

  function handleSectionClick(event, sectionId) {
    if (!onNavigateStore) return;
    event.preventDefault();
    onNavigateStore(sectionId);
  }

  return (
    <footer className="footer" aria-label="Site footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <a href="#home" className="footer-logo-link" aria-label="Mumbai Made home">
            <img src={logoUrl} alt="Mumbai Made Bags - Manufacturer" />
          </a>
          <p className="footer-tagline">
            Discover amazing everyday products at the best prices. Explore curated
            electronics, fashion, footwear, and watches from Mumbai Made.
          </p>
        </div>

        <nav className="footer-col" aria-label="Explore">
          <h3>Explore</h3>
          <ul className="footer-links">
            <li>
              <a href="#home" onClick={(event) => handleSectionClick(event, "home")}>
                Home
              </a>
            </li>
            <li>
              <a
                href="#categories"
                onClick={(event) => handleSectionClick(event, "categories")}
              >
                Shop by Category
              </a>
            </li>
            <li>
              <a href="#products" onClick={(event) => handleSectionClick(event, "products")}>
                Featured Products
              </a>
            </li>
            <li>
              <a
                href="#about"
                onClick={(event) => {
                  if (!onOpenAbout) return;
                  event.preventDefault();
                  onOpenAbout();
                }}
              >
                About Us
              </a>
            </li>
            <li>
              <a
                href="#orders"
                onClick={(event) => {
                  if (!onOpenOrders) return;
                  event.preventDefault();
                  onOpenOrders();
                }}
              >
                Track My Orders
              </a>
            </li>
            <li>
              <button type="button" className="footer-link-btn" onClick={onOpenCart}>
                Your Cart ({itemCount})
              </button>
            </li>
            <li>
              <a
                href="#admin"
                onClick={(event) => {
                  event.preventDefault();
                  onOpenAdmin();
                }}
              >
                Admin Dashboard
              </a>
            </li>
          </ul>
        </nav>

        <nav className="footer-col" aria-label="Categories">
          <h3>Categories</h3>
          <ul className="footer-links">
            {categoryFilters.map((filter) => (
              <li key={filter}>
                <a
                  href="#products"
                  onClick={(event) => handleCategoryClick(event, filter)}
                >
                  {formatLabel(filter)}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="footer-col">
          <h3>Store Info</h3>
          <ul className="footer-info">
            <li>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5z" />
              </svg>
              <span>Mumbai, Maharashtra, India</span>
            </li>
            <li>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M20 6h-3V4a2 2 0 0 0-2-2H9a2 2 0 0 0-2 2v2H4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2zM9 4h6v2H9V4zm11 15H4V8h16v11z" />
              </svg>
              <span>Bags Manufacturer &amp; Everyday Store</span>
            </li>
            <li>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm1 15h-2v-6h2zm0-8h-2V7h2z" />
              </svg>
              <span>Online checkout launching soon</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <p>&copy; 2027 Mumbai Made. All rights reserved.</p>
        <div className="footer-bottom-meta">
          <span className="footer-badge">Made in Mumbai</span>
          <a href="#home" className="footer-top-link">
            Back to top &uarr;
          </a>
        </div>
      </div>
    </footer>
  );
}
