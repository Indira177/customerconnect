import { useEffect, useState } from "react";
import {
  Bell,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Package,
  Clock,
  CircleCheck,
  AlertTriangle,
  CalendarDays,
  ListTodo
} from "lucide-react";

import api from "../api/axios";
import AppLayout from "../components/AppLayout";
import "../App.css";

function Reminders() {
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  const initialForm = {
    title: "",
    description: "",
    reminder_type: "Custom",
    due_date: "",
    priority: "Medium"
  };

  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);

  const loadReminders = async () => {
    try {
      setLoading(true);
      const response = await api.get("/api/reminders/");
      setReminders(response.data);
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to load reminders."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReminders();
  }, []);

  const formatDate = (date) =>
    new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const resetForm = () => {
    setForm(initialForm);
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    try {
      const reminderData = {
        ...form,
        due_date: new Date(form.due_date).toISOString()
      };

      if (editingId) {
        await api.put(
          `/api/reminders/${editingId}`,
          reminderData
        );
        setMessage("Reminder updated successfully!");
      } else {
        await api.post("/api/reminders/", reminderData);
        setMessage("Reminder created successfully!");
      }

      resetForm();
      await loadReminders();
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to save reminder."
      );
    }
  };

  const handleEdit = (reminder) => {
    const localDate = new Date(reminder.due_date);
    const timezoneOffset = localDate.getTimezoneOffset() * 60000;

    const localDateTime = new Date(
      localDate.getTime() - timezoneOffset
    ).toISOString().slice(0, 16);

    setForm({
      title: reminder.title,
      description: reminder.description || "",
      reminder_type: reminder.reminder_type,
      due_date: localDateTime,
      priority: reminder.priority
    });

    setEditingId(reminder.id);
    setMessage("");
    setError("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this reminder?")) {
      return;
    }

    setError("");
    setMessage("");

    try {
      await api.delete(`/api/reminders/${id}`);
      setMessage("Reminder deleted successfully!");
      await loadReminders();
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to delete reminder."
      );
    }
  };

  const handleGenerateLowStock = async () => {
    setError("");
    setMessage("");

    try {
      const response = await api.post(
        "/api/reminders/generate/low-stock"
      );

      setMessage(
        `${response.data.new_reminders_created} new low-stock reminder(s) created.`
      );

      await loadReminders();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to generate low-stock reminders."
      );
    }
  };

  const handleStatusChange = async (reminder, newStatus) => {
    setError("");
    setMessage("");

    try {
      await api.put(`/api/reminders/${reminder.id}`, {
        status: newStatus
      });

      setMessage("Reminder status updated!");
      await loadReminders();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to update reminder status."
      );
    }
  };

  const now = new Date();

  const pendingCount = reminders.filter(
    (r) => r.status === "Pending"
  ).length;

  const completedCount = reminders.filter(
    (r) => r.status === "Completed"
  ).length;

  const overdueCount = reminders.filter(
    (r) =>
      r.status === "Pending" &&
      new Date(r.due_date) < now
  ).length;

  const filteredReminders = reminders.filter((reminder) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      reminder.title.toLowerCase().includes(searchText) ||
      reminder.reminder_type.toLowerCase().includes(searchText) ||
      reminder.priority.toLowerCase().includes(searchText);

    const isOverdue =
      reminder.status === "Pending" &&
      new Date(reminder.due_date) < now;

    const matchesFilter =
      filter === "All" ||
      (filter === "Pending" && reminder.status === "Pending") ||
      (filter === "Completed" && reminder.status === "Completed") ||
      (filter === "Overdue" && isOverdue);

    return matchesSearch && matchesFilter;
  });

  const getStatusClass = (status) => {
    if (status === "Completed") return "completed";
    if (status === "Cancelled") return "cancelled";
    return "pending";
  };

  const getPriorityClass = (priority) => {
    if (priority === "High") return "high";
    if (priority === "Low") return "low";
    return "medium";
  };

  if (loading) {
    return (
      <AppLayout
        title="Reminders"
        subtitle="Manage your business tasks and deadlines."
      >
        <div className="reminder-message">Loading reminders...</div>
      </AppLayout>
    );
  }

  return (
    <AppLayout
      title="Reminders"
      subtitle="Manage your business tasks and important deadlines."
    >
      <style>{`
        .reminders-page {
          width: 100%;
          min-width: 0;
          color: #172554;
        }

        .reminders-page * {
          box-sizing: border-box;
        }

        .reminder-stats-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 17px;
          margin-bottom: 23px;
        }

        .reminder-stat-card,
        .reminder-panel {
          min-width: 0;
          background: #fff;
          border: 1px solid #e7eaf0;
          border-radius: 15px;
          box-shadow: 0 3px 12px rgba(15, 23, 42, 0.035);
        }

        .reminder-stat-card {
          padding: 20px;
        }

        .reminder-stat-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 17px;
        }

        .reminder-stat-label {
          color: #64748b;
          font-size: 13px;
          font-weight: 600;
        }

        .reminder-stat-icon {
          width: 42px;
          height: 42px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 12px;
          flex-shrink: 0;
        }

        .reminder-stat-icon.blue {
          color: #2563eb;
          background: #eff6ff;
        }

        .reminder-stat-icon.orange {
          color: #d97706;
          background: #fffbeb;
        }

        .reminder-stat-icon.green {
          color: #059669;
          background: #ecfdf5;
        }

        .reminder-stat-icon.red {
          color: #dc2626;
          background: #fef2f2;
        }

        .reminder-stat-value {
          margin: 0;
          color: #172554;
          font-size: 25px;
          font-weight: 750;
        }

        .reminder-stat-note {
          margin: 7px 0 0;
          color: #94a3b8;
          font-size: 12px;
        }

        .reminder-header-actions {
          display: flex;
          justify-content: flex-end;
          margin-bottom: 20px;
        }

        .reminder-generate-btn,
        .reminder-primary-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 11px 17px;
          border: none;
          border-radius: 9px;
          background: #4f46e5;
          color: white;
          font-size: 13px;
          font-weight: 650;
          cursor: pointer;
          transition: background 0.2s ease;
        }

        .reminder-generate-btn:hover,
        .reminder-primary-btn:hover {
          background: #4338ca;
        }

        .reminder-secondary-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          padding: 10px 15px;
          border: 1px solid #e2e8f0;
          border-radius: 9px;
          background: white;
          color: #475569;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
        }

        .reminder-secondary-btn:hover {
          background: #f8fafc;
        }

        .reminder-panel {
          padding: 23px;
          margin-bottom: 22px;
        }

        .reminder-panel-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 20px;
        }

        .reminder-panel-title {
          margin: 0;
          color: #172554;
          font-size: 17px;
          font-weight: 750;
        }

        .reminder-panel-subtitle {
          margin: 5px 0 0;
          color: #94a3b8;
          font-size: 12px;
        }

        .reminder-panel-icon {
          width: 38px;
          height: 38px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #4f46e5;
          background: #eef2ff;
          border-radius: 11px;
          flex-shrink: 0;
        }

        .reminder-form-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 17px;
        }

        .reminder-form-group {
          min-width: 0;
        }

        .reminder-form-group.full {
          grid-column: 1 / -1;
        }

        .reminder-form-group label {
          display: block;
          margin-bottom: 7px;
          color: #475569;
          font-size: 12px;
          font-weight: 650;
        }

        .reminder-form-group input,
        .reminder-form-group select,
        .reminder-form-group textarea {
          width: 100%;
          min-height: 43px;
          padding: 10px 12px;
          border: 1px solid #dbe1ea;
          border-radius: 9px;
          background: #fff;
          color: #172554;
          font-size: 13px;
          outline: none;
        }

        .reminder-form-group textarea {
          min-height: 90px;
          resize: vertical;
        }

        .reminder-form-group input:focus,
        .reminder-form-group select:focus,
        .reminder-form-group textarea:focus {
          border-color: #818cf8;
          box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
        }

        .reminder-form-actions {
          grid-column: 1 / -1;
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }

        .reminder-alert {
          display: flex;
          align-items: flex-start;
          gap: 9px;
          padding: 13px 15px;
          margin-bottom: 17px;
          border-radius: 10px;
          font-size: 13px;
          line-height: 1.5;
        }

        .reminder-alert svg {
          flex-shrink: 0;
          margin-top: 1px;
        }

        .reminder-alert.success {
          color: #047857;
          background: #ecfdf5;
          border: 1px solid #a7f3d0;
        }

        .reminder-alert.error {
          color: #b91c1c;
          background: #fef2f2;
          border: 1px solid #fecaca;
        }

        .reminder-history-controls {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 17px;
          flex-wrap: wrap;
        }

        .reminder-search-box {
          position: relative;
          flex: 1;
          min-width: 200px;
        }

        .reminder-search-box svg {
          position: absolute;
          left: 12px;
          top: 50%;
          transform: translateY(-50%);
          color: #94a3b8;
        }

        .reminder-search-box input {
          width: 100%;
          min-height: 42px;
          padding: 10px 12px 10px 38px;
          border: 1px solid #dbe1ea;
          border-radius: 9px;
          font-size: 13px;
          outline: none;
        }

        .reminder-search-box input:focus {
          border-color: #818cf8;
        }

        .reminder-filter {
          min-height: 42px;
          min-width: 155px;
          padding: 9px 12px;
          border: 1px solid #dbe1ea;
          border-radius: 9px;
          background: #fff;
          color: #334155;
          font-size: 13px;
        }

        .reminder-table-wrap {
          width: 100%;
          overflow-x: auto;
        }

        .reminder-table {
          width: 100%;
          min-width: 800px;
          border-collapse: collapse;
          white-space: nowrap;
        }

        .reminder-table th,
        .reminder-table td {
          padding: 14px 12px;
          border-bottom: 1px solid #eef0f4;
          text-align: left;
          font-size: 12px;
        }

        .reminder-table th {
          color: #64748b;
          background: #f8fafc;
          font-weight: 700;
        }

        .reminder-table td {
          color: #334155;
        }

        .reminder-table tbody tr:last-child td {
          border-bottom: none;
        }

        .reminder-title-cell {
          max-width: 220px;
          white-space: normal;
        }

        .reminder-title-cell strong {
          display: block;
          color: #172554;
          font-size: 13px;
        }

        .reminder-title-cell small {
          display: block;
          margin-top: 4px;
          color: #94a3b8;
          font-size: 11px;
          overflow-wrap: anywhere;
        }

        .reminder-badge {
          display: inline-flex;
          align-items: center;
          padding: 5px 9px;
          border-radius: 20px;
          font-size: 11px;
          font-weight: 700;
        }

        .reminder-badge.pending {
          color: #c2410c;
          background: #fff7ed;
        }

        .reminder-badge.completed {
          color: #15803d;
          background: #dcfce7;
        }

        .reminder-badge.cancelled {
          color: #475569;
          background: #f1f5f9;
        }

        .reminder-priority {
          font-weight: 700;
          font-size: 12px;
        }

        .reminder-priority.high {
          color: #dc2626;
        }

        .reminder-priority.medium {
          color: #d97706;
        }

        .reminder-priority.low {
          color: #059669;
        }

        .reminder-status-select {
          padding: 7px 8px;
          border: 1px solid #e2e8f0;
          border-radius: 7px;
          background: white;
          color: #334155;
          font-size: 12px;
        }

        .reminder-actions {
          display: flex;
          gap: 7px;
        }

        .reminder-action-btn {
          width: 31px;
          height: 31px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          background: white;
          color: #64748b;
          cursor: pointer;
        }

        .reminder-action-btn:hover {
          color: #4f46e5;
          background: #eef2ff;
        }

        .reminder-action-btn.delete:hover {
          color: #dc2626;
          background: #fef2f2;
        }

        .reminder-mobile-list {
          display: none;
        }

        .reminder-mobile-card {
          padding: 15px;
          margin-bottom: 12px;
          border: 1px solid #e7eaf0;
          border-radius: 12px;
          background: white;
        }

        .reminder-mobile-top {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 10px;
          margin-bottom: 13px;
        }

        .reminder-mobile-title {
          color: #172554;
          font-size: 14px;
          font-weight: 700;
          overflow-wrap: anywhere;
        }

        .reminder-mobile-id {
          margin-bottom: 5px;
          color: #94a3b8;
          font-size: 11px;
        }

        .reminder-mobile-detail {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          padding: 9px 0;
          border-top: 1px solid #f1f5f9;
          font-size: 12px;
        }

        .reminder-mobile-detail span {
          color: #64748b;
        }

        .reminder-mobile-detail strong {
          text-align: right;
          color: #334155;
          overflow-wrap: anywhere;
        }

        .reminder-mobile-description {
          padding: 10px;
          margin-top: 10px;
          border-radius: 8px;
          background: #f8fafc;
          color: #64748b;
          font-size: 12px;
          overflow-wrap: anywhere;
        }

        .reminder-mobile-status {
          width: 100%;
          min-height: 40px;
          margin-top: 12px;
          padding: 8px;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          background: white;
          font-size: 12px;
        }

        .reminder-mobile-actions {
          display: flex;
          gap: 9px;
          margin-top: 11px;
        }

        .reminder-mobile-actions button {
          flex: 1;
          min-height: 37px;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          background: white;
          color: #475569;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
        }

        .reminder-mobile-actions button.delete {
          color: #dc2626;
          border-color: #fecaca;
        }

        .reminder-empty {
          padding: 30px 12px;
          text-align: center;
          color: #94a3b8;
          font-size: 13px;
        }

        .reminder-message {
          padding: 18px;
          background: white;
          border: 1px solid #e7eaf0;
          border-radius: 12px;
          color: #64748b;
        }

        @media (max-width: 1000px) {
          .reminder-stats-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 650px) {
          .reminder-stats-grid {
            gap: 10px;
          }

          .reminder-stat-card {
            padding: 15px;
          }

          .reminder-stat-value {
            font-size: 22px;
          }

          .reminder-stat-icon {
            width: 36px;
            height: 36px;
          }

          .reminder-header-actions {
            justify-content: stretch;
          }

          .reminder-generate-btn {
            width: 100%;
          }

          .reminder-panel {
            padding: 16px;
            margin-bottom: 16px;
          }

          .reminder-form-grid {
            grid-template-columns: 1fr;
            gap: 13px;
          }

          .reminder-form-group.full,
          .reminder-form-actions {
            grid-column: auto;
          }

          .reminder-form-actions {
            flex-direction: column;
          }

          .reminder-form-actions button {
            width: 100%;
          }

          .reminder-history-controls {
            flex-direction: column;
            align-items: stretch;
          }

          .reminder-search-box {
            min-width: 0;
          }

          .reminder-filter {
            width: 100%;
          }

          .reminder-table-wrap {
            display: none;
          }

          .reminder-mobile-list {
            display: block;
          }
        }

        @media (max-width: 380px) {
          .reminder-stat-card {
            padding: 12px;
          }

          .reminder-stat-label {
            font-size: 11px;
          }

          .reminder-stat-value {
            font-size: 20px;
          }

          .reminder-mobile-actions {
            flex-direction: column;
          }
        }
      `}</style>

      <div className="reminders-page">
        {message && (
          <div className="reminder-alert success">
            <CircleCheck size={18} />
            <span>{message}</span>
          </div>
        )}

        {error && (
          <div className="reminder-alert error">
            <AlertTriangle size={18} />
            <span>{error}</span>
          </div>
        )}

        <div className="reminder-header-actions">
          <button
            className="reminder-generate-btn"
            onClick={handleGenerateLowStock}
          >
            <Package size={17} />
            Generate Low-Stock Reminders
          </button>
        </div>

        <div className="reminder-stats-grid">
          <div className="reminder-stat-card">
            <div className="reminder-stat-top">
              <span className="reminder-stat-label">Total Reminders</span>
              <div className="reminder-stat-icon blue">
                <Bell size={20} />
              </div>
            </div>
            <h2 className="reminder-stat-value">{reminders.length}</h2>
            <p className="reminder-stat-note">All your reminders</p>
          </div>

          <div className="reminder-stat-card">
            <div className="reminder-stat-top">
              <span className="reminder-stat-label">Pending</span>
              <div className="reminder-stat-icon orange">
                <Clock size={20} />
              </div>
            </div>
            <h2 className="reminder-stat-value">{pendingCount}</h2>
            <p className="reminder-stat-note">Awaiting completion</p>
          </div>

          <div className="reminder-stat-card">
            <div className="reminder-stat-top">
              <span className="reminder-stat-label">Completed</span>
              <div className="reminder-stat-icon green">
                <CircleCheck size={20} />
              </div>
            </div>
            <h2 className="reminder-stat-value">{completedCount}</h2>
            <p className="reminder-stat-note">Successfully completed</p>
          </div>

          <div className="reminder-stat-card">
            <div className="reminder-stat-top">
              <span className="reminder-stat-label">Overdue</span>
              <div className="reminder-stat-icon red">
                <AlertTriangle size={20} />
              </div>
            </div>
            <h2 className="reminder-stat-value">{overdueCount}</h2>
            <p className="reminder-stat-note">Need your attention</p>
          </div>
        </div>

        <section className="reminder-panel">
          <div className="reminder-panel-header">
            <div>
              <h2 className="reminder-panel-title">
                {editingId ? "Edit Reminder" : "Create New Reminder"}
              </h2>
              <p className="reminder-panel-subtitle">
                {editingId
                  ? "Update your reminder details"
                  : "Schedule an important task or business activity"}
              </p>
            </div>
            <div className="reminder-panel-icon">
              {editingId ? <Pencil size={19} /> : <Plus size={20} />}
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="reminder-form-grid">
              <div className="reminder-form-group">
                <label>Reminder Title</label>
                <input
                  type="text"
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="Enter reminder title"
                  minLength={2}
                  maxLength={200}
                  required
                />
              </div>

              <div className="reminder-form-group">
                <label>Reminder Type</label>
                <select
                  name="reminder_type"
                  value={form.reminder_type}
                  onChange={handleChange}
                >
                  <option value="Custom">Custom</option>
                  <option value="Payment">Payment</option>
                  <option value="Order">Order</option>
                  <option value="Follow-up">Follow-up</option>
                  <option value="Low Stock">Low Stock</option>
                  <option value="Meeting">Meeting</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="reminder-form-group">
                <label>Due Date and Time</label>
                <input
                  type="datetime-local"
                  name="due_date"
                  value={form.due_date}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="reminder-form-group">
                <label>Priority</label>
                <select
                  name="priority"
                  value={form.priority}
                  onChange={handleChange}
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
              </div>

              <div className="reminder-form-group full">
                <label>Description</label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Enter reminder details"
                  rows="3"
                />
              </div>

              <div className="reminder-form-actions">
                <button type="submit" className="reminder-primary-btn">
                  {editingId ? <Pencil size={16} /> : <Plus size={17} />}
                  {editingId ? "Update Reminder" : "Add Reminder"}
                </button>

                {editingId && (
                  <button
                    type="button"
                    className="reminder-secondary-btn"
                    onClick={resetForm}
                  >
                    <X size={16} />
                    Cancel Edit
                  </button>
                )}
              </div>
            </div>
          </form>
        </section>

        <section className="reminder-panel">
          <div className="reminder-panel-header">
            <div>
              <h2 className="reminder-panel-title">Reminder History</h2>
              <p className="reminder-panel-subtitle">
                View and manage your scheduled reminders
              </p>
            </div>
            <div className="reminder-panel-icon">
              <ListTodo size={20} />
            </div>
          </div>

          <div className="reminder-history-controls">
            <div className="reminder-search-box">
              <Search size={17} />
              <input
                type="text"
                placeholder="Search reminders..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="reminder-filter"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="All">All Reminders</option>
              <option value="Pending">Pending</option>
              <option value="Completed">Completed</option>
              <option value="Overdue">Overdue</option>
            </select>
          </div>

          {filteredReminders.length === 0 ? (
            <div className="reminder-empty">
              <CalendarDays size={28} />
              <p>No reminders found.</p>
            </div>
          ) : (
            <>
              <div className="reminder-table-wrap">
                <table className="reminder-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Reminder</th>
                      <th>Type</th>
                      <th>Due Date</th>
                      <th>Priority</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredReminders.map((reminder) => (
                      <tr key={reminder.id}>
                        <td>#{reminder.id}</td>

                        <td className="reminder-title-cell">
                          <strong>{reminder.title}</strong>
                          {reminder.description && (
                            <small>{reminder.description}</small>
                          )}
                        </td>

                        <td>{reminder.reminder_type}</td>

                        <td>{formatDate(reminder.due_date)}</td>

                        <td>
                          <span className={`reminder-priority ${getPriorityClass(reminder.priority)}`}>
                            {reminder.priority}
                          </span>
                        </td>

                        <td>
                          <select
                            className="reminder-status-select"
                            value={reminder.status}
                            onChange={(e) =>
                              handleStatusChange(reminder, e.target.value)
                            }
                          >
                            <option value="Pending">Pending</option>
                            <option value="Completed">Completed</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                        </td>

                        <td>
                          <div className="reminder-actions">
                            <button
                              className="reminder-action-btn"
                              title="Edit reminder"
                              onClick={() => handleEdit(reminder)}
                            >
                              <Pencil size={15} />
                            </button>

                            <button
                              className="reminder-action-btn delete"
                              title="Delete reminder"
                              onClick={() => handleDelete(reminder.id)}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="reminder-mobile-list">
                {filteredReminders.map((reminder) => (
                  <div className="reminder-mobile-card" key={reminder.id}>
                    <div className="reminder-mobile-top">
                      <div>
                        <div className="reminder-mobile-id">
                          Reminder #{reminder.id}
                        </div>
                        <div className="reminder-mobile-title">
                          {reminder.title}
                        </div>
                      </div>

                      <span className={`reminder-badge ${getStatusClass(reminder.status)}`}>
                        {reminder.status}
                      </span>
                    </div>

                    <div className="reminder-mobile-detail">
                      <span>Type</span>
                      <strong>{reminder.reminder_type}</strong>
                    </div>

                    <div className="reminder-mobile-detail">
                      <span>Due Date</span>
                      <strong>{formatDate(reminder.due_date)}</strong>
                    </div>

                    <div className="reminder-mobile-detail">
                      <span>Priority</span>
                      <strong className={`reminder-priority ${getPriorityClass(reminder.priority)}`}>
                        {reminder.priority}
                      </strong>
                    </div>

                    {reminder.description && (
                      <div className="reminder-mobile-description">
                        {reminder.description}
                      </div>
                    )}

                    <select
                      className="reminder-mobile-status"
                      value={reminder.status}
                      onChange={(e) =>
                        handleStatusChange(reminder, e.target.value)
                      }
                    >
                      <option value="Pending">Pending</option>
                      <option value="Completed">Completed</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>

                    <div className="reminder-mobile-actions">
                      <button onClick={() => handleEdit(reminder)}>
                        Edit Reminder
                      </button>

                      <button
                        className="delete"
                        onClick={() => handleDelete(reminder.id)}
                      >
                        Delete Reminder
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          <p className="reminder-panel-subtitle" style={{ marginTop: 17 }}>
            Showing {filteredReminders.length} of {reminders.length} reminders
          </p>
        </section>
      </div>
    </AppLayout>
  );
}

export default Reminders;
