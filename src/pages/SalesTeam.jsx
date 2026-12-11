import { useEffect, useState } from "react";
import UserLogins from "./UserLogins";
import {
  getSalesPersons,
  addSalesPerson,
  updateSalesPerson,
  deleteSalesPerson,
} from "../services/api";

const TABS = [
  { key: "sales", label: "Sales Persons", singular: "Sales Person" },
  { key: "installer", label: "Installers", singular: "Installer" },
  { key: "logins", label: "Logins" },
];

const emptyForm = { name: "", phone: "", siteVisit: false, headsUp: false };

export default function SalesTeam() {
  const [tab, setTab] = useState("sales");
  const [people, setPeople] = useState([]); // everyone (all types, incl. former)
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null); // { type: "ok" | "err", text }
  const [loadError, setLoadError] = useState(null);
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({ phone: "", siteVisit: false, headsUp: false });
  const [deleting, setDeleting] = useState(null);

  const isInstaller = tab === "installer";
  const tabInfo = TABS.find((t) => t.key === tab);

  const flash = (type, text) => {
    setMsg({ type, text });
    setTimeout(() => setMsg(null), 3500);
  };

  const load = async () => {
    try {
      const data = await getSalesPersons(true, "all"); // all types, incl. former
      const rows = Array.isArray(data) ? data : [];
      // Older backends sent people without a "type" — they were all sales persons.
      setPeople(rows.map((p) => ({ ...p, type: p.type || "sales" })));
      if (rows.length && rows.every((p) => p.type === undefined)) {
        setLoadError(
          "The backend sent the old team format (no installer support). Deploy the latest sales_team.py and sales_person_routes.py to the backend."
        );
      } else if (rows.length === 0) {
        setLoadError(
          "The backend returned an empty team list. If that's unexpected, make sure the latest sales_team.py is deployed (it creates the starting team the first time)."
        );
      } else {
        setLoadError(null);
      }
    } catch (err) {
      setLoadError(err.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const list = people.filter((p) => p.type === tab);
  const activeCount = list.filter((p) => p.active).length;

  const switchTab = (key) => {
    setTab(key);
    setForm(emptyForm);
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await addSalesPerson({ ...form, type: tab });
      flash("ok", `${form.name.trim()} added`);
      setForm(emptyForm);
      load();
    } catch (err) {
      flash("err", err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (p) => {
    try {
      await updateSalesPerson(p.id, { active: !p.active });
      flash("ok", `${p.name} ${p.active ? "deactivated" : "activated"}`);
      load();
    } catch (err) {
      flash("err", err.message);
    }
  };

  const openEdit = (p) => {
    setEditing(p);
    setEditForm({ phone: p.phone || "", siteVisit: p.siteVisit, headsUp: p.headsUp });
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    try {
      await updateSalesPerson(editing.id, editForm);
      flash("ok", `${editing.name} updated`);
      setEditing(null);
      load();
    } catch (err) {
      flash("err", err.message);
    }
  };

  const confirmDelete = async () => {
    try {
      await deleteSalesPerson(deleting.id);
      flash("ok", `${deleting.name} deleted`);
    } catch (err) {
      flash("err", err.message);
    }
    setDeleting(null);
    load();
  };

  const inputCls = "border px-3 py-2 rounded-lg w-full text-sm";

  return (
    <div className="p-4 md:p-8 max-w-5xl">
      <h1 className="text-2xl md:text-3xl font-bold text-gray-800">Team</h1>
      <p className="text-gray-500 mb-6">
        Add sales persons and installers, and create logins for new employees —
        everything updates automatically. No code change or deployment needed.
      </p>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 mb-6">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => switchTab(t.key)}
            className={`px-5 py-2 rounded-lg font-medium text-sm transition ${
              tab === t.key
                ? "bg-orange-500 text-white"
                : "bg-white border text-gray-600 hover:bg-gray-50"
            }`}
          >
            {t.label}
            {t.key !== "logins" && ` (${people.filter((p) => p.type === t.key && p.active).length})`}
          </button>
        ))}
      </div>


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

      {tab === "logins" ? (
        <UserLogins />
      ) : (
        <>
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

      {/* Add form */}
      <form onSubmit={handleAdd} className="bg-white rounded-xl shadow-sm p-5 mb-6">
        <h3 className="font-semibold text-gray-700 mb-4">Add {tabInfo.singular}</h3>
        <div className="grid md:grid-cols-2 gap-3">
          <input
            required
            placeholder={isInstaller ? "Name (e.g. Ramesh)" : "Name (e.g. Abhinav)"}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className={inputCls}
          />
          <input
            placeholder="WhatsApp number (e.g. 9876543210)"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className={inputCls}
          />
        </div>

        {isInstaller ? (
          <label className="flex items-center gap-2 mt-3 text-sm text-gray-600">
            <input
              type="checkbox"
              checked={form.headsUp}
              onChange={(e) => setForm({ ...form, headsUp: e.target.checked })}
            />
            Also send heads-up alerts for every new booking, reschedule and complaint
          </label>
        ) : (
          <label className="flex items-center gap-2 mt-3 text-sm text-gray-600">
            <input
              type="checkbox"
              checked={form.siteVisit}
              onChange={(e) => setForm({ ...form, siteVisit: e.target.checked })}
            />
            Available for Site Visit bookings (shows on the public booking form)
          </label>
        )}

        <p className="text-xs text-gray-400 mt-2">
          The WhatsApp number is used for alerts. A 10-digit number is treated as
          India (+91). Leave it empty for no alerts.
        </p>
        <div className="flex justify-end mt-4">
          <button
            type="submit"
            disabled={saving}
            className="bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white px-6 py-2 rounded-lg text-sm font-medium"
          >
            {saving ? "Adding..." : "+ Add"}
          </button>
        </div>
      </form>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
        <div className="px-5 py-3 border-b text-sm text-gray-500">
          {activeCount} active · {list.length - activeCount} former
        </div>
        <table className="w-full text-sm min-w-[640px]">
          <thead className="bg-gray-100">
            <tr>
              <th className="p-4 text-left">Name</th>
              <th className="p-4 text-left">WhatsApp</th>
              <th className="p-4 text-left">{isInstaller ? "Heads-up alerts" : "Site Visits"}</th>
              <th className="p-4 text-left">Status</th>
              <th className="p-4 text-left">Actions</th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 && (
              <tr>
                <td colSpan={5} className="p-6 text-center text-gray-400">
                  No {tabInfo.label.toLowerCase()} yet.
                </td>
              </tr>
            )}
            {list.map((p) => (
              <tr key={p.id} className={`border-b ${p.active ? "" : "opacity-60"}`}>
                <td className="p-4 font-medium">{p.name}</td>
                <td className="p-4">
                  {p.phone || <span className="text-gray-400">No alerts</span>}
                </td>
                <td className="p-4">
                  {(isInstaller ? p.headsUp : p.siteVisit) ? "Yes" : "—"}
                </td>
                <td className="p-4">
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${
                      p.active ? "bg-green-100 text-green-700" : "bg-gray-200 text-gray-600"
                    }`}
                  >
                    {p.active ? "Active" : "Former"}
                  </span>
                </td>
                <td className="p-4 whitespace-nowrap">
                  <button
                    onClick={() => openEdit(p)}
                    className="px-3 py-1 border rounded mr-2 text-sm"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => toggleActive(p)}
                    className="px-3 py-1 border rounded mr-2 text-sm"
                  >
                    {p.active ? "Deactivate" : "Activate"}
                  </button>
                  <button
                    onClick={() => setDeleting(p)}
                    className="bg-red-500 text-white px-3 py-1 rounded text-sm"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-gray-400 mt-3">
        <b>Deactivate</b> when someone leaves: they disappear from all dropdowns
        and stop getting WhatsApp alerts, but their old leads, bookings, jobs and
        complaints stay intact. Names can't be changed after creation so old
        records stay linked.
      </p>

      {/* Edit modal */}
      {editing && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={saveEdit}
            className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md space-y-3"
          >
            <h3 className="text-lg font-bold text-gray-800">
              Edit {editing.name}{" "}
              <span className="text-xs font-normal text-gray-400">
                ({editing.type === "installer" ? "Installer" : "Sales Person"})
              </span>
            </h3>
            <div>
              <label className="text-xs text-gray-500">WhatsApp number</label>
              <input
                value={editForm.phone}
                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                placeholder="9876543210"
                className={inputCls}
              />
            </div>
            {editing.type === "installer" ? (
              <label className="flex items-center gap-2 text-sm text-gray-600">
                <input
                  type="checkbox"
                  checked={editForm.headsUp}
                  onChange={(e) => setEditForm({ ...editForm, headsUp: e.target.checked })}
                />
                Also send heads-up alerts for every new booking, reschedule and complaint
              </label>
            ) : (
              <label className="flex items-center gap-2 text-sm text-gray-600">
                <input
                  type="checkbox"
                  checked={editForm.siteVisit}
                  onChange={(e) => setEditForm({ ...editForm, siteVisit: e.target.checked })}
                />
                Available for Site Visit bookings
              </label>
            )}
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="flex-1 px-4 py-2 border rounded-lg text-gray-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete modal */}
      {deleting && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-sm">
            <h3 className="text-lg font-bold text-gray-800 mb-2">Delete {deleting.name}?</h3>
            <p className="text-gray-500 text-sm mb-6">
              They'll be removed from the list. Old records keep their name. If
              they just left the company, use <b>Deactivate</b> instead.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleting(null)}
                className="flex-1 px-4 py-2 border rounded-lg text-gray-600"
              >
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
        </>
      )}
    </div>
  );
}