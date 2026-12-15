const express = require("express");
const pool = require("../config/db");
const adminAuth = require("../middleware/adminAuth");
const razorpay = require("../config/razorpay");

const router = express.Router();

router.use(adminAuth);

// Get all customer orders
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        o.order_id,
        o.order_number,
        o.total_amount,
        o.order_status,
        o.payment_status,
        o.created_at,

        c.full_name AS customer_name,
        c.email AS customer_email,

        CASE
          WHEN a.address_id IS NOT NULL THEN
            json_build_object(
              'address_line1', a.address_line1,
              'address_line2', a.address_line2,
              'phone_number', a.phone_number,
              'city', a.city,
              'state', a.state,
              'pincode', a.pincode,
              'country', a.country
            )
          ELSE NULL
        END AS delivery_address,

        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'product_name', oi.product_name,
                'quantity', oi.quantity,
                'unit_price', oi.unit_price,
                'subtotal', oi.subtotal
              )
            )
            FROM order_items oi
            WHERE oi.order_id = o.order_id
          ),
          '[]'::json
        ) AS items,

        (
          SELECT json_build_object(
            'payment_method', p.payment_method,
            'payment_gateway', p.payment_gateway,
            'gateway_payment_id', p.gateway_payment_id,
           'payment_status', p.payment_status,
'refund_status', p.refund_status,
'gateway_refund_id', p.gateway_refund_id,
'paid_at', p.paid_at
          )
          FROM payments p
          WHERE p.order_id = o.order_id
          ORDER BY p.created_at DESC
          LIMIT 1
        ) AS payment_details

      FROM orders o
      JOIN customers c ON c.customer_id = o.customer_id
      LEFT JOIN customer_addresses a ON a.address_id = o.address_id
      ORDER BY o.created_at DESC
    `);

    res.json({ orders: result.rows });
  } catch (error) {
    console.error("Admin orders fetch error:", error);
    res.status(500).json({ message: "Unable to fetch orders" });
  }
});

// Get details of one order
router.get("/:orderId", async (req, res) => {
  try {
    const { orderId } = req.params;

    if (!Number.isInteger(Number(orderId)) || Number(orderId) <= 0) {
      return res.status(400).json({ message: "Invalid order ID" });
    }

    const result = await pool.query(
      `
      SELECT
        o.order_id,
        o.order_number,
        o.total_amount,
        o.order_status,
        o.payment_status,
        o.created_at,
        c.full_name AS customer_name,
        c.email AS customer_email,

        CASE
          WHEN a.address_id IS NOT NULL THEN
            json_build_object(
              'address_line1', a.address_line1,
              'address_line2', a.address_line2,
              'phone_number', a.phone_number,
              'city', a.city,
              'state', a.state,
              'pincode', a.pincode,
              'country', a.country
            )
          ELSE NULL
        END AS delivery_address,

        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'product_name', oi.product_name,
                'quantity', oi.quantity,
                'unit_price', oi.unit_price,
                'subtotal', oi.subtotal
              )
            )
            FROM order_items oi
            WHERE oi.order_id = o.order_id
          ),
          '[]'::json
        ) AS items

      FROM orders o
      JOIN customers c ON c.customer_id = o.customer_id
      LEFT JOIN customer_addresses a ON a.address_id = o.address_id
      WHERE o.order_id = $1
      `,
      [orderId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Order not found" });
    }

    res.json({ order: result.rows[0] });
  } catch (error) {
    console.error("Admin order details error:", error);
    res.status(500).json({ message: "Unable to fetch order details" });
  }
});

// Refund a paid order and cancel it only after Razorpay processes the refund
router.post("/:orderId/refund", async (req, res) => {
  const client = await pool.connect();
  let payment;

  try {
    const orderId = Number(req.params.orderId);

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json({ message: "Invalid order ID" });
    }

    await client.query("BEGIN");

    const orderResult = await client.query(
      `SELECT order_id, order_status, payment_status
       FROM orders
       WHERE order_id = $1
       FOR UPDATE`,
      [orderId],
    );

    if (!orderResult.rows.length) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Order not found" });
    }

    const order = orderResult.rows[0];

    if (
      !["confirmed", "processing"].includes(order.order_status) ||
      order.payment_status !== "paid"
    ) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        message: "Only confirmed or processing paid orders can be refunded.",
      });
    }

    const paymentResult = await client.query(
      `SELECT *
       FROM payments
       WHERE order_id = $1
         AND payment_status = 'paid'
         AND gateway_payment_id IS NOT NULL
       ORDER BY paid_at DESC
       LIMIT 1
       FOR UPDATE`,
      [orderId],
    );

    if (!paymentResult.rows.length) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        message: "No eligible paid Razorpay payment was found.",
      });
    }

    payment = paymentResult.rows[0];

  if (
  payment.refund_status &&
  payment.refund_status !== "failed"
) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        message: "A refund has already been initiated for this payment.",
      });
    }

    await client.query(
      `UPDATE payments
       SET refund_status = 'processing'
       WHERE payment_id = $1`,
      [payment.payment_id],
    );

    await client.query("COMMIT");

    // Request a full refund from Razorpay
    const refund = await razorpay.payments.refund(payment.gateway_payment_id, {
      amount: Math.round(Number(payment.amount) * 100),
    });

    await pool.query(
      `UPDATE payments
       SET gateway_refund_id = $1,
           refund_status = $2,
           payment_status = CASE WHEN $2 = 'processed'
                                 THEN 'refunded'
                                 ELSE payment_status END,
           refunded_at = CASE WHEN $2 = 'processed'
                              THEN NOW()
                              ELSE refunded_at END
       WHERE payment_id = $3`,
      [refund.id, refund.status, payment.payment_id],
    );

    if (refund.status === "processed") {
      await pool.query(
        `UPDATE orders
         SET order_status = 'cancelled',
             payment_status = 'refunded',
             updated_at = NOW()
         WHERE order_id = $1`,
        [orderId],
      );
    }

    res.json({
      message:
        refund.status === "processed"
          ? "Refund processed and order cancelled."
          : "Refund initiated. Order will remain unchanged until the refund is processed.",
      refundStatus: refund.status,
      refundId: refund.id,
    });
  } catch (error) {
    console.error("Order refund error:", error);


    res.status(500).json({
      message: "Refund could not be completed. Check Razorpay before retrying.",
    });
  } finally {
    client.release();
  }
});



// Check Razorpay refund status
router.get("/:orderId/refund-status", async (req, res) => {
  try {
    const orderId = Number(req.params.orderId);

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json({ message: "Invalid order ID" });
    }

    const result = await pool.query(
      `SELECT payment_id, gateway_payment_id, gateway_refund_id
       FROM payments
       WHERE order_id = $1
         AND refund_status IN ('processing', 'pending')
       ORDER BY created_at DESC
       LIMIT 1`,
      [orderId]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        message: "No pending refund found."
      });
    }

    const payment = result.rows[0];

    if (!payment.gateway_refund_id || !payment.gateway_payment_id) {
      return res.status(400).json({
        message: "Refund reference is unavailable."
      });
    }

    const refund = await razorpay.payments.fetchRefund(
      payment.gateway_payment_id,
      payment.gateway_refund_id
    );

    await pool.query(
      `UPDATE payments
       SET refund_status = $1,
           payment_status = CASE WHEN $1 = 'processed'
                                 THEN 'refunded'
                                 ELSE payment_status END,
           refunded_at = CASE WHEN $1 = 'processed'
                              THEN NOW()
                              ELSE refunded_at END
       WHERE payment_id = $2`,
      [refund.status, payment.payment_id]
    );

    if (refund.status === "processed") {
      await pool.query(
        `UPDATE orders
         SET order_status = 'cancelled',
             payment_status = 'refunded',
             updated_at = NOW()
         WHERE order_id = $1`,
        [orderId]
      );
    }

    res.json({
      message: `Refund status: ${refund.status}`,
      refundStatus: refund.status
    });

  } catch (error) {
    console.error("Refund status check error:", error);
    res.status(500).json({
      message: "Unable to check refund status."
    });
  }
});

// Update order delivery status

router.patch("/:orderId/status", async (req, res) => {
  const client = await pool.connect();

  try {
    const orderId = Number(req.params.orderId);
    const { order_status } = req.body;

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json({ message: "Invalid order ID" });
    }

    await client.query("BEGIN");

    const result = await client.query(
      `SELECT order_status, payment_status
       FROM orders
       WHERE order_id = $1
       FOR UPDATE`,
      [orderId],
    );

    if (!result.rows.length) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Order not found" });
    }

    const order = result.rows[0];

    // Admin can cancel unpaid pending orders
    if (order_status === "cancelled") {
      if (
        order.order_status !== "pending" ||
        !["pending", "failed"].includes(order.payment_status)
      ) {
        await client.query("ROLLBACK");
        return res.status(400).json({
          message: "Only unpaid pending orders can be cancelled here",
        });
      }
    } else {
      const allowedTransitions = {
        confirmed: ["processing"],
        processing: ["shipped"],
        shipped: ["delivered"],
      };

      if (order.payment_status !== "paid") {
        await client.query("ROLLBACK");
        return res.status(400).json({
          message: "Only paid orders can be processed",
        });
      }

      const allowed = allowedTransitions[order.order_status] || [];

      if (!allowed.includes(order_status)) {
        await client.query("ROLLBACK");
        return res.status(400).json({
          message: "This order status change is not allowed",
        });
      }
    }

    const updated = await client.query(
      `UPDATE orders
       SET order_status = $1,
           updated_at = NOW()
       WHERE order_id = $2
       RETURNING order_id, order_status, payment_status`,
      [order_status, orderId],
    );

    await client.query("COMMIT");

    res.json({
      message: "Order status updated successfully",
      order: updated.rows[0],
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Admin order status update error:", error);
    res.status(500).json({
      message: "Unable to update order status",
    });
  } finally {
    client.release();
  }
});

module.exports = router;
