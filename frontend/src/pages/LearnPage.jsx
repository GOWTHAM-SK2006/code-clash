import React, { useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import { api } from '../services/api';

export default function LearnPage() {
  const [view, setView] = useState('languages'); // languages | topics | lessons
  const [languages, setLanguages] = useState([]);
  const [topics, setTopics] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [selectedLang, setSelectedLang] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getLanguages()
      .then((langs) => setLanguages(Array.isArray(langs) ? langs : []))
      .catch(() => setError('Could not load languages.'))
      .finally(() => setLoading(false));
  }, []);

  const openTopics = async (lang) => {
    setSelectedLang(lang);
    setView('topics');
    setLoading(true);
    setError('');
    try {
      const data = await api.getTopics(lang.id);
      setTopics(Array.isArray(data) ? data : []);
    } catch {
      setError('Could not load topics.');
    } finally {
      setLoading(false);
    }
  };

  const openLessons = async (topic) => {
    setSelectedTopic(topic);
    setView('lessons');
    setLoading(true);
    setError('');
    try {
      const data = await api.getLessons(topic.id);
      setLessons(Array.isArray(data) ? data : []);
    } catch {
      setError('Could not load lessons.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <Navbar activePage="learn" />

      <main className="page-content">
        <div className="container">
          <div className="page-header">
            <h1>Learn Programming</h1>
            <p>Master programming with structured courses and hands-on exercises.</p>
          </div>

          {view === 'languages' && (
            <div>
              {loading ? (
                <div className="spinner"></div>
              ) : error ? (
                <div className="empty-state">
                  <p>{error}</p>
                </div>
              ) : (
                <div className="languages-grid">
                  {languages.map((l) => (
                    <div key={l.id} className="language-card" onClick={() => openTopics(l)}>
                      <span className="lang-icon">{l.icon || '📄'}</span>
                      <h3>{l.name}</h3>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {view === 'topics' && (
            <div>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ marginBottom: '1.5rem' }}
                onClick={() => setView('languages')}
              >
                ← Back to Languages
              </button>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1rem' }}>
                {selectedLang?.name} Topics
              </h2>
              {loading ? (
                <div className="spinner"></div>
              ) : error ? (
                <div className="empty-state">
                  <p>{error}</p>
                </div>
              ) : topics.length === 0 ? (
                <div className="empty-state">
                  <p>No topics yet for this language.</p>
                </div>
              ) : (
                <div className="topics-list">
                  {topics.map((t) => {
                    const diff = (t.difficulty || '').toLowerCase();
                    const badgeType = diff === 'beginner' ? 'easy' : diff === 'intermediate' ? 'medium' : 'hard';
                    return (
                      <div key={t.id} className="topic-item" onClick={() => openLessons(t)}>
                        <div>
                          <h3 style={{ fontWeight: 600 }}>{t.title}</h3>
                          <p style={{ color: 'var(--text-secondary)', fontSize: '0.8125rem', marginTop: '0.25rem' }}>
                            {t.description || ''}
                          </p>
                        </div>
                        <span className={`badge badge-${badgeType}`}>{t.difficulty || ''}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {view === 'lessons' && (
            <div>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ marginBottom: '1.5rem' }}
                onClick={() => selectedLang && openTopics(selectedLang)}
              >
                ← Back to Topics
              </button>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1rem' }}>{selectedTopic?.title}</h2>
              {loading ? (
                <div className="spinner"></div>
              ) : error ? (
                <div className="empty-state">
                  <p>{error}</p>
                </div>
              ) : lessons.length === 0 ? (
                <div className="empty-state">
                  <p>No lessons yet for this topic.</p>
                </div>
              ) : (
                lessons.map((l, i) => (
                  <div key={l.id || i} className="card" style={{ marginBottom: '1rem' }}>
                    <h3 style={{ fontWeight: 700, marginBottom: '0.75rem', color: 'var(--accent)' }}>
                      Lesson {i + 1}: {l.title}
                    </h3>
                    <div style={{ color: 'var(--text-secondary)', lineHeight: 1.8, marginBottom: '1rem' }}>
                      {l.content || ''}
                    </div>
                    {l.codeExample && (
                      <div style={{ marginBottom: '1rem' }}>
                        <h4
                          style={{
                            fontSize: '0.8125rem',
                            fontWeight: 600,
                            color: 'var(--text-secondary)',
                            marginBottom: '0.5rem',
                            textTransform: 'uppercase',
                          }}
                        >
                          Example
                        </h4>
                        <pre
                          style={{
                            background: '#0D0D0D',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--radius-sm)',
                            padding: '1rem',
                            fontFamily: "'JetBrains Mono', monospace",
                            fontSize: '0.8125rem',
                            overflowX: 'auto',
                            color: '#E0E0E0',
                          }}
                        >
                          {l.codeExample}
                        </pre>
                      </div>
                    )}
                    {l.exercise && (
                      <div
                        style={{
                          background: 'var(--accent-subtle)',
                          border: '1px solid rgba(255,107,0,0.15)',
                          borderRadius: 'var(--radius-sm)',
                          padding: '1rem',
                        }}
                      >
                        <h4 style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--accent)', marginBottom: '0.5rem' }}>
                          💡 Exercise
                        </h4>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>{l.exercise}</p>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

