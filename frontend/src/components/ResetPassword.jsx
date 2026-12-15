
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "../services/api";

export default function ResetPassword() {
  const location = useLocation();
  const navigate = useNavigate();

  const params = new URLSearchParams(location.search);
  const uid = params.get("uid");
  const token = params.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setMessage("");
    setError("");

    if (!uid || !token) {
      setError("This password reset link is invalid or incomplete.");
      return;
    }

    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await api.post("/auth/reset-password/", {
        uid,
        token,
        new_password: password,
      });

      setMessage(
        response.data.message ||
          "Your password has been reset successfully."
      );

      setTimeout(() => navigate("/login"), 2000);
    } catch (err) {
      const data = err.response?.data;

      let errorMessage = "Password reset failed. Please try again.";

      if (data?.detail) {
        errorMessage = data.detail;
      } else if (data?.new_password) {
        errorMessage = Array.isArray(data.new_password)
          ? data.new_password.join(" ")
          : String(data.new_password);
      }

      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrap">
      <form className="card auth-card" onSubmit={submit}>
        <Link to="/login">← Back to sign in</Link>

        <h2 className="mt-3">Reset Password</h2>

        <p className="text-secondary">
          Create a new password for your ARMS account.
        </p>

        {error && (
          <div className="alert alert-danger">{error}</div>
        )}

        {message && (
          <div className="alert alert-success">{message}</div>
        )}

        <label className="form-label">New password</label>

        <input
          type="password"
          className="form-control mb-3"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          minLength={8}
          autoComplete="new-password"
          required
        />

        <label className="form-label">Confirm new password</label>

        <input
          type="password"
          className="form-control mb-3"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          minLength={8}
          autoComplete="new-password"
          required
        />

        <button
          type="submit"
          className="btn btn-primary w-100"
          disabled={loading || !uid || !token}
        >
          {loading ? "Resetting..." : "Reset Password"}
        </button>
      </form>
    </div>
  );
}
