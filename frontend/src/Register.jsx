import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Building2, Mail, Lock, ArrowRight } from "lucide-react";
import { registerUser } from "./api/auth";
import "./Login.css";

function Register() {
  const navigate = useNavigate();

  const [businessName, setBusinessName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      await registerUser({
        business_name: businessName,
        email,
        password,
      });

      alert("Registration successful! Please log in.");
      navigate("/login");
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Registration failed. Please try again."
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
            Start Growing.
            <br />
            Manage Smarter.
          </h1>
          <p>
            Create your business account and manage
            customers, orders, payments and inventory
            from one place.
          </p>
        </div>

        <p className="login-footer">
          © 2026 CustomerConnect
        </p>
      </div>

      <div className="login-right">
        <div className="login-card">
          <h1>Create Account</h1>

          <p className="login-subtitle">
            Register your business with CustomerConnect
          </p>

          <form onSubmit={handleSubmit}>
            <label>Business Name</label>

            <div className="login-input">
              <Building2 size={19} />
              <input
                type="text"
                placeholder="Enter business name"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                minLength={2}
                maxLength={150}
                required
              />
            </div>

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
                placeholder="Create a password (minimum 8 characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                maxLength={128}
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
              {loading ? "Creating account..." : "Create Account"}
              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

          <p className="signup-text">
            Already have an account?{" "}
            <span onClick={() => navigate("/login")}>
              Sign In
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Register;
