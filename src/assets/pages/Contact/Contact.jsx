
import '../About/About.css'

function Contact() {
  return (
    <main className="info-page contact-page">
      <p className="info-eyebrow">WE'D LOVE TO HEAR FROM YOU</p>
      <h1>Get in Touch</h1>
      <p className="contact-intro">
        Have a question about an order, product or collaboration?
        Drop us an email.
      </p>

      <a href="mailto:inkandriyashop@gmail.com" className="contact-email">
        inkandriyashop@gmail.com
      </a>

      <div className="contact-socials">
        <a href="https://www.instagram.com/inkandriyashop" target="_blank" rel="noreferrer">
          Instagram — Shop
        </a>
        <a href="https://www.instagram.com/inkandriya" target="_blank" rel="noreferrer">
          Instagram — Studio
        </a>
        <a href="https://www.linkedin.com/in/riya-karan-362ab61b5/" target="_blank" rel="noreferrer">
          LinkedIn
        </a>
      </div>
    </main>
  )
}

export default Contact
