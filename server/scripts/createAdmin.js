
const bcrypt = require('bcryptjs')
const pool = require('../config/db')
require('dotenv').config()

async function createAdmin() {
  try {
    const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env

    if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
      throw new Error('Admin credentials are missing from .env')
    }

    if (ADMIN_PASSWORD.length < 12) {
      throw new Error('Admin password must be at least 12 characters')
    }

    const existingAdmin = await pool.query(
      'SELECT admin_id FROM admin_users WHERE email = $1',
      [ADMIN_EMAIL]
    )

    if (existingAdmin.rows.length > 0) {
      console.log('An admin with this email already exists.')
      return
    }

    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12)

    await pool.query(
      `INSERT INTO admin_users (full_name, email, password_hash)
       VALUES ($1, $2, $3)`,
      [ADMIN_NAME, ADMIN_EMAIL, passwordHash]
    )

    console.log('Admin account created successfully!')
  } catch (error) {
    console.error('Admin creation failed:', error.message)
    process.exitCode = 1
  } finally {
    await pool.end()
  }
}

createAdmin()
