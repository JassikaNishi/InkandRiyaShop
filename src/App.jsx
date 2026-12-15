
import { Routes, Route, useLocation } from "react-router-dom";
import "./App.css";

import ProductDetails from "./assets/pages/ProductDetails/ProductDetails";
import Home from "./assets/pages/Home/Home";
import Shop from "./assets/pages/Shop/Shop";
import Cart from "./assets/pages/Cart/Cart";
import Wishlist from "./assets/pages/Wishlist/Wishlist";
import Checkout from "./assets/pages/Checkout/Checkout";
import Login from "./assets/pages/Login/Login";
import Signup from "./assets/pages/Signup/Signup";
import Account from "./assets/pages/Account/Account";
import Orders from "./assets/pages/Orders/Orders";
import About from "./assets/pages/About/About";
import Contact from "./assets/pages/Contact/Contact";
import Journal from "./assets/pages/Journal/Journal";
import Article from "./assets/pages/Article/Article";

import Navbar from "./components/Navbar/Navbar";
import Footer from "./components/Footer/Footer";
import ProtectedRoute from "./components/ProtectedRoute";

import AdminLogin from "./assets/pages/Admin/AdminLogin";
import AdminDashboard from "./assets/pages/Admin/AdminDashboard";
import AdminProtectedRoute from "./components/AdminProtectedRoute";

function Page({ title, description = "" }) {
  return (
    <main className="page-container">
      <h1>{title}</h1>
      <p>{description}</p>
    </main>
  );
}

function App() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith("/admin");

  return (
    <>
      {!isAdminRoute && <Navbar />}

      <Routes>
        {/* Customer routes */}
        <Route path="/" element={<Home />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/:collection" element={<Shop />} />
        <Route path="/product/:id" element={<ProductDetails />} />
        <Route path="/wishlist" element={<Wishlist />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />

        <Route path="/journal" element={<Journal />} />
        <Route path="/journal/:slug" element={<Article />} />

        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />

        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        <Route
          path="/forgot-password"
          element={
            <Page
              title="Forgot Password"
              description="Password recovery will be available soon."
            />
          }
        />

        <Route element={<ProtectedRoute />}>
          <Route path="/account" element={<Account />} />
          <Route path="/orders" element={<Orders />} />
        </Route>

        {/* Admin routes */}
        <Route path="/admin/login" element={<AdminLogin />} />

        <Route element={<AdminProtectedRoute />}>
          <Route path="/admin" element={<AdminDashboard />} />
        </Route>

        {/* Other routes */}
        <Route path="/faq" element={<Page title="FAQs" />} />
        <Route path="/shipping" element={<Page title="Shipping Policy" />} />
        <Route path="/returns" element={<Page title="Returns & Refunds" />} />
        <Route path="/privacy" element={<Page title="Privacy Policy" />} />
        <Route path="/terms" element={<Page title="Terms & Conditions" />} />

        <Route
          path="*"
          element={<Page title="404 - Page Not Found" />}
        />
      </Routes>

      {!isAdminRoute && <Footer />}
    </>
  );
}

export default App;
