const TOKEN_KEY = "mumbaiAdminToken";
const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export function getAdminToken() {
  try {
    return sessionStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function setAdminToken(token) {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_KEY);
    }
  } catch (error) {
    console.error("Could not persist admin session token.", error);
  }
}

export function clearAdminToken() {
  setAdminToken("");
}

async function apiRequest(path, options = {}) {
  const token = getAdminToken();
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
        ? "Request timed out. Make sure the Laravel API server is running on 127.0.0.1:8000."
        : "Cannot reach the Laravel API server. Start it with: cd backend && php artisan serve",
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
    const fallbackMessage =
      response.status >= 500 && !data.message
        ? "Cannot reach the Laravel API server (127.0.0.1:8000). Start it with: cd backend && php artisan serve"
        : `Request failed (${response.status})`;
    const error = new Error(firstValidationError || data.message || fallbackMessage);
    error.status = response.status;
    error.errors = data.errors || null;
    throw error;
  }

  return data;
}

export async function loginAdmin({ email, password }) {
  const data = await apiRequest("/api/admin/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  if (data.token) {
    setAdminToken(data.token);
  }
  return data;
}

export function fetchCurrentAdmin(options = {}) {
  return apiRequest("/api/admin/me", options);
}

export function fetchAdminDashboard() {
  return apiRequest("/api/admin/dashboard");
}

export async function logoutAdmin() {
  try {
    await apiRequest("/api/admin/logout", { method: "POST" });
  } finally {
    clearAdminToken();
  }
}

export function fetchAdminUsers() {
  return apiRequest("/api/admin/users");
}

export function createAdminUser(payload) {
  return apiRequest("/api/admin/users", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateAdminUser(userId, payload) {
  return apiRequest(`/api/admin/users/${userId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function revokeAdminUserTokens(userId) {
  return apiRequest(`/api/admin/users/${userId}/revoke-tokens`, {
    method: "POST",
  });
}

export function deleteAdminUser(userId) {
  return apiRequest(`/api/admin/users/${userId}`, {
    method: "DELETE",
  });
}

// Storefront order checkout (public)
export function createOrder(payload) {
  return apiRequest("/api/orders", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// Admin order management (protected)
export function fetchAdminOrders() {
  return apiRequest("/api/admin/orders");
}

export function updateAdminOrderStatus(orderId, status) {
  return apiRequest(`/api/admin/orders/${orderId}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export function deleteAdminOrder(orderId) {
  return apiRequest(`/api/admin/orders/${orderId}`, {
    method: "DELETE",
  });
}
