
const express = require('express')
const pool = require('../config/db')
const customerAuth = require('../middleware/customerAuth')

const router = express.Router()
const razorpay = require('../config/razorpay')
const crypto = require('crypto')

router.use(customerAuth)

// Create order from the logged-in customer's cart
router.post('/', async (req, res) => {
  const client = await pool.connect()

  try {
    const customerId = req.customer.customerId
    const { addressId } = req.body

    if (!Number.isInteger(Number(addressId)) || Number(addressId) <= 0) {
      return res.status(400).json({ message: 'Please select a valid delivery address' })
    }

    await client.query('BEGIN')

    // Confirm the address belongs to this customer
    const address = await client.query(
      `SELECT address_id
       FROM customer_addresses
       WHERE address_id = $1 AND customer_id = $2`,
      [addressId, customerId]
    )

    if (address.rows.length === 0) {
      await client.query('ROLLBACK')
      return res.status(400).json({ message: 'Invalid delivery address' })
    }

    // Get cart items and current product prices from the database
    const cart = await client.query(
      `SELECT ci.product_id, ci.quantity, p.name, p.price, p.stock_quantity
       FROM carts c
       JOIN cart_items ci ON ci.cart_id = c.cart_id
       JOIN products p ON p.product_id = ci.product_id
       WHERE c.customer_id = $1 AND p.is_active = TRUE
       FOR UPDATE OF p`,
      [customerId]
    )

    if (cart.rows.length === 0) {
      await client.query('ROLLBACK')
      return res.status(400).json({ message: 'Your cart is empty' })
    }

    for (const item of cart.rows) {
      if (item.quantity > item.stock_quantity) {
        await client.query('ROLLBACK')
        return res.status(400).json({
          message: `Insufficient stock for ${item.name}`
        })
      }
    }

    const totalAmount = cart.rows.reduce(
      (total, item) => total + Number(item.price) * item.quantity,
      0
    )

    const orderNumber = `IR-${Date.now()}-${customerId}`

    const orderResult = await client.query(
      `INSERT INTO orders
       (customer_id, address_id, order_number, total_amount, order_status, payment_status)
       VALUES ($1, $2, $3, $4, 'pending', 'pending')
       RETURNING order_id, order_number, total_amount, order_status, payment_status`,
      [customerId, addressId, orderNumber, totalAmount]
    )

    const order = orderResult.rows[0]

    for (const item of cart.rows) {
      const subtotal = Number(item.price) * item.quantity

      await client.query(
        `INSERT INTO order_items
         (order_id, product_id, product_name, quantity, unit_price, subtotal)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          order.order_id,
          item.product_id,
          item.name,
          item.quantity,
          item.price,
          subtotal
        ]
      )
    }

    await client.query('COMMIT')

    res.status(201).json({
      message: 'Order created. Complete payment to confirm it.',
      order
    })
  } catch (error) {
    await client.query('ROLLBACK')
    console.error('Order creation error:', error)
    res.status(500).json({ message: 'Unable to create order' })
  } finally {
    client.release()
  }
})



// Create Razorpay payment order
router.post('/:orderId/payment', async (req, res) => {
  try {
    const customerId = req.customer.customerId
    const { orderId } = req.params

    const result = await pool.query(
      `SELECT order_id, order_number, total_amount,
              order_status, payment_status
       FROM orders
       WHERE order_id = $1 AND customer_id = $2`,
      [orderId, customerId]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Order not found' })
    }

    const order = result.rows[0]

    if (order.payment_status !== 'pending' ||
        order.order_status !== 'pending') {
      return res.status(400).json({
        message: 'This order is not available for payment'
      })
    }

    // Reuse an existing pending Razorpay payment order if available
    const existing = await pool.query(
      `SELECT gateway_order_id
       FROM payments
       WHERE order_id = $1
         AND payment_gateway = 'Razorpay'
         AND payment_status = 'pending'
         AND gateway_order_id IS NOT NULL
       ORDER BY created_at DESC
       LIMIT 1`,
      [orderId]
    )

    if (existing.rows.length > 0) {
      return res.json({
        message: 'Payment order already created',
        key: process.env.RAZORPAY_KEY_ID,
        razorpayOrderId: existing.rows[0].gateway_order_id,
        amount: Math.round(Number(order.total_amount) * 100),
        currency: 'INR',
        orderId: order.order_id
      })
    }

    const amount = Math.round(Number(order.total_amount) * 100)

    const razorpayOrder = await razorpay.orders.create({
      amount,
      currency: 'INR',
      receipt: order.order_number,
      notes: {
        order_id: String(order.order_id),
        customer_id: String(customerId)
      }
    })

    await pool.query(
      `INSERT INTO payments
       (order_id, payment_method, payment_gateway,
        gateway_order_id, amount, payment_status)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        order.order_id,
        'online',
        'Razorpay',
        razorpayOrder.id,
        order.total_amount,
        'pending'
      ]
    )

    res.status(201).json({
      message: 'Razorpay payment order created',
      key: process.env.RAZORPAY_KEY_ID,
      razorpayOrderId: razorpayOrder.id,
      amount,
      currency: 'INR',
      orderId: order.order_id
    })

  } catch (error) {
    console.error('Razorpay order creation error:', error)
    res.status(500).json({
      message: 'Unable to create payment order'
    })
  }
})


