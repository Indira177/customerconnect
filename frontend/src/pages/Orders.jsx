import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import AppLayout from "../components/AppLayout";

function Orders() {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [customerId, setCustomerId] = useState("");
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [status, setStatus] = useState("Pending");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [notes, setNotes] = useState("");
  const [editingOrder, setEditingOrder] = useState(null);

  const selectedProduct = products.find(
    (product) => product.id === Number(productId)
  );

  const formatMoney = (value) =>
    `₹${Number(value || 0).toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    })}`;

  const getPaidAmount = (order) =>
    Number(order.paid_amount || 0);

  const getBalanceAmount = (order) =>
    Math.max(
      Number(
        order.balance_amount ??
          Number(order.total_amount || 0) - getPaidAmount(order)
      ),
      0
    );

  const getPaymentStatus = (order) =>
    order.payment_status ||
    (getPaidAmount(order) <= 0
      ? "Unpaid"
      : getBalanceAmount(order) <= 0
        ? "Paid"
        : "Partially Paid");

  const getCustomerName = (id) =>
    customers.find((customer) => customer.id === id)?.name ||
    `Customer #${id}`;

  const statusClass = (value) =>
    String(value || "pending").toLowerCase().replace(/\s+/g, "-");

  const loadData = async () => {
    setLoading(true);
    setError("");

    try {
      const [ordersRes, customersRes, productsRes] =
        await Promise.all([
          api.get("/api/orders/"),
          api.get("/api/customers/"),
          api.get("/api/products/"),
        ]);

      setOrders(ordersRes.data);
      setCustomers(customersRes.data);
      setProducts(productsRes.data);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to load orders."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const resetForm = () => {
    setCustomerId("");
    setProductId("");
    setQuantity(1);
    setStatus("Pending");
    setDeliveryDate("");
    setNotes("");
    setEditingOrder(null);
    setError("");
  };

  const handleCreateOrder = async (event) => {
    event.preventDefault();
    setError("");

    if (!customerId || !productId) {
      setError("Please select a customer and product.");
      return;
    }

    if (!selectedProduct) {
      setError("Selected product was not found.");
      return;
    }

    if (Number(quantity) > selectedProduct.stock_quantity) {
      setError("Quantity exceeds available stock.");
      return;
    }

    setSaving(true);

    try {
      await api.post("/api/orders/", {
        customer_id: Number(customerId),
        status,
        delivery_date: deliveryDate
          ? new Date(deliveryDate).toISOString()
          : null,
        notes: notes.trim() || null,
        items: [
          {
            product_id: Number(productId),
            quantity: Number(quantity),
          },
        ],
      });

      resetForm();
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to create order."
      );
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (order) => {
    setEditingOrder(order);
    setStatus(order.status || "Pending");
    setDeliveryDate(
      order.delivery_date
        ? new Date(order.delivery_date).toISOString().slice(0, 10)
        : ""
    );
    setNotes(order.notes || "");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleUpdateOrder = async (event) => {
    event.preventDefault();
    if (!editingOrder) return;

    setSaving(true);
    setError("");

    try {
      await api.put(`/api/orders/${editingOrder.id}`, {
        status,
        delivery_date: deliveryDate
          ? new Date(deliveryDate).toISOString()
          : null,
        notes: notes.trim() || null,
      });

      resetForm();
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to update order."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteOrder = async (id) => {
    if (!window.confirm("Are you sure you want to delete this order?")) {
      return;
    }

    setError("");

    try {
      await api.delete(`/api/orders/${id}`);
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to delete order."
      );
    }
  };

  const filteredOrders = useMemo(() => {
    const value = search.toLowerCase();

    return orders.filter((order) => {
      const customer = getCustomerName(order.customer_id).toLowerCase();
      const items = (order.items || [])
        .map((item) => item.item_name || "")
        .join(" ")
        .toLowerCase();

      return (
        String(order.id).includes(value) ||
        customer.includes(value) ||
        String(order.status || "").toLowerCase().includes(value) ||
        getPaymentStatus(order).toLowerCase().includes(value) ||
        items.includes(value)
      );
    });
  }, [orders, customers, search]);

  const totalRevenue = orders.reduce(
    (sum, order) => sum + Number(order.total_amount || 0),
    0
  );

  const totalPaid = orders.reduce(
    (sum, order) => sum + getPaidAmount(order),
    0
  );

  const totalBalance = orders.reduce(
    (sum, order) => sum + getBalanceAmount(order),
    0
  );

  const pendingOrders = orders.filter(
    (order) => order.status === "Pending"
  ).length;

  const estimatedTotal = selectedProduct
    ? Number(selectedProduct.selling_price) * Number(quantity)
    : 0;

  return (
    <AppLayout>
      <div className="page-container orders-page">
        <style>{`
          .orders-page {
            width: 100%;
            min-width: 0;
            color: #1e293b;
          }

          .orders-page * {
            box-sizing: border-box;
          }

          .orders-page .orders-heading {
            margin-bottom: 24px;
          }

          .orders-page .orders-eyebrow {
            color: #6366f1;
            font-size: 10px;
            font-weight: 800;
            letter-spacing: 1.5px;
          }

          .orders-page .orders-heading h1 {
            margin: 8px 0;
            color: #172554;
            font-size: 27px;
            font-weight: 750;
          }

          .orders-page .orders-heading p {
            margin: 0;
            color: #64748b;
            font-size: 14px;
          }

          .orders-page .orders-stats {
            display: grid;
            grid-template-columns: repeat(5, minmax(0, 1fr));
            gap: 15px;
            margin-bottom: 24px;
          }

          .orders-page .orders-stat {
            min-width: 0;
            padding: 18px;
            border: 1px solid #e8edf5;
            border-radius: 14px;
            background: #fff;
            box-shadow: 0 3px 12px rgba(15,23,42,.04);
          }

          .orders-page .orders-stat-label {
            color: #94a3b8;
            font-size: 9px;
            font-weight: 800;
            letter-spacing: .7px;
          }

          .orders-page .orders-stat h3 {
            margin: 14px 0 7px;
            color: #64748b;
            font-size: 12px;
          }

          .orders-page .orders-stat h2 {
            margin: 0;
            color: #172554;
            font-size: 21px;
            overflow-wrap: anywhere;
          }

          .orders-page .orders-card {
            margin-bottom: 22px;
            padding: 24px;
            border: 1px solid #e8edf5;
            border-radius: 15px;
            background: #fff;
            box-shadow: 0 3px 14px rgba(15,23,42,.035);
          }

          .orders-page .orders-card-heading {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 12px;
            margin-bottom: 20px;
          }

          .orders-page .orders-card-heading h2 {
            margin: 0 0 6px;
            color: #172554;
            font-size: 18px;
          }

          .orders-page .orders-card-heading p {
            margin: 0;
            color: #64748b;
            font-size: 12px;
          }

          .orders-page .orders-form {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 17px;
          }

          .orders-page .orders-form label {
            display: block;
            margin-bottom: 8px;
            color: #334155;
            font-size: 12px;
            font-weight: 700;
          }

          .orders-page .orders-form input,
          .orders-page .orders-form select,
          .orders-page .orders-form textarea {
            width: 100%;
            min-height: 44px;
            padding: 10px 12px;
            border: 1px solid #dce3ed;
            border-radius: 9px;
            outline: none;
            background: white;
            color: #1e293b;
            font: inherit;
            font-size: 13px;
          }

          .orders-page .orders-form input:focus,
          .orders-page .orders-form select:focus,
          .orders-page .orders-form textarea:focus,
          .orders-page .orders-search:focus {
            border-color: #6366f1;
            box-shadow: 0 0 0 3px rgba(99,102,241,.12);
          }

          .orders-page .orders-full {
            grid-column: 1 / -1;
          }

          .orders-page .orders-preview {
            display: flex;
            justify-content: space-between;
            gap: 15px;
            padding: 15px;
            border-radius: 10px;
            background: #f5f6ff;
            border: 1px solid #e0e7ff;
          }

          .orders-page .orders-preview strong {
            display: block;
            margin-top: 6px;
            color: #4338ca;
            font-size: 19px;
          }

          .orders-page .orders-actions {
            display: flex;
            flex-wrap: wrap;
            gap: 9px;
          }

          .orders-page .orders-btn {
            min-height: 40px;
            padding: 9px 16px;
            border: 0;
            border-radius: 8px;
            cursor: pointer;
            font-size: 12px;
            font-weight: 700;
          }

          .orders-page .orders-primary {
            background: #4f46e5;
            color: white;
          }

          .orders-page .orders-secondary {
            background: #f1f5f9;
            color: #475569;
          }

          .orders-page .orders-error {
            margin-bottom: 18px;
            padding: 12px 15px;
            border: 1px solid #fecaca;
            border-radius: 9px;
            background: #fef2f2;
            color: #b91c1c;
            font-size: 13px;
          }

          .orders-page .orders-search {
            width: 100%;
            min-height: 44px;
            margin-bottom: 18px;
            padding: 10px 13px;
            border: 1px solid #dce3ed;
            border-radius: 9px;
            outline: none;
            font-size: 13px;
          }

          .orders-page .orders-table-wrap {
            width: 100%;
            overflow-x: auto;
            border: 1px solid #e8edf5;
            border-radius: 10px;
          }

          .orders-page .orders-table {
            width: 100%;
            min-width: 1050px;
            border-collapse: collapse;
            text-align: left;
          }

          .orders-page .orders-table th {
            padding: 13px 12px;
            background: #f8fafc;
            border-bottom: 1px solid #e2e8f0;
            color: #64748b;
            font-size: 10px;
            text-transform: uppercase;
            white-space: nowrap;
          }

          .orders-page .orders-table td {
            padding: 14px 12px;
            border-bottom: 1px solid #edf0f5;
            color: #334155;
            font-size: 12px;
            vertical-align: middle;
          }

          .orders-page .orders-table tr:last-child td {
            border-bottom: 0;
          }

          .orders-page .orders-badge {
            display: inline-block;
            padding: 5px 9px;
            border-radius: 20px;
            background: #f1f5f9;
            color: #475569;
            font-size: 10px;
            font-weight: 750;
            white-space: nowrap;
          }

          .orders-page .orders-badge.paid,
          .orders-page .orders-badge.completed {
            background: #ecfdf5;
            color: #047857;
          }

          .orders-page .orders-badge.unpaid,
          .orders-page .orders-badge.pending {
            background: #fff7ed;
            color: #c2410c;
          }

          .orders-page .orders-badge.partially-paid,
          .orders-page .orders-badge.processing {
            background: #eff6ff;
            color: #1d4ed8;
          }

          .orders-page .orders-row-actions {
            display: flex;
            gap: 6px;
          }

          .orders-page .orders-edit {
            background: #e0e7ff;
            color: #3730a3;
          }

          .orders-page .orders-delete {
            background: #fee2e2;
            color: #b91c1c;
          }

          .orders-page .orders-mobile-list {
            display: none;
          }

          @media (max-width: 1100px) {
            .orders-page .orders-stats {
              grid-template-columns: repeat(3, minmax(0, 1fr));
            }
          }

          @media (max-width: 750px) {
            .orders-page {
              padding: 14px !important;
            }

            .orders-page .orders-stats {
              grid-template-columns: repeat(2, minmax(0, 1fr));
              gap: 10px;
            }

            .orders-page .orders-stat {
              padding: 13px;
            }

            .orders-page .orders-stat h2 {
              font-size: 18px;
            }

            .orders-page .orders-card {
              padding: 15px;
            }

            .orders-page .orders-form {
              grid-template-columns: 1fr;
              gap: 14px;
            }

            .orders-page .orders-full {
              grid-column: auto;
            }

            .orders-page .orders-desktop {
              display: none;
            }

            .orders-page .orders-mobile-list {
              display: grid;
              gap: 12px;
            }

            .orders-page .orders-mobile-card {
              padding: 14px;
              border: 1px solid #e5eaf2;
              border-radius: 12px;
              background: white;
            }

            .orders-page .orders-mobile-card h3 {
              margin: 0 0 10px;
              color: #172554;
            }

            .orders-page .orders-mobile-card p {
              margin: 7px 0;
              color: #64748b;
              font-size: 12px;
            }

            .orders-page .orders-mobile-card strong {
              color: #1e293b;
            }

            .orders-page .orders-mobile-actions {
              display: flex;
              gap: 8px;
              margin-top: 12px;
            }

            .orders-page .orders-mobile-actions button {
              flex: 1;
            }
          }
        `}</style>

        <div className="orders-heading">
          <span className="orders-eyebrow">BUSINESS MANAGEMENT</span>
          <h1>Orders Management</h1>
          <p>Manage customer orders and track order status.</p>
        </div>

        {error && (
          <div className="orders-error" role="alert">
            {typeof error === "string" ? error : JSON.stringify(error)}
          </div>
        )}

        {loading ? (
          <div className="orders-card">Loading orders...</div>
        ) : (
          <>
            <div className="orders-stats">
              <div className="orders-stat">
                <span className="orders-stat-label">ORDERS</span>
                <h3>Total Orders</h3>
                <h2>{orders.length}</h2>
              </div>

              <div className="orders-stat">
                <span className="orders-stat-label">PENDING</span>
                <h3>Pending Orders</h3>
                <h2>{pendingOrders}</h2>
              </div>

              <div className="orders-stat">
                <span className="orders-stat-label">ORDER VALUE</span>
                <h3>Total Order Value</h3>
                <h2>{formatMoney(totalRevenue)}</h2>
              </div>

              <div className="orders-stat">
                <span className="orders-stat-label">RECEIVED</span>
                <h3>Total Received</h3>
                <h2>{formatMoney(totalPaid)}</h2>
              </div>

              <div className="orders-stat">
                <span className="orders-stat-label">OUTSTANDING</span>
                <h3>Total Outstanding</h3>
                <h2>{formatMoney(totalBalance)}</h2>
              </div>
            </div>

            <div className="orders-card">
              <div className="orders-card-heading">
                <div>
                  <h2>{editingOrder ? "Update Order" : "Create New Order"}</h2>
                  <p>
                    {editingOrder
                      ? `Editing order #${editingOrder.id}`
                      : "Enter the details to create a new customer order."}
                  </p>
                </div>
              </div>

              <form
                className="orders-form"
                onSubmit={editingOrder ? handleUpdateOrder : handleCreateOrder}
              >
                {!editingOrder && (
                  <>
                    <div>
                      <label>Customer</label>
                      <select
                        value={customerId}
                        onChange={(e) => setCustomerId(e.target.value)}
                        required
                      >
                        <option value="">Select Customer</option>
                        {customers.map((customer) => (
                          <option key={customer.id} value={customer.id}>
                            {customer.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label>Product</label>
                      <select
                        value={productId}
                        onChange={(e) => setProductId(e.target.value)}
                        required
                      >
                        <option value="">Select Product</option>
                        {products.map((product) => (
                          <option
                            key={product.id}
                            value={product.id}
                            disabled={product.stock_quantity <= 0}
                          >
                            {product.product_name} — {formatMoney(product.selling_price)}
                            {" "}({product.stock_quantity} available)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label>Quantity</label>
                      <input
                        type="number"
                        min="1"
                        max={selectedProduct?.stock_quantity || undefined}
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                        required
                      />
                    </div>

                    {selectedProduct && (
                      <div className="orders-preview orders-full">
                        <div>
                          <span className="orders-stat-label">AVAILABLE STOCK</span>
                          <p>{selectedProduct.stock_quantity} units</p>
                        </div>
                        <div>
                          <span className="orders-stat-label">ESTIMATED TOTAL</span>
                          <strong>{formatMoney(estimatedTotal)}</strong>
                        </div>
                      </div>
                    )}
                  </>
                )}

                {editingOrder && (
                  <div className="orders-preview orders-full">
                    <div>
                      <span className="orders-stat-label">ORDER TOTAL</span>
                      <strong>{formatMoney(editingOrder.total_amount)}</strong>
                    </div>
                    <div>
                      <span className="orders-stat-label">PAID</span>
                      <strong>{formatMoney(getPaidAmount(editingOrder))}</strong>
                    </div>
                    <div>
                      <span className="orders-stat-label">BALANCE</span>
                      <strong>{formatMoney(getBalanceAmount(editingOrder))}</strong>
                    </div>
                  </div>
                )}

                <div>
                  <label>Order Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    <option>Pending</option>
                    <option>Processing</option>
                    <option>Completed</option>
                    <option>Cancelled</option>
                  </select>
                </div>

                <div>
                  <label>Delivery Date</label>
                  <input
                    type="date"
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                  />
                </div>

                <div className="orders-full">
                  <label>Notes</label>
                  <textarea
                    rows="3"
                    maxLength="500"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Enter order notes"
                  />
                </div>

                <div className="orders-actions orders-full">
                  <button
                    className="orders-btn orders-primary"
                    type="submit"
                    disabled={saving}
                  >
                    {saving
                      ? "Saving..."
                      : editingOrder
                        ? "Update Order"
                        : "＋ Create Order"}
                  </button>

                  {editingOrder && (
                    <button
                      className="orders-btn orders-secondary"
                      type="button"
                      onClick={resetForm}
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="orders-card">
              <div className="orders-card-heading">
                <div>
                  <h2>All Orders</h2>
                  <p>View and manage all your customer orders.</p>
                </div>
                <span className="orders-stat-label">
                  {filteredOrders.length} orders
                </span>
              </div>

              <input
                className="orders-search"
                type="search"
                placeholder="Search order, customer, product or payment status..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              <div className="orders-table-wrap orders-desktop">
                <table className="orders-table">
                  <thead>
                    <tr>
                      <th>Order ID</th>
                      <th>Customer</th>
                      <th>Products</th>
                      <th>Total</th>
                      <th>Paid</th>
                      <th>Balance</th>
                      <th>Payment</th>
                      <th>Order Date</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredOrders.length === 0 ? (
                      <tr>
                        <td colSpan="10">No orders found.</td>
                      </tr>
                    ) : (
                      filteredOrders.map((order) => (
                        <tr key={order.id}>
                          <td>#{order.id}</td>
                          <td>{getCustomerName(order.customer_id)}</td>
                          <td>
                            {(order.items || []).map((item) => (
                              <div key={item.id}>
                                {item.item_name} × {item.quantity}
                              </div>
                            ))}
                          </td>
                          <td>{formatMoney(order.total_amount)}</td>
                          <td>{formatMoney(getPaidAmount(order))}</td>
                          <td>{formatMoney(getBalanceAmount(order))}</td>
                          <td>
                            <span className={`orders-badge ${statusClass(getPaymentStatus(order))}`}>
                              {getPaymentStatus(order)}
                            </span>
                          </td>
                          <td>
                            {order.order_date
                              ? new Date(order.order_date).toLocaleDateString("en-IN")
                              : "-"}
                          </td>
                          <td>
                            <span className={`orders-badge ${statusClass(order.status)}`}>
                              {order.status}
                            </span>
                          </td>
                          <td>
                            <div className="orders-row-actions">
                              <button
                                className="orders-btn orders-edit"
                                type="button"
                                onClick={() => startEdit(order)}
                              >
                                Edit
                              </button>
                              <button
                                className="orders-btn orders-delete"
                                type="button"
                                onClick={() => handleDeleteOrder(order.id)}
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="orders-mobile-list">
                {filteredOrders.map((order) => (
                  <div className="orders-mobile-card" key={order.id}>
                    <h3>Order #{order.id}</h3>
                    <p>Customer: <strong>{getCustomerName(order.customer_id)}</strong></p>
                    <p>
                      Products: {(order.items || []).map((item) =>
                        `${item.item_name} × ${item.quantity}`
                      ).join(", ")}
                    </p>
                    <p>Total: <strong>{formatMoney(order.total_amount)}</strong></p>
                    <p>Paid: <strong>{formatMoney(getPaidAmount(order))}</strong></p>
                    <p>Balance: <strong>{formatMoney(getBalanceAmount(order))}</strong></p>
                    <p>Payment: {getPaymentStatus(order)}</p>
                    <p>Status: {order.status}</p>
                    <div className="orders-mobile-actions">
                      <button
                        className="orders-btn orders-edit"
                        type="button"
                        onClick={() => startEdit(order)}
                      >
                        Edit
                      </button>
                      <button
                        className="orders-btn orders-delete"
                        type="button"
                        onClick={() => handleDeleteOrder(order.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </AppLayout>
  );
}

export default Orders;
