
import { Link } from 'react-router-dom'
import { useCart } from '../../../context/CartContext'
import './Cart.css'

function Cart() {
  const { cartItems, updateQuantity, removeFromCart, cartTotal } = useCart()

  if (cartItems.length === 0) {
    return (
      <main className="cart-page">
        <p className="cart-eyebrow">YOUR SHOPPING BAG</p>
        <h1>Your bag is waiting.</h1>
        <p>You haven't added anything to your bag yet.</p>
        <Link to="/shop" className="continue-shopping">
          Explore the shop
        </Link>
      </main>
    )
  }

  return (
    <main className="cart-page">
      <p className="cart-eyebrow">YOUR SHOPPING BAG</p>
      <h1>Your Bag</h1>

      <div className="cart-layout">
        <section className="cart-items">
          {cartItems.map((item) => (
            <article className="cart-item" key={item.id}>
              <div className="cart-item-image">
                {item.type}
              </div>

              <div className="cart-item-details">
                <h3>{item.name}</h3>
                <p>{item.collection} Collection</p>
                <p>₹{item.price}</p>

                <div className="cart-quantity">
                  <button
                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                  >
                    −
                  </button>
                  <span>{item.quantity}</span>
                  <button
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                  >
                    +
                  </button>
                </div>

                <button
                  className="remove-item"
                  onClick={() => removeFromCart(item.id)}
                >
                  Remove
                </button>
              </div>

              <p className="cart-item-total">
                ₹{item.price * item.quantity}
              </p>
            </article>
          ))}
        </section>

        <aside className="cart-summary">
          <h2>Order Summary</h2>
          <div>
            <span>Subtotal</span>
            <span>₹{cartTotal}</span>
          </div>
          <div>
            <span>Shipping</span>
            <span>Calculated at checkout</span>
          </div>
          <div className="cart-grand-total">
            <strong>Total</strong>
            <strong>₹{cartTotal}</strong>
          </div>

          <Link to="/checkout" className="checkout-button">
            Proceed to Checkout
          </Link>
        </aside>
      </div>
    </main>
  )
}

export default Cart