// Record a failed Razorpay payment attempt
router.post('/:orderId/payment-failed', async (req, res) => {
  try {
    const customerId = req.customer.customerId
    const { orderId } = req.params
    const { razorpay_order_id, razorpay_payment_id } = req.body

    if (!razorpay_order_id || !razorpay_payment_id) {
      return res.status(400).json({
        message: 'Payment details are incomplete'
      })
    }

    // Confirm that this payment belongs to this customer's order
    const result = await pool.query(
      `SELECT p.payment_id, p.payment_status
       FROM payments p
       JOIN orders o ON o.order_id = p.order_id
       WHERE p.order_id = $1
         AND o.customer_id = $2
         AND p.gateway_order_id = $3
         AND p.payment_gateway = 'Razorpay'`,
      [orderId, customerId, razorpay_order_id]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: 'Payment record not found'
      })
    }

    // Confirm the actual payment status with Razorpay
    const razorpayPayment = await razorpay.payments.fetch(
      razorpay_payment_id
    )

    if (
      razorpayPayment.order_id !== razorpay_order_id ||
      razorpayPayment.status !== 'failed'
    ) {
      return res.status(400).json({
        message: 'Razorpay has not confirmed this failed payment'
      })
    }

    await pool.query(
      `UPDATE payments
       SET payment_status = 'failed',
           gateway_payment_id = $1,
           payment_method = COALESCE($2, payment_method)
       WHERE payment_id = $3
         AND payment_status = 'pending'`,
      [
        razorpay_payment_id,
        razorpayPayment.method || null,
        result.rows[0].payment_id
      ]
    )

    // Keep the order pending so the customer can retry payment.
    res.json({
      message: 'Failed payment recorded',
      paymentStatus: 'failed',
      orderStatus: 'pending'
    })

  } catch (error) {
    console.error('Failed payment recording error:', error)
    res.status(500).json({
      message: 'Unable to record failed payment'
    })
  }
})


