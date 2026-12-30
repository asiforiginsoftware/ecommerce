const TOKEN_KEY = "mumbaiCustomerToken";
const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export function getCustomerToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function setCustomerToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch (error) {
    console.error("Could not persist customer session token.", error);
  }
}

export function clearCustomerToken() {
  setCustomerToken("");
}

async function customerRequest(path, options = {}) {
  const token = getCustomerToken();
  const headers = {
    Accept: "application/json",
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const controller = new AbortController();
  const callerSignal = options.signal;
  const forwardAbort = () => controller.abort();
  if (callerSignal) {
    if (callerSignal.aborted) {
      controller.abort();
    } else {
      callerSignal.addEventListener("abort", forwardAbort, { once: true });
    }
  }
  const timeoutId = window.setTimeout(() => controller.abort(), 8000);

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      signal: controller.signal,
    });
  } catch (err) {
    if (err?.name === "AbortError" && callerSignal?.aborted) {
      throw err;
    }
    const error = new Error(
      err?.name === "AbortError"
        ? "Request timed out. Please try again."
        : "Cannot reach the server. Make sure the Laravel API is running.",
    );
    error.status = 0;
    throw error;
  } finally {
    window.clearTimeout(timeoutId);
    if (callerSignal) {
      callerSignal.removeEventListener("abort", forwardAbort);
    }
  }

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json().catch(() => ({}))
    : {};

  if (!response.ok) {
    const firstValidationError = data.errors
      ? Object.values(data.errors).flat()[0]
      : null;
    const error = new Error(
      firstValidationError || data.message || `Request failed (${response.status})`,
    );
    error.status = response.status;
    error.errors = data.errors || null;
    throw error;
  }

  return data;
}

export async function registerCustomer(payload) {
  const data = await customerRequest("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (data.token) {
    setCustomerToken(data.token);
  }
  return data;
}

export async function loginCustomer(payload) {
  const data = await customerRequest("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (data.token) {
    setCustomerToken(data.token);
  }
  return data;
}

export function fetchCurrentCustomer(options = {}) {
  return customerRequest("/api/auth/me", options);
}

export async function logoutCustomer() {
  try {
    await customerRequest("/api/auth/logout", { method: "POST" });
  } finally {
    clearCustomerToken();
  }
}

export function placeCustomerOrder(payload) {
  return customerRequest("/api/orders", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function fetchMyOrders(code = "") {
  const query = code.trim() ? `?code=${encodeURIComponent(code.trim())}` : "";
  return customerRequest(`/api/orders/mine${query}`);
}

export function trackCustomerOrder(orderCode) {
  return customerRequest(`/api/orders/track/${encodeURIComponent(orderCode.trim())}`);
}
