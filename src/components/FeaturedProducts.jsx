import { formatPrice } from "../data/storefront.js";

export default function FeaturedProducts({ products, onAddToCart }) {
  return (
    <section className="featured" id="products" aria-labelledby="prod-heading">
      <h2 id="prod-heading">Featured products</h2>
      <div className="products">
        {products.map((product) => (
          <article className="product" key={product.name}>
            <img src={product.image} alt={product.alt} loading="lazy" />
            <h3>{product.name}</h3>
            <p className="price">{formatPrice(product.price)}</p>
            <button className="add-btn" type="button" onClick={() => onAddToCart(product)}>
              Add to cart
            </button>
          </article>
        ))}
      </div>
      {products.length === 0 && (
        <p className="empty">Nothing in this category yet. Check back soon.</p>
      )}
    </section>
  );
}
