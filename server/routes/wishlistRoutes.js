
const express = require('express')
const router = express.Router()

const pool = require('../config/db')
const customerAuth = require('../middleware/customerAuth')

router.use(customerAuth)

// GET: Fetch customer's wishlist
router.get('/', async (req, res) => {
  try {
    const customerId = req.customer.customerId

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
         (
           SELECT pi.image_url
           FROM product_images pi
           WHERE pi.product_id = p.product_id
           ORDER BY pi.is_primary DESC, pi.display_order ASC
           LIMIT 1
         ) AS image_url
       FROM wishlist_items wi
       JOIN products p ON wi.product_id = p.product_id
       LEFT JOIN collections c ON p.collection_id = c.collection_id
       LEFT JOIN categories cat ON p.category_id = cat.category_id
       WHERE wi.customer_id = $1
       ORDER BY wi.wishlist_item_id DESC`,
      [customerId]
    )

    res.json({ items: result.rows })
  } catch (error) {
    console.error('Fetch wishlist error:', error)
    res.status(500).json({ message: 'Could not fetch wishlist' })
  }
})

// POST: Add product to wishlist
router.post('/', async (req, res) => {
  try {
    const customerId = req.customer.customerId
    const productId = Number(req.body.productId)

    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({ message: 'Invalid product ID' })
    }

    const result = await pool.query(
      `INSERT INTO wishlist_items (customer_id, product_id)
       SELECT $1, product_id
       FROM products
       WHERE product_id = $2 AND is_active = TRUE
       ON CONFLICT (customer_id, product_id) DO NOTHING
       RETURNING wishlist_item_id`,
      [customerId, productId]
    )

    if (result.rows.length === 0) {
      const product = await pool.query(
        'SELECT product_id FROM products WHERE product_id = $1 AND is_active = TRUE',
        [productId]
      )

      if (product.rows.length === 0) {
        return res.status(404).json({ message: 'Product not found' })
      }

      return res.json({ message: 'Product is already in your wishlist' })
    }

    res.status(201).json({ message: 'Product added to wishlist' })
  } catch (error) {
    console.error('Add wishlist error:', error)
    res.status(500).json({ message: 'Could not add product to wishlist' })
  }
})

// DELETE: Remove product from wishlist
router.delete('/:productId', async (req, res) => {
  try {
    const customerId = req.customer.customerId
    const productId = Number(req.params.productId)

    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({ message: 'Invalid product ID' })
    }

    const result = await pool.query(
      `DELETE FROM wishlist_items
       WHERE customer_id = $1 AND product_id = $2
       RETURNING wishlist_item_id`,
      [customerId, productId]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Wishlist item not found' })
    }

    res.json({ message: 'Product removed from wishlist' })
  } catch (error) {
    console.error('Remove wishlist error:', error)
    res.status(500).json({ message: 'Could not remove wishlist item' })
  }
})

module.exports = router
