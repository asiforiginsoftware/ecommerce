import { useMemo } from "react";
import logoUrl from "../../mmlogo.png";
import heroVideoUrl from "../../company.mp4";
import { categories, categoryFilters } from "../data/storefront.js";
import "../styles/about.css";

const VALUE_PILLARS = [
  {
    title: "Mumbai Craftsmanship",
    description:
      "Rooted in Mumbai, combining practical bag manufacturing expertise with clean everyday design.",
    icon: "M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5",
  },
  {
    title: "Everyday Best Prices",
    description:
      "Straightforward, accessible pricing in INR (₹) across electronics, footwear, watches, and apparel.",
    icon: "M7 7h.01M7 3h5a2 2 0 0 1 1.41.59l7 7a2 2 0 0 1 0 2.82l-5 5a2 2 0 0 1-2.82 0l-7-7A2 2 0 0 1 3 10V5a2 2 0 0 1 2-2h2z",
  },
  {
    title: "Curated Multi-Category Store",
    description:
      "Explore clothing lines from shirts to jackets alongside everyday electronics, watches, and sneakers.",
    icon: "M4 6h16M4 12h16M4 18h10",
  },
  {
    title: "Built for Fast Browsing",
    description:
      "Simple category filtering, persistent shopping cart saving, and a responsive mobile-first storefront.",
    icon: "M13 2L3 14h7l-1 8 10-12h-7l1-8z",
  },
];

const formatLabel = (value) => value[0].toUpperCase() + value.slice(1);

export default function AboutPage({ products, onShopCategory, onNavigateStore }) {
  const storeCategories = useMemo(
    () =>
      categoryFilters
        .filter((filter) => filter !== "all")
        .map((filter) => ({
          id: filter,
          label: formatLabel(filter),
          count: products.filter((product) => product.category === filter).length,
        })),
    [products],
  );

  return (
    <main className="about-page">
      <section className="about-hero" aria-labelledby="about-heading">
        <div className="about-hero-inner">
          <div className="about-hero-copy">
            <span className="about-eyebrow">Mumbai, Maharashtra, India</span>
            <h1 id="about-heading">About Mumbai Made</h1>
            <p className="about-lead">
              Mumbai Made brings together our roots as a <strong>bags manufacturer</strong>{" "}
              and a growing everyday online store — offering practical products at the best
              prices for shoppers across India.
            </p>
            <div className="about-hero-actions">
              <button
                type="button"
                className="btn about-btn-primary"
                onClick={() => onNavigateStore("products")}
              >
                Explore Products
              </button>
              <button
                type="button"
                className="about-btn-outline"
                onClick={() => onNavigateStore("home")}
              >
                &larr; Back to Home
              </button>
            </div>
          </div>

          <div className="about-brand-showcase">
            <div className="about-logo-frame">
              <img src={logoUrl} alt="Mumbai Made Bags - Manufacturer" />
            </div>
            <video
              className="about-brand-video"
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
        </div>
      </section>

      <section className="about-section" aria-labelledby="story-heading">
        <div className="about-container">
          <div className="about-story-grid">
            <div className="about-story-block">
              <span className="about-section-tag">Our Story</span>
              <h2 id="story-heading">Built with Mumbai spirit for everyday value.</h2>
              <p>
                Mumbai Made started with a clear focus: dependable craftsmanship and honest
                pricing. As a Mumbai-based bags manufacturer and multi-category storefront,
                we aim to make everyday essentials easy to discover, compare, and add to
                your cart without clutter.
              </p>
              <p>
                Whether you are browsing apparel collections — shirts, trousers, t-shirts,
                sneakers, sweaters, and jackets — or picking up featured electronics,
                watches, and sports shoes, everything lives under one clean storefront.
              </p>
            </div>

            <div className="about-metrics-card" aria-label="Store snapshot">
              <div className="about-metric">
                <strong>{products.length}</strong>
                <span>Live featured products</span>
              </div>
              <div className="about-metric">
                <strong>{storeCategories.length}</strong>
                <span>Store product categories</span>
              </div>
              <div className="about-metric">
                <strong>{categories.length}</strong>
                <span>Apparel showcase lines</span>
              </div>
              <div className="about-metric">
                <strong>INR (₹)</strong>
                <span>Transparent local pricing</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="about-section is-tinted" aria-labelledby="pillars-heading">
        <div className="about-container">
          <div className="about-section-head">
            <span className="about-section-tag">What Drives Us</span>
            <h2 id="pillars-heading">Why Shop at Mumbai Made</h2>
          </div>
          <div className="about-pillars-grid">
            {VALUE_PILLARS.map((pillar) => (
              <article className="about-pillar-card" key={pillar.title}>
                <span className="about-pillar-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <path d={pillar.icon} />
                  </svg>
                </span>
                <h3>{pillar.title}</h3>
                <p>{pillar.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="about-section" aria-labelledby="offerings-heading">
        <div className="about-container">
          <div className="about-section-head">
            <span className="about-section-tag">Departments</span>
            <h2 id="offerings-heading">What We Offer</h2>
            <p className="about-section-sub">
              Jump straight into any department in our live storefront catalog.
            </p>
          </div>

          <div className="about-categories-grid">
            {storeCategories.map((category) => (
              <button
                key={category.id}
                type="button"
                className="about-category-tile"
                onClick={() => onShopCategory(category.id)}
              >
                <div>
                  <h3>{category.label}</h3>
                  <span>
                    {category.count} product{category.count === 1 ? "" : "s"} listed
                  </span>
                </div>
                <span className="about-tile-arrow" aria-hidden="true">
                  &rarr;
                </span>
              </button>
            ))}
          </div>

          <div className="about-apparel-strip">
            <span className="about-apparel-label">Apparel Lines:</span>
            <div className="about-apparel-chips">
              {categories.map((item) => (
                <span key={item.name} className="about-chip">
                  {item.name}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="about-section is-tinted" aria-labelledby="info-heading">
        <div className="about-container">
          <div className="about-info-card">
            <div>
              <span className="about-section-tag">Store Details</span>
              <h2 id="info-heading">Business Information</h2>
              <p className="about-info-note">
                Online checkout and dedicated customer support contact channels are
                launching soon. Add your official email, phone number, and street address
                here whenever you are ready to publish them.
              </p>
            </div>

            <dl className="about-info-list">
              <div>
                <dt>Brand Name</dt>
                <dd>Mumbai Made</dd>
              </div>
              <div>
                <dt>Focus</dt>
                <dd>Bags Manufacturer &amp; Everyday Store</dd>
              </div>
              <div>
                <dt>Location</dt>
                <dd>Mumbai, Maharashtra, India</dd>
              </div>
              <div>
                <dt>Currency</dt>
                <dd>Indian Rupee (₹ INR)</dd>
              </div>
              <div>
                <dt>Checkout Status</dt>
                <dd>Coming Soon</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <section className="about-cta" aria-label="Start shopping">
        <div className="about-container about-cta-inner">
          <div>
            <h2>Ready to explore our collection?</h2>
            <p>Browse featured products and save favorites directly to your cart.</p>
          </div>
          <button
            type="button"
            className="btn about-btn-primary"
            onClick={() => onNavigateStore("products")}
          >
            Shop Now
          </button>
        </div>
      </section>
    </main>
  );
}
