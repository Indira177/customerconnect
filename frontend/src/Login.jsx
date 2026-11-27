import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Mail, Lock, ArrowRight } from "lucide-react";
import { loginUser } from "./api/auth";
import "./Login.css";

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await loginUser({ email, password });

      localStorage.setItem("access_token", data.access_token);

      window.location.href = "/";
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Login failed. Please check your email and password."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-left">
        <div className="login-brand">
          <div className="login-logo">C</div>
          <h2>CustomerConnect</h2>
        </div>

        <div className="login-message">
          <h1>
            Manage Better.
            <br />
            Grow Smarter.
          </h1>
          <p>
            Your complete business management solution.
            Manage customers, orders, payments and inventory
            from one place.
          </p>
        </div>

        <p className="login-footer">
          © 2026 CustomerConnect
        </p>
      </div>

      <div className="login-right">
        <div className="login-card">
          <h1>Welcome Back!</h1>

          <p className="login-subtitle">
            Sign in to your business account
          </p>

          <form onSubmit={handleSubmit}>
            <label>Email Address</label>

            <div className="login-input">
              <Mail size={19} />
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <label>Password</label>

            <div className="login-input">
              <Lock size={19} />
              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {error && (
              <p className="login-error">{error}</p>
            )}

            <button
              type="submit"
              className="login-button"
              disabled={loading}
            >
              {loading ? "Signing in..." : "Sign In"}

              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

          <p className="signup-text">
            Don't have an account?{" "}
            <span onClick={() => navigate("/register")}>
              Register your business
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;
