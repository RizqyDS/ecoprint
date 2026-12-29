import { Routes, Route } from "react-router-dom";

// Authentication
import { AuthProvider } from "./context/AuthContext.jsx";
import { WishlistProvider } from "./context/WishlistContext.jsx";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";

// Client Pages
import Home from "./pages/client/Home";
import Products from "./pages/client/product/Products";
import ProductDetail from "./pages/client/product/ProductDetail";
import Journal from "./pages/client/Journal";
import Story from "./pages/client/Story";
import Process from "./pages/client/Process";
import Checkout from "./pages/client/checkout/Checkout";
import PaymentFinish from "./pages/client/checkout/PaymentFinish";
import Cart from "./pages/client/Cart";
import Account from "./pages/client/Account";
import MyOrders from "./pages/client/MyOrders";
import OrderDetail from "./pages/client/OrderDetail";
import Wishlist from "./pages/client/Wishlist";
import MyReviews from "./pages/client/MyReviews";
import NotificationCenter from "./pages/client/NotificationCenter";

// Admin Pages
import Dashboard from "./pages/admin/Dashboard";
import AdminProducts from "./pages/admin/AdminProducts";
import AdminOrder from "./pages/admin/AdminOrder";
import AdminCustomers from "./pages/admin/AdminCustomers";
import AdminSales from "./pages/admin/AdminSales";
import Discounts from "./pages/admin/Discounts";
import AddProduct from "./pages/admin/AddProduct";
import EditProduct from "./pages/admin/EditProduct";
import AdminStockMovements from "./pages/admin/AdminStockMovements";
import AdminInventoryAdjustment from "./pages/admin/AdminInventoryAdjustment";
import AdminInventoryOverview from "./pages/admin/AdminInventoryOverview";
import AdminSettings from "./pages/admin/AdminSettings";
import CustomerAnalytics from "./pages/admin/CustomerAnalytics";
import AdminReviews from "./pages/admin/AdminReviews";

// Login Pages
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import CustomerLogin from "./pages/auth/CustomerLogin";

function App() {
  return (
    <AuthProvider>
      <WishlistProvider>
        <Routes>
          {/* ==========================================
              CLIENT ROUTES - PUBLIC
          ========================================== */}

          <Route path="/" element={<Home />} />

          <Route path="/products" element={<Products />} />

          <Route path="/products/:id" element={<ProductDetail />} />

          <Route path="/checkout" element={<Checkout />} />

          <Route path="/payment/finish" element={<PaymentFinish />} />

          <Route path="/journal" element={<Journal />} />

          <Route path="/story" element={<Story />} />

          <Route path="/process" element={<Process />} />

          <Route path="/cart" element={<Cart />} />

          {/* ==========================================
              AUTHENTICATION ROUTES
          ========================================== */}

          <Route path="/login" element={<Login />} />

          <Route path="/forgot-password" element={<ForgotPassword />} />

          <Route path="/reset-password" element={<ResetPassword />} />

          <Route path="/register" element={<Register />} />

          <Route path="/customer/login" element={<CustomerLogin />} />

          {/* ==========================================
              OWNER AND ADMIN ROUTES
          ========================================== */}

          <Route element={<ProtectedRoute allowedRoles={["owner", "admin"]} />}>
            <Route path="/admin" element={<Dashboard />} />

            <Route path="/admin/products" element={<AdminProducts />} />

            <Route path="/admin/orders" element={<AdminOrder />} />

            <Route path="/admin/customers" element={<AdminCustomers />} />

            <Route path="/admin/reviews" element={<AdminReviews />} />

            <Route path="/admin/sales" element={<AdminSales />} />

            <Route path="/admin/products/new" element={<AddProduct />} />

            <Route path="/admin/products/edit/:id" element={<EditProduct />} />

            <Route
              path="/admin/customer-analytics"
              element={<CustomerAnalytics />}
            />
          </Route>

          {/* ==========================================
              OWNER ONLY ROUTES
          ========================================== */}

          <Route element={<ProtectedRoute allowedRoles={["owner"]} />}>
            <Route path="/admin/discounts" element={<Discounts />} />

            <Route
              path="/admin/stock-movements"
              element={<AdminStockMovements />}
            />

            <Route
              path="/admin/inventory-adjustment"
              element={<AdminInventoryAdjustment />}
            />

            <Route
              path="/admin/inventory-overview"
              element={<AdminInventoryOverview />}
            />

            <Route path="/admin/settings" element={<AdminSettings />} />
          </Route>

          {/* ==========================================
              CUSTOMER ROUTES - PROTECTED
          ========================================== */}

          <Route
            element={
              <ProtectedRoute
                allowedRoles={["customer"]}
                redirectTo="/customer/login"
              />
            }
          >
            <Route path="/account" element={<Account />} />

            <Route path="/account/orders" element={<MyOrders />} />

            <Route path="/account/orders/:id" element={<OrderDetail />} />

            <Route path="/account/reviews" element={<MyReviews />} />

            <Route path="/wishlist" element={<Wishlist />} />
          </Route>

          {/* ==========================================
              NOTIFICATION CENTER
              CUSTOMER, ADMIN, OWNER
          ========================================== */}

          <Route
            element={
              <ProtectedRoute allowedRoles={["customer", "admin", "owner"]} />
            }
          >
            <Route path="/notifications" element={<NotificationCenter />} />
          </Route>

          {/* ==========================================
              UNAUTHORIZED
          ========================================== */}

          <Route
            path="/unauthorized"
            element={
              <div className="min-h-screen flex flex-col items-center justify-center bg-[#fffefa] px-4">
                <h1 className="font-primary text-3xl text-[#284333] mb-3">
                  Access Denied
                </h1>

                <p className="text-sm text-[#858779] text-center">
                  You do not have permission to access this page.
                </p>
              </div>
            }
          />
        </Routes>
      </WishlistProvider>
    </AuthProvider>
  );
}

export default App;
