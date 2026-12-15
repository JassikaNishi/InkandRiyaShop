
const express = require('express')
const pool = require('../config/db')
const customerAuth = require('../middleware/customerAuth')

const router = express.Router()

router.use(customerAuth)

// Get logged-in customer's orders
router.get('/', async (req, res) => {
  try {
    const customerId = req.customer.customerId

    const orders = await pool.query(
      `SELECT
         o.order_id,
         o.order_number,
         o.total_amount,
         o.order_status,
         o.payment_status,
         o.created_at,
         COALESCE(
           json_agg(
             json_build_object(
               'product_name', oi.product_name,
               'quantity', oi.quantity,
               'unit_price', oi.unit_price,
               'subtotal', oi.subtotal
             )
           ) FILTER (WHERE oi.order_item_id IS NOT NULL),
           '[]'
         ) AS items
       FROM orders o
       LEFT JOIN order_items oi ON oi.order_id = o.order_id
       WHERE o.customer_id = $1
       GROUP BY o.order_id
       ORDER BY o.created_at DESC`,
      [customerId]
    )

    res.json({ orders: orders.rows })
  } catch (error) {
    console.error('Customer orders error:', error)
    res.status(500).json({ message: 'Unable to fetch orders' })
  }
})


// Customer cancellation of an unpaid order
router.patch("/:orderId/cancel", async (req, res) => {
  const client = await pool.connect();

  try {
    const customerId = req.customer.customerId;
    const orderId = Number(req.params.orderId);

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json({ message: "Invalid order ID" });
    }

    await client.query("BEGIN");

    const result = await client.query(
      `SELECT order_id, order_status, payment_status
       FROM orders
       WHERE order_id = $1 AND customer_id = $2
       FOR UPDATE`,
      [orderId, customerId]
    );

    if (!result.rows.length) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Order not found" });
    }

    const order = result.rows[0];

    if (
      order.order_status !== "pending" ||
      !["pending", "failed"].includes(order.payment_status)
    ) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        message: "This order is no longer eligible for cancellation",
      });
    }

    await client.query(
      `UPDATE orders
       SET order_status = 'cancelled',
           updated_at = NOW()
       WHERE order_id = $1`,
      [orderId]
    );

    await client.query("COMMIT");

    res.json({
      message: "Order cancelled successfully",
      orderStatus: "cancelled",
      paymentStatus: order.payment_status,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Customer order cancellation error:", error);
    res.status(500).json({ message: "Unable to cancel order" });
  } finally {
    client.release();
  }
});


// Cancel an unpaid order belonging to the logged-in customer
router.patch("/:orderId/cancel", async (req, res) => {
  const client = await pool.connect();

  try {
    const orderId = Number(req.params.orderId);
    const customerId = req.customer.customerId;

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json({ message: "Invalid order ID" });
    }

    await client.query("BEGIN");

    const result = await client.query(
      `SELECT order_id, order_status, payment_status
       FROM orders
       WHERE order_id = $1 AND customer_id = $2
       FOR UPDATE`,
      [orderId, customerId]
    );

    if (!result.rows.length) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Order not found" });
    }

    const order = result.rows[0];

    if (
      order.order_status !== "pending" ||
      order.payment_status !== "pending"
    ) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        message: "This order is no longer eligible for cancellation.",
      });
    }

    await client.query(
      `UPDATE orders
       SET order_status = 'cancelled',
           updated_at = NOW()
       WHERE order_id = $1`,
      [orderId]
    );

    await client.query("COMMIT");

    res.json({
      message: "Your order has been cancelled successfully.",
      orderStatus: "cancelled",
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Customer cancellation error:", error);
    res.status(500).json({ message: "Unable to cancel order." });
  } finally {
    client.release();
  }
});

module.exports = router
