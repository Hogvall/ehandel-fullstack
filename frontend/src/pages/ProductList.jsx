import { useState, useEffect, useRef } from 'react';
import { useCart } from '../context/CartContext.jsx';
import HomeHero from '../components/HomeHero.jsx';
import { formatPrice } from '../utils/format.js';

const PAGE_SIZE = 12;

const CATEGORY_TILES = [
  { name: 'T-shirts', image: '/media/kategori-tshirts.jpg', alt: 'Vit t-shirt på galge' },
  { name: 'Hoodies', image: '/media/kategori-hoodies.jpg', alt: 'Hög med vikta tröjor' },
  { name: 'Byxor', image: '/media/kategori-byxor.jpg', alt: 'Byxor med uppvikta ben och vita sneakers' },
];

const ADDED_FEEDBACK_MS = 1600;

function ProductList() {
  const [searchText, setSearchText] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [inStock, setInStock] = useState(false);
  const [sort, setSort] = useState('relevance');
  const [page, setPage] = useState(1);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [justAddedId, setJustAddedId] = useState(null);
  const addedTimerRef = useRef(null);
  const { addToCart } = useCart();

  useEffect(() => {
    return () => clearTimeout(addedTimerRef.current);
  }, []);

  useEffect(() => {
    fetch('/api/search/categories')
      .then((response) => (response.ok ? response.json() : []))
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    const params = new URLSearchParams({
      q: query,
      sort,
      page: String(page),
      pageSize: String(PAGE_SIZE),
    });
    if (category) params.set('category', category);
    if (inStock) params.set('inStock', 'true');

    setLoading(true);
    setError(null);

    fetch(`/api/search?${params}`, { signal: controller.signal })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || 'Sökningen misslyckades');
        }
        return data;
      })
      .then((data) => {
        setProducts(data.data);
        setMeta(data.meta);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(err.message);
        setLoading(false);
      });

    return () => controller.abort();
  }, [query, category, inStock, sort, page]);

  function handleSearch(e) {
    e.preventDefault();
    setPage(1);
    setQuery(searchText.trim());
  }

  function handleCategoryChange(e) {
    setCategory(e.target.value);
    setPage(1);
  }

  function handleAddToCart(product) {
    addToCart(product);
    setJustAddedId(product.id);
    clearTimeout(addedTimerRef.current);
    addedTimerRef.current = setTimeout(() => setJustAddedId(null), ADDED_FEEDBACK_MS);
  }

  function handleTileClick(name) {
    setCategory(name);
    setPage(1);
    document.getElementById('produkter').scrollIntoView({ behavior: 'smooth' });
  }

  function handleSortChange(e) {
    setSort(e.target.value);
    setPage(1);
  }

  function handleInStockChange(e) {
    setInStock(e.target.checked);
    setPage(1);
  }

  return (
    <div>
      <HomeHero />

      <section className="category-tiles" aria-label="Kategorier">
        {CATEGORY_TILES.map((tile) => (
          <button type="button" className="category-tile" key={tile.name} onClick={() => handleTileClick(tile.name)}>
            <img src={tile.image} alt={tile.alt} loading="lazy" />
            <span>{tile.name}</span>
          </button>
        ))}
      </section>

      <section id="produkter">
        <h2>Alla produkter</h2>

        <form className="search-bar" onSubmit={handleSearch}>
          <input
            type="search"
            placeholder="Sök produkter..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            maxLength={100}
          />
          <button type="submit" className="btn">Sök</button>

          <select value={category} onChange={handleCategoryChange}>
            <option value="">Alla kategorier</option>
            {categories.map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>

          <select value={sort} onChange={handleSortChange}>
            <option value="relevance">Relevans</option>
            <option value="price_asc">Pris: lägst först</option>
            <option value="price_desc">Pris: högst först</option>
          </select>

          <label>
            <input type="checkbox" checked={inStock} onChange={handleInStockChange} /> Endast i lager
          </label>
        </form>

        {error && <p className="error-text">{error}</p>}
        {loading && <p>Laddar produkter...</p>}

        {!loading && !error && meta && (
          <>
            <p className="search-meta">
              {meta.total} {meta.total === 1 ? 'träff' : 'träffar'}
            </p>

            {products.length === 0 ? (
              <p className="empty-state">Inga produkter hittades.</p>
            ) : (
              <div className="product-grid">
                {products.map((product) => (
                  <div className="product-card" key={product.id}>
                    <img
                      src={product.image_url || 'https://picsum.photos/seed/' + product.id + '/400/300'}
                      alt={product.name}
                    />
                    <div className="product-card-body">
                      <span className="product-name">{product.name}</span>
                      <span className="product-desc">{product.category}</span>
                      <span className="product-price">{formatPrice(product.price)}</span>
                      <button className="btn" onClick={() => handleAddToCart(product)} disabled={product.stock === 0}>
                        {product.stock === 0 && 'Slut i lager'}
                        {product.stock > 0 && justAddedId === product.id && (
                          <>
                            <svg className="check-icon" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M4 12.5l5 5L20 6.5" />
                            </svg>
                            Tillagd
                          </>
                        )}
                        {product.stock > 0 && justAddedId !== product.id && 'Lägg i varukorg'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {meta.totalPages > 1 && (
              <div className="pagination">
                <button className="btn btn-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  Föregående
                </button>
                <span>Sida {meta.page} av {meta.totalPages}</span>
                <button
                  className="btn btn-secondary"
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage(page + 1)}
                >
                  Nästa
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

export default ProductList;