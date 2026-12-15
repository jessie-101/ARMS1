
import { useEffect, useState } from "react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const emptyForm = {
  student: "",
  technical_skills: "",
  communication: "",
  punctuality: "",
  remarks: "",
};

function getRecords(data) {
  return Array.isArray(data) ? data : data?.results || [];
}

function studentName(item) {
  return (
    item.student_name ||
    item.student_details?.full_name ||
    item.student_details?.username ||
    `Student #${item.student}`
  );
}

export default function EvaluationsSection() {
  const { user } = useAuth();

  const [evaluations, setEvaluations] = useState([]);
  const [attachments, setAttachments] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const role = user?.role;
  const isSupervisor = role === "supervisor";
  const isAdmin = role === "admin" || user?.is_staff;

  const navy = "#142D4E";
  const gold = "#C49A43";

  const cardStyle = {
    background: "#FFFFFF",
    border: "1px solid #E5EAF0",
    borderRadius: "8px",
    padding: "24px",
    marginBottom: "20px",
  };

  const headingStyle = {
    color: navy,
    fontWeight: 700,
  };

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const evaluationResponse = await api.get("/evaluations/");
      setEvaluations(getRecords(evaluationResponse.data));

      if (isSupervisor) {
        const attachmentResponse = await api.get("/attachments/");
        const records = getRecords(attachmentResponse.data);

        const assignedStudents = records.filter(
          (item) =>
            item.student &&
            (
              !item.academic_supervisor ||
              String(item.academic_supervisor) === String(user?.id)
            )
        );

        setAttachments(assignedStudents);
      }
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to load evaluation records. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [user?.id, role]);

  function change(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  const total =
    Number(form.technical_skills || 0) +
    Number(form.communication || 0) +
    Number(form.punctuality || 0);

  function startEditing(item) {
    setEditingId(item.id);

    setForm({
      student: String(item.student),
      technical_skills: String(item.technical_skills ?? ""),
      communication: String(item.communication ?? ""),
      punctuality: String(item.punctuality ?? ""),
      remarks: item.remarks || "",
    });

    setError("");
    setMessage("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  function cancelEditing() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setMessage("");
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!form.student) {
      setError("Please select a student.");
      return;
    }

    const scores = [
      form.technical_skills,
      form.communication,
      form.punctuality,
    ];

    if (scores.some((score) => score === "")) {
      setError("Please enter all three assessment scores.");
      return;
    }

    const numericScores = scores.map(Number);

    if (
      numericScores.some(
        (score) =>
          !Number.isInteger(score) || score < 0 || score > 20
      )
    ) {
      setError("Each assessment score must be a whole number between 0 and 20.");
      return;
    }

    const payload = {
      technical_skills: Number(form.technical_skills),
      communication: Number(form.communication),
      punctuality: Number(form.punctuality),
      remarks: form.remarks,
    };

    try {
      setSaving(true);

      if (editingId) {
        await api.patch(`/evaluations/${editingId}/`, payload);

        setMessage("Evaluation updated successfully.");
        setEditingId(null);
        setForm(emptyForm);
      } else {
        await api.post("/evaluations/", {
          ...payload,
          student: Number(form.student),
          evaluation_date: new Date().toISOString().slice(0, 10),
        });

        setForm(emptyForm);
        setMessage("Student evaluation submitted successfully.");
      }

      await loadData();
    } catch (err) {
      const data = err.response?.data;

      setError(
        data?.detail ||
          data?.non_field_errors?.[0] ||
          data?.remarks?.[0] ||
          data?.technical_skills?.[0] ||
          data?.communication?.[0] ||
          data?.punctuality?.[0] ||
          JSON.stringify(data || "Could not save the evaluation.")
      );
    } finally {
      setSaving(false);
    }
  }

  function scoreInput(field, label) {
    return (
      <div className="col-md-4" key={field}>
        <label className="form-label fw-semibold">
          {label} <span className="text-secondary">(out of 20)</span>
        </label>

        <input
          type="number"
          className="form-control"
          min="0"
          max="20"
          step="1"
          value={form[field]}
          onChange={(event) => change(field, event.target.value)}
          required
        />
      </div>
    );
  }

  function evaluationTable(records) {
    if (!records.length) {
      return (
        <p className="text-secondary mb-0">
          No evaluation records are available.
        </p>
      );
    }

    return (
      <div className="table-responsive">
        <table className="table table-hover align-middle">
          <thead>
            <tr>
              {isAdmin && <th>Student</th>}
              <th>Technical Skills</th>
              <th>Communication</th>
              <th>Punctuality</th>
              <th>Total / 60</th>
              <th>Supervisor</th>
              <th>Date</th>
              <th>Remarks</th>
              {isSupervisor && <th>Action</th>}
            </tr>
          </thead>

          <tbody>
            {records.map((item) => (
              <tr key={item.id}>
                {isAdmin && <td>{studentName(item)}</td>}

                <td>{item.technical_skills ?? "—"} / 20</td>
                <td>{item.communication ?? "—"} / 20</td>
                <td>{item.punctuality ?? "—"} / 20</td>

                <td className="fw-bold" style={{ color: navy }}>
                  {item.overall_score ?? "—"} / 60
                </td>

                <td>{item.supervisor_name || "—"}</td>
                <td>{item.evaluation_date || "—"}</td>

                <td style={{ minWidth: "200px", maxWidth: "300px" }}>
                  {item.remarks || "No remarks provided."}
                </td>

                {isSupervisor && (
                  <td>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-primary"
                      onClick={() => startEditing(item)}
                    >
                      Edit Evaluation
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="card p-5 text-center">
        <div className="spinner-border mx-auto mb-3" role="status" />
        <p className="text-secondary mb-0">
          Loading evaluation records...
        </p>
      </div>
    );
  }

  return (
    <div>
      <div
        className="p-4 mb-4"
        style={{
          ...cardStyle,
          borderLeft: `4px solid ${gold}`,
        }}
      >
        <p
          className="small fw-semibold mb-1"
          style={{ color: gold, letterSpacing: "1px" }}
        >
          ATTACHMENT ASSESSMENT
        </p>

        <h3 style={headingStyle}>Evaluations</h3>

        <p className="text-secondary mb-3">
          Assessment of student performance during industrial attachment.
        </p>

        <div className="row g-3">
          {[
            ["Technical Skills", 20],
            ["Communication", 20],
            ["Punctuality", 20],
          ].map(([label, marks]) => (
            <div className="col-md-4" key={label}>
              <div className="p-3 rounded" style={{ background: "#F5F7FA" }}>
                <div className="small text-secondary">{label}</div>
                <div className="fs-5 fw-bold" style={{ color: navy }}>
                  {marks} marks
                </div>
              </div>
            </div>
          ))}
        </div>

        <p className="small text-secondary mt-3 mb-0">
          Supervisor assessment: 60 marks. Final attachment report:
          40 marks. Combined assessment: 100 marks.
        </p>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {message && (
        <div className="alert alert-success" role="alert">
          {message}
        </div>
      )}

      {isSupervisor && (
        <>
          <section style={cardStyle}>
            <h5 style={headingStyle}>
              {editingId ? "Edit Student Evaluation" : "Assess Assigned Student"}
            </h5>

            <p className="text-secondary small">
              {editingId
                ? "Correct the assessment marks or remarks and save your changes."
                : "Select a student assigned to you and enter the assessment marks."}
            </p>

            <form onSubmit={submit}>
              <div className="mb-3">
                <label className="form-label fw-semibold">
                  Select student
                </label>

                <select
                  className="form-select"
                  value={form.student}
                  onChange={(event) => change("student", event.target.value)}
                  disabled={Boolean(editingId)}
                  required
                >
                  <option value="">Choose student</option>

                  {attachments.map((item) => {
                    const alreadyEvaluated = evaluations.some(
                      (evaluation) =>
                        String(evaluation.student) === String(item.student)
                    );

                    return (
                      <option
                        key={item.id}
                        value={item.student}
                        disabled={!editingId && alreadyEvaluated}
                      >
                        {item.student_name || `Student #${item.student}`}
                        {alreadyEvaluated && !editingId
                          ? " (Already evaluated)"
                          : ""}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="row g-3">
                {scoreInput("technical_skills", "Technical Skills")}
                {scoreInput("communication", "Communication")}
                {scoreInput("punctuality", "Punctuality")}
              </div>

              <div
                className="p-3 mt-4 mb-3 rounded"
                style={{ background: "#F5F7FA" }}
              >
                <span className="text-secondary">
                  Supervisor assessment total
                </span>

                <div className="fs-4 fw-bold" style={{ color: navy }}>
                  {total} / 60
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold">
                  Supervisor remarks
                </label>

                <textarea
                  className="form-control"
                  rows="4"
                  value={form.remarks}
                  onChange={(event) => change("remarks", event.target.value)}
                  placeholder="Enter comments on the student's performance..."
                />
              </div>

              <div className="d-flex flex-wrap gap-2">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Save Changes"
                      : "Submit Evaluation"}
                </button>

                {editingId && (
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={cancelEditing}
                    disabled={saving}
                  >
                    Cancel Editing
                  </button>
                )}
              </div>
            </form>
          </section>

          <section style={cardStyle}>
            <h5 style={headingStyle}>Submitted Evaluations</h5>
            {evaluationTable(evaluations)}
          </section>
        </>
      )}

      {!isSupervisor && !isAdmin && (
        <section style={cardStyle}>
          <h5 style={headingStyle}>My Assessment Results</h5>

          {evaluations.length === 0 ? (
            <p className="text-secondary mb-0">
              Your supervisor has not submitted an evaluation yet.
            </p>
          ) : (
            evaluations.map((item) => (
              <div key={item.id} className="mb-4">
                <div className="row g-3 mb-3">
                  {[
                    ["Technical Skills", item.technical_skills],
                    ["Communication", item.communication],
                    ["Punctuality", item.punctuality],
                  ].map(([label, score]) => (
                    <div className="col-md-4" key={label}>
                      <div
                        className="p-3 rounded"
                        style={{ background: "#F5F7FA" }}
                      >
                        <div className="small text-secondary">{label}</div>
                        <div className="fs-5 fw-bold" style={{ color: navy }}>
                          {score ?? "—"} / 20
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div
                  className="p-3 rounded mb-3"
                  style={{ background: "#F5F7FA" }}
                >
                  <div className="text-secondary small">
                    Supervisor assessment total
                  </div>
                  <div className="fs-3 fw-bold" style={{ color: navy }}>
                    {item.overall_score ?? "—"} / 60
                  </div>
                </div>

                <p>
                  <strong>Supervisor:</strong>{" "}
                  {item.supervisor_name || "Not provided"}
                </p>

                <p>
                  <strong>Assessment date:</strong>{" "}
                  {item.evaluation_date || "Not provided"}
                </p>

                <div>
                  <strong>Supervisor remarks</strong>
                  <p className="text-secondary mt-1">
                    {item.remarks || "No remarks provided."}
                  </p>
                </div>
              </div>
            ))
          )}

          <p className="small text-secondary mb-0">
            The final report contributes a separate 40 marks to the
            overall attachment assessment.
          </p>
        </section>
      )}

      {isAdmin && (
        <section style={cardStyle}>
          <h5 style={headingStyle}>All Student Evaluations</h5>
          {evaluationTable(evaluations)}
        </section>
      )}
    </div>
  );
}
