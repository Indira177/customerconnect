import { useEffect, useState } from "react";
import {
  Wallet,
  CheckCircle2,
  Clock3,
  CreditCard,
  Search,
  Trash2,
  Plus,
} from "lucide-react";

import api from "../api/axios";
import AppLayout from "../components/AppLayout";
import "../App.css";

function Payments() {
  const [payments, setPayments] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const initialForm = {
    order_id: "",
    amount: "",
    payment_method: "UPI",
    payment_status: "Completed",
    transaction_id: "",
    notes: "",
  };

  const [form, setForm] = useState(initialForm);

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [paymentResponse, orderResponse] = await Promise.all([
        api.get("/api/payments/"),
        api.get("/api/orders/"),
      ]);

      setPayments(paymentResponse.data);
      setOrders(orderResponse.data);
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to load payment data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await api.post("/api/payments/", {
        ...form,
        order_id: Number(form.order_id),
        amount: Number(form.amount),
        transaction_id: form.transaction_id || null,
        notes: form.notes || null,
      });

      setForm(initialForm);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to record payment.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (paymentId) => {
    if (!window.confirm("Are you sure you want to delete this payment?")) {
      return;
    }

    setError("");
    setDeletingId(paymentId);

    try {
      await api.delete(`/api/payments/${paymentId}`);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to delete payment.");
    } finally {
      setDeletingId(null);
    }
  };

  const formatCurrency = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const totalReceived = payments
    .filter((payment) => payment.payment_status === "Completed")
    .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);

  const pendingAmount = payments
    .filter((payment) => payment.payment_status === "Pending")
    .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);

  const filteredPayments = payments.filter((payment) => {
    const searchText = search.toLowerCase();

    return (
      String(payment.id).includes(searchText) ||
      String(payment.order_id).includes(searchText) ||
      payment.payment_method?.toLowerCase().includes(searchText) ||
      payment.payment_status?.toLowerCase().includes(searchText) ||
      payment.transaction_id?.toLowerCase().includes(searchText)
    );
  });

  const getStatusClass = (status) => {
    if (status === "Completed") return "payments-status completed";
    if (status === "Pending") return "payments-status pending";
    if (status === "Failed") return "payments-status failed";
    return "payments-status";
  };

  const formatDate = (date) =>
    date ? new Date(date).toLocaleDateString("en-IN") : "-";

  return (
    <AppLayout
      title="Payments"
      subtitle="Track collections, payment methods and outstanding payments."
    >
      <style>{`
        .payments-page {
          display: flex;
          flex-direction: column;
          gap: 22px;
          min-width: 0;
        }

        .payments-page * {
          box-sizing: border-box;
        }

        .payments-page .payments-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }

        .payments-page .payments-heading h2 {
          margin: 0 0 5px;
          color: #172554;
          font-size: 20px;
        }

        .payments-page .payments-heading p {
          margin: 0;
          color: #64748b;
          font-size: 14px;
        }

        .payments-page .payments-stats {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 16px;
        }

        .payments-page .payments-stat {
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

        .payments-page .payments-stat-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 46px;
          height: 46px;
          flex-shrink: 0;
          border-radius: 12px;
        }

        .payments-page .payments-stat-icon.blue {
          color: #2563eb;
          background: #eff6ff;
        }

        .payments-page .payments-stat-icon.green {
          color: #059669;
          background: #ecfdf5;
        }

        .payments-page .payments-stat-icon.orange {
          color: #d97706;
          background: #fffbeb;
        }

        .payments-page .payments-stat-label {
          margin: 0 0 7px;
          color: #64748b;
          font-size: 13px;
          font-weight: 600;
        }

        .payments-page .payments-stat-value {
          margin: 0;
          color: #172554;
          font-size: 21px;
          font-weight: 750;
          overflow-wrap: anywhere;
        }

        .payments-page .payments-panel {
          min-width: 0;
          padding: 22px;
          background: #fff;
          border: 1px solid #e8edf5;
          border-radius: 14px;
          box-shadow: 0 3px 12px rgba(15, 23, 42, 0.035);
        }

        .payments-page .payments-panel-header {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 20px;
        }

        .payments-page .payments-panel-header h2 {
          margin: 0;
          color: #172554;
          font-size: 17px;
          font-weight: 700;
        }

        .payments-page .payments-panel-header svg {
          color: #2563eb;
        }

        .payments-page .payments-form {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 17px;
        }

        .payments-page .payments-field {
          display: flex;
          flex-direction: column;
          gap: 7px;
          min-width: 0;
        }

        .payments-page .payments-field label {
          color: #334155;
          font-size: 13px;
          font-weight: 650;
        }

        .payments-page .payments-field input,
        .payments-page .payments-field select,
        .payments-page .payments-search {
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

        .payments-page .payments-field input:focus,
        .payments-page .payments-field select:focus,
        .payments-page .payments-search:focus {
          border-color: #3b82f6;
          box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
        }

        .payments-page .payments-submit {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          min-height: 43px;
          width: fit-content;
          padding: 10px 18px;
          color: #fff;
          background: #2563eb;
          border: 0;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 650;
          cursor: pointer;
        }

        .payments-page .payments-submit:hover {
          background: #1d4ed8;
        }

        .payments-page .payments-submit:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        .payments-page .payments-toolbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 16px;
        }

        .payments-page .payments-search-wrap {
          position: relative;
          width: min(100%, 420px);
        }

        .payments-page .payments-search-wrap svg {
          position: absolute;
          top: 50%;
          left: 12px;
          color: #94a3b8;
          transform: translateY(-50%);
        }

        .payments-page .payments-search {
          padding-left: 38px;
        }

        .payments-page .payments-count {
          color: #64748b;
          font-size: 13px;
        }

        .payments-page .payments-table-wrap {
          width: 100%;
          overflow-x: auto;
        }

        .payments-page .payments-table {
          width: 100%;
          border-collapse: collapse;
          white-space: nowrap;
        }

        .payments-page .payments-table th {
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

        .payments-page .payments-table td {
          padding: 14px 12px;
          color: #334155;
          border-bottom: 1px solid #eef2f7;
          font-size: 13px;
        }

        .payments-page .payments-table tbody tr:hover {
          background: #fafcff;
        }

        .payments-page .payment-id {
          color: #2563eb;
          font-weight: 700;
        }

        .payments-page .payment-amount {
          color: #172554;
          font-weight: 700;
        }

        .payments-page .payments-status {
          display: inline-flex;
          align-items: center;
          padding: 5px 10px;
          border-radius: 20px;
          background: #f1f5f9;
          color: #475569;
          font-size: 11px;
          font-weight: 750;
        }

        .payments-page .payments-status.completed {
          color: #047857;
          background: #d1fae5;
        }

        .payments-page .payments-status.pending {
          color: #a16207;
          background: #fef3c7;
        }

        .payments-page .payments-status.failed {
          color: #b91c1c;
          background: #fee2e2;
        }

        .payments-page .payments-delete {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 7px 10px;
          color: #dc2626;
          background: #fef2f2;
          border: 0;
          border-radius: 7px;
          font-size: 12px;
          font-weight: 650;
          cursor: pointer;
        }

        .payments-page .payments-delete:hover {
          background: #fee2e2;
        }

        .payments-page .payments-delete:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }

        .payments-page .payments-empty {
          padding: 28px 12px !important;
          color: #94a3b8 !important;
          text-align: center !important;
        }

        .payments-page .payments-error {
          padding: 12px 14px;
          color: #b91c1c;
          background: #fef2f2;
          border: 1px solid #fecaca;
          border-radius: 9px;
          font-size: 13px;
          overflow-wrap: anywhere;
        }

        .payments-page .payments-loading {
          padding: 28px;
          color: #64748b;
          text-align: center;
        }

        @media (max-width: 850px) {
          .payments-page .payments-stats {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 600px) {
          .payments-page {
            gap: 16px;
          }

          .payments-page .payments-panel {
            padding: 16px;
          }

          .payments-page .payments-form {
            grid-template-columns: 1fr;
            gap: 14px;
          }

          .payments-page .payments-submit {
            width: 100%;
          }

          .payments-page .payments-toolbar {
            align-items: stretch;
          }

          .payments-page .payments-search-wrap {
            width: 100%;
          }
        }
      `}</style>

      <div className="payments-page">
        <div className="payments-heading">
          <div>
            <h2>Payment overview</h2>
            <p>Monitor money received and payments awaiting completion.</p>
          </div>
        </div>

        {error && <div className="payments-error">{error}</div>}

        <div className="payments-stats">
          <div className="payments-stat">
            <div className="payments-stat-icon blue">
              <Wallet size={22} />
            </div>
            <div>
              <p className="payments-stat-label">Total Payments</p>
              <h3 className="payments-stat-value">{payments.length}</h3>
            </div>
          </div>

          <div className="payments-stat">
            <div className="payments-stat-icon green">
              <CheckCircle2 size={22} />
            </div>
            <div>
              <p className="payments-stat-label">Amount Received</p>
              <h3 className="payments-stat-value">
                {formatCurrency(totalReceived)}
              </h3>
            </div>
          </div>

          <div className="payments-stat">
            <div className="payments-stat-icon orange">
              <Clock3 size={22} />
            </div>
            <div>
              <p className="payments-stat-label">Pending Payments</p>
              <h3 className="payments-stat-value">
                {formatCurrency(pendingAmount)}
              </h3>
            </div>
          </div>
        </div>

        <section className="payments-panel">
          <div className="payments-panel-header">
            <Plus size={19} />
            <h2>Record a new payment</h2>
          </div>

          {loading ? (
            <div className="payments-loading">Loading orders...</div>
          ) : (
            <form className="payments-form" onSubmit={handleSubmit}>
              <div className="payments-field">
                <label htmlFor="payment-order">Select Order</label>
                <select
                  id="payment-order"
                  name="order_id"
                  value={form.order_id}
                  onChange={handleChange}
                  required
                >
                  <option value="">Choose an order</option>
                  {orders.map((order) => (
                    <option key={order.id} value={order.id}>
                      Order #{order.id} - {formatCurrency(order.total_amount)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="payments-field">
                <label htmlFor="payment-amount">Payment Amount (₹)</label>
                <input
                  id="payment-amount"
                  type="number"
                  name="amount"
                  value={form.amount}
                  onChange={handleChange}
                  min="0.01"
                  step="0.01"
                  placeholder="Enter amount"
                  required
                />
              </div>

              <div className="payments-field">
                <label htmlFor="payment-method">Payment Method</label>
                <select
                  id="payment-method"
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

              <div className="payments-field">
                <label htmlFor="payment-status">Payment Status</label>
                <select
                  id="payment-status"
                  name="payment_status"
                  value={form.payment_status}
                  onChange={handleChange}
                  required
                >
                  <option value="Completed">Completed</option>
                  <option value="Pending">Pending</option>
                  <option value="Failed">Failed</option>
                </select>
              </div>

              <div className="payments-field">
                <label htmlFor="payment-transaction">Transaction ID (Optional)</label>
                <input
                  id="payment-transaction"
                  type="text"
                  name="transaction_id"
                  value={form.transaction_id}
                  onChange={handleChange}
                  placeholder="Enter transaction ID"
                />
              </div>

              <div className="payments-field">
                <label htmlFor="payment-notes">Notes (Optional)</label>
                <input
                  id="payment-notes"
                  type="text"
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  placeholder="Add a note"
                />
              </div>

              <div>
                <button
                  type="submit"
                  className="payments-submit"
                  disabled={submitting || orders.length === 0}
                >
                  <Plus size={17} />
                  {submitting ? "Recording..." : "Record Payment"}
                </button>
              </div>
            </form>
          )}
        </section>

        <section className="payments-panel">
          <div className="payments-panel-header">
            <CreditCard size={19} />
            <h2>Payment history</h2>
          </div>

          <div className="payments-toolbar">
            <div className="payments-search-wrap">
              <Search size={17} />
              <input
                className="payments-search"
                type="text"
                placeholder="Search payment, order, method or status..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <span className="payments-count">
              Showing {filteredPayments.length} of {payments.length} payments
            </span>
          </div>

          {loading ? (
            <div className="payments-loading">Loading payments...</div>
          ) : (
            <div className="payments-table-wrap">
              <table className="payments-table">
                <thead>
                  <tr>
                    <th>Payment</th>
                    <th>Order</th>
                    <th>Amount</th>
                    <th>Method</th>
                    <th>Status</th>
                    <th>Transaction ID</th>
                    <th>Date</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredPayments.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="payments-empty">
                        No payments found.
                      </td>
                    </tr>
                  ) : (
                    filteredPayments.map((payment) => (
                      <tr key={payment.id}>
                        <td className="payment-id">#{payment.id}</td>
                        <td>#{payment.order_id}</td>
                        <td className="payment-amount">
                          {formatCurrency(payment.amount)}
                        </td>
                        <td>{payment.payment_method}</td>
                        <td>
                          <span className={getStatusClass(payment.payment_status)}>
                            {payment.payment_status}
                          </span>
                        </td>
                        <td>{payment.transaction_id || "-"}</td>
                        <td>{formatDate(payment.payment_date)}</td>
                        <td>
                          <button
                            type="button"
                            className="payments-delete"
                            onClick={() => handleDelete(payment.id)}
                            disabled={deletingId === payment.id}
                          >
                            <Trash2 size={14} />
                            {deletingId === payment.id ? "Deleting..." : "Delete"}
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </AppLayout>
  );
}

export default Payments;
