
const express = require("express");
const pool = require("../config/db");
const adminAuth = require("../middleware/adminAuth");

const router = express.Router();

router.use(adminAuth);

// Get all customer memberships
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        s.subscription_id,
        s.customer_id,
        c.full_name AS customer_name,
        c.email AS customer_email,
        s.plan_name,
        s.amount,
        s.billing_interval,
        s.subscription_status,
        s.gateway_subscription_id,
        s.started_at,
        s.expires_at,
        s.created_at
      FROM subscriptions s
      JOIN customers c
        ON c.customer_id = s.customer_id
      ORDER BY s.created_at DESC
    `);

    res.json({ memberships: result.rows });
  } catch (error) {
    console.error("Admin memberships fetch error:", error);
    res.status(500).json({
      message: "Unable to fetch memberships"
    });
  }
});

module.exports = router;
