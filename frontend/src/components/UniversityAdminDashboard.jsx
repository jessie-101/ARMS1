
import { useEffect, useMemo, useState } from "react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import StudentSupervisorAssignment from "./StudentSupervisorAssignment";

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

function getList(response) {
  const data = response.data;
  return Array.isArray(data) ? data : data.results || [];
}

const emptyForm = {
  username: "",
  first_name: "",
  last_name: "",
  email: "",
  password: "",
  phone_number: "",
  department: "",
  campus: "",
};

export default function UniversityAdminDashboard() {
  const { user, signOut } = useAuth();

  const [activeTab, setActiveTab] = useState("overview");
  const [supervisors, setSupervisors] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const [supervisorResponse, studentResponse] = await Promise.all([
        api.get("/users/?role=supervisor"),
        api.get("/users/?role=student"),
      ]);

      setSupervisors(getList(supervisorResponse));
      setStudents(getList(studentResponse));
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load university accounts."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function changeTab(tab) {
    setActiveTab(tab);
    setSearch("");
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
  }

  function changeField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function openAddForm() {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(true);
    setError("");
    setSuccess("");
  }

  function openEditForm(supervisor) {
    setForm({
      username: supervisor.username || "",
      first_name: supervisor.first_name || "",
      last_name: supervisor.last_name || "",
      email: supervisor.email || "",
      password: "",
      phone_number: supervisor.phone_number || "",
      department: supervisor.department || "",
      campus: supervisor.campus || "",
    });

    setEditingId(supervisor.id);
    setShowForm(true);
    setError("");
    setSuccess("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      if (editingId) {
        const payload = {
          first_name: form.first_name,
          last_name: form.last_name,
          email: form.email,
          phone_number: form.phone_number,
          department: form.department,
          campus: form.campus,
        };

        await api.patch(`/users/${editingId}/`, payload);
        setSuccess("Supervisor details updated successfully.");
      } else {
        const payload = {
          ...form,
          role: "supervisor",
        };

        await api.post("/users/", payload);
        setSuccess("Supervisor account created successfully.");
      }

      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);
      await loadData();
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          editingId
            ? "Unable to update supervisor."
            : "Unable to create supervisor."
        )
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteSupervisor(supervisor) {
    const confirmed = window.confirm(
      `Delete the supervisor account for ${getFullName(supervisor)}?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await api.delete(`/users/${supervisor.id}/`);
      setSuccess("Supervisor account deleted successfully.");
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, "Unable to delete supervisor."));
    }
  }

  const filteredSupervisors = useMemo(() => {
    const term = search.toLowerCase();

    return supervisors.filter((item) =>
      [
        item.username,
        item.first_name,
        item.last_name,
        item.email,
        item.department,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term)
    );
  }, [supervisors, search]);

  const filteredStudents = useMemo(() => {
    const term = search.toLowerCase();

    return students.filter((item) =>
      [
        item.username,
        item.first_name,
        item.last_name,
        item.email,
        item.registration_number,
        item.course,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term)
    );
  }, [students, search]);

  const allAccounts = useMemo(
    () => [
      ...students.map((item) => ({ ...item, accountRole: "Student" })),
      ...supervisors.map((item) => ({ ...item, accountRole: "Supervisor" })),
    ],
    [students, supervisors]
  );

  const filteredAccounts = useMemo(() => {
    const term = search.toLowerCase();

    return allAccounts.filter((item) =>
      [
        item.username,
        item.first_name,
        item.last_name,
        item.email,
        item.registration_number,
        item.course,
        item.accountRole,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term)
    );
  }, [allAccounts, search]);

  function TabButton({ id, children }) {
    return (
      <button
        type="button"
        className={`btn me-2 mb-2 ${
          activeTab === id ? "btn-primary" : "btn-outline-secondary"
        }`}
        onClick={() => changeTab(id)}
      >
        {children}
      </button>
    );
  }

   function OverviewCard({ title, count, description, onClick }) {
    return (
      <div
        className="card shadow-sm border-0 h-100"
        role="button"
        tabIndex={0}
        onClick={onClick}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onClick();
          }
        }}
        style={{
          cursor: "pointer",
          transition: "all 0.2s ease",
          userSelect: "none",
          position: "relative",
          zIndex: 2,
        }}
        onMouseEnter={(event) => {
          event.currentTarget.style.transform = "translateY(-3px)";
          event.currentTarget.style.boxShadow =
            "0 0.5rem 1rem rgba(0, 0, 0, 0.12)";
        }}
        onMouseLeave={(event) => {
          event.currentTarget.style.transform = "translateY(0)";
          event.currentTarget.style.boxShadow = "";
        }}
      >
        <div className="card-body">
          <div className="text-muted mb-2">{title}</div>
          <div className="fw-bold fs-2">{count}</div>
          <div className="text-primary small mt-2">
            {description} →
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="container-fluid py-4 px-3 px-md-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">University Administration</h2>
          <p className="text-muted mb-0">
            {user?.institution_name || "University"} management dashboard
          </p>
        </div>

        <div className="d-flex align-items-center gap-3 mt-3 mt-md-0">
          <div className="text-end">
            <div className="fw-semibold">{getFullName(user || {})}</div>
            <small className="text-muted">
              {user?.username || "University Administrator"}
            </small>
          </div>

          <button className="btn btn-outline-danger" onClick={signOut}>
            Sign out
          </button>
        </div>
      </div>

      <div className="mb-4">
        <TabButton id="overview">Overview</TabButton>
        <TabButton id="supervisors">Supervisors</TabButton>
        <TabButton id="students">Students</TabButton>
        <TabButton id="accounts">All Accounts</TabButton>
        <TabButton id="assignment">Supervisor Assignment</TabButton>
        <TabButton id="profile">Profile</TabButton>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="alert alert-success" role="alert">
          {success}
        </div>
      )}

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status" />
          <p className="text-muted mt-2">
            Loading university information...
          </p>
        </div>
      ) : (
        <>
          {activeTab === "overview" && (
            <>
              <div className="mb-4">
                <h4 className="fw-bold">Dashboard Overview</h4>
                <p className="text-muted">
                  Monitor students and supervisors registered under your university.
                </p>
              </div>

              <div className="row g-3 mb-4">
                <div className="col-md-4">
                  <OverviewCard
                    title="Registered Students"
                    count={students.length}
                    description="View registered students"
                    onClick={() => changeTab("students")}
                  />
                </div>

                <div className="col-md-4">
                  <OverviewCard
                    title="Supervisors"
                    count={supervisors.length}
                    description="View registered supervisors"
                    onClick={() => changeTab("supervisors")}
                  />
                </div>

                <div className="col-md-4">
                  <OverviewCard
                    title="Total Accounts"
                    count={allAccounts.length}
                    description="View all university accounts"
                    onClick={() => changeTab("accounts")}
                  />
                </div>
              </div>

              <div className="card border-0 shadow-sm">
                <div className="card-body">
                  <h5 className="fw-bold">University Information</h5>
                  <p className="mb-1">
                    <strong>Institution:</strong>{" "}
                    {user?.institution_name || "Not available"}
                  </p>
                  <p className="mb-0">
                    <strong>Administrator:</strong> {getFullName(user || {})}
                  </p>
                </div>
              </div>
            </>
          )}

          {activeTab === "supervisors" && (
            <>
              <div className="d-flex flex-wrap justify-content-between align-items-center mb-3">
                <div>
                  <h4 className="fw-bold mb-1">Supervisor Management</h4>
                  <p className="text-muted mb-0">
                    Register and manage supervisors in your university.
                  </p>
                </div>

                <button className="btn btn-primary mt-2" onClick={openAddForm}>
                  Add Supervisor
                </button>
              </div>

              {showForm && (
                <div className="card border-0 shadow-sm mb-4">
                  <div className="card-body">
                    <h5 className="fw-bold mb-3">
                      {editingId ? "Edit Supervisor" : "Register Supervisor"}
                    </h5>

                    <form onSubmit={handleSubmit}>
                      <div className="row g-3">
                        {!editingId && (
                          <div className="col-md-6">
                            <label className="form-label">Username *</label>
                            <input
                              className="form-control"
                              name="username"
                              value={form.username}
                              onChange={changeField}
                              required
                            />
                          </div>
                        )}

                        <div className="col-md-6">
                          <label className="form-label">First Name *</label>
                          <input
                            className="form-control"
                            name="first_name"
                            value={form.first_name}
                            onChange={changeField}
                            required
                          />
                        </div>

                        <div className="col-md-6">
                          <label className="form-label">Last Name *</label>
                          <input
                            className="form-control"
                            name="last_name"
                            value={form.last_name}
                            onChange={changeField}
                            required
                          />
                        </div>

                        <div className="col-md-6">
                          <label className="form-label">Email *</label>
                          <input
                            type="email"
                            className="form-control"
                            name="email"
                            value={form.email}
                            onChange={changeField}
                            required
                          />
                        </div>

                        {!editingId && (
                          <div className="col-md-6">
                            <label className="form-label">Password *</label>
                            <input
                              type="password"
                              className="form-control"
                              name="password"
                              value={form.password}
                              onChange={changeField}
                              minLength={8}
                              required
                            />
                            <small className="text-muted">
                              At least 8 characters.
                            </small>
                          </div>
                        )}

                        <div className="col-md-6">
                          <label className="form-label">Phone Number</label>
                          <input
                            className="form-control"
                            name="phone_number"
                            value={form.phone_number}
                            onChange={changeField}
                          />
                        </div>

                        <div className="col-md-6">
                          <label className="form-label">Department</label>
                          <input
                            className="form-control"
                            name="department"
                            value={form.department}
                            onChange={changeField}
                          />
                        </div>

                        <div className="col-md-6">
                          <label className="form-label">Campus</label>
                          <input
                            className="form-control"
                            name="campus"
                            value={form.campus}
                            onChange={changeField}
                          />
                        </div>
                      </div>

                      <div className="d-flex gap-2 mt-4">
                        <button
                          type="submit"
                          className="btn btn-primary"
                          disabled={saving}
                        >
                          {saving
                            ? "Saving..."
                            : editingId
                              ? "Save Changes"
                              : "Create Supervisor"}
                        </button>

                        <button
                          type="button"
                          className="btn btn-outline-secondary"
                          onClick={() => {
                            setShowForm(false);
                            setEditingId(null);
                            setForm(emptyForm);
                          }}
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
                  <div className="d-flex flex-wrap justify-content-between align-items-center mb-3">
                    <h5 className="fw-bold mb-2">
                      Registered Supervisors ({supervisors.length})
                    </h5>

                    <input
                      className="form-control"
                      style={{ maxWidth: "300px" }}
                      placeholder="Search supervisors..."
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                    />
                  </div>

                  <div className="table-responsive">
                    <table className="table table-hover align-middle">
                      <thead>
                        <tr>
                          <th>Username</th>
                          <th>Full Name</th>
                          <th>Email</th>
                          <th>Phone</th>
                          <th>Department</th>
                          <th>Campus</th>
                          <th>Actions</th>
                        </tr>
                      </thead>

                      <tbody>
                        {filteredSupervisors.map((item) => (
                          <tr key={item.id}>
                            <td>{item.username}</td>
                            <td>{getFullName(item)}</td>
                            <td>{item.email || "-"}</td>
                            <td>{item.phone_number || "-"}</td>
                            <td>{item.department || "-"}</td>
                            <td>{item.campus || "-"}</td>
                            <td>
                              <div className="d-flex gap-2">
                                <button
                                  className="btn btn-sm btn-outline-primary"
                                  onClick={() => openEditForm(item)}
                                >
                                  Edit
                                </button>

                                <button
                                  className="btn btn-sm btn-outline-danger"
                                  onClick={() => deleteSupervisor(item)}
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}

                        {filteredSupervisors.length === 0 && (
                          <tr>
                            <td colSpan="7" className="text-center text-muted py-4">
                              No supervisors found.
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

          {activeTab === "students" && (
            <>
              <div className="mb-3">
                <h4 className="fw-bold mb-1">Registered Students</h4>
                <p className="text-muted">
                  View students registered under your university.
                </p>
              </div>

              <div className="card border-0 shadow-sm">
                <div className="card-body">
                  <div className="d-flex flex-wrap justify-content-between align-items-center mb-3">
                    <h5 className="fw-bold mb-2">
                      Students ({students.length})
                    </h5>

                    <input
                      className="form-control"
                      style={{ maxWidth: "300px" }}
                      placeholder="Search students..."
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                    />
                  </div>

                  <div className="table-responsive">
                    <table className="table table-hover align-middle">
                      <thead>
                        <tr>
                          <th>Registration Number</th>
                          <th>Full Name</th>
                          <th>Email</th>
                          <th>Course</th>
                          <th>Campus</th>
                        </tr>
                      </thead>

                      <tbody>
                        {filteredStudents.map((item) => (
                          <tr key={item.id}>
                            <td>{item.registration_number || item.username}</td>
                            <td>{getFullName(item)}</td>
                            <td>{item.email || "-"}</td>
                            <td>{item.course || "-"}</td>
                            <td>{item.campus || "-"}</td>
                          </tr>
                        ))}

                        {filteredStudents.length === 0 && (
                          <tr>
                            <td colSpan="5" className="text-center text-muted py-4">
                              No students found.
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

          {activeTab === "accounts" && (
            <>
              <div className="mb-3">
                <h4 className="fw-bold mb-1">All University Accounts</h4>
                <p className="text-muted">
                  View students and supervisors registered under your university.
                </p>
              </div>

              <div className="card border-0 shadow-sm">
                <div className="card-body">
                  <div className="d-flex flex-wrap justify-content-between align-items-center mb-3">
                    <h5 className="fw-bold mb-2">
                      Total Accounts ({allAccounts.length})
                    </h5>

                    <input
                      className="form-control"
                      style={{ maxWidth: "300px" }}
                      placeholder="Search all accounts..."
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                    />
                  </div>

                  <div className="table-responsive">
                    <table className="table table-hover align-middle">
                      <thead>
                        <tr>
                          <th>Username</th>
                          <th>Full Name</th>
                          <th>Account Type</th>
                          <th>Registration Number</th>
                          <th>Email</th>
                        </tr>
                      </thead>

                      <tbody>
                        {filteredAccounts.map((item) => (
                          <tr key={`${item.accountRole}-${item.id}`}>
                            <td>{item.username || "-"}</td>
                            <td>{getFullName(item)}</td>
                            <td>{item.accountRole}</td>
                            <td>{item.registration_number || "-"}</td>
                            <td>{item.email || "-"}</td>
                          </tr>
                        ))}

                        {filteredAccounts.length === 0 && (
                          <tr>
                            <td colSpan="5" className="text-center text-muted py-4">
                              No accounts found.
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

          {activeTab === "assignment" && (
            <StudentSupervisorAssignment
              students={students}
              supervisors={supervisors}
            />
          )}

          {activeTab === "profile" && (
            <div className="card border-0 shadow-sm">
              <div className="card-body">
                <h4 className="fw-bold mb-4">Administrator Profile</h4>

                <div className="row g-3">
                  <div className="col-md-6">
                    <small className="text-muted">Full Name</small>
                    <p className="fw-semibold">{getFullName(user || {})}</p>
                  </div>

                  <div className="col-md-6">
                    <small className="text-muted">Username</small>
                    <p className="fw-semibold">{user?.username || "-"}</p>
                  </div>

                  <div className="col-md-6">
                    <small className="text-muted">Email</small>
                    <p className="fw-semibold">{user?.email || "-"}</p>
                  </div>

                  <div className="col-md-6">
                    <small className="text-muted">Phone Number</small>
                    <p className="fw-semibold">{user?.phone_number || "-"}</p>
                  </div>

                  <div className="col-md-6">
                    <small className="text-muted">Institution</small>
                    <p className="fw-semibold">
                      {user?.institution_name || "-"}
                    </p>
                  </div>

                  <div className="col-md-6">
                    <small className="text-muted">Department</small>
                    <p className="fw-semibold">{user?.department || "-"}</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      <div className="mt-4 text-end">
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm"
          onClick={loadData}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "Refresh Info"}
        </button>
      </div>
    </div>
  );
}
