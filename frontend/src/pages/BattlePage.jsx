import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Bot,
  Bug,
  Check,
  Clock,
  Code2,
  Coins,
  Crown,
  Lock,
  Radio,
  RotateCcw,
  Swords,
  Trophy,
  User,
  Users,
  X,
  Zap,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import PageContainer from '../components/PageContainer';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { promptLoginRequired } from '../components/GlobalOverlays';

function CrossedSwordsLaurel() {
  return (
    <svg width="168" height="74" viewBox="0 0 180 78" fill="none" aria-hidden="true" className="cc-b1x-emblem-svg">
      <defs>
        <linearGradient id="b1xLaurel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFE066" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id="b1xBladeL" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#C4B5FD" />
          <stop offset="100%" stopColor="#7C3AED" />
        </linearGradient>
        <linearGradient id="b1xBladeR" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E9D5FF" />
          <stop offset="100%" stopColor="#6D28D9" />
        </linearGradient>
      </defs>

      {/* Left Golden Laurel */}
      <g fill="url(#b1xLaurel)">
        <path d="M48 64 C28 52, 22 34, 30 14" stroke="#F59E0B" strokeWidth="2.8" strokeLinecap="round" fill="none" />
        <ellipse cx="23" cy="48" rx="7" ry="3.5" transform="rotate(-48 23 48)" />
        <ellipse cx="36" cy="52" rx="6.5" ry="3.2" transform="rotate(24 36 52)" />
        <ellipse cx="20" cy="36" rx="7.5" ry="3.6" transform="rotate(-32 20 36)" />
        <ellipse cx="33" cy="40" rx="6.5" ry="3.2" transform="rotate(34 33 40)" />
        <ellipse cx="21" cy="24" rx="7" ry="3.4" transform="rotate(-16 21 24)" />
        <ellipse cx="34" cy="28" rx="6" ry="3" transform="rotate(42 34 28)" />
        <ellipse cx="29" cy="14" rx="6.5" ry="3" transform="rotate(24 29 14)" />
      </g>

      {/* Right Golden Laurel (mirrored) */}
      <g transform="translate(180 0) scale(-1 1)" fill="url(#b1xLaurel)">
        <path d="M48 64 C28 52, 22 34, 30 14" stroke="#F59E0B" strokeWidth="2.8" strokeLinecap="round" fill="none" />
        <ellipse cx="23" cy="48" rx="7" ry="3.5" transform="rotate(-48 23 48)" />
        <ellipse cx="36" cy="52" rx="6.5" ry="3.2" transform="rotate(24 36 52)" />
        <ellipse cx="20" cy="36" rx="7.5" ry="3.6" transform="rotate(-32 20 36)" />
        <ellipse cx="33" cy="40" rx="6.5" ry="3.2" transform="rotate(34 33 40)" />
        <ellipse cx="21" cy="24" rx="7" ry="3.4" transform="rotate(-16 21 24)" />
        <ellipse cx="34" cy="28" rx="6" ry="3" transform="rotate(42 34 28)" />
        <ellipse cx="29" cy="14" rx="6.5" ry="3" transform="rotate(24 29 14)" />
      </g>

      {/* Crossed Sword Left->Right */}
      <g>
        <path d="M63 10 L71 10 L108 47 L101 54 L63 18 Z" fill="url(#b1xBladeL)" stroke="#5B21B6" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M66 13 L103 50" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
        <rect x="97" y="45" width="22" height="5.5" rx="2.7" transform="rotate(-45 108 47.7)" fill="#EA580C" stroke="#9A3412" strokeWidth="1" />
        <rect x="108" y="51" width="6.5" height="14" rx="2.5" transform="rotate(-45 111 58)" fill="#B45309" />
        <circle cx="117.5" cy="64.5" r="4" fill="#F59E0B" stroke="#9A3412" strokeWidth="1" />
      </g>

      {/* Crossed Sword Right->Left */}
      <g>
        <path d="M117 10 L109 10 L72 47 L79 54 L117 18 Z" fill="url(#b1xBladeR)" stroke="#5B21B6" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M114 13 L77 50" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" opacity="0.65" />
        <rect x="61" y="45" width="22" height="5.5" rx="2.7" transform="rotate(45 72 47.7)" fill="#EA580C" stroke="#9A3412" strokeWidth="1" />
        <rect x="65.5" y="51" width="6.5" height="14" rx="2.5" transform="rotate(45 69 58)" fill="#B45309" />
        <circle cx="62.5" cy="64.5" r="4" fill="#F59E0B" stroke="#9A3412" strokeWidth="1" />
      </g>
    </svg>
  );
}

function ShieldSwordsLaurel() {
  return (
    <svg width="196" height="86" viewBox="0 0 210 92" fill="none" aria-hidden="true" className="cc-b1x-emblem-svg">
      <defs>
        <linearGradient id="b2xLaurel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFE066" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id="b2xShield" x1="72" y1="8" x2="138" y2="82" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A855F7" />
          <stop offset="50%" stopColor="#7C3AED" />
          <stop offset="100%" stopColor="#4C1D95" />
        </linearGradient>
        <linearGradient id="b2xRim" x1="70" y1="6" x2="140" y2="84" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFE484" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>

      {/* Left Golden Laurel */}
      <g fill="url(#b2xLaurel)">
        <path d="M56 76 C34 62, 26 42, 36 18" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" fill="none" />
        <ellipse cx="29" cy="58" rx="8" ry="3.8" transform="rotate(-48 29 58)" />
        <ellipse cx="44" cy="62" rx="7" ry="3.4" transform="rotate(24 44 62)" />
        <ellipse cx="24" cy="44" rx="8.5" ry="4" transform="rotate(-32 24 44)" />
        <ellipse cx="39" cy="48" rx="7" ry="3.4" transform="rotate(34 39 48)" />
        <ellipse cx="26" cy="29" rx="8" ry="3.8" transform="rotate(-16 26 29)" />
        <ellipse cx="41" cy="34" rx="6.8" ry="3.2" transform="rotate(42 41 34)" />
        <ellipse cx="35" cy="18" rx="7" ry="3.2" transform="rotate(24 35 18)" />
      </g>

      {/* Right Golden Laurel */}
      <g transform="translate(210 0) scale(-1 1)" fill="url(#b2xLaurel)">
        <path d="M56 76 C34 62, 26 42, 36 18" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" fill="none" />
        <ellipse cx="29" cy="58" rx="8" ry="3.8" transform="rotate(-48 29 58)" />
        <ellipse cx="44" cy="62" rx="7" ry="3.4" transform="rotate(24 44 62)" />
        <ellipse cx="24" cy="44" rx="8.5" ry="4" transform="rotate(-32 24 44)" />
        <ellipse cx="39" cy="48" rx="7" ry="3.4" transform="rotate(34 39 48)" />
        <ellipse cx="26" cy="29" rx="8" ry="3.8" transform="rotate(-16 26 29)" />
        <ellipse cx="41" cy="34" rx="6.8" ry="3.2" transform="rotate(42 41 34)" />
        <ellipse cx="35" cy="18" rx="7" ry="3.2" transform="rotate(24 35 18)" />
      </g>

      {/* Purple & Gold Shield */}
      <path
        d="M105 8 L138 19 V44 C138 63 123 76 105 84 C87 76 72 63 72 44 V19 L105 8 Z"
        fill="url(#b2xShield)"
        stroke="url(#b2xRim)"
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <path
        d="M105 14 L132 23 V44 C132 59 120 70 105 77"
        stroke="#FFFFFF"
        strokeOpacity="0.22"
        strokeWidth="2"
        fill="none"
      />

      {/* Crossed White/Silver Swords inside Shield */}
      <g>
        <path d="M88 26 L94 26 L118 50 L113 55 L88 31 Z" fill="#F8FAFC" />
        <rect x="108" y="48" width="16" height="4.4" rx="2.2" transform="rotate(-45 116 50.2)" fill="#FBBF24" />
        <rect x="116" y="52.5" width="4.6" height="10" rx="2" transform="rotate(-45 118.3 57.5)" fill="#F59E0B" />

        <path d="M122 26 L116 26 L92 50 L97 55 L122 31 Z" fill="#FFFFFF" />
        <rect x="86" y="48" width="16" height="4.4" rx="2.2" transform="rotate(45 94 50.2)" fill="#FBBF24" />
        <rect x="89.4" y="52.5" width="4.6" height="10" rx="2" transform="rotate(45 91.7 57.5)" fill="#F59E0B" />
      </g>
    </svg>
  );
}

