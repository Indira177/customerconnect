import { useEffect, useState } from "react";
import {
  Bot,
  TrendingUp,
  Wallet,
  IndianRupee,
  ShoppingBag,
  Lightbulb,
  Package,
  Send,
  User,
  Sparkles,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";

import api from "../api/axios";
import AppLayout from "../components/AppLayout";
import "../App.css";

function AIAssistant() {
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [message, setMessage] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState("");
  const [chatHistory, setChatHistory] = useState([]);

  const formatCurrency = (amount) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(Number(amount || 0));

  useEffect(() => {
    fetchInsights();
  }, []);

  const fetchInsights = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get(
        "/api/ai-assistant/business-insights"
      );

      setInsights(response.data);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to load business insights."
      );
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();

    if (message.trim().length < 2) {
      setChatError("Please enter at least 2 characters.");
      return;
    }

    const question = message.trim();

    setChatHistory((previous) => [
      ...previous,
      { role: "user", content: question },
    ]);

    setMessage("");
    setChatError("");
    setChatLoading(true);

    try {
      const response = await api.post(
        "/api/ai-assistant/chat",
        { message: question }
      );

      setChatHistory((previous) => [
        ...previous,
        {
          role: "assistant",
          content: response.data.ai_response,
        },
      ]);
    } catch (err) {
      setChatError(
        err.response?.data?.detail ||
          "AI Assistant could not respond. Please try again."
      );
    } finally {
      setChatLoading(false);
    }
  };

  const metrics = insights
    ? [
        {
          title: "Total Revenue",
          value: formatCurrency(insights.total_revenue),
          icon: IndianRupee,
          color: "#2563eb",
          background: "#eff6ff",
        },
        {
          title: "Total Expenses",
          value: formatCurrency(insights.total_expenses),
          icon: Wallet,
          color: "#d97706",
          background: "#fffbeb",
        },
        {
          title: "Net Cash Flow",
          value: formatCurrency(insights.net_cash_flow),
          icon: TrendingUp,
          color:
            Number(insights.net_cash_flow) >= 0
              ? "#16a34a"
              : "#dc2626",
          background:
            Number(insights.net_cash_flow) >= 0
              ? "#f0fdf4"
              : "#fef2f2",
        },
        {
          title: "Total Orders",
          value: insights.total_orders ?? 0,
          icon: ShoppingBag,
          color: "#7c3aed",
          background: "#f5f3ff",
        },
      ]
    : [];

  return (
    <AppLayout>
      <div className="ai-page">
        <style>{`
          .ai-page {
            width: 100%;
            min-width: 0;
          }

          .ai-heading {
            display: flex;
            align-items: center;
            gap: 15px;
            margin-bottom: 25px;
          }

          .ai-heading-icon {
            width: 54px;
            height: 54px;
            border-radius: 15px;
            background: #eff6ff;
            color: #2563eb;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
          }

          .ai-heading h1 {
            margin: 0 0 6px;
            font-size: 26px;
            color: #172033;
          }

          .ai-heading p {
            margin: 0;
            color: #64748b;
            font-size: 14px;
          }

          .ai-section {
            margin-top: 25px;
            min-width: 0;
          }

          .ai-section-title {
            font-size: 18px;
            font-weight: 700;
            color: #1e293b;
            margin: 0 0 17px;
            display: flex;
            align-items: center;
            gap: 9px;
          }

          .ai-welcome {
            color: #64748b;
            font-size: 14px;
            margin: -5px 0 18px;
          }

          .ai-metrics {
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 16px;
          }

          .ai-metric-card {
            background: #fff;
            padding: 19px;
            border: 1px solid #e5e7eb;
            border-radius: 13px;
            min-width: 0;
            box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
          }

          .ai-metric-top {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 8px;
            margin-bottom: 17px;
          }

          .ai-metric-label {
            font-size: 13px;
            color: #64748b;
            margin: 0;
          }

          .ai-metric-icon {
            width: 39px;
            height: 39px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 10px;
            flex-shrink: 0;
          }

          .ai-metric-value {
            font-size: clamp(17px, 2vw, 23px);
            font-weight: 700;
            color: #1e293b;
            overflow-wrap: anywhere;
            margin: 0;
          }

          .ai-panel {
            background: #fff;
            border: 1px solid #e5e7eb;
            border-radius: 13px;
            padding: 22px;
            box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
            min-width: 0;
          }

          .ai-recommendation {
            display: flex;
            align-items: flex-start;
            gap: 12px;
            padding: 15px;
            margin-top: 11px;
            border-radius: 10px;
            background: #eff6ff;
            color: #1e40af;
            font-size: 14px;
            line-height: 1.6;
            overflow-wrap: anywhere;
          }

          .ai-recommendation-icon {
            flex-shrink: 0;
            margin-top: 2px;
          }

          .ai-stock-count {
            color: #64748b;
            font-size: 14px;
            margin: -4px 0 16px;
          }

          .ai-stock-count strong {
            color: #dc2626;
          }

          .ai-stock-table-wrap {
            width: 100%;
            overflow-x: auto;
          }

          .ai-stock-table {
            width: 100%;
            min-width: 430px;
            border-collapse: collapse;
          }

          .ai-stock-table th,
          .ai-stock-table td {
            padding: 13px 12px;
            text-align: left;
            border-bottom: 1px solid #e5e7eb;
            font-size: 13px;
          }

          .ai-stock-table th {
            background: #f8fafc;
            color: #64748b;
            font-weight: 600;
          }

          .ai-stock-mobile {
            display: none;
          }

          .ai-stock-card {
            border: 1px solid #e5e7eb;
            border-radius: 10px;
            padding: 14px;
            margin-top: 10px;
          }

          .ai-stock-card h3 {
            font-size: 15px;
            margin: 0 0 12px;
            overflow-wrap: anywhere;
          }

          .ai-stock-info {
            display: flex;
            justify-content: space-between;
            gap: 10px;
            font-size: 13px;
            padding: 7px 0;
            border-top: 1px solid #f1f5f9;
          }

          .ai-stock-info span {
            color: #64748b;
          }

          .ai-stock-danger {
            color: #dc2626;
            font-weight: 700;
          }

          .ai-stock-success {
            display: flex;
            align-items: center;
            gap: 9px;
            color: #15803d;
            background: #f0fdf4;
            padding: 14px;
            border-radius: 9px;
            font-size: 14px;
          }

          .ai-error {
            background: #fef2f2;
            border: 1px solid #fecaca;
            border-radius: 10px;
            padding: 15px;
            color: #b91c1c;
            font-size: 14px;
          }

          .ai-retry {
            border: none;
            background: #eff6ff;
            color: #2563eb;
            padding: 9px 13px;
            border-radius: 7px;
            cursor: pointer;
            margin-top: 10px;
            font-weight: 600;
          }

          .ai-loading {
            min-height: 180px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 12px;
            color: #64748b;
          }

          .ai-chat-panel {
            padding: 0;
            overflow: hidden;
          }

          .ai-chat-header {
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 18px 21px;
            border-bottom: 1px solid #e5e7eb;
          }

          .ai-chat-avatar {
            width: 43px;
            height: 43px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            background: #eff6ff;
            color: #2563eb;
            flex-shrink: 0;
          }

          .ai-chat-header h2 {
            margin: 0 0 4px;
            font-size: 17px;
            color: #1e293b;
          }

          .ai-chat-header p {
            margin: 0;
            color: #16a34a;
            font-size: 12px;
          }

          .ai-chat-body {
            background: #f8fafc;
            padding: 20px;
            height: 350px;
            overflow-y: auto;
          }

          .ai-chat-empty {
            height: 100%;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            text-align: center;
            color: #64748b;
            gap: 10px;
          }

          .ai-chat-empty strong {
            color: #334155;
            font-size: 15px;
          }

          .ai-chat-empty p {
            font-size: 13px;
            margin: 0;
          }

          .ai-chat-row {
            display: flex;
            gap: 9px;
            margin-bottom: 18px;
            align-items: flex-start;
          }

          .ai-chat-row.user-row {
            flex-direction: row-reverse;
          }

          .ai-message-avatar {
            width: 31px;
            height: 31px;
            flex-shrink: 0;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            background: #e2e8f0;
            color: #475569;
          }

          .user-row .ai-message-avatar {
            background: #dbeafe;
            color: #2563eb;
          }

          .ai-message {
            max-width: 82%;
            padding: 12px 14px;
            border-radius: 12px;
            background: #fff;
            border: 1px solid #e5e7eb;
            min-width: 0;
          }

          .user-row .ai-message {
            background: #dbeafe;
            border-color: #bfdbfe;
          }

          .ai-message-name {
            font-size: 11px;
            font-weight: 700;
            color: #64748b;
            margin-bottom: 6px;
          }

          .ai-message-text {
            margin: 0;
            font-size: 13px;
            line-height: 1.65;
            color: #1e293b;
            white-space: pre-wrap;
            overflow-wrap: anywhere;
          }

          .ai-typing {
            font-size: 13px;
            color: #64748b;
            margin-left: 40px;
          }

          .ai-chat-error {
            margin: 12px 20px 0;
            color: #dc2626;
            font-size: 13px;
          }

          .ai-chat-form {
            display: flex;
            gap: 10px;
            padding: 15px 18px;
            background: #fff;
            border-top: 1px solid #e5e7eb;
          }

          .ai-chat-input {
            flex: 1;
            min-width: 0;
            height: 45px;
            border: 1px solid #cbd5e1;
            border-radius: 9px;
            padding: 10px 13px;
            font-size: 14px;
            outline: none;
            box-sizing: border-box;
          }

          .ai-chat-input:focus {
            border-color: #2563eb;
            box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
          }

          .ai-send-btn {
            border: none;
            border-radius: 9px;
            background: #2563eb;
            color: white;
            padding: 0 19px;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            flex-shrink: 0;
          }

          .ai-send-btn:disabled {
            opacity: 0.55;
            cursor: not-allowed;
          }

          @media (max-width: 1050px) {
            .ai-metrics {
              grid-template-columns: repeat(2, minmax(0, 1fr));
            }
          }

          @media (max-width: 750px) {
            .ai-heading h1 {
              font-size: 23px;
            }

            .ai-heading-icon {
              width: 46px;
              height: 46px;
            }

            .ai-panel {
              padding: 16px;
            }

            .ai-stock-table-wrap {
              display: none;
            }

            .ai-stock-mobile {
              display: block;
            }

            .ai-chat-panel {
              padding: 0;
            }

            .ai-chat-header {
              padding: 15px;
            }

            .ai-chat-body {
              height: 360px;
              padding: 14px;
            }

            .ai-message {
              max-width: 86%;
            }

            .ai-chat-form {
              padding: 12px;
            }

            .ai-send-btn {
              padding: 0 14px;
            }
          }

          @media (max-width: 420px) {
            .ai-heading {
              align-items: flex-start;
              gap: 11px;
            }

            .ai-heading h1 {
              font-size: 20px;
            }

            .ai-heading p {
              font-size: 12px;
              line-height: 1.5;
            }

            .ai-metrics {
              grid-template-columns: repeat(2, minmax(0, 1fr));
              gap: 9px;
            }

            .ai-metric-card {
              padding: 13px;
            }

            .ai-metric-top {
              margin-bottom: 12px;
            }

            .ai-metric-icon {
              width: 32px;
              height: 32px;
            }

            .ai-metric-label {
              font-size: 11px;
            }

            .ai-metric-value {
              font-size: 16px;
            }

            .ai-section-title {
              font-size: 17px;
            }

            .ai-chat-form {
              gap: 7px;
              padding: 10px;
            }

            .ai-chat-input {
              font-size: 12px;
              padding: 9px;
            }

            .ai-send-btn {
              padding: 0 11px;
              font-size: 12px;
            }
          }
        `}</style>

        <div className="ai-heading">
          <div className="ai-heading-icon">
            <Bot size={29} />
          </div>
          <div>
            <h1>AI Business Assistant</h1>
            <p>
              Understand your business and make smarter decisions with AI.
            </p>
          </div>
        </div>

        {loading && (
          <div className="ai-panel ai-loading">
            <Bot size={28} />
            <p>Loading AI Business Assistant...</p>
          </div>
        )}

        {!loading && error && (
          <div className="ai-error">
            <AlertTriangle size={18} style={{ verticalAlign: "middle" }} />
            {" "}{error}
            <br />
            <button className="ai-retry" onClick={fetchInsights}>
              <RefreshCw size={14} style={{ verticalAlign: "middle" }} />
              {" "}Retry
            </button>
          </div>
        )}

        {!loading && insights && (
          <>
            <section className="ai-section">
              <h2 className="ai-section-title">
                <TrendingUp size={21} />
                Business Insights
              </h2>

              <p className="ai-welcome">
                Welcome, <strong>{insights.business_name}</strong>. Here's
                your business overview.
              </p>

              <div className="ai-metrics">
                {metrics.map((metric) => {
                  const Icon = metric.icon;

                  return (
                    <div className="ai-metric-card" key={metric.title}>
                      <div className="ai-metric-top">
                        <p className="ai-metric-label">{metric.title}</p>
                        <div
                          className="ai-metric-icon"
                          style={{
                            background: metric.background,
                            color: metric.color,
                          }}
                        >
                          <Icon size={20} />
                        </div>
                      </div>

                      <h3
                        className="ai-metric-value"
                        style={{
                          color:
                            metric.title === "Net Cash Flow"
                              ? metric.color
                              : "#1e293b",
                        }}
                      >
                        {metric.value}
                      </h3>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="ai-section ai-panel">
              <h2 className="ai-section-title">
                <Sparkles size={21} />
                AI Recommendations
              </h2>

              {insights.ai_recommendations?.length > 0 ? (
                insights.ai_recommendations.map((item, index) => (
                  <div className="ai-recommendation" key={index}>
                    <Lightbulb
                      className="ai-recommendation-icon"
                      size={19}
                    />
                    <span>{item}</span>
                  </div>
                ))
              ) : (
                <p>No recommendations available.</p>
              )}
            </section>

            <section className="ai-section ai-panel">
              <h2 className="ai-section-title">
                <Package size={21} />
                Low Stock Alerts
              </h2>

              <p className="ai-stock-count">
                Products requiring attention:{" "}
                <strong>{insights.low_stock_product_count}</strong>
              </p>

              {insights.low_stock_products?.length > 0 ? (
                <>
                  <div className="ai-stock-table-wrap">
                    <table className="ai-stock-table">
                      <thead>
                        <tr>
                          <th>Product</th>
                          <th>Current Stock</th>
                          <th>Minimum Stock</th>
                        </tr>
                      </thead>
                      <tbody>
                        {insights.low_stock_products.map((product) => (
                          <tr key={product.product_id}>
                            <td>
                              <strong>{product.product_name}</strong>
                            </td>
                            <td className="ai-stock-danger">
                              {product.stock_quantity}
                            </td>
                            <td>{product.low_stock_threshold}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="ai-stock-mobile">
                    {insights.low_stock_products.map((product) => (
                      <div
                        className="ai-stock-card"
                        key={product.product_id}
                      >
                        <h3>{product.product_name}</h3>
                        <div className="ai-stock-info">
                          <span>Current Stock</span>
                          <strong className="ai-stock-danger">
                            {product.stock_quantity}
                          </strong>
                        </div>
                        <div className="ai-stock-info">
                          <span>Minimum Stock</span>
                          <strong>{product.low_stock_threshold}</strong>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="ai-stock-success">
                  <CheckCircle2 size={19} />
                  All products have sufficient stock.
                </div>
              )}
            </section>
          </>
        )}

        <section className="ai-section ai-panel ai-chat-panel">
          <div className="ai-chat-header">
            <div className="ai-chat-avatar">
              <Bot size={24} />
            </div>
            <div>
              <h2>AI Business Chat</h2>
              <p>Ask questions about your business</p>
            </div>
          </div>

          <div className="ai-chat-body">
            {chatHistory.length === 0 ? (
              <div className="ai-chat-empty">
                <div className="ai-chat-avatar">
                  <Sparkles size={24} />
                </div>
                <strong>How can I help your business today?</strong>
                <p>
                  Example: How can I improve my business cash flow?
                </p>
              </div>
            ) : (
              chatHistory.map((chat, index) => (
                <div
                  key={index}
                  className={`ai-chat-row ${
                    chat.role === "user" ? "user-row" : ""
                  }`}
                >
                  <div className="ai-message-avatar">
                    {chat.role === "user" ? (
                      <User size={16} />
                    ) : (
                      <Bot size={17} />
                    )}
                  </div>

                  <div className="ai-message">
                    <div className="ai-message-name">
                      {chat.role === "user" ? "You" : "AI Assistant"}
                    </div>
                    <p className="ai-message-text">{chat.content}</p>
                  </div>
                </div>
              ))
            )}

            {chatLoading && (
              <div className="ai-typing">
                AI Assistant is thinking...
              </div>
            )}
          </div>

          {chatError && (
            <p className="ai-chat-error">{chatError}</p>
          )}

          <form className="ai-chat-form" onSubmit={sendMessage}>
            <input
              className="ai-chat-input"
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Ask your business question..."
              maxLength={2000}
            />

            <button
              className="ai-send-btn"
              type="submit"
              disabled={chatLoading || message.trim().length < 2}
            >
              <Send size={17} />
              Send
            </button>
          </form>
        </section>
      </div>
    </AppLayout>
  );
}

export default AIAssistant;
