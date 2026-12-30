import { categories } from "../data/storefront.js";

export default function Hero() {
  return (
    <section className="hero" id="home" aria-labelledby="hero-title">
      <div className="hero-content">
        <p className="hero-eyebrow">A little more you, every day</p>
        <h1 className="hero-title" id="hero-title">
          Good style.
          <span>Good energy.</span>
        </h1>
        <p className="hero-sub">
          Easy-to-wear essentials and everyday finds, thoughtfully picked for your
          kind of life.
        </p>
        <div className="hero-actions">
          <a className="btn" href="#products">
            Shop the collection <span aria-hidden="true">→</span>
          </a>
          <a className="hero-secondary-link" href="#categories">
            Explore categories
          </a>
        </div>
        <p className="hero-note">
          <span className="hero-note-mark" aria-hidden="true">✦</span>
          Made for real life. Picked with care.
        </p>
      </div>
      <div className="hero-visual">
        <img src={categories[0].image} alt={categories[0].alt} />
        <div className="hero-image-label">
          <span>THE EVERYDAY EDIT</span>
          <strong>Find your feel-good fit.</strong>
        </div>
        <span className="hero-sticker" aria-hidden="true">MM<br />EST. 2024</span>
      </div>
    </section>
  );
}
