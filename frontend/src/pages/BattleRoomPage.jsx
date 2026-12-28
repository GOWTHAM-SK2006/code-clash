import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import SockJS from 'sockjs-client';
import { Client } from '@stomp/stompjs';
import { AlertCircle, ArrowRight, Monitor, Play, Trophy, X } from 'lucide-react';
import Navbar from '../components/Navbar';
import MonacoEditor from '../components/MonacoEditor';
import { api, API_BASE, WS_BASE } from '../services/api';
import { useAuth } from '../context/AuthContext';

function BattleTermsCrest() {
  return (
    <svg
      className="cc-btm-crest-svg"
      width="320"
      height="136"
      viewBox="0 0 320 136"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="btmCrown" x1="140" y1="8" x2="180" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF08A" />
          <stop offset="52%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id="btmShield" x1="120" y1="28" x2="200" y2="122" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C084FC" />
          <stop offset="48%" stopColor="#8148E8" />
          <stop offset="100%" stopColor="#5B21B6" />
        </linearGradient>
        <linearGradient id="btmShieldRim" x1="118" y1="26" x2="202" y2="124" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="48%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id="btmLaurel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#EA8C00" />
        </linearGradient>
        <linearGradient id="btmScroll" x1="20" y1="44" x2="88" y2="108" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C084FC" />
          <stop offset="55%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#6D28D9" />
        </linearGradient>
        <linearGradient id="btmTrophy" x1="234" y1="42" x2="294" y2="106" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFE066" />
          <stop offset="55%" stopColor="#FF9E1F" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
        <linearGradient id="btmBlade" x1="134" y1="44" x2="186" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </linearGradient>
      </defs>

      {/* Left Floating Purple </> Scroll */}
      <g className="cc-btm-crest-scroll" transform="rotate(-14 58 80)">
        <rect x="30" y="54" width="54" height="48" rx="8" fill="url(#btmScroll)" stroke="#5B21B6" strokeWidth="2" />
        <rect x="24" y="48" width="66" height="12" rx="6" fill="#DDD6FE" stroke="#6D28D9" strokeWidth="2" />
        <rect x="24" y="96" width="66" height="11" rx="5.5" fill="#A78BFA" stroke="#5B21B6" strokeWidth="2" />
        <text
          x="57"
          y="85"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="19"
          fontWeight="900"
          fontFamily="JetBrains Mono, monospace"
        >
          &lt;/&gt;
        </text>
      </g>

      {/* Right Floating Golden Trophy */}
      <g className="cc-btm-crest-trophy" transform="rotate(14 264 78)">
        <path
          d="M244 56 C234 56 234 72 246 74"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <path
          d="M284 56 C294 56 294 72 282 74"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <path
          d="M246 48 H282 V66 C282 79 274 87 264 87 C254 87 246 79 246 66 Z"
          fill="url(#btmTrophy)"
          stroke="#B45309"
          strokeWidth="2"
        />
        <rect x="260" y="87" width="8" height="10" rx="2" fill="#D97706" />
        <rect x="249" y="95" width="30" height="8" rx="4" fill="#B45309" />
        <path
          d="M264 56 l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2-4.5-4.4 6.2-.9z"
          fill="#FFFBEB"
        />
      </g>

      {/* Subtle golden sparkles */}
      <g fill="#FCD34D">
        <path d="M110 22l2 4.5 4.5 2-4.5 2-2 4.5-2-4.5-4.5-2 4.5-2z" />
        <path d="M214 20l1.8 4 4 1.8-4 1.8-1.8 4-1.8-4-4-1.8 4-1.8z" />
        <circle cx="96" cy="48" r="2.6" fill="#C084FC" />
        <circle cx="225" cy="46" r="2.6" fill="#FF8E24" />
      </g>

      {/* Left Golden Laurel */}
      <g fill="url(#btmLaurel)">
        <path d="M110 112 C88 96, 80 74, 92 48" stroke="#F59E0B" strokeWidth="3.2" strokeLinecap="round" fill="none" />
        <ellipse cx="83" cy="92" rx="9" ry="4.2" transform="rotate(-48 83 92)" />
        <ellipse cx="100" cy="96" rx="8" ry="3.8" transform="rotate(24 100 96)" />
        <ellipse cx="80" cy="76" rx="9.5" ry="4.4" transform="rotate(-32 80 76)" />
        <ellipse cx="96" cy="80" rx="8" ry="3.8" transform="rotate(34 96 80)" />
        <ellipse cx="82" cy="59" rx="9" ry="4.2" transform="rotate(-16 82 59)" />
        <ellipse cx="98" cy="64" rx="7.8" ry="3.6" transform="rotate(42 98 64)" />
        <ellipse cx="91" cy="47" rx="8" ry="3.6" transform="rotate(26 91 47)" />
      </g>

      {/* Right Golden Laurel */}
      <g transform="translate(320 0) scale(-1 1)" fill="url(#btmLaurel)">
        <path d="M110 112 C88 96, 80 74, 92 48" stroke="#F59E0B" strokeWidth="3.2" strokeLinecap="round" fill="none" />
        <ellipse cx="83" cy="92" rx="9" ry="4.2" transform="rotate(-48 83 92)" />
        <ellipse cx="100" cy="96" rx="8" ry="3.8" transform="rotate(24 100 96)" />
        <ellipse cx="80" cy="76" rx="9.5" ry="4.4" transform="rotate(-32 80 76)" />
        <ellipse cx="96" cy="80" rx="8" ry="3.8" transform="rotate(34 96 80)" />
        <ellipse cx="82" cy="59" rx="9" ry="4.2" transform="rotate(-16 82 59)" />
        <ellipse cx="98" cy="64" rx="7.8" ry="3.6" transform="rotate(42 98 64)" />
        <ellipse cx="91" cy="47" rx="8" ry="3.6" transform="rotate(26 91 47)" />
      </g>

      {/* Royal Golden Crown */}
      <g>
        <path
          d="M137 32 L141 12 L153 22 L160 7 L167 22 L179 12 L183 32 Z"
          fill="url(#btmCrown)"
          stroke="#B45309"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <rect x="137" y="28" width="46" height="6" rx="3" fill="#F59E0B" stroke="#B45309" strokeWidth="1.4" />
        <circle cx="141" cy="11" r="2.8" fill="#FEF08A" />
        <circle cx="160" cy="6" r="3.4" fill="#FEF08A" />
        <circle cx="179" cy="11" r="2.8" fill="#FEF08A" />
      </g>

      {/* Center Bevelled Purple Shield */}
      <path
        d="M160 30 L201 44 V75 C201 98 183 114 160 123 C137 114 119 98 119 75 V44 L160 30 Z"
        fill="url(#btmShield)"
        stroke="url(#btmShieldRim)"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path
        d="M160 37 L193 49 V74 C193 93 178 107 160 115 C142 107 127 93 127 74 V49 L160 37 Z"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.28"
        strokeWidth="2.2"
      />

      {/* Crossed White/Silver Swords */}
      <g>
        <path d="M136 51 L145 51 L176 83 L168 91 L136 59 Z" fill="url(#btmBlade)" stroke="#475569" strokeWidth="1.2" strokeLinejoin="round" />
        <rect x="165" y="81" width="22" height="5.5" rx="2.75" transform="rotate(-45 176 83.75)" fill="#FBBF24" stroke="#92400E" strokeWidth="1.1" />
        <rect x="175" y="86.5" width="6" height="13" rx="2.6" transform="rotate(-45 178 93)" fill="#D97706" />
        <circle cx="183.5" cy="99" r="3.4" fill="#FDE047" stroke="#92400E" strokeWidth="1.1" />
      </g>
      <g>
        <path d="M184 51 L175 51 L144 83 L152 91 L184 59 Z" fill="url(#btmBlade)" stroke="#475569" strokeWidth="1.2" strokeLinejoin="round" />
        <rect x="133" y="81" width="22" height="5.5" rx="2.75" transform="rotate(45 144 83.75)" fill="#FBBF24" stroke="#92400E" strokeWidth="1.1" />
        <rect x="139" y="86.5" width="6" height="13" rx="2.6" transform="rotate(45 142 93)" fill="#D97706" />
        <circle cx="136.5" cy="99" r="3.4" fill="#FDE047" stroke="#92400E" strokeWidth="1.1" />
      </g>
    </svg>
  );
}

