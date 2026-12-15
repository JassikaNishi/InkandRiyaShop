
const express = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const rateLimit = require('express-rate-limit')
const pool = require('../config/db')

const router = express.Router()
const adminAuth = require('../middleware/adminAuth')
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    message: 'Too many login attempts. Please try again later.'
  }
})

// ADMIN LOGIN
router.post('/login', loginLimiter, async (req, res) => {
  try {
    const { email, password } = req.body

    if (
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: 'Email and password are required'
      })
    }

    const result = await pool.query(
      `SELECT admin_id, full_name, email, password_hash
       FROM admin_users
       WHERE email = $1 AND is_active = TRUE`,
      [email.trim().toLowerCase()]
    )

    if (result.rows.length === 0) {
      return res.status(401).json({
        message: 'Invalid email or password'
      })
    }

    const admin = result.rows[0]

    const isMatch = await bcrypt.compare(
      password,
      admin.password_hash
    )

    if (!isMatch) {
      return res.status(401).json({
        message: 'Invalid email or password'
      })
    }

    const token = jwt.sign(
      {
        adminId: admin.admin_id,
        email: admin.email,
        type: 'admin'
      },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    )

    await pool.query(
      'UPDATE admin_users SET last_login = CURRENT_TIMESTAMP WHERE admin_id = $1',
      [admin.admin_id]
    )

    res.cookie('adminToken', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 1000,
      path: '/'
    })

    res.status(200).json({
      message: 'Admin login successful',
      admin: {
        id: admin.admin_id,
        name: admin.full_name,
        email: admin.email
      }
    })
  } catch (error) {
    console.error('Admin login error:', error)

    res.status(500).json({
      message: 'Unable to log in'
    })
  }
})

// ADMIN LOGOUT
router.post('/logout', (req, res) => {
  res.clearCookie('adminToken', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/'
  })

  res.json({
    message: 'Logged out successfully'
  })
})

// GET /me - Check logged-in admin
router.get('/me', adminAuth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT admin_id, full_name, email
       FROM admin_users
       WHERE admin_id = $1 AND is_active = TRUE`,
      [req.admin.adminId]
    )

    if (result.rows.length === 0) {
      return res.status(401).json({ message: 'Admin account not found' })
    }

    res.json({
      message: 'Admin session is valid',
      admin: result.rows[0]
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Unable to verify admin session' })
  }
})

module.exports = router
