
import { Link } from 'react-router-dom'
import './Footer.css'

function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div className="footer-brand">
          <Link to="/" className="footer-logo">inkandriya.</Link>
          <p>Stationery, steeped in story.</p>
          <p>Little things. Meaningful stories.</p>
        </div>

        <div className="footer-column">
          <h3>SHOP</h3>
          <Link to="/shop">Shop All</Link>
          <Link to="/military">Military Collection</Link>
          <Link to="/civilian">Civilian Collection</Link>
          <Link to="/mix">Mix Collection</Link>
        </div>

        <div className="footer-column">
          <h3>EXPLORE</h3>
          <Link to="/journal">The Journal</Link>
          <Link to="/about">Our Story</Link>
          <Link to="/contact">Contact Us</Link>
        </div>

        <div className="footer-column">
          <h3>CONNECT</h3>
          <a href="mailto:inkandriyashop@gmail.com">
            Email Us
          </a>
          <a href="https://www.instagram.com/inkandriyashop"
             target="_blank" rel="noreferrer">
            Instagram — Shop
          </a>
          <a href="https://www.instagram.com/inkandriya"
             target="_blank" rel="noreferrer">
            Instagram — Studio
          </a>
          <a href="https://www.linkedin.com/in/riya-karan-362ab61b5/"
             target="_blank" rel="noreferrer">
            LinkedIn
          </a>
        </div>
      </div>

      <div className="footer-bottom">
        <p>© {new Date().getFullYear()} inkandriya. All rights reserved.</p>
        <p>Made with stories in mind.</p>
      </div>
    </footer>
  )
}

export default Footer