function TermsBrandBolt() {
  return (
    <svg width="18" height="20" viewBox="0 0 24 28" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="btmBoltGrad" x1="12" y1="1" x2="10" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFD233" />
          <stop offset="55%" stopColor="#FF7900" />
          <stop offset="100%" stopColor="#FF4800" />
        </linearGradient>
      </defs>
      <path
        d="M15.4 1.5L3.8 15.1c-.45.52-.08 1.32.61 1.32h6.3L8.6 26.2c-.15.69.7 1.12 1.17.58l10.65-12.5c.45-.52.08-1.32-.61-1.32h-6.1l2.8-10.8c.18-.69-.64-1.17-1.11-.66z"
        fill="url(#btmBoltGrad)"
      />
    </svg>
  );
}

function stripQuote(value) {
  const text = String(value || '');
  if (text.length >= 2 && ((text.startsWith('"') && text.endsWith('"')) || (text.startsWith("'") && text.endsWith("'")))) {
    return text.slice(1, -1);
  }
  return text;
}

function parseBattleTestcases(problem) {
  const testCaseText = problem?.testCases || '';
  if (!testCaseText || !String(testCaseText).trim()) {
    return [{ input: '', expected: problem?.expectedOutput || '' }];
  }

  try {
    const parsed = JSON.parse(testCaseText);
    if (Array.isArray(parsed) && parsed.length) {
      const normalized = parsed
        .map((item) => ({
          input: String(item?.input ?? ''),
          expected: String(item?.expected ?? ''),
          sample: item.sample === true,
        }))
        .filter((item) => item.expected.length > 0 || item.input.length > 0);
      if (normalized.length) return normalized;
    }
  } catch {}

  const regex = /Input:\s*([\s\S]*?)\s*Expected:\s*([^\n\r]*)(?:\r?\n\r?\n|$)/gi;
  const found = [];
  let match;
  while ((match = regex.exec(testCaseText)) !== null) {
    found.push({
      input: stripQuote((match[1] || '').trim()),
      expected: stripQuote((match[2] || '').trim()),
    });
  }
  if (found.length) return found;

  const inputMatch = /Input:\s*([^\n\r]*)/i.exec(testCaseText);
  const expectedMatch = /Expected:\s*([^\n\r]*)/i.exec(testCaseText);
  return [
    {
      input: stripQuote((inputMatch?.[1] || '').trim()),
      expected: stripQuote((expectedMatch?.[1] || problem?.expectedOutput || '').trim()),
    },
  ];
}

