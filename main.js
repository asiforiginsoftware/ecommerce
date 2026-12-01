
/* =====================================
   MUMBAI MADE - E-COMMERCE JAVASCRIPT
===================================== */

// 1. SELECT HTML ELEMENTS

const productGrid = document.getElementById("productGrid");
const cartToggle = document.getElementById("cartToggle");
const cartCount = document.getElementById("cartCount");
const emptyState = document.getElementById("emptyState");

const filterButtons = document.querySelectorAll(".chip");
const products = document.querySelectorAll(".product");


// 2. CART DATA

let cart = [];

try {
    cart = JSON.parse(localStorage.getItem("mumbaiCart")) || [];
    if (!Array.isArray(cart)) cart = [];
} catch {
    cart = [];
}


// 3. UPDATE PRODUCT PRICES

products.forEach(product => {
    const price = Number(product.dataset.price);
    const priceElement = product.querySelector(".price");

    if (priceElement && Number.isFinite(price)) {
        priceElement.textContent = "₹" + price.toLocaleString("en-IN");
    }
});


// 4. CREATE CART DRAWER

const cartDrawer = document.createElement("div");

cartDrawer.className = "cart-drawer";

cartDrawer.innerHTML = `
    <div class="cart-header">
        <h2>Your Shopping Cart</h2>
        <button class="close-cart" type="button" aria-label="Close cart">
            &times;
        </button>
    </div>

    <div class="cart-items"></div>

    <div class="cart-footer">
        <h3>Total: <span class="cart-total">₹0</span></h3>
        <button class="checkout-btn" type="button">
            Proceed to Checkout
        </button>
        <div>my name is asif</div>
    </div>
`;

document.body.appendChild(cartDrawer);


// 5. CREATE CART OVERLAY

const cartOverlay = document.createElement("div");

cartOverlay.className = "cart-overlay";

document.body.appendChild(cartOverlay);


// 6. CART DRAWER STYLES

const cartStyles = document.createElement("style");

cartStyles.textContent = `
    .cart-overlay {
        position: fixed;
        inset: 0;
        background: rgba(0,0,0,0.5);
        opacity: 0;
        visibility: hidden;
        transition: 0.3s;
        z-index: 1998;
    }

    .cart-drawer {
        position: fixed;
        top: 0;
        right: -450px;
        width: min(420px, 100%);
        height: 100vh;
        height: 100dvh;
        background: white;
        z-index: 1999;
        padding: 25px;
        display: flex;
        flex-direction: column;
        transition: right 0.4s ease;
        box-shadow: -10px 0 30px rgba(0,0,0,0.15);
    }

    .cart-drawer.active {
        right: 0;
    }

    .cart-overlay.active {
        opacity: 1;
        visibility: visible;
    }

    .cart-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding-bottom: 20px;
        border-bottom: 1px solid #eee;
    }

    .cart-header h2 {
        font-size: 21px;
    }

    .close-cart {
        border: none;
        background: none;
        font-size: 32px;
        cursor: pointer;
    }

    .cart-items {
        flex: 1;
        overflow-y: auto;
        padding: 20px 0;
    }

    .cart-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        border-bottom: 1px solid #eee;
        padding: 15px 0;
    }

    .cart-item h4 {
        font-size: 15px;
        margin-bottom: 7px;
    }

    .cart-item p {
        color: #777;
        font-size: 14px;
    }

    .cart-item button {
        border: none;
        background: #ffe5e5;
        color: #c62828;
        padding: 7px 10px;
        border-radius: 7px;
        cursor: pointer;
    }

    .cart-footer {
        border-top: 1px solid #eee;
        padding-top: 20px;
    }

    .cart-footer h3 {
        margin-bottom: 18px;
    }

    .checkout-btn {
        width: 100%;
        padding: 15px;
        background: #F7B500;
        border: none;
        border-radius: 10px;
        font-weight: bold;
        cursor: pointer;
    }

    .checkout-btn:hover {
        background: #dfa300;
    }

    .cart-message {
        text-align: center;
        color: #777;
        padding: 30px 10px;
    }

    .toast-message {
        position: fixed;
        bottom: 25px;
        left: 50%;
        transform: translate(-50%, 20px);
        background: #171717;
        color: white;
        padding: 13px 22px;
        border-radius: 30px;
        opacity: 0;
        visibility: hidden;
        transition: 0.3s;
        z-index: 3000;
    }

    .toast-message.show {
        opacity: 1;
        visibility: visible;
        transform: translate(-50%, 0);
    }

    body.cart-open {
        overflow: hidden;
    }
`;

document.head.appendChild(cartStyles);


