import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { CartProvider, useCart } from './context/CartContext.jsx';
import ProductList from './pages/ProductList.jsx';
import Cart from './pages/Cart.jsx';
import './App.css';
import Checkout from './pages/Checkout.jsx';
import OrderConfirmation from './pages/OrderConfirmation.jsx';
import AdminProducts from './pages/AdminProducts.jsx';
import AdminOrders from './pages/AdminOrders.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Privacy from './pages/Privacy.jsx';
import MyOrders from './pages/MyOrders.jsx';
import AdminIssues from './pages/AdminIssues.jsx';
import { useAuth } from './context/AuthContext.jsx';

function Nav() {
  const { cartItems } = useCart();
  const { user, logout } = useAuth();
  const itemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <nav className="nav">
      <Link to="/" className="nav-brand">E-handel</Link>
      <div className="nav-links">
        <Link to="/">Produkter</Link>
        <Link to="/varukorg">Varukorg <span className="nav-cart-count">{itemCount}</span></Link>
        {user?.role === 'admin' && (
          <>
            <Link to="/admin/produkter">Admin: Produkter</Link>
            <Link to="/admin/ordrar">Admin: Ordrar</Link>
            <Link to="/admin/issues">Admin: Issues</Link>
          </>
        )}
        {user ? (
          <>
            <Link to="/mina-sidor">Mina sidor</Link>
            <span>{user.name}</span>
            <button className="btn btn-secondary btn-small" onClick={logout}>Logga ut</button>
          </>
        ) : (
          <Link to="/logga-in">Logga in</Link>
        )}
      </div>
    </nav>
  );
}

function RequireAdmin({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <p>Laddar...</p>;
  }

  if (user?.role !== 'admin') {
    return (
      <div>
        <h1>Endast för administratörer</h1>
        <p className="empty-state">
          Den här sidan kräver att du är inloggad som administratör. <Link to="/logga-in">Logga in</Link>
        </p>
      </div>
    );
  }

  return children;
}

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <Nav />
          <div className="app-shell">
            <Routes>
              <Route path="/" element={<ProductList />} />
              <Route path="/varukorg" element={<Cart />} />
              <Route path="/kassa" element={<Checkout />} />
              <Route path="/orderbekraftelse/:orderId" element={<OrderConfirmation />} />
              <Route path="/admin/produkter" element={<RequireAdmin><AdminProducts /></RequireAdmin>} />
              <Route path="/admin/ordrar" element={<RequireAdmin><AdminOrders /></RequireAdmin>} />
              <Route path="/admin/issues" element={<RequireAdmin><AdminIssues /></RequireAdmin>} />
              <Route path="/logga-in" element={<Login />} />
              <Route path="/registrera" element={<Register />} />
              <Route path="/integritet" element={<Privacy />} />
              <Route path="/mina-sidor" element={<MyOrders />} />
            </Routes>
          </div>
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;