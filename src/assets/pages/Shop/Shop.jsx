import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ShopSidebar from "../../../components/ShopSidebar/ShopSidebar";
import "./Shop.css";

const initialFilters = {
  collection: "All",
  type: "All",
  maxPrice: 2000,
  sort: "Featured",
};

function Shop() {
  const { collection } = useParams();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [filters, setFilters] = useState(() => ({
    ...initialFilters,
    collection: collection
      ? collection.charAt(0).toUpperCase() + collection.slice(1)
      : "All",
  }));

  // Fetch products from the backend
  useEffect(() => {
    const controller = new AbortController();

    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch("http://localhost:5000/api/products", {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Unable to load products");
        }

        const data = await response.json();

        const formattedProducts = data.map((product) => ({
          id: product.product_id,
          name: product.name,
          collection: product.collection || "Uncategorized",
          type: product.category || "Other",
          price: Number(product.price),
          image_url: product.image_url,
          stock_quantity: Number(product.stock_quantity),
        }));

        setProducts(formattedProducts);
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Product fetching error:", err);
          setError("Unable to load products. Please try again.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchProducts();

    return () => controller.abort();
  }, []);

  // Update filters when collection URL changes
  useEffect(() => {
    setFilters({
      ...initialFilters,
      collection: collection
        ? collection.charAt(0).toUpperCase() + collection.slice(1)
        : "All",
    });
  }, [collection]);

  // Filter and sort products
  const filteredProducts = useMemo(() => {
    let result = products.filter((product) => {
      return (
        (filters.collection === "All" ||
          product.collection === filters.collection) &&
        (filters.type === "All" || product.type === filters.type) &&
        product.price <= filters.maxPrice
      );
    });

    if (filters.sort === "Price Low to High") {
      result.sort((a, b) => a.price - b.price);
    } else if (filters.sort === "Price High to Low") {
      result.sort((a, b) => b.price - a.price);
    } else if (filters.sort === "Name A-Z") {
      result.sort((a, b) => a.name.localeCompare(b.name));
    }

    return result;
  }, [products, filters]);

  const clearFilters = () => {
    setFilters({
      ...initialFilters,
      collection: collection
        ? collection.charAt(0).toUpperCase() + collection.slice(1)
        : "All",
    });
  };

  const pageTitle = collection
    ? `${collection.charAt(0).toUpperCase() + collection.slice(1)} Collection`
    : "Shop All";

  return (
    <main className="shop-page">
      <div className="shop-header">
        <p className="shop-eyebrow">THE INKANDRIYA STORE</p>
        <h1>{pageTitle}</h1>
        <p>Thoughtful little things, steeped in story.</p>
      </div>

      <div className="shop-layout">
        <ShopSidebar
          filters={filters}
          onFilterChange={setFilters}
          onClear={clearFilters}
        />

        <section className="shop-products">
          {loading ? (
            <p>Loading products...</p>
          ) : error ? (
            <div className="no-products">
              <h3>Something went wrong</h3>
              <p>{error}</p>
              <button onClick={() => window.location.reload()}>
                Try again
              </button>
            </div>
          ) : (
            <>
              <div className="shop-results-bar">
                <p>{filteredProducts.length} products</p>
              </div>

              {filteredProducts.length > 0 ? (
                <div className="product-grid">
                  {filteredProducts.map((product) => (
                    <Link
                      to={`/product/${product.id}`}
                      className="product-card"
                      key={product.id}
                    >
                      <div className="product-image-placeholder">
                        {product.image_url ? (
                          <img
                            src={product.image_url}
                            alt={product.name}
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                            style={{
                              width: "100%",
                              height: "100%",
                              objectFit: "cover",
                            }}
                          />
                        ) : (
                          <span>{product.type}</span>
                        )}
                      </div>

                      <p className="product-collection">{product.collection}</p>

                      <h3>{product.name}</h3>
                      <p>₹{product.price}</p>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="no-products">
                  <h3>No products found</h3>
                  <p>Try changing or clearing your filters.</p>
                  <button onClick={clearFilters}>Clear filters</button>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}

export default Shop;
