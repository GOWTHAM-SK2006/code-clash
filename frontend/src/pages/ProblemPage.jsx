import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function ProblemPage() {
  const [searchParams] = useSearchParams();
  const problemId = searchParams.get('id');
  const eventId = searchParams.get('eventId');
  const navigate = useNavigate();
  const { isLoggedIn } = useAuth();

  const [problem, setProblem] = useState(null);
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [output, setOutput] = useState(null);

  useEffect(() => {
    if (!problemId) {
      navigate(eventId ? `/contest?eventId=${eventId}` : '/dashboard', { replace: true });
      return;
    }

    api
      .getProblem(problemId)
      .then((p) => {
        setProblem(p);
        if (p.starterCode) setCode(p.starterCode);
      })
      .catch(() => setProblem(null))
      .finally(() => setLoading(false));
  }, [problemId, eventId, navigate]);

  const runCode = () => {
    setOutput({
      color: 'var(--text-secondary)',
      text: '⏳ Running your code... (Note: Full code execution requires Docker sandbox setup)',
    });
  };

  const submitCode = async () => {
    if (!isLoggedIn) {
      navigate('/login');
      return;
    }
    try {
      const result = await api.submitCode(problemId, code, 'python');
      if (result.status === 'ACCEPTED') {
        setOutput({
          color: 'var(--success)',
          text: `✅ ${result.output}\n\nCoins earned: +${problem?.points || 0} 🪙`,
        });
      } else {
        setOutput({
          color: 'var(--danger)',
          text: `❌ ${result.status}\n\n${result.output}`,
        });
      }
    } catch (e) {
      setOutput({ color: 'var(--danger)', text: `Error: ${e.message}` });
    }
  };

  return (
    <div>
      <Navbar activePage="problems" />

      <main className="page-content">
        <div className="container">
          {eventId && (
            <Link to={`/contest?eventId=${eventId}`} className="btn btn-ghost" style={{ marginBottom: '1rem' }}>
              ← Back to Contest Arena
            </Link>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card">
              {loading ? (
                <div className="spinner"></div>
              ) : !problem ? (
                <div className="empty-state">
                  <p>Problem not found.</p>
                </div>
              ) : (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                    <span className={`badge badge-${(problem.difficulty || 'easy').toLowerCase()}`}>
                      {problem.difficulty}
                    </span>
                    <span style={{ color: 'var(--accent)', fontWeight: 600, fontSize: '0.8125rem' }}>
                      🪙 {problem.points} pts
                    </span>
                  </div>
                  <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '1rem' }}>{problem.title}</h2>
                  <div style={{ color: 'var(--text-secondary)', lineHeight: 1.8, marginBottom: '1.5rem', whiteSpace: 'pre-wrap' }}>
                    {problem.description}
                  </div>
                  {problem.testCases && (
                    <div style={{ background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-sm)', padding: '1rem' }}>
                      <h4
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          color: 'var(--text-secondary)',
                          textTransform: 'uppercase',
                          marginBottom: '0.5rem',
                        }}
                      >
                        Test Cases
                      </h4>
                      <pre
                        style={{
                          fontFamily: "'JetBrains Mono', monospace",
                          fontSize: '0.8125rem',
                          color: '#E0E0E0',
                          whiteSpace: 'pre-wrap',
                        }}
                      >
                        {problem.testCases}
                      </pre>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                <h3 style={{ fontWeight: 700 }}>Code Editor</h3>
              </div>
              <textarea
                className="code-editor"
                spellCheck="false"
                placeholder="Write your solution here..."
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
                <button type="button" onClick={runCode} className="btn btn-secondary">
                  ▶ Run Code
                </button>
                <button type="button" onClick={submitCode} className="btn btn-primary">
                  Submit Solution
                </button>
              </div>
              {output && (
                <div style={{ marginTop: '1rem' }}>
                  <h4 style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                    Output
                  </h4>
                  <pre
                    style={{
                      background: '#0D0D0D',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-sm)',
                      padding: '1rem',
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: '0.8125rem',
                      color: output.color,
                      minHeight: '60px',
                      whiteSpace: 'pre-wrap',
                    }}
                  >
                    {output.text}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