router.post('/:orderId/verify-payment', async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body
  const { orderId } = req.params
  const customerId = req.customer.customerId

  let client
  let transactionStarted = false

  try {
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ message: 'Payment details are incomplete' })
    }

    // Find this customer's pending payment
    const paymentResult = await pool.query(
      `SELECT p.*, o.order_status, o.payment_status AS order_payment_status
       FROM payments p
       JOIN orders o ON o.order_id = p.order_id
       WHERE p.order_id = $1
         AND o.customer_id = $2
         AND p.gateway_order_id = $3
         AND p.payment_gateway = 'Razorpay'`,
      [orderId, customerId, razorpay_order_id]
    )

    if (paymentResult.rows.length === 0) {
      return res.status(404).json({ message: 'Payment record not found' })
    }

    const payment = paymentResult.rows[0]

    // Verify Razorpay signature
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex')

    const signatureBuffer = Buffer.from(razorpay_signature, 'hex')
    const expectedBuffer = Buffer.from(expectedSignature, 'hex')

    if (
      signatureBuffer.length !== expectedBuffer.length ||
      !crypto.timingSafeEqual(signatureBuffer, expectedBuffer)
    ) {
      return res.status(400).json({ message: 'Invalid payment signature' })
    }

    // Confirm payment details directly with Razorpay
    const razorpayPayment = await razorpay.payments.fetch(razorpay_payment_id)

    if (
      razorpayPayment.order_id !== razorpay_order_id ||
      razorpayPayment.status !== 'captured' ||
      Number(razorpayPayment.amount) !==
        Math.round(Number(payment.amount) * 100)
    ) {
      return res.status(400).json({ message: 'Payment is not successfully captured' })
    }

    client = await pool.connect()
    await client.query('BEGIN')
    transactionStarted = true

    // Lock order and payment records to prevent duplicate processing
    const lockedOrder = await client.query(
      `SELECT * FROM orders
       WHERE order_id = $1 AND customer_id = $2
       FOR UPDATE`,
      [orderId, customerId]
    )

    const lockedPayment = await client.query(
      `SELECT * FROM payments
       WHERE order_id = $1 AND gateway_order_id = $2
       FOR UPDATE`,
      [orderId, razorpay_order_id]
    )

    if (!lockedOrder.rows.length || !lockedPayment.rows.length) {
      throw new Error('Order or payment record not found')
    }

    if (lockedPayment.rows[0].payment_status === 'paid') {
      await client.query('COMMIT')
      transactionStarted = false
      return res.json({ message: 'Payment was already verified', orderId })
    }

    if (
  lockedOrder.rows[0].order_status !== 'pending' ||
  lockedOrder.rows[0].payment_status !== 'pending' ||
  lockedPayment.rows[0].payment_status !== 'pending'
) {
      throw new Error('Order is not awaiting payment')
    }

    // Lock products and verify stock before deducting it
    const items = await client.query(
      `SELECT oi.product_id, oi.quantity, oi.product_name,
              p.stock_quantity
       FROM order_items oi
       JOIN products p ON p.product_id = oi.product_id
       WHERE oi.order_id = $1
       FOR UPDATE OF p`,
      [orderId]
    )

    if (items.rows.length === 0) {
      throw new Error('No valid products found for this order')
    }

    for (const item of items.rows) {
      if (item.quantity > item.stock_quantity) {
        throw new Error(`Insufficient stock for ${item.product_name}`)
      }
    }

    for (const item of items.rows) {
      await client.query(
        `UPDATE products
         SET stock_quantity = stock_quantity - $1
         WHERE product_id = $2`,
        [item.quantity, item.product_id]
      )

      await client.query(
        `INSERT INTO inventory_movements
         (product_id, movement_type, quantity, reason)
         VALUES ($1, $2, $3, $4)`,
        [
          item.product_id,
          'sale',
          item.quantity,
          `Order ${orderId} payment confirmed`
        ]
      )
    }

    await client.query(
      `UPDATE payments
       SET payment_status = 'paid',
           gateway_payment_id = $1,
           payment_method = $2,
           paid_at = NOW()
       WHERE order_id = $3 AND gateway_order_id = $4`,
      [razorpay_payment_id, razorpayPayment.method, orderId, razorpay_order_id]
    )

    await client.query(
      `UPDATE orders
       SET payment_status = 'paid',
           order_status = 'confirmed',
           updated_at = NOW()
       WHERE order_id = $1`,
      [orderId]
    )
    // Clear the customer's cart after successful payment
await client.query(
  `DELETE FROM cart_items
   WHERE cart_id IN (
     SELECT cart_id
     FROM carts
     WHERE customer_id = $1
   )`,
  [customerId]
)

    await client.query('COMMIT')
    transactionStarted = false

    res.json({
      message: 'Payment verified successfully',
      orderId,
      paymentStatus: 'paid',
      orderStatus: 'confirmed'
    })

  } catch (error) {
    if (client && transactionStarted) {
      await client.query('ROLLBACK')
    }

    console.error('Payment verification error:', error)
    res.status(500).json({ message: 'Unable to verify payment' })
  } finally {
    if (client) client.release()
  }
})


module.exports = router
