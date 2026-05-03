import { BrowserRouter, Routes, Route } from "react-router-dom";
import { useEffect } from "react";
import Home from "./pages/Home";
import ProductDetail from "./pages/ProductDetail";
import Navbar from "./components/Navbar";
import { CartProvider } from "./context/CartContext";
import {
  NotificationProvider,
  useNotification,
} from "./context/NotificationContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Checkout from "./pages/Checkout";
import Profile from "./pages/Profile";
import Admin from "./pages/Admin";
import AdminProducts from "./pages/AdminProducts";
import ManageProducts from "./pages/ManageProducts";
import EditProduct from "./pages/EditProduct";
import ManageCategories from "./pages/ManageCategories";
import OrderReceipt from "./pages/OrderReceipt";

// 🔴 MAGIC FIX: আলাদা socket.ts ফাইল থেকে ইমপোর্ট করা হলো!
import { socket } from "./socket";

// 🔴 গ্লোবাল লিসেনার: ইউজার ওয়েবসাইটের যে পেইজেই থাকুক, নোটিফিকেশন পাবে!
function GlobalSocketListener({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { notify } = useNotification();

  useEffect(() => {
    if (user) {
      socket.emit("join-room", user._id);

      socket.on("order-status-updated", (data) => {
        notify(data.message, "info");
      });

      // 🔴 নতুন লিসেনার: প্রোডাক্ট আপডেটের খবর সবাই পাবে
      socket.on("new-product-added", (data) => {
        notify(data.message, "success");
      });

      if (user.isAdmin) {
        socket.emit("join-admin-room");

        socket.on("new-order-placed", (data) => {
          notify(data.message, "success");
        });

        // 🔴 নতুন লিসেনার: রেজিস্ট্রেশনের খবর শুধু অ্যাডমিন পাবে
        socket.on("new-user-registered", (data) => {
          notify(data.message, "info");
        });
      }
    }

    return () => {
      socket.off("order-status-updated");
      socket.off("new-order-placed");
      socket.off("new-product-added");
      socket.off("new-user-registered");
    };
  }, [user, notify]);

  return <>{children}</>;
}

function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <CartProvider>
          {/* 🔴 গ্লোবাল লিসেনার দিয়ে পুরো অ্যাপ র‍্যাপ করা হলো */}
          <GlobalSocketListener>
            <BrowserRouter>
              <Navbar />
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/product/:id" element={<ProductDetail />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/checkout" element={<Checkout />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/admin/orders" element={<Admin />} />
                <Route path="/admin/add-product" element={<AdminProducts />} />
                <Route
                  path="/admin/edit-product/:id"
                  element={<EditProduct />}
                />
                <Route
                  path="/admin/categories"
                  element={<ManageCategories />}
                />
                <Route
                  path="/admin/manage-products"
                  element={<ManageProducts />}
                />
                <Route path="/order-receipt/:id" element={<OrderReceipt />} />
              </Routes>
            </BrowserRouter>
          </GlobalSocketListener>
        </CartProvider>
      </NotificationProvider>
    </AuthProvider>
  );
}

export default App;
