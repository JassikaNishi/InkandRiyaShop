
import { useEffect, useState } from "react";

const API = "http://localhost:5000/api";

function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  const fetchOrders = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API}/admin/orders`, {
        credentials: "include",
      });
      const data = await response.json();

      if (!response.ok) throw new Error(data.message || "Unable to fetch orders");

      setOrders(data.orders || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const nextStatus = {
    confirmed: "processing",
    processing: "shipped",
    shipped: "delivered",
  };

  const updateOrderStatus = async (order, newStatus) => {
    if (!newStatus) return;

    setUpdatingId(order.order_id);
    setMessage("");

    try {
      const response = await fetch(
        `${API}/admin/orders/${order.order_id}/status`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ order_status: newStatus }),
        }
      );

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to update order");

      setMessage(`Order ${order.order_number} updated to ${newStatus}.`);
      await fetchOrders();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCancelOrder = (order) => {
    if (
      window.confirm(`Cancel unpaid order ${order.order_number}?`)
    ) {
      updateOrderStatus(order, "cancelled");
    }
  };


  const checkRefundStatus = async (order) => {
  setUpdatingId(order.order_id);
  setMessage("");

  try {
    const response = await fetch(
      `${API}/admin/orders/${order.order_id}/refund-status`,
      { credentials: "include" }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to check refund.");
    }

    setMessage(data.message);
    await fetchOrders();
  } catch (err) {
    setMessage(err.message);
  } finally {
    setUpdatingId(null);
  }
};

  const handleRefund = async (order) => {
    const confirmed = window.confirm(
      `Initiate a FULL refund of ${formatPrice(order.total_amount)} for order ${order.order_number}?`
    );

    if (!confirmed) return;

    setUpdatingId(order.order_id);
    setMessage("");

    try {
      const response = await fetch(
        `${API}/admin/orders/${order.order_id}/refund`,
        {
          method: "POST",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Refund could not be initiated.");
      }

      setMessage(data.message);
      await fetchOrders();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const formatDate = (date) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  const formatPrice = (amount) =>
    `₹${Number(amount).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
    })}`;

  return (
    <div className="admin-content">
      <div className="admin-product-heading">
        <p>View customer orders and manage deliveries.</p>
        <button
          className="admin-secondary-button"
          onClick={fetchOrders}
          disabled={loading}
        >
          Refresh Orders
        </button>
      </div>

      {message && <p className="admin-message">{message}</p>}
      {error && <p className="admin-error">{error}</p>}

      {loading ? (
        <p>Loading orders...</p>
      ) : orders.length === 0 ? (
        <p>No orders found yet.</p>
      ) : (
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Date</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Order Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {orders.map((order) => (
                <>
                  <tr key={order.order_id}>
                    <td><strong>{order.order_number}</strong></td>
                    <td>
                      {order.customer_name}
                      <br />
                      <small>{order.customer_email}</small>
                    </td>
                    <td>{formatDate(order.created_at)}</td>
                    <td>{formatPrice(order.total_amount)}</td>
                    <td>
                      <span className={`admin-status ${order.payment_status}`}>
                        {order.payment_status}
                      </span>
                    </td>
                    <td>
                      <span className={`admin-status ${order.order_status}`}>
                        {order.order_status}
                      </span>
                    </td>
                    <td>
                      <button
                        className="admin-secondary-button"
                        onClick={() =>
                          setSelectedOrder(
                            selectedOrder === order.order_id
                              ? null
                              : order.order_id
                          )
                        }
                      >
                        {selectedOrder === order.order_id
                          ? "Hide Details"
                          : "View Details"}
                      </button>

                      {nextStatus[order.order_status] &&
                        order.payment_status === "paid" && (
                          <button
                            className="admin-primary-button"
                            disabled={updatingId === order.order_id}
                            onClick={() =>
                              updateOrderStatus(
                                order,
                                nextStatus[order.order_status]
                              )
                            }
                          >
                            {updatingId === order.order_id
                              ? "Updating..."
                              : `Mark ${nextStatus[order.order_status]}`}
                          </button>
                        )}

                      {order.order_status === "pending" &&
                        ["pending", "failed"].includes(order.payment_status) && (
                          <button
                            className="admin-secondary-button"
                            disabled={updatingId === order.order_id}
                            onClick={() => handleCancelOrder(order)}
                          >
                            Cancel Order
                          </button>
                        )}
{["processing", "pending"].includes(
  order.payment_details?.refund_status
) && (
  <button
    className="admin-secondary-button"
    disabled={updatingId === order.order_id}
    onClick={() => checkRefundStatus(order)}
  >
    {updatingId === order.order_id
      ? "Checking..."
      : "Check Refund Status"}
  </button>
)}
                      {["confirmed", "processing"].includes(order.order_status) &&
                        order.payment_status === "paid" && (
                          <button
                            className="admin-secondary-button"
                            disabled={updatingId === order.order_id}
                            onClick={() => handleRefund(order)}
                          >
                            {updatingId === order.order_id
                              ? "Processing..."
                              : "Refund & Cancel"}
                          </button>
                          
                        )}
                    </td>
                  </tr>

                  {selectedOrder === order.order_id && (
                    <tr key={`${order.order_id}-details`}>
                      <td colSpan="7">
                        <div className="admin-order-details">
                          <h3>Order Details</h3>
                          <h4>Items</h4>

                          {order.items?.map((item, index) => (
                            <div key={index} className="admin-order-item">
                              <span>{item.product_name} × {item.quantity}</span>
                              <span>{formatPrice(item.subtotal)}</span>
                            </div>
                          ))}

                          <h4>Delivery Address</h4>
                          {order.delivery_address ? (
                            <>
                              <p>
                                {order.delivery_address.address_line1}
                                {order.delivery_address.address_line2 &&
                                  `, ${order.delivery_address.address_line2}`}
                                , {order.delivery_address.city},{" "}
                                {order.delivery_address.state} -{" "}
                                {order.delivery_address.pincode},{" "}
                                {order.delivery_address.country}
                              </p>
                              <p>
                                <strong>Phone:</strong>{" "}
                                {order.delivery_address.phone_number || "Not provided"}
                              </p>
                            </>
                          ) : (
                            <p>Delivery address unavailable.</p>
                          )}

                          <h4>Payment Information</h4>
                          <p>
                            Method: {order.payment_details?.payment_method || "N/A"}
                          </p>
                          <p>
                            Gateway: {order.payment_details?.payment_gateway || "N/A"}
                          </p>
                          <p>
                            Payment ID: {order.payment_details?.gateway_payment_id || "N/A"}
                          </p>
                          <p>
                            Paid At: {order.payment_details?.paid_at
                              ? formatDate(order.payment_details.paid_at)
                              : "Not paid"}
                          </p>
                          <p>
                            Refund Status: {order.payment_details?.refund_status || "Not refunded"}
                          </p>
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default AdminOrders;