// 7. SHOW NOTIFICATION

const toast = document.createElement("div");

toast.className = "toast-message";

document.body.appendChild(toast);

let toastTimer;

function showMessage(message) {
    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2000);
}


// 8. SAVE CART

function saveCart() {
    localStorage.setItem("mumbaiCart", JSON.stringify(cart));
}


// 9. UPDATE CART COUNT

function updateCartCount() {
    const totalItems = cart.reduce(
        (total, item) => total + item.quantity,
        0
    );

    cartCount.textContent = totalItems;
}


// 10. ADD PRODUCT TO CART

productGrid.addEventListener("click", function(event) {

    const button = event.target.closest(".add-btn");

    if (!button) return;

    const product = button.closest(".product");

    const name = product.dataset.name;
    const price = Number(product.dataset.price);

    if (!name || !Number.isFinite(price) || price < 0) {
        showMessage("Invalid product details");
        return;
    }

    const existingProduct = cart.find(item => item.name === name);

    if (existingProduct) {
        existingProduct.quantity++;
    } else {
        cart.push({
            name: name,
            price: price,
            quantity: 1
        });
    }

    saveCart();
    updateCartCount();
    renderCart();

    showMessage(name + " added to cart!");
});


// 11. DISPLAY CART PRODUCTS

const cartItems = cartDrawer.querySelector(".cart-items");
const cartTotal = cartDrawer.querySelector(".cart-total");

function renderCart() {

    cartItems.innerHTML = "";

    if (cart.length === 0) {
        const message = document.createElement("p");
        message.className = "cart-message";
        message.textContent = "Your cart is empty!";
        cartItems.appendChild(message);
    }

    let total = 0;

    cart.forEach((item, index) => {

        const itemTotal = item.price * item.quantity;

        total += itemTotal;

        const cartItem = document.createElement("div");
        cartItem.className = "cart-item";

        const details = document.createElement("div");

        const name = document.createElement("h4");
        name.textContent = item.name;

        const price = document.createElement("p");
        price.textContent =
            "₹" + item.price.toLocaleString("en-IN") +
            " × " + item.quantity;

        details.append(name, price);

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.textContent = "Remove";
        removeButton.dataset.index = index;

        cartItem.append(details, removeButton);

        cartItems.appendChild(cartItem);
    });

    cartTotal.textContent = "₹" + total.toLocaleString("en-IN");

    updateCartCount();
}


// 12. REMOVE PRODUCT FROM CART

cartItems.addEventListener("click", function(event) {

    const button = event.target.closest("button");

    if (!button) return;

    const index = Number(button.dataset.index);

    if (!Number.isInteger(index) || index < 0 || index >= cart.length) {
        return;
    }

    cart.splice(index, 1);

    saveCart();
    renderCart();

    showMessage("Product removed!");
});


// 13. OPEN CART

function openCart() {
    cartDrawer.classList.add("active");
    cartOverlay.classList.add("active");
    document.body.classList.add("cart-open");

    cartToggle.setAttribute("aria-expanded", "true");
}


// 14. CLOSE CART

function closeCart() {
    cartDrawer.classList.remove("active");
    cartOverlay.classList.remove("active");
    document.body.classList.remove("cart-open");

    cartToggle.setAttribute("aria-expanded", "false");
}

cartToggle.addEventListener("click", openCart);

cartDrawer.querySelector(".close-cart").addEventListener("click", closeCart);

cartOverlay.addEventListener("click", closeCart);

document.addEventListener("keydown", function(event) {
    if (event.key === "Escape") {
        closeCart();
    }
});


// 15. FILTER PRODUCTS BY CATEGORY

filterButtons.forEach(button => {

    button.addEventListener("click", function() {

        const category = button.dataset.filter;

        filterButtons.forEach(btn => {
            btn.classList.remove("is-active");
            btn.setAttribute("aria-pressed", "false");
        });

        button.classList.add("is-active");
        button.setAttribute("aria-pressed", "true");

        let visibleProducts = 0;

        products.forEach(product => {

            const productCategory = product.dataset.category;

            const matches =
                category === "all" || category === productCategory;

            product.hidden = !matches;

            if (matches) {
                visibleProducts++;
            }
        });

        emptyState.hidden = visibleProducts !== 0;
    });

});


// 16. CHECKOUT BUTTON

cartDrawer.querySelector(".checkout-btn").addEventListener("click", function() {

    if (cart.length === 0) {
        showMessage("Your cart is empty!");
        return;
    }

    showMessage("Checkout page is coming soon!");
});


// 17. INITIALIZE WEBSITE

renderCart();

console.log("Mumbai Made website is ready!");
