import heroVideoUrl from "../../company.mp4";
import logoUrl from "../../mmlogo.png";

export default function Header({ itemCount, isCartOpen, onOpenCart }) {
  return (
    <header className="navbar">
      <div className="logo">
        <a href="#home" aria-label="Mumbai Made home">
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
        <a href="#home">Home</a>
        <a href="#categories">Categories</a>
        <a href="#products">Products</a>
      </nav>
      <button
        className="cart-toggle"
        type="button"
        aria-controls="cartDrawer"
        aria-expanded={isCartOpen}
        onClick={onOpenCart}
      >
        Cart <span className="cart-count">{itemCount}</span>
      </button>
    </header>
  );
}
