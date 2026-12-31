import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from "react-router-dom";

import Login from "./Login";
import Register from "./Register";
import Dashboard from "./Dashboard";

import Customers from "./pages/Customers";
import Orders from "./pages/Orders";
import Inventory from "./pages/Inventory";
import Payments from "./pages/Payments";
import Expenses from "./pages/Expenses";
import Reports from "./pages/Reports";
import Reminders from "./pages/Reminders";
import Settings from "./pages/Settings";
import AIAssistant from "./pages/AIAssistant";
import AIActionAssistant from "./pages/AIActionAssistant";

function App() {
  const token = localStorage.getItem("access_token");

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={token ? <Navigate to="/" replace /> : <Login />}
        />

        <Route
          path="/register"
          element={token ? <Navigate to="/" replace /> : <Register />}
        />

        <Route
          path="/"
          element={token ? <Dashboard /> : <Navigate to="/login" replace />}
        />

        <Route
          path="/customers"
          element={token ? <Customers /> : <Navigate to="/login" replace />}
        />

        <Route
          path="/orders"
          element={token ? <Orders /> : <Navigate to="/login" replace />}
        />

        <Route
          path="/inventory"
          element={token ? <Inventory /> : <Navigate to="/login" replace />}
        />

        <Route
          path="/payments"
          element={token ? <Payments /> : <Navigate to="/login" replace />}
        />

        <Route
          path="/expenses"
          element={token ? <Expenses /> : <Navigate to="/login" replace />}
        />

        <Route
          path="/reports"
          element={token ? <Reports /> : <Navigate to="/login" replace />}
        />

        <Route
          path="/reminders"
          element={token ? <Reminders /> : <Navigate to="/login" replace />}
        />

        <Route
          path="/settings"
          element={token ? <Settings /> : <Navigate to="/login" replace />}
        />

        <Route
          path="/ai-assistant"
          element={token ? <AIAssistant /> : <Navigate to="/login" replace />}
        />

        <Route
          path="/ai-action-assistant"
          element={
            token ? (
              <AIActionAssistant />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
