
const express = require('express')
const crypto = require('crypto')
const pool = require('../config/db')
const razorpay = require('../config/razorpay')
const customerAuth = require('../middleware/customerAuth')

const router = express.Router()

router.use(customerAuth)


// Get the logged-in customer's membership status
router.get('/status', async (req, res) => {
  try {
    const customerId = req.customer.customerId

    const result = await pool.query(
      `SELECT
        subscription_id,
        plan_name,
        amount,
        billing_interval,
        subscription_status,
        started_at,
        expires_at
       FROM subscriptions
       WHERE customer_id = $1
         AND subscription_status = 'active'
         AND (started_at IS NULL OR started_at <= NOW())
         AND (expires_at IS NULL OR expires_at > NOW())
       ORDER BY expires_at DESC NULLS LAST
       LIMIT 1`,
      [customerId]
    )

    res.json({
      isSubscribed: result.rows.length > 0,
      subscription: result.rows[0] || null
    })
  } catch (error) {
    console.error('Membership status error:', error)
    res.status(500).json({
      message: 'Unable to fetch membership status'
    })
  }
})

const PLANS = {
  monthly: {
    name: 'Monthly',
    amount: 99,
    interval: 'monthly',
    days: 30
  },
  yearly: {
    name: 'Yearly',
    amount: 999,
    interval: 'yearly',
    days: 365
  }
}

// Create a subscription payment
router.post('/create', async (req, res) => {
  try {
    const customerId = req.customer.customerId
    const { plan } = req.body

    const selectedPlan = PLANS[plan]

    if (!selectedPlan) {
      return res.status(400).json({
        message: 'Invalid subscription plan'
      })
    }

    const active = await pool.query(
      `SELECT subscription_id
       FROM subscriptions
       WHERE customer_id = $1
         AND subscription_status = 'active'
         AND (expires_at IS NULL OR expires_at > NOW())
       LIMIT 1`,
      [customerId]
    )

    if (active.rows.length > 0) {
      return res.status(400).json({
        message: 'You already have an active membership'
      })
    }

    const pending = await pool.query(
      `SELECT subscription_id
       FROM subscriptions
       WHERE customer_id = $1
         AND subscription_status = 'pending'
       LIMIT 1`,
      [customerId]
    )

    if (pending.rows.length > 0) {
      return res.status(400).json({
        message: 'You already have a pending membership payment'
      })
    }

    const razorpayOrder = await razorpay.orders.create({
      amount: selectedPlan.amount * 100,
      currency: 'INR',
      receipt: `SUB-${customerId}-${Date.now()}`
    })

    const client = await pool.connect()

    try {
      await client.query('BEGIN')

      const subscription = await client.query(
        `INSERT INTO subscriptions
         (customer_id, plan_name, amount, billing_interval,
          subscription_status, gateway_subscription_id)
         VALUES ($1, $2, $3, $4, 'pending', $5)
         RETURNING subscription_id`,
        [
          customerId,
          selectedPlan.name,
          selectedPlan.amount,
          selectedPlan.interval,
          razorpayOrder.id
        ]
      )

      await client.query(
        `INSERT INTO subscription_payments
         (subscription_id, amount, gateway_order_id, payment_status)
         VALUES ($1, $2, $3, 'pending')`,
        [
          subscription.rows[0].subscription_id,
          selectedPlan.amount,
          razorpayOrder.id
        ]
      )

      await client.query('COMMIT')

      res.status(201).json({
        key: process.env.RAZORPAY_KEY_ID,
        razorpayOrderId: razorpayOrder.id,
        amount: selectedPlan.amount * 100,
        currency: 'INR',
        subscriptionId: subscription.rows[0].subscription_id,
        plan: selectedPlan.name
      })
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  } catch (error) {
    console.error('Subscription creation error:', error)
    res.status(500).json({
      message: 'Unable to create membership payment'
    })
  }
})

// Verify subscription payment
router.post('/verify', async (req, res) => {
  try {
    const customerId = req.customer.customerId
    const {
      subscriptionId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    } = req.body

    if (
      !subscriptionId ||
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature
    ) {
      return res.status(400).json({
        message: 'Payment details are incomplete'
      })
    }

    const signature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex')

    const actual = Buffer.from(razorpay_signature, 'hex')
    const expected = Buffer.from(signature, 'hex')

    if (
      actual.length !== expected.length ||
      !crypto.timingSafeEqual(actual, expected)
    ) {
      return res.status(400).json({
        message: 'Invalid payment signature'
      })
    }

    const razorpayPayment = await razorpay.payments.fetch(
      razorpay_payment_id
    )

    if (
      razorpayPayment.order_id !== razorpay_order_id ||
      razorpayPayment.status !== 'captured'
    ) {
      return res.status(400).json({
        message: 'Payment has not been captured'
      })
    }

    const client = await pool.connect()

    try {
      await client.query('BEGIN')

      const result = await client.query(
        `SELECT s.*, sp.subscription_payment_id, sp.amount
         FROM subscriptions s
         JOIN subscription_payments sp
           ON sp.subscription_id = s.subscription_id
         WHERE s.subscription_id = $1
           AND s.customer_id = $2
           AND sp.gateway_order_id = $3
         FOR UPDATE OF s, sp`,
        [subscriptionId, customerId, razorpay_order_id]
      )

      if (result.rows.length === 0) {
        throw new Error('Membership payment record not found')
      }

      const subscription = result.rows[0]

      if (subscription.subscription_status === 'active') {
        await client.query('COMMIT')
        return res.json({
          message: 'Membership already activated',
          subscriptionStatus: 'active'
        })
      }

      if (
        Number(razorpayPayment.amount) !==
        Math.round(Number(subscription.amount) * 100)
      ) {
        throw new Error('Payment amount mismatch')
      }

      const startDate = new Date()
      const expiryDate = new Date(startDate)

      if (subscription.billing_interval === 'monthly') {
        expiryDate.setMonth(expiryDate.getMonth() + 1)
      } else {
        expiryDate.setFullYear(expiryDate.getFullYear() + 1)
      }

      await client.query(
        `UPDATE subscription_payments
         SET payment_status = 'paid',
             gateway_payment_id = $1,
             paid_at = NOW()
         WHERE subscription_payment_id = $2`,
        [razorpay_payment_id, subscription.subscription_payment_id]
      )

      await client.query(
        `UPDATE subscriptions
         SET subscription_status = 'active',
             started_at = NOW(),
             expires_at = $1
         WHERE subscription_id = $2`,
        [expiryDate, subscriptionId]
      )

      await client.query('COMMIT')

      res.json({
        message: 'Membership activated successfully',
        subscriptionStatus: 'active',
        expiresAt: expiryDate
      })
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  } catch (error) {
    console.error('Subscription verification error:', error)
    res.status(500).json({
      message: 'Unable to verify membership payment'
    })
  }
})

module.exports = router