function normalizeText(value) {
  return String(value || '').replace(/\r\n/g, '\n').trim();
}

function buildRunOutputText(run, caseNo) {
  const lines = [
    `Case ${caseNo}`,
    `Language: ${run.language || 'PYTHON'}`,
    `Exit Code: ${run.exitCode}`,
    `Timed Out: ${run.timedOut ? 'Yes' : 'No'}`,
  ];
  if (run.input !== undefined) {
    lines.push('', 'Input:', String(run.input || '<empty>').trim());
  }
  if (run.actual && String(run.actual).trim()) {
    lines.push('', 'Output:', String(run.actual).trim());
  }
  if (run.stderr && String(run.stderr).trim()) {
    lines.push('', 'Error:', String(run.stderr).trim());
  }
  return lines.join('\n');
}

function playVictorySound() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.15);
      gain.gain.setValueAtTime(0.15, ctx.currentTime + i * 0.15);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.15 + 0.6);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.15);
      osc.stop(ctx.currentTime + i * 0.15 + 0.6);
    });
  } catch {}
}

function playDefeatSound() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(200, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.8);
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.8);
  } catch {}
}

export default function BattleRoomPage() {
  const [searchParams] = useSearchParams();
  const battleId = searchParams.get('battleId');
  const navigate = useNavigate();
  const { user } = useAuth();

  const [termsAccepted, setTermsAccepted] = useState(false);
  const [startingTerms, setStartingTerms] = useState(false);
  const [confirmExitTerms, setConfirmExitTerms] = useState(false);
  const [fullscreenWarning, setFullscreenWarning] = useState(false);

  const [battle, setBattle] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [timeLeft, setTimeLeft] = useState(900);
  const [language, setLanguage] = useState('python');
  const [code, setCode] = useState('');

  const [testcases, setTestcases] = useState([]);
  const [selectedTcIndex, setSelectedTcIndex] = useState(0);
  const [runResults, setRunResults] = useState([]);
  const [running, setRunning] = useState(false);
  const [runSummary, setRunSummary] = useState(null);
  const [runOutputText, setRunOutputText] = useState('');
  const [resultData, setResultData] = useState(null);
  const [autoExitSec, setAutoExitSec] = useState(5);
  const [floatingEmojis, setFloatingEmojis] = useState([]);
  const emojiCooldownRef = useRef(0);

  const BATTLE_EMOJIS = ['🔥', '⚡', '😎', '👏', '😂', '🤯', '💪', '🏆'];

  const guardsRef = useRef({
    fullscreen: true,
    antiCheat: true,
    enteredFs: false,
    lastFs: false,
    penaltyApplied: false,
    pageLeaveApplied: false,
    timeoutTriggered: false,
    resultShown: false,
  });
  const userTeamIdRef = useRef(null);
  const stompRef = useRef(null);
  const lastSyncRef = useRef(0);
  const syncTimerRef = useRef(null);

  useEffect(() => {
    if (!battleId) {
      navigate('/battle-mode', { replace: true });
    }
  }, [battleId, navigate]);

  const showResult = useCallback(
    (res) => {
      if (guardsRef.current.resultShown) return;
      guardsRef.current.resultShown = true;
      guardsRef.current.fullscreen = false;
      guardsRef.current.antiCheat = false;
      setFullscreenWarning(false);

      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }

      if (!userTeamIdRef.current && user && res?.participants) {
        const mePart = res.participants.find((p) => (p.user?.id || p.user?.userId) === user.userId);
        if (mePart) userTeamIdRef.current = mePart.teamId;
      }

      const isWinner = res.winningTeamId
        ? res.winningTeamId === userTeamIdRef.current
        : res.winnerId === user?.userId;
      const isDraw = (res.status === 'CANCELLED' || res.status === 'FINISHED') && !res.winnerId && !res.winningTeamId;

      let theme = 'theme-accent';
      let icon = '⏱️';
      let title = 'Result';
      let desc = 'Match completed.';

      if (isWinner) {
        theme = 'theme-success';
        icon = '🏆';
        title = 'YOU WIN';
        const reward = res.problem?.difficulty === 'Hard' ? 60 : res.problem?.difficulty === 'Medium' ? 40 : 30;
        desc = `Mission Secured! +${reward} Coins awarded.`;
        playVictorySound();
      } else if (isDraw) {
        theme = 'theme-accent';
        icon = '⏱️';
        title = 'DRAW';
        desc = 'No team completed the mission.';
      } else {
        theme = 'theme-danger';
        icon = '💀';
        title = 'DEFEAT';
        desc = 'Mission failed. Opponent secured the objective.';
        playDefeatSound();
      }

      setResultData({ theme, icon, title, desc });
    },
    [user]
  );

  // Auto-exit countdown once result is shown
  useEffect(() => {
    if (!resultData) return;
    const t = setInterval(() => {
      setAutoExitSec((s) => {
        if (s <= 1) {
          clearInterval(t);
          navigate('/battle-mode');
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [resultData, navigate]);

  const settingsPreloadedRef = useRef(false);

  const loadBattle = useCallback(async () => {
    if (!battleId) return;
    try {
      const data = await api.getBattle(battleId);
      const b = data.battle;
      const parts = data.participants || [];
      setBattle(b);
      setParticipants(parts);

      if (user && parts.length) {
        const myPart = parts.find((p) => p.user?.id === user.userId);
        if (myPart) userTeamIdRef.current = myPart.teamId;
      }

      if (b.status === 'FINISHED' || b.status === 'CANCELLED') {
        showResult(b);
        return;
      }

      setTestcases(parseBattleTestcases(b.problem));

      const fallbackDur =
        Number(b.timeLimitSeconds) > 0
          ? Number(b.timeLimitSeconds)
          : String(b.problem?.difficulty || '').toLowerCase() === 'hard'
          ? 1800
          : String(b.problem?.difficulty || '').toLowerCase() === 'medium'
          ? 1200
          : 600;
      const rem = Number(data.remainingSeconds);
      setTimeLeft(Number.isFinite(rem) ? Math.max(0, Math.floor(rem)) : fallbackDur);
    } catch (e) {
      alert('Error loading battle: ' + e.message);
      navigate('/battle-mode');
    }
  }, [battleId, user, showResult, navigate]);

  // Preload settings and battle data immediately while user views Battle Terms
  useEffect(() => {
    if (!battleId) return;
    api
      .getSettings()
      .then((settings) => {
        const fsAllowed = settings?.battle?.allowFullscreen !== false;
        guardsRef.current.fullscreen = fsAllowed;
        guardsRef.current.antiCheat = fsAllowed ? settings?.safety?.antiCheat !== false : false;
        settingsPreloadedRef.current = true;
      })
      .catch(() => {
        guardsRef.current.fullscreen = true;
        guardsRef.current.antiCheat = true;
        settingsPreloadedRef.current = true;
      });
    loadBattle();
  }, [battleId, loadBattle]);

  const handleAgreeTerms = () => {
    setStartingTerms(true);
    if (guardsRef.current.fullscreen && document.documentElement?.requestFullscreen && !document.fullscreenElement) {
      try {
        const fsPromise = document.documentElement.requestFullscreen();
        guardsRef.current.enteredFs = true;
        guardsRef.current.lastFs = true;
        if (fsPromise && typeof fsPromise.catch === 'function') {
          fsPromise.catch(() => {});
        }
      } catch {}
    }
    setTermsAccepted(true);
    setStartingTerms(false);
  };

  // Fullscreen & page-exit anti-cheat guards after terms accepted
  useEffect(() => {
    if (!termsAccepted || !battleId) return;

    const triggerFsPenalty = async () => {
      if (guardsRef.current.penaltyApplied || !guardsRef.current.fullscreen) return;
      guardsRef.current.penaltyApplied = true;
      setFullscreenWarning(true);
      try {
        const res = await api.cancelBattle(battleId);
        showResult(res);
      } catch {
        navigate('/battle-mode');
      }
    };

    const evalFs = () => {
      if (!guardsRef.current.fullscreen || guardsRef.current.penaltyApplied) return;
      const isFs = !!document.fullscreenElement;
      const wasFs = guardsRef.current.lastFs;
      guardsRef.current.lastFs = isFs;
      if (isFs) guardsRef.current.enteredFs = true;
      if (guardsRef.current.enteredFs && wasFs && !isFs) {
        triggerFsPenalty();
      }
    };

    const leavePenalty = () => {
      if (guardsRef.current.pageLeaveApplied || !guardsRef.current.antiCheat) return;
      guardsRef.current.pageLeaveApplied = true;
      const token = api.getToken();
      if (!token) return;
      fetch(`${API_BASE}/battles/${battleId}/cancel`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        keepalive: true,
      }).catch(() => {});
    };

    const onVis = () => {
      if (document.visibilityState === 'hidden') leavePenalty();
    };

    document.addEventListener('fullscreenchange', evalFs);
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', leavePenalty);
    const fsPoll = setInterval(evalFs, 700);

    return () => {
      document.removeEventListener('fullscreenchange', evalFs);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pagehide', leavePenalty);
      clearInterval(fsPoll);
    };
  }, [termsAccepted, battleId, showResult, navigate]);

  // Countdown & 5s status polling
  useEffect(() => {
    if (!termsAccepted || !battleId || resultData) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          if (!guardsRef.current.timeoutTriggered) {
            guardsRef.current.timeoutTriggered = true;
            guardsRef.current.fullscreen = false;
            guardsRef.current.antiCheat = false;
            api
              .timeoutBattle(battleId)
              .then(showResult)
              .catch(() => navigate('/battle-mode'));
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    const statusPoll = setInterval(async () => {
      try {
        const data = await api.getBattle(battleId);
        if (data.battle?.status === 'FINISHED' || data.battle?.status === 'CANCELLED') {
          showResult(data.battle);
        } else if (Number.isFinite(Number(data?.remainingSeconds))) {
          setTimeLeft((prev) => Math.max(0, Math.min(prev, Number(data.remainingSeconds))));
        }
      } catch {}
    }, 5000);

    return () => {
      clearInterval(timer);
      clearInterval(statusPoll);
    };
  }, [termsAccepted, battleId, resultData, showResult, navigate]);

  // 2v2 WebSocket sync
  useEffect(() => {
    if (!termsAccepted || !battle || battle.mode !== '2v2') return;

    const client = new Client({
      webSocketFactory: () => new SockJS(WS_BASE),
      reconnectDelay: 5000,
      debug: () => {},
      onConnect: () => {
        client.subscribe(`/topic/battle/${battleId}/code`, (msg) => {
          const data = JSON.parse(msg.body);
          if (data.teamId === userTeamIdRef.current && data.sender !== user?.username) {
            setCode(data.code || '');
            if (data.language) setLanguage(data.language);
          }
        });
        client.subscribe(`/topic/battle/${battleId}/status`, (msg) => {
          const data = JSON.parse(msg.body);
          if (data.status === 'FINISHED' || data.status === 'CANCELLED') {
            showResult(data);
          }
        });
        client.subscribe(`/topic/battle/${battleId}/emoji`, (msg) => {
          try {
            const payload = JSON.parse(msg.body);
            const item = {
              id: payload.id || `${Date.now()}-${Math.random()}`,
              emoji: payload.emoji,
              senderId: payload.senderId,
              senderUsername: payload.senderUsername,
              senderName: payload.senderName || payload.senderUsername || 'Player',
            };
            setFloatingEmojis((prev) => [...prev.slice(-8), item]);
            setTimeout(() => {
              setFloatingEmojis((prev) => prev.filter((e) => e.id !== item.id));
            }, 2400);
          } catch {}
        });
        if (userTeamIdRef.current) {
          client.subscribe(`/topic/battle/${battleId}/team/${userTeamIdRef.current}/code`, (msg) => {
            const data = JSON.parse(msg.body);
            if (data.sender !== user?.username) {
              setCode(data.code || '');
              if (data.language) setLanguage(data.language);
            }
          });
        }
      },
    });
    client.activate();
    stompRef.current = client;

    return () => {
      try {
        client.deactivate();
      } catch {}
      stompRef.current = null;
    };
  }, [termsAccepted, battle, battleId, user?.username, showResult]);

  const handleCodeChange = (nextCode) => {
    setCode(nextCode);
    if (battle?.mode !== '2v2' || !stompRef.current?.connected || !userTeamIdRef.current) return;

    const sendSync = () => {
      if (!stompRef.current?.connected) return;
      stompRef.current.publish({
        destination: `/app/battle/${battleId}/sync`,
        body: JSON.stringify({
          sender: user?.username,
          code: nextCode,
          language,
          teamId: userTeamIdRef.current,
        }),
      });
    };

    const now = Date.now();
    if (now - lastSyncRef.current < 100) {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
      syncTimerRef.current = setTimeout(sendSync, 100);
    } else {
      lastSyncRef.current = now;
      sendSync();
    }
  };

  const runBattleCode = async () => {
    if (!battleId || !code.trim()) {
      if (!code.trim()) alert('Please write code before running.');
      return;
    }

    const sampleCases = testcases.filter((tc) => tc.sample === true);
    const toRun = testcases.length ? (sampleCases.length > 0 ? sampleCases : testcases.slice(0, 3)) : [{ input: '', expected: '' }];

    setRunning(true);
    const startedAt = performance.now();

    try {
      const responses = await Promise.all(
        toRun.map((tc) => api.runBattle(battleId, code, language, tc.input))
      );

      const results = responses.map((res, i) => {
        const tc = toRun[i];
        const actual = normalizeText(res?.stdout || '');
        const expected = normalizeText(tc?.expected || '');
        const status = res.timedOut
          ? 'TLE'
          : (res.exitCode ?? 1) !== 0
          ? 'RUNTIME_ERROR'
          : actual === expected
          ? 'PASSED'
          : 'FAILED';

        return {
          index: i,
          input: tc.input,
          expected: tc.expected,
          actual: res?.stdout || '',
          stderr: res?.stderr || '',
          exitCode: res?.exitCode ?? 1,
          timedOut: !!res?.timedOut,
          language: res?.language || language.toUpperCase(),
          status,
        };
      });

      const firstFailure = results.find((r) => r.status !== 'PASSED') || null;
      const runtimeMs = Math.max(0, Math.round(performance.now() - startedAt));
      const allPassed = !firstFailure && results.length === toRun.length;
      setRunResults(results);
      setRunSummary({ allPassed, runtimeMs, failureNo: firstFailure ? firstFailure.index + 1 : null });

      if (firstFailure) {
        setSelectedTcIndex(firstFailure.index);
        setRunOutputText(buildRunOutputText(firstFailure, firstFailure.index + 1));
      } else {
        setRunOutputText(`All ${toRun.length} test cases passed in ${runtimeMs}ms!`);
      }
    } catch (e) {
      setRunOutputText(`Run failed: ${e.message}`);
      setRunSummary({ allPassed: false, runtimeMs: 0, failureNo: null });
    } finally {
      setRunning(false);
    }
  };

  const submitBattleSolution = async () => {
    if (!battleId) return;
    try {
      const res = await api.submitBattle(battleId, code, language);
      showResult(res);
    } catch (e) {
      alert('Error: ' + e.message);
    }
  };

  const cancelMatch = async () => {
    if (!battleId) return;
    if (!window.confirm('Are you sure you want to cancel this match? Opponent will get 2x coins.')) return;
    try {
      const res = await api.cancelBattle(battleId);
      showResult(res);
    } catch (e) {
      alert('Error: ' + e.message);
    }
  };

  const handleSendEmoji = async (emoji) => {
    const now = Date.now();
    if (!battleId || now - emojiCooldownRef.current < 400) return;
    emojiCooldownRef.current = now;
    try {
      await api.sendBattleEmoji(battleId, emoji);
    } catch {}
  };

  const mm = String(Math.floor(timeLeft / 60)).padStart(2, '0');
  const ss = String(timeLeft % 60).padStart(2, '0');

  const team1 = participants.filter((p) => p.teamId === 1);
  const team2 = participants.filter((p) => p.teamId === 2);
  const p1 = battle?.mode === '2v2' ? team1[0] : participants[0];
  const p1Partner = battle?.mode === '2v2' ? team1[1] : null;
  const p2 = battle?.mode === '2v2' ? team2[0] : participants[1];
  const p2Partner = battle?.mode === '2v2' ? team2[1] : null;

  const currentTc = testcases[selectedTcIndex] || { input: '', expected: '' };

  return (
    <div className="cc-room-page">
      <Navbar activePage="battle" />

      <main className="page-content">
        <div className="container" style={{ maxWidth: '1400px', margin: '0 auto' }}>
          <div className="text-center font-mono text-4xl font-extrabold text-[#FF6B00] mb-6">
            {mm}:{ss}
          </div>

          <div className="relative flex flex-col md:flex-row items-center justify-center gap-6 mb-4">
            {/* Floating Emoji Reactions Layer */}
            <div className="cc-emoji-stage" aria-live="polite">
              {floatingEmojis.map((item) => {
                const isMine = item.senderId === user?.userId || item.senderUsername === user?.username;
                return (
                  <div key={item.id} className={`cc-emoji-float-bubble ${isMine ? 'from-left' : 'from-right'}`}>
                    <span className="cc-emoji-glyph">{item.emoji}</span>
                    <span className="cc-emoji-sender">{item.senderName}</span>
                  </div>
                );
              })}
            </div>
            <div className="flex flex-col gap-2 flex-1 max-w-md w-full">
              <div className="card flex items-center gap-4 p-4">
                <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center font-bold text-white">
                  {(p1?.user?.displayName || p1?.user?.username || 'Y')[0].toUpperCase()}
                </div>
                <div>
                  <h3 className="font-bold text-white">{p1?.user?.displayName || p1?.user?.username || 'Player 1'}</h3>
                  <span className="text-xs text-green-400">● Coding...</span>
                </div>
              </div>
              {p1Partner && (
                <div className="card flex items-center gap-4 p-4">
                  <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center font-bold text-white">
                    {(p1Partner.user?.displayName || p1Partner.user?.username || 'P')[0].toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-bold text-white">
                      {p1Partner.user?.displayName || p1Partner.user?.username || 'Partner'}
                    </h3>
                    <span className="text-xs text-green-400">● Collaborating...</span>
                  </div>
                </div>
              )}
            </div>

            <div className="w-14 h-14 rounded-full bg-black border-2 border-[#FF6B00] flex items-center justify-center font-black text-[#FF6B00]">
              VS
            </div>

            <div className="flex flex-col gap-2 flex-1 max-w-md w-full">
              <div className="card flex items-center gap-4 p-4">
                <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center font-bold text-white">
                  {(p2?.user?.displayName || p2?.user?.username || 'O')[0].toUpperCase()}
                </div>
                <div>
                  <h3 className="font-bold text-white">{p2?.user?.displayName || p2?.user?.username || 'Opponent 1'}</h3>
                  <span className="text-xs text-sky-400">● Coding...</span>
                </div>
              </div>
              {p2Partner && (
                <div className="card flex items-center gap-4 p-4">
                  <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center font-bold text-white">
                    {(p2Partner.user?.displayName || p2Partner.user?.username || 'O')[0].toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-bold text-white">
                      {p2Partner.user?.displayName || p2Partner.user?.username || 'Opponent 2'}
                    </h3>
                    <span className="text-xs text-sky-400">● Coding...</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Live Emoji Reaction Bar */}
          <div className="cc-emoji-bar-wrap mb-6">
            <div className="cc-emoji-bar" role="group" aria-label="Send battle reaction">
              <span className="cc-emoji-bar-label">React:</span>
              {BATTLE_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  className="cc-emoji-btn"
                  onClick={() => handleSendEmoji(em)}
                  title={`Send ${em}`}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <aside className="lg:col-span-4 card p-5 max-h-[800px] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-400">Problem Statement</span>
                <span className={`badge badge-${(battle?.problem?.difficulty || 'easy').toLowerCase()}`}>
                  {battle?.problem?.difficulty || 'Easy'}
                </span>
              </div>

              <h2 className="text-xl font-extrabold text-white mb-3">{battle?.problem?.title || 'Problem'}</h2>
              <p className="text-sm text-gray-300 whitespace-pre-wrap leading-relaxed mb-6">
                {battle?.problem?.description || ''}
              </p>

              {(battle?.problem?.inputFormat || battle?.problem?.outputFormat) && (
                <div className="space-y-3 mb-6">
                  <div>
                    <h4 className="text-xs font-bold uppercase text-[#FF6B00] mb-1">Input Format</h4>
                    <p className="text-xs text-gray-300 bg-white/5 p-3 rounded-lg whitespace-pre-wrap">
                      {battle.problem.inputFormat || 'Not specified'}
                    </p>
                  </div>
                  <div>
                    <h4 className="text-xs font-bold uppercase text-[#FF6B00] mb-1">Output Format</h4>
                    <p className="text-xs text-gray-300 bg-white/5 p-3 rounded-lg whitespace-pre-wrap">
                      {battle.problem.outputFormat || 'Not specified'}
                    </p>
                  </div>
                </div>
              )}

              <div>
                <h4 className="text-xs font-bold uppercase text-gray-400 mb-2">Sample Testcases</h4>
                <div className="flex flex-wrap gap-2 mb-3">
                  {testcases
                    .map((tc, idx) => ({ ...tc, idx }))
                    .filter((tc) => tc.sample !== false)
                    .map((tc) => (
                      <button
                        key={tc.idx}
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{
                          borderColor: tc.idx === selectedTcIndex ? 'var(--accent)' : 'var(--border)',
                          color: tc.idx === selectedTcIndex ? 'var(--accent)' : undefined,
                        }}
                        onClick={() => setSelectedTcIndex(tc.idx)}
                      >
                        {runResults[tc.idx]?.status === 'PASSED'
                          ? '✅ '
                          : runResults[tc.idx]?.status
                          ? '❌ '
                          : ''}
                        Case {tc.idx + 1}
                      </button>
                    ))}
                </div>
                <div className="bg-black/30 rounded-xl border border-white/10 p-3 space-y-2 text-xs font-mono">
                  <div>
                    <span className="text-gray-500 uppercase text-[10px] block">Input</span>
                    <pre className="whitespace-pre-wrap text-gray-200">{currentTc.input || '<empty>'}</pre>
                  </div>
                  <div>
                    <span className="text-gray-500 uppercase text-[10px] block">Expected Output</span>
                    <pre className="whitespace-pre-wrap text-green-400">{currentTc.expected || '<empty>'}</pre>
                  </div>
                </div>
              </div>
            </aside>

            <div className="lg:col-span-8 card p-0 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-white/5">
                <div className="flex items-center gap-3">
                  <span className="badge">Code Editor</span>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    style={{
                      background: 'rgba(255,107,0,0.1)',
                      border: '1px solid rgba(255,107,0,0.3)',
                      color: '#FF6B00',
                      fontWeight: 800,
                      fontSize: '0.75rem',
                      padding: '0.35rem 0.6rem',
                      borderRadius: '8px',
                    }}
                  >
                    <option value="python" style={{ background: '#1a1a22', color: '#fff' }}>
                      Python
                    </option>
                    <option value="java" style={{ background: '#1a1a22', color: '#fff' }}>
                      Java
                    </option>
                    <option value="c" style={{ background: '#1a1a22', color: '#fff' }}>
                      C
                    </option>
                    <option value="cpp" style={{ background: '#1a1a22', color: '#fff' }}>
                      C++
                    </option>
                    <option value="javascript" style={{ background: '#1a1a22', color: '#fff' }}>
                      JavaScript
                    </option>
                  </select>
                </div>
              </div>

              <MonacoEditor
                value={code}
                language={language}
                height="560px"
                onChange={handleCodeChange}
                onRun={runBattleCode}
                onSubmit={submitBattleSolution}
              />

              <div className="flex flex-wrap gap-3 p-4 border-t border-white/10 bg-black/30">
                <button type="button" className="btn btn-secondary" disabled={running} onClick={runBattleCode}>
                  {running ? 'Running...' : '▶ Run Code'}
                </button>
                <button type="button" className="btn btn-primary" onClick={submitBattleSolution}>
                  ⚡ Submit Solution
                </button>
                <button type="button" className="btn btn-ghost" onClick={cancelMatch}>
                  ❌ Cancel Match
                </button>
              </div>

              {runSummary && (
                <div className="p-4 border-t border-white/10 bg-black/50">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <h4
                        className="font-extrabold text-base"
                        style={{ color: runSummary.allPassed ? 'var(--success)' : 'var(--danger)' }}
                      >
                        {runSummary.allPassed
                          ? 'Accepted'
                          : runSummary.failureNo
                          ? `Failed (Test Case #${runSummary.failureNo})`
                          : 'Failed'}
                      </h4>
                      <p className="text-xs text-gray-400">Runtime: {runSummary.runtimeMs} ms</p>
                    </div>
                  </div>
                  <pre className="bg-black/40 rounded-lg p-3 font-mono text-xs text-gray-200 max-h-48 overflow-y-auto whitespace-pre-wrap">
                    {runOutputText}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {!termsAccepted && (
        <div
          className="cc-btm-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ccBattleTermsHeading"
        >
          <div className="cc-btm-shell">
            {/* Floating 3D Shield / Crown / Scroll / Trophy Crest */}
            <div className="cc-btm-crest-wrap" aria-hidden="true">
              <BattleTermsCrest />
            </div>

            <div className="cc-btm-card">
              {/* Soft decorative corner waves inside card */}
              <svg className="cc-btm-wave-tl" viewBox="0 0 220 150" fill="none" aria-hidden="true">
                <path
                  d="M0 0 H155 C135 55, 86 58, 52 94 C28 118, 12 132, 0 150 Z"
                  fill="url(#btmWaveTL)"
                />
                <defs>
                  <linearGradient id="btmWaveTL" x1="0" y1="0" x2="180" y2="150" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#A78BFA" stopOpacity="0.65" />
                    <stop offset="100%" stopColor="#DDD6FE" stopOpacity="0.16" />
                  </linearGradient>
                </defs>
              </svg>

              <svg className="cc-btm-wave-br" viewBox="0 0 220 120" fill="none" aria-hidden="true">
                <path
                  d="M220 120 H40 C85 110, 120 76, 165 62 C192 52, 208 32, 220 10 Z"
                  fill="url(#btmWaveBR)"
                />
                <defs>
                  <linearGradient id="btmWaveBR" x1="60" y1="120" x2="220" y2="10" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#FDBA74" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#FF7900" stopOpacity="0.58" />
                  </linearGradient>
                </defs>
              </svg>

              {/* Floating subtle decorative particles */}
              <div className="cc-btm-particles" aria-hidden="true">
                <span className="p1" />
                <span className="p2" />
                <span className="p3" />
                <span className="p4" />
              </div>

              {/* Top-Right Close Button (never bypasses terms acceptance) */}
              <button
                type="button"
                className="cc-btm-close"
                aria-label="Close terms dialog"
                onClick={() => setConfirmExitTerms((v) => !v)}
              >
                <X size={18} strokeWidth={2.4} aria-hidden="true" />
              </button>

              <div className="cc-btm-body">
                {/* Brand Row */}
                <div className="cc-btm-brand-row">
                  <span className="cc-btm-brand-line" aria-hidden="true" />
                  <span className="cc-btm-brand">
                    <TermsBrandBolt />
                    <strong className="cc-btm-code">Code</strong>
                    <strong className="cc-btm-clash">Clash</strong>
                  </span>
                  <span className="cc-btm-brand-line" aria-hidden="true" />
                </div>

                {/* Heading */}
                <h2 id="ccBattleTermsHeading" className="cc-btm-title">
                  Battle <span>Terms &amp; Conditions</span>
                </h2>
                <p className="cc-btm-subtitle">
                  To ensure fair play, this battle is monitored in fullscreen mode.
                </p>

                {/* Three Rule Cards */}
                <ul className="cc-btm-rules">
                  <li className="cc-btm-rule">
                    <span className="cc-btm-rule-icon is-purple" aria-hidden="true">
                      <Monitor size={20} strokeWidth={2.2} />
                    </span>
                    <span className="cc-btm-rule-text">
                      Fullscreen is mandatory throughout the battle.
                    </span>
                  </li>
                  <li className="cc-btm-rule">
                    <span className="cc-btm-rule-icon is-orange" aria-hidden="true">
                      <AlertCircle size={20} strokeWidth={2.2} />
                    </span>
                    <span className="cc-btm-rule-text">
                      Exiting fullscreen is treated as a rule violation.
                    </span>
                  </li>
                  <li className="cc-btm-rule">
                    <span className="cc-btm-rule-icon is-purple" aria-hidden="true">
                      <Trophy size={20} strokeWidth={2.2} />
                    </span>
                    <span className="cc-btm-rule-text">
                      On violation, you are disqualified and your opponent is declared winner.
                    </span>
                  </li>
                </ul>

                {/* Safe Exit Confirmation (prevents accidental bypass) */}
                {confirmExitTerms && (
                  <div className="cc-btm-exit-confirm" role="alert">
                    <p>You must agree to the fullscreen rules to enter the arena.</p>
                    <div className="cc-btm-exit-actions">
                      <button
                        type="button"
                        className="cc-btm-btn-stay"
                        onClick={() => setConfirmExitTerms(false)}
                      >
                        Stay Here
                      </button>
                      <button
                        type="button"
                        className="cc-btm-btn-leave"
                        onClick={() => navigate('/battle-mode')}
                      >
                        Return to Lobby
                      </button>
                    </div>
                  </div>
                )}

                {/* Agree & Start Battle Button */}
                <button
                  type="button"
                  className="cc-btm-agree-btn"
                  disabled={startingTerms}
                  onClick={handleAgreeTerms}
                >
                  <Play size={16} fill="#FFFFFF" color="#FFFFFF" aria-hidden="true" />
                  <span>{startingTerms ? 'Starting Battle...' : 'Agree & Start Battle'}</span>
                  <ArrowRight size={18} strokeWidth={2.6} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {fullscreenWarning && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            background: 'rgba(0,0,0,0.92)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            gap: '1rem',
          }}
        >
          <div style={{ fontSize: '3.5rem' }}>⚠️</div>
          <h2 style={{ color: '#FF6B00', fontSize: '1.8rem', fontWeight: 800 }}>Fullscreen Exit Detected!</h2>
          <p style={{ color: '#ccc', maxWidth: '480px' }}>
            You must stay in fullscreen during a battle. Returning to lobby...
          </p>
        </div>
      )}

      {resultData && (
        <div className="cc-result-backdrop">
          <div className={`cc-result-card ${resultData.theme}`}>
            {resultData.theme === 'result-win' && (
              <div className="cc-confetti-layer" aria-hidden="true">
                {Array.from({ length: 14 }).map((_, idx) => (
                  <span key={idx} className={`cc-confetti-piece cc-confetti-${idx % 5}`}></span>
                ))}
              </div>
            )}

            <div className="cc-result-icon-wrap">
              <div className="cc-result-ring"></div>
              <div className="cc-result-icon">{resultData.icon}</div>
            </div>

            <div className="cc-result-tag">
              {resultData.theme === 'result-win'
                ? '⚡ Victory Achieved'
                : resultData.theme === 'result-lose'
                ? '⚔️ Battle Concluded'
                : '⚠️ Match Ended'}
            </div>

            <h2 className="cc-result-title">{resultData.title}</h2>
            <p className="cc-result-desc">{resultData.desc}</p>

            <div className="cc-result-timer-wrap">
              <div className="cc-result-timer-text">Auto-exiting to lobby in {autoExitSec}s...</div>
              <div className="cc-result-progress-track">
                <div className="cc-result-progress-fill" style={{ width: `${(autoExitSec / 5) * 100}%` }}></div>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-primary w-full cc-result-cta"
              onClick={() => navigate('/battle-mode')}
            >
              Back to Lobby
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

