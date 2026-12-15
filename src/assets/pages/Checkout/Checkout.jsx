
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useCart } from '../../../context/CartContext'
import './Checkout.css'

const API = 'http://localhost:5000/api'

function Checkout() {
  const { cartItems, cartTotal, refreshCart } = useCart()

  const [paymentMethod, setPaymentMethod] = useState('UPI')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [paymentSuccess, setPaymentSuccess] = useState(false)

  const [customer, setCustomer] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
  })

  const updateCustomer = (e) => {
    setCustomer({
      ...customer,
      [e.target.name]: e.target.value,
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    try {
      if (!window.Razorpay) {
        throw new Error('Payment gateway could not load. Please refresh the page.')
      }

      // 1. Save delivery address
      const addressResponse = await fetch(`${API}/addresses`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          address_line1: customer.address,
          city: customer.city,
          state: customer.state,
          pincode: customer.pincode,
          phone_number: customer.phone.trim()
        }),
      })

      const addressData = await addressResponse.json()

      if (!addressResponse.ok) {
        throw new Error(addressData.message || 'Unable to save address')
      }

      let addressId =
        addressData.address_id ||
        addressData.address?.address_id ||
        addressData.addressId

      if (!addressId) {
        const savedResponse = await fetch(`${API}/addresses`, {
          credentials: 'include',
        })

        const savedData = await savedResponse.json()

        const addresses = Array.isArray(savedData)
          ? savedData
          : savedData.addresses || []

        const savedAddress = addresses.find(
          (item) =>
            item.address_line1 === customer.address &&
            item.pincode === customer.pincode
        )

        addressId = savedAddress?.address_id
      }

      if (!addressId) {
        throw new Error('Address saved, but its ID could not be retrieved.')
      }

      // 2. Create order
      const orderResponse = await fetch(`${API}/orders`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ addressId }),
      })

      const orderData = await orderResponse.json()

      if (!orderResponse.ok) {
        throw new Error(orderData.message || 'Unable to create order')
      }

      const orderId = orderData.order.order_id

      // 3. Create Razorpay payment order
      const paymentResponse = await fetch(
        `${API}/orders/${orderId}/payment`,
        {
          method: 'POST',
          credentials: 'include',
        }
      )

      const paymentData = await paymentResponse.json()

      if (!paymentResponse.ok) {
        throw new Error(paymentData.message || 'Unable to start payment')
      }

      // 4. Open Razorpay Checkout
      const options = {
        key: paymentData.key,
        amount: paymentData.amount,
        currency: paymentData.currency,
        name: 'InkAndRiyaShop',
        description: `Order ${orderData.order.order_number}`,
        order_id: paymentData.razorpayOrderId,

        prefill: {
          name: customer.name,
          email: customer.email,
          contact: customer.phone,
        },

        theme: {
          color: '#596b55',
        },

        handler: async function (response) {
          setLoading(true)

          try {
            // 5. Verify successful payment
            const verifyResponse = await fetch(
              `${API}/orders/${orderId}/verify-payment`,
              {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(response),
              }
            )

            const verifyData = await verifyResponse.json()

            if (!verifyResponse.ok) {
              setMessage(
                'Payment was submitted, but confirmation is pending. Please contact us before trying again.'
              )
              return
            }

            await refreshCart()

            setPaymentSuccess(true)
            setMessage('Payment successful! Your order is confirmed.')
          } catch {
            setMessage(
              'Payment was submitted, but confirmation is pending. Please contact us before trying again.'
            )
          } finally {
            setLoading(false)
          }
        },

        modal: {
          ondismiss: function () {
            setMessage('Payment window closed. Your order is still pending.')
            setLoading(false)
          },
        },
      }

      const razorpay = new window.Razorpay(options)

      // 6. Record genuine payment failures
      razorpay.on('payment.failed', async function (response) {
        setMessage(
          'Payment failed. Recording the failed attempt...'
        )

        try {
          const failureResponse = await fetch(
            `${API}/orders/${orderId}/payment-failed`,
            {
              method: 'POST',
              credentials: 'include',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_order_id: paymentData.razorpayOrderId,
                razorpay_payment_id:
                  response.error?.metadata?.payment_id,
              }),
            }
          )

          const failureData = await failureResponse.json()

          if (!failureResponse.ok) {
            throw new Error(failureData.message || 'Unable to record payment failure')
          }

          setMessage(
            'Payment failed. Your order is saved, and you can try again.'
          )
        } catch (error) {
          console.error('Payment failure recording error:', error)
          setMessage(
            'Payment failed. Your order remains pending. Please try again.'
          )
        } finally {
          setLoading(false)
        }
      })

      razorpay.open()
    } catch (error) {
      setMessage(error.message || 'Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  if (cartItems.length === 0 && !paymentSuccess) {
    return (
      <main className="checkout-page">
        <h1>Your bag is empty.</h1>
        <Link to="/shop">Continue shopping</Link>
      </main>
    )
  }

  if (paymentSuccess) {
    return (
      <main className="checkout-page">
        <h1>Thank you for your order!</h1>
        <p>{message}</p>
        <Link to="/orders">View your orders</Link>
      </main>
    )
  }

  return (
    <main className="checkout-page">
      <p className="checkout-eyebrow">INKANDRIYA CHECKOUT</p>
      <h1>Almost yours.</h1>

      <form className="checkout-layout" onSubmit={handleSubmit}>
        <section className="checkout-form-section">
          <h2>Contact Information</h2>

          <input
            name="name"
            placeholder="Full Name"
            value={customer.name}
            onChange={updateCustomer}
            required
          />

          <input
            type="email"
            name="email"
            placeholder="Email Address"
            value={customer.email}
            onChange={updateCustomer}
            required
          />

         <input
  type="tel"
  name="phone"
  placeholder="10-digit Phone Number"
  value={customer.phone}
  onChange={updateCustomer}
  required
  maxLength={10}
  minLength={10}
  pattern="[0-9]{10}"
/>

          <h2>Delivery Address</h2>

          <textarea
            name="address"
            placeholder="House number, street and area"
            value={customer.address}
            onChange={updateCustomer}
            required
          />

          <div className="checkout-input-row">
            <input
              name="city"
              placeholder="City"
              value={customer.city}
              onChange={updateCustomer}
              required
            />

            <input
              name="state"
              placeholder="State"
              value={customer.state}
              onChange={updateCustomer}
              required
            />
          </div>

          <input
            name="pincode"
            placeholder="PIN Code"
            value={customer.pincode}
            onChange={updateCustomer}
            required
            maxLength={6}
            pattern="[0-9]{6}"
          />

          <h2>Payment Method</h2>

          <label className="payment-option">
            <input
              type="radio"
              name="payment"
              value="UPI"
              checked={paymentMethod === 'UPI'}
              onChange={(e) => setPaymentMethod(e.target.value)}
            />
            UPI
          </label>

          <label className="payment-option">
            <input
              type="radio"
              name="payment"
              value="Card"
              checked={paymentMethod === 'Card'}
              onChange={(e) => setPaymentMethod(e.target.value)}
            />
            Credit / Debit Card
          </label>

          {message && <p role="alert">{message}</p>}

          <button
            type="submit"
            className="place-order-button"
            disabled={loading}
          >
            {loading ? 'Please wait...' : 'Continue to Payment'}
          </button>
        </section>

        <aside className="checkout-summary">
          <h2>Your Order</h2>

          {cartItems.map((item) => (
            <div className="checkout-item" key={item.id}>
              <span>{item.name} × {item.quantity}</span>
              <span>₹{item.price * item.quantity}</span>
            </div>
          ))}

          <div className="checkout-total">
            <strong>Subtotal</strong>
            <strong>₹{cartTotal}</strong>
          </div>

          <p>Shipping charges will be calculated before payment.</p>
        </aside>
      </form>
    </main>
  )
}

export default Checkout
