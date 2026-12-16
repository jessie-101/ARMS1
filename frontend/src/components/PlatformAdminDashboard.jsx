
import { useEffect, useMemo, useState } from "react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const emptyInstitutionForm = {
  name: "",
  code: "",
  ownership: "public",
  campuses: "",
  assessment_fee: "6000",
};

const emptyAdminForm = {
  username: "",
  first_name: "",
  last_name: "",
  email: "",
  password: "",
  phone_number: "",
  department: "",
  campus: "",
  institution: "",
};

function getErrorMessage(error, fallback) {
  const data = error.response?.data;

  if (!data) return fallback;
  if (typeof data.detail === "string") return data.detail;

  if (typeof data === "object") {
    return Object.entries(data)
      .map(([field, value]) => {
        const message = Array.isArray(value) ? value.join(", ") : value;
        return `${field}: ${message}`;
      })
      .join(" | ");
  }

  return fallback;
}

function getFullName(account) {
  return [account.first_name, account.last_name]
    .filter(Boolean)
    .join(" ") || "Name not provided";
}

function StatusBadge({ status }) {
  const styles = {
    approved: "bg-success-subtle text-success",
    pending: "bg-warning-subtle text-warning-emphasis",
    rejected: "bg-danger-subtle text-danger",
  };

  return (
    <span className={`badge ${styles[status] || "bg-secondary-subtle text-secondary"} text-capitalize`}>
      {status || "Unknown"}
    </span>
  );
}

function OverviewCard({ label, value, description, accent, onClick }) {
  return (
    <div className="col-12 col-sm-6 col-xl-4">
      <button
        type="button"
        className="card h-100 border-0 w-100 text-start"
        onClick={onClick}
        aria-label={`Open ${label}`}
        style={{
          borderRadius: "12px",
          backgroundColor: "#ffffff",
          borderLeft: `4px solid ${accent}`,
          boxShadow: "0 3px 14px rgba(15, 35, 65, 0.07)",
          transition: "transform 0.2s ease, box-shadow 0.2s ease",
          cursor: "pointer",
          color: "inherit",
          font: "inherit",
          padding: 0,
        }}
        onMouseEnter={(event) => {
          event.currentTarget.style.transform = "translateY(-4px)";
          event.currentTarget.style.boxShadow =
            "0 8px 22px rgba(15, 35, 65, 0.13)";
        }}
        onMouseLeave={(event) => {
          event.currentTarget.style.transform = "translateY(0)";
          event.currentTarget.style.boxShadow =
            "0 3px 14px rgba(15, 35, 65, 0.07)";
        }}
      >
        <div className="card-body p-4 w-100">
          <p
            className="mb-3 fw-semibold"
            style={{
              color: "#64748b",
              fontSize: "0.88rem",
              letterSpacing: "0.2px",
            }}
          >
            {label}
          </p>

          <div
            className="fw-bold mb-2"
            style={{
              color: "#142b4a",
              fontSize: "2rem",
              lineHeight: 1.2,
            }}
          >
            {value}
          </div>

          <div
            style={{
              width: "36px",
              height: "3px",
              backgroundColor: accent,
              borderRadius: "2px",
            }}
          />

          <div className="d-flex justify-content-between align-items-center gap-2 mt-3">
            <span className="small text-secondary">
              {description}
            </span>
            <span
              className="small fw-semibold text-nowrap"
              style={{ color: "#17365d" }}
            >
              View details →
            </span>
          </div>
        </div>
      </button>
    </div>
  );
}

