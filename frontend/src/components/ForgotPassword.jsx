
import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setMessage("");
    setError("");
    setLoading(true);

    try {
      const response = await api.post("/auth/forgot-password/", {
        email: email.trim(),
      });

      setMessage(
        response.data.message ||
          "If an account matches that email address, a password reset link has been sent."
      );
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to process your request. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrap">
      <form className="card auth-card" onSubmit={submit}>
        <Link to="/login">← Back to sign in</Link>

        <h2 className="mt-3">Forgot Password?</h2>

        <p className="text-secondary">
          Enter the email address registered with your ARMS account.
          We will send you a password reset link if an account matches.
        </p>

        {error && (
          <div className="alert alert-danger">{error}</div>
        )}

        {message && (
          <div className="alert alert-success">{message}</div>
        )}

        <label className="form-label">Email address</label>

        <input
          type="email"
          className="form-control mb-3"
          placeholder="Enter your registered email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />

        <button
          type="submit"
          className="btn btn-primary w-100"
          disabled={loading}
        >
          {loading ? "Sending..." : "Send Reset Link"}
        </button>

        <p className="small text-center mt-3 mb-0">
          Remember your password?{" "}
          <Link to="/login">Sign in</Link>
        </p>
      </form>
    </div>
  );
}
