import { useEffect, useState } from "react";
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  ShoppingCart,
  BarChart3,
  CalendarDays,
  Receipt,
  CircleCheck,
  AlertTriangle,
  IndianRupee
} from "lucide-react";

import api from "../api/axios";
import AppLayout from "../components/AppLayout";
import "../App.css";

function Reports() {
  const [summary, setSummary] = useState(null);
  const [monthly, setMonthly] = useState([]);
  const [categories, setCategories] = useState([]);
  const [profit, setProfit] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const formatCurrency = (value) =>
    `₹${Number(value || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const results = await Promise.all([
          api.get("/api/reports/summary"),
          api.get("/api/dashboard/monthly-report"),
          api.get("/api/dashboard/expense-category-report"),
          api.get("/api/dashboard/profit-analysis")
        ]);

        setSummary(results[0].data);
        setMonthly(results[1].data.monthly_reports || []);
        setCategories(results[2].data.expense_categories || []);
        setProfit(results[3].data);
      } catch (err) {
        setError(
          err.response?.data?.detail ||
          "Unable to load reports. Please login again and try."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchReports();
  }, []);

  const profitComplete =
    profit?.profit_calculation_complete === true;

  const hasCompletedSales =
    Number(profit?.total_ordered_sales_value || 0) > 0;

  const totalCategoryExpenses = categories.reduce(
    (total, item) => total + Number(item.total_amount || 0),
    0
  );

  if (loading) {
    return (
      <AppLayout title="Business Reports" subtitle="Your business performance at a glance">
        <div className="report-message">Loading business reports...</div>
      </AppLayout>
    );
  }

  if (error) {
    return (
      <AppLayout title="Business Reports" subtitle="Your business performance at a glance">
        <div className="report-error">
          <AlertTriangle size={20} />
          <span>{error}</span>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout
      title="Business Reports"
      subtitle="Track your business performance and financial results."
    >
      <style>{`
        .reports-page {
          width: 100%;
          min-width: 0;
          color: #172554;
        }

        .reports-page * {
          box-sizing: border-box;
        }

        .report-stats-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 17px;
          margin-bottom: 24px;
        }

        .report-stat-card,
        .report-panel {
          min-width: 0;
          background: #fff;
          border: 1px solid #e7eaf0;
          border-radius: 15px;
          box-shadow: 0 3px 12px rgba(15, 23, 42, 0.035);
        }

        .report-stat-card {
          padding: 21px;
        }

        .report-stat-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 18px;
        }

        .report-stat-icon {
          width: 42px;
          height: 42px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 12px;
        }

        .report-stat-icon.blue {
          color: #2563eb;
          background: #eff6ff;
        }

        .report-stat-icon.green {
          color: #059669;
          background: #ecfdf5;
        }

        .report-stat-icon.purple {
          color: #7c3aed;
          background: #f5f3ff;
        }

        .report-stat-icon.orange {
          color: #d97706;
          background: #fffbeb;
        }

        .report-stat-label {
          color: #64748b;
          font-size: 13px;
          font-weight: 600;
        }

        .report-stat-value {
          margin: 0;
          color: #172554;
          font-size: 23px;
          font-weight: 750;
          overflow-wrap: anywhere;
        }

        .report-stat-note {
          margin: 8px 0 0;
          color: #94a3b8;
          font-size: 12px;
        }

        .report-panel {
          padding: 23px;
          margin-bottom: 22px;
        }

        .report-panel-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 20px;
        }

        .report-panel-title {
          margin: 0;
          color: #172554;
          font-size: 17px;
          font-weight: 750;
        }

        .report-panel-subtitle {
          margin: 5px 0 0;
          color: #94a3b8;
          font-size: 12px;
        }

        .report-panel-icon {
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

        .report-table-wrap {
          width: 100%;
          overflow-x: auto;
        }

        .report-table {
          width: 100%;
          border-collapse: collapse;
          white-space: nowrap;
        }

        .report-table th,
        .report-table td {
          padding: 14px 13px;
          text-align: left;
          border-bottom: 1px solid #eef0f4;
          font-size: 13px;
        }

        .report-table th {
          color: #64748b;
          background: #f8fafc;
          font-weight: 700;
        }

        .report-table td {
          color: #334155;
        }

        .report-table tbody tr:last-child td {
          border-bottom: none;
        }

        .report-positive {
          color: #059669 !important;
          font-weight: 700;
        }

        .report-empty {
          padding: 22px 12px;
          text-align: center;
          color: #94a3b8;
          font-size: 13px;
        }

        .report-mobile-list {
          display: none;
        }

        .report-mobile-card {
          padding: 15px;
          border: 1px solid #e7eaf0;
          border-radius: 12px;
          margin-bottom: 10px;
        }

        .report-mobile-card h4 {
          margin: 0 0 13px;
          color: #172554;
          font-size: 14px;
        }

        .report-mobile-details {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 13px;
        }

        .report-mobile-details small {
          display: block;
          margin-bottom: 5px;
          color: #94a3b8;
          font-size: 11px;
        }

        .report-mobile-details strong {
          color: #334155;
          font-size: 13px;
          overflow-wrap: anywhere;
        }

        .profit-stats-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 13px;
        }

        .profit-stat {
          padding: 17px;
          border: 1px solid #e7eaf0;
          border-radius: 12px;
          background: #fff;
          min-width: 0;
        }

        .profit-stat span {
          display: block;
          margin-bottom: 10px;
          color: #64748b;
          font-size: 12px;
          font-weight: 600;
        }

        .profit-stat strong {
          color: #172554;
          font-size: 19px;
          overflow-wrap: anywhere;
        }

        .profit-warning {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 16px;
          margin-bottom: 18px;
          border: 1px solid #fcd34d;
          border-radius: 12px;
          background: #fffbeb;
          color: #92400e;
          font-size: 13px;
          line-height: 1.6;
        }

        .profit-warning svg {
          flex-shrink: 0;
          margin-top: 2px;
        }

        .profit-warning strong {
          display: block;
          margin-bottom: 4px;
        }

        .profit-info-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 13px;
          margin-top: 17px;
        }

        .profit-info-item {
          padding: 15px;
          border: 1px solid #e7eaf0;
          border-radius: 11px;
          background: #f8fafc;
        }

        .profit-info-item span {
          display: block;
          margin-bottom: 8px;
          color: #64748b;
          font-size: 12px;
        }

        .profit-info-item strong {
          color: #172554;
          font-size: 14px;
        }

        .calculation-status {
          display: inline-flex !important;
          width: fit-content;
          padding: 5px 10px;
          border-radius: 20px;
          font-size: 11px !important;
          font-weight: 700;
        }

        .calculation-status.complete {
          color: #047857;
          background: #d1fae5;
        }

        .calculation-status.incomplete {
          color: #92400e;
          background: #fef3c7;
        }

        .report-error,
        .report-message {
          padding: 18px;
          border-radius: 12px;
          background: #fff;
          border: 1px solid #e7eaf0;
          color: #64748b;
        }

        .report-error {
          display: flex;
          align-items: center;
          gap: 10px;
          color: #b91c1c;
          background: #fef2f2;
          border-color: #fecaca;
          overflow-wrap: anywhere;
        }

        @media (max-width: 1050px) {
          .report-stats-grid,
          .profit-stats-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 650px) {
          .report-stats-grid,
          .profit-stats-grid {
            grid-template-columns: 1fr;
            gap: 12px;
          }

          .report-stat-card {
            padding: 17px;
          }

          .report-stat-value {
            font-size: 21px;
          }

          .report-panel {
            padding: 16px;
            margin-bottom: 16px;
          }

          .report-panel-title {
            font-size: 15px;
          }

          .report-table-wrap {
            display: none;
          }

          .report-mobile-list {
            display: block;
          }

          .profit-info-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div className="reports-page">
        <div className="report-stats-grid">
          <div className="report-stat-card">
            <div className="report-stat-top">
              <span className="report-stat-label">Total Revenue</span>
              <div className="report-stat-icon blue">
                <TrendingUp size={21} />
              </div>
            </div>
            <h2 className="report-stat-value">
              {formatCurrency(summary?.total_revenue)}
            </h2>
            <p className="report-stat-note">Total business revenue</p>
          </div>

          <div className="report-stat-card">
            <div className="report-stat-top">
              <span className="report-stat-label">Total Expenses</span>
              <div className="report-stat-icon orange">
                <Receipt size={21} />
              </div>
            </div>
            <h2 className="report-stat-value">
              {formatCurrency(summary?.total_expenses)}
            </h2>
            <p className="report-stat-note">Recorded business expenses</p>
          </div>

          <div className="report-stat-card">
            <div className="report-stat-top">
              <span className="report-stat-label">Net Cash Flow</span>
              <div className="report-stat-icon green">
                <Wallet size={21} />
              </div>
            </div>
            <h2 className="report-stat-value">
              {formatCurrency(summary?.net_profit)}
            </h2>
            <p className="report-stat-note">Revenue minus expenses</p>
          </div>

          <div className="report-stat-card">
            <div className="report-stat-top">
              <span className="report-stat-label">Total Orders</span>
              <div className="report-stat-icon purple">
                <ShoppingCart size={21} />
              </div>
            </div>
            <h2 className="report-stat-value">
              {summary?.total_orders || 0}
            </h2>
            <p className="report-stat-note">Orders in your business</p>
          </div>
        </div>

        <section className="report-panel">
          <div className="report-panel-header">
            <div>
              <h2 className="report-panel-title">
                Monthly Sales and Expense Report
              </h2>
              <p className="report-panel-subtitle">
                Review your monthly financial performance
              </p>
            </div>
            <div className="report-panel-icon">
              <CalendarDays size={20} />
            </div>
          </div>

          {monthly.length === 0 ? (
            <div className="report-empty">
              No monthly report data available yet.
            </div>
          ) : (
            <>
              <div className="report-table-wrap">
                <table className="report-table">
                  <thead>
                    <tr>
                      <th>Month</th>
                      <th>Revenue</th>
                      <th>Expenses</th>
                      <th>Net Cash Flow</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthly.map((item) => (
                      <tr key={item.month}>
                        <td><strong>{item.month}</strong></td>
                        <td>{formatCurrency(item.revenue)}</td>
                        <td>{formatCurrency(item.expenses)}</td>
                        <td className="report-positive">
                          {formatCurrency(item.net_cash_flow)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="report-mobile-list">
                {monthly.map((item) => (
                  <div className="report-mobile-card" key={item.month}>
                    <h4>{item.month}</h4>
                    <div className="report-mobile-details">
                      <div>
                        <small>Revenue</small>
                        <strong>{formatCurrency(item.revenue)}</strong>
                      </div>
                      <div>
                        <small>Expenses</small>
                        <strong>{formatCurrency(item.expenses)}</strong>
                      </div>
                      <div>
                        <small>Net Cash Flow</small>
                        <strong>{formatCurrency(item.net_cash_flow)}</strong>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>

        <section className="report-panel">
          <div className="report-panel-header">
            <div>
              <h2 className="report-panel-title">Expense Category Report</h2>
              <p className="report-panel-subtitle">
                Understand where your business spends money
              </p>
            </div>
            <div className="report-panel-icon">
              <BarChart3 size={20} />
            </div>
          </div>

          {categories.length === 0 ? (
            <div className="report-empty">
              No expense records available yet.
            </div>
          ) : (
            <>
              <div className="report-table-wrap">
                <table className="report-table">
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th>Total Amount</th>
                      <th>Transactions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories.map((item) => (
                      <tr key={item.category}>
                        <td><strong>{item.category}</strong></td>
                        <td>{formatCurrency(item.total_amount)}</td>
                        <td>{item.total_transactions}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="report-mobile-list">
                {categories.map((item) => (
                  <div className="report-mobile-card" key={item.category}>
                    <h4>{item.category}</h4>
                    <div className="report-mobile-details">
                      <div>
                        <small>Total Amount</small>
                        <strong>{formatCurrency(item.total_amount)}</strong>
                      </div>
                      <div>
                        <small>Transactions</small>
                        <strong>{item.total_transactions}</strong>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <p className="report-panel-subtitle">
                Total categorized expenses: {formatCurrency(totalCategoryExpenses)}
              </p>
            </>
          )}
        </section>

        <section className="report-panel">
          <div className="report-panel-header">
            <div>
              <h2 className="report-panel-title">Profit Analysis</h2>
              <p className="report-panel-subtitle">
                Understand sales, product costs and gross profit
              </p>
            </div>
            <div className="report-panel-icon">
              <IndianRupee size={20} />
            </div>
          </div>

          {profit && (
            <>
              <div className="profit-stats-grid" style={{ marginBottom: 18 }}>
                <div className="profit-stat">
                  <span>Pending Orders</span>
                  <strong>{profit.pending_orders || 0}</strong>
                  <p className="report-panel-subtitle">
                    {formatCurrency(profit.pending_sales_value)}
                  </p>
                </div>

                <div className="profit-stat">
                  <span>Processing Orders</span>
                  <strong>{profit.processing_orders || 0}</strong>
                  <p className="report-panel-subtitle">
                    {formatCurrency(profit.processing_sales_value)}
                  </p>
                </div>
              </div>

              {!hasCompletedSales ? (
                <div className="profit-warning">
                  <AlertTriangle size={19} />
                  <div>
                    <strong>No completed orders yet</strong>
                    Your Pending and Processing sales are shown above.
                    Gross profit and profit margin will be calculated
                    when you have completed orders.
                  </div>
                </div>
              ) : !profitComplete ? (
                <div className="profit-warning">
                  <AlertTriangle size={19} />
                  <div>
                    <strong>Profit calculation is incomplete</strong>
                    {profit.items_missing_cost} completed order items do not
                    have recorded purchase costs. Gross profit and profit
                    margin are hidden to avoid showing an incorrect result.
                  </div>
                </div>
              ) : (
                <div className="profit-warning" style={{
                  background: "#ecfdf5",
                  borderColor: "#a7f3d0",
                  color: "#047857"
                }}>
                  <CircleCheck size={19} />
                  <div>
                    <strong>Profit calculation is complete</strong>
                    All completed order items have recorded purchase costs.
                  </div>
                </div>
              )}

              <div className="profit-stats-grid">
                <div className="profit-stat">
                  <span>Completed Sales Value</span>
                  <strong>
                    {formatCurrency(profit.total_ordered_sales_value)}
                  </strong>
                </div>

                <div className="profit-stat">
                  <span>Cost of Goods Sold</span>
                  <strong>
                    {formatCurrency(profit.total_cost_of_goods_sold)}
                  </strong>
                </div>

                <div className="profit-stat">
                  <span>Gross Profit</span>
                  <strong style={{
                    color: !hasCompletedSales || !profitComplete
                      ? "#d97706"
                      : "#059669"
                  }}>
                    {!hasCompletedSales
                      ? "Not available"
                      : profitComplete
                        ? formatCurrency(profit.gross_profit)
                        : "Incomplete"}
                  </strong>
                </div>

                <div className="profit-stat">
                  <span>Profit Margin</span>
                  <strong style={{
                    color: !hasCompletedSales || !profitComplete
                      ? "#d97706"
                      : "#059669"
                  }}>
                    {!hasCompletedSales
                      ? "Not available"
                      : profitComplete
                        ? `${Number(
                            profit.gross_profit_margin_percentage || 0
                          ).toFixed(2)}%`
                        : "Unavailable"}
                  </strong>
                </div>
              </div>

              <div className="profit-info-grid">
                <div className="profit-info-item">
                  <span>Items Missing Cost Information</span>
                  <strong>{profit.items_missing_cost ?? 0}</strong>
                </div>

                <div className="profit-info-item">
                  <span>Profit Calculation Status</span>
                  <strong>
                    <span className={`calculation-status ${
                      profitComplete ? "complete" : "incomplete"
                    }`}>
                      {profitComplete ? "Complete" : "Incomplete"}
                    </span>
                  </strong>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </AppLayout>
  );
}

export default Reports;
