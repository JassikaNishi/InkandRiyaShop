
const express = require('express')
const pool = require('../config/db')
const adminAuth = require('../middleware/adminAuth')

const router = express.Router()

// Protect all catalog management routes
router.use(adminAuth)

// GET all categories
router.get('/categories', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM categories ORDER BY category_id'
    )
    res.json({ categories: result.rows })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Unable to fetch categories' })
  }
})

// ADD category
router.post('/categories', async (req, res) => {
  try {
    const { name, description } = req.body

    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ message: 'Category name is required' })
    }

    const result = await pool.query(
      `INSERT INTO categories (name, description)
       VALUES ($1, $2)
       RETURNING *`,
      [name.trim(), description || null]
    )

    res.status(201).json({
      message: 'Category created successfully',
      category: result.rows[0]
    })
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ message: 'Category already exists' })
    }
    console.error(error)
    res.status(500).json({ message: 'Unable to create category' })
  }
})

// UPDATE category
router.put('/categories/:id', async (req, res) => {
  try {
    const id = Number(req.params.id)
    const { name, description, is_active } = req.body

    if (
      !Number.isInteger(id) || id <= 0 ||
      typeof name !== 'string' || !name.trim() ||
      typeof is_active !== 'boolean'
    ) {
      return res.status(400).json({ message: 'Invalid category details' })
    }

    const result = await pool.query(
      `UPDATE categories
       SET name = $1, description = $2, is_active = $3
       WHERE category_id = $4
       RETURNING *`,
      [name.trim(), description || null, is_active, id]
    )

    if (!result.rows.length) {
      return res.status(404).json({ message: 'Category not found' })
    }

    res.json({
      message: 'Category updated successfully',
      category: result.rows[0]
    })
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ message: 'Category name already exists' })
    }
    console.error(error)
    res.status(500).json({ message: 'Unable to update category' })
  }
})

// GET all collections
router.get('/collections', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM collections ORDER BY collection_id'
    )
    res.json({ collections: result.rows })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Unable to fetch collections' })
  }
})

// ADD collection
router.post('/collections', async (req, res) => {
  try {
    const { name, description } = req.body

    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ message: 'Collection name is required' })
    }

    const result = await pool.query(
      `INSERT INTO collections (name, description)
       VALUES ($1, $2)
       RETURNING *`,
      [name.trim(), description || null]
    )

    res.status(201).json({
      message: 'Collection created successfully',
      collection: result.rows[0]
    })
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ message: 'Collection already exists' })
    }
    console.error(error)
    res.status(500).json({ message: 'Unable to create collection' })
  }
})

// UPDATE collection
router.put('/collections/:id', async (req, res) => {
  try {
    const id = Number(req.params.id)
    const { name, description, is_active } = req.body

    if (
      !Number.isInteger(id) || id <= 0 ||
      typeof name !== 'string' || !name.trim() ||
      typeof is_active !== 'boolean'
    ) {
      return res.status(400).json({ message: 'Invalid collection details' })
    }

    const result = await pool.query(
      `UPDATE collections
       SET name = $1, description = $2, is_active = $3
       WHERE collection_id = $4
       RETURNING *`,
      [name.trim(), description || null, is_active, id]
    )

    if (!result.rows.length) {
      return res.status(404).json({ message: 'Collection not found' })
    }

    res.json({
      message: 'Collection updated successfully',
      collection: result.rows[0]
    })
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ message: 'Collection name already exists' })
    }
    console.error(error)
    res.status(500).json({ message: 'Unable to update collection' })
  }
})

module.exports = router
