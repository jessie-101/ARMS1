
import { useEffect, useState } from "react";
import api from "../services/api";

function getList(response) {
  const data = response.data;
  return Array.isArray(data) ? data : data.results || [];
}

function getFullName(account) {
  return [account.first_name, account.last_name]
    .filter(Boolean)
    .join(" ") || account.username;
}

export default function StudentSupervisorAssignment({
  students,
  supervisors,
}) {
  const [attachments, setAttachments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadAttachments() {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/attachments/");
      setAttachments(getList(response));
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to load student attachment records."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAttachments();
  }, []);

  function getStudentAttachment(studentId) {
    return attachments
      .filter((item) => Number(item.student) === Number(studentId))
      .sort(
        (a, b) =>
          new Date(b.created_at) - new Date(a.created_at)
      )[0];
  }

  async function assignSupervisor(attachment, supervisorId) {
    setSavingId(attachment.id);
    setError("");
    setSuccess("");

    try {
      await api.patch(`/attachments/${attachment.id}/`, {
        academic_supervisor: supervisorId
          ? Number(supervisorId)
          : null,
      });

      setSuccess("University supervisor assigned successfully.");
      await loadAttachments();
    } catch (err) {
      const data = err.response?.data;

      setError(
        data?.detail ||
        (typeof data === "object"
          ? Object.entries(data)
              .map(([field, value]) =>
                `${field}: ${Array.isArray(value) ? value.join(", ") : value}`
              )
              .join(" | ")
          : "Unable to assign university supervisor.")
      );
    } finally {
      setSavingId(null);
    }
  }

  if (loading) {
    return <p className="text-muted">Loading attachment records...</p>;
  }

  return (
    <div className="card border-0 shadow-sm">
      <div className="card-body">
        <div className="mb-3">
          <h5 className="fw-bold mb-1">Student Supervisor Assignment</h5>
          <p className="text-muted mb-0">
            Assign university supervisors to students with attachment records.
          </p>
        </div>

        {error && (
          <div className="alert alert-danger">{error}</div>
        )}

        {success && (
          <div className="alert alert-success">{success}</div>
        )}

        <div className="table-responsive">
          <table className="table table-hover align-middle">
            <thead>
              <tr>
                <th>Registration Number</th>
                <th>Student</th>
                <th>Attachment Organization</th>
                <th>University Supervisor</th>
              </tr>
            </thead>

            <tbody>
              {students.map((student) => {
                const attachment = getStudentAttachment(student.id);

                return (
                  <tr key={student.id}>
                    <td>
                      {student.registration_number || student.username}
                    </td>

                    <td>{getFullName(student)}</td>

                    <td>
                      {attachment?.organization_name || "No attachment record"}
                    </td>

                    <td style={{ minWidth: "230px" }}>
                      {!attachment ? (
                        <span className="text-muted">
                          Not available
                        </span>
                      ) : (
                        <select
                          className="form-select"
                          value={attachment.academic_supervisor || ""}
                          disabled={savingId === attachment.id}
                          onChange={(event) =>
                            assignSupervisor(
                              attachment,
                              event.target.value
                            )
                          }
                        >
                          <option value="">Unassigned</option>

                          {supervisors.map((supervisor) => (
                            <option
                              key={supervisor.id}
                              value={supervisor.id}
                            >
                              {getFullName(supervisor)}
                            </option>
                          ))}
                        </select>
                      )}

                      {savingId === attachment?.id && (
                        <small className="text-muted">
                          Saving assignment...
                        </small>
                      )}
                    </td>
                  </tr>
                );
              })}

              {students.length === 0 && (
                <tr>
                  <td colSpan="4" className="text-center text-muted py-4">
                    No students found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <button
          className="btn btn-outline-secondary btn-sm"
          onClick={loadAttachments}
          disabled={loading || savingId !== null}
        >
          Refresh attachment records
        </button>
      </div>
    </div>
  );
}
