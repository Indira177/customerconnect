import { useEffect, useState } from "react";
import {
  Building2,
  Mail,
  LockKeyhole,
  ShieldCheck,
  Save,
  KeyRound,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import api from "../api/axios";
import AppLayout from "../components/AppLayout";
import "../App.css";

function Settings() {
  const [profile, setProfile] = useState({
    business_name: "",
    email: "",
  });

  const [businessName, setBusinessName] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setError("");
      const response = await api.get("/api/settings/profile");

      setProfile(response.data);
      setBusinessName(response.data.business_name || "");
    } catch (err) {
      setError(
        err.response?.data?.detail || "Failed to load profile."
      );
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    if (businessName.trim().length < 2) {
      setError("Business name must contain at least 2 characters.");
      return;
    }

    try {
      setSavingProfile(true);

      const response = await api.put(
        "/api/settings/profile",
        null,
        {
          params: {
            business_name: businessName.trim(),
          },
        }
      );

      setProfile((previous) => ({
        ...previous,
        business_name: response.data.business_name,
      }));

      setBusinessName(response.data.business_name);
      setMessage("Business profile updated successfully!");
    } catch (err) {
      setError(
        err.response?.data?.detail || "Failed to update profile."
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    if (newPassword.length < 8) {
      setError("New password must contain at least 8 characters.");
      return;
    }

    try {
      setSavingPassword(true);

      await api.put(
        "/api/settings/password",
        null,
        {
          params: {
            current_password: currentPassword,
            new_password: newPassword,
          },
        }
      );

      setMessage("Password changed successfully!");
      setCurrentPassword("");
      setNewPassword("");
    } catch (err) {
      setError(
        err.response?.data?.detail || "Failed to change password."
      );
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <AppLayout>
      <div className="settings-page">
        <style>{`
          .settings-page {
            width: 100%;
            min-width: 0;
          }

          .settings-heading {
            margin-bottom: 25px;
          }

          .settings-heading h1 {
            margin: 0 0 7px;
            font-size: 27px;
            color: #172033;
          }

          .settings-heading p {
            color: #64748b;
            margin: 0;
            font-size: 14px;
          }

          .settings-alert {
            max-width: 850px;
            padding: 13px 16px;
            border-radius: 9px;
            margin-bottom: 18px;
            font-size: 14px;
            font-weight: 600;
            display: flex;
            align-items: flex-start;
            gap: 9px;
            overflow-wrap: anywhere;
          }

          .settings-success {
            color: #166534;
            background: #dcfce7;
            border: 1px solid #bbf7d0;
          }

          .settings-error {
            color: #b91c1c;
            background: #fee2e2;
            border: 1px solid #fecaca;
          }

          .settings-grid {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 20px;
            align-items: start;
          }

          .settings-card {
            background: #fff;
            border: 1px solid #e5e7eb;
            border-radius: 14px;
            padding: 24px;
            box-shadow: 0 3px 12px rgba(15, 23, 42, 0.04);
            min-width: 0;
          }

          .settings-card-header {
            display: flex;
            align-items: center;
            gap: 13px;
            margin-bottom: 8px;
          }

          .settings-icon {
            width: 43px;
            height: 43px;
            flex-shrink: 0;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 11px;
            background: #eff6ff;
            color: #2563eb;
          }

          .settings-card-header h2 {
            margin: 0;
            font-size: 19px;
            color: #111827;
          }

          .settings-card-description {
            color: #64748b;
            font-size: 13px;
            margin: 0 0 22px;
            line-height: 1.5;
          }

          .settings-field {
            margin-bottom: 18px;
            min-width: 0;
          }

          .settings-field label {
            display: block;
            font-size: 13px;
            font-weight: 600;
            color: #374151;
            margin-bottom: 8px;
          }

          .settings-input-wrap {
            position: relative;
          }

          .settings-input-icon {
            position: absolute;
            left: 12px;
            top: 50%;
            transform: translateY(-50%);
            color: #94a3b8;
            pointer-events: none;
          }

          .settings-field input {
            display: block;
            width: 100%;
            height: 45px;
            padding: 10px 12px 10px 40px;
            border: 1px solid #d1d5db;
            border-radius: 8px;
            background: #fff;
            color: #111827;
            font-size: 14px;
            box-sizing: border-box;
            outline: none;
            transition: border-color 0.2s, box-shadow 0.2s;
          }

          .settings-field input:focus {
            border-color: #2563eb;
            box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
          }

          .settings-field input[readonly] {
            background: #f1f5f9;
            color: #64748b;
            cursor: not-allowed;
          }

          .settings-btn {
            width: 100%;
            min-height: 44px;
            border: none;
            border-radius: 8px;
            padding: 11px 16px;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 9px;
            background: #2563eb;
            color: #fff;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            transition: background 0.2s;
          }

          .settings-btn:hover {
            background: #1d4ed8;
          }

          .settings-btn:disabled {
            opacity: 0.6;
            cursor: not-allowed;
          }

          .settings-security-note {
            margin-top: 17px;
            padding: 12px;
            background: #f8fafc;
            border-radius: 8px;
            display: flex;
            align-items: flex-start;
            gap: 9px;
            color: #64748b;
            font-size: 12px;
            line-height: 1.5;
          }

          .settings-security-note svg {
            flex-shrink: 0;
          }

          .settings-loading {
            min-height: 200px;
            display: flex;
            align-items: center;
            justify-content: center;
            color: #64748b;
          }

          @media (max-width: 900px) {
            .settings-grid {
              grid-template-columns: 1fr;
            }

            .settings-card {
              max-width: 650px;
              width: 100%;
              box-sizing: border-box;
            }
          }

          @media (max-width: 600px) {
            .settings-heading h1 {
              font-size: 23px;
            }

            .settings-grid {
              gap: 15px;
            }

            .settings-card {
              padding: 17px;
              border-radius: 11px;
            }

            .settings-card-header h2 {
              font-size: 17px;
            }

            .settings-card-description {
              margin-bottom: 18px;
            }

            .settings-field {
              margin-bottom: 15px;
            }
          }
        `}</style>

        <div className="settings-heading">
          <h1>Settings</h1>
          <p>
            Manage your business account and security settings.
          </p>
        </div>

        {message && (
          <div className="settings-alert settings-success">
            <CheckCircle2 size={18} />
            <span>{message}</span>
          </div>
        )}

        {error && (
          <div className="settings-alert settings-error">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="settings-card settings-loading">
            Loading settings...
          </div>
        ) : (
          <div className="settings-grid">
            <div className="settings-card">
              <div className="settings-card-header">
                <div className="settings-icon">
                  <Building2 size={22} />
                </div>
                <h2>Business Profile</h2>
              </div>

              <p className="settings-card-description">
                Update your business information and account details.
              </p>

              <form onSubmit={updateProfile}>
                <div className="settings-field">
                  <label htmlFor="business-name">Business Name</label>
                  <div className="settings-input-wrap">
                    <Building2
                      className="settings-input-icon"
                      size={17}
                    />
                    <input
                      id="business-name"
                      type="text"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      minLength={2}
                      maxLength={150}
                      placeholder="Enter business name"
                      required
                    />
                  </div>
                </div>

                <div className="settings-field">
                  <label htmlFor="business-email">Email Address</label>
                  <div className="settings-input-wrap">
                    <Mail
                      className="settings-input-icon"
                      size={17}
                    />
                    <input
                      id="business-email"
                      type="email"
                      value={profile.email}
                      readOnly
                    />
                  </div>
                </div>

                <button
                  className="settings-btn"
                  type="submit"
                  disabled={savingProfile}
                >
                  <Save size={17} />
                  {savingProfile ? "Saving..." : "Save Changes"}
                </button>
              </form>
            </div>

            <div className="settings-card">
              <div className="settings-card-header">
                <div className="settings-icon">
                  <LockKeyhole size={22} />
                </div>
                <h2>Change Password</h2>
              </div>

              <p className="settings-card-description">
                Update your password regularly to keep your account secure.
              </p>

              <form onSubmit={changePassword}>
                <div className="settings-field">
                  <label htmlFor="current-password">
                    Current Password
                  </label>
                  <div className="settings-input-wrap">
                    <LockKeyhole
                      className="settings-input-icon"
                      size={17}
                    />
                    <input
                      id="current-password"
                      type="password"
                      value={currentPassword}
                      onChange={(e) =>
                        setCurrentPassword(e.target.value)
                      }
                      placeholder="Enter current password"
                      required
                    />
                  </div>
                </div>

                <div className="settings-field">
                  <label htmlFor="new-password">New Password</label>
                  <div className="settings-input-wrap">
                    <KeyRound
                      className="settings-input-icon"
                      size={17}
                    />
                    <input
                      id="new-password"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      minLength={8}
                      required
                    />
                  </div>
                </div>

                <button
                  className="settings-btn"
                  type="submit"
                  disabled={savingPassword}
                >
                  <ShieldCheck size={17} />
                  {savingPassword ? "Updating..." : "Update Password"}
                </button>
              </form>

              <div className="settings-security-note">
                <ShieldCheck size={17} />
                <span>
                  Use a strong password with at least 8 characters.
                  Never share your password with anyone.
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}

export default Settings;
