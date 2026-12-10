import { useEffect, useState } from "react";
import {
  getSalesPersons,
  addSalesPerson,
  updateSalesPerson,
  deleteSalesPerson,
} from "../services/api";

const emptyForm = { name: "", phone: "", siteVisit: false };

export default function SalesTeam() {
  const [people, setPeople] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null); // { type: "ok" | "err", text }
  const [editing, setEditing] = useState(null); // person being edited
  const [editForm, setEditForm] = useState({ phone: "", siteVisit: false });
  const [deleting, setDeleting] = useState(null); // person to delete

  const flash = (type, text) => {
    setMsg({ type, text });
    setTimeout(() => setMsg(null), 3500);
  };

  const load = async () => {
    try {
      const data = await getSalesPersons(true); // include former members
      setPeople(Array.isArray(data) ? data : []);
    } catch (err) {
      flash("err", err.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await addSalesPerson(form);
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
    setEditForm({ phone: p.phone || "", siteVisit: p.siteVisit });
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
  const activeCount = people.filter((p) => p.active).length;

  return (
    <div className="p-4 md:p-8 max-w-5xl">
      <h1 className="text-2xl md:text-3xl font-bold text-gray-800">Sales Team</h1>
      <p className="text-gray-500 mb-6">
        Add or remove sales persons here — every dropdown in the CRM updates
        automatically. No code change needed.
      </p>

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
        <h3 className="font-semibold text-gray-700 mb-4">Add Sales Person</h3>
        <div className="grid md:grid-cols-2 gap-3">
          <input
            required
            placeholder="Name (e.g. Abhinav)"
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
        <label className="flex items-center gap-2 mt-3 text-sm text-gray-600">
          <input
            type="checkbox"
            checked={form.siteVisit}
            onChange={(e) => setForm({ ...form, siteVisit: e.target.checked })}
          />
          Available for Site Visit bookings (shows on the public booking form)
        </label>
        <p className="text-xs text-gray-400 mt-2">
          The WhatsApp number is used for new-lead and site-visit alerts. A
          10-digit number is treated as India (+91). Leave it empty for no alerts.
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

      {/* Team table */}
      <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
        <div className="px-5 py-3 border-b text-sm text-gray-500">
          {activeCount} active · {people.length - activeCount} former
        </div>
        <table className="w-full text-sm min-w-[640px]">
          <thead className="bg-gray-100">
            <tr>
              <th className="p-4 text-left">Name</th>
              <th className="p-4 text-left">WhatsApp</th>
              <th className="p-4 text-left">Site Visits</th>
              <th className="p-4 text-left">Status</th>
              <th className="p-4 text-left">Actions</th>
            </tr>
          </thead>
          <tbody>
            {people.length === 0 && (
              <tr>
                <td colSpan={5} className="p-6 text-center text-gray-400">
                  No sales persons yet.
                </td>
              </tr>
            )}
            {people.map((p) => (
              <tr key={p.id} className={`border-b ${p.active ? "" : "opacity-60"}`}>
                <td className="p-4 font-medium">{p.name}</td>
                <td className="p-4">
                  {p.phone || <span className="text-gray-400">No alerts</span>}
                </td>
                <td className="p-4">{p.siteVisit ? "Yes" : "—"}</td>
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
        and stop getting WhatsApp alerts, but their old leads, bookings and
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
            <h3 className="text-lg font-bold text-gray-800">Edit {editing.name}</h3>
            <div>
              <label className="text-xs text-gray-500">WhatsApp number</label>
              <input
                value={editForm.phone}
                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                placeholder="9876543210"
                className={inputCls}
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-gray-600">
              <input
                type="checkbox"
                checked={editForm.siteVisit}
                onChange={(e) => setEditForm({ ...editForm, siteVisit: e.target.checked })}
              />
              Available for Site Visit bookings
            </label>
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
              They'll be removed from the list. Old leads and bookings keep their
              name. If they just left the company, use <b>Deactivate</b> instead.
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
    </div>
  );
}