export default function PlatformAdminDashboard() {
  const { user, signOut } = useAuth();

  const [activeTab, setActiveTab] = useState("overview");
  const [institutions, setInstitutions] = useState([]);
  const [users, setUsers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [institutionForm, setInstitutionForm] = useState(emptyInstitutionForm);
  const [adminForm, setAdminForm] = useState(emptyAdminForm);

  const [editingInstitution, setEditingInstitution] = useState(null);
  const [editingAdmin, setEditingAdmin] = useState(null);

  const [universitySearch, setUniversitySearch] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState("all");

  async function loadData(showLoader = true) {
    if (showLoader) setLoading(true);
    setError("");

    try {
      const [institutionResponse, userResponse] = await Promise.all([
        api.get("/institution-approvals/"),
        api.get("/users/"),
      ]);

      const institutionData = institutionResponse.data;
      const userData = userResponse.data;

      setInstitutions(
        Array.isArray(institutionData)
          ? institutionData
          : institutionData.results || []
      );

      setUsers(
        Array.isArray(userData)
          ? userData
          : userData.results || []
      );
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to load platform information.")
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function showMessage(text) {
    setMessage(text);
    setError("");
  }

  function clearMessages() {
    setMessage("");
    setError("");
  }

  function openOverviewSection(section, filter = "") {
    setActiveTab(section);
    setEditingInstitution(null);
    setEditingAdmin(null);
    setUniversitySearch(filter);
    clearMessages();
  }

  async function registerInstitution(event) {
    event.preventDefault();
    clearMessages();
    setSaving(true);

    try {
      await api.post("/institution-approvals/", {
        ...institutionForm,
        campuses: institutionForm.campuses
          .split(",")
          .map((campus) => campus.trim())
          .filter(Boolean),
      });

      setInstitutionForm(emptyInstitutionForm);
      showMessage("University registered successfully.");
      await loadData(false);
    } catch (err) {
      setError(
        getErrorMessage(err, "University registration failed.")
      );
    } finally {
      setSaving(false);
    }
  }

  async function updateApproval(id, action) {
    clearMessages();

    try {
      await api.post(`/institution-approvals/${id}/${action}/`);

      showMessage(
        action === "approve"
          ? "University approved successfully."
          : "University rejected successfully."
      );

      await loadData(false);
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to update university approval.")
      );
    }
  }

  function startInstitutionEdit(institution) {
    setEditingInstitution({
      id: institution.id,
      name: institution.name || "",
      code: institution.code || "",
      ownership: institution.ownership || "public",
      campuses: Array.isArray(institution.campuses)
        ? institution.campuses.join(", ")
        : "",
      assessment_fee: institution.assessment_fee ?? "6000",
    });

    clearMessages();
  }

  async function saveInstitutionEdit(event) {
    event.preventDefault();
    if (!editingInstitution) return;

    clearMessages();
    setSaving(true);

    try {
      const { id, ...form } = editingInstitution;

      await api.patch(`/institution-approvals/${id}/`, {
        ...form,
        campuses: form.campuses
          .split(",")
          .map((campus) => campus.trim())
          .filter(Boolean),
      });

      setEditingInstitution(null);
      showMessage("University details updated successfully.");
      await loadData(false);
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to update university details.")
      );
    } finally {
      setSaving(false);
    }
  }

  async function createUniversityAdmin(event) {
    event.preventDefault();
    clearMessages();
    setSaving(true);

    try {
      await api.post("/users/", {
        ...adminForm,
        role: "university_admin",
      });

      setAdminForm(emptyAdminForm);
      showMessage("University Administrator created successfully.");
      await loadData(false);
    } catch (err) {
      setError(
        getErrorMessage(err, "Account creation failed.")
      );
    } finally {
      setSaving(false);
    }
  }

  function startAdminEdit(admin) {
    setEditingAdmin({
      id: admin.id,
      username: admin.username || "",
      first_name: admin.first_name || "",
      last_name: admin.last_name || "",
      email: admin.email || "",
      phone_number: admin.phone_number || "",
      department: admin.department || "",
      campus: admin.campus || "",
      institution: admin.institution || "",
    });

    clearMessages();
  }

  async function saveAdminEdit(event) {
    event.preventDefault();
    if (!editingAdmin) return;

    clearMessages();
    setSaving(true);

    try {
      const { id, username, ...form } = editingAdmin;

      await api.patch(`/users/${id}/`, {
        ...form,
        institution: form.institution || null,
      });

      setEditingAdmin(null);
      showMessage("University Administrator updated successfully.");
      await loadData(false);
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to update administrator account.")
      );
    } finally {
      setSaving(false);
    }
  }

  const pending = institutions.filter(
    (item) => item.approval_status === "pending"
  ).length;

  const approved = institutions.filter(
    (item) => item.approval_status === "approved"
  ).length;

  const rejected = institutions.filter(
    (item) => item.approval_status === "rejected"
  ).length;

  const universityAdmins = users.filter(
    (item) => item.role === "university_admin"
  );

  const students = users.filter(
    (item) => item.role === "student"
  );

  const supervisors = users.filter(
    (item) => item.role === "supervisor"
  );

  const filteredInstitutions = useMemo(() => {
    const query = universitySearch.toLowerCase().trim();

    return institutions.filter((item) =>
      [
        item.name,
        item.code,
        item.ownership,
        item.approval_status,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [institutions, universitySearch]);

  const filteredUsers = useMemo(() => {
    const query = userSearch.toLowerCase().trim();

    return users.filter((account) => {
      const matchesRole =
        userRoleFilter === "all" || account.role === userRoleFilter;

      const searchableText = [
        account.username,
        account.first_name,
        account.last_name,
        account.email,
        account.institution_name,
        account.role,
      ]
        .join(" ")
        .toLowerCase();

      return matchesRole && searchableText.includes(query);
    });
  }, [users, userSearch, userRoleFilter]);

  const tabs = [
    ["overview", "Overview"],
    ["universities", "Universities"],
    ["register", "Register University"],
    ["administrators", "Administrators"],
    ["users", "All Users"],
  ];

  if (loading) {
    return (
      <div className="container py-5">
        <p className="text-secondary">Loading platform dashboard...</p>
      </div>
    );
  }

  return (
    <div className="container-fluid py-4 px-3 px-md-4">
      <header className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <p className="text-uppercase small fw-semibold text-secondary mb-1">
            ARMS / Platform Management
          </p>
          <h2 className="fw-bold mb-1">Platform Administration</h2>

          <p className="text-secondary mb-1">
            Username: <strong>{user?.username || "floridah"}</strong>
          </p>

          <p className="text-secondary mb-1">
            Full Name: <strong>
              {getFullName(user || {}) === "Name not provided"
                ? "FLORIDAH CHEPKIRUI"
                : getFullName(user)}
            </strong>
          </p>

          <p className="text-secondary mb-0">
            Role: Platform Administrator. Manage universities and platform accounts.
          </p>
        </div>

        <button className="btn btn-outline-danger" onClick={signOut}>
          Sign out
        </button>
      </header>

      <nav className="d-flex flex-wrap gap-2 mb-4">
        {tabs.map(([value, label]) => (
          <button
            key={value}
            type="button"
            className={`btn ${
              activeTab === value
                ? "btn-primary"
                : "btn-outline-secondary"
            }`}
            onClick={() => {
              setActiveTab(value);
              setEditingInstitution(null);
              setEditingAdmin(null);
              clearMessages();
            }}
          >
            {label}
          </button>
        ))}
      </nav>

      {message && (
        <div className="alert alert-success" role="status">
          {message}
        </div>
      )}

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {activeTab === "overview" && (
        <>
          <h4 className="fw-semibold mb-3">Platform Overview</h4>

          <div className="row g-3 mb-4">
            <OverviewCard
              label="Total Universities"
              value={institutions.length}
              description="Universities registered on the platform"
              accent="#17365d"
              onClick={() => openOverviewSection("universities")}
            />

            <OverviewCard
              label="Pending Applications"
              value={pending}
              description="Applications awaiting review"
              accent="#d6a63c"
              onClick={() => openOverviewSection("universities", "pending")}
            />

            <OverviewCard
              label="Approved Universities"
              value={approved}
              description="Universities approved for access"
              accent="#198754"
              onClick={() => openOverviewSection("universities", "approved")}
            />

            <OverviewCard
              label="Rejected Applications"
              value={rejected}
              description="Applications that were rejected"
              accent="#c0392b"
              onClick={() => openOverviewSection("universities", "rejected")}
            />

            <OverviewCard
              label="University Administrators"
              value={universityAdmins.length}
              description="University administrator accounts"
              accent="#315b85"
              onClick={() => openOverviewSection("administrators")}
            />

            <OverviewCard
              label="Total User Accounts"
              value={users.length}
              description="All registered platform users"
              accent="#b38b35"
              onClick={() => {
                setActiveTab("users");
                setUserSearch("");
                setUserRoleFilter("all");
                setEditingInstitution(null);
                setEditingAdmin(null);
                clearMessages();
              }}
            />
          </div>

          <div className="card border-0 shadow-sm">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                <h5 className="fw-semibold mb-0">
                  Recent University Applications
                </h5>
                <button
                  className="btn btn-sm btn-outline-primary"
                  onClick={() => setActiveTab("universities")}
                >
                  View all universities
                </button>
              </div>

              {institutions.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="d-flex justify-content-between align-items-center border-bottom py-3 gap-3"
                >
                  <div>
                    <strong>{item.name}</strong>
                    <div className="small text-secondary">
                      {item.code}
                    </div>
                  </div>
                  <StatusBadge status={item.approval_status} />
                </div>
              ))}

              {institutions.length === 0 && (
                <p className="text-secondary mb-0">
                  No universities found.
                </p>
              )}
            </div>
          </div>
        </>
      )}

      {activeTab === "universities" && (
        <>
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-3">
            <div>
              <h4 className="fw-semibold mb-1">University Management</h4>
              <p className="text-secondary mb-0">
                Review, approve and update university records.
              </p>
            </div>

            <button
              className="btn btn-outline-primary"
              onClick={() => loadData()}
            >
              Refresh
            </button>
          </div>

          {editingInstitution && (
            <div className="card border-0 shadow-sm mb-4">
              <div className="card-body">
                <h5 className="fw-semibold mb-3">Edit University</h5>

                <form onSubmit={saveInstitutionEdit}>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label">University Name</label>
                      <input
                        className="form-control"
                        required
                        value={editingInstitution.name}
                        onChange={(e) =>
                          setEditingInstitution({
                            ...editingInstitution,
                            name: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">University Code</label>
                      <input
                        className="form-control"
                        required
                        value={editingInstitution.code}
                        onChange={(e) =>
                          setEditingInstitution({
                            ...editingInstitution,
                            code: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">Ownership</label>
                      <select
                        className="form-select"
                        value={editingInstitution.ownership}
                        onChange={(e) =>
                          setEditingInstitution({
                            ...editingInstitution,
                            ownership: e.target.value,
                          })
                        }
                      >
                        <option value="public">Public</option>
                        <option value="private">Private</option>
                      </select>
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">
                        Assessment Fee (KSh)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        className="form-control"
                        required
                        value={editingInstitution.assessment_fee}
                        onChange={(e) =>
                          setEditingInstitution({
                            ...editingInstitution,
                            assessment_fee: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="col-12">
                      <label className="form-label">
                        Campuses (separate with commas)
                      </label>
                      <textarea
                        className="form-control"
                        rows="3"
                        value={editingInstitution.campuses}
                        onChange={(e) =>
                          setEditingInstitution({
                            ...editingInstitution,
                            campuses: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="d-flex gap-2 mt-4">
                    <button
                      className="btn btn-primary"
                      type="submit"
                      disabled={saving}
                    >
                      {saving ? "Saving..." : "Save Changes"}
                    </button>

                    <button
                      className="btn btn-outline-secondary"
                      type="button"
                      onClick={() => setEditingInstitution(null)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          <div className="card border-0 shadow-sm">
            <div className="card-body">
              <div className="row g-3 mb-3">
                <div className="col-md-8">
                  <input
                    className="form-control"
                    placeholder="Search by university name, code or status..."
                    value={universitySearch}
                    onChange={(e) => setUniversitySearch(e.target.value)}
                  />
                </div>

                <div className="col-md-4">
                  <div className="text-secondary small py-2">
                    {filteredInstitutions.length} universities found
                  </div>
                </div>
              </div>

              <div className="table-responsive">
                <table className="table table-hover align-middle">
                  <thead>
                    <tr>
                      <th>University</th>
                      <th>Code</th>
                      <th>Ownership</th>
                      <th>Assessment Fee</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredInstitutions.map((item) => (
                      <tr key={item.id}>
                        <td className="fw-semibold">{item.name}</td>
                        <td>{item.code}</td>
                        <td className="text-capitalize">{item.ownership}</td>
                        <td>
                          KSh {Number(item.assessment_fee).toLocaleString()}
                        </td>
                        <td>
                          <StatusBadge status={item.approval_status} />
                        </td>
                        <td>
                          <div className="d-flex flex-wrap gap-1">
                            <button
                              className="btn btn-sm btn-outline-primary"
                              onClick={() => startInstitutionEdit(item)}
                            >
                              Edit
                            </button>

                            {item.approval_status !== "approved" && (
                              <button
                                className="btn btn-sm btn-success"
                                onClick={() =>
                                  updateApproval(item.id, "approve")
                                }
                              >
                                Approve
                              </button>
                            )}

                            {item.approval_status !== "rejected" && (
                              <button
                                className="btn btn-sm btn-outline-danger"
                                onClick={() =>
                                  updateApproval(item.id, "reject")
                                }
                              >
                                Reject
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}

                    {filteredInstitutions.length === 0 && (
                      <tr>
                        <td colSpan="6" className="text-center py-4 text-secondary">
                          No matching universities found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}

      {activeTab === "register" && (
        <div className="card border-0 shadow-sm">
          <div className="card-body">
            <h4 className="fw-semibold mb-1">Register University</h4>
            <p className="text-secondary mb-4">
              Add a university to the ARMS platform.
            </p>

            <form onSubmit={registerInstitution}>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">University Name</label>
                  <input
                    className="form-control"
                    required
                    value={institutionForm.name}
                    onChange={(e) =>
                      setInstitutionForm({
                        ...institutionForm,
                        name: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label">University Code</label>
                  <input
                    className="form-control"
                    required
                    value={institutionForm.code}
                    onChange={(e) =>
                      setInstitutionForm({
                        ...institutionForm,
                        code: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label">Ownership</label>
                  <select
                    className="form-select"
                    value={institutionForm.ownership}
                    onChange={(e) =>
                      setInstitutionForm({
                        ...institutionForm,
                        ownership: e.target.value,
                      })
                    }
                  >
                    <option value="public">Public</option>
                    <option value="private">Private</option>
                  </select>
                </div>

                <div className="col-md-6">
                  <label className="form-label">Assessment Fee (KSh)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className="form-control"
                    required
                    value={institutionForm.assessment_fee}
                    onChange={(e) =>
                      setInstitutionForm({
                        ...institutionForm,
                        assessment_fee: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="col-12">
                  <label className="form-label">
                    Campuses (separate with commas)
                  </label>
                  <textarea
                    className="form-control"
                    rows="3"
                    value={institutionForm.campuses}
                    onChange={(e) =>
                      setInstitutionForm({
                        ...institutionForm,
                        campuses: e.target.value,
                      })
                    }
                    placeholder="Main Campus, Town Campus"
                  />
                </div>
              </div>

              <button
                className="btn btn-primary mt-4"
                type="submit"
                disabled={saving}
              >
                {saving ? "Registering..." : "Register University"}
              </button>
            </form>
          </div>
        </div>
      )}

      {activeTab === "administrators" && (
        <>
          {editingAdmin && (
            <div className="card border-0 shadow-sm mb-4">
              <div className="card-body">
                <h5 className="fw-semibold mb-3">
                  Edit University Administrator
                </h5>

                <form onSubmit={saveAdminEdit}>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label">Username</label>
                      <input
                        className="form-control"
                        value={editingAdmin.username}
                        disabled
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">First Name</label>
                      <input
                        className="form-control"
                        required
                        value={editingAdmin.first_name}
                        onChange={(e) =>
                          setEditingAdmin({
                            ...editingAdmin,
                            first_name: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">Last Name</label>
                      <input
                        className="form-control"
                        required
                        value={editingAdmin.last_name}
                        onChange={(e) =>
                          setEditingAdmin({
                            ...editingAdmin,
                            last_name: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">Email Address</label>
                      <input
                        type="email"
                        className="form-control"
                        required
                        value={editingAdmin.email}
                        onChange={(e) =>
                          setEditingAdmin({
                            ...editingAdmin,
                            email: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">Phone Number</label>
                      <input
                        className="form-control"
                        value={editingAdmin.phone_number}
                        onChange={(e) =>
                          setEditingAdmin({
                            ...editingAdmin,
                            phone_number: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">Department</label>
                      <input
                        className="form-control"
                        value={editingAdmin.department}
                        onChange={(e) =>
                          setEditingAdmin({
                            ...editingAdmin,
                            department: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">Campus</label>
                      <input
                        className="form-control"
                        value={editingAdmin.campus}
                        onChange={(e) =>
                          setEditingAdmin({
                            ...editingAdmin,
                            campus: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">University</label>
                      <select
                        className="form-select"
                        required
                        value={editingAdmin.institution}
                        onChange={(e) =>
                          setEditingAdmin({
                            ...editingAdmin,
                            institution: e.target.value,
                          })
                        }
                      >
                        <option value="">Select university</option>
                        {institutions
                          .filter(
                            (item) =>
                              item.approval_status === "approved" &&
                              item.is_active
                          )
                          .map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name}
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>

                  <div className="d-flex gap-2 mt-4">
                    <button
                      className="btn btn-primary"
                      type="submit"
                      disabled={saving}
                    >
                      {saving ? "Saving..." : "Save Changes"}
                    </button>

                    <button
                      className="btn btn-outline-secondary"
                      type="button"
                      onClick={() => setEditingAdmin(null)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          <div className="row g-4">
            <div className="col-xl-7">
              <div className="card border-0 shadow-sm">
                <div className="card-body">
                  <h4 className="fw-semibold mb-1">
                    Create University Administrator
                  </h4>
                  <p className="text-secondary mb-4">
                    Create an administrator account linked to an approved university.
                  </p>

                  <form onSubmit={createUniversityAdmin}>
                    <div className="row g-3">
                      {[
                        ["username", "Username"],
                        ["first_name", "First Name"],
                        ["last_name", "Last Name"],
                        ["email", "Email Address"],
                        ["phone_number", "Phone Number"],
                        ["department", "Department"],
                        ["campus", "Campus"],
                      ].map(([field, label]) => (
                        <div className="col-md-6" key={field}>
                          <label className="form-label">{label}</label>
                          <input
                            className="form-control"
                            type={field === "email" ? "email" : "text"}
                            required={["username", "first_name", "last_name", "email"].includes(field)}
                            value={adminForm[field]}
                            onChange={(e) =>
                              setAdminForm({
                                ...adminForm,
                                [field]: e.target.value,
                              })
                            }
                          />
                        </div>
                      ))}

                      <div className="col-md-6">
                        <label className="form-label">Password</label>
                        <input
                          type="password"
                          className="form-control"
                          minLength="8"
                          required
                          value={adminForm.password}
                          onChange={(e) =>
                            setAdminForm({
                              ...adminForm,
                              password: e.target.value,
                            })
                          }
                        />
                      </div>

                      <div className="col-md-6">
                        <label className="form-label">University</label>
                        <select
                          className="form-select"
                          required
                          value={adminForm.institution}
                          onChange={(e) =>
                            setAdminForm({
                              ...adminForm,
                              institution: e.target.value,
                            })
                          }
                        >
                          <option value="">Select university</option>
                          {institutions
                            .filter(
                              (item) =>
                                item.approval_status === "approved" &&
                                item.is_active
                            )
                            .map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.name}
                              </option>
                            ))}
                        </select>
                      </div>
                    </div>

                    <button
                      className="btn btn-primary mt-4"
                      type="submit"
                      disabled={saving}
                    >
                      {saving ? "Creating..." : "Create Administrator"}
                    </button>
                  </form>
                </div>
              </div>
            </div>

            <div className="col-xl-5">
              <div className="card border-0 shadow-sm">
                <div className="card-body">
                  <h5 className="fw-semibold mb-3">
                    Existing University Administrators
                  </h5>

                  {universityAdmins.map((admin) => (
                    <div
                      key={admin.id}
                      className="border-bottom py-3"
                    >
                      <div className="d-flex justify-content-between align-items-start gap-2">
                        <div>
                          <strong>{getFullName(admin)}</strong>
                          <div className="small text-secondary">
                            Username: {admin.username}
                          </div>
                          <div className="small text-secondary">
                            {admin.email}
                          </div>
                          <div className="small text-secondary">
                            {admin.institution_name || "Institution not assigned"}
                          </div>
                        </div>

                        <button
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => startAdminEdit(admin)}
                        >
                          Edit
                        </button>
                      </div>
                    </div>
                  ))}

                  {universityAdmins.length === 0 && (
                    <p className="text-secondary mb-0">
                      No University Administrators found.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {activeTab === "users" && (
        <div className="card border-0 shadow-sm">
          <div className="card-body">
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-3">
              <div>
                <h4 className="fw-semibold mb-1">All Platform Users</h4>
                <p className="text-secondary mb-0">
                  Search and review accounts across the platform.
                </p>
              </div>

              <button
                className="btn btn-outline-primary"
                onClick={() => loadData()}
              >
                Refresh
              </button>
            </div>

            <div className="d-flex flex-wrap gap-3 mb-3 text-secondary small">
              <span>Students: {students.length}</span>
              <span>Supervisors: {supervisors.length}</span>
              <span>University Administrators: {universityAdmins.length}</span>
            </div>

            <div className="row g-3 mb-3">
              <div className="col-md-8">
                <input
                  className="form-control"
                  placeholder="Search username, name, email or university..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                />
              </div>

              <div className="col-md-4">
                <select
                  className="form-select"
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                >
                  <option value="all">All roles</option>
                  <option value="student">Students</option>
                  <option value="supervisor">Supervisors</option>
                  <option value="university_admin">University Administrators</option>
                  <option value="platform_admin">Platform Administrators</option>
                </select>
              </div>
            </div>

            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>Username</th>
                    <th>Full Name</th>
                    <th>Email Address</th>
                    <th>Role</th>
                    <th>University</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredUsers.map((account) => (
                    <tr key={account.id}>
                      <td className="fw-semibold">{account.username}</td>
                      <td>{getFullName(account)}</td>
                      <td>{account.email || "Not provided"}</td>
                      <td>
                        <span className="text-capitalize">
                          {account.role?.replaceAll("_", " ")}
                        </span>
                      </td>
                      <td>
                        {account.institution_name || "Not assigned"}
                      </td>
                    </tr>
                  ))}

                  {filteredUsers.length === 0 && (
                    <tr>
                      <td colSpan="5" className="text-center py-4 text-secondary">
                        No matching accounts found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
