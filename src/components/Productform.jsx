
function Productform({
  form,
  editingId,
  collections,
  categories,
  onChange,
  onSubmit,
  onCancel,
}) {
  return (
    <form className="admin-form" onSubmit={onSubmit}>
      <h3>{editingId ? "Edit Product" : "Add New Product"}</h3>

      <label>Product Name</label>
      <input
        name="name"
        value={form.name}
        onChange={onChange}
        required
      />

      <label>Description</label>
      <textarea
        name="description"
        value={form.description}
        onChange={onChange}
      />

      <label>SKU</label>
      <input
        name="sku"
        value={form.sku}
        onChange={onChange}
        required
      />

      <label>Price (₹)</label>
      <input
        type="number"
        name="price"
        min="0"
        step="0.01"
        value={form.price}
        onChange={onChange}
        required
      />

      {!editingId && (
        <>
          <label>Initial Stock Quantity</label>
          <input
            type="number"
            name="stock_quantity"
            min="0"
            step="1"
            value={form.stock_quantity}
            onChange={onChange}
            required
          />
        </>
      )}

      <label>Collection</label>
      <select
        name="collection_id"
        value={form.collection_id}
        onChange={onChange}
      >
        <option value="">Select collection</option>
        {collections
          .filter((item) => item.is_active)
          .map((item) => (
            <option key={item.collection_id} value={item.collection_id}>
              {item.name}
            </option>
          ))}
      </select>

      <label>Category</label>
      <select
        name="category_id"
        value={form.category_id}
        onChange={onChange}
      >
        <option value="">Select category</option>
        {categories
          .filter((item) => item.is_active)
          .map((item) => (
            <option key={item.category_id} value={item.category_id}>
              {item.name}
            </option>
          ))}
      </select>

      <div className="admin-form-actions">
        <button type="submit" className="admin-primary-button">
          {editingId ? "Save Changes" : "Add Product"}
        </button>

        <button
          type="button"
          className="admin-secondary-button"
          onClick={onCancel}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export default Productform;
