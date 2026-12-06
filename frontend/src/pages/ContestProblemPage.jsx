import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import MonacoEditor from '../components/MonacoEditor';
import { api } from '../services/api';

function parseTestcases(problem) {
  const testCaseText = problem?.testCases || '';
  if (!testCaseText || !String(testCaseText).trim()) {
    return [{ input: '', expected: problem?.expectedOutput || '' }];
  }
  try {
    const parsed = JSON.parse(testCaseText);
    if (Array.isArray(parsed) && parsed.length) {
      return parsed
        .filter((item) => item.sample === true || item.sample === undefined)
        .map((item) => ({ input: String(item?.input ?? ''), expected: String(item?.expected ?? '') }));
    }
  } catch {}
  return [{ input: '', expected: problem?.expectedOutput || '' }];
}

export default function ContestProblemPage() {
  const [searchParams] = useSearchParams();
  const eventId = searchParams.get('eventId');
  const problemId = searchParams.get('id');
  const navigate = useNavigate();

  const [eventData, setEventData] = useState(null);
  const [problem, setProblem] = useState(null);
  const [allProblems, setAllProblems] = useState([]);
  const [code, setCode] = useState('');
  const [testcases, setTestcases] = useState([]);
  const [selectedTc, setSelectedTc] = useState(0);
  const [running, setRunning] = useState(false);
  const [outputInfo, setOutputInfo] = useState(null);

  useEffect(() => {
    if (!eventId || !problemId) {
      navigate(eventId ? `/contest?eventId=${eventId}` : '/events', { replace: true });
      return;
    }

    (async () => {
      try {
        const [ev, prob] = await Promise.all([api.request(`/events/${eventId}`), api.getProblem(problemId)]);
        setEventData(ev);
        setProblem(prob);
        setTestcases(parseTestcases(prob));

        const ids = (ev.problemIds || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        if (ids.length > 1) {
          const probs = await Promise.all(ids.map((id) => api.getProblem(id)));
          setAllProblems(probs);
        }
      } catch (e) {
        console.error('Init failed:', e);
      }
    })();
  }, [eventId, problemId, navigate]);

  const handleRun = async () => {
    if (!code.trim()) {
      alert('Please write code before running.');
      return;
    }
    setRunning(true);
    try {
      const res = await api.submitCode(problemId, code, 'python');
      setOutputInfo({
        passed: res.status === 'ACCEPTED',
        title: res.status === 'ACCEPTED' ? 'Accepted' : res.status,
        text: res.output || '',
      });
    } catch (e) {
      setOutputInfo({ passed: false, title: 'Error', text: e.message });
    } finally {
      setRunning(false);
    }
  };

  const handleSubmit = async () => {
    setRunning(true);
    try {
      const res = await api.submitCode(problemId, code, 'python');
      setOutputInfo({
        passed: res.status === 'ACCEPTED',
        title: res.status === 'ACCEPTED' ? '✅ Accepted' : `❌ ${res.status}`,
        text:
          res.status === 'ACCEPTED'
            ? `${res.output}\n\nCoins earned: +${problem?.points || 0} 🪙`
            : res.output,
      });
    } catch (e) {
      setOutputInfo({ passed: false, title: 'Error', text: e.message });
    } finally {
      setRunning(false);
    }
  };

  const tc = testcases[selectedTc] || { input: '', expected: '' };

  return (
    <div>
      <Navbar activePage="events" />

      <main className="page-content">
        <div className="container" style={{ maxWidth: '1400px' }}>
          <div className="flex items-center justify-between flex-wrap gap-4 mb-4">
            <div className="flex items-center gap-3">
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => navigate(`/contest?eventId=${eventId}`)}>
                ← Back
              </button>
              <h1 className="text-xl font-black text-white">{eventData?.title || 'Contest'}</h1>
            </div>
            {allProblems.length > 1 && (
              <div className="flex gap-2 flex-wrap">
                {allProblems.map((p, i) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`btn btn-sm ${String(p.id) === String(problemId) ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => navigate(`/contest-problem?id=${p.id}&eventId=${eventId}`)}
                  >
                    P{i + 1}: {p.title}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <aside className="lg:col-span-4 card p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xl font-black text-white">{problem?.title || 'Problem'}</h2>
                <span className={`badge badge-${(problem?.difficulty || 'easy').toLowerCase()}`}>
                  {problem?.difficulty || 'Easy'}
                </span>
              </div>
              <p className="text-sm text-gray-300 whitespace-pre-wrap mb-4">{problem?.description || ''}</p>

              <div className="flex gap-2 mb-3 flex-wrap">
                {testcases.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className={`btn btn-sm ${idx === selectedTc ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setSelectedTc(idx)}
                  >
                    Case {idx + 1}
                  </button>
                ))}
              </div>
              <div className="bg-black/30 rounded-xl p-3 font-mono text-xs space-y-2">
                <div>
                  <span className="text-gray-500 block">Input:</span>
                  <pre className="text-gray-200 whitespace-pre-wrap">{tc.input || '<empty>'}</pre>
                </div>
                <div>
                  <span className="text-gray-500 block">Expected:</span>
                  <pre className="text-green-400 whitespace-pre-wrap">{tc.expected || '<empty>'}</pre>
                </div>
              </div>
            </aside>

            <div className="lg:col-span-8 card p-0 overflow-hidden">
              <MonacoEditor value={code} language="python" height="540px" onChange={setCode} onRun={handleRun} onSubmit={handleSubmit} />
              <div className="flex gap-3 p-4 border-t border-white/10">
                <button type="button" className="btn btn-secondary" disabled={running} onClick={handleRun}>
                  {running ? 'Running...' : '▶ Run Code'}
                </button>
                <button type="button" className="btn btn-primary" disabled={running} onClick={handleSubmit}>
                  ⚡ Submit Solution
                </button>
              </div>
              {outputInfo && (
                <div className="p-4 border-t border-white/10 bg-black/40">
                  <h4 style={{ color: outputInfo.passed ? 'var(--success)' : 'var(--danger)', fontWeight: 800 }}>
                    {outputInfo.title}
                  </h4>
                  <pre className="text-xs font-mono text-gray-200 whitespace-pre-wrap mt-2">{outputInfo.text}</pre>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

