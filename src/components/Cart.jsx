
import './Cart.css'

function Cart({ cart, setCart, onClose }) {
  const updateQuantity = (id, change) => {
    setCart(current =>
      current
        .map(item =>
          item.id === id
            ? { ...item, quantity: item.quantity + change }
            : item
        )
        .filter(item => item.quantity > 0)
    )
  }

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  )

  return (
    <div className="cart-overlay">
      <div className="cart-panel">
        <div className="cart-header">
          <h2>Your Shopping Bag</h2>
          <button onClick={onClose}>✕</button>
        </div>

        {cart.length === 0 ? (
          <div className="empty-cart">
            <p>Your bag is waiting for a little story.</p>
            <button onClick={onClose}>Continue shopping</button>
          </div>
        ) : (
          <>
            <div className="cart-items">
              {cart.map(item => (
                <div className="cart-item" key={item.id}>
                  <div>
                    <h3>{item.name}</h3>
                    <p>₹{item.price}</p>
                  </div>

                  <div className="quantity-controls">
                    <button onClick={() => updateQuantity(item.id, -1)}>
                      −
                    </button>
                    <span>{item.quantity}</span>
                    <button onClick={() => updateQuantity(item.id, 1)}>
                      +
                    </button>
                  </div>

                  <button
                    className="remove-item"
                    onClick={() =>
                      setCart(current =>
                        current.filter(product => product.id !== item.id)
                      )
                    }
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            <div className="cart-total">
              <span>Subtotal</span>
              <strong>₹{total.toFixed(2)}</strong>
            </div>

            <p className="cart-note">
              Shipping and applicable taxes will be calculated at checkout.
            </p>

            <button className="checkout-btn">
              Proceed to checkout →
            </button>
          </>
        )}
      </div>
    </div>
  )
}

export default Cart
