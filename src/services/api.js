const API =  import.meta.env.VITE_API_URL;


export const getSalesUsers = async (includeInactive = false) => {
  const res = await fetch(
    `${API}/users/sales-list${includeInactive ? "?include_inactive=true" : ""}`,
    { credentials: "include" }
  );
  if (!res.ok) return [];
  return res.json();
};

// LEAD FOLLOW-UP REMINDERS (admin) — WhatsApp to sales people about Not Answering / Closed Won leads
export const previewLeadReminders = async () => {
  const res = await fetch(`${API}/admin/lead-reminders/preview`, { credentials: "include" });
  if (!res.ok) throw new Error("Failed to check reminders");
  return res.json();
};
export const runLeadReminders = async () => {
  const res = await fetch(`${API}/admin/lead-reminders/run`, { method: "POST", credentials: "include" });
  if (!res.ok) throw new Error("Failed to send reminders");
  return res.json();
};

// SALES TEAM (managed from the "Sales Team" page)
const teamJson = async (res, fallback) => {
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || fallback);
  }
  return res.json();
};
// type: "sales" (default) | "installer" | "all"
export const getSalesPersons = async (includeInactive = false, type = "sales") => {
  const res = await fetch(
    `${API}/sales-persons?type=${type}${includeInactive ? "&include_inactive=true" : ""}`,
    { credentials: "include" }
  );
  return teamJson(res, "Failed to load sales team");
};
export const getPublicSalesPersons = async (purpose = "all") => {
  const res = await fetch(`${API}/public/sales-persons?purpose=${purpose}`);
  return teamJson(res, "Failed to load sales team");
};
export const addSalesPerson = async (data) => {
  const res = await fetch(`${API}/sales-persons`, {
    method: "POST", credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return teamJson(res, "Failed to add sales person");
};
export const updateSalesPerson = async (id, data) => {
  const res = await fetch(`${API}/sales-persons/${id}`, {
    method: "PUT", credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return teamJson(res, "Failed to update sales person");
};
export const deleteSalesPerson = async (id) => {
  const res = await fetch(`${API}/sales-persons/${id}`, {
    method: "DELETE", credentials: "include",
  });
  return teamJson(res, "Failed to delete sales person");
};


export const getLeads = async () => {
  const res = await fetch(`${API}/leads`, {
    credentials: "include",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Failed to load leads (${res.status})`);
  }
  return res.json();
};

export const addLead = async (data) => {
  const res = await fetch(`${API}/leads`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
  return res.json();
};

// Fast-path entry: name (optional) + phone + sales person -> creates a
// minimal lead and immediately WhatsApp-notifies that sales person.
export const quickAddLead = async (data) => {
  const res = await fetch(`${API}/leads/quick`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Failed to send lead");
  }
  return res.json();
};

export const updateLead = async (id, data) => {
  const res = await fetch(`${API}/leads/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify(data),
  });

  return res.json();
};

export const logoutUser = async () => {
  await fetch(`${API}/logout`, {
    method: "POST",
    credentials: "include",
  });
  localStorage.removeItem("role");
  localStorage.removeItem("username");
  localStorage.removeItem("inventory");
  window.location.href = "/login";
};

// LOGIN ACCOUNTS (admin only — Team > Logins)
const userJson = async (res, fallback) => {
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || fallback);
  }
  return res.json();
};
export const getUsers = async () =>
  userJson(await fetch(`${API}/admin/users`, { credentials: "include" }), "Failed to load users");
export const createUser = async (data) =>
  userJson(
    await fetch(`${API}/admin/users`, {
      method: "POST", credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),
    "Failed to create user"
  );
export const updateUser = async (id, data) =>
  userJson(
    await fetch(`${API}/admin/users/${id}`, {
      method: "PUT", credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),
    "Failed to update user"
  );
export const deleteUser = async (id) =>
  userJson(
    await fetch(`${API}/admin/users/${id}`, { method: "DELETE", credentials: "include" }),
    "Failed to delete user"
  );

export const deleteLead = async (id) => {
  await fetch(`${API}/leads/${id}`, {
    method: "DELETE",
    credentials: "include"
  });
};

export const getInventory = async () => {
  const res = await fetch(`${API}/inventory`, { credentials: "include" });
  return res.json();
};

// Read-only product list for pickers (e.g. Add Lead) — usable by sales and
// inventory_manager, who don't have full inventory management access.
export const getInventoryLookup = async () => {
  const res = await fetch(`${API}/inventory/lookup`, { credentials: "include" });
  return res.json();
};

export const addProduct = async (data) => {
  const res = await fetch(`${API}/inventory`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return res.json();
};

export const updateProduct = async (id, data) => {
  const res = await fetch(`${API}/inventory/${id}`, {
    method: "PUT",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return res.json();
};

export const deleteProduct = async (id) => {
  await fetch(`${API}/inventory/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
};

// COMPLAINTS
export const getComplaints = async () => {
  const res = await fetch(`${API}/complaints`, { credentials: "include" });
  return res.json();
};
export const addComplaint = async (data) => {
  const res = await fetch(`${API}/complaints`, {
    method: "POST", credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return res.json();
};
export const updateComplaint = async (id, data) => {
  const res = await fetch(`${API}/complaints/${id}`, {
    method: "PUT", credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return res.json();
};
export const deleteComplaint = async (id) => {
  await fetch(`${API}/complaints/${id}`, { method: "DELETE", credentials: "include" });
};

// SOCIAL ENQUIRIES
export const getSocialEnquiries = async () => {
  const res = await fetch(`${API}/social-enquiries`, { credentials: "include" });
  return res.json();
};
export const addSocialEnquiry = async (data) => {
  const res = await fetch(`${API}/social-enquiries`, {
    method: "POST", credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return res.json();
};
export const updateSocialEnquiry = async (id, data) => {
  const res = await fetch(`${API}/social-enquiries/${id}`, {
    method: "PUT", credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return res.json();
};
export const deleteSocialEnquiry = async (id) => {
  await fetch(`${API}/social-enquiries/${id}`, { method: "DELETE", credentials: "include" });
};

// INSTALLATION / SERVICE TICKETS
const jsonOrThrow = async (res, fallback) => {
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || fallback);
  }
  return res.json();
};
export const getInstallationTickets = async () => {
  const res = await fetch(`${API}/installation-tickets`, { credentials: "include" });
  return jsonOrThrow(res, "Failed to load tickets");
};
export const addInstallationTicket = async (data) => {
  const res = await fetch(`${API}/installation-tickets`, {
    method: "POST", credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return jsonOrThrow(res, "Failed to create ticket");
};
export const updateInstallationTicket = async (id, data) => {
  const res = await fetch(`${API}/installation-tickets/${id}`, {
    method: "PUT", credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return jsonOrThrow(res, "Failed to update ticket");
};
export const deleteInstallationTicket = async (id) => {
  const res = await fetch(`${API}/installation-tickets/${id}`, { method: "DELETE", credentials: "include" });
  return jsonOrThrow(res, "Failed to delete ticket");
};

export const getPendingMovements = async () => {
  const res = await fetch(`${import.meta.env.VITE_API_URL}/api/movements/pending`, {
    credentials: "include"
  });
  return res.json();
};

export const getImports = async () => {
  const res = await fetch(`${API}/imports`, { credentials: "include" }); // ✅
  return res.json();
};

export const addImport = async (data) => {
  const res = await fetch(`${API}/imports`, {  // ✅
    method: "POST", credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return res.json();
};

export const deleteImport = async (id) => {
  await fetch(`${API}/imports/${id}`, {  // ✅
    method: "DELETE", credentials: "include"
  });
};