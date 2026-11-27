import { useEffect, useMemo, useState } from "react";
import {
  Package, Plus, Search, Pencil, Trash2,
  AlertTriangle, IndianRupee, Boxes, X, CheckCircle
} from "lucide-react";

import api from "../api/axios";
import AppLayout from "../components/AppLayout";
import "../App.css";

const initialForm = {
  product_name: "",
  category: "",
  description: "",
  cost_price: "",
  selling_price: "",
  stock_quantity: "",
  low_stock_threshold: 5,
  supplier: ""
};

function Inventory() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [editingProduct, setEditingProduct] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ ...initialForm });

  const loadProducts = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await api.get("/api/products/");
      setProducts(response.data);
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to load products.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const openAddForm = () => {
    setForm({ ...initialForm });
    setEditingProduct(null);
    setError("");
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingProduct(null);
    setForm({ ...initialForm });
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;

    const productData = {
      product_name: form.product_name.trim(),
      category: form.category.trim() || null,
      description: form.description.trim() || null,
      cost_price: Number(form.cost_price),
      selling_price: Number(form.selling_price),
      stock_quantity: Number(form.stock_quantity),
      low_stock_threshold: Number(form.low_stock_threshold),
      supplier: form.supplier.trim() || null
    };

    try {
      setSaving(true);
      setError("");

      if (editingProduct) {
        await api.put(`/api/products/${editingProduct.id}`, productData);
      } else {
        await api.post("/api/products/", productData);
      }

      closeForm();
      await loadProducts();
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(
        Array.isArray(detail)
          ? detail.map((item) => item.msg).join(", ")
          : detail || "Unable to save product."
      );
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (product) => {
    setEditingProduct(product);
    setForm({
      product_name: product.product_name || "",
      category: product.category || "",
      description: product.description || "",
      cost_price: product.cost_price ?? "",
      selling_price: product.selling_price ?? "",
      stock_quantity: product.stock_quantity ?? "",
      low_stock_threshold: product.low_stock_threshold ?? 5,
      supplier: product.supplier || ""
    });
    setError("");
    setShowForm(true);
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`Are you sure you want to delete ${product.product_name}?`)) {
      return;
    }

    try {
      setError("");
      await api.delete(`/api/products/${product.id}`);
      await loadProducts();
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to delete product.");
    }
  };

  const filteredProducts = useMemo(() => {
    const value = search.toLowerCase();

    return products.filter((product) =>
      [product.product_name, product.category, product.supplier]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(value))
    );
  }, [products, search]);

  const lowStockProducts = products.filter(
    (product) =>
      Number(product.stock_quantity) <= Number(product.low_stock_threshold)
  );

  const totalStockUnits = products.reduce(
    (sum, product) => sum + Number(product.stock_quantity || 0), 0
  );

  const inventoryValue = products.reduce(
    (sum, product) =>
      sum + Number(product.cost_price || 0) * Number(product.stock_quantity || 0), 0
  );

  const isLowStock = (product) =>
    Number(product.stock_quantity) <= Number(product.low_stock_threshold);

  const formatPrice = (value) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0
    }).format(Number(value || 0));

  const stats = [
    { title: "Total Products", value: products.length, description: "Products registered", icon: Package, color: "blue" },
    { title: "Total Stock Units", value: totalStockUnits, description: "Available inventory", icon: Boxes, color: "purple" },
    { title: "Low Stock Products", value: lowStockProducts.length, description: "Need stock attention", icon: AlertTriangle, color: "orange" },
    { title: "Inventory Cost Value", value: formatPrice(inventoryValue), description: "Current stock cost", icon: IndianRupee, color: "green" }
  ];

  return (
    <AppLayout title="Inventory" subtitle="Manage products, stock levels and suppliers.">
      <div className="inventory-page">
        <section className="inventory-heading">
          <div>
            <h2>Inventory Management</h2>
            <p>Track your products and keep stock under control.</p>
          </div>

          <button
            type="button"
            className="inventory-add-button"
            onClick={openAddForm}
          >
            <Plus size={18} />
            Add Product
          </button>
        </section>

        {error && <div className="inventory-error" role="alert">{error}</div>}

        <section className="inventory-stats">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div className="inventory-stat-card" key={stat.title}>
                <div className={`inventory-stat-icon ${stat.color}`}>
                  <Icon size={21} />
                </div>
                <div>
                  <span>{stat.title}</span>
                  <h3>{loading ? "..." : stat.value}</h3>
                  <p>{stat.description}</p>
                </div>
              </div>
            );
          })}
        </section>

        <section className="inventory-panel">
          <div className="inventory-panel-header">
            <div>
              <h3>Product Directory</h3>
              <p>View and manage all your products.</p>
            </div>
            <span>{filteredProducts.length} Products</span>
          </div>

          <div className="inventory-search">
            <Search size={18} />
            <input
              placeholder="Search product, category or supplier..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            {search && (
              <button type="button" onClick={() => setSearch("")} aria-label="Clear search">
                <X size={16} />
              </button>
            )}
          </div>

          {loading ? (
            <div className="inventory-empty">Loading products...</div>
          ) : filteredProducts.length === 0 ? (
            <div className="inventory-empty">
              <Package size={36} />
              <h3>No products found</h3>
              <p>{search ? "Try another search term." : "Add your first product to get started."}</p>
              {!search && (
                <button type="button" className="inventory-add-button" onClick={openAddForm}>
                  <Plus size={17} /> Add Product
                </button>
              )}
            </div>
          ) : (
            <div className="inventory-table-wrap">
              <table className="inventory-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Cost Price</th>
                    <th>Selling Price</th>
                    <th>Stock</th>
                    <th>Supplier</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map((product) => (
                    <tr key={product.id}>
                      <td>
                        <div className="inventory-product-name">
                          <div className="inventory-product-icon"><Package size={17} /></div>
                          <div>
                            <strong>{product.product_name}</strong>
                            <small>Product #{product.id}</small>
                          </div>
                        </div>
                      </td>
                      <td>{product.category || "-"}</td>
                      <td>{formatPrice(product.cost_price)}</td>
                      <td><strong>{formatPrice(product.selling_price)}</strong></td>
                      <td><strong>{product.stock_quantity}</strong></td>
                      <td>{product.supplier || "-"}</td>
                      <td>
                        <span className={`inventory-status ${isLowStock(product) ? "low" : "available"}`}>
                          {isLowStock(product) ? "Low Stock" : "In Stock"}
                        </span>
                      </td>
                      <td>
                        <div className="inventory-actions">
                          <button type="button" onClick={() => startEdit(product)} title="Edit product">
                            <Pencil size={16} />
                          </button>
                          <button type="button" onClick={() => handleDelete(product)} title="Delete product">
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="inventory-panel inventory-alert-panel">
          <div className="inventory-panel-header">
            <div>
              <h3>Low Stock Alerts</h3>
              <p>Products that need replenishment.</p>
            </div>
            <span>{lowStockProducts.length} Alerts</span>
          </div>

          {loading ? (
            <div className="inventory-empty">Checking stock levels...</div>
          ) : lowStockProducts.length === 0 ? (
            <div className="inventory-all-good">
              <CheckCircle size={22} />
              <div>
                <strong>All products are sufficiently stocked.</strong>
                <p>No low-stock products need attention.</p>
              </div>
            </div>
          ) : (
            <div className="inventory-table-wrap">
              <table className="inventory-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Available Stock</th>
                    <th>Minimum Threshold</th>
                    <th>Supplier</th>
                  </tr>
                </thead>
                <tbody>
                  {lowStockProducts.map((product) => (
                    <tr key={product.id}>
                      <td><strong>{product.product_name}</strong></td>
                      <td>{product.stock_quantity}</td>
                      <td>{product.low_stock_threshold}</td>
                      <td>{product.supplier || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {showForm && (
          <div
            className="inventory-modal-overlay"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeForm();
            }}
          >
            <div
              className="inventory-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="inventory-modal-title"
            >
              <div className="inventory-modal-header">
                <div>
                  <h2 id="inventory-modal-title">
                    {editingProduct ? "Update Product" : "Add New Product"}
                  </h2>
                  <p>Enter product details and stock information.</p>
                </div>
                <button type="button" onClick={closeForm} aria-label="Close form">
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="inventory-form-grid">
                  <div>
                    <label>Product Name *</label>
                    <input name="product_name" value={form.product_name} onChange={handleChange} required minLength={2} maxLength={200} />
                  </div>
                  <div>
                    <label>Category</label>
                    <input name="category" value={form.category} onChange={handleChange} maxLength={100} />
                  </div>
                  <div>
                    <label>Cost Price (₹) *</label>
                    <input type="number" name="cost_price" value={form.cost_price} onChange={handleChange} min="0" step="0.01" required />
                  </div>
                  <div>
                    <label>Selling Price (₹) *</label>
                    <input type="number" name="selling_price" value={form.selling_price} onChange={handleChange} min="0" step="0.01" required />
                  </div>
                  <div>
                    <label>Stock Quantity *</label>
                    <input type="number" name="stock_quantity" value={form.stock_quantity} onChange={handleChange} min="0" step="1" required />
                  </div>
                  <div>
                    <label>Low Stock Threshold *</label>
                    <input type="number" name="low_stock_threshold" value={form.low_stock_threshold} onChange={handleChange} min="0" step="1" required />
                  </div>
                  <div className="inventory-field-full">
                    <label>Supplier</label>
                    <input name="supplier" value={form.supplier} onChange={handleChange} maxLength={150} />
                  </div>
                  <div className="inventory-field-full">
                    <label>Description</label>
                    <textarea name="description" value={form.description} onChange={handleChange} maxLength={500} rows={3} />
                  </div>
                </div>

                {error && <div className="inventory-error">{error}</div>}

                <div className="inventory-modal-actions">
                  <button type="button" className="inventory-cancel-button" onClick={closeForm} disabled={saving}>
                    Cancel
                  </button>
                  <button type="submit" className="inventory-save-button" disabled={saving}>
                    {saving ? "Saving..." : editingProduct ? "Update Product" : "Save Product"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>

      <style>{`
        .inventory-page { width: 100%; position: relative; }
        .inventory-heading { display:flex; justify-content:space-between; align-items:center; gap:20px; margin-bottom:25px; }
        .inventory-heading h2 { margin:0; font-size:24px; color:#172033; }
        .inventory-heading p { margin:8px 0 0; color:#718096; font-size:14px; }
        .inventory-add-button,.inventory-save-button { display:inline-flex; align-items:center; justify-content:center; gap:8px; padding:12px 18px; border:0; border-radius:10px; background:#2563eb; color:white; font-weight:600; cursor:pointer; position:relative; z-index:2; }
        .inventory-add-button:hover,.inventory-save-button:hover { background:#1d4ed8; }
        .inventory-stats { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:16px; margin-bottom:24px; }
        .inventory-stat-card { display:flex; align-items:center; gap:13px; padding:19px; background:white; border:1px solid #e8edf5; border-radius:14px; }
        .inventory-stat-icon { width:43px; height:43px; display:flex; align-items:center; justify-content:center; border-radius:12px; background:#eff6ff; color:#2563eb; flex-shrink:0; }
        .inventory-stat-icon.purple { background:#f3e8ff; color:#9333ea; }
        .inventory-stat-icon.orange { background:#fff3e5; color:#d97706; }
        .inventory-stat-icon.green { background:#e8f8f1; color:#059669; }
        .inventory-stat-card span { color:#718096; font-size:12px; }
        .inventory-stat-card h3 { margin:5px 0; color:#172033; font-size:22px; }
        .inventory-stat-card p { margin:0; color:#94a3b8; font-size:11px; }
        .inventory-panel { margin-bottom:22px; background:white; border:1px solid #e8edf5; border-radius:15px; overflow:hidden; }
        .inventory-panel-header { display:flex; justify-content:space-between; align-items:center; padding:22px; border-bottom:1px solid #edf1f7; }
        .inventory-panel-header h3 { margin:0; font-size:17px; color:#172033; }
        .inventory-panel-header p { margin:7px 0 0; color:#718096; font-size:13px; }
        .inventory-panel-header > span { padding:7px 11px; border-radius:8px; background:#eff6ff; color:#2563eb; font-size:12px; font-weight:600; white-space:nowrap; }
        .inventory-search { display:flex; align-items:center; gap:10px; height:44px; margin:18px 22px; padding:0 12px; border:1px solid #e2e8f0; border-radius:9px; color:#94a3b8; }
        .inventory-search input { flex:1; min-width:0; border:0; outline:0; background:transparent; color:#172033; }
        .inventory-search button { border:0; background:transparent; cursor:pointer; color:#64748b; }
        .inventory-table-wrap { width:100%; overflow-x:auto; }
        .inventory-table { width:100%; border-collapse:collapse; text-align:left; }
        .inventory-table th { padding:14px 17px; background:#f8fafc; color:#64748b; font-size:11px; white-space:nowrap; }
        .inventory-table td { padding:15px 17px; border-bottom:1px solid #edf1f7; color:#475569; font-size:12px; }
        .inventory-product-name { display:flex; align-items:center; gap:10px; min-width:145px; }
        .inventory-product-icon { width:36px; height:36px; display:flex; align-items:center; justify-content:center; border-radius:10px; background:#eff6ff; color:#2563eb; }
        .inventory-product-name strong { display:block; color:#172033; }
        .inventory-product-name small { display:block; margin-top:4px; color:#94a3b8; }
        .inventory-status { display:inline-flex; padding:6px 9px; border-radius:20px; font-size:10px; font-weight:700; white-space:nowrap; }
        .inventory-status.available { color:#087b58; background:#e8f8f1; }
        .inventory-status.low { color:#c46b18; background:#fff3e5; }
        .inventory-actions { display:flex; gap:7px; }
        .inventory-actions button { width:32px; height:32px; display:flex; align-items:center; justify-content:center; border:1px solid #e2e8f0; border-radius:8px; background:white; color:#2563eb; cursor:pointer; }
        .inventory-actions button:last-child { color:#dc2626; }
        .inventory-empty { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:10px; padding:45px 15px; color:#94a3b8; text-align:center; }
        .inventory-empty h3 { margin:0; color:#172033; }
        .inventory-empty p { margin:0; font-size:13px; }
        .inventory-error { margin:0 0 18px; padding:12px 15px; border:1px solid #fecaca; border-radius:9px; background:#fef2f2; color:#b91c1c; font-size:13px; }
        .inventory-all-good { display:flex; align-items:center; gap:13px; padding:18px; color:#13845f; background:#ecfdf5; }
        .inventory-all-good strong { font-size:13px; }
        .inventory-all-good p { margin:4px 0 0; font-size:12px; }
        .inventory-modal-overlay { position:fixed; inset:0; z-index:9999; display:flex; align-items:center; justify-content:center; padding:20px; background:rgba(15,23,42,.58); backdrop-filter:blur(4px); }
        .inventory-modal { width:100%; max-width:600px; max-height:90vh; overflow-y:auto; padding:25px; border-radius:17px; background:white; box-shadow:0 25px 70px rgba(0,0,0,.22); position:relative; z-index:10000; }
        .inventory-modal-header { display:flex; justify-content:space-between; align-items:flex-start; gap:15px; margin-bottom:22px; }
        .inventory-modal-header h2 { margin:0; color:#172033; font-size:21px; }
        .inventory-modal-header p { margin:7px 0 0; color:#718096; font-size:13px; }
        .inventory-modal-header > button { width:35px; height:35px; display:flex; align-items:center; justify-content:center; border:0; border-radius:8px; background:#f1f5f9; color:#64748b; cursor:pointer; }
        .inventory-form-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:16px; }
        .inventory-form-grid > div { display:flex; flex-direction:column; gap:7px; }
        .inventory-form-grid label { color:#334155; font-size:13px; font-weight:600; }
        .inventory-form-grid input,.inventory-form-grid textarea { width:100%; box-sizing:border-box; padding:11px 12px; border:1px solid #dbe3ef; border-radius:9px; outline:0; background:white; color:#172033; font:inherit; font-size:13px; }
        .inventory-form-grid input:focus,.inventory-form-grid textarea:focus { border-color:#2563eb; box-shadow:0 0 0 3px rgba(37,99,235,.1); }
        .inventory-field-full { grid-column:1/-1; }
        .inventory-modal-actions { display:flex; justify-content:flex-end; gap:10px; margin-top:24px; }
        .inventory-cancel-button { padding:11px 17px; border:1px solid #dbe3ef; border-radius:9px; background:white; color:#475569; font-weight:600; cursor:pointer; }
        .inventory-save-button:disabled,.inventory-cancel-button:disabled { opacity:.6; cursor:not-allowed; }
        @media(max-width:1000px) { .inventory-stats { grid-template-columns:repeat(2,minmax(0,1fr)); } }
        @media(max-width:600px) { .inventory-heading { align-items:flex-start; flex-direction:column; } .inventory-stats { grid-template-columns:1fr; } .inventory-form-grid { grid-template-columns:1fr; } .inventory-field-full { grid-column:auto; } .inventory-modal { padding:18px; } }
      `}</style>
    </AppLayout>
  );
}

export default Inventory;
