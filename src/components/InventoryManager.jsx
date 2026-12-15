
function InventoryManager({
  product,
  stockForm,
  setStockForm,
  onSubmit,
  onCancel,
}) {
  return (
    <form className="admin-form" onSubmit={onSubmit}>
      <h3>Manage Stock: {product.name}</h3>

      <label>Movement</label>
      <select
        value={stockForm.movement_type}
        onChange={(e) =>
          setStockForm({
            ...stockForm,
            movement_type: e.target.value,
          })
        }
      >
        <option value="in">Add stock</option>
        <option value="out">Remove stock</option>
      </select>

      <label>Quantity</label>
      <input
        type="number"
        min="1"
        step="1"
        value={stockForm.quantity}
        onChange={(e) =>
          setStockForm({
            ...stockForm,
            quantity: e.target.value,
          })
        }
        required
      />

      <label>Reason (optional)</label>
      <input
        value={stockForm.reason}
        onChange={(e) =>
          setStockForm({
            ...stockForm,
            reason: e.target.value,
          })
        }
      />

      <div className="admin-form-actions">
        <button type="submit" className="admin-primary-button">
          Update Stock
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

export default InventoryManager;
