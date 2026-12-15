
const express = require('express')
const pool = require('../config/db')
const customerAuth = require('../middleware/customerAuth')

const router = express.Router()

// Get all published articles
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
        article_id,
        title,
        slug,
        excerpt,
        cover_image,
        is_premium,
        published_at
       FROM journal_articles
       WHERE is_published = TRUE
       ORDER BY published_at DESC NULLS LAST, created_at DESC`
    )

    res.json({ articles: result.rows })
  } catch (error) {
    console.error('Journal articles error:', error)
    res.status(500).json({
      message: 'Unable to fetch journal articles'
    })
  }
})

// Get a published article with subscription-based access
router.get('/:slug', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
        article_id,
        title,
        slug,
        excerpt,
        preview_content,
        content,
        cover_image,
        is_premium,
        published_at
       FROM journal_articles
       WHERE slug = $1 AND is_published = TRUE`,
      [req.params.slug]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: 'Article not found'
      })
    }

    const article = result.rows[0]

    // Free articles are available to everyone
    if (!article.is_premium) {
      return res.json({
        article: {
          ...article,
          hasAccess: true
        }
      })
    }

    // Premium article: check customer session
    const authHeader = req.headers.authorization
    const token = req.cookies?.customerToken ||
      (authHeader?.startsWith('Bearer ')
        ? authHeader.split(' ')[1]
        : null)

    if (!token) {
      return res.json({
        article: {
          ...article,
          content: null,
          preview_content: article.preview_content,
          hasAccess: false
        }
      })
    }

    let customerId

    try {
      const jwt = require('jsonwebtoken')
      const decoded = jwt.verify(token, process.env.JWT_SECRET)

      if (decoded.type !== 'customer') {
        throw new Error('Invalid customer token')
      }

      customerId = decoded.customerId
    } catch {
      return res.json({
        article: {
          ...article,
          content: null,
          preview_content: article.preview_content,
          hasAccess: false
        }
      })
    }

    const subscription = await pool.query(
      `SELECT subscription_id
       FROM subscriptions
       WHERE customer_id = $1
         AND subscription_status = 'active'
         AND (started_at IS NULL OR started_at <= NOW())
         AND (expires_at IS NULL OR expires_at > NOW())
       LIMIT 1`,
      [customerId]
    )

    const hasAccess = subscription.rows.length > 0

    res.json({
      article: {
        ...article,
        content: hasAccess ? article.content : null,
        preview_content: hasAccess ? null : article.preview_content,
        hasAccess
      }
    })
  } catch (error) {
    console.error('Journal article error:', error)
    res.status(500).json({
      message: 'Unable to fetch article'
    })
  }
})

module.exports = router
