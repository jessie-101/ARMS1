
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Link,
  useNavigate,
} from "react-router-dom";

import { AuthProvider, useAuth } from "./context/AuthContext";
import { useEffect, useState } from "react";
import api, { register } from "./services/api";
import ReportsSection from "./components/ReportsSection";
import NotificationsSection from "./components/NotificationsSection";
import EvaluationsSection from "./components/EvaluationsSection";
import PlatformAdminDashboard from "./components/PlatformAdminDashboard";
import UniversityAdminDashboard from "./components/UniversityAdminDashboard";
import SupervisorDashboard from "./components/SupervisorDashboard";
import ForgotPassword from "./components/ForgotPassword";
import ResetPassword from "./components/ResetPassword";

/* =====================================================
   INSTITUTION SELECTION
===================================================== */

function InstitutionSelect() {
  const [institutions, setInstitutions] = useState([]);
  const [selected, setSelected] = useState(
    localStorage.getItem("arms_institution") || "",
  );
  const [campus, setCampus] = useState(
    localStorage.getItem("arms_campus") || "",
  );
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  const nav = useNavigate();

  useEffect(() => {
    api
      .get("/institutions/")
      .then((response) => setInstitutions(response.data))
      .catch(() => setError("Unable to load approved universities."));
  }, []);

  const current = institutions.find(
    (institution) => String(institution.id) === String(selected),
  );

  const filtered = institutions.filter(
    (institution) =>
      (category === "all" || institution.ownership === category) &&
      institution.name.toLowerCase().includes(search.toLowerCase()),
  );

  function proceed() {
    if (!selected) {
      setError("Please select your university.");
      return;
    }

    if (current?.campuses?.length && !campus) {
      setError("Please select your campus.");
      return;
    }

    localStorage.setItem("arms_institution", selected);
    localStorage.setItem("arms_campus", campus);

    nav("/login");
  }

  return (
    <div className="landing-wrap">
      <div className="card landing-card">
        <div className="brand-mark">ARMS</div>

        <p className="eyebrow">ATTACHMENT RECORD MANAGEMENT SYSTEM</p>

        <h1>Welcome to ARMS</h1>

        <p className="text-secondary">
          Select your university to access its attachment portal.
        </p>

        {error && <div className="alert alert-warning">{error}</div>}

        <label className="form-label mt-3">University type</label>

        <select
          className="form-select"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="all">All universities</option>
          <option value="public">Public universities</option>
          <option value="private">Private universities</option>
        </select>

        <label className="form-label mt-3">Search university</label>

        <input
          className="form-control"
          placeholder="Enter university name"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <label className="form-label mt-3">Select university</label>

        <select
          className="form-select"
          value={selected}
          onChange={(e) => {
            setSelected(e.target.value);
            setCampus("");
            setError("");
          }}
        >
          <option value="">Select university</option>

          {filtered.map((institution) => (
            <option key={institution.id} value={institution.id}>
              {institution.name}
            </option>
          ))}
        </select>

        {current?.campuses?.length > 0 && (
          <>
            <label className="form-label mt-3">Campus</label>

            <select
              className="form-select"
              value={campus}
              onChange={(e) => setCampus(e.target.value)}
            >
              <option value="">Select campus</option>

              {current.campuses.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </>
        )}

        <button className="btn btn-primary w-100 mt-4" onClick={proceed}>
          Continue
        </button>

        <div className="text-center mt-3">
          <Link to="/register">New student? Create an account</Link>
        </div>
      </div>
    </div>
  );
}

/* =====================================================
   LOGIN
===================================================== */
function Login() {
  const { signIn, user } = useAuth();
  const nav = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    setError("");

    try {
      await signIn(username, password);
      nav("/dashboard");
    } catch (err) {
      setError(
        err.message || "Login failed. Check your username and password."
      );
    }
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="auth-wrap">
      <form className="card auth-card" onSubmit={submit}>
        <h2 className="mt-3">ARMS Sign in</h2>

        <p className="text-secondary">
          Sign in to your Attachment Record Management System account.
        </p>

        {error && <div className="alert alert-danger">{error}</div>}

        <label className="form-label">Username</label>
        <input
          className="form-control mb-3"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
          required
        />

        <label className="form-label">Password</label>
        <div className="position-relative">
          <input
            type={showPassword ? "text" : "password"}
            className="form-control"
            style={{ paddingRight: "48px" }}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
          <button
            type="button"
            className="btn btn-link text-secondary position-absolute top-50 end-0 translate-middle-y"
            style={{ textDecoration: "none", padding: "8px 12px" }}
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            title={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M3 3L21 21M10.6 10.6a2 2 0 002.8 2.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                <path d="M9.9 5.2A10.8 10.8 0 0112 5c5.2 0 9 5 9 7a9.8 9.8 0 01-3.1 4.2M6.2 6.2C3.9 7.7 3 10.1 3 12c0 2 3.8 7 9 7 1.1 0 2.1-.2 3-.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M3 12s3.3-7 9-7 9 7 9 7-3.3 7-9 7-9-7-9-7Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" />
              </svg>
            )}
          </button>
        </div>

        <div className="text-end mt-2 mb-3">
          <Link to="/forgot-password" className="small">
            Forgot Password?
          </Link>
        </div>

        <button className="btn btn-primary w-100">
          Sign in
        </button>

        <p className="small mt-3">
          Don't have an account?{" "}
          <Link to="/register">Register as a student</Link>
        </p>
      </form>
    </div>
  );
}

/* =====================================================
   STUDENT REGISTRATION
===================================================== */

