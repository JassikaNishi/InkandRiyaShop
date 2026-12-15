
import { Link } from 'react-router-dom'
import './Home.css'

const collections = [
  {
    name: 'Military',
    description: 'Stationery inspired by military themes, stories and heritage.',
    link: '/military',
    number: '01'
  },
  {
    name: 'Civilian',
    description: 'Creative stationery for everyday moments and personal expression.',
    link: '/civilian',
    number: '02'
  },
  {
    name: 'Mix',
    description: 'A blend of themes, ideas and designs for every kind of stationery lover.',
    link: '/mix',
    number: '03'
  }
]

const products = [
  ['Calendars', 'Make space for the days ahead.'],
  ['Bookmarks', 'Keep your place in every story.'],
  ['Patches', 'Add a little character to your everyday.'],
  ['Postcards', 'Send a thought, a note or a memory.'],
  ['Greeting Cards', 'Make every message feel personal.'],
  ['Tote Bags', 'Carry your everyday essentials in style.']
]

function Home() {
  return (
    <main className="home-page">

      <section className="home-hero">
        <div className="hero-text">
          <span className="eyebrow">WELCOME TO INKANDRIYA</span>

          <h1>
            Stationery,<br />
            <em>steeped in story.</em>
          </h1>

          <p>
            Discover thoughtfully designed stationery, from calendars
            and bookmarks to postcards, patches, greeting cards and tote
            bags. Find designs that reflect your interests, express your
            personality and make everyday moments a little more special.
          </p>

          <div className="hero-buttons">
            <Link to="/shop" className="primary-btn">
              Explore the collection →
            </Link>
            <Link to="/about" className="secondary-btn">
              About InkAndRiya
            </Link>
          </div>
        </div>

        <div className="hero-visual">
          <div className="hero-paper">
            <span>紙と物語</span>
            <h2>
              A little<br />
              piece of<br />
              <em>your story.</em>
            </h2>
            <p>INKANDRIYA · EST. 2026</p>
          </div>
          <span className="hero-decoration">✳</span>
        </div>
      </section>

      <section className="home-intro">
        <span className="eyebrow">A WORLD OF STATIONERY</span>
        <h2>
          Made for different interests.
          <br />
          <em>Chosen to be yours.</em>
        </h2>
        <p>
          Whether you enjoy collecting stationery, writing notes,
          planning your days or finding thoughtful gifts, explore
          pieces across different themes and everyday essentials.
        </p>
      </section>

      <section className="home-collections">
        <div className="section-heading">
          <div>
            <span className="eyebrow">EXPLORE BY THEME</span>
            <h2>Find your collection</h2>
          </div>
          <Link to="/shop">View all products →</Link>
        </div>

        <div className="home-collection-grid">
          {collections.map(item => (
            <Link
              to={item.link}
              className={`home-collection-card collection-${item.name.toLowerCase()}`}
              key={item.name}
            >
              <span>{item.number} / COLLECTION</span>
              <div>
                <h3>{item.name}</h3>
                <p>{item.description}</p>
                <span className="collection-arrow">Explore collection →</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="home-featured">
        <div className="section-heading">
          <div>
            <span className="eyebrow">EXPLORE THE RANGE</span>
            <h2>Something for every story.</h2>
          </div>
          <Link to="/shop">Shop all products →</Link>
        </div>

        <div className="featured-grid">
          {products.map(([name, description]) => (
            <Link
              to={`/shop?type=${encodeURIComponent(name)}`}
              className="featured-item"
              key={name}
            >
              <div className="featured-placeholder">
                <span>{name}</span>
              </div>
              <h3>{name}</h3>
              <p>{description}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="home-journal">
        <div>
          <span className="eyebrow">THE INKANDRIYA JOURNAL</span>
          <h2>
            Beyond the products.
            <br />
            <em>Explore the stories.</em>
          </h2>
          <p>
            The Journal is a space for articles, ideas and inspiration.
            Take a break, discover something interesting and explore
            more of the world behind InkAndRiya.
          </p>
          <Link to="/journal" className="primary-btn">
            Read the Journal →
          </Link>
        </div>

        <div className="journal-art">
          <span>NOTES FROM</span>
          <h2>the little<br />things.</h2>
          <span>INKANDRIYA JOURNAL</span>
        </div>
      </section>

      <section className="home-newsletter">
        <span className="eyebrow">STAY CONNECTED</span>
        <h2>
          Keep in touch with
          <br />
          <em>InkAndRiya.</em>
        </h2>
        <p>
          Explore our latest collections, discover new products
          and stay connected with the world of InkAndRiya.
        </p>
        <Link to="/shop" className="newsletter-link">
          Explore the shop →
        </Link>
      </section>

    </main>
  )
}

export default Home
