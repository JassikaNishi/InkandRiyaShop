
import './ShopSidebar.css'

function ShopSidebar({ filters, onFilterChange, onClear }) {
  const updateFilter = (name, value) => {
    onFilterChange({ ...filters, [name]: value })
  }

  return (
    <aside className="shop-sidebar">
      <div className="sidebar-heading">
        <h2>Filters</h2>
        <button onClick={onClear}>Clear all</button>
      </div>

      <div className="sidebar-section">
        <h3>Collection</h3>
        <select
          value={filters.collection}
          onChange={(e) => updateFilter('collection', e.target.value)}
        >
          <option value="All">All Collections</option>
          <option value="Military">Military</option>
          <option value="Civilian">Civilian</option>
          <option value="Mix">Mix</option>
        </select>
      </div>

      <div className="sidebar-section">
        <h3>Product Type</h3>
        <select
          value={filters.type}
          onChange={(e) => updateFilter('type', e.target.value)}
        >
          <option value="All">All Types</option>
          <option value="Calendars">Calendars</option>
          <option value="Bookmarks">Bookmarks</option>
          <option value="Patches">Patches</option>
          <option value="Postcards">Postcards</option>
          <option value="Greeting Cards">Greeting Cards</option>
          <option value="Tote Bags">Tote Bags</option>
        </select>
      </div>

      <div className="sidebar-section">
        <h3>Maximum Price</h3>
        <input
          type="range"
          min="0"
          max="2000"
          step="50"
          value={filters.maxPrice}
          onChange={(e) =>
            updateFilter('maxPrice', Number(e.target.value))
          }
        />
        <p>Up to ₹{filters.maxPrice}</p>
      </div>

      <div className="sidebar-section">
        <h3>Sort By</h3>
        <select
          value={filters.sort}
          onChange={(e) => updateFilter('sort', e.target.value)}
        >
          <option value="Featured">Featured</option>
          <option value="Price Low to High">Price: Low to High</option>
          <option value="Price High to Low">Price: High to Low</option>
          <option value="Name A-Z">Name: A-Z</option>
        </select>
      </div>
    </aside>
  )
}

export default ShopSidebar
