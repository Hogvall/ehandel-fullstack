import { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const LOGIN_ERRORS = {
  avbruten: 'Inloggningen med Google avbröts.',
  ogiltig: 'Inloggningen kunde inte verifieras. Försök igen.',
  'epost-finns': 'Det finns redan ett konto med den här e-postadressen. Logga in med e-post och lösenord.',
  google: 'Google svarade inte som väntat. Försök igen om en stund.',
  github: 'GitHub svarade inte som väntat. Försök igen om en stund.',
  'inte-admin': 'Ditt GitHub-konto har inte adminbehörighet.',
};

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [searchParams] = useSearchParams();
  const { login } = useAuth();
  const navigate = useNavigate();

  const loginError = LOGIN_ERRORS[searchParams.get('fel')];

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  return (
    <div>
      <h1>Logga in</h1>

      {loginError && <p className="error-text">{loginError}</p>}
      {error && <p className="error-text">Fel: {error}</p>}

      <div className="form-card">
        <a className="btn" href="/api/auth/google">Logga in med Google</a>
        <p className="search-meta">
          Vi får ditt namn och din e-postadress från Google. <Link to="/integritet">Så hanterar vi dina uppgifter</Link>
        </p>
      </div>

      <form className="form-card" onSubmit={handleSubmit}>
        <label>E-post
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>Lösenord
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        <button type="submit" className="btn" disabled={submitting}>
          {submitting ? 'Loggar in...' : 'Logga in'}
        </button>
      </form>

      <p>Inget konto? <Link to="/registrera">Registrera dig</Link></p>

      <p className="search-meta">
        Administratör? <a href="/api/auth/github">Logga in med GitHub</a>
      </p>
    </div>
  );
}

export default Login;
