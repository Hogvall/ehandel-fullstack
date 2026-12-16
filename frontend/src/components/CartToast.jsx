import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { formatPrice } from '../utils/format.js';

const TOAST_DURATION_MS = 4500;

function CartToast() {
  const { lastAdded, dismissLastAdded } = useCart();

  useEffect(() => {
    if (!lastAdded) return;
    const timer = setTimeout(dismissLastAdded, TOAST_DURATION_MS);
    return () => clearTimeout(timer);
  }, [lastAdded, dismissLastAdded]);

  return (
    <div className="cart-toast-region" role="status">
      {lastAdded && (
        <div className="cart-toast" key={lastAdded.addedAt}>
          <div className="cart-toast-body">
            <div className="cart-toast-thumb" aria-hidden="true">
              {lastAdded.product.image_url && <img src={lastAdded.product.image_url} alt="" />}
            </div>
            <div className="cart-toast-text">
              <span className="cart-toast-label">Tillagd i varukorgen</span>
              <span>{lastAdded.product.name}</span>
              <span className="cart-toast-price">{formatPrice(lastAdded.product.price)}</span>
            </div>
            <button type="button" className="cart-toast-close" onClick={dismissLastAdded} aria-label="Stäng">
              ×
            </button>
          </div>
          <div className="cart-toast-actions">
            <Link to="/varukorg" className="btn btn-secondary btn-small" onClick={dismissLastAdded}>
              Visa varukorg
            </Link>
            <Link to="/kassa" className="btn btn-small" onClick={dismissLastAdded}>
              Till kassan
            </Link>
          </div>
          <div className="cart-toast-timer" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}

export default CartToast;
