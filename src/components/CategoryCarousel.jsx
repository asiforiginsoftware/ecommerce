import { categories } from "../data/storefront.js";

export default function CategoryCarousel() {
  return (
    <section className="category-section" aria-label="Clothing categories">
      <div className="category-track">
        {[false, true].map((isDuplicate) =>
          categories.map((category) => (
            <div
              className="category-card"
              key={`${category.name}-${isDuplicate ? "clone" : "orig"}`}
              aria-hidden={isDuplicate || undefined}
            >
              <h2>{category.name}</h2>
              <div className="category-image-wrap">
                <img src={category.image} alt={isDuplicate ? "" : category.alt} />
              </div>
            </div>
          )),
        )}
      </div>
    </section>
  );
}
