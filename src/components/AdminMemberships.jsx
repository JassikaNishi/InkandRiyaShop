
import { useEffect, useState } from "react";

const API = "http://localhost:5000/api";

function AdminMemberships() {
  const [memberships, setMemberships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchMemberships = async () => {
    try {
      const response = await fetch(`${API}/admin/memberships`, {
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch memberships");
      }

      setMemberships(data.memberships || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMemberships();
  }, []);

  const formatDate = (date) => {
    if (!date) return "—";
    return new Date(date).toLocaleDateString("en-IN");
  };

  if (loading) return <p>Loading memberships...</p>;
  if (error) return <p>{error}</p>;

  return (
    <div className="admin-section">
      <h2>Memberships</h2>
      <p>Total memberships: {memberships.length}</p>

      {memberships.length === 0 ? (
        <p>No memberships found.</p>
      ) : (
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Email</th>
                <th>Plan</th>
                <th>Amount</th>
                <th>Billing</th>
                <th>Status</th>
                <th>Started</th>
                <th>Expires</th>
              </tr>
            </thead>

            <tbody>
              {memberships.map((membership) => (
                <tr key={membership.subscription_id}>
                  <td>{membership.customer_name}</td>
                  <td>{membership.customer_email}</td>
                  <td>{membership.plan_name}</td>
                  <td>₹{Number(membership.amount).toFixed(2)}</td>
                  <td>{membership.billing_interval || "—"}</td>
                  <td>{membership.subscription_status}</td>
                  <td>{formatDate(membership.started_at)}</td>
                  <td>{formatDate(membership.expires_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default AdminMemberships;
