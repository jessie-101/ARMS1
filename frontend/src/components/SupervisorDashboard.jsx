
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import EvaluationsSection from "./EvaluationsSection";
import ReportsSection from "./ReportsSection";

function getResults(response) {
  const data = response?.data;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  return [];
}

function formatDate(value) {
  if (!value) return "Not provided";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function StatusBadge({ status }) {
  const value = status || "Pending";
  const normalized = value.toLowerCase();

  const className =
    ["approved", "active", "completed"].includes(normalized)
      ? "supervisor-status-success"
      : normalized === "rejected"
        ? "supervisor-status-danger"
        : "supervisor-status-pending";

  return <span className={`supervisor-status ${className}`}>{value}</span>;
}

export default function SupervisorDashboard() {
  const { user, signOut } = useAuth();

  const [activeSection, setActiveSection] = useState("dashboard");
  const [attachments, setAttachments] = useState([]);
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [supervisorComment, setSupervisorComment] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [success, setSuccess] = useState("");

  async function loadData() {
    setError("");

    try {
      const [attachmentResponse, logbookResponse] = await Promise.all([
        api.get("/attachments/"),
        api.get("/logbooks/"),
      ]);

      setAttachments(getResults(attachmentResponse));
      setEntries(getResults(logbookResponse));
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to load supervisor records. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const pendingEntries = entries.filter(
    (entry) => entry.approval_status === "Pending",
  );

  const activeAttachments = attachments.filter(
    (attachment) => attachment.status === "Active",
  );

  const filteredAttachments = useMemo(() => {
    const query = search.toLowerCase().trim();

    return attachments.filter((attachment) => {
      const matchesSearch =
        !query ||
        [
          attachment.student_name,
          attachment.organization_name,
          attachment.department,
          attachment.county,
          attachment.town,
          attachment.student,
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query));

      const matchesStatus =
        statusFilter === "All" || attachment.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [attachments, search, statusFilter]);

  const filteredEntries = useMemo(() => {
    const query = search.toLowerCase().trim();

    return entries.filter((entry) => {
      const matchesSearch =
        !query ||
        [
          entry.student_name,
          entry.activity,
          entry.skills_gained,
          entry.week_number,
          entry.date_submitted,
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query));

      const matchesStatus =
        statusFilter === "All" ||
        entry.approval_status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [entries, search, statusFilter]);

  function openReview(entry) {
    setSelectedEntry(entry);
    setSupervisorComment(entry.supervisor_comment || "");
    setSuccess("");
    setError("");
  }

  async function saveComment() {
    if (!selectedEntry) return;

    setReviewing(true);
    setError("");
    setSuccess("");

    try {
      await api.patch(`/logbooks/${selectedEntry.id}/`, {
        supervisor_comment: supervisorComment,
      });

      setSelectedEntry((previous) =>
        previous
          ? { ...previous, supervisor_comment: supervisorComment }
          : previous,
      );

      setEntries((previous) =>
        previous.map((entry) =>
          entry.id === selectedEntry.id
            ? { ...entry, supervisor_comment: supervisorComment }
            : entry,
        ),
      );

      setSuccess(
        "Comment saved successfully. You can now approve or reject this entry.",
      );
    } catch (err) {
      const data = err.response?.data;

      setError(
        data?.detail ||
          data?.supervisor_comment?.[0] ||
          "Unable to save the supervisor comment.",
      );
    } finally {
      setReviewing(false);
    }
  }

  async function submitReview(status) {
    if (!selectedEntry) return;

    setReviewing(true);
    setError("");
    setSuccess("");

    try {
      await api.patch(`/logbooks/${selectedEntry.id}/`, {
        approval_status: status,
        supervisor_comment: supervisorComment,
      });

      setSuccess(`Logbook entry ${status.toLowerCase()} successfully.`);
      setSelectedEntry(null);
      setSupervisorComment("");
      await loadData();
    } catch (err) {
      const data = err.response?.data;

      setError(
        data?.detail ||
          data?.approval_status?.[0] ||
          data?.supervisor_comment?.[0] ||
          "Unable to submit the review. Please try again.",
      );
    } finally {
      setReviewing(false);
    }
  }

  // The optional filter lets dashboard cards open a section
  // with the relevant records already selected.
  function navigate(section, filter = "All") {
    setActiveSection(section);
    setSearch("");
    setStatusFilter(filter);
    setSelectedEntry(null);
    setError("");
    setSuccess("");
  }

  function renderDashboard() {
    const dashboardCards = [
      {
        title: "Assigned Students",
        count: attachments.length,
        description: "Students under your supervision",
        section: "students",
        filter: "All",
      },
      {
        title: "Active Attachments",
        count: activeAttachments.length,
        description: "Currently ongoing attachments",
        section: "students",
        filter: "Active",
      },
      {
        title: "Logbook Entries",
        count: entries.length,
        description: "Submitted daily activities",
        section: "logbooks",
        filter: "All",
      },
      {
        title: "Pending Reviews",
        count: pendingEntries.length,
        description: "Entries awaiting your review",
        section: "logbooks",
        filter: "Pending",
        highlight: true,
      },
    ];

    return (
      <>
        <div className="supervisor-page-heading">
          <div>
            <p className="supervisor-eyebrow">SUPERVISOR PORTAL</p>
            <h2>Dashboard Overview</h2>
            <p>Monitor your assigned students and attachment activities.</p>
          </div>
        </div>

        <div className="supervisor-stat-grid">
          {dashboardCards.map((card) => (
            <button
              type="button"
              key={card.title}
              className={`supervisor-stat-card supervisor-stat-action ${
                card.highlight ? "supervisor-stat-highlight" : ""
              }`}
             onClick={() => navigate(card.section, card.filter)}
              aria-label={`Open ${card.title}`}
            >
              <span>{card.title}</span>
              <strong>{card.count}</strong>
              <small>{card.description}</small>
              <span className="supervisor-stat-link">
                View details <span aria-hidden="true">→</span>
              </span>
            </button>
          ))}
        </div>

        <div className="supervisor-content-card">
          <div className="supervisor-card-heading">
            <div>
              <h3>Recent Logbook Submissions</h3>
              <p>Latest activities submitted by your assigned students.</p>
            </div>

            <button
              className="btn btn-outline-primary"
              onClick={() => navigate("logbooks")}
            >
              View all entries
            </button>
          </div>

          {entries.length === 0 ? (
            <div className="supervisor-empty">
              No logbook entries have been submitted yet.
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table supervisor-table align-middle">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Week</th>
                    <th>Activity</th>
                    <th>Date Submitted</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {entries.slice(0, 6).map((entry) => (
                    <tr key={entry.id}>
                      <td>
                        {entry.student_name || `Student #${entry.student}`}
                      </td>
                      <td>{entry.week_number || "—"}</td>
                      <td>
                        <div className="supervisor-activity-cell">
                          {entry.activity}
                        </div>
                      </td>
                      <td>{formatDate(entry.date_submitted)}</td>
                      <td>
                        <StatusBadge status={entry.approval_status} />
                      </td>
                      <td>
                        <button
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => openReview(entry)}
                        >
                          Review
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="supervisor-content-card">
          <div className="supervisor-card-heading">
            <div>
              <h3>My Students</h3>
              <p>Students currently assigned to you.</p>
            </div>

            <button
              className="btn btn-outline-primary"
              onClick={() => navigate("students")}
            >
              View all students
            </button>
          </div>

          {attachments.length === 0 ? (
            <div className="supervisor-empty">
              No students have been assigned to you yet.
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table supervisor-table align-middle">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Organization</th>
                    <th>Department</th>
                    <th>Start Date</th>
                    <th>End Date</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {attachments.slice(0, 5).map((attachment) => (
                    <tr key={attachment.id}>
                      <td>
                        {attachment.student_name ||
                          `Student #${attachment.student}`}
                      </td>
                      <td>{attachment.organization_name}</td>
                      <td>{attachment.department || "—"}</td>
                      <td>{formatDate(attachment.start_date)}</td>
                      <td>{formatDate(attachment.end_date)}</td>
                      <td>
                        <StatusBadge status={attachment.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </>
    );
  }

  function renderStudents() {
    return (
      <>
        <div className="supervisor-page-heading">
          <div>
            <p className="supervisor-eyebrow">STUDENT MANAGEMENT</p>
            <h2>My Students</h2>
            <p>View attachment information for students assigned to you.</p>
          </div>
        </div>

        <div className="supervisor-content-card">
          <div className="supervisor-toolbar">
            <input
              className="form-control"
              placeholder="Search students or organizations..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            <select
              className="form-select"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="All">All statuses</option>
              <option value="Pending">Pending</option>
              <option value="Active">Active</option>
              <option value="Completed">Completed</option>
            </select>
          </div>

          <div className="table-responsive">
            <table className="table supervisor-table align-middle">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Organization</th>
                  <th>Department</th>
                  <th>Location</th>
                  <th>Start Date</th>
                  <th>End Date</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {filteredAttachments.map((attachment) => (
                  <tr key={attachment.id}>
                    <td>
                      <strong>
                        {attachment.student_name ||
                          `Student #${attachment.student}`}
                      </strong>
                    </td>
                    <td>{attachment.organization_name}</td>
                    <td>{attachment.department || "—"}</td>
                    <td>
                      {[attachment.town, attachment.county]
                        .filter(Boolean)
                        .join(", ") || "—"}
                    </td>
                    <td>{formatDate(attachment.start_date)}</td>
                    <td>{formatDate(attachment.end_date)}</td>
                    <td>
                      <StatusBadge status={attachment.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filteredAttachments.length === 0 && (
              <div className="supervisor-empty">
                No matching student records found.
              </div>
            )}
          </div>
        </div>
      </>
    );
  }

  function renderLogbooks() {
    return (
      <>
        <div className="supervisor-page-heading">
          <div>
            <p className="supervisor-eyebrow">ACTIVITY MONITORING</p>
            <h2>Logbook Entries</h2>
            <p>Review daily activities submitted by your assigned students.</p>
          </div>
        </div>

        <div className="supervisor-content-card">
          <div className="supervisor-toolbar">
            <input
              className="form-control"
              placeholder="Search student or activity..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            <select
              className="form-select"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="All">All statuses</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>

          <div className="table-responsive">
            <table className="table supervisor-table align-middle">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Week</th>
                  <th>Activity</th>
                  <th>Date Submitted</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredEntries.map((entry) => (
                  <tr key={entry.id}>
                    <td>
                      {entry.student_name || `Student #${entry.student}`}
                    </td>
                    <td>{entry.week_number || "—"}</td>
                    <td>
                      <div className="supervisor-activity-cell">
                        {entry.activity}
                      </div>
                    </td>
                    <td>{formatDate(entry.date_submitted)}</td>
                    <td>
                      <StatusBadge status={entry.approval_status} />
                    </td>
                    <td>
                      <button
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => openReview(entry)}
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filteredEntries.length === 0 && (
              <div className="supervisor-empty">
                No matching logbook entries found.
              </div>
            )}
          </div>
        </div>
      </>
    );
  }

  return (
    <div className="supervisor-layout">
      <aside className="supervisor-sidebar">
        <div className="supervisor-brand">
          <strong>ARMS</strong>
          <span>SUPERVISOR PORTAL</span>
        </div>

        <div className="supervisor-nav-label">WORKSPACE</div>

        <nav className="supervisor-nav">
          {[
            { id: "dashboard", label: "Dashboard" },
            { id: "students", label: "My Students" },
            { id: "logbooks", label: "Logbook Entries" },
            { id: "evaluations", label: "Evaluations" },
            { id: "reports", label: "Student Reports" },
          ].map((item) => (
            <button
              key={item.id}
              className={activeSection === item.id ? "active" : ""}
              onClick={() => navigate(item.id)}
            >
              {item.label}
              {item.id === "logbooks" && pendingEntries.length > 0 && (
                <span className="supervisor-nav-count">
                  {pendingEntries.length}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="supervisor-sidebar-footer">
          <div className="supervisor-user-info">
            <strong>
              {[user?.first_name, user?.last_name].filter(Boolean).join(" ") ||
                user?.username}
            </strong>
            <span>Academic Supervisor</span>
          </div>

          <button className="supervisor-signout" onClick={signOut}>
            Sign out
          </button>
        </div>
      </aside>

      <main className="supervisor-main">
        <header className="supervisor-topbar">
          <div>
            <span>University of Kabianga</span>
            <strong>Attachment Record Management System</strong>
          </div>
          <div className="supervisor-topbar-role">Supervisor</div>
        </header>

        <div className="supervisor-main-content">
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
            <div className="supervisor-loading">
              Loading supervisor records...
            </div>
          ) : (
            <>
              {activeSection === "dashboard" && renderDashboard()}
              {activeSection === "students" && renderStudents()}
              {activeSection === "logbooks" && renderLogbooks()}
              {activeSection === "evaluations" && <EvaluationsSection />}
              {activeSection === "reports" && <ReportsSection />}
            </>
          )}

          {selectedEntry && (
            <div className="supervisor-review-overlay">
              <div className="supervisor-review-panel">
                <div className="supervisor-review-heading">
                  <div>
                    <p className="supervisor-eyebrow">LOGBOOK REVIEW</p>
                    <h3>Review Daily Activity</h3>
                  </div>

                  <button
                    className="supervisor-close"
                    onClick={() => setSelectedEntry(null)}
                    aria-label="Close review"
                  >
                    ×
                  </button>
                </div>

                <div className="supervisor-review-details">
                  <div>
                    <span>Student</span>
                    <strong>
                      {selectedEntry.student_name ||
                        `Student #${selectedEntry.student}`}
                    </strong>
                  </div>

                  <div>
                    <span>Submission Date</span>
                    <strong>{formatDate(selectedEntry.date_submitted)}</strong>
                  </div>

                  <div>
                    <span>Week</span>
                    <strong>{selectedEntry.week_number || "—"}</strong>
                  </div>

                  <div>
                    <span>Current Status</span>
                    <StatusBadge status={selectedEntry.approval_status} />
                  </div>
                </div>

                <div className="supervisor-review-section">
                  <label>Activity Description</label>
                  <p>{selectedEntry.activity || "No activity description."}</p>
                </div>

                <div className="supervisor-review-section">
                  <label>Skills Gained</label>
                  <p>{selectedEntry.skills_gained || "Not provided."}</p>
                </div>

                <div className="supervisor-review-section">
                  <label>Challenges</label>
                  <p>{selectedEntry.challenges || "Not provided."}</p>
                </div>

                <div className="supervisor-review-section">
                  <label>Student Remarks</label>
                  <p>{selectedEntry.remarks || "Not provided."}</p>
                </div>

                {selectedEntry.images?.length > 0 && (
                  <div className="supervisor-review-section">
                    <label>Supporting Images</label>

                    <div className="supervisor-image-grid">
                      {selectedEntry.images.map((image) => (
                        <a
                          key={image.id}
                          href={image.image}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <img
                            src={image.image}
                            alt={image.caption || "Activity evidence"}
                          />
                          {image.caption && <span>{image.caption}</span>}
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                <div className="supervisor-review-section">
                  <label htmlFor="supervisor-comment">
                    Supervisor Comment
                  </label>

                  <textarea
                    id="supervisor-comment"
                    className="form-control"
                    rows="4"
                    value={supervisorComment}
                    onChange={(event) =>
                      setSupervisorComment(event.target.value)
                    }
                    placeholder="Enter feedback for the student..."
                  />
                </div>

                <div className="supervisor-review-actions">
                  <button
                    className="btn btn-outline-secondary"
                    disabled={reviewing}
                    onClick={saveComment}
                  >
                    {reviewing ? "Saving..." : "Save Comment"}
                  </button>

                  <button
                    className="btn btn-outline-danger"
                    disabled={reviewing}
                    onClick={() => submitReview("Rejected")}
                  >
                    Reject Entry
                  </button>

                  <button
                    className="btn btn-primary"
                    disabled={reviewing}
                    onClick={() => submitReview("Approved")}
                  >
                    {reviewing ? "Submitting..." : "Approve Entry"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      <style>{`
        .supervisor-layout {
          display: flex;
          min-height: 100vh;
          background: #f4f6f9;
          color: #263449;
        }

        .supervisor-sidebar {
          width: 250px;
          flex-shrink: 0;
          background: #102b4e;
          color: #fff;
          display: flex;
          flex-direction: column;
          padding: 26px 16px 18px;
        }

        .supervisor-brand {
          display: flex;
          flex-direction: column;
          padding: 0 12px 30px;
          border-bottom: 1px solid rgba(255,255,255,.13);
        }

        .supervisor-brand strong {
          font-size: 27px;
          letter-spacing: 2px;
          color: #fff;
        }

        .supervisor-brand span,
        .supervisor-nav-label {
          color: #b9c8d9;
          font-size: 10px;
          letter-spacing: 1.4px;
          margin-top: 4px;
        }

        .supervisor-nav-label {
          margin: 28px 12px 12px;
        }

        .supervisor-nav {
          display: grid;
          gap: 7px;
        }

        .supervisor-nav button {
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 100%;
          border: 0;
          border-radius: 5px;
          padding: 12px;
          text-align: left;
          color: #d8e1ec;
          background: transparent;
          font-size: 14px;
        }

        .supervisor-nav button:hover,
        .supervisor-nav button.active {
          background: #1d416b;
          color: #fff;
        }

        .supervisor-nav button.active {
          border-left: 3px solid #d6ad55;
          padding-left: 9px;
        }

        .supervisor-nav-count {
          background: #d6ad55;
          color: #102b4e;
          border-radius: 3px;
          padding: 2px 7px;
          font-size: 11px;
          font-weight: 700;
        }

        .supervisor-sidebar-footer {
          margin-top: auto;
          padding: 18px 10px 0;
          border-top: 1px solid rgba(255,255,255,.13);
        }

        .supervisor-user-info {
          display: flex;
          flex-direction: column;
          gap: 4px;
          overflow-wrap: anywhere;
        }

        .supervisor-user-info strong {
          font-size: 13px;
        }

        .supervisor-user-info span {
          color: #b9c8d9;
          font-size: 12px;
        }

        .supervisor-signout {
          width: 100%;
          margin-top: 18px;
          padding: 9px 12px;
          border: 1px solid rgba(255,255,255,.3);
          border-radius: 4px;
          background: transparent;
          color: #fff;
          text-align: left;
          font-size: 13px;
        }

        .supervisor-signout:hover {
          background: rgba(255,255,255,.1);
        }

        .supervisor-main {
          flex: 1;
          min-width: 0;
        }

        .supervisor-topbar {
          min-height: 76px;
          padding: 15px 30px;
          background: #fff;
          border-bottom: 1px solid #e4e8ee;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
        }

        .supervisor-topbar div:first-child {
          display: flex;
          flex-direction: column;
          gap: 3px;
        }

        .supervisor-topbar span {
          color: #778397;
          font-size: 11px;
        }

        .supervisor-topbar strong {
          color: #102b4e;
          font-size: 14px;
        }

        .supervisor-topbar-role {
          color: #102b4e;
          background: #edf2f7;
          padding: 8px 12px;
          border-radius: 4px;
          font-size: 12px;
          font-weight: 600;
        }

        .supervisor-main-content {
          padding: 30px;
          max-width: 1600px;
          margin: 0 auto;
        }

        .supervisor-page-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 24px;
        }

        .supervisor-eyebrow {
          color: #a27b2e;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 1.5px;
          margin-bottom: 7px;
        }

        .supervisor-page-heading h2 {
          color: #102b4e;
          font-size: 25px;
          font-weight: 700;
          margin: 0 0 6px;
        }

        .supervisor-page-heading p:last-child {
          color: #788496;
          font-size: 13px;
          margin: 0;
        }

        .supervisor-stat-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 17px;
          margin-bottom: 24px;
        }

        .supervisor-stat-card {
          background: #fff;
          border: 1px solid #e5e9ef;
          border-top: 3px solid #183c65;
          border-radius: 5px;
          padding: 20px;
          min-height: 132px;
        }

        .supervisor-stat-action {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          width: 100%;
          text-align: left;
          color: inherit;
          font: inherit;
          cursor: pointer;
          transition: border-color .18s ease, box-shadow .18s ease,
            transform .18s ease;
        }

        .supervisor-stat-action:hover {
          border-color: #c8d3e0;
          box-shadow: 0 5px 16px rgba(16, 43, 78, .09);
          transform: translateY(-2px);
        }

        .supervisor-stat-action:focus-visible {
          outline: 3px solid rgba(29, 65, 107, .3);
          outline-offset: 3px;
        }

        .supervisor-stat-action > span:first-child,
        .supervisor-stat-action small {
          display: block;
          color: #788496;
          font-size: 12px;
        }

        .supervisor-stat-action strong {
          display: block;
          color: #102b4e;
          font-size: 30px;
          margin: 9px 0 4px;
          position: relative;
          z-index: 10;
          pointer-events: auto;
        }

        .supervisor-stat-link {
          display: block;
          margin-top: auto;
          padding-top: 12px;
          color: #183c65;
          font-size: 12px;
          font-weight: 600;
        }

        .supervisor-stat-link span {
          color: #a27b2e;
          margin-left: 3px;
        }

        .supervisor-stat-highlight {
          border-top-color: #c49a43;
        }

        .supervisor-content-card {
          background: #fff;
          border: 1px solid #e5e9ef;
          border-radius: 5px;
          padding: 22px;
          margin-bottom: 22px;
          min-width: 0;
        }

        .supervisor-card-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          margin-bottom: 18px;
        }

        .supervisor-card-heading h3 {
          color: #102b4e;
          font-size: 16px;
          font-weight: 700;
          margin: 0 0 5px;
        }

        .supervisor-card-heading p {
          color: #788496;
          font-size: 12px;
          margin: 0;
        }

        .supervisor-table {
          margin-bottom: 0;
          font-size: 13px;
          min-width: 720px;
        }

        .supervisor-table thead th {
          color: #657287;
          background: #f7f8fa;
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: .35px;
          border-bottom: 1px solid #e5e9ef;
          padding: 13px 12px;
          white-space: nowrap;
        }

        .supervisor-table tbody td {
          color: #344256;
          border-color: #edf0f4;
          padding: 13px 12px;
        }

        .supervisor-activity-cell {
          max-width: 240px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .supervisor-status {
          display: inline-block;
          padding: 5px 9px;
          border-radius: 3px;
          font-size: 11px;
          font-weight: 600;
          white-space: nowrap;
        }

        .supervisor-status-success {
          color: #236746;
          background: #e8f4ed;
        }

        .supervisor-status-danger {
          color: #a33333;
          background: #faeaea;
        }

        .supervisor-status-pending {
          color: #8a6724;
          background: #f8f1df;
        }

        .supervisor-toolbar {
          display: flex;
          gap: 12px;
          margin-bottom: 18px;
        }

        .supervisor-toolbar input {
          max-width: 420px;
        }

        .supervisor-toolbar select {
          max-width: 190px;
        }

        .supervisor-empty,
        .supervisor-loading {
          padding: 35px 15px;
          text-align: center;
          color: #788496;
          font-size: 13px;
        }

        .supervisor-review-overlay {
          position: fixed;
          inset: 0;
          z-index: 1050;
          background: rgba(10, 25, 44, .55);
          display: flex;
          justify-content: flex-end;
        }

        .supervisor-review-panel {
          width: min(620px, 100%);
          height: 100%;
          overflow-y: auto;
          background: #fff;
          padding: 28px;
          box-shadow: -8px 0 30px rgba(0,0,0,.12);
        }

        .supervisor-review-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          border-bottom: 1px solid #e8ecf1;
          padding-bottom: 18px;
          margin-bottom: 20px;
        }

        .supervisor-review-heading h3 {
          color: #102b4e;
          font-size: 20px;
          font-weight: 700;
          margin: 0;
        }

        .supervisor-close {
          border: 0;
          background: transparent;
          color: #667386;
          font-size: 28px;
          line-height: 1;
        }

        .supervisor-review-details {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
          padding: 16px;
          background: #f6f8fa;
          border-radius: 4px;
          margin-bottom: 22px;
        }

        .supervisor-review-details div {
          display: flex;
          flex-direction: column;
          gap: 5px;
        }

        .supervisor-review-details span,
        .supervisor-review-section label {
          color: #788496;
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: .4px;
        }

        .supervisor-review-details strong {
          color: #263449;
          font-size: 13px;
        }

        .supervisor-review-section {
          margin-bottom: 20px;
        }

        .supervisor-review-section p {
          color: #39475a;
          font-size: 13px;
          line-height: 1.7;
          margin: 8px 0 0;
          white-space: pre-wrap;
        }

        .supervisor-review-section textarea {
          margin-top: 9px;
        }

        .supervisor-image-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 10px;
          margin-top: 10px;
        }

        .supervisor-image-grid a {
          color: #344256;
          text-decoration: none;
          font-size: 11px;
        }

        .supervisor-image-grid img {
          display: block;
          width: 100%;
          height: 110px;
          object-fit: cover;
          border-radius: 4px;
          border: 1px solid #e5e9ef;
          margin-bottom: 5px;
        }

        .supervisor-review-actions {
          display: flex;
          justify-content: flex-end;
          flex-wrap: wrap;
          gap: 10px;
          padding-top: 18px;
          border-top: 1px solid #e8ecf1;
        }

        @media (max-width: 1050px) {
          .supervisor-stat-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 700px) {
          .supervisor-layout {
            display: block;
          }

          .supervisor-sidebar {
            width: 100%;
            padding: 15px;
          }

          .supervisor-brand {
            padding-bottom: 12px;
          }

          .supervisor-nav-label {
            margin-top: 15px;
          }

          .supervisor-nav {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .supervisor-nav button {
            justify-content: center;
            text-align: center;
            padding: 10px 5px;
            font-size: 11px;
          }

          .supervisor-nav-count {
            margin-left: 4px;
          }

          .supervisor-sidebar-footer {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 10px;
            margin-top: 15px;
          }

          .supervisor-signout {
            width: auto;
            margin-top: 0;
          }

          .supervisor-topbar {
            padding: 14px 18px;
          }

          .supervisor-main-content {
            padding: 18px 12px;
          }

          .supervisor-stat-grid {
            gap: 10px;
          }

          .supervisor-stat-card {
            padding: 14px;
          }

          .supervisor-card-heading,
          .supervisor-toolbar {
            align-items: stretch;
            flex-direction: column;
          }

          .supervisor-toolbar input,
          .supervisor-toolbar select {
            max-width: none;
          }

          .supervisor-review-panel {
            padding: 20px 16px;
          }
        }
      `}</style>
    </div>
  );
}
