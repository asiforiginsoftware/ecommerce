import { useState } from "react";
import logoUrl from "../../mmlogo.png";
import "../styles/admin.css";

export default function AdminLogin({ onLogin, onExit, initialError = "" }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(initialError);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError("Enter both your admin email and password.");
      return;
    }

    setSubmitting(true);
    try {
      await onLogin({ email: trimmedEmail, password });
    } catch (err) {
      setError(err?.message || "Invalid email or password.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="admin-login-page">
      <div className="admin-login-card">
        <div className="admin-login-brand">
          <div className="admin-logo-wrap">
            <img src={logoUrl} alt="Mumbai Made" />
          </div>
          <span className="admin-brand-pill">Admin Console</span>
        </div>

        <div className="admin-login-heading">
          <h1>Sign in to Admin</h1>
          <p>Authenticated via Laravel Sanctum API</p>
        </div>

        {error && (
          <div className="admin-form-error" role="alert">
            {error}
          </div>
        )}

        <form className="admin-login-form" onSubmit={handleSubmit} noValidate>
          <label htmlFor="admin-email">
            <span>Email Address</span>
            <input
              id="admin-email"
              type="email"
              autoComplete="username"
              placeholder="admin@mumbaimade.local"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={submitting}
              required
            />
          </label>

          <label htmlFor="admin-password">
            <span>Password</span>
            <div className="admin-password-field">
              <input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={submitting}
                required
              />
              <button
                type="button"
                className="admin-password-toggle"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                disabled={submitting}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </label>

          <button
            type="submit"
            className="admin-btn admin-btn-primary admin-login-submit"
            disabled={submitting}
          >
            {submitting ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="admin-login-footer">
          <button type="button" className="admin-text-link" onClick={onExit}>
            &larr; Back to Storefront
          </button>
          <span className="admin-login-hint">API: /api/admin/login</span>
        </div>
      </div>
    </div>
  );
}
