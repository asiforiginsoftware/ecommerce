import { formatPrice } from "../data/storefront.js";

export default function CartDrawer({ cart, isOpen, onClose, onRemove, onCheckout }) {
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <>
      <div
        className={`cart-overlay${isOpen ? " active" : ""}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        id="cartDrawer"
        className={`cart-drawer${isOpen ? " active" : ""}`}
        role="dialog"
        aria-modal={isOpen}
        aria-labelledby="cartHeading"
        aria-hidden={!isOpen}
      >
        <div className="cart-header">
          <h2 id="cartHeading">Your Shopping Cart</h2>
          <button className="close-cart" type="button" aria-label="Close cart" onClick={onClose}>
            &times;
          </button>
        </div>
        <div className="cart-items">
          {cart.length === 0 ? (
            <p className="cart-message">Your cart is empty!</p>
          ) : (
            cart.map((item) => (
              <div className="cart-item" key={item.name}>
                <div>
                  <h4>{item.name}</h4>
                  <p>
                    {formatPrice(item.price)} × {item.quantity}
                  </p>
                </div>
                <button type="button" onClick={() => onRemove(item.name)}>
                  Remove
                </button>
              </div>
            ))
          )}
        </div>
        <div className="cart-footer">
          <h3>
            Total: <span className="cart-total">{formatPrice(total)}</span>
          </h3>
          <button className="checkout-btn" type="button" onClick={onCheckout}>
            Proceed to Checkout
          </button>
        </div>
      </aside>
    </>
  );
}
