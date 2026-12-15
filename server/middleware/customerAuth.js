
const jwt = require('jsonwebtoken')

function customerAuth(req, res, next) {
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

    req.customer = {
      customerId: decoded.customerId,
      email: decoded.email
    }

    next()
  } catch (error) {
    return res.status(401).json({
      message: 'Invalid or expired login session'
    })
  }
}

module.exports = customerAuth
