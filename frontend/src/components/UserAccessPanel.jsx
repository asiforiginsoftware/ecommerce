import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  createAdminUser,
  deleteAdminUser,
  fetchAdminUsers,
  revokeAdminUserTokens,
  updateAdminUser,
} from "../utils/adminApi.js";

function getInitials(name) {
  return (name || "U")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

function createEmptyUserForm() {
  return {
    name: "",
    email: "",
    role: "employee",
    password: "",
  };
}

export default function UserAccessPanel({ currentAdminId, onUnauthorized, onNotify }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  // Create / edit / reset state
  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(createEmptyUserForm);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const onUnauthorizedRef = useRef(onUnauthorized);
  useEffect(() => {
    onUnauthorizedRef.current = onUnauthorized;
  }, [onUnauthorized]);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchAdminUsers();
      setUsers(Array.isArray(data.users) ? data.users : []);
    } catch (err) {
      if (err.status === 401) {
        onUnauthorizedRef.current?.();
        return;
      }
      setError(err.message || "Could not load user accounts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const stats = useMemo(() => {
    const admins = users.filter((user) => user.role === "admin").length;
    const employees = users.filter((user) => user.role === "employee").length;
    const customers = users.filter((user) => user.role === "customer").length;
    const sessions = users.reduce((sum, user) => sum + (user.active_tokens_count || 0), 0);
    return { total: users.length, admins, employees, customers, sessions };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return users.filter((user) => {
      const matchesRole = roleFilter === "all" || user.role === roleFilter;
      const matchesQuery =
        query === "" ||
        user.name.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query);
      return matchesRole && matchesQuery;
    });
  }, [users, search, roleFilter]);

  function openCreateForm() {
    setEditingUser(null);
    setForm(createEmptyUserForm());
    setFormError("");
    setFormOpen(true);
  }

  function openEditForm(user) {
    setEditingUser(user);
    setForm({
      name: user.name,
      email: user.email,
      role: user.role,
      password: "",
    });
    setFormError("");
    setFormOpen(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");

    const name = form.name.trim();
    const email = form.email.trim().toLowerCase();
    if (!name) {
      setFormError("Full name is required.");
      return;
    }
    if (!editingUser && (!email || !email.includes("@"))) {
      setFormError("Enter a valid email address.");
      return;
    }
    if (!editingUser && form.password.length < 8) {
      setFormError("Password must be at least 8 characters.");
      return;
    }
    if (editingUser && form.password && form.password.length < 8) {
      setFormError("New password must be at least 8 characters.");
      return;
    }

    setSaving(true);
    try {
      if (editingUser) {
        const payload = { name, role: form.role };
        if (form.password) payload.password = form.password;
        const data = await updateAdminUser(editingUser.id, payload);
        setUsers((prev) => prev.map((item) => (item.id === editingUser.id ? data.user : item)));
        onNotify(data.message || "Account updated.");
      } else {
        const data = await createAdminUser({
          name,
          email,
          role: form.role,
          password: form.password,
          is_active: true,
        });
        setUsers((prev) => [data.user, ...prev]);
        onNotify(data.message || "Account created.");
      }
      setFormOpen(false);
      setEditingUser(null);
      setForm(createEmptyUserForm());
    } catch (err) {
      if (err.status === 401) {
        onUnauthorized();
        return;
      }
      setFormError(err.message || "Could not save account.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(user) {
    setBusyId(user.id);
    try {
      const data = await updateAdminUser(user.id, { is_active: !user.is_active });
      setUsers((prev) => prev.map((item) => (item.id === user.id ? data.user : item)));
      onNotify(
        data.user.is_active
          ? `${user.name} reactivated.`
          : `${user.name} suspended and signed out.`,
      );
    } catch (err) {
      if (err.status === 401) {
        onUnauthorized();
        return;
      }
      setError(err.message || "Could not update status.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleRevokeSessions(user) {
    setBusyId(user.id);
    try {
      const data = await revokeAdminUserTokens(user.id);
      if (user.id === currentAdminId) {
        onUnauthorized();
        return;
      }
      setUsers((prev) =>
        prev.map((item) =>
          item.id === user.id ? { ...item, active_tokens_count: 0 } : item,
        ),
      );
      onNotify(data.message || "Sessions revoked.");
    } catch (err) {
      if (err.status === 401) {
        onUnauthorized();
        return;
      }
      setError(err.message || "Could not revoke sessions.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(user) {
    setBusyId(user.id);
    try {
      const data = await deleteAdminUser(user.id);
      setUsers((prev) => prev.filter((item) => item.id !== user.id));
      setConfirmDeleteId(null);
      onNotify(data.message || "Account deleted.");
    } catch (err) {
      if (err.status === 401) {
        onUnauthorized();
        return;
      }
      setError(err.message || "Could not delete account.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="admin-panel" aria-labelledby="access-title">
      <div className="admin-panel-head is-wrap">
        <div>
          <h2 id="access-title">User Access &amp; Employee Authentication</h2>
          <p className="admin-panel-sub">
            Manage admin and employee accounts, roles, account status, and active Sanctum
            sessions.
          </p>
        </div>
        <div className="admin-head-actions">
          <button
            type="button"
            className="admin-btn admin-btn-ghost"
            onClick={loadUsers}
            disabled={loading}
          >
            Reload
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-primary"
            onClick={openCreateForm}
          >
            + Add Employee / Admin
          </button>
        </div>
      </div>

      <div className="admin-access-summary">
        <div className="admin-mini-stat">
          <span>Total Accounts</span>
          <strong>{stats.total}</strong>
        </div>
        <div className="admin-mini-stat">
          <span>Administrators</span>
          <strong>{stats.admins}</strong>
        </div>
        <div className="admin-mini-stat">
          <span>Employees</span>
          <strong>{stats.employees}</strong>
        </div>
        <div className="admin-mini-stat">
          <span>Customers</span>
          <strong>{stats.customers}</strong>
        </div>
      </div>

      {error && (
        <div className="admin-form-error" role="alert">
          {error}
        </div>
      )}

      {formOpen && (
        <form className="admin-form" onSubmit={handleSubmit}>
          <h3>
            {editingUser
              ? `Edit Access: ${editingUser.name}`
              : "Create Employee / Admin Account"}
          </h3>
          {formError && (
            <p className="admin-form-error" role="alert">
              {formError}
            </p>
          )}
          <div className="admin-form-grid">
            <label>
              <span>Full Name</span>
              <input
                type="text"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="e.g. Rohan Sharma"
                maxLength={100}
                required
              />
            </label>
            <label>
              <span>Email Address</span>
              <input
                type="email"
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
                placeholder="employee@mumbaimade.local"
                disabled={Boolean(editingUser)}
                required={!editingUser}
              />
            </label>
            <label>
              <span>Access Role</span>
              <select
                value={form.role}
                onChange={(event) => setForm({ ...form, role: event.target.value })}
                disabled={editingUser?.id === currentAdminId}
              >
                <option value="customer">Customer (Book &amp; track own orders)</option>
                <option value="employee">Employee (No admin console access)</option>
                <option value="admin">Admin (Full dashboard &amp; access control)</option>
              </select>
            </label>
            <label>
              <span>{editingUser ? "Reset Password (optional)" : "Password (min 8 chars)"}</span>
              <input
                type="password"
                autoComplete="new-password"
                value={form.password}
                onChange={(event) => setForm({ ...form, password: event.target.value })}
                placeholder={editingUser ? "Leave blank to keep current" : "Minimum 8 characters"}
                minLength={8}
                required={!editingUser}
              />
            </label>
          </div>
          <div className="admin-form-actions">
            <button type="submit" className="admin-btn admin-btn-primary" disabled={saving}>
              {saving
                ? "Saving..."
                : editingUser
                  ? "Save Access Changes"
                  : "Create Account"}
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-ghost"
              onClick={() => {
                setFormOpen(false);
                setEditingUser(null);
                setFormError("");
              }}
              disabled={saving}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="admin-toolbar">
        <input
          type="search"
          className="admin-search"
          placeholder="Search accounts by name or email..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Search user accounts"
        />
        <select
          className="admin-select"
          value={roleFilter}
          onChange={(event) => setRoleFilter(event.target.value)}
          aria-label="Filter accounts by role"
        >
          <option value="all">All Roles</option>
          <option value="admin">Admins Only</option>
          <option value="employee">Employees Only</option>
          <option value="customer">Customers Only</option>
        </select>
      </div>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Role</th>
              <th>Status</th>
              <th>Sessions</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="admin-table-empty">
                  Loading accounts from Laravel API...
                </td>
              </tr>
            ) : filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={5} className="admin-table-empty">
                  No matching accounts found.
                </td>
              </tr>
            ) : (
              filteredUsers.map((user) => {
                const isSelf = user.id === currentAdminId;
                const isBusy = busyId === user.id;
                return (
                  <tr key={user.id}>
                    <td>
                      <div className="admin-user-cell">
                        <span
                          className={`admin-avatar${user.role !== "admin" ? " is-employee" : ""}`}
                          aria-hidden="true"
                        >
                          {getInitials(user.name)}
                        </span>
                        <div className="admin-user-meta">
                          <strong>
                            {user.name}
                            {isSelf && <span className="admin-you-chip">You</span>}
                          </strong>
                          <span>{user.email}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span
                        className={`admin-pill ${user.role === "admin" ? "is-dark" : "is-neutral"}`}
                      >
                        {user.role === "admin"
                          ? "Admin"
                          : user.role === "customer"
                            ? "Customer"
                            : "Employee"}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`admin-pill ${user.is_active ? "is-green" : "is-red"}`}
                      >
                        {user.is_active ? "Active" : "Suspended"}
                      </span>
                    </td>
                    <td>{user.active_tokens_count || 0}</td>
                    <td>
                      <div className="admin-row-actions">
                        <button
                          type="button"
                          className="admin-btn admin-btn-sm admin-btn-ghost"
                          onClick={() => openEditForm(user)}
                          disabled={isBusy}
                        >
                          Edit
                        </button>
                        {!isSelf && (
                          <button
                            type="button"
                            className="admin-btn admin-btn-sm admin-btn-ghost"
                            onClick={() => handleToggleActive(user)}
                            disabled={isBusy}
                          >
                            {user.is_active ? "Suspend" : "Activate"}
                          </button>
                        )}
                        {user.active_tokens_count > 0 && !isSelf && (
                          <button
                            type="button"
                            className="admin-btn admin-btn-sm admin-btn-ghost"
                            onClick={() => handleRevokeSessions(user)}
                            disabled={isBusy}
                          >
                            Revoke
                          </button>
                        )}
                        {!isSelf &&
                          (confirmDeleteId === user.id ? (
                            <>
                              <button
                                type="button"
                                className="admin-btn admin-btn-sm admin-btn-danger"
                                onClick={() => handleDelete(user)}
                                disabled={isBusy}
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                className="admin-btn admin-btn-sm admin-btn-ghost"
                                onClick={() => setConfirmDeleteId(null)}
                                disabled={isBusy}
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              className="admin-btn admin-btn-sm admin-btn-ghost is-danger-text"
                              onClick={() => setConfirmDeleteId(user.id)}
                              disabled={isBusy}
                            >
                              Delete
                            </button>
                          ))}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
