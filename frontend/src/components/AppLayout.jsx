import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import {
  LayoutDashboard,
  Users,
  ShoppingCart,
  Package,
  CreditCard,
  Receipt,
  BarChart3,
  Bell,
  Settings,
  Search,
  LogOut,
  Bot,
  Menu,
  X,
  Store,
  ChevronRight,
  Command,
  Sparkles
} from "lucide-react";

import api from "../api/axios";
import "../App.css";

const menuItems = [
  { name: "Dashboard", icon: LayoutDashboard, path: "/" },
  { name: "Customers", icon: Users, path: "/customers" },
  { name: "Orders", icon: ShoppingCart, path: "/orders" },
  { name: "Inventory", icon: Package, path: "/inventory" },
  { name: "Payments", icon: CreditCard, path: "/payments" },
  { name: "Expenses", icon: Receipt, path: "/expenses" },
  { name: "Reports", icon: BarChart3, path: "/reports" },
  { name: "Reminders", icon: Bell, path: "/reminders" },
  { name: "AI Assistant", icon: Bot, path: "/ai-assistant" },
  {
    name: "AI Action Assistant",
    icon: Sparkles,
    path: "/ai-action-assistant"
  }
];

function AppLayout({ children, title, subtitle }) {
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");

  const activePage =
    menuItems.find((item) => item.path === location.pathname)?.name ||
    (location.pathname === "/settings" ? "Settings" : title || "Workspace");

  useEffect(() => {
    setMobileMenuOpen(false);
    setSearchOpen(false);
    setSearchQuery("");
    setSearchResults([]);
    setSearchError("");
  }, [location.pathname]);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setSearchError("");
      setSearchLoading(false);
      return;
    }

    let active = true;

    const timer = setTimeout(async () => {
      try {
        setSearchLoading(true);
        setSearchError("");

        const response = await api.get("/api/search/", {
          params: { q: searchQuery.trim() }
        });

        if (active) {
          setSearchResults(response.data.results || []);
        }
      } catch (err) {
        if (active) {
          setSearchResults([]);
          setSearchError(
            err.response?.data?.detail || "Unable to search records."
          );
        }
      } finally {
        if (active) {
          setSearchLoading(false);
        }
      }
    }, 350);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    window.location.href = "/login";
  };

  const openSearchResult = (link) => {
    if (!link) return;

    setSearchOpen(false);
    setSearchQuery("");
    setSearchResults([]);
    navigate(link);
  };

  const toggleSearch = () => {
    setSearchOpen((previous) => !previous);
    setSearchQuery("");
    setSearchResults([]);
    setSearchError("");
  };

  return (
    <div className="cc-app">

      {mobileMenuOpen && (
        <button
          type="button"
          className="cc-sidebar-overlay"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation"
        />
      )}

      <aside className={`cc-sidebar ${mobileMenuOpen ? "cc-sidebar-open" : ""}`}>

        <div className="cc-brand">
          <div className="cc-brand-mark">
            <Store size={23} strokeWidth={2.2} />
          </div>

          <div className="cc-brand-copy">
            <h2>CustomerConnect</h2>
            <span>BUSINESS WORKSPACE</span>
          </div>

          <button
            type="button"
            className="cc-mobile-close"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <div className="cc-workspace-label">
          <span>WORKSPACE</span>
          <span className="cc-workspace-dot" />
        </div>

        <nav className="cc-navigation">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`cc-nav-link ${isActive ? "cc-nav-active" : ""}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                <span className="cc-nav-icon">
                  <Icon size={19} strokeWidth={1.9} />
                </span>

                <span className="cc-nav-name">{item.name}</span>

                {isActive && (
                  <ChevronRight
                    size={17}
                    className="cc-nav-chevron"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="cc-sidebar-bottom">

          <div className="cc-ai-promo">
            <div className="cc-ai-promo-icon">
              <Sparkles size={18} />
            </div>

            <strong>Work smarter with AI</strong>
            <p>Get insights to help grow your business.</p>

            <Link
              to="/ai-assistant"
              onClick={() => setMobileMenuOpen(false)}
            >
              Explore AI Assistant <ChevronRight size={15} />
            </Link>
          </div>

          <Link
            to="/settings"
            className={`cc-settings-link ${
              location.pathname === "/settings" ? "cc-nav-active" : ""
            }`}
            onClick={() => setMobileMenuOpen(false)}
          >
            <Settings size={19} />
            <span>Settings</span>
          </Link>

          <div className="cc-sidebar-brand-footer">
            <div className="cc-footer-logo">
              <Store size={17} />
            </div>
            <div>
              <strong>CustomerConnect</strong>
              <span>Manage Better. Grow Smarter.</span>
            </div>
          </div>
        </div>
      </aside>

      <main className="cc-main">

        <header className="cc-topbar">

          <div className="cc-topbar-heading">
            <button
              type="button"
              className="cc-mobile-menu"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={22} />
            </button>

            <div>
              <div className="cc-breadcrumb">
                <span>Workspace</span>
                <ChevronRight size={14} />
                <strong>{activePage}</strong>
              </div>

              <h1>{title || activePage}</h1>
              <p>{subtitle || "Manage your business with confidence."}</p>
            </div>
          </div>

          <div className="cc-topbar-actions">

            <div className="cc-search-container">
              <button
                type="button"
                className={`cc-search-trigger ${searchOpen ? "cc-search-active" : ""}`}
                onClick={toggleSearch}
                aria-label="Global search"
                title="Search business records"
              >
                <Search size={19} />
                <span>Search</span>
                <kbd><Command size={11} /> K</kbd>
              </button>

              {searchOpen && (
                <div className="cc-search-dropdown">
                  <div className="cc-search-input-wrap">
                    <Search size={18} />
                    <input
                      type="text"
                      autoFocus
                      placeholder="Search customers, orders, products..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={toggleSearch}
                      aria-label="Close search"
                    >
                      <X size={17} />
                    </button>
                  </div>

                  {searchLoading && (
                    <p className="cc-search-feedback">Searching records...</p>
                  )}

                  {searchError && (
                    <p className="cc-search-feedback cc-search-error">
                      {searchError}
                    </p>
                  )}

                  {!searchLoading &&
                    !searchError &&
                    searchQuery.trim() &&
                    searchResults.length === 0 && (
                      <p className="cc-search-feedback">
                        No matching records found.
                      </p>
                    )}

                  {searchResults.length > 0 && (
                    <div className="cc-search-results">
                      <span className="cc-search-section-label">
                        SEARCH RESULTS
                      </span>

                      {searchResults.map((item) => (
                        <button
                          type="button"
                          key={`${item.type}-${item.id}`}
                          className="cc-search-result"
                          onClick={() => openSearchResult(item.link)}
                        >
                          <div className="cc-search-result-icon">
                            <Search size={16} />
                          </div>

                          <div className="cc-search-result-copy">
                            <strong>{item.title}</strong>
                            <span>{item.subtitle}</span>
                          </div>

                          <small>{item.type}</small>
                        </button>
                      ))}
                    </div>
                  )}

                  {!searchQuery.trim() && (
                    <p className="cc-search-feedback">
                      Search across your business records.
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="cc-profile">
              <div className="cc-profile-avatar">D</div>

              <div className="cc-profile-details">
                <strong>Demo Store</strong>
                <span>Business Owner</span>
              </div>

              <button
                type="button"
                className="cc-logout-button"
                onClick={handleLogout}
                title="Logout"
                aria-label="Logout"
              >
                <LogOut size={18} />
              </button>
            </div>

          </div>
        </header>

        <section className="cc-page-content">
          {children}
        </section>

        <footer className="cc-footer">
          <span>© 2026 CustomerConnect</span>
          <span>Manage Better. Grow Smarter.</span>
        </footer>

      </main>
    </div>
  );
}

export default AppLayout;
