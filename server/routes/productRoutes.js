
const express = require('express')
const router = express.Router()
const pool = require('../config/db')

// GET all active products
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        p.product_id,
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
      FROM products p
      LEFT JOIN collections c
        ON p.collection_id = c.collection_id
      LEFT JOIN categories cat
        ON p.category_id = cat.category_id
      WHERE p.is_active = TRUE
      ORDER BY p.created_at DESC
    `)

    res.status(200).json(result.rows)
  } catch (error) {
    console.error('Error fetching products:', error)
    res.status(500).json({
      message: 'Unable to fetch products'
    })
  }
})

// GET a single product by ID, including its complete image gallery
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params

    if (!/^\d+$/.test(id)) {
      return res.status(400).json({
        message: 'Invalid product ID'
      })
    }

    const result = await pool.query(`
      SELECT
        p.product_id,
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
        ) AS image_url,

        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'image_id', pi.image_id,
                'image_url', pi.image_url,
                'is_primary', pi.is_primary,
                'display_order', pi.display_order
              )
              ORDER BY pi.is_primary DESC, pi.display_order ASC
            )
            FROM product_images pi
            WHERE pi.product_id = p.product_id
          ),
          '[]'::json
        ) AS images

      FROM products p
      LEFT JOIN collections c
        ON p.collection_id = c.collection_id
      LEFT JOIN categories cat
        ON p.category_id = cat.category_id
      WHERE p.product_id = $1
        AND p.is_active = TRUE
    `, [id])

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: 'Product not found'
      })
    }

    res.status(200).json(result.rows[0])
  } catch (error) {
    console.error('Error fetching product:', error)
    res.status(500).json({
      message: 'Unable to fetch product'
    })
  }
})

module.exports = router