function MatchShieldEmblem() {
  return (
    <svg width="210" height="96" viewBox="0 0 210 96" fill="none" aria-hidden="true" className="cc-b1m-shield-svg">
      <defs>
        <linearGradient id="b1mShieldBg" x1="105" y1="10" x2="105" y2="86" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFDF9" />
          <stop offset="100%" stopColor="#FFF0DD" />
        </linearGradient>
        <linearGradient id="b1mShieldRim" x1="72" y1="10" x2="138" y2="86" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FCD9A8" />
          <stop offset="55%" stopColor="#F5A65B" />
          <stop offset="100%" stopColor="#EA8C35" />
        </linearGradient>
        <linearGradient id="b1mSwordL" x1="82" y1="22" x2="128" y2="70" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C4B5FD" />
          <stop offset="55%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#6D28D9" />
        </linearGradient>
        <linearGradient id="b1mSwordR" x1="128" y1="22" x2="82" y2="70" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#DDD6FE" />
          <stop offset="55%" stopColor="#9333EA" />
          <stop offset="100%" stopColor="#5B21B6" />
        </linearGradient>
        <linearGradient id="b1mLaurel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FCD34D" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>

      {/* Subtle golden sparkles & dashes */}
      <g fill="#FBBF24" opacity="0.9">
        <path d="M40 16l1.8 4.2L46 22l-4.2 1.8L40 28l-1.8-4.2L34 22l4.2-1.8z" />
        <path d="M170 15l1.6 3.8 3.8 1.6-3.8 1.6-1.6 3.8-1.6-3.8-3.8-1.6 3.8-1.6z" />
        <rect x="20" y="34" width="12" height="3.2" rx="1.6" transform="rotate(14 26 35.6)" fill="#F59E0B" />
        <rect x="24" y="52" width="10" height="3" rx="1.5" transform="rotate(-16 29 53.5)" fill="#FBBF24" />
        <rect x="176" y="35" width="12" height="3.2" rx="1.6" transform="rotate(-14 182 36.6)" fill="#F59E0B" />
        <rect x="174" y="52" width="10" height="3" rx="1.5" transform="rotate(16 179 53.5)" fill="#FBBF24" />
        <circle cx="30" cy="68" r="2.2" fill="#F59E0B" />
        <circle cx="180" cy="68" r="2.2" fill="#F59E0B" />
      </g>

      {/* Left Golden Laurel */}
      <g fill="url(#b1mLaurel)">
        <path d="M62 76 C45 64, 41 47, 49 27" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        <ellipse cx="42" cy="61" rx="6.5" ry="3.1" transform="rotate(-48 42 61)" />
        <ellipse cx="54" cy="64" rx="5.8" ry="2.8" transform="rotate(24 54 64)" />
        <ellipse cx="39" cy="49" rx="7" ry="3.2" transform="rotate(-32 39 49)" />
        <ellipse cx="51" cy="52" rx="5.8" ry="2.8" transform="rotate(34 51 52)" />
        <ellipse cx="41" cy="36" rx="6.5" ry="3" transform="rotate(-16 41 36)" />
        <ellipse cx="52" cy="40" rx="5.5" ry="2.6" transform="rotate(42 52 40)" />
        <ellipse cx="48" cy="27" rx="5.8" ry="2.6" transform="rotate(26 48 27)" />
      </g>

      {/* Right Golden Laurel */}
      <g transform="translate(210 0) scale(-1 1)" fill="url(#b1mLaurel)">
        <path d="M62 76 C45 64, 41 47, 49 27" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        <ellipse cx="42" cy="61" rx="6.5" ry="3.1" transform="rotate(-48 42 61)" />
        <ellipse cx="54" cy="64" rx="5.8" ry="2.8" transform="rotate(24 54 64)" />
        <ellipse cx="39" cy="49" rx="7" ry="3.2" transform="rotate(-32 39 49)" />
        <ellipse cx="51" cy="52" rx="5.8" ry="2.8" transform="rotate(34 51 52)" />
        <ellipse cx="41" cy="36" rx="6.5" ry="3" transform="rotate(-16 41 36)" />
        <ellipse cx="52" cy="40" rx="5.5" ry="2.6" transform="rotate(42 52 40)" />
        <ellipse cx="48" cy="27" rx="5.8" ry="2.6" transform="rotate(26 48 27)" />
      </g>

      {/* Glowing Cream Shield */}
      <path
        d="M105 9 L139 20 V45 C139 65 123 79 105 87 C87 79 71 65 71 45 V20 L105 9 Z"
        fill="url(#b1mShieldBg)"
        stroke="url(#b1mShieldRim)"
        strokeWidth="4.2"
        strokeLinejoin="round"
      />
      <path
        d="M105 15 L133 24 V44.5 C133 61 120 73 105 80 C90 73 77 61 77 44.5 V24 L105 15 Z"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="1.6"
        opacity="0.85"
      />

      {/* Crossed Purple Swords */}
      <g>
        <path d="M84 26 L92 26 L118 53 L111 60 L84 33 Z" fill="url(#b1mSwordL)" stroke="#5B21B6" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M87.5 29.5 L113.5 55.5" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" opacity="0.65" />
        <rect x="107" y="51" width="21" height="5.2" rx="2.6" transform="rotate(-45 117.5 53.6)" fill="#7C3AED" stroke="#4C1D95" strokeWidth="1" />
        <rect x="116" y="56" width="6" height="13" rx="2.5" transform="rotate(-45 119 62.5)" fill="#5B21B6" />
        <circle cx="125" cy="68.5" r="3.4" fill="#A855F7" stroke="#4C1D95" strokeWidth="1" />
      </g>
      <g>
        <path d="M126 26 L118 26 L92 53 L99 60 L126 33 Z" fill="url(#b1mSwordR)" stroke="#5B21B6" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M122.5 29.5 L96.5 55.5" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" opacity="0.65" />
        <rect x="82" y="51" width="21" height="5.2" rx="2.6" transform="rotate(45 92.5 53.6)" fill="#7C3AED" stroke="#4C1D95" strokeWidth="1" />
        <rect x="88" y="56" width="6" height="13" rx="2.5" transform="rotate(45 91 62.5)" fill="#5B21B6" />
        <circle cx="85" cy="68.5" r="3.4" fill="#A855F7" stroke="#4C1D95" strokeWidth="1" />
      </g>
    </svg>
  );
}

