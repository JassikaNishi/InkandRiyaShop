
import { Link } from 'react-router-dom'
import { useCart } from '../../../context/CartContext'
import './Wishlist.css'

function Wishlist() {
  const {
    wishlistItems,
    removeFromWishlist,
    addToCart,
  } = useCart()

  return (
    <main className="wishlist-page">
      <p className="wishlist-eyebrow">SAVED WITH LOVE</p>
      <h1>My Wishlist</h1>

      {wishlistItems.length === 0 ? (
        <div className="wishlist-empty">
          <h2>Your wishlist is waiting.</h2>
          <p>Save the little things you love, all in one place.</p>
          <Link to="/shop">Explore the shop</Link>
        </div>
      ) : (
        <div className="wishlist-grid">
          {wishlistItems.map((product) => (
            <article className="wishlist-card" key={product.id}>
              <div className="wishlist-image">
                {product.type}
              </div>

              <p className="wishlist-collection">
                {product.collection} Collection
              </p>

              <h3>{product.name}</h3>
              <p>₹{product.price}</p>

              <button
                onClick={() => {
                  addToCart(product, 1)
                  removeFromWishlist(product.id)
                }}
              >
                Move to Bag
              </button>

              <button
                className="wishlist-remove"
                onClick={() => removeFromWishlist(product.id)}
              >
                Remove
              </button>
            </article>
          ))}
        </div>
      )}
    </main>
  )
}

export default Wishlist
