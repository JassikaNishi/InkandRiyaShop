
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import './Orders.css'

const API = 'http://localhost:5000/api'

function Orders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [cancellingId, setCancellingId] = useState(null)

  const fetchOrders = async () => {
    setLoading(true)
    setError('')

    try {
      const response = await fetch(`${API}/orders`, {
        method: 'GET',
        credentials: 'include'
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to fetch your orders.')
      }

      setOrders(data.orders || [])
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchOrders()
  }, [])

  const cancelOrder = async (order) => {
    const confirmed = window.confirm(
      `Are you sure you want to cancel order ${order.order_number}?`
    )

    if (!confirmed) return

    setCancellingId(order.order_id)
    setMessage('')
    setError('')

    try {
      const response = await fetch(
        `${API}/orders/${order.order_id}/cancel`,
        {
          method: 'PATCH',
          credentials: 'include'
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to cancel your order.')
      }

      setMessage(data.message || 'Your order has been cancelled.')
      await fetchOrders()
    } catch (err) {
      setError(err.message || 'Unable to cancel your order.')
    } finally {
      setCancellingId(null)
    }
  }

  return (
    <main className="orders-page">
      <p className="orders-eyebrow">YOUR PURCHASE HISTORY</p>
      <h1>My Orders</h1>

      {message && (
        <p className="orders-message">{message}</p>
      )}

      {loading ? (
        <div className="orders-empty">
          <p>Loading your orders...</p>
        </div>
      ) : error ? (
        <div className="orders-empty">
          <h2>Unable to load orders.</h2>
          <p>{error}</p>
          <button onClick={fetchOrders}>Try Again</button>
        </div>
      ) : orders.length === 0 ? (
        <div className="orders-empty">
          <h2>No orders just yet.</h2>
          <p>Your future favourites will find their way here.</p>
          <Link to="/shop">Start exploring</Link>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map((order) => (
            <article className="order-card" key={order.order_id}>
              <h3>Order #{order.order_number}</h3>

              <p>
                {new Date(order.created_at).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric'
                })}
              </p>

              <div className="order-items">
                {order.items.map((item, index) => (
                  <p key={index}>
                    {item.product_name} × {item.quantity}
                    {' — '}₹{Number(item.subtotal).toFixed(2)}
                  </p>
                ))}
              </div>

              <p>
                Total: ₹{Number(order.total_amount).toFixed(2)}
              </p>

              <p>
                Payment: {order.payment_status}
              </p>

              <p>
                Order Status: {order.order_status}
              </p>

              {order.order_status === 'pending' &&
                order.payment_status === 'pending' && (
                  <button
                    className="cancel-order-button"
                    onClick={() => cancelOrder(order)}
                    disabled={cancellingId === order.order_id}
                  >
                    {cancellingId === order.order_id
                      ? 'Cancelling...'
                      : 'Cancel Order'}
                  </button>
                )}
            </article>
          ))}
        </div>
      )}
    </main>
  )
}

export default Orders