function CrownShieldSwordsEmblem() {
  return (
    <svg width="224" height="114" viewBox="0 0 224 114" fill="none" aria-hidden="true" className="cc-mf-crown-shield">
      <defs>
        <linearGradient id="mfCrownGrad" x1="92" y1="6" x2="132" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFE87C" />
          <stop offset="55%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id="mfShieldGrad" x1="74" y1="22" x2="150" y2="104" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C084FC" />
          <stop offset="48%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#5B21B6" />
        </linearGradient>
        <linearGradient id="mfShieldRim" x1="72" y1="20" x2="152" y2="106" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id="mfLaurel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id="mfBladeA" x1="86" y1="36" x2="138" y2="86" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </linearGradient>
      </defs>

      {/* Left Golden Laurel */}
      <g fill="url(#mfLaurel)">
        <path d="M64 94 C44 80, 38 60, 48 36" stroke="#F59E0B" strokeWidth="2.8" strokeLinecap="round" fill="none" />
        <ellipse cx="40" cy="76" rx="7.5" ry="3.5" transform="rotate(-48 40 76)" />
        <ellipse cx="55" cy="80" rx="6.5" ry="3.1" transform="rotate(24 55 80)" />
        <ellipse cx="37" cy="61" rx="8" ry="3.6" transform="rotate(-32 37 61)" />
        <ellipse cx="51" cy="65" rx="6.5" ry="3.1" transform="rotate(34 51 65)" />
        <ellipse cx="39" cy="46" rx="7.5" ry="3.4" transform="rotate(-16 39 46)" />
        <ellipse cx="53" cy="51" rx="6.2" ry="3" transform="rotate(42 53 51)" />
        <ellipse cx="47" cy="36" rx="6.5" ry="3" transform="rotate(24 47 36)" />
      </g>

      {/* Right Golden Laurel */}
      <g transform="translate(224 0) scale(-1 1)" fill="url(#mfLaurel)">
        <path d="M64 94 C44 80, 38 60, 48 36" stroke="#F59E0B" strokeWidth="2.8" strokeLinecap="round" fill="none" />
        <ellipse cx="40" cy="76" rx="7.5" ry="3.5" transform="rotate(-48 40 76)" />
        <ellipse cx="55" cy="80" rx="6.5" ry="3.1" transform="rotate(24 55 80)" />
        <ellipse cx="37" cy="61" rx="8" ry="3.6" transform="rotate(-32 37 61)" />
        <ellipse cx="51" cy="65" rx="6.5" ry="3.1" transform="rotate(34 51 65)" />
        <ellipse cx="39" cy="46" rx="7.5" ry="3.4" transform="rotate(-16 39 46)" />
        <ellipse cx="53" cy="51" rx="6.2" ry="3" transform="rotate(42 53 51)" />
        <ellipse cx="47" cy="36" rx="6.5" ry="3" transform="rotate(24 47 36)" />
      </g>

      {/* Golden Crown */}
      <g>
        <path
          d="M92 26 L96 10 L106 18 L112 6 L118 18 L128 10 L132 26 Z"
          fill="url(#mfCrownGrad)"
          stroke="#B45309"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <rect x="92" y="23" width="40" height="5" rx="2.5" fill="#F59E0B" stroke="#B45309" strokeWidth="1.2" />
        <circle cx="96" cy="9" r="2.2" fill="#FEF08A" />
        <circle cx="112" cy="5" r="2.8" fill="#FEF08A" />
        <circle cx="128" cy="9" r="2.2" fill="#FEF08A" />
      </g>

      {/* Purple Bevelled Shield */}
      <path
        d="M112 24 L149 36 V64 C149 84 132 98 112 106 C92 98 75 84 75 64 V36 L112 24 Z"
        fill="url(#mfShieldGrad)"
        stroke="url(#mfShieldRim)"
        strokeWidth="4.4"
        strokeLinejoin="round"
      />
      <path
        d="M112 31 L142 40.5 V63.5 C142 80 128 92 112 99 C96 92 82 80 82 63.5 V40.5 L112 31 Z"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.28"
        strokeWidth="2"
      />

      {/* Crossed Silver Swords */}
      <g>
        <path d="M90 42 L98 42 L127 72 L120 79 L90 49 Z" fill="url(#mfBladeA)" stroke="#475569" strokeWidth="1.1" strokeLinejoin="round" />
        <rect x="117" y="70" width="20" height="5" rx="2.5" transform="rotate(-45 127 72.5)" fill="#FBBF24" stroke="#92400E" strokeWidth="1" />
        <rect x="126" y="75" width="5.5" height="12" rx="2.4" transform="rotate(-45 128.7 81)" fill="#D97706" />
        <circle cx="134" cy="86.5" r="3" fill="#FDE047" stroke="#92400E" strokeWidth="1" />
      </g>
      <g>
        <path d="M134 42 L126 42 L97 72 L104 79 L134 49 Z" fill="url(#mfBladeA)" stroke="#475569" strokeWidth="1.1" strokeLinejoin="round" />
        <rect x="87" y="70" width="20" height="5" rx="2.5" transform="rotate(45 97 72.5)" fill="#FBBF24" stroke="#92400E" strokeWidth="1" />
        <rect x="92.5" y="75" width="5.5" height="12" rx="2.4" transform="rotate(45 95.2 81)" fill="#D97706" />
        <circle cx="90" cy="86.5" r="3" fill="#FDE047" stroke="#92400E" strokeWidth="1" />
      </g>
    </svg>
  );
}

function MatchVsShield() {
  return (
    <div className="cc-mf-vs-wrap" aria-hidden="true">
      <div className="cc-mf-vs-rays" />
      <svg className="cc-mf-vs-svg" width="88" height="98" viewBox="0 0 88 98" fill="none">
        <defs>
          <linearGradient id="mfVsFill" x1="12" y1="8" x2="76" y2="90" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFB03A" />
            <stop offset="52%" stopColor="#FF7900" />
            <stop offset="100%" stopColor="#E64A00" />
          </linearGradient>
          <linearGradient id="mfVsRim" x1="12" y1="6" x2="76" y2="92" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFF7D6" />
            <stop offset="55%" stopColor="#FCD34D" />
            <stop offset="100%" stopColor="#FF9E44" />
          </linearGradient>
        </defs>
        <path
          d="M44 6 L78 19 V49 C78 70 62 84 44 92 C26 84 10 70 10 49 V19 L44 6 Z"
          fill="url(#mfVsFill)"
          stroke="url(#mfVsRim)"
          strokeWidth="4.5"
          strokeLinejoin="round"
        />
        <path
          d="M44 13 L71 23.5 V48.5 C71 65 58 77 44 84 C30 77 17 65 17 48.5 V23.5 L44 13 Z"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.35"
          strokeWidth="1.8"
        />
      </svg>
      <span className="cc-mf-vs-text">VS</span>
    </div>
  );
}

