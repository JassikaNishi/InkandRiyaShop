
const express = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const rateLimit = require('express-rate-limit')
const pool = require('../config/db')

const router = express.Router()

const { OAuth2Client } = require('google-auth-library')

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID)


const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many login attempts. Please try again later.' }
})

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many registration attempts. Please try again later.' }
})

// POST: Customer registration
router.post('/register', registerLimiter, async (req, res) => {
  try {
    const { full_name, email, password } = req.body

    if (
      typeof full_name !== 'string' ||
      !full_name.trim() ||
      typeof email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof password !== 'string' ||
      password.length < 12
    ) {
      return res.status(400).json({
        message: 'Enter a valid name and email. Password must contain at least 12 characters.'
      })
    }

    const passwordHash = await bcrypt.hash(password, 12)

    const result = await pool.query(
      `INSERT INTO customers (full_name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING customer_id, full_name, email`,
      [full_name.trim(), email.trim().toLowerCase(), passwordHash]
    )

    res.status(201).json({
      message: 'Registration successful',
      customer: result.rows[0]
    })
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        message: 'An account with this email already exists'
      })
    }

    console.error('Customer registration error:', error)
    res.status(500).json({ message: 'Unable to register customer' })
  }
})

// POST: Customer login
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
      `SELECT customer_id, full_name, email, password_hash
       FROM customers
       WHERE email = $1 AND is_active = TRUE`,
      [email.trim().toLowerCase()]
    )

    if (!result.rows.length) {
      return res.status(401).json({
        message: 'Invalid email or password'
      })
    }

    const customer = result.rows[0]
    const passwordMatches = await bcrypt.compare(
      password,
      customer.password_hash
    )

    if (!passwordMatches) {
      return res.status(401).json({
        message: 'Invalid email or password'
      })
    }

    const token = jwt.sign(
      {
        customerId: customer.customer_id,
        email: customer.email,
        type: 'customer'
      },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    )

    res.cookie('customerToken', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 1000,
      path: '/'
    })

    res.json({
      message: 'Login successful',
      customer: {
        id: customer.customer_id,
        name: customer.full_name,
        email: customer.email
      }
    })
  } catch (error) {
    console.error('Customer login error:', error)
    res.status(500).json({ message: 'Unable to log in' })
  }
})

// POST: Customer logout
router.post('/logout', (req, res) => {
  res.clearCookie('customerToken', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/'
  })

  res.json({ message: 'Logged out successfully' })
})


// GET: Verify customer login session
router.get('/me', async (req, res) => {
  try {
    const token = req.cookies?.customerToken

    if (!token) {
      return res.status(401).json({
        message: 'Please log in to continue'
      })
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    if (decoded.type !== 'customer') {
      return res.status(403).json({ message: 'Access denied' })
    }

    const result = await pool.query(
      `SELECT customer_id, full_name, email
       FROM customers
       WHERE customer_id = $1 AND is_active = TRUE`,
      [decoded.customerId]
    )

    if (!result.rows.length) {
      return res.status(401).json({
        message: 'Customer account not found'
      })
    }

    res.json({
      message: 'Customer session is valid',
      customer: result.rows[0]
    })
  } catch (error) {
    return res.status(401).json({
      message: 'Invalid or expired login session'
    })
  }
})



// POST: Google Sign-In
router.post('/google', async (req, res) => {
  const { credential } = req.body

  if (typeof credential !== 'string' || !credential) {
    return res.status(400).json({
      message: 'Google credential is required'
    })
  }

  const client = await pool.connect()

  try {
    // Verify Google's ID token
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID
    })

    const googleUser = ticket.getPayload()

    if (
      !googleUser ||
      !googleUser.sub ||
      !googleUser.email ||
      googleUser.email_verified !== true
    ) {
      return res.status(401).json({
        message: 'Google account verification failed'
      })
    }

    const googleId = googleUser.sub
    const email = googleUser.email.toLowerCase()
    const fullName = googleUser.name || email.split('@')[0]

    await client.query('BEGIN')

    // First, check whether this Google account is already linked
    let result = await client.query(
      `SELECT customer_id, full_name, email, is_active
       FROM customers
       WHERE google_id = $1
       FOR UPDATE`,
      [googleId]
    )

    let customer

    if (result.rows.length > 0) {
      customer = result.rows[0]

      if (!customer.is_active) {
        await client.query('ROLLBACK')
        return res.status(403).json({
          message: 'This customer account is inactive'
        })
      }
    } else {
      // Check whether an account already exists with this email
      result = await client.query(
        `SELECT customer_id, full_name, email, google_id, is_active
         FROM customers
         WHERE email = $1
         FOR UPDATE`,
        [email]
      )

      if (result.rows.length > 0) {
        customer = result.rows[0]

        if (!customer.is_active) {
          await client.query('ROLLBACK')
          return res.status(403).json({
            message: 'This customer account is inactive'
          })
        }

        // Link Google to the existing verified email account
        if (!customer.google_id) {
          await client.query(
            `UPDATE customers
             SET google_id = $1,
                 is_email_verified = TRUE,
                 updated_at = CURRENT_TIMESTAMP
             WHERE customer_id = $2`,
            [googleId, customer.customer_id]
          )
        } else {
          await client.query('ROLLBACK')
          return res.status(409).json({
            message: 'This email is already linked to another Google account'
          })
        }
      } else {
        // Create a new Google customer account
        result = await client.query(
          `INSERT INTO customers
           (full_name, email, google_id, is_email_verified)
           VALUES ($1, $2, $3, TRUE)
           RETURNING customer_id, full_name, email, is_active`,
          [fullName, email, googleId]
        )

        customer = result.rows[0]
      }
    }

    await client.query('COMMIT')

    // Issue the same customer session format as regular login
    const token = jwt.sign(
      {
        customerId: customer.customer_id,
        email: customer.email,
        type: 'customer'
      },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    )

    res.cookie('customerToken', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 1000,
      path: '/'
    })

    res.json({
      message: 'Google login successful',
      customer: {
        id: customer.customer_id,
        name: customer.full_name,
        email: customer.email
      }
    })
  } catch (error) {
    await client.query('ROLLBACK')
    console.error('Google login error:', error)

    res.status(401).json({
      message: 'Unable to authenticate with Google'
    })
  } finally {
    client.release()
  }
})

module.exports = router
