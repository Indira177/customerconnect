import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  Users,
  ShoppingCart,
  Package,
  Receipt,
  BarChart3,
  IndianRupee,
  TrendingUp,
  ArrowUpRight,
  Wallet,
  Plus,
  CreditCard,
  Activity
} from "lucide-react";

import api from "./api/axios";
import AppLayout from "./components/AppLayout";
import "./App.css";

function Dashboard() {
  const [summary, setSummary] = useState({
    total_revenue: 0,
    total_orders: 0,
    total_customers: 0,
    total_expenses: 0
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [monthlyReports, setMonthlyReports] = useState([]);
  const [monthlyLoading, setMonthlyLoading] = useState(true);
  const [monthlyError, setMonthlyError] = useState("");

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/api/dashboard/summary");
        setSummary(response.data);
      } catch (err) {
        setError(
          err.response?.data?.detail ||
          "Unable to load dashboard data. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  useEffect(() => {
    const fetchMonthlyReport = async () => {
      try {
        setMonthlyLoading(true);
        setMonthlyError("");

        const response = await api.get("/api/dashboard/monthly-report");
        setMonthlyReports(response.data.monthly_reports || []);
      } catch (err) {
        setMonthlyError("Unable to load monthly revenue chart.");
      } finally {
        setMonthlyLoading(false);
      }
    };

    fetchMonthlyReport();
  }, []);

  const formatCurrency = (value) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0
    }).format(Number(value ?? 0));

  const stats = [
    {
      title: "Total Revenue",
      value: formatCurrency(summary.total_revenue),
      description: "Completed payments",
      icon: IndianRupee,
      color: "revenue"
    },
    {
      title: "Total Orders",
      value: summary.total_orders ?? 0,
      description: "Orders recorded",
      icon: ShoppingCart,
      color: "orders"
    },
    {
      title: "Total Customers",
      value: summary.total_customers ?? 0,
      description: "Registered customers",
      icon: Users,
      color: "customers"
    },
    {
      title: "Total Expenses",
      value: formatCurrency(summary.total_expenses),
      description: "Recorded expenses",
      icon: Receipt,
      color: "expenses"
    }
  ];

  const monthlyMax = Math.max(
    1,
    ...monthlyReports.flatMap((item) => [
      Number(item.revenue || 0),
      Number(item.expenses || 0)
    ])
  );

  const quickActions = [
    {
      title: "Add Customer",
      description: "Create a customer profile",
      icon: Users,
      path: "/customers",
      color: "purple"
    },
    {
      title: "Create Order",
      description: "Record a new order",
      icon: ShoppingCart,
      path: "/orders",
      color: "blue"
    },
    {
      title: "Add Product",
      description: "Update your inventory",
      icon: Package,
      path: "/inventory",
      color: "green"
    },
    {
      title: "Record Expense",
      description: "Track business spending",
      icon: Receipt,
      path: "/expenses",
      color: "orange"
    }
  ];

  const snapshotItems = [
    {
      title: "Orders",
      description: "Manage customer orders",
      icon: ShoppingCart,
      path: "/orders"
    },
    {
      title: "Payments",
      description: "Track money received",
      icon: CreditCard,
      path: "/payments"
    },
    {
      title: "Reports",
      description: "Review business performance",
      icon: BarChart3,
      path: "/reports"
    }
  ];

  return (
    <AppLayout
      title="Dashboard"
      subtitle="Welcome back! Here's your business overview."
    >
      <style>{`
        .db-page {
          width: 100%;
          color: #172033;
        }

        .db-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          margin-bottom: 25px;
        }

        .db-heading h2 {
          margin: 0;
          color: #172033;
          font-size: 20px;
          font-weight: 750;
          letter-spacing: -0.6px;
        }

        .db-heading p {
          margin: 7px 0 0;
          color: #8993a7;
          font-size: 12px;
        }

        .db-create-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          min-height: 42px;
          padding: 0 17px;
          color: white;
          border-radius: 9px;
          background: #6258e8;
          box-shadow: 0 5px 13px rgba(98,88,232,.2);
          font-size: 12px;
          font-weight: 650;
          transition: .2s ease;
          white-space: nowrap;
        }

        .db-create-button:hover {
          background: #5146d6;
          transform: translateY(-2px);
        }

        .db-error {
          margin-bottom: 20px;
          padding: 12px 15px;
          color: #b93838;
          border: 1px solid #f2d3d3;
          border-radius: 9px;
          background: #fff5f5;
          font-size: 12px;
        }

        .db-stats {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 17px;
          margin-bottom: 22px;
        }

        .db-stat-card {
          min-width: 0;
          padding: 19px;
          border: 1px solid #e8ebf2;
          border-radius: 13px;
          background: #fff;
          box-shadow: 0 3px 12px rgba(25,35,65,.025);
          transition: transform .2s ease, box-shadow .2s ease;
        }

        .db-stat-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 9px 22px rgba(25,35,65,.07);
        }

        .db-stat-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 20px;
        }

        .db-stat-label {
          color: #7f8ba1;
          font-size: 11px;
          font-weight: 600;
        }

        .db-stat-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 39px;
          height: 39px;
          flex-shrink: 0;
          border-radius: 11px;
        }

        .db-stat-icon.revenue {
          color: #5b58dc;
          background: #efefff;
        }

        .db-stat-icon.orders {
          color: #8b5ce0;
          background: #f4edff;
        }

        .db-stat-icon.customers {
          color: #149d78;
          background: #e8f8f2;
        }

        .db-stat-icon.expenses {
          color: #e18b35;
          background: #fff3e7;
        }

        .db-stat-value {
          overflow-wrap: anywhere;
          margin: 0;
          color: #172033;
          font-size: clamp(19px, 2vw, 25px);
          font-weight: 750;
          letter-spacing: -1px;
        }

        .db-stat-description {
          display: flex;
          align-items: center;
          gap: 6px;
          margin: 10px 0 0;
          color: #98a1b2;
          font-size: 10px;
        }

        .db-stat-description svg {
          color: #19a67d;
        }

        .db-main-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.75fr) minmax(260px, .95fr);
          gap: 18px;
          margin-bottom: 20px;
        }

        .db-panel {
          min-width: 0;
          padding: 21px;
          border: 1px solid #e8ebf2;
          border-radius: 13px;
          background: #fff;
          box-shadow: 0 3px 12px rgba(25,35,65,.025);
        }

        .db-panel-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
        }

        .db-panel-header h3 {
          margin: 0;
          color: #202a40;
          font-size: 14px;
          font-weight: 750;
        }

        .db-panel-header p {
          margin: 6px 0 0;
          color: #929bad;
          font-size: 11px;
        }

        .db-period {
          padding: 7px 10px;
          color: #6258e8;
          border: 1px solid #e9e6ff;
          border-radius: 7px;
          background: #f7f6ff;
          font-size: 10px;
          font-weight: 650;
        }

        .db-chart-summary {
          margin-top: 22px;
        }

        .db-chart-total {
          color: #172033;
          font-size: 25px;
          font-weight: 750;
          letter-spacing: -1px;
        }

        .db-chart-caption {
          margin-top: 5px;
          color: #929bad;
          font-size: 10px;
        }

        .db-chart-legend {
          display: flex;
          gap: 17px;
          margin: 22px 0 14px;
        }

        .db-legend-item {
          display: flex;
          align-items: center;
          gap: 7px;
          color: #78849a;
          font-size: 10px;
        }

        .db-legend-dot {
          width: 8px;
          height: 8px;
          border-radius: 3px;
        }

        .db-legend-revenue {
          background: #655be9;
        }

        .db-legend-expense {
          background: #f2a45e;
        }

        .db-chart {
          display: flex;
          align-items: stretch;
          gap: 10px;
          min-height: 190px;
          padding: 12px 5px 0;
          overflow-x: auto;
          border-bottom: 1px solid #edf0f5;
          background-image: linear-gradient(
            to bottom,
            transparent 24%,
            #f0f2f7 25%,
            transparent 25.5%,
            transparent 49%,
            #f0f2f7 50%,
            transparent 50.5%,
            transparent 74%,
            #f0f2f7 75%,
            transparent 75.5%
          );
        }

        .db-chart-column {
          display: flex;
          flex: 1 0 58px;
          flex-direction: column;
          align-items: center;
          justify-content: flex-end;
          min-width: 58px;
        }

        .db-bars {
          display: flex;
          align-items: flex-end;
          justify-content: center;
          gap: 5px;
          width: 100%;
          height: 140px;
        }

        .db-bar {
          width: 15px;
          min-height: 3px;
          border-radius: 5px 5px 2px 2px;
          transition: height .3s ease;
        }

        .db-bar.revenue {
          background: linear-gradient(180deg, #8279f5, #6258e8);
        }

        .db-bar.expense {
          background: linear-gradient(180deg, #ffc48e, #f19b4f);
        }

        .db-chart-month {
          margin-top: 10px;
          color: #737f95;
          font-size: 10px;
          font-weight: 650;
          white-space: nowrap;
        }

        .db-chart-amount {
          margin: 5px 0 9px;
          color: #929bad;
          font-size: 9px;
          white-space: nowrap;
        }

        .db-chart-message {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          min-height: 155px;
          color: #929bad;
          text-align: center;
          font-size: 11px;
        }

        .db-chart-error {
          color: #c34a4a;
        }

        .db-actions {
          display: flex;
          flex-direction: column;
          gap: 10px;
          margin-top: 20px;
        }

        .db-action-link {
          display: flex;
          align-items: center;
          gap: 11px;
          padding: 11px;
          border: 1px solid #edf0f5;
          border-radius: 9px;
          background: #fff;
          transition: .2s ease;
        }

        .db-action-link:hover {
          border-color: #d9d5ff;
          background: #faf9ff;
          transform: translateX(2px);
        }

        .db-action-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 37px;
          height: 37px;
          flex-shrink: 0;
          border-radius: 9px;
        }

        .db-action-icon.purple {
          color: #795ce0;
          background: #f1edff;
        }

        .db-action-icon.blue {
          color: #4e7cdb;
          background: #edf3ff;
        }

        .db-action-icon.green {
          color: #169b75;
          background: #e9f8f2;
        }

        .db-action-icon.orange {
          color: #dd8a39;
          background: #fff3e7;
        }

        .db-action-copy {
          flex: 1;
          min-width: 0;
        }

        .db-action-copy strong {
          display: block;
          color: #303b51;
          font-size: 11px;
          font-weight: 700;
        }

        .db-action-copy span {
          display: block;
          margin-top: 4px;
          color: #929bad;
          font-size: 9px;
        }

        .db-action-arrow {
          color: #a3aabd;
        }

        .db-snapshot {
          margin-bottom: 5px;
        }

        .db-snapshot-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 13px;
          margin-top: 18px;
        }

        .db-snapshot-link {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 0;
          padding: 15px;
          border: 1px solid #edf0f5;
          border-radius: 10px;
          background: #fff;
          transition: .2s ease;
        }

        .db-snapshot-link:hover {
          border-color: #d9d5ff;
          background: #faf9ff;
          transform: translateY(-2px);
        }

        .db-snapshot-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 38px;
          height: 38px;
          flex-shrink: 0;
          color: #6258e8;
          border-radius: 10px;
          background: #f0efff;
        }

        .db-snapshot-copy {
          min-width: 0;
        }

        .db-snapshot-copy strong {
          display: block;
          color: #303b51;
          font-size: 11px;
        }

        .db-snapshot-copy span {
          display: block;
          margin-top: 5px;
          color: #929bad;
          font-size: 9px;
        }

        @media (max-width: 1150px) {
          .db-stats {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .db-main-grid {
            grid-template-columns: minmax(0, 1fr);
          }

          .db-actions {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 650px) {
          .db-heading {
            align-items: flex-start;
            flex-direction: column;
          }

          .db-create-button {
            width: 100%;
          }

          .db-stats {
            gap: 10px;
          }

          .db-stat-card {
            padding: 14px;
          }

          .db-stat-top {
            margin-bottom: 14px;
          }

          .db-stat-value {
            font-size: 19px;
          }

          .db-panel {
            padding: 15px;
          }

          .db-actions {
            grid-template-columns: 1fr;
          }

          .db-snapshot-grid {
            grid-template-columns: 1fr;
          }

          .db-chart {
            min-height: 175px;
          }
        }
      `}</style>

      <div className="db-page">

        <section className="db-heading">
          <div>
            <h2>Business Overview</h2>
            <p>Track your business performance at a glance.</p>
          </div>

          <Link to="/orders" className="db-create-button">
            <Plus size={17} />
            Create New Order
          </Link>
        </section>

        {error && (
          <div className="db-error" role="alert">
            {error}
          </div>
        )}

        <section className="db-stats">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <div className="db-stat-card" key={stat.title}>
                <div className="db-stat-top">
                  <span className="db-stat-label">{stat.title}</span>

                  <div className={`db-stat-icon ${stat.color}`}>
                    <Icon size={20} />
                  </div>
                </div>

                <h3 className="db-stat-value">
                  {loading ? "Loading..." : stat.value}
                </h3>

                <p className="db-stat-description">
                  <Activity size={13} />
                  {stat.description}
                </p>
              </div>
            );
          })}
        </section>

        <section className="db-main-grid">

          <div className="db-panel">
            <div className="db-panel-header">
              <div>
                <h3>Revenue Overview</h3>
                <p>Monthly revenue and expense performance</p>
              </div>

              <span className="db-period">Monthly</span>
            </div>

            <div className="db-chart-summary">
              <div className="db-chart-total">
                {loading ? "Loading..." : formatCurrency(summary.total_revenue)}
              </div>
              <div className="db-chart-caption">
                Total completed payments
              </div>
            </div>

            <div className="db-chart-legend">
              <span className="db-legend-item">
                <i className="db-legend-dot db-legend-revenue" />
                Revenue
              </span>

              <span className="db-legend-item">
                <i className="db-legend-dot db-legend-expense" />
                Expenses
              </span>
            </div>

            {monthlyLoading ? (
              <div className="db-chart-message">
                Loading monthly report...
              </div>
            ) : monthlyError ? (
              <div className="db-chart-message db-chart-error">
                {monthlyError}
              </div>
            ) : monthlyReports.length === 0 ? (
              <div className="db-chart-message">
                No monthly revenue data available yet.
              </div>
            ) : (
              <div className="db-chart">
                {monthlyReports.map((item) => {
                  const revenue = Number(item.revenue || 0);
                  const expenses = Number(item.expenses || 0);

                  const revenueHeight =
                    revenue > 0 ? Math.max(5, (revenue / monthlyMax) * 140) : 3;

                  const expenseHeight =
                    expenses > 0 ? Math.max(5, (expenses / monthlyMax) * 140) : 3;

                  const monthLabel = new Date(
                    `${item.month}-01T00:00:00`
                  ).toLocaleDateString("en-IN", {
                    month: "short",
                    year: "2-digit"
                  });

                  return (
                    <div className="db-chart-column" key={item.month}>
                      <div className="db-bars">
                        <div
                          className="db-bar revenue"
                          style={{ height: `${revenueHeight}px` }}
                          title={`Revenue: ${formatCurrency(revenue)}`}
                        />

                        <div
                          className="db-bar expense"
                          style={{ height: `${expenseHeight}px` }}
                          title={`Expenses: ${formatCurrency(expenses)}`}
                        />
                      </div>

                      <strong className="db-chart-month">{monthLabel}</strong>
                      <span className="db-chart-amount">
                        {formatCurrency(revenue)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="db-panel">
            <div className="db-panel-header">
              <div>
                <h3>Quick Actions</h3>
                <p>Manage your daily activities</p>
              </div>
            </div>

            <div className="db-actions">
              {quickActions.map((action) => {
                const Icon = action.icon;

                return (
                  <Link
                    to={action.path}
                    className="db-action-link"
                    key={action.title}
                  >
                    <div className={`db-action-icon ${action.color}`}>
                      <Icon size={18} />
                    </div>

                    <div className="db-action-copy">
                      <strong>{action.title}</strong>
                      <span>{action.description}</span>
                    </div>

                    <ArrowUpRight
                      size={16}
                      className="db-action-arrow"
                    />
                  </Link>
                );
              })}
            </div>
          </div>

        </section>

        <section className="db-panel db-snapshot">
          <div className="db-panel-header">
            <div>
              <h3>Business Snapshot</h3>
              <p>Access your important business sections</p>
            </div>

            <Wallet size={21} color="#6258e8" />
          </div>

          <div className="db-snapshot-grid">
            {snapshotItems.map((item) => {
              const Icon = item.icon;

              return (
                <Link
                  to={item.path}
                  className="db-snapshot-link"
                  key={item.title}
                >
                  <div className="db-snapshot-icon">
                    <Icon size={19} />
                  </div>

                  <div className="db-snapshot-copy">
                    <strong>{item.title}</strong>
                    <span>{item.description}</span>
                  </div>

                  <ArrowUpRight
                    size={15}
                    className="db-action-arrow"
                  />
                </Link>
              );
            })}
          </div>
        </section>

      </div>
    </AppLayout>
  );
}

export default Dashboard;
