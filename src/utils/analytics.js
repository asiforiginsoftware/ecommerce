const ANALYTICS_KEY = "mumbaiAnalytics";
const MAX_EVENTS = 50;

function createEmptyAnalytics() {
  return {
    pageViews: 0,
    cartOpens: 0,
    checkoutAttempts: 0,
    addToCartCount: 0,
    removeFromCartCount: 0,
    filterClicks: {},
    productAdds: {},
    productRemovals: {},
    events: [],
    lastUpdated: new Date().toISOString(),
  };
}

export function readAnalytics() {
  try {
    const raw = localStorage.getItem(ANALYTICS_KEY);
    if (!raw) return createEmptyAnalytics();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return createEmptyAnalytics();

    return {
      ...createEmptyAnalytics(),
      ...parsed,
      filterClicks:
        parsed.filterClicks && typeof parsed.filterClicks === "object"
          ? parsed.filterClicks
          : {},
      productAdds:
        parsed.productAdds && typeof parsed.productAdds === "object"
          ? parsed.productAdds
          : {},
      productRemovals:
        parsed.productRemovals && typeof parsed.productRemovals === "object"
          ? parsed.productRemovals
          : {},
      events: Array.isArray(parsed.events) ? parsed.events.slice(0, MAX_EVENTS) : [],
    };
  } catch (error) {
    console.error("Could not read analytics data.", error);
    return createEmptyAnalytics();
  }
}

export function writeAnalytics(data) {
  try {
    const next = {
      ...data,
      lastUpdated: new Date().toISOString(),
      events: Array.isArray(data.events) ? data.events.slice(0, MAX_EVENTS) : [],
    };
    localStorage.setItem(ANALYTICS_KEY, JSON.stringify(next));
    return next;
  } catch (error) {
    console.error("Could not save analytics data.", error);
    return data;
  }
}

export function recordEvent(type, payload = {}) {
  const current = readAnalytics();
  const timestamp = new Date().toISOString();
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  let next = { ...current };

  if (type === "page_view") {
    next.pageViews += 1;
  } else if (type === "cart_open") {
    next.cartOpens += 1;
  } else if (type === "checkout_attempt") {
    next.checkoutAttempts += 1;
  } else if (type === "filter_click" && payload.category) {
    next.filterClicks = {
      ...next.filterClicks,
      [payload.category]: (next.filterClicks[payload.category] || 0) + 1,
    };
  } else if (type === "add_to_cart" && payload.name) {
    next.addToCartCount += 1;
    next.productAdds = {
      ...next.productAdds,
      [payload.name]: (next.productAdds[payload.name] || 0) + 1,
    };
  } else if (type === "remove_from_cart" && payload.name) {
    next.removeFromCartCount += 1;
    next.productRemovals = {
      ...next.productRemovals,
      [payload.name]: (next.productRemovals[payload.name] || 0) + 1,
    };
  }

  const labelMap = {
    page_view: "Storefront visit",
    cart_open: "Cart drawer opened",
    checkout_attempt: payload.isEmpty
      ? "Checkout clicked (empty cart)"
      : `Checkout attempted (${payload.items || 0} items)`,
    filter_click: `Filtered category: ${payload.category || "all"}`,
    add_to_cart: `Added to cart: ${payload.name || "Product"}`,
    remove_from_cart: `Removed from cart: ${payload.name || "Product"}`,
    product_added: `Catalog product added: ${payload.name || "Product"}`,
    product_updated: `Catalog product updated: ${payload.name || "Product"}`,
    product_deleted: `Catalog product deleted: ${payload.name || "Product"}`,
    catalog_reset: "Catalog reset to defaults",
  };

  const event = {
    id,
    type,
    label: labelMap[type] || type,
    detail: payload.detail || "",
    timestamp,
  };

  next.events = [event, ...current.events].slice(0, MAX_EVENTS);
  return writeAnalytics(next);
}

export function clearAnalytics() {
  const empty = createEmptyAnalytics();
  return writeAnalytics(empty);
}
