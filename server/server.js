
const express = require('express')
const cors = require('cors')
require('dotenv').config()


const app = express()
const pool = require('./config/db')
const productRoutes = require('./routes/productRoutes')
const cookieParser = require('cookie-parser')
const adminAuthRoutes = require('./routes/adminAuthRoutes')
const adminProductRoutes = require('./routes/adminProductRoutes')
const adminCatalogRoutes = require('./routes/adminCatalogRoutes')
const adminOrderRoutes = require('./routes/adminOrderRoutes')
const customerAuthRoutes = require('./routes/customerAuthRoutes')
const cartRoutes = require('./routes/cartRoutes')
const wishlistRoutes = require('./routes/wishlistRoutes')
const addressRoutes = require('./routes/addressRoutes')
const orderRoutes = require('./routes/orderRoutes')
const customerOrderRoutes = require('./routes/customerOrderRoutes')
const journalRoutes = require('./routes/journalRoutes')
const subscriptionRoutes = require('./routes/subscriptionRoutes')
const adminJournalRoutes = require('./routes/adminJournalRoutes')
const adminMembershipRoutes = require('./routes/adminMembershipRoutes');


const path = require('path')


// Middleware
app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}))
app.use(express.json())
app.use(cookieParser())

// Serve uploaded product images
app.use('/uploads', express.static(path.join(__dirname, 'uploads')))

// Product routes
app.use('/api/products', productRoutes)

app.use('/api/admin/auth', adminAuthRoutes)

app.use('/api/admin/products', adminProductRoutes)

app.use('/api/admin/catalog', adminCatalogRoutes)

app.use('/api/admin/orders', adminOrderRoutes)

app.use('/api/customer/auth', customerAuthRoutes)

app.use('/api/cart', cartRoutes)

app.use('/api/wishlist', wishlistRoutes)

app.use('/api/addresses', addressRoutes)

app.use('/api/orders', orderRoutes)

app.use('/api/orders', customerOrderRoutes)

app.use('/api/journal', journalRoutes)

app.use('/api/admin/journal', adminJournalRoutes)

app.use('/api/subscriptions', subscriptionRoutes)

app.use('/api/admin/memberships', adminMembershipRoutes);

// Test route
app.get('/', (req, res) => {
  res.send('InkAndRiyaShop API is running!')
})

// Server
const PORT = process.env.PORT || 5000
app.get('/api/db-test', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()')
    res.json({
      message: 'Database connected successfully!',
      time: result.rows[0].now,
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Database connection failed' })
  }
})
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
})
