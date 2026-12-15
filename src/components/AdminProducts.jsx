
import { useState } from "react";
import ProductImageManager from "./ProductImageManager";

function AdminProducts({
  products,
  loading,
  error,
  onEdit,
  onStock,
  onToggleStatus,
  onAddProduct,
}) {
  const [selectedProduct, setSelectedProduct] = useState(null);

  return (
    <>
      <div className="admin-product-heading">
        <p>Manage your store products and inventory.</p>
        <button
          className="admin-primary-button"
          onClick={onAddProduct}
        >
          + Add Product
        </button>
      </div>

      {error && <p className="admin-error">{error}</p>}

      {selectedProduct && (
        <ProductImageManager
          productId={selectedProduct.product_id}
          onClose={() => setSelectedProduct(null)}
        />
      )}

      {loading ? (
        <p>Loading products...</p>
      ) : (
        <div className="admin-content admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Image</th>
                <th>SKU</th>
                <th>Collection</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {products.map((product) => (
                <tr key={product.product_id}>
                  <td>{product.name}</td>

                  <td>
                    {product.image_url ? (
                      <img
                        src={product.image_url}
                        alt={product.name}
                        className="admin-product-image"
                      />
                    ) : (
                      "No image"
                    )}
                  </td>

                  <td>{product.sku}</td>
                  <td>{product.collection || "—"}</td>
                  <td>₹{Number(product.price).toFixed(2)}</td>
                  <td>{product.stock_quantity}</td>
                  <td>{product.is_active ? "Active" : "Inactive"}</td>

                  <td>
                    <div className="admin-actions">
                      <button
                        onClick={() => setSelectedProduct(product)}
                      >
                        Images
                      </button>

                      <button onClick={() => onEdit(product)}>
                        Edit
                      </button>

                      <button onClick={() => onStock(product)}>
                        Stock
                      </button>

                      <button onClick={() => onToggleStatus(product)}>
                        {product.is_active ? "Deactivate" : "Activate"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {products.length === 0 && (
                <tr>
                  <td colSpan="8">No products found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export default AdminProducts;
