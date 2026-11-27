import { useEffect, useState } from "react";
import {
  Users,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Phone,
  Mail,
  MapPin,
  UserPlus,
} from "lucide-react";

import api from "../api/axios";
import AppLayout from "../components/AppLayout";
import "../App.css";

const emptyForm = {
  name: "",
  phone: "",
  email: "",
  address: "",
  notes: "",
};

function Customers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/api/customers/");
      setCustomers(response.data);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to load customers."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const openAddForm = () => {
    setForm({ ...emptyForm });
    setEditingId(null);
    setError("");
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm({ ...emptyForm });
    setError("");
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    try {
      setSaving(true);
      setError("");

      const customerData = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || null,
        address: form.address.trim() || null,
        notes: form.notes.trim() || null,
      };

      if (editingId !== null) {
        await api.put(
          `/api/customers/${editingId}`,
          customerData
        );
      } else {
        await api.post("/api/customers/", customerData);
      }

      closeForm();
      await fetchCustomers();
    } catch (err) {
      const detail = err.response?.data?.detail;

      setError(
        Array.isArray(detail)
          ? detail.map((item) => item.msg).join(", ")
          : detail || "Unable to save customer."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (customer) => {
    setForm({
      name: customer.name || "",
      phone: customer.phone || "",
      email: customer.email || "",
      address: customer.address || "",
      notes: customer.notes || "",
    });

    setEditingId(customer.id);
    setError("");
    setShowForm(true);
  };

  const handleDelete = async (customerId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this customer?"
    );

    if (!confirmed) return;

    try {
      setError("");
      await api.delete(`/api/customers/${customerId}`);
      await fetchCustomers();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to delete customer."
      );
    }
  };

  const filteredCustomers = customers.filter((customer) => {
    const searchText = search.toLowerCase();

    return (
      (customer.name || "").toLowerCase().includes(searchText) ||
      (customer.phone || "").toLowerCase().includes(searchText) ||
      (customer.email || "").toLowerCase().includes(searchText)
    );
  });

  return (
    <AppLayout
      title="Customers"
      subtitle="Manage your business relationships in one place."
    >
      <div className="customer-page">
        <section className="customer-heading">
          <div>
            <div className="customer-heading-title">
              <Users size={23} />
              <h2>Customer Management</h2>
            </div>
            <p>
              Organize and manage all your customer information.
            </p>
          </div>

          <button
            type="button"
            className="customer-add-button"
            onClick={openAddForm}
          >
            <Plus size={18} />
            <span>Add Customer</span>
          </button>
        </section>

        {error && (
          <div className="customer-error" role="alert">
            {error}
          </div>
        )}

        <section className="customer-stats">
          <div className="customer-stat-card">
            <div className="customer-stat-icon">
              <Users size={21} />
            </div>
            <div>
              <span>Total Customers</span>
              <h3>{loading ? "..." : customers.length}</h3>
              <p>Registered customers</p>
            </div>
          </div>

          <div className="customer-stat-card">
            <div className="customer-stat-icon purple">
              <Search size={21} />
            </div>
            <div>
              <span>Search Results</span>
              <h3>
                {loading ? "..." : filteredCustomers.length}
              </h3>
              <p>Matching customers</p>
            </div>
          </div>
        </section>

        <section className="customer-directory">
          <div className="customer-directory-header">
            <div>
              <h3>Customer Directory</h3>
              <p>View, search and manage your customers.</p>
            </div>

            <span className="customer-record-count">
              {filteredCustomers.length} Records
            </span>
          </div>

          <div className="customer-search">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search name, phone or email..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {loading ? (
            <div className="customer-empty">
              <p>Loading customers...</p>
            </div>
          ) : filteredCustomers.length === 0 ? (
            <div className="customer-empty">
              <UserPlus size={36} />
              <h3>No customers found</h3>
              <p>
                {search
                  ? "Try a different search term."
                  : "Add your first customer to get started."}
              </p>

              {!search && (
                <button
                  type="button"
                  className="customer-add-button"
                  onClick={openAddForm}
                >
                  <Plus size={17} />
                  Add Customer
                </button>
              )}
            </div>
          ) : (
            <div className="customer-table-wrapper">
              <table className="customer-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Phone</th>
                    <th>Email</th>
                    <th>Address</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredCustomers.map((customer) => (
                    <tr key={customer.id}>
                      <td>
                        <div className="customer-name">
                          <div className="customer-avatar">
                            {(customer.name || "C")
                              .charAt(0)
                              .toUpperCase()}
                          </div>

                          <div>
                            <strong>{customer.name}</strong>
                            <small>
                              Customer #{customer.id}
                            </small>
                          </div>
                        </div>
                      </td>

                      <td>
                        <span className="customer-contact">
                          <Phone size={14} />
                          {customer.phone || "-"}
                        </span>
                      </td>

                      <td>
                        <span className="customer-contact">
                          <Mail size={14} />
                          {customer.email || "-"}
                        </span>
                      </td>

                      <td>
                        <span className="customer-contact">
                          <MapPin size={14} />
                          {customer.address || "-"}
                        </span>
                      </td>

                      <td>
                        <div className="customer-actions">
                          <button
                            type="button"
                            className="customer-edit-button"
                            onClick={() => handleEdit(customer)}
                            title="Edit customer"
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            type="button"
                            className="customer-delete-button"
                            onClick={() =>
                              handleDelete(customer.id)
                            }
                            title="Delete customer"
                          >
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

        {showForm && (
          <div
            className="customer-modal-overlay"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                closeForm();
              }
            }}
          >
            <div
              className="customer-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="customer-modal-title"
            >
              <div className="customer-modal-header">
                <div>
                  <h2 id="customer-modal-title">
                    {editingId !== null
                      ? "Edit Customer"
                      : "Add New Customer"}
                  </h2>
                  <p>
                    Enter the customer's contact information.
                  </p>
                </div>

                <button
                  type="button"
                  className="customer-modal-close"
                  onClick={closeForm}
                  aria-label="Close"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="customer-form-grid">
                  <CustomerField
                    label="Customer Name *"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    required
                    minLength={2}
                    maxLength={150}
                  />

                  <CustomerField
                    label="Phone Number *"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    required
                    minLength={7}
                    maxLength={20}
                  />

                  <CustomerField
                    label="Email Address"
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                  />

                  <CustomerField
                    label="Address"
                    name="address"
                    value={form.address}
                    onChange={handleChange}
                    maxLength={255}
                  />
                </div>

                <label
                  className="customer-form-label"
                  htmlFor="customer-notes"
                >
                  Notes
                </label>

                <textarea
                  id="customer-notes"
                  className="customer-form-input"
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  maxLength={500}
                  rows={3}
                  placeholder="Additional customer information..."
                />

                {error && (
                  <div className="customer-error">
                    {error}
                  </div>
                )}

                <div className="customer-modal-actions">
                  <button
                    type="button"
                    className="customer-cancel-button"
                    onClick={closeForm}
                    disabled={saving}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="customer-save-button"
                    disabled={saving}
                  >
                    {saving
                      ? "Saving..."
                      : editingId !== null
                      ? "Update Customer"
                      : "Save Customer"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}

function CustomerField({
  label,
  name,
  value,
  onChange,
  type = "text",
  required = false,
  minLength,
  maxLength,
}) {
  return (
    <div className="customer-form-field">
      <label
        className="customer-form-label"
        htmlFor={`customer-${name}`}
      >
        {label}
      </label>

      <input
        id={`customer-${name}`}
        className="customer-form-input"
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        minLength={minLength}
        maxLength={maxLength}
      />
    </div>
  );
}

export default Customers;
