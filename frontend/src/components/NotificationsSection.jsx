
import { useEffect, useState } from "react";
import api from "../services/api";

export default function NotificationsSection() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState(null);

  const loadNotifications = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/notifications/");
      const data = Array.isArray(response.data)
        ? response.data
        : response.data.results || [];

      setNotifications(data);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to load notifications."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const markAsRead = async (id) => {
    try {
      setSavingId(id);
      setError("");

      await api.post(`/notifications/${id}/mark_read/`);

      setNotifications((previous) =>
        previous.map((item) =>
          item.id === id
            ? { ...item, is_read: true }
            : item
        )
      );
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to mark notification as read."
      );
    } finally {
      setSavingId(null);
    }
  };

  const unreadCount = notifications.filter(
    (item) => !item.is_read
  ).length;

  const styles = {
    page: {
      maxWidth: "1100px",
      color: "#263445",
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
      padding: "18px 20px",
      marginBottom: "14px",
    },
    button: {
      background: "#173b63",
      color: "#fff",
      border: "none",
      borderRadius: "5px",
      padding: "9px 15px",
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
  };

  if (loading) {
    return <p>Loading notifications...</p>;
  }

  return (
    <div style={styles.page}>
      <h2 style={styles.heading}>Notifications</h2>

      <p style={styles.description}>
        View important updates about your industrial attachment.
      </p>

      {error && (
        <div style={styles.error}>{error}</div>
      )}

      <div style={{
        marginBottom: "18px",
        color: "#687586",
        fontSize: "14px",
      }}>
        {unreadCount} unread notification
        {unreadCount === 1 ? "" : "s"}
      </div>

      {notifications.length === 0 ? (
        <div style={styles.card}>
          <p style={{
            margin: 0,
            color: "#687586",
          }}>
            You have no notifications yet.
          </p>
        </div>
      ) : (
        notifications.map((item) => (
          <div
            key={item.id}
            style={{
              ...styles.card,
              borderLeft: item.is_read
                ? "3px solid #d5dce4"
                : "3px solid #c49a45",
              background: item.is_read
                ? "#fff"
                : "#f9fbfd",
            }}
          >
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "10px",
            }}>
              <strong style={{ color: "#173b63" }}>
                {item.is_read ? "Read" : "Unread"}
              </strong>

              <span style={{
                fontSize: "13px",
                color: "#687586",
              }}>
                {item.created_at
                  ? new Date(item.created_at).toLocaleString()
                  : ""}
              </span>
            </div>

            <p style={{
              lineHeight: 1.6,
              margin: "13px 0",
            }}>
              {item.message}
            </p>

            {!item.is_read && (
              <button
                style={{
                  ...styles.button,
                  opacity: savingId === item.id ? 0.7 : 1,
                }}
                disabled={savingId === item.id}
                onClick={() => markAsRead(item.id)}
              >
                {savingId === item.id
                  ? "Saving..."
                  : "Mark as read"}
              </button>
            )}
          </div>
        ))
      )}
    </div>
  );
}
