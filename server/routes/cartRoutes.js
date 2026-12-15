
const express = require('express')
const router = express.Router()

const pool = require('../config/db')
const customerAuth = require('../middleware/customerAuth')

router.use(customerAuth)

// GET: Fetch customer's cart
router.get('/', async (req, res) => {
  try {
    const customerId = req.customer.customerId

    const cartResult = await pool.query(
      `INSERT INTO carts (customer_id)
       VALUES ($1)
       ON CONFLICT (customer_id)
       DO UPDATE SET updated_at = CURRENT_TIMESTAMP
       RETURNING cart_id`,
      [customerId]
    )

    const cartId = cartResult.rows[0].cart_id

    const result = await pool.query(
      `SELECT
         p.product_id AS id,
         p.name,
         p.description,
         p.price,
         p.stock_quantity,
         p.sku,
         c.name AS collection,
         cat.name AS category,
         ci.quantity,
         (
           SELECT pi.image_url
           FROM product_images pi
           WHERE pi.product_id = p.product_id
           ORDER BY pi.is_primary DESC, pi.display_order ASC
           LIMIT 1
         ) AS image_url
       FROM cart_items ci
       JOIN products p ON ci.product_id = p.product_id
       LEFT JOIN collections c ON p.collection_id = c.collection_id
       LEFT JOIN categories cat ON p.category_id = cat.category_id
       WHERE ci.cart_id = $1
       ORDER BY ci.added_at DESC`,
      [cartId]
    )

    res.json({ items: result.rows })
  } catch (error) {
    console.error('Fetch cart error:', error)
    res.status(500).json({ message: 'Could not fetch cart' })
  }
})

// POST: Add product to cart
router.post('/', async (req, res) => {
  try {
    const customerId = req.customer.customerId
    const productId = Number(req.body.productId)
    const quantity = Number(req.body.quantity ?? 1)

    if (
      !Number.isInteger(productId) ||
      productId <= 0 ||
      !Number.isInteger(quantity) ||
      quantity <= 0
    ) {
      return res.status(400).json({ message: 'Invalid product or quantity' })
    }

    const client = await pool.connect()

    try {
      await client.query('BEGIN')

      const product = await client.query(
        `SELECT product_id, stock_quantity
         FROM products
         WHERE product_id = $1 AND is_active = TRUE
         FOR UPDATE`,
        [productId]
      )

      if (product.rows.length === 0) {
        await client.query('ROLLBACK')
        return res.status(404).json({ message: 'Product not found' })
      }

      const stock = product.rows[0].stock_quantity

      const cart = await client.query(
        `INSERT INTO carts (customer_id)
         VALUES ($1)
         ON CONFLICT (customer_id)
         DO UPDATE SET updated_at = CURRENT_TIMESTAMP
         RETURNING cart_id`,
        [customerId]
      )

      const cartId = cart.rows[0].cart_id

      const existing = await client.query(
        `SELECT quantity FROM cart_items
         WHERE cart_id = $1 AND product_id = $2`,
        [cartId, productId]
      )

      const newQuantity =
        (existing.rows[0]?.quantity || 0) + quantity

      if (newQuantity > stock) {
        await client.query('ROLLBACK')
        return res.status(400).json({
          message: `Only ${stock} item(s) available in stock`
        })
      }

      await client.query(
        `INSERT INTO cart_items (cart_id, product_id, quantity)
         VALUES ($1, $2, $3)
         ON CONFLICT (cart_id, product_id)
         DO UPDATE SET quantity = EXCLUDED.quantity`,
        [cartId, productId, newQuantity]
      )

      await client.query('COMMIT')

      res.status(200).json({ message: 'Product added to cart' })
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  } catch (error) {
    console.error('Add to cart error:', error)
    res.status(500).json({ message: 'Could not add product to cart' })
  }
})

// PUT: Update product quantity
router.put('/:productId', async (req, res) => {
  try {
    const customerId = req.customer.customerId
    const productId = Number(req.params.productId)
    const quantity = Number(req.body.quantity)

    if (
      !Number.isInteger(productId) ||
      productId <= 0 ||
      !Number.isInteger(quantity) ||
      quantity <= 0
    ) {
      return res.status(400).json({ message: 'Invalid product or quantity' })
    }

    const result = await pool.query(
      `UPDATE cart_items ci
       SET quantity = $1
       FROM carts c, products p
       WHERE ci.cart_id = c.cart_id
         AND ci.product_id = p.product_id
         AND c.customer_id = $2
         AND ci.product_id = $3
         AND p.is_active = TRUE
         AND $1 <= p.stock_quantity
       RETURNING ci.product_id`,
      [quantity, customerId, productId]
    )

    if (result.rows.length === 0) {
      return res.status(400).json({
        message: 'Cart item not found or requested quantity exceeds stock'
      })
    }

    res.json({ message: 'Cart quantity updated' })
  } catch (error) {
    console.error('Update cart error:', error)
    res.status(500).json({ message: 'Could not update cart' })
  }
})

// DELETE: Remove one product from cart
router.delete('/:productId', async (req, res) => {
  try {
    const customerId = req.customer.customerId
    const productId = Number(req.params.productId)

    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({ message: 'Invalid product ID' })
    }

    const result = await pool.query(
      `DELETE FROM cart_items ci
       USING carts c
       WHERE ci.cart_id = c.cart_id
         AND c.customer_id = $1
         AND ci.product_id = $2
       RETURNING ci.product_id`,
      [customerId, productId]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Cart item not found' })
    }

    res.json({ message: 'Product removed from cart' })
  } catch (error) {
    console.error('Remove cart item error:', error)
    res.status(500).json({ message: 'Could not remove cart item' })
  }
})

// DELETE: Clear entire cart
router.delete('/', async (req, res) => {
  try {
    const customerId = req.customer.customerId

    await pool.query(
      `DELETE FROM cart_items ci
       USING carts c
       WHERE ci.cart_id = c.cart_id
         AND c.customer_id = $1`,
      [customerId]
    )

    res.json({ message: 'Cart cleared successfully' })
  } catch (error) {
    console.error('Clear cart error:', error)
    res.status(500).json({ message: 'Could not clear cart' })
  }
})

module.exports = router
