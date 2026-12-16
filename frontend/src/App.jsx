import { BrowserRouter, Routes, Route, Link, NavLink } from 'react-router-dom';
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
import CartToast from './components/CartToast.jsx';
import { useAuth } from './context/AuthContext.jsx';

function SiteHeader() {
  const { cartItems, lastAdded } = useCart();
  const { user, logout } = useAuth();
  const itemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <header className="site-header">
      <div className="top-bar">Skolprojekt – inga riktiga köp · Leverans med PostNord</div>
      <nav className="nav" aria-label="Huvudmeny">
        <Link to="/" className="nav-brand">E-handel</Link>
        <div className="nav-links">
          <NavLink to="/" end>Produkter</NavLink>
        </div>
        <div className="nav-links">
          {user ? (
            <>
              <NavLink to="/mina-sidor">Mina sidor</NavLink>
              <span className="nav-user">{user.name}</span>
              <button className="btn btn-secondary btn-small" onClick={logout}>Logga ut</button>
            </>
          ) : (
            <NavLink to="/logga-in">Logga in</NavLink>
          )}
          <NavLink to="/varukorg" aria-label={`Varukorg, ${itemCount} varor`}>
            Varukorg{' '}
            <span key={lastAdded?.addedAt ?? 'start'} className={lastAdded ? 'nav-cart-count bump' : 'nav-cart-count'}>
              {itemCount}
            </span>
          </NavLink>
        </div>
      </nav>
      {user?.role === 'admin' && (
        <div className="admin-bar">
          <nav className="nav-links" aria-label="Adminmeny">
            <NavLink to="/admin/produkter">Admin: Produkter</NavLink>
            <NavLink to="/admin/ordrar">Admin: Ordrar</NavLink>
            <NavLink to="/admin/issues">Admin: Issues</NavLink>
          </nav>
        </div>
      )}
    </header>
  );
}

function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <span className="footer-brand">E-handel</span>
        <div className="footer-columns">
          <div className="footer-column">
            <span className="footer-heading">Handla</span>
            <Link to="/">Produkter</Link>
            <Link to="/varukorg">Varukorg</Link>
          </div>
          <div className="footer-column">
            <span className="footer-heading">Konto</span>
            <Link to="/logga-in">Logga in</Link>
            <Link to="/registrera">Skapa konto</Link>
            <Link to="/mina-sidor">Mina sidor</Link>
          </div>
          <div className="footer-column">
            <span className="footer-heading">Om sidan</span>
            <Link to="/integritet">Integritet</Link>
          </div>
        </div>
      </div>
      <div className="footer-bottom">Skolprojekt av Marcus Högvall · Betalning via Stripe · Leverans med PostNord</div>
    </footer>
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
          <SiteHeader />
          <CartToast />
          <main className="app-shell">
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
          </main>
          <SiteFooter />
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