function Register() {
  const [form, setForm] = useState({
    username: "",
    first_name: "",
    last_name: "",
    email: "",
    password: "",
    phone_number: "",
    registration_number: "",
    course: "",
    institution: localStorage.getItem("arms_institution") || "",
    campus: localStorage.getItem("arms_campus") || "",
  });

  const [institutions, setInstitutions] = useState([]);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const nav = useNavigate();

  useEffect(() => {
    api
      .get("/institutions/")
      .then((response) => setInstitutions(response.data))
      .catch(() => setError("Could not load universities."));
  }, []);

  const selectedInstitution = institutions.find(
    (item) => String(item.id) === String(form.institution),
  );

  function change(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  }

  async function submit(e) {
    e.preventDefault();
    setError("");

    try {
      await register(form);
      setDone(true);
    } catch (err) {
      setError(JSON.stringify(err.response?.data || "Registration failed."));
    }
  }

  return (
    <div className="auth-wrap">
      <form className="card auth-card" onSubmit={submit}>
        <Link to="/login">← Back to sign in</Link>

        <h2 className="mt-3">Student Registration</h2>

        {done ? (
          <div className="alert alert-success">
            Account created successfully.
            <button
              type="button"
              className="btn btn-primary w-100 mt-3"
              onClick={() => nav("/login")}
            >
              Go to sign in
            </button>
          </div>
        ) : (
          <>
            {error && <div className="alert alert-danger">{error}</div>}

            <div className="row g-3">
              {[
                ["first_name", "First name"],
                ["last_name", "Last name"],
                ["username", "Username"],
                ["email", "Email"],
                ["phone_number", "Phone number"],
                ["registration_number", "Registration number"],
                ["course", "Course"],
              ].map(([name, label]) => (
                <div className="col-md-6" key={name}>
                  <label className="form-label">{label}</label>

                  <input
                    className="form-control"
                    name={name}
                    value={form[name]}
                    onChange={change}
                    required={[
                      "first_name",
                      "last_name",
                      "username",
                      "email",
                    ].includes(name)}
                  />
                </div>
              ))}

              <div className="col-12">
                <label className="form-label">University</label>

                <select
                  className="form-select"
                  name="institution"
                  value={form.institution}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      institution: e.target.value,
                      campus: "",
                    })
                  }
                  required
                >
                  <option value="">Select university</option>

                  {institutions.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>

              {selectedInstitution?.campuses?.length > 0 && (
                <div className="col-12">
                  <label className="form-label">Campus</label>

                  <select
                    className="form-select"
                    name="campus"
                    value={form.campus}
                    onChange={change}
                    required
                  >
                    <option value="">Select campus</option>

                    {selectedInstitution.campuses.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="col-12">
                <label className="form-label">Password</label>

                <input
                  type="password"
                  className="form-control"
                  name="password"
                  minLength="8"
                  value={form.password}
                  onChange={change}
                  required
                />
              </div>
            </div>

            <button className="btn btn-primary w-100 mt-4">
              Create account
            </button>
          </>
        )}
      </form>
    </div>
  );
}

/* =====================================================
   REUSABLE DATA LOADER
===================================================== */

function AttachmentSection() {
  const [attachment, setAttachment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({});

  const navy = "#142D4E";
  const gold = "#C49A43";

  const cardStyle = {
    background: "#FFFFFF",
    border: "1px solid #E5EAF0",
    borderRadius: "10px",
    padding: "24px",
    height: "100%",
  };

  const labelStyle = {
    color: "#64748B",
    fontSize: "12px",
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: "0.5px",
    marginBottom: "7px",
  };

  const valueStyle = {
    color: "#1E293B",
    fontSize: "14px",
    fontWeight: "500",
    marginBottom: 0,
    overflowWrap: "anywhere",
  };

  const primaryButton = {
    background: navy,
    border: `1px solid ${navy}`,
    color: "#FFFFFF",
    borderRadius: "5px",
    padding: "9px 18px",
    fontWeight: "600",
    fontSize: "13px",
  };

  const editableFields = [
    ["organization_name", "Organization Name"],
    ["organization_type", "Organization Type"],
    ["department", "Department"],
    ["county", "County"],
    ["town", "Town"],
    ["start_date", "Start Date"],
    ["end_date", "End Date"],
    ["workplace_supervisor_name", "Workplace Supervisor"],
    ["workplace_supervisor_phone", "Supervisor Phone"],
    ["workplace_supervisor_email", "Supervisor Email"],
  ];

  async function loadAttachment() {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/attachments/");
      const data = response.data;
      const records = Array.isArray(data)
        ? data
        : data.results || [];

      if (records.length > 0) {
        setAttachment(records[0]);
        setForm(records[0]);
      } else {
        setAttachment(null);
      }
    } catch {
      setError("Could not load your attachment details.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAttachment();
  }, []);

  function handleChange(field, value) {
    setForm(previous => ({
      ...previous,
      [field]: value,
    }));
  }

  async function saveChanges() {
    try {
      setSaving(true);
      setMessage("");

      const payload = {};

      editableFields.forEach(([field]) => {
        payload[field] = form[field] ?? "";
      });

      const response = await api.patch(
        `/attachments/${attachment.id}/`,
        payload
      );

      setAttachment(response.data);
      setForm(response.data);
      setEditing(false);
      setMessage("Attachment details updated successfully.");
    } catch (err) {
      setMessage(
        JSON.stringify(
          err.response?.data || "Could not save your changes."
        )
      );
    } finally {
      setSaving(false);
    }
  }

  async function uploadLetter() {
    if (!selectedFile) {
      setMessage("Please select your university introduction letter.");
      return;
    }

    if (
      selectedFile.type !== "application/pdf" &&
      !selectedFile.name.toLowerCase().endsWith(".pdf")
    ) {
      setMessage("Please select a PDF document.");
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setMessage("The PDF must not exceed 5 MB.");
      return;
    }

    try {
      setUploading(true);
      setMessage("");

      const data = new FormData();
      data.append("attachment_letter", selectedFile);

      const response = await api.patch(
        `/attachments/${attachment.id}/`,
        data
      );

      setAttachment(response.data);
      setForm(response.data);
      setSelectedFile(null);

      const fileInput = document.getElementById(
        "attachment-letter-input"
      );

      if (fileInput) fileInput.value = "";

      setMessage("University introduction letter uploaded successfully.");
    } catch (err) {
      setMessage(
        JSON.stringify(
          err.response?.data ||
          "Could not upload the introduction letter."
        )
      );
    } finally {
      setUploading(false);
    }
  }

  if (loading) {
    return (
      <div className="card border-0 p-5 text-center">
        <div className="spinner-border mx-auto mb-3" role="status" />
        <p className="text-secondary mb-0">
          Loading attachment information...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert alert-warning">
        {error}
        <button
          className="btn btn-sm btn-outline-secondary ms-3"
          onClick={loadAttachment}
        >
          Try Again
        </button>
      </div>
    );
  }

  if (!attachment) {
    return (
      <div style={cardStyle}>
        <h4 style={{ color: navy, fontWeight: 700 }}>
          My Attachment
        </h4>
        <hr />
        <p className="text-secondary mb-0">
          No attachment record has been registered for you yet.
          Please contact your university administrator.
        </p>
      </div>
    );
  }

  const displayField = field =>
    attachment[field] || "Not provided";

  const universityName =
    attachment.academic_supervisor_name ||
    attachment.university_supervisor_name ||
    "Not assigned";

  const universityEmail =
    attachment.academic_supervisor_email ||
    attachment.university_supervisor_email ||
    "Not provided";

  const universityPhone =
    attachment.academic_supervisor_phone ||
    attachment.university_supervisor_phone ||
    "Not provided";

  const letterUrl = attachment.attachment_letter
    ? attachment.attachment_letter.startsWith("http")
      ? attachment.attachment_letter
      : `http://127.0.0.1:8000${
          attachment.attachment_letter.startsWith("/") ? "" : "/"
        }${attachment.attachment_letter}`
    : null;

  const status = attachment.status || "Pending";

  const statusColors = {
    Active: { background: "#E8F5ED", color: "#247343" },
    Pending: { background: "#FFF5DF", color: "#946B16" },
    Completed: { background: "#E8EEF8", color: "#31527B" },
  };

  const currentStatus = statusColors[status] || statusColors.Pending;

  function sectionHeading(title, description) {
    return (
      <div className="mb-4">
        <h5
          className="mb-1"
          style={{
            color: navy,
            fontWeight: 700,
            fontSize: "16px",
          }}
        >
          {title}
        </h5>
        {description && (
          <p className="text-secondary small mb-0">
            {description}
          </p>
        )}
      </div>
    );
  }

  return (
    <div style={{ color: "#263445" }}>
      {/* PAGE HEADER */}
      <div
        className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4 p-4"
        style={{
          background: "#FFFFFF",
          border: "1px solid #E5EAF0",
          borderLeft: `4px solid ${gold}`,
          borderRadius: "8px",
        }}
      >
        <div>
          <p
            className="mb-1 small fw-semibold"
            style={{ color: gold, letterSpacing: "1px" }}
          >
            STUDENT RECORD
          </p>
          <h3
            className="mb-1"
            style={{ color: navy, fontWeight: 700 }}
          >
            My Attachment
          </h3>
          <p className="text-secondary mb-0 small">
            View your placement information and manage your attachment documents.
          </p>
        </div>

        {!editing ? (
          <button
            style={primaryButton}
            onClick={() => {
              setForm(attachment);
              setEditing(true);
              setMessage("");
            }}
          >
            Edit Placement Details
          </button>
        ) : (
          <div className="d-flex gap-2">
            <button
              className="btn btn-outline-secondary btn-sm"
              onClick={() => {
                setForm(attachment);
                setEditing(false);
              }}
            >
              Cancel
            </button>

            <button
              style={primaryButton}
              onClick={saveChanges}
              disabled={saving}
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        )}
      </div>

      {message && (
        <div
          className="alert alert-info py-3"
          style={{ borderRadius: "6px", fontSize: "13px" }}
        >
          {message}
        </div>
      )}

      {/* ATTACHMENT STATUS */}
<div className="mb-4">
  <div style={cardStyle}>
    <p style={labelStyle}>Attachment Status</p>

    <span
      className="d-inline-block px-3 py-2"
      style={{
        ...currentStatus,
        borderRadius: "5px",
        fontWeight: 700,
        fontSize: "13px",
      }}
    >
      {status}
    </span>

    <p className="text-secondary small mt-2 mb-0">
      Current placement status
    </p>
  </div>
</div>

{/* PLACEMENT DETAILS */}
<div style={cardStyle} className="mb-4">
  {sectionHeading(
    "Placement Details",
    "Information about your industrial attachment placement."
  )}

  <div className="row g-3">
    {editableFields.map(([field, label]) => (
      <div className="col-md-6 col-lg-4" key={field}>
        <label style={labelStyle}>{label}</label>

        {editing ? (
          <input
            type={
              field.includes("date")
                ? "date"
                : field.includes("email")
                ? "email"
                : "text"
            }
            className="form-control form-control-sm"
            value={form[field] || ""}
            onChange={event =>
              handleChange(field, event.target.value)
            }
          />
        ) : (
          <p className="pb-2 border-bottom" style={valueStyle}>
            {displayField(field)}
          </p>
        )}
      </div>
    ))}
  </div>
</div>

      {/* UNIVERSITY SUPERVISOR */}
      <div style={cardStyle} className="mb-4">
        {sectionHeading(
          "University Supervisor",
          "Your assigned university supervisor responsible for monitoring and assessing your attachment."
        )}

        <div className="row g-3">
          <div className="col-md-4">
            <label style={labelStyle}>Supervisor Name</label>
            <p style={valueStyle}>{universityName}</p>
          </div>

          <div className="col-md-4">
            <label style={labelStyle}>Email Address</label>
            <p style={valueStyle}>{universityEmail}</p>
          </div>

          <div className="col-md-4">
            <label style={labelStyle}>Phone Number</label>
            <p style={valueStyle}>{universityPhone}</p>
          </div>
        </div>
      </div>

      {/* ATTACHMENT LETTER */}
      <div style={cardStyle}>
        {sectionHeading(
          "University Introduction Letter",
          "Upload the official attachment introduction letter issued by your university."
        )}

        <div
          className="p-4 mb-3"
          style={{
            background: "#F7F9FC",
            border: "1px dashed #B9C6D5",
            borderRadius: "8px",
          }}
        >
          <div className="d-flex align-items-start gap-3 flex-wrap">
            <div
              className="d-flex align-items-center justify-content-center"
              style={{
                width: "46px",
                height: "46px",
                background: "#E9EFF7",
                color: navy,
                borderRadius: "6px",
                fontWeight: 700,
              }}
            >
              PDF
            </div>

            <div className="flex-grow-1">
              <h6 style={{ color: navy, fontWeight: 700 }}>
                Official University Attachment Letter
              </h6>
              <p className="text-secondary small mb-2">
                Accepted format: PDF. Maximum file size: 5 MB.
              </p>

              {letterUrl ? (
                <span
                  className="small fw-semibold"
                  style={{ color: "#247343" }}
                >
                  Introduction letter uploaded
                </span>
              ) : (
                <span className="small text-secondary">
                  No introduction letter uploaded yet.
                </span>
              )}
            </div>
          </div>
        </div>

        {letterUrl && (
          <div className="d-flex flex-wrap gap-2 mb-4">
            <a
              href={letterUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-outline-primary btn-sm"
            >
              View / Download Letter
            </a>
          </div>
        )}

        <label
          className="form-label fw-semibold"
          style={{ color: navy, fontSize: "13px" }}
        >
          {letterUrl ? "Replace Introduction Letter" : "Select Introduction Letter"}
        </label>

        <input
          id="attachment-letter-input"
          type="file"
          className="form-control"
          accept="application/pdf,.pdf"
          onChange={event =>
            setSelectedFile(event.target.files?.[0] || null)
          }
        />

        {selectedFile && (
          <p className="small text-secondary mt-2 mb-0">
            Selected file: {selectedFile.name}
          </p>
        )}

        <button
          type="button"
          style={{ ...primaryButton, marginTop: "16px" }}
          onClick={uploadLetter}
          disabled={uploading || !selectedFile}
        >
          {uploading ? "Uploading..." : "Upload Introduction Letter"}
        </button>
      </div>
    </div>
  );
}

/* =====================================================
   DAILY LOGBOOK
===================================================== */

function DailyActivities() {
  const [entries, setEntries] = useState([]);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [editingEntryId, setEditingEntryId] = useState(null);
  const [message, setMessage] = useState("");
  const [files, setFiles] = useState([]);
  const [openWeek, setOpenWeek] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);

  const emptyForm = {
    date_submitted: new Date().toISOString().slice(0, 10),
    activity: "",
    skills_gained: "",
    challenges: "",
    remarks: "",
    week_number: "",
  };

  const [form, setForm] = useState(emptyForm);

  async function load() {
    try {
      const response = await api.get("/logbooks/");
      const data = response.data;
      setEntries(Array.isArray(data) ? data : data.results || []);
    } catch {
      setMessage(
        "Unable to load daily activities. Please sign in again if your session has expired.",
      );
    }
  }

  useEffect(() => {
    load();
  }, []);

  function change(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  }

  function startEditing(entry) {
    if ((entry.approval_status || "Pending") !== "Pending") {
      setMessage("Only pending entries can be edited.");
      return;
    }

    setEditingEntryId(entry.id);
    setForm({
      date_submitted: entry.date_submitted || "",
      activity: entry.activity || "",
      skills_gained: entry.skills_gained || "",
      challenges: entry.challenges || "",
      remarks: entry.remarks || "",
      week_number: entry.week_number ?? "",
    });
    setFiles([]);
    setMessage("You are editing the selected pending entry.");
    document.getElementById("logbook-form")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  function cancelEditing() {
    setEditingEntryId(null);
    setForm(emptyForm);
    setFiles([]);
    setMessage("Editing cancelled.");
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");

    try {
      const data = new FormData();

      Object.entries(form).forEach(([key, value]) => {
        if (value !== "" && value !== null && value !== undefined) {
          data.append(key, value);
        }
      });

      Array.from(files).forEach((file) => {
        data.append("image_uploads", file);
      });

      if (editingEntryId !== null) {
        await api.patch(`/logbooks/${editingEntryId}/`, data);
        setMessage("Logbook entry updated successfully.");
      } else {
        await api.post("/logbooks/", data);
        setMessage("Daily activity submitted successfully.");
      }

      const submittedWeek = Number(form.week_number);
      setForm(emptyForm);
      setFiles([]);
      setEditingEntryId(null);
      if (submittedWeek) setOpenWeek(submittedWeek);
      await load();
    } catch (err) {
      const errorData = err.response?.data;
      setMessage(
        typeof errorData === "string"
          ? errorData
          : JSON.stringify(errorData || "Could not save the logbook entry."),
      );
    } finally {
      setBusy(false);
    }
  }

  async function deleteEntry(entry) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this logbook entry? This action cannot be undone.",
    );

    if (!confirmed) return;

    setDeleting(entry.id);
    setMessage("");

    try {
      await api.delete(`/logbooks/${entry.id}/`);
      setMessage("Logbook entry deleted successfully.");
      await load();
    } catch (err) {
      setMessage(
        JSON.stringify(
          err.response?.data || "Could not delete this entry.",
        ),
      );
    } finally {
      setDeleting(null);
    }
  }

  const weeks = Array.from({ length: 12 }, (_, index) => index + 1);

  function getWeekEntries(week) {
    return entries
      .filter((entry) => Number(entry.week_number) === week)
      .sort(
        (a, b) =>
          new Date(b.date_submitted) - new Date(a.date_submitted),
      );
  }

  function getImageUrl(image) {
    if (!image?.image) return null;

    if (
      image.image.startsWith("http://") ||
      image.image.startsWith("https://")
    ) {
      return image.image;
    }

    return `http://127.0.0.1:8000${
      image.image.startsWith("/") ? "" : "/"
    }${image.image}`;
  }

  return (
    <section className="card p-4">
      <h3 className="section-title">Daily Logbook</h3>

      <p className="text-secondary">
        Record your daily attachment activities and acquired skills.
      </p>

      <form id="logbook-form" onSubmit={submit}>
        {editingEntryId !== null && (
          <div className="alert alert-warning d-flex justify-content-between align-items-center flex-wrap gap-2">
            <span>Editing logbook entry #{editingEntryId}</span>
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              onClick={cancelEditing}
              disabled={busy}
            >
              Cancel editing
            </button>
          </div>
        )}

        <div className="row g-3">
          <div className="col-md-6">
            <label className="form-label">Activity date</label>
            <input
              type="date"
              className="form-control"
              name="date_submitted"
              value={form.date_submitted}
              onChange={change}
              required
            />
          </div>

          <div className="col-md-6">
            <label className="form-label">Week number</label>
            <select
              className="form-select"
              name="week_number"
              value={form.week_number}
              onChange={change}
              required
            >
              <option value="">Select attachment week</option>
              {weeks.map((week) => (
                <option key={week} value={week}>
                  Week {week}
                </option>
              ))}
            </select>
          </div>

          <div className="col-12">
            <label className="form-label">Activities performed</label>
            <textarea
              className="form-control"
              rows="4"
              name="activity"
              value={form.activity}
              onChange={change}
              required
            />
          </div>

          <div className="col-12">
            <label className="form-label">
              Skills and knowledge acquired
            </label>
            <textarea
              className="form-control"
              rows="3"
              name="skills_gained"
              value={form.skills_gained}
              onChange={change}
              required
            />
          </div>

          <div className="col-md-6">
            <label className="form-label">Challenges</label>
            <textarea
              className="form-control"
              rows="3"
              name="challenges"
              value={form.challenges}
              onChange={change}
            />
          </div>

          <div className="col-md-6">
            <label className="form-label">Remarks</label>
            <textarea
              className="form-control"
              rows="3"
              name="remarks"
              value={form.remarks}
              onChange={change}
            />
          </div>

          <div className="col-12">
            <label className="form-label">
              Activity images (optional)
            </label>
            <input
              type="file"
              className="form-control"
              accept="image/*"
              multiple
              onChange={(e) =>
                setFiles(Array.from(e.target.files || []))
              }
            />
            <small className="text-muted">
              {files.length} new image(s) selected. Maximum 5 images per entry, 5 MB each. Existing images will be kept.
            </small>
          </div>
        </div>

        <div className="d-flex flex-wrap gap-2 mt-3">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={busy}
          >
            {busy
              ? "Saving..."
              : editingEntryId !== null
                ? "Save Changes"
                : "Submit logbook entry"}
          </button>

          {editingEntryId !== null && (
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={cancelEditing}
              disabled={busy}
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {message && (
        <div className="alert alert-info mt-3">{message}</div>
      )}

      <hr />

      <h4 className="h5 mb-2">Previous Entries</h4>

      <p className="text-secondary small">
        Select a week to view its recorded activities.
      </p>

      <div className="logbook-weeks">
        {weeks.map((week) => {
          const weekEntries = getWeekEntries(week);
          const isOpen = openWeek === week;

          return (
            <div className="border rounded mb-2" key={week}>
              <button
                type="button"
                className="btn w-100 d-flex justify-content-between align-items-center text-start p-3"
                onClick={() => setOpenWeek(isOpen ? null : week)}
                aria-expanded={isOpen}
                style={{
                  background: isOpen ? "#edf2f7" : "#ffffff",
                  color: "#183f5f",
                  border: "none",
                  borderRadius: "5px",
                  fontWeight: 600,
                }}
              >
                <span>Week {week}</span>

                <span className="d-flex align-items-center gap-3">
                  <span className="badge bg-secondary">
                    {weekEntries.length}{" "}
                    {weekEntries.length === 1 ? "entry" : "entries"}
                  </span>
                  <span>{isOpen ? "−" : "+"}</span>
                </span>
              </button>

              {isOpen && (
                <div className="p-3 border-top">
                  {weekEntries.length === 0 ? (
                    <p className="text-secondary mb-0">
                      No activities recorded for this week.
                    </p>
                  ) : (
                    weekEntries.map((entry) => {
                      const status =
                        entry.approval_status ||
                        entry.status ||
                        "Pending";
                      const isPending = status === "Pending";
                      const images = entry.images || [];

                      return (
                        <article
                          className="card p-3 mb-3"
                          key={entry.id}
                        >
                          <div className="d-flex justify-content-between flex-wrap gap-2 mb-3">
                            <div>
                              <strong>Activity date:</strong>{" "}
                              {entry.date_submitted || "—"}
                            </div>

                            <div>
                              <strong>Status:</strong> {status}
                            </div>
                          </div>

                          <div className="mb-3">
                            <strong>Activities performed</strong>
                            <p className="mb-0">
                              {entry.activity || "—"}
                            </p>
                          </div>

                          <div className="mb-3">
                            <strong>Skills and knowledge acquired</strong>
                            <p className="mb-0">
                              {entry.skills_gained || "—"}
                            </p>
                          </div>

                          <div className="mb-3">
                            <strong>Challenges</strong>
                            <p className="mb-0">
                              {entry.challenges || "—"}
                            </p>
                          </div>

                          <div className="mb-3">
                            <strong>Remarks</strong>
                            <p className="mb-0">
                              {entry.remarks || "—"}
                            </p>
                          </div>

                          <div className="mb-3">
                            <strong>Activity images</strong>

                            {images.length === 0 ? (
                              <p className="text-secondary small mb-0">
                                No images attached to this entry.
                              </p>
                            ) : (
                              <div className="row g-3 mt-1">
                                {images.map((image) => {
                                  const imageUrl = getImageUrl(image);

                                  return (
                                    imageUrl && (
                                      <div
                                        className="col-6 col-md-4 col-lg-3"
                                        key={image.id}
                                      >
                                        <button
                                          type="button"
                                          className="border-0 bg-transparent p-0 w-100"
                                          onClick={() =>
                                            setSelectedImage({
                                              url: imageUrl,
                                              caption: image.caption,
                                            })
                                          }
                                          aria-label="View activity image"
                                        >
                                          <img
                                            src={imageUrl}
                                            alt={
                                              image.caption ||
                                              "Attachment activity"
                                            }
                                            className="img-fluid rounded border"
                                            style={{
                                              width: "100%",
                                              height: "150px",
                                              objectFit: "cover",
                                              cursor: "pointer",
                                            }}
                                          />
                                        </button>

                                        {image.caption && (
                                          <small className="text-secondary d-block mt-1">
                                            {image.caption}
                                          </small>
                                        )}
                                      </div>
                                    )
                                  );
                                })}
                              </div>
                            )}
                          </div>

                          <div className="border-top pt-2">
                            <strong>Supervisor comments:</strong>{" "}
                            {entry.supervisor_comment || "—"}
                          </div>

                          {isPending && (
                            <div className="mt-3 d-flex justify-content-end gap-2 flex-wrap">
                              <button
                                type="button"
                                className="btn btn-outline-primary btn-sm"
                                onClick={() => startEditing(entry)}
                              >
                                Edit Entry
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline-danger btn-sm"
                                disabled={deleting === entry.id || busy}
                                onClick={() => deleteEntry(entry)}
                              >
                                {deleting === entry.id
                                  ? "Deleting..."
                                  : "Delete Entry"}
                              </button>
                            </div>
                          )}
                        </article>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {selectedImage && (
        <div
          onClick={() => setSelectedImage(null)}
          role="presentation"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 2000,
            background: "rgba(0, 0, 0, 0.85)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "25px",
            cursor: "zoom-out",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: "900px",
              width: "100%",
              maxHeight: "90vh",
              textAlign: "center",
            }}
          >
            <button
              type="button"
              className="btn btn-light mb-3"
              onClick={() => setSelectedImage(null)}
            >
              Close preview
            </button>

            <img
              src={selectedImage.url}
              alt={
                selectedImage.caption || "Activity image preview"
              }
              style={{
                maxWidth: "100%",
                maxHeight: "75vh",
                objectFit: "contain",
                borderRadius: "5px",
              }}
            />

            {selectedImage.caption && (
              <p className="text-white mt-2">
                {selectedImage.caption}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

/* =====================================================
   ATTACHMENT ASSESSMENT FEE
===================================================== */

function FeePayment({ user }) {
  const [attachments, setAttachments] = useState([]);
  const [attachment, setAttachment] = useState("");
  const [phone, setPhone] = useState(user?.phone_number || "");
  const [payments, setPayments] = useState([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .get("/attachments/")
      .then((response) =>
        setAttachments(response.data.results || response.data),
      )
      .catch(() => {});

    api
      .get("/payments/")
      .then((response) =>
        setPayments(response.data.results || response.data),
      )
      .catch(() => {});
  }, []);

  async function pay(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");

    try {
      const response = await api.post("/payments/initiate/", {
        attachment,
        phone_number: phone,
      });

      setMessage(
        response.data.message ||
          "STK Push initiated. Complete the prompt on your phone.",
      );

      const result = await api.get("/payments/");

      setPayments(result.data.results || result.data);
    } catch (err) {
      setMessage(
        JSON.stringify(err.response?.data || "Payment failed."),
      );
    } finally {
      setBusy(false);
    }
  }

  const fee = Number(user?.institution_assessment_fee || 0);

  return (
    <section className="card p-4">
      <h3 className="section-title">Attachment Assessment Fee</h3>

      <p className="text-secondary">
        Pay the assessment fee required by your university.
      </p>

      <div className="fee-amount">
        KSh{" "}
        {fee.toLocaleString("en-KE", {
          minimumFractionDigits: 2,
        })}
      </div>

      <form onSubmit={pay} className="row g-3 mt-2">
        <div className="col-md-6">
          <label className="form-label">Attachment record</label>

          <select
            className="form-select"
            value={attachment}
            onChange={(e) => setAttachment(e.target.value)}
            required
          >
            <option value="">Select attachment</option>

            {attachments.map((item) => (
              <option key={item.id} value={item.id}>
                {item.organization_name}
              </option>
            ))}
          </select>
        </div>

        <div className="col-md-6">
          <label className="form-label">M-Pesa phone number</label>

          <input
            className="form-control"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="0712345678"
            required
          />
        </div>

        <div className="col-12">
          <button
            className="btn btn-primary"
            disabled={busy || !attachments.length}
          >
            {busy ? "Sending STK Push..." : "Pay with M-Pesa"}
          </button>
        </div>
      </form>

      {message && (
        <div className="alert alert-info mt-3">{message}</div>
      )}

      <hr />

      <h4 className="h5">Payment history</h4>

      {payments.length === 0 ? (
        <p className="text-secondary">No payments recorded.</p>
      ) : (
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Receipt</th>
              </tr>
            </thead>

            <tbody>
              {payments.map((payment) => (
                <tr key={payment.id}>
                  <td>
                    {new Date(payment.created_at).toLocaleDateString()}
                  </td>
                  <td>KSh {payment.amount}</td>
                  <td>{payment.status}</td>
                  <td>{payment.mpesa_receipt_number || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/* =====================================================
   STUDENT DASHBOARD
===================================================== */

function Dashboard() {
  const { user, signOut, updateProfile } = useAuth();
  const [activeSection, setActiveSection] = useState("overview");
  const [profileForm, setProfileForm] = useState({
    first_name: "",
    last_name: "",
    username: "",
    email: "",
    phone_number: "",
    registration_number: "",
    institution: "",
    campus: "",
    course: "",
    department: "",
  });

  const [institutions, setInstitutions] = useState([]);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");

  useEffect(() => {
    api
      .get("/institutions/")
      .then((response) => setInstitutions(response.data))
      .catch(() => {
        setProfileError("Unable to load approved universities.");
      });
  }, []);

  useEffect(() => {
    if (user) {
      setProfileForm({
        first_name: user.first_name || "",
        last_name: user.last_name || "",
        username: user.username || "",
        email: user.email || "",
        phone_number: user.phone_number || "",
        registration_number: user.registration_number || "",
        institution: user.institution || "",
        campus: user.campus || "",
        course: user.course || "",
        department: user.department || "",
      });
    }
  }, [user]);


  const navigation = [
    { id: "overview", label: "Dashboard" },
    { id: "attachment", label: "My Attachment" },
    { id: "logbook", label: "Daily Logbook" },
    { id: "evaluations", label: "Evaluations" },
    { id: "payments", label: "Payments" },
    { id: "notifications", label: "Notifications" },
    { id: "profile", label: "My Profile" },
    { id: "reports", label: "Reports" },
  ];

  const dashboardCards = [
    {
      title: "My Attachment",
      description: "View your placement details and attachment records.",
      action: "View Attachment",
      section: "attachment",
    },
    {
      title: "Daily Logbook",
      description: "Record your daily activities and acquired skills.",
      action: "Open Logbook",
      section: "logbook",
    },
    {
      title: "Evaluations",
      description: "Check supervisor assessments and evaluation records.",
      action: "View Evaluations",
      section: "evaluations",
    },
    {
      title: "Payments",
      description: "View your assessment fee and payment history.",
      action: "View Payments",
      section: "payments",
    },
  ];
 
  async function handleProfileSave(event) {
    event.preventDefault();

    setProfileSaving(true);
    setProfileMessage("");
    setProfileError("");

    try {
      const payload = {
        ...profileForm,
        institution: Number(profileForm.institution),
      };

      await updateProfile(payload);

      setProfileMessage(
        "Your profile has been updated successfully."
      );
    } catch (error) {
      const data = error.response?.data;

      if (data && typeof data === "object") {
        const firstError = Object.values(data).flat()[0];

        setProfileError(
          String(firstError || "Unable to update your profile.")
        );
      } else {
        setProfileError(
          error.message || "Unable to update your profile."
        );
      }
    } finally {
      setProfileSaving(false);
    }
  }

  const firstName = user?.first_name || user?.username;

  function renderSection() {
    switch (activeSection) {
      case "overview":
        return (
          <>
            <div className="mb-4">
              <p className="eyebrow mb-1">STUDENT WORKSPACE</p>

              <h1 className="page-heading">Welcome, {firstName}</h1>

              <p className="page-description">
                Manage your industrial attachment records.
              </p>
            </div>

            <div className="row g-3 mb-4">
              {dashboardCards.map((card, index) => (
                <div className="col-md-6 col-xl-3" key={card.section}>
                  <button
                    type="button"
                    className="card stat-card dashboard-action-card h-100 w-100 text-start"
                    onClick={() => setActiveSection(card.section)}
                    aria-label={`Open ${card.title}`}
                  >
                    <span className="dashboard-card-number">
                      0{index + 1}
                    </span>

                    <h5 className="section-title">{card.title}</h5>

                    <p className="dashboard-card-description">
                      {card.description}
                    </p>

                    <span className="dashboard-card-link">
                      {card.action}
                      <span aria-hidden="true"> →</span>
                    </span>
                  </button>
                </div>
              ))}
            </div>

            <div className="card p-4 student-information-card">
              <h3 className="section-title">Student information</h3>

              <div className="row g-3">
                <div className="col-md-6">
                  <strong>Name</strong>
                  <p>
                    {user?.first_name} {user?.last_name}
                  </p>
                </div>

                <div className="col-md-6">
                  <strong>Registration number</strong>
                  <p>{user?.registration_number || "—"}</p>
                </div>

                <div className="col-md-6">
                  <strong>University</strong>
                  <p>{user?.institution_name || "—"}</p>
                </div>

                <div className="col-md-6">
                  <strong>Course</strong>
                  <p>{user?.course || "—"}</p>
                </div>

                <div className="col-md-6">
                  <strong>Department</strong>
                  <p>{user?.department || "—"}</p>
                </div>

                <div className="col-md-6">
                  <strong>Campus</strong>
                  <p>{user?.campus || "—"}</p>
                </div>

                <div className="col-md-6">
                  <strong>Email</strong>
                  <p>{user?.email || "—"}</p>
                </div>
              </div>
            </div>
          </>
        );

      case "attachment":
        return <AttachmentSection />;

      case "logbook":
        return <DailyActivities />;

     case "evaluations":
  return <EvaluationsSection />;

      case "payments":
        return <FeePayment user={user} />;

     case "notifications":
  return <NotificationsSection />;

      case "reports":
  return <ReportsSection />;

     
      case "profile":
        return (
          <section className="card p-4">
            <h3 className="section-title">My Profile</h3>

            <p className="text-secondary mt-2">
              Update your personal and academic information below.
            </p>

            <form onSubmit={handleProfileSave}>
              <div className="row g-3 mt-1">
                <div className="col-md-6">
                  <label className="form-label">First name</label>
                  <input
                    className="form-control"
                    value={profileForm.first_name}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        first_name: e.target.value,
                      })
                    }
                    required
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label">Last name</label>
                  <input
                    className="form-control"
                    value={profileForm.last_name}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        last_name: e.target.value,
                      })
                    }
                    required
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label">Username</label>
                  <input
                    className="form-control"
                    value={profileForm.username}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        username: e.target.value,
                      })
                    }
                    required
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-control"
                    value={profileForm.email}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        email: e.target.value,
                      })
                    }
                    required
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label">Phone number</label>
                  <input
                    type="tel"
                    className="form-control"
                    value={profileForm.phone_number}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        phone_number: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label">Registration number</label>
                  <input
                    className="form-control"
                    value={profileForm.registration_number}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        registration_number: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label">University</label>
                  <select
                    className="form-select"
                    value={profileForm.institution}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        institution: e.target.value,
                      })
                    }
                    required
                  >
                    <option value="">Select university</option>
                    {institutions.map((institution) => (
                      <option key={institution.id} value={institution.id}>
                        {institution.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-6">
                  <label className="form-label">Campus</label>
                  <input
                    className="form-control"
                    value={profileForm.campus}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        campus: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label">Course</label>
                  <input
                    className="form-control"
                    value={profileForm.course}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        course: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label">Department</label>
                  <input
                    className="form-control"
                    value={profileForm.department}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        department: e.target.value,
                      })
                    }
                  />
                </div>
              </div>

              {profileError && (
                <div className="alert alert-danger mt-3">
                  {profileError}
                </div>
              )}

              {profileMessage && (
                <div className="alert alert-success mt-3">
                  {profileMessage}
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary mt-4"
                disabled={profileSaving}
              >
                {profileSaving ? "Saving..." : "Save Changes"}
              </button>
            </form>
          </section>
        );

      default:
        return null;
    }
  }

  return (
    <>
      <nav className="navbar navbar-dark arms-nav">
        <div className="container-fluid px-4">
          <Link className="navbar-brand" to="/dashboard">
            ARMS
          </Link>

          <div className="text-white small">
            {user?.institution_name || "University Portal"}

            <button
              className="btn btn-sm btn-outline-light ms-3"
              onClick={signOut}
            >
              Sign out
            </button>
          </div>
        </div>
      </nav>

      <div className="dashboard-layout">
        <aside className="arms-sidebar">
          <p className="eyebrow text-white-50 px-3">STUDENT MENU</p>

          {navigation.map((item) => (
            <button
              key={item.id}
              className={`sidebar-link w-100 border-0 text-start ${
                activeSection === item.id ? "active" : ""
              }`}
              onClick={() => setActiveSection(item.id)}
            >
              {item.label}
            </button>
          ))}

          <hr className="border-secondary" />

          <div className="small text-white-50 px-3">
            {user?.first_name} {user?.last_name}
            <br />
            {user?.role}
          </div>
        </aside>

        <main className="dashboard-content">{renderSection()}</main>
      </div>
    </>
  );
}

/* =====================================================
   PROTECTED ROUTES
===================================================== */

function Protected() {
  const { user, loading, signOut } = useAuth();

  if (loading) {
    return <p className="p-5">Loading ARMS...</p>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role === "platform_admin") {
    return <PlatformAdminDashboard />;
  }

  if (user.role === "university_admin") {
    return <UniversityAdminDashboard />;
  }

  if (user.role === "student") {
    return <Dashboard />;
  }
if (user.role === "supervisor") {
  return <SupervisorDashboard />;
}
  return (
    <div className="auth-wrap">
      <div className="card auth-card">
        <h2>ARMS Supervisor</h2>
        <p className="text-secondary">
          Signed in successfully as {user.username}.
        </p>
        <p className="text-secondary">
          Your role-specific dashboard is not yet available.
        </p>
        <button className="btn btn-primary" onClick={signOut}>
          Sign out
        </button>
      </div>
    </div>
  );
}
/* =====================================================
   APPLICATION ROUTES
===================================================== */

function Shell() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route
        path="/"
        element={
          user ? <Navigate to="/dashboard" replace /> : <Navigate to="/login" replace />
        }
      />

      <Route
        path="/login"
        element={
          user ? <Navigate to="/dashboard" replace /> : <Login />
        }
      />

      <Route path="/register" element={<Register />} />
<Route
  path="/forgot-password"
  element={<ForgotPassword />}
/>

<Route
  path="/reset-password"
  element={<ResetPassword />}
/>
      <Route path="/dashboard" element={<Protected />} />

      <Route
        path="*"
        element={
          <Navigate
            to={user ? "/dashboard" : "/login"}
            replace
          />
        }
      />
    </Routes>
  );
}


/* =====================================================
   MAIN APP
===================================================== */

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Shell />
      </AuthProvider>
    </BrowserRouter>
  );
}