const CONFETTI_PIECES = [
  { x: '-160px', y: '-68px', r: '32deg', c: '#FF7900', d: '0.05s' },
  { x: '-122px', y: '-104px', r: '-45deg', c: '#8148E8', d: '0.08s' },
  { x: '-84px', y: '-86px', r: '58deg', c: '#FBBF24', d: '0.12s' },
  { x: '-188px', y: '-22px', r: '-28deg', c: '#C084FC', d: '0.1s' },
  { x: '-148px', y: '24px', r: '42deg', c: '#FB923C', d: '0.14s' },
  { x: '-62px', y: '-118px', r: '-65deg', c: '#38BDF8', d: '0.06s' },
  { x: '160px', y: '-66px', r: '-36deg', c: '#FF7900', d: '0.04s' },
  { x: '124px', y: '-102px', r: '44deg', c: '#8148E8', d: '0.09s' },
  { x: '84px', y: '-88px', r: '-52deg', c: '#FBBF24', d: '0.11s' },
  { x: '190px', y: '-24px', r: '30deg', c: '#C084FC', d: '0.08s' },
  { x: '148px', y: '22px', r: '-40deg', c: '#FB923C', d: '0.15s' },
  { x: '64px', y: '-116px', r: '62deg', c: '#34D399', d: '0.07s' },
];

const DIFFICULTIES = [
  { key: 'Easy', letter: 'E', coins: 15, variant: 'easy' },
  { key: 'Medium', letter: 'M', coins: 20, variant: 'medium' },
  { key: 'Hard', letter: 'H', coins: 30, variant: 'hard' },
];

