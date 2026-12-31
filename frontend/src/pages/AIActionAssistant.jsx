import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

import {
  Bot,
  Users,
  Package,
  IndianRupee,
  Copy,
  RefreshCw,
  FileText,
  CheckCircle,
  AlertCircle,
  Sparkles
} from "lucide-react";

import api from "../api/axios";
import AppLayout from "../components/AppLayout";
import "../App.css";

function AIActionAssistant() {
  const [searchParams] = useSearchParams();

  const requestedAction = searchParams.get("action");
  const recommendationTitle = searchParams.get("title");
  const recommendationId = searchParams.get("decisionId");
  const suggestedAction = searchParams.get("suggestedAction");

  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);

  const [actionType, setActionType] = useState(
    ["payment", "followup", "inventory"].includes(requestedAction)
      ? requestedAction
      : "payment"
  );

  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [selectedProduct, setSelectedProduct] = useState("");

  const [draft, setDraft] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [customerResponse, productResponse] =
        await Promise.all([
          api.get("/api/customers/"),
          api.get("/api/products/")
        ]);

      setCustomers(customerResponse.data);
      setProducts(productResponse.data);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to load customers and products."
      );
    }
  };

  const generateDraft = async () => {
    if (loading) return;

    setError("");
    setDraft(null);
    setCopied(false);

    let endpoint = "";

    if (actionType === "payment") {
      if (!selectedCustomer) {
        setError("Please select a customer.");
        return;
      }

      endpoint =
        `/api/ai-action-assistant/payment-reminder/${selectedCustomer}`;
    }

    if (actionType === "followup") {
      if (!selectedCustomer) {
        setError("Please select a customer.");
        return;
      }

      endpoint =
        `/api/ai-action-assistant/customer-follow-up/${selectedCustomer}`;
    }

    if (actionType === "inventory") {
      if (!selectedProduct) {
        setError("Please select a product.");
        return;
      }

      endpoint =
        `/api/ai-action-assistant/inventory-review/${selectedProduct}`;
    }

    try {
      setLoading(true);

      const response = await api.post(endpoint);

      setDraft(response.data);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to generate AI draft."
      );
    } finally {
      setLoading(false);
    }
  };

  const copyDraft = async () => {
    if (!draft?.draft) return;

    try {
      await navigator.clipboard.writeText(
        draft.draft.replace(/\*\*/g, "")
      );

      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setError("Unable to copy draft. Please copy it manually.");
    }
  };

  const actionOptions = [
    {
      id: "payment",
      title: "Payment Reminder",
      description: "Create personalized payment reminders.",
      icon: IndianRupee
    },
    {
      id: "followup",
      title: "Customer Follow-up",
      description: "Create customer engagement messages.",
      icon: Users
    },
    {
      id: "inventory",
      title: "Inventory Review",
      description: "Generate stock review recommendations.",
      icon: Package
    }
  ];

  return (
    <AppLayout
      title="AI Action Assistant"
      subtitle="Turn AI business recommendations into practical actions."
    >
      <div className="ai-action-page">

        <section className="ai-action-heading">
          <div className="ai-action-heading-icon">
            <Bot size={27} />
          </div>

          <div>
            <h2>AI Action Assistant</h2>
            <p>
              Generate personalized business action drafts
              using your actual business data.
            </p>
          </div>
        </section>

        {recommendationTitle && (
          <section className="ai-action-context">
            <div>
              <Sparkles size={20} />
              <strong>Action from AI Recommendation</strong>
            </div>

            <h3>{recommendationTitle}</h3>

            {suggestedAction && (
              <p>{suggestedAction}</p>
            )}

            {recommendationId && (
              <small>Decision ID: {recommendationId}</small>
            )}
          </section>
        )}

        {error && (
          <div className="ai-action-error">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        <section className="ai-action-options">
          {actionOptions.map((option) => {
            const Icon = option.icon;

            return (
              <button
                key={option.id}
                type="button"
                className={
                  actionType === option.id
                    ? "ai-action-option active"
                    : "ai-action-option"
                }
                onClick={() => {
                  setActionType(option.id);
                  setDraft(null);
                  setError("");
                }}
              >
                <Icon size={23} />
                <strong>{option.title}</strong>
                <span>{option.description}</span>
              </button>
            );
          })}
        </section>

        <section className="ai-action-panel">
          <h3>
            <FileText size={19} />
            Configure AI Action
          </h3>

          {(actionType === "payment" ||
            actionType === "followup") && (
            <div className="ai-action-field">
              <label>Select Customer</label>

              <select
                value={selectedCustomer}
                onChange={(e) =>
                  setSelectedCustomer(e.target.value)
                }
              >
                <option value="">Choose a customer</option>

                {customers.map((customer) => (
                  <option
                    key={customer.id}
                    value={customer.id}
                  >
                    {customer.name} - #{customer.id}
                  </option>
                ))}
              </select>
            </div>
          )}

          {actionType === "inventory" && (
            <div className="ai-action-field">
              <label>Select Product</label>

              <select
                value={selectedProduct}
                onChange={(e) =>
                  setSelectedProduct(e.target.value)
                }
              >
                <option value="">Choose a product</option>

                {products.map((product) => (
                  <option
                    key={product.id}
                    value={product.id}
                  >
                    {product.product_name} - Stock: {product.stock_quantity}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="button"
            className="ai-action-generate"
            onClick={generateDraft}
            disabled={loading}
          >
            {loading ? (
              <>
                <RefreshCw size={18} />
                Generating...
              </>
            ) : (
              <>
                <Bot size={18} />
                Generate AI Draft
              </>
            )}
          </button>
        </section>

        {draft && (
          <section className="ai-action-result">

            <div className="ai-action-result-header">
              <div>
                <CheckCircle size={21} />
                <h3>AI Draft Generated Successfully</h3>
              </div>

              <span>Approval Required</span>
            </div>

            <div className="ai-action-details">
              <p>
                <strong>Action:</strong> {draft.action_type}
              </p>

              {draft.customer_name && (
                <p>
                  <strong>Customer:</strong> {draft.customer_name}
                </p>
              )}

              {draft.product_name && (
                <p>
                  <strong>Product:</strong> {draft.product_name}
                </p>
              )}

              {draft.outstanding_amount !== undefined && (
                <p>
                  <strong>Outstanding:</strong> ₹
                  {Number(draft.outstanding_amount).toLocaleString("en-IN")}
                </p>
              )}

              {draft.current_stock !== undefined && (
                <p>
                  <strong>Current Stock:</strong> {draft.current_stock}
                </p>
              )}
            </div>

            <div className="ai-action-draft">
              <h4>Generated Draft</h4>
              <pre>{draft.draft}</pre>
            </div>

            <div className="ai-action-safety">
              <AlertCircle size={18} />

              <div>
                <strong>Owner Approval Required</strong>
                <p>
                  This draft has not been sent to the customer
                  or used to modify your business records.
                  Review it before taking action.
                </p>
              </div>
            </div>

            <button
              type="button"
              className="ai-action-copy"
              onClick={copyDraft}
            >
              {copied ? (
                <>
                  <CheckCircle size={17} />
                  Copied Successfully
                </>
              ) : (
                <>
                  <Copy size={17} />
                  Copy Draft
                </>
              )}
            </button>

          </section>
        )}

        <style>{`
          .ai-action-page { width:100%; }

          .ai-action-heading {
            display:flex;
            align-items:center;
            gap:15px;
            margin-bottom:25px;
          }

          .ai-action-heading-icon {
            width:55px;
            height:55px;
            display:flex;
            align-items:center;
            justify-content:center;
            background:#eff6ff;
            color:#2563eb;
            border-radius:14px;
          }

          .ai-action-heading h2 {
            margin:0;
            color:#172033;
            font-size:23px;
          }

          .ai-action-heading p {
            margin:7px 0 0;
            color:#718096;
            font-size:13px;
          }

          .ai-action-context {
            padding:18px;
            margin-bottom:20px;
            border:1px solid #bfdbfe;
            border-radius:12px;
            background:#eff6ff;
          }

          .ai-action-context > div {
            display:flex;
            align-items:center;
            gap:9px;
            color:#2563eb;
          }

          .ai-action-context h3 {
            margin:12px 0 7px;
            color:#1e293b;
          }

          .ai-action-context p {
            margin:0 0 8px;
            color:#475569;
            font-size:13px;
            line-height:1.6;
          }

          .ai-action-context small {
            color:#64748b;
          }

          .ai-action-options {
            display:grid;
            grid-template-columns:repeat(3,minmax(0,1fr));
            gap:15px;
            margin-bottom:22px;
          }

          .ai-action-option {
            display:flex;
            flex-direction:column;
            align-items:flex-start;
            gap:10px;
            padding:20px;
            background:white;
            border:1px solid #e2e8f0;
            border-radius:13px;
            cursor:pointer;
            text-align:left;
            color:#475569;
          }

          .ai-action-option.active {
            border:2px solid #2563eb;
            background:#eff6ff;
            color:#2563eb;
          }

          .ai-action-option strong {
            color:#172033;
            font-size:14px;
          }

          .ai-action-option span {
            color:#718096;
            font-size:12px;
          }

          .ai-action-panel,.ai-action-result {
            padding:24px;
            margin-bottom:22px;
            background:white;
            border:1px solid #e2e8f0;
            border-radius:14px;
          }

          .ai-action-panel h3 {
            display:flex;
            align-items:center;
            gap:9px;
            margin:0 0 22px;
            color:#172033;
          }

          .ai-action-field {
            display:flex;
            flex-direction:column;
            gap:9px;
            margin-bottom:20px;
          }

          .ai-action-field label {
            font-size:13px;
            font-weight:600;
            color:#334155;
          }

          .ai-action-field select {
            width:100%;
            padding:12px;
            border:1px solid #dbe3ef;
            border-radius:9px;
            background:white;
            color:#172033;
          }

          .ai-action-generate,.ai-action-copy {
            display:inline-flex;
            align-items:center;
            justify-content:center;
            gap:9px;
            padding:12px 18px;
            border:0;
            border-radius:9px;
            background:#2563eb;
            color:white;
            font-weight:600;
            cursor:pointer;
          }

          .ai-action-generate:disabled {
            opacity:.6;
            cursor:not-allowed;
          }

          .ai-action-result-header {
            display:flex;
            justify-content:space-between;
            align-items:center;
            gap:12px;
            margin-bottom:20px;
          }

          .ai-action-result-header > div {
            display:flex;
            align-items:center;
            gap:9px;
            color:#059669;
          }

          .ai-action-result-header h3 {
            margin:0;
            color:#172033;
            font-size:16px;
          }

          .ai-action-result-header > span {
            padding:7px 10px;
            border-radius:8px;
            background:#fff7ed;
            color:#c2410c;
            font-size:11px;
            font-weight:600;
          }

          .ai-action-details {
            padding:15px;
            background:#f8fafc;
            border-radius:10px;
            margin-bottom:20px;
          }

          .ai-action-details p {
            margin:7px 0;
            font-size:13px;
            color:#475569;
          }

          .ai-action-draft h4 {
            color:#172033;
            margin:0 0 12px;
          }

          .ai-action-draft pre {
            white-space:pre-wrap;
            overflow-wrap:anywhere;
            font-family:inherit;
            font-size:13px;
            line-height:1.8;
            padding:18px;
            background:#f8fafc;
            border:1px solid #e2e8f0;
            border-radius:10px;
            color:#334155;
          }

          .ai-action-safety {
            display:flex;
            gap:12px;
            padding:15px;
            margin:18px 0;
            background:#eff6ff;
            border-radius:10px;
            color:#2563eb;
          }

          .ai-action-safety strong {
            font-size:13px;
          }

          .ai-action-safety p {
            margin:5px 0 0;
            font-size:12px;
            line-height:1.6;
          }

          .ai-action-error {
            display:flex;
            align-items:center;
            gap:9px;
            padding:12px;
            margin-bottom:18px;
            border-radius:9px;
            background:#fef2f2;
            color:#b91c1c;
            font-size:13px;
          }

          @media(max-width:750px) {
            .ai-action-options {
              grid-template-columns:1fr;
            }

            .ai-action-result-header {
              align-items:flex-start;
              flex-direction:column;
            }
          }
        `}</style>

      </div>
    </AppLayout>
  );
}

export default AIActionAssistant;
