import { useEffect, useState } from "react";
import {
  Wallet,
  Receipt,
  TrendingUp,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
} from "lucide-react";

import api from "../api/axios";
import AppLayout from "../components/AppLayout";
import "../App.css";

function Expenses() {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null);

  const initialForm = {
    expense_title: "",
    category: "General",
    amount: "",
    payment_method: "UPI",
    expense_date: new Date().toISOString().slice(0, 10),
    description: "",
  };

  const [form, setForm] = useState(initialForm);

  const loadExpenses = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/api/expenses/");
      setExpenses(response.data);
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to load expenses.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExpenses();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const resetForm = () => {
    setForm(initialForm);
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    const expenseData = {
      ...form,
      amount: Number(form.amount),
      expense_date: form.expense_date
        ? `${form.expense_date}T00:00:00`
        : null,
      description: form.description || null,
    };

    try {
      if (editingId) {
        await api.put(`/api/expenses/${editingId}`, expenseData);
      } else {
        await api.post("/api/expenses/", expenseData);
      }

      resetForm();
      await loadExpenses();
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to save expense.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (expense) => {
    setEditingId(expense.id);

    setForm({
      expense_title: expense.expense_title || "",
      category: expense.category || "General",
      amount: expense.amount ?? "",
      payment_method: expense.payment_method || "UPI",
      expense_date: expense.expense_date
        ? expense.expense_date.slice(0, 10)
        : "",
      description: expense.description || "",
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCancelEdit = () => {
    resetForm();
    setError("");
  };

  const handleDelete = async (expenseId) => {
    if (!window.confirm("Are you sure you want to delete this expense?")) {
      return;
    }

    setError("");
    setDeletingId(expenseId);

    try {
      await api.delete(`/api/expenses/${expenseId}`);
      await loadExpenses();
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to delete expense.");
    } finally {
      setDeletingId(null);
    }
  };

  const filteredExpenses = expenses.filter((expense) => {
    const searchText = search.toLowerCase();

    return (
      expense.expense_title?.toLowerCase().includes(searchText) ||
      expense.category?.toLowerCase().includes(searchText) ||
      expense.payment_method?.toLowerCase().includes(searchText) ||
      String(expense.id).includes(searchText) ||
      String(expense.amount).includes(searchText)
    );
  });

  const totalExpenses = expenses.reduce(
    (sum, expense) => sum + Number(expense.amount || 0),
    0
  );

  const averageExpense = expenses.length
    ? totalExpenses / expenses.length
    : 0;

  const formatCurrency = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const formatDate = (date) =>
    date ? new Date(date).toLocaleDateString("en-IN") : "-";

  return (
    <AppLayout
      title="Expenses"
      subtitle="Track business spending and keep your costs under control."
    >
      <style>{`
        .expenses-page {
          display: flex;
          flex-direction: column;
          gap: 22px;
          min-width: 0;
        }

        .expenses-page * {
          box-sizing: border-box;
        }

        .expenses-page .expenses-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
        }

        .expenses-page .expenses-heading h2 {
          margin: 0 0 5px;
          color: #172554;
          font-size: 20px;
        }

        .expenses-page .expenses-heading p {
          margin: 0;
          color: #64748b;
          font-size: 14px;
        }

        .expenses-page .expenses-stats {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 16px;
        }

        .expenses-page .expenses-stat {
          display: flex;
          align-items: center;
          gap: 15px;
          min-width: 0;
          padding: 20px;
          background: #fff;
          border: 1px solid #e8edf5;
          border-radius: 14px;
          box-shadow: 0 3px 12px rgba(15, 23, 42, 0.035);
        }

        .expenses-page .expenses-stat-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 46px;
          height: 46px;
          flex-shrink: 0;
          border-radius: 12px;
        }

        .expenses-page .expenses-stat-icon.orange {
          color: #d97706;
          background: #fffbeb;
        }

        .expenses-page .expenses-stat-icon.blue {
          color: #2563eb;
          background: #eff6ff;
        }

        .expenses-page .expenses-stat-icon.purple {
          color: #7c3aed;
          background: #f5f3ff;
        }

        .expenses-page .expenses-stat-label {
          margin: 0 0 7px;
          color: #64748b;
          font-size: 13px;
          font-weight: 600;
        }

        .expenses-page .expenses-stat-value {
          margin: 0;
          color: #172554;
          font-size: 21px;
          font-weight: 750;
          overflow-wrap: anywhere;
        }

        .expenses-page .expenses-panel {
          min-width: 0;
          padding: 22px;
          background: #fff;
          border: 1px solid #e8edf5;
          border-radius: 14px;
          box-shadow: 0 3px 12px rgba(15, 23, 42, 0.035);
        }

        .expenses-page .expenses-panel-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 20px;
        }

        .expenses-page .expenses-panel-title {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .expenses-page .expenses-panel-title svg {
          color: #2563eb;
        }

        .expenses-page .expenses-panel-title h2 {
          margin: 0;
          color: #172554;
          font-size: 17px;
          font-weight: 700;
        }

        .expenses-page .expenses-edit-label {
          padding: 5px 10px;
          color: #1d4ed8;
          background: #eff6ff;
          border-radius: 20px;
          font-size: 11px;
          font-weight: 700;
        }

        .expenses-page .expenses-form {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 17px;
        }

        .expenses-page .expenses-field {
          display: flex;
          flex-direction: column;
          gap: 7px;
          min-width: 0;
        }

        .expenses-page .expenses-field label {
          color: #334155;
          font-size: 13px;
          font-weight: 650;
        }

        .expenses-page .expenses-field input,
        .expenses-page .expenses-field select {
          width: 100%;
          min-width: 0;
          min-height: 43px;
          padding: 10px 12px;
          color: #1e293b;
          background: #fff;
          border: 1px solid #dbe3ee;
          border-radius: 8px;
          outline: none;
          font-size: 14px;
        }

        .expenses-page .expenses-field input:focus,
        .expenses-page .expenses-field select:focus {
          border-color: #3b82f6;
          box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
        }

        .expenses-page .expenses-form-actions {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }

        .expenses-page .expenses-primary-btn,
        .expenses-page .expenses-cancel-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          min-height: 43px;
          padding: 10px 18px;
          border: 0;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 650;
          cursor: pointer;
        }

        .expenses-page .expenses-primary-btn {
          color: #fff;
          background: #2563eb;
        }

        .expenses-page .expenses-primary-btn:hover {
          background: #1d4ed8;
        }

        .expenses-page .expenses-cancel-btn {
          color: #475569;
          background: #f1f5f9;
        }

        .expenses-page .expenses-primary-btn:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        .expenses-page .expenses-toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 16px;
        }

        .expenses-page .expenses-search-wrap {
          position: relative;
          width: min(100%, 420px);
        }

        .expenses-page .expenses-search-wrap svg {
          position: absolute;
          top: 50%;
          left: 12px;
          color: #94a3b8;
          transform: translateY(-50%);
        }

        .expenses-page .expenses-search {
          width: 100%;
          min-height: 43px;
          padding: 10px 12px 10px 38px;
          color: #1e293b;
          background: #fff;
          border: 1px solid #dbe3ee;
          border-radius: 8px;
          outline: none;
          font-size: 14px;
        }

        .expenses-page .expenses-search:focus {
          border-color: #3b82f6;
          box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
        }

        .expenses-page .expenses-count {
          color: #64748b;
          font-size: 13px;
        }

        .expenses-page .expenses-table-wrap {
          width: 100%;
          overflow-x: auto;
        }

        .expenses-page .expenses-table {
          width: 100%;
          border-collapse: collapse;
          white-space: nowrap;
        }

        .expenses-page .expenses-table th {
          padding: 13px 12px;
          color: #64748b;
          background: #f8fafc;
          border-bottom: 1px solid #e8edf5;
          text-align: left;
          font-size: 12px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.035em;
        }

        .expenses-page .expenses-table td {
          padding: 14px 12px;
          color: #334155;
          border-bottom: 1px solid #eef2f7;
          font-size: 13px;
        }

        .expenses-page .expenses-table tbody tr:hover {
          background: #fafcff;
        }

        .expenses-page .expense-id {
          color: #2563eb;
          font-weight: 700;
        }

        .expenses-page .expense-title {
          color: #172554;
          font-weight: 650;
        }

        .expenses-page .expense-amount {
          color: #b45309;
          font-weight: 750;
        }

        .expenses-page .expense-category {
          display: inline-flex;
          padding: 5px 9px;
          color: #1d4ed8;
          background: #eff6ff;
          border-radius: 20px;
          font-size: 11px;
          font-weight: 700;
        }

        .expenses-page .expense-actions {
          display: flex;
          align-items: center;
          gap: 7px;
        }

        .expenses-page .expense-edit-btn,
        .expenses-page .expense-delete-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          padding: 7px 10px;
          border: 0;
          border-radius: 7px;
          font-size: 12px;
          font-weight: 650;
          cursor: pointer;
        }

        .expenses-page .expense-edit-btn {
          color: #1d4ed8;
          background: #eff6ff;
        }

        .expenses-page .expense-edit-btn:hover {
          background: #dbeafe;
        }

        .expenses-page .expense-delete-btn {
          color: #dc2626;
          background: #fef2f2;
        }

        .expenses-page .expense-delete-btn:hover {
          background: #fee2e2;
        }

        .expenses-page .expense-delete-btn:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }

        .expenses-page .expenses-empty {
          padding: 28px 12px !important;
          color: #94a3b8 !important;
          text-align: center !important;
        }

        .expenses-page .expenses-error {
          padding: 12px 14px;
          color: #b91c1c;
          background: #fef2f2;
          border: 1px solid #fecaca;
          border-radius: 9px;
          font-size: 13px;
          overflow-wrap: anywhere;
        }

        .expenses-page .expenses-loading {
          padding: 28px;
          color: #64748b;
          text-align: center;
        }

        .expenses-page .expenses-mobile-list {
          display: none;
        }

        @media (max-width: 850px) {
          .expenses-page .expenses-stats {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 600px) {
          .expenses-page {
            gap: 16px;
          }

          .expenses-page .expenses-panel {
            padding: 16px;
          }

          .expenses-page .expenses-form {
            grid-template-columns: 1fr;
            gap: 14px;
          }

          .expenses-page .expenses-form-actions {
            flex-direction: column;
            align-items: stretch;
          }

          .expenses-page .expenses-form-actions button {
            width: 100%;
          }

          .expenses-page .expenses-toolbar {
            align-items: stretch;
          }

          .expenses-page .expenses-search-wrap {
            width: 100%;
          }

          .expenses-page .expenses-table-wrap {
            display: none;
          }

          .expenses-page .expenses-mobile-list {
            display: grid;
            gap: 13px;
          }

          .expenses-page .expenses-mobile-card {
            min-width: 0;
            padding: 15px;
            border: 1px solid #e2e8f0;
            border-radius: 11px;
            background: #fff;
          }

          .expenses-page .expenses-mobile-top {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 10px;
            margin-bottom: 12px;
          }

          .expenses-page .expenses-mobile-top h3 {
            margin: 0 0 5px;
            color: #172554;
            font-size: 16px;
            overflow-wrap: anywhere;
          }

          .expenses-page .expenses-mobile-top p {
            margin: 0;
            color: #64748b;
            font-size: 12px;
          }

          .expenses-page .expenses-mobile-amount {
            margin-bottom: 14px;
            color: #b45309;
            font-size: 22px;
            font-weight: 750;
            overflow-wrap: anywhere;
          }

          .expenses-page .expenses-mobile-details {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 12px;
            margin-bottom: 14px;
          }

          .expenses-page .expenses-mobile-detail {
            min-width: 0;
          }

          .expenses-page .expenses-mobile-detail small {
            display: block;
            margin-bottom: 5px;
            color: #64748b;
            font-size: 11px;
          }

          .expenses-page .expenses-mobile-detail strong {
            display: block;
            color: #334155;
            font-size: 13px;
            overflow-wrap: anywhere;
          }

          .expenses-page .expenses-mobile-description {
            margin-bottom: 14px;
            padding: 10px;
            color: #475569;
            background: #f8fafc;
            border-radius: 7px;
            font-size: 12px;
            overflow-wrap: anywhere;
          }

          .expenses-page .expenses-mobile-actions {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 10px;
          }

          .expenses-page .expenses-mobile-actions button {
            width: 100%;
          }
        }
      `}</style>

      <div className="expenses-page">
        <div className="expenses-heading">
          <div>
            <h2>Expense overview</h2>
            <p>Understand where your business money is going.</p>
          </div>
        </div>

        {error && <div className="expenses-error">{error}</div>}

        <div className="expenses-stats">
          <div className="expenses-stat">
            <div className="expenses-stat-icon orange">
              <Wallet size={22} />
            </div>
            <div>
              <p className="expenses-stat-label">Total Expenses</p>
              <h3 className="expenses-stat-value">
                {formatCurrency(totalExpenses)}
              </h3>
            </div>
          </div>

          <div className="expenses-stat">
            <div className="expenses-stat-icon blue">
              <Receipt size={22} />
            </div>
            <div>
              <p className="expenses-stat-label">Total Records</p>
              <h3 className="expenses-stat-value">{expenses.length}</h3>
            </div>
          </div>

          <div className="expenses-stat">
            <div className="expenses-stat-icon purple">
              <TrendingUp size={22} />
            </div>
            <div>
              <p className="expenses-stat-label">Average Expense</p>
              <h3 className="expenses-stat-value">
                {formatCurrency(averageExpense)}
              </h3>
            </div>
          </div>
        </div>

        <section className="expenses-panel">
          <div className="expenses-panel-header">
            <div className="expenses-panel-title">
              <Plus size={19} />
              <h2>{editingId ? "Update expense" : "Add a new expense"}</h2>
            </div>

            {editingId && (
              <span className="expenses-edit-label">Editing #{editingId}</span>
            )}
          </div>

          <form className="expenses-form" onSubmit={handleSubmit}>
            <div className="expenses-field">
              <label htmlFor="expense-title">Expense Title</label>
              <input
                id="expense-title"
                type="text"
                name="expense_title"
                value={form.expense_title}
                onChange={handleChange}
                placeholder="e.g. Office rent"
                minLength="2"
                maxLength="200"
                required
              />
            </div>

            <div className="expenses-field">
              <label htmlFor="expense-category">Category</label>
              <select
                id="expense-category"
                name="category"
                value={form.category}
                onChange={handleChange}
                required
              >
                <option value="General">General</option>
                <option value="Rent">Rent</option>
                <option value="Utilities">Utilities</option>
                <option value="Salary">Salary</option>
                <option value="Travel">Travel</option>
                <option value="Marketing">Marketing</option>
                <option value="Office Supplies">Office Supplies</option>
                <option value="Maintenance">Maintenance</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="expenses-field">
              <label htmlFor="expense-amount">Amount (₹)</label>
              <input
                id="expense-amount"
                type="number"
                name="amount"
                value={form.amount}
                onChange={handleChange}
                placeholder="Enter amount"
                min="0.01"
                step="0.01"
                required
              />
            </div>

            <div className="expenses-field">
              <label htmlFor="expense-method">Payment Method</label>
              <select
                id="expense-method"
                name="payment_method"
                value={form.payment_method}
                onChange={handleChange}
                required
              >
                <option value="UPI">UPI</option>
                <option value="Cash">Cash</option>
                <option value="Card">Card</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cheque">Cheque</option>
              </select>
            </div>

            <div className="expenses-field">
              <label htmlFor="expense-date">Expense Date</label>
              <input
                id="expense-date"
                type="date"
                name="expense_date"
                value={form.expense_date}
                onChange={handleChange}
              />
            </div>

            <div className="expenses-field">
              <label htmlFor="expense-description">Description (Optional)</label>
              <input
                id="expense-description"
                type="text"
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Add a short description"
                maxLength="500"
              />
            </div>

            <div className="expenses-form-actions">
              <button
                type="submit"
                className="expenses-primary-btn"
                disabled={submitting}
              >
                {editingId ? <Pencil size={16} /> : <Plus size={17} />}
                {submitting
                  ? "Saving..."
                  : editingId
                    ? "Update Expense"
                    : "Add Expense"}
              </button>

              {editingId && (
                <button
                  type="button"
                  className="expenses-cancel-btn"
                  onClick={handleCancelEdit}
                >
                  <X size={16} />
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="expenses-panel">
          <div className="expenses-panel-header">
            <div className="expenses-panel-title">
              <Receipt size={19} />
              <h2>Expense history</h2>
            </div>
          </div>

          <div className="expenses-toolbar">
            <div className="expenses-search-wrap">
              <Search size={17} />
              <input
                className="expenses-search"
                type="text"
                placeholder="Search title, category, method or amount..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <span className="expenses-count">
              Showing {filteredExpenses.length} of {expenses.length} expenses
            </span>
          </div>

          {loading ? (
            <div className="expenses-loading">Loading expenses...</div>
          ) : (
            <>
              <div className="expenses-table-wrap">
                <table className="expenses-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Expense</th>
                      <th>Category</th>
                      <th>Amount</th>
                      <th>Method</th>
                      <th>Date</th>
                      <th>Description</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredExpenses.length === 0 ? (
                      <tr>
                        <td colSpan="8" className="expenses-empty">
                          No expenses found.
                        </td>
                      </tr>
                    ) : (
                      filteredExpenses.map((expense) => (
                        <tr key={expense.id}>
                          <td className="expense-id">#{expense.id}</td>
                          <td className="expense-title">
                            {expense.expense_title}
                          </td>
                          <td>
                            <span className="expense-category">
                              {expense.category}
                            </span>
                          </td>
                          <td className="expense-amount">
                            {formatCurrency(expense.amount)}
                          </td>
                          <td>{expense.payment_method}</td>
                          <td>{formatDate(expense.expense_date)}</td>
                          <td>{expense.description || "-"}</td>
                          <td>
                            <div className="expense-actions">
                              <button
                                type="button"
                                className="expense-edit-btn"
                                onClick={() => handleEdit(expense)}
                              >
                                <Pencil size={13} />
                                Edit
                              </button>

                              <button
                                type="button"
                                className="expense-delete-btn"
                                onClick={() => handleDelete(expense.id)}
                                disabled={deletingId === expense.id}
                              >
                                <Trash2 size={13} />
                                {deletingId === expense.id
                                  ? "Deleting..."
                                  : "Delete"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="expenses-mobile-list">
                {filteredExpenses.length === 0 ? (
                  <p className="expenses-empty">No expenses found.</p>
                ) : (
                  filteredExpenses.map((expense) => (
                    <div className="expenses-mobile-card" key={expense.id}>
                      <div className="expenses-mobile-top">
                        <div>
                          <h3>{expense.expense_title}</h3>
                          <p>Expense #{expense.id}</p>
                        </div>

                        <span className="expense-category">
                          {expense.category}
                        </span>
                      </div>

                      <div className="expenses-mobile-amount">
                        {formatCurrency(expense.amount)}
                      </div>

                      <div className="expenses-mobile-details">
                        <div className="expenses-mobile-detail">
                          <small>Payment Method</small>
                          <strong>{expense.payment_method}</strong>
                        </div>

                        <div className="expenses-mobile-detail">
                          <small>Expense Date</small>
                          <strong>{formatDate(expense.expense_date)}</strong>
                        </div>
                      </div>

                      {expense.description && (
                        <div className="expenses-mobile-description">
                          {expense.description}
                        </div>
                      )}

                      <div className="expenses-mobile-actions">
                        <button
                          type="button"
                          className="expense-edit-btn"
                          onClick={() => handleEdit(expense)}
                        >
                          <Pencil size={14} />
                          Edit
                        </button>

                        <button
                          type="button"
                          className="expense-delete-btn"
                          onClick={() => handleDelete(expense.id)}
                          disabled={deletingId === expense.id}
                        >
                          <Trash2 size={14} />
                          {deletingId === expense.id ? "Deleting..." : "Delete"}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </AppLayout>
  );
}

export default Expenses;