export default function BattlePage() {
  const [searchParams] = useSearchParams();
  const mode = searchParams.get('mode');
  const navigate = useNavigate();
  const { user, isLoggedIn, showSystemHUD } = useAuth();

  const [diffLocks, setDiffLocks] = useState({ Easy: true, Medium: true, Hard: true });
  const [phase, setPhase] = useState('lobby'); // lobby | waiting | matched | error
  const [selectedDifficulty, setSelectedDifficulty] = useState(null);
  const [lastDifficulty, setLastDifficulty] = useState(null);
  const [startingMatch, setStartingMatch] = useState(false);
  const [waitingText, setWaitingText] = useState('FINDING HUMAN OPPONENT...');
  const [mmState, setMmState] = useState('IDLE');
  const [countdownSec, setCountdownSec] = useState(6);
  const [deadlineEpochMs, setDeadlineEpochMs] = useState(null);
  const [matchError, setMatchError] = useState('');
  const [matchedData, setMatchedData] = useState(null);
  const [matchStage, setMatchStage] = useState('found'); // found | connecting | ready
  const [matchCountdown, setMatchCountdown] = useState(4);
  const [clashActive, setClashActive] = useState(false);
  const [matchRevealActive, setMatchRevealActive] = useState(false);

  const [noCoinsModal, setNoCoinsModal] = useState(null);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [friends, setFriends] = useState([]);
  const [friendsLoading, setFriendsLoading] = useState(false);
  const [invitingFriendId, setInvitingFriendId] = useState(null);
  const [pulseOverlay, setPulseOverlay] = useState(false);

  const searchIntervalRef = useRef(null);
  const countdownIntervalRef = useRef(null);
  const rePingIntervalRef = useRef(null);
  const pollErrorCountRef = useRef(0);
  const searchInFlightRef = useRef(false);
  const matchHandledRef = useRef(false);
  const matchTimersRef = useRef([]);

  const clearMatchTimers = () => {
    matchTimersRef.current.forEach((id) => clearTimeout(id));
    matchTimersRef.current = [];
  };

  const clearSearchTimers = () => {
    if (searchIntervalRef.current) {
      clearInterval(searchIntervalRef.current);
      searchIntervalRef.current = null;
    }
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
  };

  const handleMatch = (data) => {
    if (!data?.battleId || matchHandledRef.current) return;
    matchHandledRef.current = true;
    clearSearchTimers();
    clearMatchTimers();
    pollErrorCountRef.current = 0;
    searchInFlightRef.current = false;
    setDeadlineEpochMs(null);
    setMmState(data.opponentType === 'AI' ? 'AI_MATCH_CREATED' : 'HUMAN_MATCH_CREATED');
    setMatchedData(data);
    setMatchStage('preparing');
    setMatchCountdown(4);
    setMatchError('');
    setPhase('matched');
    setStartingMatch(false);

    matchTimersRef.current.push(
      setTimeout(() => {
        setClashActive(true);
        matchTimersRef.current.push(setTimeout(() => setMatchRevealActive(true), 250));
      }, 500),
      setTimeout(() => {
        setMatchCountdown(3);
        setMatchStage('connecting');
      }, 1100),
      setTimeout(() => setMatchCountdown(2), 2200),
      setTimeout(() => {
        setMatchCountdown(1);
        setMatchStage('ready');
      }, 3200),
      setTimeout(() => {
        navigate(`/battle-room?battleId=${data.battleId}`);
      }, 4500)
    );
  };

  const startWaitingPolling = (initialDeadlineMs) => {
    clearSearchTimers();
    if (initialDeadlineMs) {
      setDeadlineEpochMs(initialDeadlineMs);
      const initialRem = Math.max(0, Math.ceil((initialDeadlineMs - Date.now()) / 1000));
      setCountdownSec(initialRem);
      countdownIntervalRef.current = setInterval(() => {
        const rem = Math.max(0, Math.ceil((initialDeadlineMs - Date.now()) / 1000));
        setCountdownSec(rem);
        if (rem <= 0) {
          setMmState((prev) => (prev === 'HUMAN_SEARCHING' ? 'AI_MATCHMAKING' : prev));
          setWaitingText('No human opponent available. Finding an AI opponent...');
        }
      }, 200);
    }

    searchIntervalRef.current = setInterval(async () => {
      try {
        const statusRes = await api.getMatchmakingStatus();
        pollErrorCountRef.current = 0;
        if (statusRes?.status === 'matched' && statusRes.battleId) {
          handleMatch(statusRes);
        } else if (
          statusRes?.status === 'ai_matchmaking' ||
          statusRes?.state === 'AI_MATCHMAKING' ||
          statusRes?.state === 'HUMAN_SEARCH_EXPIRED'
        ) {
          setMmState('AI_MATCHMAKING');
          setCountdownSec(0);
          setWaitingText('No human opponent available. Finding an AI opponent...');
        } else if (statusRes?.status === 'error') {
          failSearch(statusRes.error || 'Matchmaking failed. Please try again.');
        } else if (statusRes?.status === 'waiting' && statusRes.deadlineEpochMs) {
          const rem = Math.max(0, Math.ceil((statusRes.deadlineEpochMs - Date.now()) / 1000));
          setCountdownSec(rem);
        }
      } catch (pollErr) {
        pollErrorCountRef.current += 1;
        if (pollErrorCountRef.current >= 6) {
          failSearch(
            pollErr?.message || 'Unable to reach matchmaking server. Check your connection and try again.'
          );
        }
      }
    }, 750);
  };

  useEffect(() => {
    if (!isLoggedIn) return;
    let mounted = true;

    const onMatchmakingEvent = (ev) => {
      const data = ev?.detail;
      if (!data) return;
      if (data.event === 'HUMAN_OPPONENT_FOUND') {
        setMmState('HUMAN_MATCH_FOUND');
        setWaitingText('Human opponent found! Preparing battle...');
      } else if (data.event === 'HUMAN_MATCH_CREATED' || data.event === 'AI_MATCH_CREATED') {
        handleMatch(data);
      } else if (data.event === 'HUMAN_SEARCH_EXPIRED' || data.event === 'AI_MATCHMAKING_STARTED') {
        setMmState('AI_MATCHMAKING');
        setCountdownSec(0);
        setWaitingText('No human opponent available. Finding an AI opponent...');
      } else if (data.event === 'MATCHMAKING_ERROR') {
        failSearch(data.error || 'Matchmaking failed. Please try again.');
      }
    };

    window.addEventListener('cc:matchmakingEvent', onMatchmakingEvent);

    (async () => {
      try {
        const active = await api.checkMyActiveBattle();
        if (mounted && active && active.status === 'matched') {
          navigate(`/battle-room?battleId=${active.battleId}`, { replace: true });
          return;
        }
        const mmStatus = await api.getMatchmakingStatus();
        if (mounted && mmStatus) {
          if (mmStatus.status === 'matched' && mmStatus.battleId) {
            handleMatch(mmStatus);
            return;
          }
          if (mmStatus.status === 'waiting') {
            setSelectedDifficulty(mmStatus.difficulty || 'Easy');
            setLastDifficulty(mmStatus.difficulty || 'Easy');
            setMmState('HUMAN_SEARCHING');
            setWaitingText('FINDING HUMAN OPPONENT...');
            setPhase('waiting');
            startWaitingPolling(mmStatus.deadlineEpochMs || Date.now() + 6000);
          } else if (mmStatus.status === 'ai_matchmaking') {
            setSelectedDifficulty(mmStatus.difficulty || 'Easy');
            setLastDifficulty(mmStatus.difficulty || 'Easy');
            setMmState('AI_MATCHMAKING');
            setCountdownSec(0);
            setWaitingText('No human opponent available. Finding an AI opponent...');
            setPhase('waiting');
            startWaitingPolling(null);
          }
        }
        const settings = await api.getSettings();
        if (mounted && settings?.battle) {
          const b = settings.battle;
          setDiffLocks({
            Easy: b.easyEnabled ?? true,
            Medium: b.mediumEnabled ?? true,
            Hard: b.hardEnabled ?? true,
          });
        }
      } catch {}
    })();

    return () => {
      mounted = false;
      window.removeEventListener('cc:matchmakingEvent', onMatchmakingEvent);
      clearMatchTimers();
      if (searchIntervalRef.current || countdownIntervalRef.current) {
        clearSearchTimers();
        if (!matchHandledRef.current) {
          api.cancelFindBattle().catch(() => {});
        }
      }
      if (rePingIntervalRef.current) {
        clearInterval(rePingIntervalRef.current);
      }
    };
  }, [navigate, isLoggedIn]);

  const failSearch = (message) => {
    clearSearchTimers();
    api.cancelFindBattle().catch(() => {});
    clearMatchTimers();
    pollErrorCountRef.current = 0;
    searchInFlightRef.current = false;
    matchHandledRef.current = false;
    setDeadlineEpochMs(null);
    setMmState('ERROR');
    setStartingMatch(false);
    setMatchError(message || 'Connection lost while searching for an opponent. Please try again.');
    setPhase('error');
  };

  const cancelSearch = () => {
    clearSearchTimers();
    api.cancelFindBattle().catch(() => {});
    clearMatchTimers();
    pollErrorCountRef.current = 0;
    searchInFlightRef.current = false;
    matchHandledRef.current = false;
    setDeadlineEpochMs(null);
    setMmState('IDLE');
    setCountdownSec(6);
    setStartingMatch(false);
    setSelectedDifficulty(null);
    setMatchError('');
    setClashActive(false);
    setMatchRevealActive(false);
    setPhase('lobby');
  };

  const findRandomBattle = async (difficulty) => {
    if (!difficulty) return;
    if (searchInFlightRef.current || startingMatch || (phase !== 'lobby' && phase !== 'error')) return;
    if (!isLoggedIn) {
      promptLoginRequired();
      return;
    }

    searchInFlightRef.current = true;
    matchHandledRef.current = false;
    pollErrorCountRef.current = 0;
    setMatchError('');
    setStartingMatch(true);
    setSelectedDifficulty(difficulty);
    setLastDifficulty(difficulty);
    const costMap = { Easy: 15, Medium: 20, Hard: 30 };
    const cost = costMap[difficulty] || 15;

    try {
      const balance = await api.getCoinBalance();
      const coins = typeof balance === 'object' ? balance.coins ?? balance.balance ?? 0 : Number(balance);
      if (coins < cost) {
        setNoCoinsModal({ difficulty, cost, coins });
        setStartingMatch(false);
        searchInFlightRef.current = false;
        setPhase('lobby');
        return;
      }
    } catch {}

    if (mode === '2v2') {
      setInviteModalOpen(true);
      setFriendsLoading(true);
      setStartingMatch(false);
      searchInFlightRef.current = false;
      setPhase('lobby');
      try {
        const overview = await api.getFriendsOverview();
        setFriends(overview.friends || []);
      } catch {
        setFriends([]);
      } finally {
        setFriendsLoading(false);
      }
      return;
    }

    setMmState('HUMAN_SEARCHING');
    setCountdownSec(6);
    setPhase('waiting');
    setWaitingText('FINDING HUMAN OPPONENT...');

    try {
      const res = await api.findBattle(difficulty, mode === 'error' ? 'error' : undefined);
      if (res.status === 'matched') {
        handleMatch(res);
      } else {
        setStartingMatch(false);
        searchInFlightRef.current = false;
        const deadlineMs = res.deadlineEpochMs || Date.now() + 6000;
        startWaitingPolling(deadlineMs);
      }
    } catch (e) {
      const msg = e?.message || 'Unable to start matchmaking right now. Please try again.';
      if (/insufficient|not enough|coins/i.test(msg)) {
        setNoCoinsModal({ difficulty, cost, coins: 0, customMsg: msg });
        cancelSearch();
      } else {
        failSearch(msg);
      }
    }
  };

  const recruitFriend = async (friendId) => {
    if (invitingFriendId || pulseOverlay) return;
    setInvitingFriendId(friendId);
    const cleanup = () => {
      if (rePingIntervalRef.current) {
        clearInterval(rePingIntervalRef.current);
        rePingIntervalRef.current = null;
      }
      setInvitingFriendId(null);
      setPulseOverlay(false);
    };

    setPulseOverlay(true);

    const performPing = async () => {
      try {
        const res = await api.inviteTeamBattle(friendId, selectedDifficulty);
        if (res.error) {
          showSystemHUD(res.error, 'error');
          cleanup();
        }
      } catch (err) {
        showSystemHUD(err.message, 'error');
        cleanup();
      }
    };

    await performPing();
    rePingIntervalRef.current = setInterval(performPing, 10000);
  };

  const is2v2 = mode === '2v2';
  const isMatchedView = phase === 'matched';
  const isRadarHeroView = (phase === 'waiting' || phase === 'error') && !is2v2;
  const isMatchmakingView = phase !== 'lobby';
  const showHeroCharacters = !isRadarHeroView;
  const leftHeroImg = is2v2 ? '/images/battle-2v2-team-a.png' : '/images/battle-1v1-left-purple.png';
  const rightHeroImg = is2v2 ? '/images/battle-2v2-team-b.png' : '/images/battle-1v1-right-orange.png';
  const leftHeroAlt = is2v2
    ? 'Team A purple coding duo working together on laptops'
    : 'Purple team developer typing intently on a coding laptop';
  const rightHeroAlt = is2v2
    ? 'Team B orange coding duo competing together with a trophy and laptop'
    : 'Orange team developer celebrating victory with a trophy and laptop';

  return (
    <div className="cc-b1x-page">
      {/* Soft Pastel Background Waves */}
      <div className="cc-b1x-wave-top" aria-hidden="true">
        <svg viewBox="0 0 1440 320" preserveAspectRatio="none">
          <path
            d="M0 95 C230 220, 480 40, 720 130 C980 230, 1210 60, 1440 120 L1440 320 L0 320 Z"
            fill="url(#b1xWaveTop)"
          />
          <defs>
            <linearGradient id="b1xWaveTop" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#e8dcff" stopOpacity="0.72" />
              <stop offset="50%" stopColor="#faf7ff" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#ffe1c4" stopOpacity="0.72" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* Stadium Backdrop for Match Found View */}
      {isMatchedView && (
        <div className="cc-mf-stadium" aria-hidden="true">
          <div className="cc-mf-beam is-left" />
          <div className="cc-mf-beam is-right" />
          <div className="cc-mf-pennant is-purple">
            <span>&lt;/&gt;</span>
          </div>
          <div className="cc-mf-pennant is-orange">
            <span>&lt;/&gt;</span>
          </div>
        </div>
      )}

      <Navbar activePage="battle" />

      <main className="page-content cc-b1x-main">
        <PageContainer className="cc-b1x-container">
          {/* Hero Section with Rival Coders / Teams (Lobby & Match Found) or Centered Shield Emblem (Waiting/Error) */}
          <header
            className={`cc-b1x-hero ${is2v2 ? 'is-2v2' : ''} ${isRadarHeroView ? 'is-matchmaking' : ''} ${
              isMatchedView ? 'is-matched-hero' : ''
            }`}
          >
            {showHeroCharacters && (
              <div className="cc-b1x-rival is-left">
                <div className="cc-b1x-rival-stack">
                  <img src={leftHeroImg} alt={leftHeroAlt} className="cc-b1x-rival-img" />
                  {is2v2 && <span className="cc-b2x-team-pill is-team-a">Team A</span>}
                </div>
              </div>
            )}

            <div className="cc-b1x-hero-center">
              <div className="cc-b1x-emblem">
                {mode === 'error' ? (
                  <span className="cc-b1x-bug-badge">
                    <Bug size={44} strokeWidth={2.2} aria-hidden="true" />
                  </span>
                ) : isMatchedView && !is2v2 ? (
                  <CrownShieldSwordsEmblem />
                ) : isRadarHeroView ? (
                  <MatchShieldEmblem />
                ) : is2v2 ? (
                  <ShieldSwordsLaurel />
                ) : (
                  <CrossedSwordsLaurel />
                )}
              </div>

              <h1 className="cc-b1x-title">
                {mode === 'error' ? (
                  <>
                    Error <span>Battle Arena</span>
                  </>
                ) : is2v2 ? (
                  <>
                    2vs2 <span>Battle Arena</span>
                  </>
                ) : isMatchmakingView ? (
                  <>
                    1 vs 1 <span>Battle Arena</span>
                  </>
                ) : (
                  <>
                    1vs1 <span>Battle Arena</span>
                  </>
                )}
              </h1>

              <p className="cc-b1x-subtitle">
                {is2v2
                  ? 'Team up with a partner, outsmart the opposing team, and claim victory in an intense coding battle.'
                  : 'Enter the arena, outsmart your opponent, and claim your victory in a high-stakes coding duel.'}
              </p>

              <div className="cc-b1x-accent-bar" />
            </div>

            {showHeroCharacters && (
              <div className="cc-b1x-rival is-right">
                <div className="cc-b1x-rival-stack">
                  <img src={rightHeroImg} alt={rightHeroAlt} className="cc-b1x-rival-img" />
                  {is2v2 && <span className="cc-b2x-team-pill is-team-b">Team B</span>}
                </div>
              </div>
            )}
          </header>

          {/* Central Challenge / Matchmaking Card */}
          <section
            className={`cc-b1x-card-shell ${isRadarHeroView ? 'is-matchmaking' : ''} ${
              isMatchedView ? 'is-mf-shell' : ''
            }`}
            aria-label="Battle matchmaking"
          >
            <div className={`cc-b1x-card ${isRadarHeroView ? 'is-matchmaking' : ''} ${isMatchedView ? 'is-mf-card' : ''}`}>
              {phase === 'lobby' && (
                <div className="cc-b1x-lobby">
                  <div className="cc-b1x-card-head">
                    <h2>
                      Choose Your <span>Challenge</span>
                    </h2>
                    <p>
                      {is2v2
                        ? 'SELECT DIFFICULTY TO FIND AN OPPONENT TEAM'
                        : 'SELECT DIFFICULTY TO FIND AN OPPONENT'}
                    </p>
                  </div>

                  <div className="cc-b1x-diff-grid">
                    {DIFFICULTIES.map((d) => {
                      const enabled = diffLocks[d.key];
                      const isSelected = selectedDifficulty === d.key;
                      return (
                        <button
                          key={d.key}
                          type="button"
                          disabled={!enabled || startingMatch}
                          onClick={() => enabled && findRandomBattle(d.key)}
                          className={`cc-b1x-diff-card is-${d.variant} ${isSelected ? 'is-selected' : ''} ${
                            enabled ? '' : 'is-locked'
                          }`}
                        >
                          <span className="cc-b1x-diff-badge">{d.letter}</span>
                          <div className="cc-b1x-diff-copy">
                            <strong>
                              {d.key}
                              {!enabled && (
                                <span className="cc-b1x-locked-tag">
                                  <Lock size={11} aria-hidden="true" /> LOCKED
                                </span>
                              )}
                            </strong>
                            <span>{d.coins} COINS</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Arena Rules */}
                  <div className="cc-b1x-rules">
                    <div className="cc-b1x-rules-title">
                      <i aria-hidden="true" />
                      <span>ARENA RULES</span>
                      <i aria-hidden="true" />
                    </div>

                    <div className="cc-b1x-rules-row">
                      <div className="cc-b1x-rule-item is-win">
                        <span className="cc-b1x-rule-icon is-gold">
                          <Trophy size={20} fill="#FBBF24" color="#D97706" aria-hidden="true" />
                        </span>
                        <div>
                          <small>Winner:</small>
                          <strong>2X Reward</strong>
                        </div>
                      </div>

                      <span className="cc-b1x-rule-divider" aria-hidden="true" />

                      <div className="cc-b1x-rule-item is-loss">
                        <span className="cc-b1x-rule-icon is-red">
                          <X size={20} strokeWidth={3} aria-hidden="true" />
                        </span>
                        <div>
                          <small>Loser:</small>
                          <strong>No Reward</strong>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {phase === 'waiting' && (
                <div className="cc-b1m-waiting" role="status" aria-live="polite">
                  <div className="cc-b1m-radar" aria-hidden="true">
                    <div className="cc-b1m-radar-halo" />
                    <div className="cc-b1m-radar-ring is-outer" />
                    <div className="cc-b1m-radar-ring is-mid" />
                    <div className="cc-b1m-radar-ring is-inner" />
                    <div className="cc-b1m-radar-sweep" />

                    {/* Orbiting orange & purple scanning indicators */}
                    <div className="cc-b1m-orbit is-outer">
                      <span className="cc-b1m-dot is-purple-lg" />
                      <span className="cc-b1m-dot is-purple-sm" />
                    </div>
                    <div className="cc-b1m-orbit is-mid">
                      <span className="cc-b1m-dot is-orange-lg" />
                      <span className="cc-b1m-dot is-orange-sm" />
                    </div>
                    <div className="cc-b1m-orbit is-inner">
                      <span className="cc-b1m-dot is-orange-dot" />
                    </div>

                    <div className="cc-b1m-core-ring">
                      <div className="cc-b1m-core">
                        {mmState === 'AI_MATCHMAKING' ? (
                          <Bot size={30} color="#FFFFFF" strokeWidth={1.8} />
                        ) : (
                          <User size={30} fill="#FFFFFF" color="#FFFFFF" strokeWidth={1.6} />
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="cc-b1m-copy">
                    <h3>{mmState === 'AI_MATCHMAKING' ? 'Connecting AI Opponent' : 'Finding Opponent'}</h3>
                    <p className={`cc-b1m-status ${mmState === 'AI_MATCHMAKING' ? 'is-ai-transition' : ''}`}>
                      {waitingText}
                    </p>
                    <div className="cc-b1m-meta-pills">
                      {mmState === 'HUMAN_SEARCHING' && (
                        <span className="cc-b1m-countdown-pill" aria-label={`Human search time remaining ${countdownSec} seconds`}>
                          <Clock size={13} aria-hidden="true" />
                          <span>Human Priority: {countdownSec}s</span>
                        </span>
                      )}
                      {selectedDifficulty && (
                        <span className={`cc-b1m-diff-pill is-${selectedDifficulty.toLowerCase()}`}>
                          {selectedDifficulty} Arena
                        </span>
                      )}
                    </div>
                  </div>

                  {mmState === 'HUMAN_SEARCHING' && (
                    <button type="button" className="cc-b1m-cancel-btn" onClick={cancelSearch}>
                      <X size={16} strokeWidth={2.4} aria-hidden="true" />
                      <span>Cancel Search</span>
                    </button>
                  )}
                </div>
              )}

              {phase === 'matched' && (
                <div className="cc-mf-wrap" role="status" aria-live="polite">
                  {/* Confetti burst strictly after genuine backend match confirmation */}
                  <div className="cc-mf-confetti" aria-hidden="true">
                    {CONFETTI_PIECES.map((p, idx) => (
                      <span
                        key={idx}
                        style={{
                          '--mf-x': p.x,
                          '--mf-y': p.y,
                          '--mf-r': p.r,
                          '--mf-c': p.c,
                          '--mf-d': p.d,
                        }}
                      />
                    ))}
                  </div>

                  {/* Overlapping Glowing Match Found Badge */}
                  <div className="cc-mf-top-badge-wrap">
                    <span className="cc-mf-burst is-left" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </span>
                    <div className="cc-mf-badge">
                      <Zap size={20} fill="#FFE866" color="#FFE866" strokeWidth={1.6} aria-hidden="true" />
                      <span>MATCH FOUND!</span>
                    </div>
                    <span className="cc-mf-burst is-right" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </span>
                  </div>

                  {/* Split Purple vs Orange Player Comparison Banner */}
                  <div className={`cc-mf-vs-banner ${clashActive ? 'is-clashed' : ''}`}>
                    <div className="cc-mf-player is-challenger">
                      <div className="cc-mf-avatar-wrap is-purple">
                        <span className="cc-mf-crown-chip" aria-hidden="true">
                          <Crown size={15} fill="#FFFFFF" color="#FFFFFF" />
                        </span>
                        <div className="cc-mf-avatar is-purple">
                          {user?.avatarUrl ? (
                            <img
                              src={user.avatarUrl}
                              alt={user.displayName || user.username}
                              className="cc-avatar-img"
                            />
                          ) : (
                            <span>{(user?.displayName || user?.username || 'C').charAt(0).toUpperCase()}</span>
                          )}
                        </div>
                      </div>
                      <div className="cc-mf-name">{user?.displayName || user?.username || 'Challenger'}</div>
                      <span className="cc-mf-role is-challenger">
                        <Trophy size={12} aria-hidden="true" />
                        <span>CHALLENGER</span>
                      </span>
                    </div>

                    <MatchVsShield />

                    <div className="cc-mf-player is-opponent">
                      <div className="cc-mf-avatar-wrap is-orange">
                        <div className="cc-mf-avatar is-orange">
                          {matchedData?.opponentType === 'AI' ? (
                            <Bot size={42} color="#FFFFFF" strokeWidth={1.9} aria-hidden="true" />
                          ) : matchedData?.opponentAvatarUrl ? (
                            <img
                              src={matchedData.opponentAvatarUrl}
                              alt={matchedData.opponentName || 'Opponent'}
                              className="cc-avatar-img"
                            />
                          ) : (
                            <span>{(matchedData?.opponentName || 'O').charAt(0).toUpperCase()}</span>
                          )}
                        </div>
                      </div>
                      <div className="cc-mf-name">{matchedData?.opponentName || 'Opponent'}</div>
                      <span className="cc-mf-role is-opponent">
                        {matchedData?.opponentType === 'AI' ? (
                          <Bot size={12} aria-hidden="true" />
                        ) : (
                          <Swords size={12} aria-hidden="true" />
                        )}
                        <span>
                          {matchedData?.opponentType === 'AI'
                            ? `AI OPPONENT • ${(matchedData.aiDifficulty || selectedDifficulty || 'Easy').toUpperCase()}`
                            : 'OPPONENT'}
                        </span>
                      </span>
                    </div>
                  </div>

                  {/* 4-Stage Horizontal Match Progress Timeline */}
                  <ol className="cc-mf-timeline" aria-label="Match preparation progress">
                    <li className="cc-mf-step is-done">
                      <span className="cc-mf-step-dot">
                        <Check size={17} strokeWidth={3} aria-hidden="true" />
                      </span>
                      <span className="cc-mf-step-label">Match Found</span>
                    </li>

                    <li
                      className={`cc-mf-line ${
                        matchStage === 'connecting' || matchStage === 'ready' ? 'is-done' : 'is-active'
                      }`}
                      aria-hidden="true"
                    />

                    <li
                      className={`cc-mf-step ${
                        matchStage === 'connecting' || matchStage === 'ready' ? 'is-done' : 'is-active'
                      }`}
                    >
                      <span className="cc-mf-step-dot">
                        <Check size={17} strokeWidth={3} aria-hidden="true" />
                      </span>
                      <span className="cc-mf-step-label">Preparing Arena</span>
                    </li>

                    <li
                      className={`cc-mf-line ${
                        matchStage === 'ready' ? 'is-done' : matchStage === 'connecting' ? 'is-active' : ''
                      }`}
                      aria-hidden="true"
                    />

                    <li
                      className={`cc-mf-step ${
                        matchStage === 'ready'
                          ? 'is-done'
                          : matchStage === 'connecting'
                            ? 'is-active'
                            : 'is-pending'
                      }`}
                    >
                      <span className="cc-mf-step-dot">
                        {matchStage === 'ready' ? (
                          <Check size={17} strokeWidth={3} aria-hidden="true" />
                        ) : (
                          <Radio size={17} strokeWidth={2.4} aria-hidden="true" />
                        )}
                      </span>
                      <span className="cc-mf-step-label">Connecting</span>
                    </li>

                    <li className={`cc-mf-line ${matchStage === 'ready' ? 'is-done' : ''}`} aria-hidden="true" />

                    <li className={`cc-mf-step ${matchStage === 'ready' ? 'is-done' : 'is-pending'}`}>
                      <span className="cc-mf-step-dot">
                        {matchStage === 'ready' ? (
                          <Check size={17} strokeWidth={3} aria-hidden="true" />
                        ) : (
                          <Code2 size={16} strokeWidth={2.4} aria-hidden="true" />
                        )}
                      </span>
                      <span className="cc-mf-step-label">Battle Ready</span>
                    </li>
                  </ol>

                  {/* Honest Indeterminate Loading Section (No Fake %) */}
                  <div className={`cc-mf-loading ${matchRevealActive ? 'is-active' : ''}`}>
                    <p className="cc-mf-loading-title">
                      {matchStage === 'ready' ? 'Battle Ready — Launching Arena...' : 'Entering Battle Room...'}
                    </p>
                    <div className="cc-mf-bar-track" role="progressbar" aria-label="Entering Battle Room">
                      <div className="cc-mf-bar-indeterminate" />
                    </div>
                    <span className="cc-mf-loading-sub">
                      {matchStage === 'preparing' && 'Confirming arena room details...'}
                      {matchStage === 'connecting' && 'Connecting to your battle room...'}
                      {matchStage === 'ready' && `Redirecting in ${matchCountdown}s`}
                    </span>
                  </div>

                  {/* Glowing Stadium Pedestal Base */}
                  <div className="cc-mf-platform" aria-hidden="true" />
                </div>
              )}

              {phase === 'error' && (
                <div className="cc-b1m-error" role="alert">
                  <div className="cc-b1m-error-icon" aria-hidden="true">
                    <AlertCircle size={34} strokeWidth={2.2} />
                  </div>
                  <div className="cc-b1m-copy">
                    <h3>Search Failed</h3>
                    <p className="cc-b1m-error-msg">{matchError}</p>
                  </div>
                  <div className="cc-b1m-error-actions">
                    <button
                      type="button"
                      className="cc-b1m-retry-btn"
                      onClick={() => findRandomBattle(lastDifficulty || selectedDifficulty || 'Easy')}
                    >
                      <RotateCcw size={16} aria-hidden="true" />
                      <span>Retry Search</span>
                    </button>
                    <button type="button" className="cc-b1m-cancel-btn" onClick={cancelSearch}>
                      <X size={16} strokeWidth={2.4} aria-hidden="true" />
                      <span>Back to Arena</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        </PageContainer>
      </main>

      {/* Bottom Pastel Wave Accent */}
      <div className="cc-b1x-wave-bottom" aria-hidden="true">
        <svg viewBox="0 0 1440 130" preserveAspectRatio="none">
          <path
            d="M0 40 C240 120, 480 18, 760 88 C1040 135, 1260 40, 1440 24 L1440 130 L0 130 Z"
            fill="url(#b1xWaveBot)"
          />
          <defs>
            <linearGradient id="b1xWaveBot" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#dfcaff" stopOpacity="0.65" />
              <stop offset="48%" stopColor="#fff2e6" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#ffd1a3" stopOpacity="0.68" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* Not Enough Coins / Matchmaking Error Modal */}
      {noCoinsModal && (
        <div className="cc-b1x-modal-backdrop" role="dialog" aria-modal="true" onClick={() => setNoCoinsModal(null)}>
          <div className="cc-b1x-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cc-b1x-modal-icon">
              <Coins size={28} aria-hidden="true" />
            </div>
            <h3>{noCoinsModal.customMsg ? 'Could Not Start Match' : 'Not Enough Coins'}</h3>
            <p>
              {noCoinsModal.customMsg || (
                <>
                  A <strong>{noCoinsModal.difficulty}</strong> battle requires{' '}
                  <strong>{noCoinsModal.cost} coins</strong>.
                  <br />
                  You currently have <span className="is-red">{noCoinsModal.coins} coins</span>.
                </>
              )}
            </p>
            <button type="button" className="cc-b1x-modal-btn" onClick={() => setNoCoinsModal(null)}>
              Got it
            </button>
          </div>
        </div>
      )}

      {/* 2v2 Recruit Teammate Modal */}
      {inviteModalOpen && (
        <div className="cc-b1x-modal-backdrop" role="dialog" aria-modal="true" onClick={() => setInviteModalOpen(false)}>
          <div className="cc-b1x-modal is-wide" onClick={(e) => e.stopPropagation()}>
            <div className="cc-b1x-invite-head">
              <div>
                <h3>
                  <Users size={18} aria-hidden="true" /> Recruit Teammate
                </h3>
                <p>Mission Difficulty: {selectedDifficulty}</p>
              </div>
              <button
                type="button"
                className="cc-b1x-close-btn"
                aria-label="Close modal"
                onClick={() => setInviteModalOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            {friendsLoading ? (
              <div className="cc-b1x-friends-state">
                <div className="loading-spinner" />
              </div>
            ) : friends.length === 0 ? (
              <p className="cc-b1x-friends-state">No friends found. Add friends to play 2 vs 2!</p>
            ) : (
              <div className="cc-b1x-friends-list">
                {friends.map((friend) => (
                  <div key={friend.userId} className="friend-item">
                    <div className="friend-info">
                      <div className="friend-avatar-container">
                        <span className="friend-avatar">
                          {friend.avatarUrl ? (
                            <img
                              src={friend.avatarUrl}
                              alt={friend.displayName || friend.username}
                              className="cc-avatar-img"
                            />
                          ) : (
                            (friend.displayName ? friend.displayName[0] : friend.username[0]).toUpperCase()
                          )}
                        </span>
                        <span className={`status-indicator ${friend.isOnline ? 'online' : 'offline'}`} />
                      </div>
                      <div className="friend-details">
                        <span className="friend-name">{friend.displayName || friend.username}</span>
                        <span className="status-text">{friend.isOnline ? 'Active Now' : 'Offline'}</span>
                      </div>
                    </div>
                    {friend.isOnline ? (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={invitingFriendId !== null}
                        onClick={() => recruitFriend(friend.userId)}
                      >
                        {invitingFriendId === friend.userId ? 'Inviting...' : 'Invite'}
                      </button>
                    ) : (
                      <button type="button" className="btn btn-disabled btn-sm" disabled>
                        Invite
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {pulseOverlay && (
        <div className="hud-pulse-overlay">
          <div className="hud-pulse-card">
            <div className="hud-pulse-loader" />
            <div className="hud-pulse-text">Establishing Link...</div>
            <p style={{ color: 'var(--text-secondary)', marginTop: '-1rem' }}>
              Waiting for friend to accept mission
            </p>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ marginTop: '1rem' }}
              onClick={() => {
                if (rePingIntervalRef.current) {
                  clearInterval(rePingIntervalRef.current);
                  rePingIntervalRef.current = null;
                }
                setInvitingFriendId(null);
                setPulseOverlay(false);
              }}
            >
              Cancel Request
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
