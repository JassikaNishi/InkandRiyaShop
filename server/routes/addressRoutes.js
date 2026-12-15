
const express = require('express')
const router = express.Router()

const pool = require('../config/db')
const customerAuth = require('../middleware/customerAuth')

router.use(customerAuth)

const validAddress = (data) => {
  const {
    address_line1, city, state, pincode, phone_number
  } = data

  return (
    typeof address_line1 === 'string' && address_line1.trim() &&
    typeof city === 'string' && city.trim() &&
    typeof state === 'string' && state.trim() &&
    /^\d{6}$/.test(pincode || '') &&
    /^\d{10}$/.test(phone_number || '')
  )
}

// GET: Fetch saved addresses
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM customer_addresses
       WHERE customer_id = $1
       ORDER BY is_default DESC, created_at DESC`,
      [req.customer.customerId]
    )

    res.json({ addresses: result.rows })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Could not fetch addresses' })
  }
})

// POST: Add a new address
router.post('/', async (req, res) => {
  const {
    address_line1, address_line2, city, state,
    pincode, phone_number, is_default
  } = req.body

  if (!validAddress(req.body)) {
    return res.status(400).json({
      message: 'Enter valid address details and a 10-digit phone number.'
    })
  }

  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const existing = await client.query(
      'SELECT COUNT(*) FROM customer_addresses WHERE customer_id = $1',
      [req.customer.customerId]
    )

    const makeDefault =
      is_default === true || Number(existing.rows[0].count) === 0

    if (makeDefault) {
      await client.query(
        'UPDATE customer_addresses SET is_default = FALSE WHERE customer_id = $1',
        [req.customer.customerId]
      )
    }

    const result = await client.query(
      `INSERT INTO customer_addresses
       (customer_id, address_line1, address_line2, city, state,
        pincode, country, phone_number, is_default)
       VALUES ($1,$2,$3,$4,$5,$6,'India',$7,$8)
       RETURNING *`,
      [
        req.customer.customerId,
        address_line1.trim(),
        address_line2?.trim() || null,
        city.trim(),
        state.trim(),
        pincode.trim(),
        phone_number.trim(),
        makeDefault
      ]
    )

    await client.query('COMMIT')

    res.status(201).json({
      message: 'Address saved successfully',
      address: result.rows[0]
    })
  } catch (error) {
    await client.query('ROLLBACK')
    console.error(error)
    res.status(500).json({ message: 'Could not save address' })
  } finally {
    client.release()
  }
})

// PUT: Update an address
router.put('/:id', async (req, res) => {
  const addressId = Number(req.params.id)
  const {
    address_line1, address_line2, city, state,
    pincode, country, phone_number
  } = req.body

  if (!Number.isInteger(addressId) || addressId <= 0) {
    return res.status(400).json({ message: 'Invalid address ID' })
  }

  if (!validAddress(req.body)) {
    return res.status(400).json({
      message: 'Enter valid address details and a 10-digit phone number.'
    })
  }

  if (
    address_line2 !== undefined &&
    address_line2 !== null &&
    typeof address_line2 !== 'string'
  ) {
    return res.status(400).json({ message: 'Invalid address line 2' })
  }

  if (country !== undefined &&
      (typeof country !== 'string' || !country.trim())) {
    return res.status(400).json({ message: 'Invalid country' })
  }

  try {
    const result = await pool.query(
      `UPDATE customer_addresses
       SET address_line1 = $1,
           address_line2 = $2,
           city = $3,
           state = $4,
           pincode = $5,
           country = $6,
           phone_number = $7
       WHERE address_id = $8 AND customer_id = $9
       RETURNING *`,
      [
        address_line1.trim(),
        address_line2?.trim() || null,
        city.trim(),
        state.trim(),
        pincode.trim(),
        country?.trim() || 'India',
        phone_number.trim(),
        addressId,
        req.customer.customerId
      ]
    )

    if (!result.rows.length) {
      return res.status(404).json({ message: 'Address not found' })
    }

    res.json({
      message: 'Address updated successfully',
      address: result.rows[0]
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Could not update address' })
  }
})

// PATCH: Set default address
router.patch('/:id/default', async (req, res) => {
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const address = await client.query(
      `SELECT address_id FROM customer_addresses
       WHERE address_id = $1 AND customer_id = $2`,
      [req.params.id, req.customer.customerId]
    )

    if (!address.rows.length) {
      await client.query('ROLLBACK')
      return res.status(404).json({ message: 'Address not found' })
    }

    await client.query(
      'UPDATE customer_addresses SET is_default = FALSE WHERE customer_id = $1',
      [req.customer.customerId]
    )

    await client.query(
      `UPDATE customer_addresses SET is_default = TRUE
       WHERE address_id = $1 AND customer_id = $2`,
      [req.params.id, req.customer.customerId]
    )

    await client.query('COMMIT')
    res.json({ message: 'Default address updated' })
  } catch (error) {
    await client.query('ROLLBACK')
    console.error(error)
    res.status(500).json({ message: 'Could not update default address' })
  } finally {
    client.release()
  }
})

// DELETE: Remove an address
router.delete('/:id', async (req, res) => {
  try {
    const result = await pool.query(
      `DELETE FROM customer_addresses
       WHERE address_id = $1 AND customer_id = $2
       RETURNING address_id`,
      [req.params.id, req.customer.customerId]
    )

    if (!result.rows.length) {
      return res.status(404).json({ message: 'Address not found' })
    }

    res.json({ message: 'Address deleted successfully' })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Could not delete address' })
  }
})

module.exports = router
