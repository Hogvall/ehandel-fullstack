import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

function MyOrders() {
  const { user, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (authLoading || !user) return;

    fetch('/api/orders/mine')
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Kunde inte hämta dina ordrar');
        return data;
      })
      .then(setOrders)
      .catch((err) => setError(err.message));
  }, [user, authLoading]);

  if (authLoading) {
    return <p>Laddar...</p>;
  }

  if (!user) {
    return (
      <div>
        <h1>Mina sidor</h1>
        <p className="empty-state">
          Du behöver <Link to="/logga-in">logga in</Link> för att se dina ordrar.
        </p>
      </div>
    );
  }

  return (
    <div>
      <h1>Mina sidor</h1>
      <p>Inloggad som {user.name}{user.email && ` (${user.email})`}</p>

      <h2>Mina ordrar</h2>
      {error && <p className="error-text">{error}</p>}
      {!orders && !error && <p>Hämtar ordrar...</p>}
      {orders?.length === 0 && <p className="empty-state">Du har inga ordrar än.</p>}

      {orders?.length > 0 && (
        <table className="data-table">
          <thead>
            <tr>
              <th>Order</th>
              <th>Datum</th>
              <th>Totalt</th>
              <th>Betalning</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td><Link to={`/orderbekraftelse/${order.id}`}>{order.id}</Link></td>
                <td>{new Date(order.created_at).toLocaleDateString('sv-SE')}</td>
                <td>{Number(order.total).toFixed(2)} kr</td>
                <td>{order.payment_status}</td>
                <td>{order.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default MyOrders;
