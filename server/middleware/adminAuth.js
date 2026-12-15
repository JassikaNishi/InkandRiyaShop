
const jwt = require('jsonwebtoken')

function adminAuth(req, res, next) {
  try {
    const token = req.cookies?.adminToken

    if (!token) {
      return res.status(401).json({
        message: 'Please log in as administrator'
      })
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    if (decoded.type !== 'admin') {
      return res.status(403).json({
        message: 'Access denied'
      })
    }

    req.admin = {
      adminId: decoded.adminId,
      email: decoded.email
    }

    next()
  } catch (error) {
    return res.status(401).json({
      message: 'Invalid or expired login session'
    })
  }
}

module.exports = adminAuth
