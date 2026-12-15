
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useCustomer } from '../../context/CustomerContext'
import './Navbar.css'

function Navbar() {
  const [activeMenu, setActiveMenu] = useState(null)
  const { customer, authLoading, logout } = useCustomer()
  const navigate = useNavigate()

  const closeMenu = () => setActiveMenu(null)

  const handleLogout = async () => {
    try {
      await logout()
      closeMenu()
      navigate('/')
    } catch {
      alert('Could not log out. Please try again.')
    }
  }

  return (
    <header className="site-header">
      <div className="announcement">
        Stationery, steeped in story.
      </div>

      <div className="navbar">
        <Link to="/" className="brand-logo" onClick={closeMenu}>
          inkandriya<span>.</span>
        </Link>

        <nav className="nav-links">
          <Link to="/" onClick={closeMenu}>Home</Link>

          {/* Shop dropdown */}
          <div
            className="nav-dropdown"
            onMouseEnter={() => setActiveMenu('shop')}
            onMouseLeave={closeMenu}
          >
            <button
              onClick={() =>
                setActiveMenu(activeMenu === 'shop' ? null : 'shop')
              }
              aria-expanded={activeMenu === 'shop'}
            >
              Shop <span>⌄</span>
            </button>

            {activeMenu === 'shop' && (
              <div className="dropdown-menu">
                <Link to="/shop" onClick={closeMenu}>Shop All</Link>
                <Link to="/military" onClick={closeMenu}>Military Collection</Link>
                <Link to="/civilian" onClick={closeMenu}>Civilian Collection</Link>
                <Link to="/mix" onClick={closeMenu}>Mix Collection</Link>
              </div>
            )}
          </div>

          <Link to="/journal" onClick={closeMenu}>Journal</Link>
          <Link to="/about" onClick={closeMenu}>Our Story</Link>
        </nav>

        <div className="nav-icons">
          <Link to="/shop" aria-label="Search products">⌕</Link>
          <Link to="/wishlist" aria-label="Wishlist">♡</Link>
          <Link to="/cart" aria-label="Shopping bag">Bag</Link>

          {/* Account dropdown */}
          {!authLoading && (
            <div
              className="nav-dropdown account-dropdown"
              onMouseEnter={() => setActiveMenu('account')}
              onMouseLeave={closeMenu}
            >
              <button
                aria-label="My account"
                aria-expanded={activeMenu === 'account'}
                onClick={() =>
                  setActiveMenu(activeMenu === 'account' ? null : 'account')
                }
              >
                ♙
              </button>

              {activeMenu === 'account' && (
                <div className="dropdown-menu">
                  {customer ? (
                    <>
                      <Link to="/account" onClick={closeMenu}>
                        My Account
                      </Link>
                      <Link to="/orders" onClick={closeMenu}>
                        My Orders
                      </Link>
                      <button type="button" onClick={handleLogout}>
                        Sign Out
                      </button>
                    </>
                  ) : (
                    <>
                      <Link to="/login" onClick={closeMenu}>
                        Sign In
                      </Link>
                      <Link to="/signup" onClick={closeMenu}>
                        Create Account
                      </Link>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

export default Navbar
