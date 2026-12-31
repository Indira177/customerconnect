import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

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
  ThumbsUp,
  ThumbsDown,
  Clock,
  ClipboardList,
  Save,
} from "lucide-react";

import api from "../api/axios";
import AppLayout from "../components/AppLayout";
import "../App.css";

function AIAssistant() {
  const navigate = useNavigate();

  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [message, setMessage] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState("");
  const [chatHistory, setChatHistory] = useState([]);

  // Advanced AI Recommendations
  const [advancedRecommendations, setAdvancedRecommendations] = useState(null);
  const [recommendationsLoading, setRecommendationsLoading] = useState(false);
  const [recommendationsError, setRecommendationsError] = useState("");
  const [savingRecommendationId, setSavingRecommendationId] = useState(null);
  const [savedRecommendationIds, setSavedRecommendationIds] = useState({});
  const [recommendationSuccess, setRecommendationSuccess] = useState("");

  // AI Decision Memory
  const [decisionRecords, setDecisionRecords] = useState([]);
  const [decisionsLoading, setDecisionsLoading] = useState(false);
  const [decisionsError, setDecisionsError] = useState("");
  const [decisionActionLoading, setDecisionActionLoading] = useState(null);
  const [decisionSuccess, setDecisionSuccess] = useState("");

  // Outcome form
  const [selectedOutcomeId, setSelectedOutcomeId] = useState(null);
  const [actionTaken, setActionTaken] = useState("");
  const [outcomeNotes, setOutcomeNotes] = useState("");
  const [outcomeStatus, setOutcomeStatus] = useState("improved");
  const [outcomeLoading, setOutcomeLoading] = useState(false);

  const formatCurrency = (amount) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(Number(amount || 0));

  // Connect accepted recommendations to AI Action Assistant
  const openAIActionAssistant = (decision) => {
    const title = decision.recommendation_title || "";
    const details = decision.recommendation_details || "";

    const combinedText = `${title} ${details}`.toLowerCase();

    let action = "followup";

    if (
      combinedText.includes("payment") ||
      combinedText.includes("outstanding") ||
      combinedText.includes("collection") ||
      combinedText.includes("cash flow")
    ) {
      action = "payment";
    } else if (
      combinedText.includes("stock") ||
      combinedText.includes("inventory") ||
      combinedText.includes("reorder")
    ) {
      action = "inventory";
    }

    const params = new URLSearchParams({
      action,
      decisionId: String(decision.id),
      title,
      suggestedAction: details,
    });

    navigate(`/ai-action-assistant?${params.toString()}`);
  };

  useEffect(() => {
    fetchInsights();
    fetchDecisionRecords();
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

  const fetchDecisionRecords = async () => {
    try {
      setDecisionsLoading(true);
      setDecisionsError("");

      const response = await api.get(
        "/api/ai-decision-memory/list"
      );

      setDecisionRecords(response.data.decisions || []);
    } catch (err) {
      setDecisionsError(
        err.response?.data?.detail ||
          "Unable to load Decision Memory records."
      );
    } finally {
      setDecisionsLoading(false);
    }
  };

  const generateAdvancedRecommendations = async () => {
    try {
      setRecommendationsLoading(true);
      setRecommendationsError("");
      setRecommendationSuccess("");
      setAdvancedRecommendations(null);
      setSavedRecommendationIds({});

      const response = await api.post(
        "/api/ai-recommendations/generate"
      );

      setAdvancedRecommendations(
        response.data.ai_recommendations || null
      );
    } catch (err) {
      setRecommendationsError(
        err.response?.data?.detail ||
          "Unable to generate AI recommendations. Please try again."
      );
    } finally {
      setRecommendationsLoading(false);
    }
  };

  const saveRecommendation = async (item) => {
    try {
      setSavingRecommendationId(item.title);
      setRecommendationsError("");
      setRecommendationSuccess("");

      const response = await api.post(
        "/api/ai-decision-memory/save-generated",
        {
          title: item.title,
          priority: item.priority,
          problem: item.problem,
          reason: item.reason,
          suggested_action: item.suggested_action,
          expected_benefit: item.expected_benefit,
        }
      );

      const decisionId = response.data.decision_id;
      const isDuplicate = response.data.duplicate === true;

      setSavedRecommendationIds((previous) => ({
        ...previous,
        [item.title]: decisionId,
      }));

      setRecommendationSuccess(
        isDuplicate
          ? "This recommendation already exists in Decision Memory. Existing record loaded."
          : "New recommendation saved successfully to Decision Memory."
      );

      await fetchDecisionRecords();
    } catch (err) {
      setRecommendationsError(
        err.response?.data?.detail ||
          "Unable to save recommendation. Please try again."
      );
    } finally {
      setSavingRecommendationId(null);
    }
  };

  const updateOwnerDecision = async (decisionId, ownerDecision) => {
    try {
      setDecisionActionLoading(decisionId);
      setDecisionsError("");
      setDecisionSuccess("");

      await api.patch(
        `/api/ai-decision-memory/${decisionId}/decision`,
        {
          owner_decision: ownerDecision,
        }
      );

      setDecisionSuccess(
        `Recommendation marked as ${ownerDecision}.`
      );

      await fetchDecisionRecords();
    } catch (err) {
      setDecisionsError(
        err.response?.data?.detail ||
          "Unable to update the owner decision."
      );
    } finally {
      setDecisionActionLoading(null);
    }
  };

  const openOutcomeForm = (decision) => {
    setSelectedOutcomeId(decision.id);
    setActionTaken(decision.action_taken || "");
    setOutcomeNotes(decision.outcome_notes || "");
    setOutcomeStatus(
      decision.outcome_status === "not_recorded"
        ? "improved"
        : decision.outcome_status
    );
  };

  const saveOutcome = async (e) => {
    e.preventDefault();

    if (!selectedOutcomeId) {
      return;
    }

    try {
      setOutcomeLoading(true);
      setDecisionsError("");
      setDecisionSuccess("");

      await api.patch(
        `/api/ai-decision-memory/${selectedOutcomeId}/outcome`,
        {
          action_taken: actionTaken,
          outcome_notes: outcomeNotes,
          outcome_status: outcomeStatus,
        }
      );

      setDecisionSuccess("Business outcome saved successfully.");
      setSelectedOutcomeId(null);
      setActionTaken("");
      setOutcomeNotes("");

      await fetchDecisionRecords();
    } catch (err) {
      setDecisionsError(
        err.response?.data?.detail ||
          "Unable to save the business outcome."
      );
    } finally {
      setOutcomeLoading(false);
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
          title: "Total Collections",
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

  const getDecisionColor = (decision) => {
    if (decision === "accepted") return "#15803d";
    if (decision === "rejected") return "#dc2626";
    return "#b45309";
  };

  const getOutcomeLabel = (status) => {
    if (status === "improved") return "Improved";
    if (status === "no_change") return "No Change";
    if (status === "worsened") return "Worsened";
    return "Not Recorded";
  };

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

          .ai-metric-card,
          .ai-panel {
            background: #fff;
            border: 1px solid #e5e7eb;
            border-radius: 13px;
            box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
            min-width: 0;
          }

          .ai-metric-card {
            padding: 19px;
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
            padding: 22px;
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

          .ai-stock-count strong,
          .ai-stock-danger {
            color: #dc2626;
            font-weight: 700;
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

          .ai-stock-card,
          .decision-card {
            border: 1px solid #e5e7eb;
            border-radius: 10px;
            padding: 16px;
            margin-top: 12px;
            background: #fff;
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

          .ai-stock-success {
            display: flex;
            align-items: center;
            gap: 9px;
            color: #15803d;
            font-size: 14px;
            padding: 13px;
            background: #f0fdf4;
            border-radius: 9px;
          }

          .ai-chat-panel {
            padding: 0;
            overflow: hidden;
          }

          .ai-chat-header {
            display: flex;
            align-items: center;
            gap: 13px;
            padding: 20px 22px;
            border-bottom: 1px solid #e5e7eb;
          }

          .ai-chat-header h2 {
            font-size: 17px;
            margin: 0 0 4px;
            color: #1e293b;
          }

          .ai-chat-header p {
            font-size: 13px;
            margin: 0;
            color: #64748b;
          }

          .ai-chat-avatar {
            width: 43px;
            height: 43px;
            border-radius: 12px;
            display: flex;
            align-items: center;
            justify-content: center;
            background: #eff6ff;
            color: #2563eb;
            flex-shrink: 0;
          }

          .ai-chat-body {
            padding: 22px;
            min-height: 220px;
            max-height: 430px;
            overflow-y: auto;
          }

          .ai-chat-empty {
            min-height: 175px;
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            text-align: center;
            color: #475569;
            gap: 10px;
          }

          .ai-chat-empty p {
            color: #64748b;
            font-size: 13px;
            margin: 0;
          }

          .ai-chat-row {
            display: flex;
            align-items: flex-start;
            gap: 10px;
            margin-bottom: 18px;
          }

          .ai-chat-row.user-row {
            flex-direction: row-reverse;
          }

          .ai-message-avatar {
            width: 31px;
            height: 31px;
            border-radius: 50%;
            background: #eff6ff;
            color: #2563eb;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
          }

          .user-row .ai-message-avatar {
            background: #f1f5f9;
            color: #475569;
          }

          .ai-message {
            max-width: 82%;
            background: #f8fafc;
            border-radius: 10px;
            padding: 11px 14px;
            min-width: 0;
          }

          .user-row .ai-message {
            background: #eff6ff;
          }

          .ai-message-name {
            font-size: 12px;
            font-weight: 700;
            color: #475569;
            margin-bottom: 5px;
          }

          .ai-message-text {
            font-size: 14px;
            color: #334155;
            line-height: 1.6;
            margin: 0;
            white-space: pre-wrap;
            overflow-wrap: anywhere;
          }

          .ai-typing {
            color: #64748b;
            font-size: 13px;
            font-style: italic;
          }

          .ai-chat-error {
            color: #dc2626;
            font-size: 13px;
            padding: 0 22px;
          }

          .ai-chat-form {
            display: flex;
            gap: 10px;
            padding: 17px 22px;
            border-top: 1px solid #e5e7eb;
          }

          .ai-chat-input,
          .decision-input,
          .decision-textarea,
          .decision-select {
            width: 100%;
            min-width: 0;
            padding: 11px 13px;
            border: 1px solid #cbd5e1;
            border-radius: 9px;
            outline: none;
            font-size: 14px;
            background: #fff;
            color: #334155;
          }

          .ai-chat-input {
            flex: 1;
          }

          .ai-chat-input:focus,
          .decision-input:focus,
          .decision-textarea:focus,
          .decision-select:focus {
            border-color: #2563eb;
          }

          .decision-textarea {
            resize: vertical;
            min-height: 85px;
          }

          .ai-send-btn,
          .ai-retry,
          .decision-btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 7px;
            border: none;
            border-radius: 9px;
            padding: 11px 16px;
            background: #2563eb;
            color: #fff;
            font-size: 13px;
            font-weight: 600;
            cursor: pointer;
          }

          .ai-send-btn:disabled,
          .ai-retry:disabled,
          .decision-btn:disabled {
            opacity: 0.6;
            cursor: not-allowed;
          }

          .ai-retry {
            margin-top: 8px;
          }

          .decision-btn {
            margin: 5px 5px 5px 0;
          }

          .decision-btn.accept {
            background: #15803d;
          }

          .decision-btn.reject {
            background: #dc2626;
          }

          .decision-btn.pending {
            background: #64748b;
          }

          .decision-btn.outcome {
            background: #7c3aed;
          }

          .ai-error {
            background: #fef2f2;
            border: 1px solid #fecaca;
            color: #b91c1c;
            padding: 13px 15px;
            border-radius: 9px;
            font-size: 14px;
            margin-top: 15px;
          }

          .ai-success {
            background: #f0fdf4;
            border: 1px solid #bbf7d0;
            color: #166534;
            padding: 12px 14px;
            border-radius: 9px;
            font-size: 13px;
            margin-top: 12px;
          }

          .decision-status {
            display: inline-block;
            border-radius: 20px;
            padding: 5px 10px;
            font-size: 12px;
            font-weight: 700;
            background: #f1f5f9;
            text-transform: capitalize;
          }

          .decision-card h3 {
            color: #1e293b;
            font-size: 16px;
            margin: 0 0 10px;
          }

          .decision-card p {
            color: #475569;
            font-size: 14px;
            line-height: 1.6;
            overflow-wrap: anywhere;
          }

          .decision-form {
            margin-top: 16px;
            padding: 16px;
            border: 1px solid #ddd6fe;
            background: #faf5ff;
            border-radius: 10px;
          }

          .decision-form label {
            display: block;
            color: #334155;
            font-size: 13px;
            font-weight: 600;
            margin: 12px 0 6px;
          }

          .decision-meta {
            color: #64748b;
            font-size: 12px;
            margin-top: 8px;
          }

          @media (max-width: 1000px) {
            .ai-metrics {
              grid-template-columns: repeat(2, minmax(0, 1fr));
            }
          }

          @media (max-width: 600px) {
            .ai-metrics {
              grid-template-columns: 1fr 1fr;
              gap: 10px;
            }

            .ai-metric-card {
              padding: 13px;
            }

            .ai-panel {
              padding: 16px;
            }

            .ai-chat-panel {
              padding: 0;
            }

            .ai-chat-form {
              padding: 13px;
            }

            .ai-send-btn {
              padding: 10px 12px;
            }

            .ai-stock-table-wrap {
              display: none;
            }

            .ai-stock-mobile {
              display: block;
            }

            .decision-btn {
              padding: 9px 11px;
              font-size: 12px;
            }
          }
        `}</style>

        <div className="ai-heading">
          <div className="ai-heading-icon">
            <Bot size={28} />
          </div>
          <div>
            <h1>AI Business Assistant</h1>
            <p>
              Understand your business performance and make smarter decisions.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="ai-panel">Loading business insights...</div>
        ) : error ? (
          <div className="ai-error">
            {error}
            <button
              type="button"
              className="ai-retry"
              onClick={fetchInsights}
            >
              <RefreshCw size={14} />
              Retry
            </button>
          </div>
        ) : (
          <>
            <p className="ai-welcome">
              Here is a summary of your business performance.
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
                          color: metric.color,
                          background: metric.background,
                        }}
                      >
                        <Icon size={20} />
                      </div>
                    </div>
                    <p className="ai-metric-value">{metric.value}</p>
                  </div>
                );
              })}
            </div>

            <section className="ai-section ai-panel">
              <h2 className="ai-section-title">
                <Lightbulb size={21} />
                Business Recommendations
              </h2>

              {insights.ai_recommendations?.length > 0 ? (
                insights.ai_recommendations.map((recommendation, index) => (
                  <div className="ai-recommendation" key={index}>
                    <AlertTriangle
                      size={18}
                      className="ai-recommendation-icon"
                    />
                    <span>{recommendation}</span>
                  </div>
                ))
              ) : (
                <p>No basic recommendations available right now.</p>
              )}
            </section>

            {/* ADVANCED AI RECOMMENDATIONS */}
            <section className="ai-section ai-panel">
              <h2 className="ai-section-title">
                <Sparkles size={21} />
                Advanced AI Business Recommendations
              </h2>

              <p className="ai-welcome">
                AI analyses your business data and suggests actions based on
                your actual business performance.
              </p>

              <button
                type="button"
                className="ai-retry"
                onClick={generateAdvancedRecommendations}
                disabled={recommendationsLoading}
              >
                {recommendationsLoading ? (
                  <>
                    <RefreshCw size={15} />
                    Generating recommendations...
                  </>
                ) : (
                  <>
                    <Sparkles size={15} />
                    Generate AI Recommendations
                  </>
                )}
              </button>

              {recommendationsError && (
                <div className="ai-error">{recommendationsError}</div>
              )}

              {recommendationSuccess && (
                <div className="ai-success">
                  <CheckCircle2 size={16} />
                  {" "}{recommendationSuccess}
                </div>
              )}

              {advancedRecommendations && (
                <div style={{ marginTop: "20px" }}>
                  {advancedRecommendations.business_summary && (
                    <div
                      style={{
                        background: "#f8fafc",
                        border: "1px solid #e2e8f0",
                        borderRadius: "10px",
                        padding: "15px",
                        marginBottom: "14px",
                      }}
                    >
                      <h3 style={{ margin: "0 0 8px", color: "#1e293b" }}>
                        Business Summary
                      </h3>
                      <p style={{ margin: 0, color: "#475569", lineHeight: 1.6 }}>
                        {advancedRecommendations.business_summary}
                      </p>
                    </div>
                  )}

                  {advancedRecommendations.overall_observation && (
                    <div
                      style={{
                        background: "#eff6ff",
                        border: "1px solid #bfdbfe",
                        borderRadius: "10px",
                        padding: "15px",
                        marginBottom: "18px",
                      }}
                    >
                      <h3 style={{ margin: "0 0 8px", color: "#1e40af" }}>
                        Overall Observation
                      </h3>
                      <p style={{ margin: 0, color: "#1e40af", lineHeight: 1.6 }}>
                        {advancedRecommendations.overall_observation}
                      </p>
                    </div>
                  )}

                  <h3 style={{ color: "#1e293b", fontSize: "16px" }}>
                    Recommended Actions
                  </h3>

                  {advancedRecommendations.recommendations?.length > 0 ? (
                    advancedRecommendations.recommendations.map((item, index) => (
                      <div
                        key={`${item.title}-${index}`}
                        className="decision-card"
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: "10px",
                            flexWrap: "wrap",
                          }}
                        >
                          <h3>
                            {index + 1}. {item.title}
                          </h3>

                          <span className="decision-status">
                            {item.priority || "Normal"} Priority
                          </span>
                        </div>

                        <p>
                          <strong>Problem:</strong> {item.problem}
                        </p>
                        <p>
                          <strong>Reason:</strong> {item.reason}
                        </p>
                        <p>
                          <strong>Suggested action:</strong>{" "}
                          {item.suggested_action}
                        </p>
                        <p>
                          <strong>Expected benefit:</strong>{" "}
                          {item.expected_benefit}
                        </p>

                        <button
                          type="button"
                          className="ai-retry"
                          onClick={() => saveRecommendation(item)}
                          disabled={
                            Boolean(savedRecommendationIds[item.title]) ||
                            savingRecommendationId === item.title
                          }
                        >
                          {savedRecommendationIds[item.title] ? (
                            <>
                              <CheckCircle2 size={15} />
                              Saved to Decision Memory
                            </>
                          ) : savingRecommendationId === item.title ? (
                            "Saving..."
                          ) : (
                            <>
                              <Save size={15} />
                              Save to Decision Memory
                            </>
                          )}
                        </button>
                      </div>
                    ))
                  ) : (
                    <p>No detailed recommendations were returned.</p>
                  )}

                  {advancedRecommendations.limitations?.length > 0 && (
                    <div style={{ marginTop: "18px" }}>
                      <h3 style={{ color: "#64748b", fontSize: "14px" }}>
                        Data Limitations
                      </h3>
                      <ul style={{ color: "#64748b", lineHeight: 1.7 }}>
                        {advancedRecommendations.limitations.map((item, index) => (
                          <li key={index}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* AI DECISION MEMORY */}
            <section className="ai-section ai-panel">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "12px",
                  flexWrap: "wrap",
                }}
              >
                <h2 className="ai-section-title" style={{ marginBottom: 0 }}>
                  <ClipboardList size={21} />
                  AI Decision Memory
                </h2>

                <button
                  type="button"
                  className="ai-retry"
                  onClick={fetchDecisionRecords}
                  disabled={decisionsLoading}
                >
                  <RefreshCw size={14} />
                  Refresh
                </button>
              </div>

              <p className="ai-welcome" style={{ marginTop: "12px" }}>
                Review saved AI recommendations, record your decisions, and
                track their business outcomes.
              </p>

              {decisionsError && (
                <div className="ai-error">{decisionsError}</div>
              )}

              {decisionSuccess && (
                <div className="ai-success">
                  <CheckCircle2 size={16} />
                  {" "}{decisionSuccess}
                </div>
              )}

              {decisionsLoading ? (
                <p>Loading saved decisions...</p>
              ) : decisionRecords.length === 0 ? (
                <p>
                  No saved recommendations yet. Generate AI recommendations
                  and save one to start your Decision Memory.
                </p>
              ) : (
                <>
                  <p className="ai-stock-count">
                    Saved recommendations:{" "}
                    <strong>{decisionRecords.length}</strong>
                  </p>

                  {decisionRecords.map((decision) => (
                    <div className="decision-card" key={decision.id}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "flex-start",
                          gap: "12px",
                          flexWrap: "wrap",
                        }}
                      >
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <h3>{decision.recommendation_title}</h3>
                          <span
                            className="decision-status"
                            style={{
                              color: getDecisionColor(decision.owner_decision),
                            }}
                          >
                            {decision.owner_decision || "pending"}
                          </span>
                        </div>

                        <span className="decision-status">
                          {decision.priority || "Normal"} Priority
                        </span>
                      </div>

                      {decision.recommendation_details && (
                        <p style={{ whiteSpace: "pre-line" }}>
                          {decision.recommendation_details}
                        </p>
                      )}

                      <p className="decision-meta">
                        Decision ID: {decision.id}
                      </p>

                      <div style={{ marginTop: "12px" }}>
                        <strong style={{ fontSize: "13px", color: "#334155" }}>
                          Owner Decision
                        </strong>
                        <div>
                          <button
                            type="button"
                            className="decision-btn accept"
                            disabled={decisionActionLoading === decision.id}
                            onClick={() =>
                              updateOwnerDecision(decision.id, "accepted")
                            }
                          >
                            <ThumbsUp size={14} />
                            Accept
                          </button>

                          <button
                            type="button"
                            className="decision-btn reject"
                            disabled={decisionActionLoading === decision.id}
                            onClick={() =>
                              updateOwnerDecision(decision.id, "rejected")
                            }
                          >
                            <ThumbsDown size={14} />
                            Reject
                          </button>

                          <button
                            type="button"
                            className="decision-btn pending"
                            disabled={decisionActionLoading === decision.id}
                            onClick={() =>
                              updateOwnerDecision(decision.id, "pending")
                            }
                          >
                            <Clock size={14} />
                            Pending
                          </button>
                        </div>
                      </div>

                      {decision.owner_decision === "accepted" && (
                        <div style={{ marginTop: "12px" }}>
                          <p>
                            <strong>Outcome:</strong>{" "}
                            {getOutcomeLabel(decision.outcome_status)}
                          </p>

                          {decision.action_taken && (
                            <p>
                              <strong>Action taken:</strong>{" "}
                              {decision.action_taken}
                            </p>
                          )}

                          {decision.outcome_notes && (
                            <p>
                              <strong>Outcome notes:</strong>{" "}
                              {decision.outcome_notes}
                            </p>
                          )}

                          <button
                            type="button"
                            className="decision-btn outcome"
                            onClick={() => openOutcomeForm(decision)}
                          >
                            <ClipboardList size={14} />
                            Record / Update Outcome
                          </button>

                          {/* NEW: TAKE ACTION WITH AI */}
                          <button
                            type="button"
                            className="decision-btn"
                            style={{ background: "#2563eb" }}
                            onClick={() =>
                              openAIActionAssistant(decision)
                            }
                          >
                            <Sparkles size={14} />
                            Take Action with AI
                          </button>
                        </div>
                      )}

                      {selectedOutcomeId === decision.id && (
                        <form
                          className="decision-form"
                          onSubmit={saveOutcome}
                        >
                          <h3>Record Business Outcome</h3>

                          <label htmlFor={`action-${decision.id}`}>
                            Action Taken
                          </label>
                          <textarea
                            id={`action-${decision.id}`}
                            className="decision-textarea"
                            value={actionTaken}
                            onChange={(e) => setActionTaken(e.target.value)}
                            placeholder="Describe what you actually did..."
                          />

                          <label htmlFor={`notes-${decision.id}`}>
                            Outcome Notes
                          </label>
                          <textarea
                            id={`notes-${decision.id}`}
                            className="decision-textarea"
                            value={outcomeNotes}
                            onChange={(e) => setOutcomeNotes(e.target.value)}
                            placeholder="What happened after taking the action?"
                          />

                          <label htmlFor={`status-${decision.id}`}>
                            Business Outcome
                          </label>
                          <select
                            id={`status-${decision.id}`}
                            className="decision-select"
                            value={outcomeStatus}
                            onChange={(e) => setOutcomeStatus(e.target.value)}
                          >
                            <option value="improved">Improved</option>
                            <option value="no_change">No Change</option>
                            <option value="worsened">Worsened</option>
                          </select>

                          <button
                            type="submit"
                            className="decision-btn outcome"
                            disabled={outcomeLoading}
                          >
                            <Save size={14} />
                            {outcomeLoading ? "Saving..." : "Save Outcome"}
                          </button>

                          <button
                            type="button"
                            className="decision-btn pending"
                            onClick={() => setSelectedOutcomeId(null)}
                          >
                            Cancel
                          </button>
                        </form>
                      )}
                    </div>
                  ))}
                </>
              )}
            </section>

            {/* LOW STOCK ALERTS */}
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

        {/* AI BUSINESS CHAT */}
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
