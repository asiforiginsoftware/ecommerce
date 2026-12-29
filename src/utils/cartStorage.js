export function readSavedCart() {
  try {
    const savedCart = JSON.parse(localStorage.getItem("mumbaiCart") || "[]");
    if (!Array.isArray(savedCart)) return [];

    return savedCart.filter(
      (item) =>
        item &&
        typeof item.name === "string" &&
        Number.isFinite(item.price) &&
        item.price >= 0 &&
        Number.isSafeInteger(item.quantity) &&
        item.quantity > 0,
    );
  } catch (error) {
    console.error("Could not read the saved cart.", error);
    return [];
  }
}
