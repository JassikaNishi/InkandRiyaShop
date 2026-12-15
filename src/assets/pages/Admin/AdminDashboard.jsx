import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./AdminDashboard.css";
import AdminProducts from "../../../components/AdminProducts";
import Productform from "../../../components/Productform";
import InventoryManager from "../../../components/InventoryManager";
import AdminOrders from "../../../components/AdminOrders";
import AdminJournal from "../../../components/AdminJournal";
import AdminMemberships from "../../../components/AdminMemberships";


const API = "http://localhost:5000/api";

const emptyForm = {
  name: "",
  description: "",
  sku: "",
  price: "",
  stock_quantity: "",
  collection_id: "",
  category_id: "",
};

function AdminDashboard() {
  const [activeSection, setActiveSection] = useState("Products");
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [stockProduct, setStockProduct] = useState(null);
  const [collections, setCollections] = useState([]);
  const [categories, setCategories] = useState([]);

  const [stockForm, setStockForm] = useState({
    movement_type: "in",
    quantity: "",
    reason: "",
  });
  const [message, setMessage] = useState("");

  const navigate = useNavigate();

  const fetchProducts = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API}/admin/products`, {
        credentials: "include",
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch products");
      }

      setProducts(data.products || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchCatalog = async () => {
    try {
      const [collectionResponse, categoryResponse] = await Promise.all([
        fetch(`${API}/admin/catalog/collections`, {
          credentials: "include",
        }),
        fetch(`${API}/admin/catalog/categories`, {
          credentials: "include",
        }),
      ]);

      const collectionData = await collectionResponse.json();
      const categoryData = await categoryResponse.json();

      if (!collectionResponse.ok || !categoryResponse.ok) {
        throw new Error("Unable to load collections and categories");
      }

      setCollections(collectionData.collections || []);
      setCategories(categoryData.categories || []);
    } catch (error) {
      setMessage(error.message);
    }
  };

  useEffect(() => {
    if (activeSection === "Products") {
      fetchProducts();
      fetchCatalog();
    }
  }, [activeSection]);

  const handleLogout = async () => {
    try {
      await fetch(`${API}/admin/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      navigate("/admin/login", { replace: true });
    }
  };

  const openAddForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(true);
    setMessage("");
  };

  const openEditForm = (product) => {
    setForm({
      name: product.name || "",
      description: product.description || "",
      sku: product.sku || "",
      price: product.price ?? "",
      stock_quantity: product.stock_quantity ?? "",
      collection_id: product.collection_id ?? "",
      category_id: product.category_id ?? "",
    });
    setEditingId(product.product_id);
    setShowForm(true);
    setMessage("");
  };

  const handleFormChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleProductSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    const payload = {
      ...form,
      price: Number(form.price),
      collection_id: form.collection_id ? Number(form.collection_id) : null,
      category_id: form.category_id ? Number(form.category_id) : null,
    };

    if (!editingId) {
      payload.stock_quantity = Number(form.stock_quantity);
    }

    try {
      const response = await fetch(
        editingId
          ? `${API}/admin/products/${editingId}`
          : `${API}/admin/products`,
        {
          method: editingId ? "PUT" : "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save product");
      }

      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);
      setMessage(data.message || "Product saved successfully");
      await fetchProducts();
    } catch (err) {
      setMessage(err.message);
    }
  };

  const toggleProductStatus = async (product) => {
    const nextStatus = !product.is_active;

    try {
      const response = await fetch(
        `${API}/admin/products/${product.product_id}/status`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ is_active: nextStatus }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update status");
      }

      setMessage(data.message);
      await fetchProducts();
    } catch (err) {
      setMessage(err.message);
    }
  };

  const openStockForm = (product) => {
    setStockProduct(product);
    setStockForm({
      movement_type: "in",
      quantity: "",
      reason: "",
    });
    setMessage("");
  };

  const handleStockSubmit = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch(
        `${API}/admin/products/${stockProduct.product_id}/inventory`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...stockForm,
            quantity: Number(stockForm.quantity),
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update stock");
      }

      setStockProduct(null);
      setMessage(data.message);
      await fetchProducts();
    } catch (err) {
      setMessage(err.message);
    }
  };

  const sections = ["Products", "Orders", "Journal", "Memberships"];

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <h2>Ink & Riya</h2>
        <p className="admin-subtitle">Admin workspace</p>

        <nav>
          {sections.map((section) => (
            <button
              key={section}
              className={activeSection === section ? "active" : ""}
              onClick={() => {
                setActiveSection(section);
                setShowForm(false);
                setStockProduct(null);
                setMessage("");
              }}
            >
              {section}
            </button>
          ))}
        </nav>

        <button className="admin-logout" onClick={handleLogout}>
          Logout
        </button>
      </aside>

      <main className="admin-main">
        <h1>{activeSection}</h1>

        {activeSection === "Products" && (
          <>
            {message && <p className="admin-message">{message}</p>}

            {showForm && (
              <Productform
                form={form}
                editingId={editingId}
                collections={collections}
                categories={categories}
                onChange={handleFormChange}
                onSubmit={handleProductSubmit}
                onCancel={() => setShowForm(false)}
              />
            )}

            {stockProduct && (
              <InventoryManager
                product={stockProduct}
                stockForm={stockForm}
                setStockForm={setStockForm}
                onSubmit={handleStockSubmit}
                onCancel={() => setStockProduct(null)}
              />
            )}

            <AdminProducts
              products={products}
              loading={loading}
              error={error}
              onEdit={openEditForm}
              onStock={openStockForm}
              onToggleStatus={toggleProductStatus}
              onAddProduct={openAddForm}
            />
          </>
        )}

       {activeSection === "Orders" && <AdminOrders />}

       {activeSection === "Journal" && <AdminJournal />}

        {activeSection === "Memberships" && <AdminMemberships />}
      </main>
    </div>
  );
}

export default AdminDashboard;
