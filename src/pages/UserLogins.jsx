import { useEffect, useState } from "react";
import { getUsers, createUser, updateUser, deleteUser } from "../services/api";

const ROLES = [
  { value: "sales", label: "Sales" },
  { value: "installation", label: "Installation" },
  { value: "marketing", label: "Marketing" },
  { value: "digital_marketing", label: "Digital Marketing" },
  { value: "technical", label: "Technical" },
  { value: "inventory_manager", label: "Inventory Manager" },
  { value: "admin", label: "Admin (full access)" },
];
const roleLabel = (r) => ROLES.find((x) => x.value === r)?.label || r;

const emptyForm = {
  name: "",
  username: "",
  password: "",
  role: "sales",
  inventoryAccess: false,
  addToTeam: true,
  phone: "",
};

// Random 10-character password (no look-alike characters)
const generatePassword = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const buf = new Uint32Array(10);
  crypto.getRandomValues(buf);
  return Array.from(buf, (n) => chars[n % chars.length]).join("");
};

export default function UserLogins() {
  const me = (localStorage.getItem("username") || "").toLowerCase();
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [showPw, setShowPw] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [created, setCreated] = useState(null); // credentials to hand over
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({ name: "", role: "", inventoryAccess: false });
  const [resetting, setResetting] = useState(null);
  const [resetPw, setResetPw] = useState("");
  const [deleting, setDeleting] = useState(null);

  const flash = (type, text) => {
    setMsg({ type, text });
    setTimeout(() => setMsg(null), 4000);
  };

  const load = async () => {
    try {
      const data = await getUsers();
      setUsers(Array.isArray(data) ? data : []);
      setLoadError(null);
    } catch (err) {
      setLoadError(err.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const teamRole = form.role === "sales" || form.role === "installation";

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await createUser({
        ...form,
        username: form.username.trim(),
        addToTeam: teamRole && form.addToTeam,
      });
      setCreated({
        name: res.name,
        username: res.username,
        password: form.password,
        teamAdded: res.teamAdded,
        role: res.role,
      });
      setForm(emptyForm);
      setShowPw(false);
      load();
    } catch (err) {
      flash("err", err.message);
    } finally {
      setSaving(false);
    }
  };

  const copyCredentials = async () => {
    const text =
      `Hytoma CRM login\nWebsite: ${window.location.origin}/login\n` +
      `Username: ${created.username}\nPassword: ${created.password}`;
    try {
      await navigator.clipboard.writeText(text);
      flash("ok", "Login details copied");
    } catch {
      flash("err", "Couldn't copy — select the text and copy it manually");
    }
  };

  const toggleActive = async (u) => {
    try {
      await updateUser(u.id, { active: !u.active });
      flash("ok", `${u.username} ${u.active ? "deactivated — they can no longer log in" : "activated"}`);
      load();
    } catch (err) {
      flash("err", err.message);
    }
  };

  const openEdit = (u) => {
    setEditing(u);
    setEditForm({ name: u.name, role: u.role, inventoryAccess: u.inventoryAccess });
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    try {
      await updateUser(editing.id, editForm);
      flash("ok", `${editing.username} updated`);
      setEditing(null);
      load();
    } catch (err) {
      flash("err", err.message);
    }
  };

  const saveReset = async (e) => {
    e.preventDefault();
    try {
      await updateUser(resetting.id, { password: resetPw });
      setCreated({
        name: resetting.name,
        username: resetting.username,
        password: resetPw,
        reset: true,
      });
      setResetting(null);
      setResetPw("");
      load();
    } catch (err) {
      flash("err", err.message);
    }
  };

  const confirmDelete = async () => {
    try {
      await deleteUser(deleting.id);
      flash("ok", `${deleting.username} deleted`);
    } catch (err) {
      flash("err", err.message);
    }
    setDeleting(null);
    load();
  };

  const inputCls = "border px-3 py-2 rounded-lg w-full text-sm";
  const activeCount = users.filter((u) => u.active).length;

  return (
    <div>
      {loadError && (
        <div className="mb-4 px-4 py-3 rounded-lg text-sm border bg-red-50 border-red-200 text-red-700">
          <b>Couldn't load this list:</b> {loadError}
          {/not found/i.test(loadError) && (
            <div className="mt-1 text-xs">
              "Not Found" means the backend on Railway doesn't have the new Team/Login
              routes yet — deploy the latest backend files (including <code>main.py</code>,{" "}
              <code>sales_person_routes.py</code> and <code>user_routes.py</code>), then refresh.
            </div>
          )}
        </div>
      )}

      {msg && (
        <div
          className={`mb-4 px-4 py-3 rounded-lg text-sm border ${
            msg.type === "ok"
              ? "bg-green-50 border-green-200 text-green-700"
              : "bg-red-50 border-red-200 text-red-600"
          }`}
        >
          {msg.text}
        </div>
      )}

      {/* Credentials to hand over (shown once — the password can't be viewed later) */}
      {created && (
        <div className="mb-6 bg-green-50 border border-green-200 rounded-xl p-5">
          <h3 className="font-semibold text-green-800 mb-1">
            {created.reset ? "Password reset" : "Login created"} for {created.name || created.username}
          </h3>
          <p className="text-xs text-green-700 mb-3">
            Share these details now — the password can't be shown again (you can reset it later).
          </p>
          <div className="bg-white rounded-lg border p-3 text-sm font-mono space-y-1">
            <div>Website: {window.location.origin}/login</div>
            <div>Username: {created.username}</div>
            <div>Password: {created.password}</div>
          </div>
          {created.teamAdded && (
            <p className="text-xs text-green-700 mt-2">
              Also added to the Team list, so they now appear in dropdowns.
            </p>
          )}
          <div className="flex gap-2 mt-3">
            <button
              onClick={copyCredentials}
              className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm"
            >
              Copy login details
            </button>
            <button
              onClick={() => setCreated(null)}
              className="px-4 py-2 border rounded-lg text-sm text-gray-600 bg-white"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Create form */}
      <form onSubmit={handleCreate} className="bg-white rounded-xl shadow-sm p-5 mb-6">
        <h3 className="font-semibold text-gray-700 mb-4">Create Login for a New Employee</h3>
        <div className="grid md:grid-cols-2 gap-3">
          <input
            required
            placeholder="Full name (e.g. Abhinav)"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className={inputCls}
          />
          <input
            required
            placeholder="Username (e.g. abhinav)"
            value={form.username}
            autoCapitalize="none"
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            className={inputCls}
          />

          <div className="flex gap-2">
            <input
              required
              type={showPw ? "text" : "password"}
              placeholder="Password (min 8 characters)"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className={inputCls}
            />
            <button
              type="button"
              onClick={() => setShowPw((s) => !s)}
              className="px-3 border rounded-lg text-xs text-gray-600 whitespace-nowrap"
            >
              {showPw ? "Hide" : "Show"}
            </button>
            <button
              type="button"
              onClick={() => {
                setForm({ ...form, password: generatePassword() });
                setShowPw(true);
              }}
              className="px-3 border rounded-lg text-xs text-orange-600 border-orange-300 whitespace-nowrap"
            >
              Generate
            </button>
          </div>

          <select
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            className={inputCls}
          >
            {ROLES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        {teamRole && (
          <div className="mt-3 p-3 bg-gray-50 rounded-lg">
            <label className="flex items-center gap-2 text-sm text-gray-600">
              <input
                type="checkbox"
                checked={form.addToTeam}
                onChange={(e) => setForm({ ...form, addToTeam: e.target.checked })}
              />
              Also add to the Team list (so they appear in dropdowns and get WhatsApp alerts)
            </label>
            {form.addToTeam && (
              <input
                placeholder="WhatsApp number (e.g. 9876543210)"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={`${inputCls} mt-2`}
              />
            )}
            <p className="text-xs text-gray-400 mt-2">
              Use the exact name that appears on leads
              {form.role === "installation" ? " and jobs (it links the installer to their own jobs)" : " (it links their targets and dashboard)"}.
            </p>
          </div>
        )}

        <label className="flex items-center gap-2 mt-3 text-sm text-gray-600">
          <input
            type="checkbox"
            checked={form.inventoryAccess}
            onChange={(e) => setForm({ ...form, inventoryAccess: e.target.checked })}
          />
          Give access to the Inventory page
        </label>

        <div className="flex justify-end mt-4">
          <button
            type="submit"
            disabled={saving}
            className="bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white px-6 py-2 rounded-lg text-sm font-medium"
          >
            {saving ? "Creating..." : "Create Login"}
          </button>
        </div>
      </form>

      {/* Users table */}
      <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
        <div className="px-5 py-3 border-b text-sm text-gray-500">
          {activeCount} active · {users.length - activeCount} disabled
        </div>
        <table className="w-full text-sm min-w-[760px]">
          <thead className="bg-gray-100">
            <tr>
              <th className="p-4 text-left">Name</th>
              <th className="p-4 text-left">Username</th>
              <th className="p-4 text-left">Role</th>
              <th className="p-4 text-left">Inventory</th>
              <th className="p-4 text-left">Status</th>
              <th className="p-4 text-left">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 && (
              <tr>
                <td colSpan={6} className="p-6 text-center text-gray-400">
                  No users yet.
                </td>
              </tr>
            )}
            {users.map((u) => {
              const isMe = u.username.toLowerCase() === me;
              return (
                <tr key={u.id} className={`border-b ${u.active ? "" : "opacity-60"}`}>
                  <td className="p-4 font-medium">
                    {u.name || "—"}
                    {isMe && <span className="ml-2 text-xs text-gray-400">(you)</span>}
                  </td>
                  <td className="p-4">
                    {u.username}
                    {u.legacyPassword && (
                      <div className="text-xs text-amber-600">Old plain-text password — reset it</div>
                    )}
                  </td>
                  <td className="p-4">{roleLabel(u.role)}</td>
                  <td className="p-4">{u.inventoryAccess ? "Yes" : "—"}</td>
                  <td className="p-4">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${
                        u.active ? "bg-green-100 text-green-700" : "bg-gray-200 text-gray-600"
                      }`}
                    >
                      {u.active ? "Active" : "Disabled"}
                    </span>
                  </td>
                  <td className="p-4 whitespace-nowrap">
                    <button onClick={() => openEdit(u)} className="px-3 py-1 border rounded mr-2 text-sm">
                      Edit
                    </button>
                    <button
                      onClick={() => {
                        setResetting(u);
                        setResetPw("");
                      }}
                      className="px-3 py-1 border rounded mr-2 text-sm"
                    >
                      Reset password
                    </button>
                    {!isMe && (
                      <>
                        <button onClick={() => toggleActive(u)} className="px-3 py-1 border rounded mr-2 text-sm">
                          {u.active ? "Deactivate" : "Activate"}
                        </button>
                        <button
                          onClick={() => setDeleting(u)}
                          className="bg-red-500 text-white px-3 py-1 rounded text-sm"
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-gray-400 mt-3">
        <b>Deactivate</b> when someone leaves — they're logged out straight away and can't sign in again, but
        all their work stays. Passwords are stored securely and can't be viewed; use <b>Reset password</b> if one is forgotten.
      </p>

      {/* Edit modal */}
      {editing && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4">
          <form onSubmit={saveEdit} className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md space-y-3">
            <h3 className="text-lg font-bold text-gray-800">Edit {editing.username}</h3>
            <div>
              <label className="text-xs text-gray-500">Full name</label>
              <input
                required
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="text-xs text-gray-500">Role</label>
              <select
                value={editForm.role}
                onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                className={inputCls}
              >
                {!ROLES.some((r) => r.value === editing.role) && (
                  <option value={editing.role}>{editing.role}</option>
                )}
                {ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2 text-sm text-gray-600">
              <input
                type="checkbox"
                checked={editForm.inventoryAccess}
                onChange={(e) => setEditForm({ ...editForm, inventoryAccess: e.target.checked })}
              />
              Give access to the Inventory page
            </label>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="flex-1 px-4 py-2 border rounded-lg text-gray-600"
              >
                Cancel
              </button>
              <button type="submit" className="flex-1 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg">
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reset password modal */}
      {resetting && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4">
          <form onSubmit={saveReset} className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md space-y-3">
            <h3 className="text-lg font-bold text-gray-800">Reset password — {resetting.username}</h3>
            <div className="flex gap-2">
              <input
                required
                type="text"
                placeholder="New password (min 8 characters)"
                value={resetPw}
                onChange={(e) => setResetPw(e.target.value)}
                className={inputCls}
              />
              <button
                type="button"
                onClick={() => setResetPw(generatePassword())}
                className="px-3 border rounded-lg text-xs text-orange-600 border-orange-300 whitespace-nowrap"
              >
                Generate
              </button>
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setResetting(null)}
                className="flex-1 px-4 py-2 border rounded-lg text-gray-600"
              >
                Cancel
              </button>
              <button type="submit" className="flex-1 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg">
                Set password
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete modal */}
      {deleting && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-sm">
            <h3 className="text-lg font-bold text-gray-800 mb-2">Delete {deleting.username}?</h3>
            <p className="text-gray-500 text-sm mb-6">
              This removes their login for good. Their past work stays. If they just left, use <b>Deactivate</b> instead
              so you can turn it back on later.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setDeleting(null)} className="flex-1 px-4 py-2 border rounded-lg text-gray-600">
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}