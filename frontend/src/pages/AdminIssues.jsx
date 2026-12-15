import { useState, useEffect } from 'react';

const EMPTY_FORM = { title: '', body: '' };

function AdminIssues() {
  const [issues, setIssues] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  function loadIssues() {
    fetch('/api/admin/issues')
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Kunde inte hämta issues');
        return data;
      })
      .then(setIssues)
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    loadIssues();
  }, []);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);

    try {
      const response = await fetch('/api/admin/issues', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Kunde inte skapa issue');
      }

      setNotice(`Issue #${data.number} skapades.`);
      setForm(EMPTY_FORM);
      setIssues((current) => [data, ...(current ?? [])]);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <h1>Admin – Issues</h1>
      <p className="search-meta">Rapportera fel och förbättringar. De hamnar som issues i shoppens GitHub-repo.</p>

      {error && <p className="error-text">Fel: {error}</p>}
      {notice && <p className="notice-text">{notice}</p>}

      <form className="form-card" onSubmit={handleSubmit}>
        <label>Rubrik
          <input name="title" value={form.title} onChange={handleChange} minLength={3} maxLength={200} required />
        </label>
        <label>Beskrivning
          <textarea name="body" value={form.body} onChange={handleChange} maxLength={5000} rows={5} />
        </label>
        <button type="submit" className="btn" disabled={submitting}>
          {submitting ? 'Skapar...' : 'Skapa issue'}
        </button>
      </form>

      <h2>Öppna issues</h2>
      {!issues && !error && <p>Hämtar issues...</p>}
      {issues?.length === 0 && <p className="empty-state">Inga öppna issues.</p>}
      {issues?.length > 0 && (
        <table className="data-table">
          <thead>
            <tr>
              <th>Nr</th>
              <th>Rubrik</th>
              <th>Skapad</th>
              <th>Av</th>
            </tr>
          </thead>
          <tbody>
            {issues.map((issue) => (
              <tr key={issue.number}>
                <td>#{issue.number}</td>
                <td><a href={issue.url} target="_blank" rel="noreferrer">{issue.title}</a></td>
                <td>{new Date(issue.createdAt).toLocaleDateString('sv-SE')}</td>
                <td>{issue.author}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default AdminIssues;
