import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useCart } from "../../../context/CartContext";
import "./ProductDetails.css";

function ProductDetails() {
  const { id } = useParams();
  const { addToCart, addToWishlist } = useCart();

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedImage, setSelectedImage] = useState('')

  useEffect(() => {
    const controller = new AbortController();

    const fetchProduct = async () => {
      try {
        setLoading(true);
        setError("");
        setProduct(null);
        setQuantity(1);

        const response = await fetch(
          `http://localhost:5000/api/products/${id}`,
          { signal: controller.signal },
        );

        if (response.status === 404) {
          setProduct(null);
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to load product");
        }

        const data = await response.json();

        setProduct({
  id: data.product_id,
  name: data.name,
  collection: data.collection || "Uncategorized",
  type: data.category || "Other",
  price: Number(data.price),
  description:
    data.description || "A thoughtful little thing, steeped in story.",
  image_url: data.image_url,
  images: data.images || [],
  stock_quantity: Number(data.stock_quantity),
});

setSelectedImage(
  data.image_url || data.images?.[0]?.image_url || ''
);
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Product fetching error:", err);
          setError("Unable to load this product. Please try again.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchProduct();

    return () => controller.abort();
  }, [id]);

  if (loading) {
    return (
      <main className="product-not-found">
        <p>Loading product...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="product-not-found">
        <h2>Something went wrong</h2>
        <p>{error}</p>
        <Link to="/shop">Return to Shop</Link>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="product-not-found">
        <h2>Product not found</h2>
        <Link to="/shop">Return to Shop</Link>
      </main>
    );
  }

  
  const outOfStock = product.stock_quantity <= 0;

  return (
    <main className="product-details-page">
      <div className="product-breadcrumb">
        <Link to="/">Home</Link> / <Link to="/shop">Shop</Link> / {product.name}
      </div>

      <div className="product-details-layout">
        <div className="product-gallery">
  <div className="product-main-image">
    {selectedImage ? (
      <img
        src={selectedImage}
        alt={product.name}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
        }}
      />
    ) : (
      <span>{product.type}</span>
    )}
  </div>

  {product.images?.length > 1 && (
    <div className="product-thumbnails">
      {product.images.map((image, index) => (
        <button
          key={image.image_id || index}
          onClick={() => setSelectedImage(image.image_url)}
          className={
            selectedImage === image.image_url ? 'active' : ''
          }
        >
          <img src={image.image_url} alt={`${product.name} ${index + 1}`} />
        </button>
      ))}
    </div>
  )}
</div>

        <section className="product-info">
          <p className="product-detail-collection">
            {product.collection} Collection
          </p>

          <h1>{product.name}</h1>

          <p className="product-detail-price">₹{product.price}</p>

          <p className="product-detail-description">{product.description}</p>

          <p>
            {outOfStock
              ? "Out of stock"
              : `${product.stock_quantity} available`}
          </p>

          <div className="quantity-control">
            <span>Quantity</span>

            <div>
              <button
                disabled={outOfStock || quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                −
              </button>

              <span>{quantity}</span>

              <button
                disabled={outOfStock || quantity >= product.stock_quantity}
                onClick={() =>
                  setQuantity((q) => Math.min(product.stock_quantity, q + 1))
                }
              >
                +
              </button>
            </div>
          </div>

          <button
            className="add-to-cart-button"
            disabled={outOfStock}
            onClick={() => addToCart(product, quantity)}
          >
            {outOfStock ? "Out of Stock" : "Add to Bag"}
          </button>

          <button
            className="add-to-wishlist-button"
            onClick={() => addToWishlist(product)}
          >
            ♡ Add to Wishlist
          </button>

          <div className="product-extra-info">
            <p>
              <strong>Product type:</strong> {product.type}
            </p>

            <p>
              <strong>Collection:</strong> {product.collection}
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}

export default ProductDetails;
