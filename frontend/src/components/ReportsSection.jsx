
import { useEffect, useState } from "react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function ReportsSection() {
  const { user } = useAuth();

  const [report, setReport] = useState(null);
  const [reports, setReports] = useState([]);
  const [file, setFile] = useState(null);
  const [reportName, setReportName] = useState("Final Attachment Report");
  const [comment, setComment] = useState("");
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [previewId, setPreviewId] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [previewLoading, setPreviewLoading] = useState(false);

  const isSupervisor = user?.role === "supervisor";

  const isAdmin = [
    "admin",
    "university_admin",
    "platform_admin",
  ].includes(user?.role) || user?.is_staff;

  const loadReports = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/reports/");

      const data = Array.isArray(response.data)
        ? response.data
        : response.data.results || [];

      if (isSupervisor || isAdmin) {
        setReports(data);
      } else {
        setReport(data[0] || null);
      }
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to load attachment reports."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        window.URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const isPdf = (selectedFile) => {
    return (
      selectedFile &&
      (
        selectedFile.type === "application/pdf" ||
        selectedFile.name.toLowerCase().endsWith(".pdf")
      )
    );
  };

  const uploadReport = async (event) => {
    event.preventDefault();

    if (!file || !isPdf(file)) {
      setError("Please select a valid PDF report.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const formData = new FormData();
      formData.append("file", file);
      formData.append("report_name", reportName);

      if (report) {
        await api.put(`/reports/${report.id}/`, formData);
        setSuccess(
          "Your new report file has been submitted successfully."
        );
      } else {
        await api.post("/reports/", formData);
        setSuccess("Your attachment report has been submitted.");
      }

      closePreview();
      setFile(null);
      setEditing(false);

      await loadReports();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Report submission failed. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const reviewReport = async (item, nextStatus) => {
    if (
      nextStatus === "Corrections required" &&
      !comment.trim()
    ) {
      setError(
        "Enter the corrections required before returning the report."
      );
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await api.patch(`/reports/${item.id}/`, {
        status: nextStatus,
        supervisor_comment: comment,
      });

      setComment("");
      setSuccess("Report review saved successfully.");

      await loadReports();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to update the report review."
      );
    } finally {
      setSaving(false);
    }
  };

  const closePreview = () => {
    setPreviewId(null);
    setPreviewUrl("");
  };

  const viewReport = async (item) => {
    if (previewId === item.id) {
      closePreview();
      return;
    }

    try {
      setPreviewLoading(true);
      setError("");

      closePreview();

      const response = await api.get(item.file, {
        responseType: "blob",
      });

      const pdfBlob = new Blob(
        [response.data],
        { type: "application/pdf" }
      );

      const objectUrl = window.URL.createObjectURL(pdfBlob);

      setPreviewUrl(objectUrl);
      setPreviewId(item.id);
    } catch {
      setError(
        "Unable to open the report. Please check file access."
      );
    } finally {
      setPreviewLoading(false);
    }
  };

  const downloadFile = async (url, name) => {
    try {
      const response = await api.get(url, {
        responseType: "blob",
      });

      const objectUrl = window.URL.createObjectURL(response.data);
      const link = document.createElement("a");

      link.href = objectUrl;
      link.download = name || "attachment-report.pdf";

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(objectUrl);
    } catch {
      setError("Unable to download the report.");
    }
  };

  const statusStyle = (value) => {
    const statusStyles = {
      Submitted: {
        background: "#e8f1ff",
        color: "#2457a6",
      },
      "Under review": {
        background: "#fff4dc",
        color: "#946200",
      },
      "Corrections required": {
        background: "#fdebea",
        color: "#b42318",
      },
      Resubmitted: {
        background: "#e8f1ff",
        color: "#2457a6",
      },
      Approved: {
        background: "#e7f5ec",
        color: "#187442",
      },
    };

    return statusStyles[value] || {
      background: "#f1f3f5",
      color: "#495057",
    };
  };

  const styles = {
    page: {
      color: "#263445",
      maxWidth: "1100px",
    },
    heading: {
      fontSize: "25px",
      fontWeight: 700,
      color: "#142d4e",
      marginBottom: "8px",
    },
    description: {
      color: "#687586",
      marginBottom: "24px",
    },
    card: {
      background: "#fff",
      border: "1px solid #e2e7ed",
      borderRadius: "8px",
      padding: "22px",
      marginBottom: "20px",
    },
    label: {
      display: "block",
      fontWeight: 600,
      marginBottom: "7px",
      fontSize: "14px",
    },
    input: {
      width: "100%",
      padding: "11px",
      border: "1px solid #cbd3dc",
      borderRadius: "5px",
      marginBottom: "17px",
      boxSizing: "border-box",
    },
    button: {
      background: "#173b63",
      color: "#fff",
      border: "none",
      borderRadius: "5px",
      padding: "11px 18px",
      cursor: "pointer",
      fontWeight: 600,
    },
    secondary: {
      background: "#e9eef4",
      color: "#173b63",
      border: "1px solid #d4dce5",
      borderRadius: "5px",
      padding: "9px 14px",
      cursor: "pointer",
      fontWeight: 600,
    },
    error: {
      background: "#fdebea",
      color: "#a61b1b",
      padding: "12px",
      borderRadius: "5px",
      marginBottom: "16px",
    },
    success: {
      background: "#e7f5ec",
      color: "#187442",
      padding: "12px",
      borderRadius: "5px",
      marginBottom: "16px",
    },
  };

  // Render each report directly instead of creating a nested
  // React component. This keeps file selection stable on updates.
  const renderReportCard = (item) => (
    <div key={item.id} style={styles.card}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <h3 style={{ color: "#173b63", margin: 0 }}>
          {item.report_name}
        </h3>

        <span
          style={{
            ...statusStyle(item.status),
            padding: "6px 11px",
            borderRadius: "4px",
            fontSize: "13px",
            fontWeight: 600,
          }}
        >
          {item.status}
        </span>
      </div>

      <p style={{ color: "#687586", fontSize: "14px" }}>
        Student: {item.student_name}
      </p>

      {item.supervisor_comment && (
        <div
          style={{
            background: "#f5f7fa",
            padding: "12px",
            borderLeft: "3px solid #c49a45",
            margin: "15px 0",
          }}
        >
          <strong>Supervisor comments</strong>
          <p>{item.supervisor_comment}</p>
        </div>
      )}

      {item.file && (
        <>
          <div
            style={{
              display: "flex",
              gap: "10px",
              flexWrap: "wrap",
              marginTop: "15px",
            }}
          >
            <button
              type="button"
              style={styles.button}
              onClick={() => viewReport(item)}
              disabled={previewLoading}
            >
              {previewLoading && previewId === null
                ? "Opening..."
                : previewId === item.id
                  ? "Close Preview"
                  : "View Report"}
            </button>

            <button
              type="button"
              style={styles.secondary}
              onClick={() =>
                downloadFile(
                  item.file,
                  `${item.report_name}.pdf`
                )
              }
            >
              Download PDF
            </button>

            {!isSupervisor &&
              !isAdmin &&
              item.status !== "Approved" && (
                <button
                  type="button"
                  style={styles.secondary}
                  onClick={() => {
                    setEditing(true);
                    setFile(null);
                    setError("");
                    setSuccess("");
                  }}
                >
                  Edit Report
                </button>
              )}
          </div>

          {previewId === item.id && previewUrl && (
            <div
              style={{
                marginTop: "20px",
                border: "1px solid #d9e0e8",
                borderRadius: "6px",
                overflow: "hidden",
                background: "#e9edf2",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "12px 15px",
                  background: "#173b63",
                  color: "#fff",
                  gap: "10px",
                  flexWrap: "wrap",
                }}
              >
                <strong style={{ fontSize: "13px" }}>
                  {item.report_name}
                </strong>

                <button
                  type="button"
                  onClick={closePreview}
                  style={{
                    background: "transparent",
                    border: "1px solid rgba(255,255,255,.5)",
                    color: "#fff",
                    borderRadius: "4px",
                    padding: "5px 10px",
                    cursor: "pointer",
                  }}
                >
                  Close
                </button>
              </div>

              <iframe
                title={`PDF preview - ${item.report_name}`}
                src={previewUrl}
                style={{
                  display: "block",
                  width: "100%",
                  height: "750px",
                  border: "none",
                  background: "#fff",
                }}
              />
            </div>
          )}
        </>
      )}

      {!isSupervisor && !isAdmin && editing && (
        <form
          onSubmit={uploadReport}
          style={{
            marginTop: "22px",
            padding: "18px",
            background: "#f5f7fa",
            border: "1px solid #e2e7ed",
            borderRadius: "6px",
          }}
        >
          <h4 style={{ color: "#173b63", marginTop: 0 }}>
            Replace Attachment Report
          </h4>

          <p style={{ color: "#687586", fontSize: "14px" }}>
            Select a completely new PDF file to replace your current report.
          </p>

          <label style={styles.label}>
            Select new PDF report
          </label>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              flexWrap: "wrap",
              padding: "10px",
              border: "1px solid #cbd3dc",
              borderRadius: "5px",
              background: "#fff",
              marginBottom: "17px",
            }}
          >
            <label
              htmlFor="replace-report-file"
              style={{
                ...styles.button,
                display: "inline-block",
                margin: 0,
                cursor: "pointer",
              }}
            >
              Choose File
            </label>

            <span
              style={{
                fontSize: "14px",
                color: file ? "#187442" : "#687586",
                overflowWrap: "anywhere",
              }}
            >
              {file ? file.name : "No file chosen"}
            </span>

            <input
              id="replace-report-file"
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) =>
                setFile(e.target.files?.[0] || null)
              }
              required
              style={{ display: "none" }}
            />
          </div>

          <div
            style={{
              display: "flex",
              gap: "10px",
              flexWrap: "wrap",
            }}
          >
            <button
              type="submit"
              style={styles.button}
              disabled={saving || !file}
            >
              {saving ? "Replacing..." : "Replace Report"}
            </button>

            <button
              type="button"
              style={styles.secondary}
              disabled={saving}
              onClick={() => {
                setEditing(false);
                setFile(null);
                setError("");
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {item.review_history?.length > 0 && (
        <div style={{ marginTop: "18px" }}>
          <strong>Review history</strong>

          {item.review_history.map((review) => (
            <div
              key={review.id}
              style={{
                padding: "10px 0",
                borderBottom: "1px solid #edf0f3",
                fontSize: "14px",
              }}
            >
              <strong>{review.status}</strong>
              <p>{review.comment || "No additional comments."}</p>
            </div>
          ))}
        </div>
      )}

      {isSupervisor && (
        <div style={{ marginTop: "22px" }}>
          <label style={styles.label}>
            Review comments
          </label>

          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            style={styles.input}
            placeholder="Enter feedback or corrections required..."
          />

          <div
            style={{
              display: "flex",
              gap: "10px",
              flexWrap: "wrap",
            }}
          >
            <button
              type="button"
              style={styles.secondary}
              disabled={saving}
              onClick={() =>
                reviewReport(item, "Under review")
              }
            >
              Under review
            </button>

            <button
              type="button"
              style={{
                ...styles.secondary,
                color: "#a61b1b",
              }}
              disabled={saving}
              onClick={() =>
                reviewReport(item, "Corrections required")
              }
            >
              Request corrections
            </button>

            <button
              type="button"
              style={styles.button}
              disabled={saving}
              onClick={() =>
                reviewReport(item, "Approved")
              }
            >
              Approve report
            </button>
          </div>
        </div>
      )}
    </div>
  );

  if (loading) {
    return <p>Loading attachment reports...</p>;
  }

  return (
    <div style={styles.page}>
      <h2 style={styles.heading}>
        {isSupervisor || isAdmin
          ? "Attachment Reports"
          : "My Attachment Report"}
      </h2>

      <p style={styles.description}>
        Submit, track and review final industrial attachment reports.
      </p>

      {error && (
        <div style={styles.error}>{error}</div>
      )}

      {success && (
        <div style={styles.success}>{success}</div>
      )}

      {!isSupervisor && !isAdmin && (
        <>
          {report && renderReportCard(report)}

          {!report && (
            <div style={styles.card}>
              <h3
                style={{
                  color: "#173b63",
                  marginTop: 0,
                }}
              >
                Submit Final Report
              </h3>

              <p style={{ color: "#687586", fontSize: "14px" }}>
                Upload your independently prepared final attachment report
                in PDF format, following your university guidelines.
              </p>

              <form onSubmit={uploadReport}>
                <label style={styles.label}>
                  Report title
                </label>

                <input
                  value={reportName}
                  onChange={(e) =>
                    setReportName(e.target.value)
                  }
                  required
                  style={styles.input}
                />

                <label style={styles.label}>
                  PDF document
                </label>

                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(e) =>
                    setFile(e.target.files?.[0] || null)
                  }
                  required
                  style={styles.input}
                />

                <button
                  type="submit"
                  style={styles.button}
                  disabled={saving || !file}
                >
                  {saving ? "Submitting..." : "Submit report"}
                </button>
              </form>
            </div>
          )}

          {report?.status === "Approved" && (
            <div style={styles.success}>
              Your final attachment report has been approved.
            </div>
          )}
        </>
      )}

      {(isSupervisor || isAdmin) && (
        reports.length ? (
          reports.map((item) => renderReportCard(item))
        ) : (
          <div style={styles.card}>
            No attachment reports have been submitted yet.
          </div>
        )
      )}
    </div>
  );
}
