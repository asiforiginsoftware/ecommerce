import { products as defaultProducts } from "../data/storefront.js";

const PRODUCTS_KEY = "mumbaiProducts";

export function readStoredProducts() {
  try {
    const raw = localStorage.getItem(PRODUCTS_KEY);
    if (!raw) return defaultProducts;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return defaultProducts;

    const valid = parsed.filter(
      (item) =>
        item &&
        typeof item.name === "string" &&
        item.name.trim() !== "" &&
        typeof item.category === "string" &&
        Number.isFinite(item.price) &&
        item.price >= 0 &&
        typeof item.image === "string",
    );

    return valid.length > 0 ? valid : defaultProducts;
  } catch (error) {
    console.error("Could not read saved products.", error);
    return defaultProducts;
  }
}

export function saveProducts(nextProducts) {
  try {
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(nextProducts));
    return true;
  } catch (error) {
    console.error("Could not save products.", error);
    return false;
  }
}

export function resetStoredProducts() {
  try {
    localStorage.removeItem(PRODUCTS_KEY);
  } catch (error) {
    console.error("Could not reset products.", error);
  }
  return defaultProducts;
}
