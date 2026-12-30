import { useEffect, useRef, useState } from "react";
import { formatPrice } from "../data/storefront.js";

export default function ProductCarousel({ products, onAddToCart }) {
  const viewportRef = useRef(null);
  const dragRef = useRef(null);
  const suppressClickRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return undefined;

    function handleWheel(event) {
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      event.preventDefault();
      viewport.scrollLeft += event.deltaY;
    }

    viewport.addEventListener("wheel", handleWheel, { passive: false });
    return () => viewport.removeEventListener("wheel", handleWheel);
  }, []);

  function handlePointerDown(event) {
    if (event.pointerType !== "mouse") return;
    const card = event.target.closest(".marquee-product-card");
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: event.currentTarget.scrollLeft,
      didMove: false,
    };
    (card || event.currentTarget).setPointerCapture(event.pointerId);
    setIsDragging(true);
  }

  function handlePointerMove(event) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const distance = event.clientX - drag.startX;
    if (Math.abs(distance) > 5) drag.didMove = true;
    if (drag.didMove) {
      event.currentTarget.scrollLeft = drag.startScrollLeft - distance;
    }
  }

  function handlePointerEnd(event) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setIsDragging(false);
    if (drag.didMove) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
    }
  }

  function handleProductClick(product, event) {
    if (suppressClickRef.current) {
      event.preventDefault();
      suppressClickRef.current = false;
      return;
    }
    onAddToCart(product);
  }

  function handleProductKeyDown(product, event) {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    onAddToCart(product);
  }

  return (
    <section className="product-marquee-section" aria-labelledby="product-marquee-heading">
      <div className="product-marquee-heading">
        <div>
          <p className="category-eyebrow">Find your everyday</p>
          <h2 id="product-marquee-heading">Shop our popular picks</h2>
        </div>
        <p className="product-marquee-copy">
          Click any product to add it straight to your cart.
        </p>
      </div>
      <div
        ref={viewportRef}
        className={`product-marquee-viewport${isDragging ? " is-dragging" : ""}`}
        role="region"
        aria-label="Popular products. Drag or scroll horizontally to explore."
        tabIndex={0}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
      >
        <div className="product-marquee-track">
          {[false, true].map((isDuplicate) => (
            <div
              className="product-marquee-group"
              key={isDuplicate ? "clone" : "original"}
              aria-hidden={isDuplicate}
            >
              {products.map((product) => (
                <article
                  className="marquee-product-card"
                  key={product.name}
                  role="button"
                  tabIndex={isDuplicate ? -1 : 0}
                  aria-label={`Add ${product.name} to cart for ${formatPrice(product.price)}`}
                  onClick={(event) => handleProductClick(product, event)}
                  onKeyDown={(event) => handleProductKeyDown(product, event)}
                >
                  <div className="marquee-product-image">
                    <img
                      src={product.image}
                      alt={isDuplicate ? "" : product.alt}
                      loading="lazy"
                      draggable="false"
                    />
                  </div>
                  <div className="marquee-product-info">
                    <h3>{product.name}</h3>
                    <p className="marquee-product-price">{formatPrice(product.price)}</p>
                    <span className="marquee-product-action">Add to cart <span aria-hidden="true">→</span></span>
                  </div>
                </article>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
