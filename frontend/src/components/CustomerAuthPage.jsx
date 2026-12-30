import { useState } from "react";
import logoUrl from "../../mmlogo.png";
import "../styles/customer.css";

export default function CustomerAuthPage({
  onLogin,
  onRegister,
  onBack,
  initialMode = "login",
  notice = "",
}) {
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  function switchMode(nextMode) {
    setMode(nextMode);
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }

    if (mode === "register") {
      if (!name.trim()) {
        setError("Please enter your full name.");
        return;
      }
      if (password.length < 8) {
        setError("Password must be at least 8 characters long.");
        return;
      }
      if (password !== passwordConfirm) {
        setError("Passwords do not match.");
        return;
      }
    } else if (!password) {
      setError("Please enter your password.");
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "register") {
        await onRegister({
          name: name.trim(),
          email: trimmedEmail,
          phone: phone.trim() || undefined,
          password,
          password_confirmation: passwordConfirm,
        });
      } else {
        await onLogin({
          email: trimmedEmail,
          password,
        });
      }
    } catch (err) {
      setError(err?.message || "Authentication failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="cust-auth-page">
      <div className="cust-auth-card">
        <div className="cust-auth-brand">
          <div className="cust-logo-frame">
            <img src={logoUrl} alt="Mumbai Made" />
          </div>
        </div>

        <div className="cust-tabs" role="tablist" aria-label="Account access">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            className={`cust-tab${mode === "login" ? " is-active" : ""}`}
            onClick={() => switchMode("login")}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            className={`cust-tab${mode === "register" ? " is-active" : ""}`}
            onClick={() => switchMode("register")}
          >
            Create Account
          </button>
        </div>

        <div className="cust-auth-heading">
          <h1>{mode === "register" ? "Create Your Account" : "Welcome Back"}</h1>
          <p>
            {mode === "register"
              ? "Register to book products and track every order live."
              : "Sign in to place orders and track your Mumbai Made deliveries."}
          </p>
        </div>

        {notice && (
          <div className="cust-notice" role="status">
            {notice}
          </div>
        )}

        {error && (
          <div className="cust-error" role="alert">
            {error}
          </div>
        )}

        <form className="cust-form" onSubmit={handleSubmit} noValidate>
          {mode === "register" && (
            <>
              <label>
                <span>Full Name</span>
                <input
                  type="text"
                  autoComplete="name"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={100}
                  disabled={submitting}
                  required
                />
              </label>

              <label>
                <span>Mobile Number (optional)</span>
                <input
                  type="tel"
                  autoComplete="tel"
                  placeholder="e.g. 9876543210"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  maxLength={20}
                  disabled={submitting}
                />
              </label>
            </>
          )}

          <label>
            <span>Email Address</span>
            <input
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              maxLength={150}
              disabled={submitting}
              required
            />
          </label>

          <label>
            <span>Password</span>
            <div className="cust-password-wrap">
              <input
                type={showPassword ? "text" : "password"}
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                placeholder={
                  mode === "register" ? "Minimum 8 characters" : "Enter your password"
                }
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={submitting}
                required
              />
              <button
                type="button"
                className="cust-password-toggle"
                onClick={() => setShowPassword((visible) => !visible)}
                disabled={submitting}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </label>

          {mode === "register" && (
            <label>
              <span>Confirm Password</span>
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Re-enter your password"
                value={passwordConfirm}
                onChange={(event) => setPasswordConfirm(event.target.value)}
                disabled={submitting}
                required
              />
            </label>
          )}

          <button
            type="submit"
            className="btn cust-submit-btn"
            disabled={submitting}
          >
            {submitting
              ? mode === "register"
                ? "Creating Account..."
                : "Signing In..."
              : mode === "register"
                ? "Register & Continue"
                : "Sign In"}
          </button>
        </form>

        <div className="cust-auth-footer">
          <button type="button" className="cust-link-btn" onClick={onBack}>
            &larr; Continue browsing store
          </button>
        </div>
      </div>
    </main>
  );
}
