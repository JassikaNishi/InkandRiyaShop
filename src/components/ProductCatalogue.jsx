
import { useState } from 'react'
import './ProductCatalogue.css'

const products = [
  { id: 1, name: 'Storybook Bookmark', category: 'Civilian', type: 'Bookmarks', price: 149 },
  { id: 2, name: 'Vintage Military Postcard', category: 'Military', type: 'Postcards', price: 199 },
  { id: 3, name: 'Everyday Moments Calendar', category: 'Civilian', type: 'Calendars', price: 349 },
  { id: 4, name: 'Heritage Patch', category: 'Military', type: 'Patches', price: 179 },
  { id: 5, name: 'Little Stories Greeting Card', category: 'Mix', type: 'Greeting Cards', price: 99 },
  { id: 6, name: 'Illustrated Tote Bag', category: 'Mix', type: 'Tote Bags', price: 399 },
]

function ProductCatalogue({ onAddToCart }) {
  const [category, setCategory] = useState('All')
  const [search, setSearch] = useState('')
  const [type, setType] = useState('All')
  const [wishlist, setWishlist] = useState([])

  const filteredProducts = products.filter(product =>
    (category === 'All' || product.category === category) &&
    (type === 'All' || product.type === type) &&
    product.name.toLowerCase().includes(search.toLowerCase())
  )

  function toggleWishlist(id) {
    setWishlist(current =>
      current.includes(id)
        ? current.filter(item => item !== id)
        : [...current, id]
    )
  }

  return (
    <section className="catalogue" id="shop">
      <p className="eyebrow">THE INKANDRIYA COLLECTION</p>
      <h2>Find your little story.</h2>

      <input
        className="catalogue-search"
        type="search"
        placeholder="Search stationery..."
        value={search}
        onChange={e => setSearch(e.target.value)}
      />

      <div className="category-tabs">
        {['All', 'Military', 'Civilian', 'Mix'].map(item => (
          <button
            key={item}
            className={category === item ? 'active' : ''}
            onClick={() => setCategory(item)}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="product-filters">
        <label htmlFor="product-type">Shop by product:</label>
        <select
          id="product-type"
          value={type}
          onChange={e => setType(e.target.value)}
        >
          {['All', 'Calendars', 'Bookmarks', 'Patches',
            'Postcards', 'Greeting Cards', 'Tote Bags'].map(item => (
            <option key={item} value={item}>
              {item === 'All' ? 'All products' : item}
            </option>
          ))}
        </select>
      </div>

      <div className="product-grid">
        {filteredProducts.map(product => (
          <article className="product-card" key={product.id}>
            <div className="product-placeholder">
              {product.type}
            </div>

            <button
              className={`wishlist-btn ${wishlist.includes(product.id) ? 'selected' : ''}`}
              onClick={() => toggleWishlist(product.id)}
              aria-label="Toggle wishlist"
            >
              {wishlist.includes(product.id) ? '♥' : '♡'}
            </button>

            <p className="product-category">{product.category}</p>
            <h3>{product.name}</h3>
            <p>₹{product.price}</p>

            <button
              className="add-cart-btn"
              onClick={() => onAddToCart(product)}
            >
              Add to bag
            </button>
          </article>
        ))}
      </div>

      {filteredProducts.length === 0 && (
        <p className="empty-products">
          No products found. Try another search.
        </p>
      )}
    </section>
  )
}

export default ProductCatalogue
