import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import SockJS from 'sockjs-client';
import { Client } from '@stomp/stompjs';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Code2,
  Copy,
  Crown,
  FileInput,
  FileOutput,
  FlaskConical,
  Home,
  Maximize2,
  Minimize2,
  Monitor,
  Moon,
  Play,
  Settings,
  Sun,
  Swords,
  Timer,
  Trophy,
  X,
} from 'lucide-react';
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

function RoomHeaderShield() {
  return (
    <svg width="166" height="66" viewBox="0 0 180 72" fill="none" aria-hidden="true" className="cc-brx-crest-svg">
      <defs>
        <linearGradient id="brxLaurel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFE066" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id="brxShield" x1="68" y1="6" x2="112" y2="66" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C084FC" />
          <stop offset="55%" stopColor="#8148E8" />
          <stop offset="100%" stopColor="#5B21B6" />
        </linearGradient>
      </defs>
      <g fill="url(#brxLaurel)">
        <path d="M56 60 C38 48, 34 32, 42 14" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        <ellipse cx="36" cy="46" rx="6" ry="2.8" transform="rotate(-48 36 46)" />
        <ellipse cx="48" cy="49" rx="5.5" ry="2.5" transform="rotate(24 48 49)" />
        <ellipse cx="34" cy="34" rx="6.2" ry="2.9" transform="rotate(-32 34 34)" />
        <ellipse cx="45" cy="38" rx="5.5" ry="2.5" transform="rotate(34 45 38)" />
        <ellipse cx="36" cy="22" rx="6" ry="2.8" transform="rotate(-16 36 22)" />
        <ellipse cx="46" cy="26" rx="5" ry="2.4" transform="rotate(42 46 26)" />
      </g>
      <g transform="translate(180 0) scale(-1 1)" fill="url(#brxLaurel)">
        <path d="M56 60 C38 48, 34 32, 42 14" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        <ellipse cx="36" cy="46" rx="6" ry="2.8" transform="rotate(-48 36 46)" />
        <ellipse cx="48" cy="49" rx="5.5" ry="2.5" transform="rotate(24 48 49)" />
        <ellipse cx="34" cy="34" rx="6.2" ry="2.9" transform="rotate(-32 34 34)" />
        <ellipse cx="45" cy="38" rx="5.5" ry="2.5" transform="rotate(34 45 38)" />
        <ellipse cx="36" cy="22" rx="6" ry="2.8" transform="rotate(-16 36 22)" />
        <ellipse cx="46" cy="26" rx="5" ry="2.4" transform="rotate(42 46 26)" />
      </g>
      <path
        d="M90 6 L118 16 V36 C118 52 106 62 90 68 C74 62 62 52 62 36 V16 L90 6 Z"
        fill="url(#brxShield)"
        stroke="#F59E0B"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path d="M74 21 L80 21 L101 42 L96 47 L74 26 Z" fill="#FFFFFF" />
      <rect x="93" y="40" width="14" height="3.8" rx="1.9" transform="rotate(-45 100 41.9)" fill="#FBBF24" />
      <path d="M106 21 L100 21 L79 42 L84 47 L106 26 Z" fill="#F8FAFC" />
      <rect x="73" y="40" width="14" height="3.8" rx="1.9" transform="rotate(45 80 41.9)" fill="#FBBF24" />
    </svg>
  );
}

function RoomVsShield() {
  return (
    <div className="cc-brx-vs" aria-hidden="true">
      <svg width="68" height="76" viewBox="0 0 88 98" fill="none">
        <defs>
          <linearGradient id="brxVsFill" x1="12" y1="8" x2="76" y2="90" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF9E2C" />
            <stop offset="52%" stopColor="#EA4C00" />
            <stop offset="100%" stopColor="#B91C1C" />
          </linearGradient>
          <linearGradient id="brxVsRim" x1="12" y1="6" x2="76" y2="92" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="55%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#FDBA74" />
          </linearGradient>
        </defs>
        <path
          d="M44 6 L78 19 V49 C78 70 62 84 44 92 C26 84 10 70 10 49 V19 L44 6 Z"
          fill="url(#brxVsFill)"
          stroke="url(#brxVsRim)"
          strokeWidth="4.6"
          strokeLinejoin="round"
        />
      </svg>
      <span>VS</span>
    </div>
  );
}

function FullscreenExitArt() {
  return (
    <svg
      className="cc-fsw-art-svg"
      width="270"
      height="136"
      viewBox="0 0 270 136"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="fswScreen" x1="68" y1="22" x2="188" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#5B21B6" />
          <stop offset="52%" stopColor="#43188E" />
          <stop offset="100%" stopColor="#2A0F5C" />
        </linearGradient>
        <linearGradient id="fswLid" x1="60" y1="16" x2="196" y2="104" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C4B5FD" />
          <stop offset="100%" stopColor="#7C3AED" />
        </linearGradient>
        <linearGradient id="fswBase" x1="48" y1="100" x2="206" y2="116" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E9D5FF" />
          <stop offset="55%" stopColor="#C4B5FD" />
          <stop offset="100%" stopColor="#9373E8" />
        </linearGradient>
        <linearGradient id="fswTri" x1="186" y1="42" x2="224" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF7A24" />
          <stop offset="52%" stopColor="#F93D19" />
          <stop offset="100%" stopColor="#DC2626" />
        </linearGradient>
      </defs>

      {/* Soft ground shadow pad */}
      <ellipse cx="132" cy="115" rx="96" ry="14" fill="rgba(129, 72, 232, 0.18)" />

      {/* Orange flanking burst dashes */}
      <g>
        <rect x="24" y="42" width="18" height="5" rx="2.5" transform="rotate(28 33 44.5)" fill="#FF922B" />
        <rect x="18" y="60" width="22" height="5" rx="2.5" transform="rotate(8 29 62.5)" fill="#FF6B00" />
        <rect x="28" y="77" width="16" height="4.5" rx="2.25" transform="rotate(-18 36 79.2)" fill="#FBBF24" />
        <rect x="228" y="40" width="18" height="5" rx="2.5" transform="rotate(-28 237 42.5)" fill="#FF922B" />
        <rect x="231" y="58" width="21" height="5" rx="2.5" transform="rotate(-8 241 60.5)" fill="#FF6B00" />
        <rect x="226" y="76" width="15" height="4.5" rx="2.25" transform="rotate(18 233.5 78.2)" fill="#FBBF24" />
        <circle cx="46" cy="28" r="3" fill="#C084FC" />
        <circle cx="216" cy="28" r="3" fill="#FF9E44" />
      </g>

      {/* Laptop Lid & Screen */}
      <rect x="64" y="18" width="128" height="82" rx="12" fill="url(#fswLid)" stroke="#6D28D9" strokeWidth="2" />
      <rect x="70" y="24" width="116" height="70" rx="8" fill="url(#fswScreen)" />

      {/* 4 Diagonal Fullscreen Exit Arrows inside screen */}
      <g stroke="#FFFFFF" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round">
        {/* Top-left arrow */}
        <path d="M104 42 L117 55" />
        <path d="M104 53 L104 42 L115 42" />
        {/* Top-right arrow */}
        <path d="M152 42 L139 55" />
        <path d="M152 53 L152 42 L141 42" />
        {/* Bottom-left arrow */}
        <path d="M104 76 L117 63" />
        <path d="M104 65 L104 76 L115 76" />
        {/* Bottom-right arrow */}
        <path d="M152 76 L139 63" />
        <path d="M152 65 L152 76 L141 76" />
      </g>

      {/* Laptop Base */}
      <path d="M48 100 H208 L216 109 C217 112 214 115 208 115 H48 C42 115 39 112 40 109 Z" fill="url(#fswBase)" stroke="#7C3AED" strokeWidth="1.5" />
      <rect x="110" y="102" width="36" height="3.5" rx="1.75" fill="#7C3AED" opacity="0.45" />

      {/* Tilted Glossy Red-Orange Warning Triangle */}
      <g className="cc-fsw-tri" transform="rotate(8 198 82)">
        <path
          d="M198 44 L232 104 C234.5 108.5 231.2 114 226 114 H170 C164.8 114 161.5 108.5 164 104 Z"
          fill="url(#fswTri)"
          stroke="#FFFFFF"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <rect x="194" y="64" width="8" height="25" rx="4" fill="#FFFFFF" />
        <circle cx="198" cy="100" r="4.6" fill="#FFFFFF" />
      </g>
    </svg>
  );
}

function VictoryTrophyArt() {
  return (
    <svg
      className="cc-res-art-svg"
      width="280"
      height="156"
      viewBox="0 0 280 156"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="resRayGlow" cx="50%" cy="46%" r="50%">
          <stop offset="0%" stopColor="#FFE57F" stopOpacity="0.9" />
          <stop offset="55%" stopColor="#FF9E2C" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#FF9E2C" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="resTrophy" x1="108" y1="36" x2="172" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF08A" />
          <stop offset="48%" stopColor="#FFB020" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
        <linearGradient id="resCrown" x1="118" y1="6" x2="162" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF29C" />
          <stop offset="55%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id="resLaurel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFE066" />
          <stop offset="100%" stopColor="#EA8C00" />
        </linearGradient>
        <linearGradient id="resRibbon" x1="56" y1="116" x2="224" y2="138" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7C3AED" />
          <stop offset="50%" stopColor="#A855F7" />
          <stop offset="100%" stopColor="#6D28D9" />
        </linearGradient>
      </defs>

      {/* Golden Sunburst Glow */}
      <circle cx="140" cy="70" r="68" fill="url(#resRayGlow)" />

      {/* Purple Ribbon Banner */}
      <path d="M58 106 L96 112 L94 134 L54 128 L66 117 Z" fill="url(#resRibbon)" />
      <path d="M222 106 L184 112 L186 134 L226 128 L214 117 Z" fill="url(#resRibbon)" />

      {/* Left Golden Laurel */}
      <g fill="url(#resLaurel)">
        <path d="M98 118 C72 102, 64 78, 76 48" stroke="#F59E0B" strokeWidth="3.2" strokeLinecap="round" fill="none" />
        <ellipse cx="67" cy="96" rx="9" ry="4.2" transform="rotate(-48 67 96)" />
        <ellipse cx="86" cy="100" rx="8" ry="3.8" transform="rotate(24 86 100)" />
        <ellipse cx="63" cy="78" rx="9.5" ry="4.4" transform="rotate(-32 63 78)" />
        <ellipse cx="82" cy="83" rx="8.2" ry="3.8" transform="rotate(34 82 83)" />
        <ellipse cx="66" cy="60" rx="9" ry="4.2" transform="rotate(-16 66 60)" />
        <ellipse cx="84" cy="66" rx="7.8" ry="3.6" transform="rotate(42 84 66)" />
        <ellipse cx="75" cy="48" rx="8" ry="3.6" transform="rotate(26 75 48)" />
      </g>

      {/* Right Golden Laurel */}
      <g transform="translate(280 0) scale(-1 1)" fill="url(#resLaurel)">
        <path d="M98 118 C72 102, 64 78, 76 48" stroke="#F59E0B" strokeWidth="3.2" strokeLinecap="round" fill="none" />
        <ellipse cx="67" cy="96" rx="9" ry="4.2" transform="rotate(-48 67 96)" />
        <ellipse cx="86" cy="100" rx="8" ry="3.8" transform="rotate(24 86 100)" />
        <ellipse cx="63" cy="78" rx="9.5" ry="4.4" transform="rotate(-32 63 78)" />
        <ellipse cx="82" cy="83" rx="8.2" ry="3.8" transform="rotate(34 82 83)" />
        <ellipse cx="66" cy="60" rx="9" ry="4.2" transform="rotate(-16 66 60)" />
        <ellipse cx="84" cy="66" rx="7.8" ry="3.6" transform="rotate(42 84 66)" />
        <ellipse cx="75" cy="48" rx="8" ry="3.6" transform="rotate(26 75 48)" />
      </g>

      {/* Floating Royal Crown */}
      <g className="cc-res-crown">
        <path
          d="M118 32 L122 14 L133 23 L140 8 L147 23 L158 14 L162 32 Z"
          fill="url(#resCrown)"
          stroke="#B45309"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <rect x="118" y="29" width="44" height="5.5" rx="2.75" fill="#F59E0B" stroke="#B45309" strokeWidth="1.3" />
        <circle cx="122" cy="13" r="2.6" fill="#FEF08A" />
        <circle cx="140" cy="7" r="3.2" fill="#FEF08A" />
        <circle cx="158" cy="13" r="2.6" fill="#FEF08A" />
      </g>

      {/* Golden Trophy Handles */}
      <path d="M108 54 C90 54 90 80 112 83" fill="none" stroke="#F59E0B" strokeWidth="6" strokeLinecap="round" />
      <path d="M172 54 C190 54 190 80 168 83" fill="none" stroke="#F59E0B" strokeWidth="6" strokeLinecap="round" />

      {/* Trophy Cup */}
      <path
        d="M108 42 H172 V74 C172 95 158 108 140 108 C122 108 108 95 108 74 Z"
        fill="url(#resTrophy)"
        stroke="#B45309"
        strokeWidth="2.2"
      />
      <rect x="103" y="38" width="74" height="9" rx="4.5" fill="#FFE066" stroke="#B45309" strokeWidth="1.8" />
      <path d="M116 52 H125 V72 C125 84 128 91 131 94" stroke="#FFFBEB" strokeWidth="4" strokeLinecap="round" opacity="0.48" />

      {/* Trophy Star */}
      <path
        d="M140 57 l4.4 9 9.9 1.4-7.2 7 1.7 9.9-8.8-4.6-8.8 4.6 1.7-9.9-7.2-7 9.9-1.4z"
        fill="#FFFBEB"
        stroke="#D97706"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />

      {/* Trophy Pedestal */}
      <rect x="132" y="108" width="16" height="16" rx="3" fill="#D97706" />
      <rect x="115" y="122" width="50" height="10" rx="5" fill="#F59E0B" stroke="#B45309" strokeWidth="1.8" />
      <rect x="106" y="131" width="68" height="11" rx="5.5" fill="#92400E" stroke="#78350F" strokeWidth="1.5" />
    </svg>
  );
}

function CoinStackIcon() {
  return (
    <svg width="26" height="24" viewBox="0 0 26 24" fill="none" aria-hidden="true">
      <ellipse cx="13" cy="18.5" rx="10" ry="3.8" fill="#D97706" />
      <ellipse cx="13" cy="17" rx="10" ry="3.8" fill="#FBBF24" />
      <ellipse cx="13" cy="13.5" rx="10" ry="3.8" fill="#D97706" />
      <ellipse cx="13" cy="12" rx="10" ry="3.8" fill="#FCD34D" />
      <ellipse cx="13" cy="8.5" rx="10" ry="3.8" fill="#D97706" />
      <ellipse cx="13" cy="7" rx="10" ry="3.8" fill="#FFE87C" />
      <ellipse cx="13" cy="7" rx="6.5" ry="2.2" stroke="#D97706" strokeWidth="1.1" />
    </svg>
  );
}

const RES_CONFETTI = [
  { x: '-165px', y: '-10px', r: '36deg', c: '#FBBF24', d: '0.02s', s: '9px' },
  { x: '-140px', y: '56px', r: '-42deg', c: '#8148E8', d: '0.08s', s: '8px' },
  { x: '-190px', y: '24px', r: '24deg', c: '#FF7900', d: '0.05s', s: '10px' },
  { x: '-110px', y: '-36px', r: '-55deg', c: '#C084FC', d: '0.1s', s: '7px' },
  { x: '165px', y: '-8px', r: '-38deg', c: '#FBBF24', d: '0.04s', s: '9px' },
  { x: '142px', y: '58px', r: '46deg', c: '#8148E8', d: '0.09s', s: '8px' },
  { x: '190px', y: '22px', r: '-26deg', c: '#FF7900', d: '0.06s', s: '10px' },
  { x: '112px', y: '-38px', r: '52deg', c: '#38BDF8', d: '0.11s', s: '7px' },
  { x: '-72px', y: '-48px', r: '20deg', c: '#FF9E2C', d: '0.07s', s: '8px' },
  { x: '74px', y: '-50px', r: '-22deg', c: '#A855F7', d: '0.12s', s: '8px' },
];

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

function formatOpponentStatus(statusCode) {
  switch (String(statusCode || '').toUpperCase()) {
    case 'ANALYZING_PROBLEM':
      return 'Reading Problem';
    case 'THINKING':
      return 'Thinking';
    case 'WRITING_CODE':
      return 'Coding';
    case 'REVIEWING_SOLUTION':
      return 'Reviewing Code';
    case 'RUNNING_TEST_CASES':
      return 'Running Code';
    case 'SUBMITTING_CODE':
      return 'Submitting';
    case 'SUBMISSION_COMPLETED':
      return 'Submitted';
    case 'FAILED':
      return 'Connection Issue';
    default:
      return 'Reading Problem';
  }
}

function sanitizeOpponentName(rawName) {
  const cleaned = String(rawName || '').trim();
  if (!cleaned || /ai opponent|artificial intelligence/i.test(cleaned) || /^ai$|^bot$/i.test(cleaned)) {
    return 'Opponent';
  }
  return cleaned;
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
  const [fsViolation, setFsViolation] = useState(false);
  const [editorExpanded, setEditorExpanded] = useState(false);
  const [editorTheme, setEditorTheme] = useState('dark');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editorFontSize, setEditorFontSize] = useState(15);
  const [editorWordWrap, setEditorWordWrap] = useState('off');
  const [editorTabSize, setEditorTabSize] = useState(4);
  const [copiedKey, setCopiedKey] = useState(null);
  const [sentEmojiTip, setSentEmojiTip] = useState('');

  const [battle, setBattle] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [aiStatus, setAiStatus] = useState('');
  const [oppLive, setOppLive] = useState({
    hasStarted: false,
    code: '',
    language: 'python',
    phase: '',
    typing: false,
    isComplete: false,
  });
  const [oppViewOpen, setOppViewOpen] = useState(true);
  const oppCodeScrollRef = useRef(null);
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
  const battleDiffRef = useRef(null);
  const stompRef = useRef(null);
  const lastSyncRef = useRef(0);
  const syncTimerRef = useRef(null);

  useEffect(() => {
    if (battle?.problem?.difficulty) {
      battleDiffRef.current = battle.problem.difficulty;
    }
  }, [battle?.problem?.difficulty]);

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

      const winTeamId = Number(res.winningTeamId) || 0;
      const winUserId = Number(res.winnerId) || 0;
      const isWinner = winTeamId > 0
        ? winTeamId === userTeamIdRef.current
        : winUserId > 0 && winUserId === user?.userId;
      const isDraw = (res.status === 'CANCELLED' || res.status === 'FINISHED') && winUserId === 0 && winTeamId === 0;

      const diff = res.problem?.difficulty || battleDiffRef.current;
      const entryFee = diff === 'Hard' ? 30 : diff === 'Medium' ? 20 : 15;

      let theme = 'theme-accent';
      let kind = 'draw';
      let icon = '⏱️';
      let title = 'DRAW';
      let desc = 'No team completed the mission.';
      let coinLabel = '';

      if (isWinner) {
        const reward = Number.isFinite(Number(res.rewardCoins))
          ? Number(res.rewardCoins)
          : entryFee * 2;
        theme = 'theme-success';
        kind = 'win';
        icon = '🏆';
        title = 'YOU WIN!';
        desc = `Mission Secured! +${reward} Coins awarded.`;
        coinLabel = `+${reward} Coins`;
        playVictorySound();
      } else if (isDraw) {
        theme = 'theme-accent';
        kind = 'draw';
        icon = '⏱️';
        title = 'DRAW';
        desc = 'No team completed the mission.';
        coinLabel = `+${entryFee} Coins Refunded`;
      } else {
        theme = 'theme-danger';
        kind = 'loss';
        icon = '💀';
        title = 'DEFEAT';
        desc = 'Mission failed. Opponent secured the objective.';
        playDefeatSound();
      }

      setResultData({ theme, kind, icon, title, desc, coinLabel });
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
      if (b?.opponentActivity || b?.aiStatus) {
        setAiStatus(b.opponentActivity || b.aiStatus);
      }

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
      setFsViolation(true);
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
        if (data.battle?.opponentActivity || data.battle?.aiStatus) {
          setAiStatus(data.battle.opponentActivity || data.battle.aiStatus);
        }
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

  // WebSocket real-time sync (emoji & status for all modes; code sync for 2v2 teams)
  useEffect(() => {
    if (!termsAccepted || !battle || !battleId) return;

    const client = new Client({
      webSocketFactory: () => new SockJS(WS_BASE),
      reconnectDelay: 5000,
      debug: () => {},
      onConnect: () => {
        client.subscribe(`/topic/battle/${battleId}/status`, (msg) => {
          const data = JSON.parse(msg.body);
          if (data.opponentActivity || data.aiStatus) {
            setAiStatus(data.opponentActivity || data.aiStatus);
          }
          if (data.status === 'FINISHED' || data.status === 'CANCELLED') {
            showResult(data);
          }
        });
        client.subscribe(`/topic/battle/${battleId}/opponent-code`, (msg) => {
          try {
            const frame = JSON.parse(msg.body);
            setOppLive({
              hasStarted: true,
              code: typeof frame.code === 'string' ? frame.code : '',
              language: frame.language || 'python',
              phase: frame.phase || '',
              typing: Boolean(frame.typing),
              isComplete: Boolean(frame.isComplete),
            });
            if (frame.phase) {
              setAiStatus(frame.phase);
            }
          } catch {}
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
        if (battle.mode === '2v2') {
          client.subscribe(`/topic/battle/${battleId}/code`, (msg) => {
            const data = JSON.parse(msg.body);
            if (data.teamId === userTeamIdRef.current && data.sender !== user?.username) {
              setCode(data.code || '');
              if (data.language) setLanguage(data.language);
            }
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
      setSentEmojiTip(emoji);
      setTimeout(() => setSentEmojiTip((cur) => (cur === emoji ? '' : cur)), 1100);
    } catch {}
  };

  const handleCopyText = async (text, key) => {
    try {
      await navigator.clipboard.writeText(String(text ?? ''));
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 1400);
    } catch {}
  };

  const mm = String(Math.floor(timeLeft / 60)).padStart(2, '0');
  const ss = String(timeLeft % 60).padStart(2, '0');
  const isLowTime = timeLeft > 0 && timeLeft <= 60;

  const is2v2 = battle?.mode === '2v2';
  const team1 = participants.filter((p) => p.teamId === 1);
  const team2 = participants.filter((p) => p.teamId === 2);
  const p1 = is2v2 ? team1[0] : participants[0];
  const p1Partner = is2v2 ? team1[1] : null;
  const p2 = is2v2 ? team2[0] : participants[1];
  const p2Partner = is2v2 ? team2[1] : null;

  useEffect(() => {
    if (oppCodeScrollRef.current && oppViewOpen) {
      oppCodeScrollRef.current.scrollTop = oppCodeScrollRef.current.scrollHeight;
    }
  }, [oppLive.code, oppViewOpen]);

  const p1Name = p1?.user?.displayName || p1?.user?.username || 'Player 1';
  const p2Name = sanitizeOpponentName(p2?.user?.displayName || p2?.user?.username);
  const currentActivity = oppLive.phase || aiStatus || battle?.opponentActivity || '';
  const opponentStatusText = currentActivity ? formatOpponentStatus(currentActivity) : 'Coding...';
  const isStatusError = String(currentActivity).toUpperCase() === 'FAILED';
  const oppLines = oppLive.code ? oppLive.code.split('\n') : [];
  const currentTc = testcases[selectedTcIndex] || { input: '', expected: '' };
  const sampleCases = testcases.map((tc, idx) => ({ ...tc, idx })).filter((tc) => tc.sample !== false);
  const diffLabel = battle?.problem?.difficulty || 'Easy';
  const diffKey = String(diffLabel).toLowerCase();

  return (
    <div className="cc-room-page cc-brx-page">
      {/* Pastel Stadium Glow & Floating </> Pennants */}
      <div className="cc-brx-stadium" aria-hidden="true">
        <div className="cc-brx-beam is-left" />
        <div className="cc-brx-beam is-right" />
        <div className="cc-brx-pennant is-purple">&lt;/&gt;</div>
        <div className="cc-brx-pennant is-orange">&lt;/&gt;</div>
      </div>

      <main className="page-content cc-brx-main">
        <div className="cc-brx-container">
          {/* Top Battle Arena Hero + Player Cards */}
          <section className="cc-brx-hero" aria-label="Battle arena status">
            <div className="cc-brx-side-art is-left" aria-hidden="true">
              <img
                src={is2v2 ? '/images/battle-2v2-team-a.png' : '/images/battle-1v1-left-purple.png'}
                alt=""
                className="cc-brx-char-img"
              />
            </div>

            <div className="cc-brx-center-col">
              <div className="cc-brx-title-block">
                <RoomHeaderShield />
                <h1 className="cc-brx-title">
                  {is2v2 ? '2 vs 2' : '1 vs 1'} <span>Battle Arena</span>
                </h1>
                <p className="cc-brx-subtitle">
                  Enter the arena, solve the problem faster, and defeat your opponent!
                </p>
              </div>

              {/* Player Comparison Row */}
              <div className="cc-brx-players-row">
                {/* Floating Emoji Reactions Stage */}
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

                {/* Left Player (Challenger - Purple) */}
                <div className="cc-brx-team-stack">
                  <div className="cc-brx-player-card is-challenger">
                    <div className="cc-brx-avatar-wrap is-purple">
                      <span className="cc-brx-crown-chip" aria-hidden="true">
                        <Crown size={12} fill="#FFFFFF" color="#FFFFFF" />
                      </span>
                      <div className="cc-brx-avatar is-purple">
                        {p1?.user?.avatarUrl ? (
                          <img src={p1.user.avatarUrl} alt={p1Name} className="cc-avatar-img" />
                        ) : (
                          <span>{p1Name.charAt(0).toUpperCase()}</span>
                        )}
                      </div>
                    </div>
                    <div className="cc-brx-player-meta">
                      <h3>{p1Name}</h3>
                      <span className="cc-brx-role-pill is-challenger">
                        <Trophy size={11} aria-hidden="true" /> CHALLENGER
                      </span>
                      <span className="cc-brx-coding-status">
                        <i aria-hidden="true" /> Coding...
                      </span>
                    </div>
                  </div>
                  {p1Partner && (
                    <div className="cc-brx-partner-chip is-purple">
                      <span>{(p1Partner.user?.displayName || p1Partner.user?.username || 'P').charAt(0).toUpperCase()}</span>
                      <strong>{p1Partner.user?.displayName || p1Partner.user?.username || 'Partner'}</strong>
                      <small>● Collaborating</small>
                    </div>
                  )}
                </div>

                <RoomVsShield />

                {/* Right Player (Opponent - Orange) */}
                <div className="cc-brx-team-stack">
                  <div className="cc-brx-player-card is-opponent">
                    <div className="cc-brx-avatar-wrap is-orange">
                      <div className="cc-brx-avatar is-orange">
                        {p2?.user?.avatarUrl ? (
                          <img src={p2.user.avatarUrl} alt={p2Name} className="cc-avatar-img" />
                        ) : (
                          <span>{p2Name.charAt(0).toUpperCase()}</span>
                        )}
                      </div>
                    </div>
                    <div className="cc-brx-player-meta">
                      <h3 className="cc-brx-opponent-name-row">
                        <span>{p2Name}</span>
                      </h3>
                      <div className="cc-brx-role-row">
                        <span className="cc-brx-role-pill is-opponent">
                          <Swords size={11} aria-hidden="true" />
                          OPPONENT
                        </span>
                      </div>
                      <span className={`cc-brx-coding-status ${isStatusError ? 'is-error' : ''}`}>
                        <i aria-hidden="true" /> {opponentStatusText}
                      </span>
                    </div>
                  </div>
                  {p2Partner && (
                    <div className="cc-brx-partner-chip is-orange">
                      <span>{(p2Partner.user?.displayName || p2Partner.user?.username || 'O').charAt(0).toUpperCase()}</span>
                      <strong>{p2Partner.user?.displayName || p2Partner.user?.username || 'Opponent 2'}</strong>
                      <small>● Coding</small>
                    </div>
                  )}
                </div>
              </div>

              {/* Compact Timer & Reaction Bar Row */}
              <div className="cc-brx-hud-bar">
                <div className={`cc-brx-timer ${isLowTime ? 'is-low' : ''}`} aria-live="off">
                  <Timer size={16} strokeWidth={2.4} aria-hidden="true" />
                  <span>
                    {mm} : {ss}
                  </span>
                </div>

                <div className="cc-brx-react-wrap">
                  <div className="cc-brx-react-bar" role="group" aria-label="Send battle reaction">
                    <span className="cc-brx-react-label">REACT:</span>
                    {BATTLE_EMOJIS.map((em) => (
                      <button
                        key={em}
                        type="button"
                        className={`cc-brx-emoji-btn ${sentEmojiTip === em ? 'is-sent' : ''}`}
                        onClick={() => handleSendEmoji(em)}
                        title={`Send ${em}`}
                        aria-label={`Send ${em} reaction`}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                  {sentEmojiTip && (
                    <span className="cc-brx-sent-chip" role="status">
                      Sent {sentEmojiTip}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="cc-brx-side-art is-right" aria-hidden="true">
              <img
                src={is2v2 ? '/images/battle-2v2-team-b.png' : '/images/battle-1v1-right-orange.png'}
                alt=""
                className="cc-brx-char-img"
              />
            </div>
          </section>

          {/* Main Two-Column Coding Battle Workspace */}
          <section className={`cc-brx-workspace ${editorExpanded ? 'is-expanded' : ''}`}>
            {/* Left Column – Problem Statement */}
            <aside className="cc-brx-panel cc-brx-problem">
              <div className="cc-brx-panel-head">
                <span className="cc-brx-panel-title">
                  <span className="cc-brx-tag-icon" aria-hidden="true">
                    <Code2 size={15} strokeWidth={2.5} />
                  </span>
                  PROBLEM STATEMENT
                </span>
                <span className={`cc-brx-diff-badge is-${diffKey}`}>{diffLabel}</span>
              </div>

              <div className="cc-brx-problem-body">
                <h2 className="cc-brx-problem-title">{battle?.problem?.title || 'Loading problem...'}</h2>
                <p className="cc-brx-problem-desc">{battle?.problem?.description || ''}</p>

                {(battle?.problem?.inputFormat || battle?.problem?.outputFormat) && (
                  <div className="cc-brx-io-list">
                    <div className="cc-brx-io-block">
                      <h4>
                        <FileInput size={14} aria-hidden="true" /> INPUT FORMAT
                      </h4>
                      <div className="cc-brx-io-box">{battle.problem.inputFormat || 'Not specified'}</div>
                    </div>
                    <div className="cc-brx-io-block">
                      <h4>
                        <FileOutput size={14} aria-hidden="true" /> OUTPUT FORMAT
                      </h4>
                      <div className="cc-brx-io-box">{battle.problem.outputFormat || 'Not specified'}</div>
                    </div>
                  </div>
                )}

                <div className="cc-brx-cases">
                  <h4>
                    <FlaskConical size={14} aria-hidden="true" /> SAMPLE TESTCASES
                  </h4>

                  <div className="cc-brx-case-tabs" role="tablist" aria-label="Sample test cases">
                    {sampleCases.map((tc) => {
                      const st = runResults[tc.idx]?.status;
                      const isActive = tc.idx === selectedTcIndex;
                      return (
                        <button
                          key={tc.idx}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          className={`cc-brx-case-tab ${isActive ? 'active' : ''} ${
                            st === 'PASSED' ? 'is-pass' : st ? 'is-fail' : ''
                          }`}
                          onClick={() => setSelectedTcIndex(tc.idx)}
                        >
                          {st === 'PASSED' ? '✓ ' : st ? '✕ ' : ''}
                          Case {tc.idx + 1}
                        </button>
                      );
                    })}
                  </div>

                  <div className="cc-brx-case-box">
                    <div className="cc-brx-case-row">
                      <div>
                        <small>INPUT</small>
                        <pre>{currentTc.input || '<empty>'}</pre>
                      </div>
                      <button
                        type="button"
                        className="cc-brx-copy-btn"
                        aria-label="Copy sample input"
                        onClick={() => handleCopyText(currentTc.input, `in-${selectedTcIndex}`)}
                      >
                        {copiedKey === `in-${selectedTcIndex}` ? <Check size={14} /> : <Copy size={14} />}
                      </button>
                    </div>
                    <div className="cc-brx-case-sep" />
                    <div className="cc-brx-case-row">
                      <div>
                        <small>EXPECTED OUTPUT</small>
                        <pre className="is-expected">{currentTc.expected || '<empty>'}</pre>
                      </div>
                      <button
                        type="button"
                        className="cc-brx-copy-btn"
                        aria-label="Copy expected output"
                        onClick={() => handleCopyText(currentTc.expected, `out-${selectedTcIndex}`)}
                      >
                        {copiedKey === `out-${selectedTcIndex}` ? <Check size={14} /> : <Copy size={14} />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {oppLive.hasStarted && (
                <div className={`cc-brx-opp-view ${oppViewOpen && oppLive.code ? 'is-open' : 'is-compact'}`}>
                  <button
                    type="button"
                    className="cc-brx-opp-head"
                    onClick={() => setOppViewOpen((v) => !v)}
                    aria-expanded={oppViewOpen && Boolean(oppLive.code)}
                  >
                    <span className="cc-brx-opp-title">
                      <span className={`cc-brx-opp-dot ${oppLive.typing ? 'is-typing' : ''}`} aria-hidden="true" />
                      <strong>{p2Name}</strong>
                      <span className="cc-brx-opp-stage">{opponentStatusText}</span>
                    </span>
                    <span className="cc-brx-opp-meta">
                      <span className="cc-brx-opp-lang">{oppLive.language.toUpperCase()}</span>
                      {oppLive.code && (
                        oppViewOpen ? <ChevronDown size={14} aria-hidden="true" /> : <ChevronUp size={14} aria-hidden="true" />
                      )}
                    </span>
                  </button>
                  {oppViewOpen && oppLive.code && (
                    <div
                      ref={oppCodeScrollRef}
                      className="cc-brx-opp-code-scroll"
                      aria-label={`${p2Name} live code preview`}
                      onCopy={(e) => e.preventDefault()}
                    >
                      <div className="cc-brx-opp-lines">
                        {oppLines.map((ln, idx) => (
                          <div key={idx} className="cc-brx-opp-line">
                            <span className="cc-brx-opp-ln">{idx + 1}</span>
                            <code className="cc-brx-opp-txt">
                              {ln || ' '}
                              {oppLive.typing && idx === oppLines.length - 1 && (
                                <span className="cc-brx-opp-caret" aria-hidden="true" />
                              )}
                            </code>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </aside>

            {/* Right Column – Code Editor IDE */}
            <div className="cc-brx-panel cc-brx-editor-card">
              <div className="cc-brx-panel-head cc-brx-editor-head">
                <div className="cc-brx-editor-left">
                  <span className="cc-brx-panel-title">
                    <Code2 size={16} strokeWidth={2.4} className="cc-brx-purple-ico" aria-hidden="true" />
                    CODE EDITOR
                  </span>
                  <select
                    className="cc-brx-lang-select"
                    aria-label="Select programming language"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                  >
                    <option value="python">Python</option>
                    <option value="java">Java</option>
                    <option value="c">C</option>
                    <option value="cpp">C++</option>
                    <option value="javascript">JavaScript</option>
                  </select>
                </div>

                <div className="cc-brx-editor-tools">
                  <button
                    type="button"
                    className="cc-brx-tool-btn"
                    title={editorExpanded ? 'Restore layout' : 'Expand editor'}
                    aria-label={editorExpanded ? 'Restore editor layout' : 'Expand editor'}
                    onClick={() => setEditorExpanded((v) => !v)}
                  >
                    {editorExpanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
                  </button>

                  <div className="cc-brx-settings-wrap">
                    <button
                      type="button"
                      className={`cc-brx-tool-btn ${settingsOpen ? 'active' : ''}`}
                      title="Editor settings"
                      aria-label="Editor settings"
                      aria-expanded={settingsOpen}
                      onClick={() => setSettingsOpen((v) => !v)}
                    >
                      <Settings size={16} />
                    </button>
                    {settingsOpen && (
                      <div className="cc-brx-settings-pop" role="dialog" aria-label="Editor settings">
                        <label>
                          <span>Font Size</span>
                          <select
                            value={editorFontSize}
                            onChange={(e) => setEditorFontSize(Number(e.target.value))}
                          >
                            <option value={14}>14 px</option>
                            <option value={15}>15 px</option>
                            <option value={16}>16 px</option>
                            <option value={18}>18 px</option>
                            <option value={20}>20 px</option>
                          </select>
                        </label>
                        <label>
                          <span>Word Wrap</span>
                          <select value={editorWordWrap} onChange={(e) => setEditorWordWrap(e.target.value)}>
                            <option value="off">Off</option>
                            <option value="on">On</option>
                          </select>
                        </label>
                        <label>
                          <span>Tab Size</span>
                          <select
                            value={editorTabSize}
                            onChange={(e) => setEditorTabSize(Number(e.target.value))}
                          >
                            <option value={2}>2 spaces</option>
                            <option value={4}>4 spaces</option>
                          </select>
                        </label>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    className="cc-brx-tool-btn"
                    title={editorTheme === 'dark' ? 'Switch editor to light' : 'Switch editor to dark'}
                    aria-label="Toggle editor theme"
                    onClick={() => setEditorTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                  >
                    {editorTheme === 'dark' ? <Moon size={16} /> : <Sun size={16} />}
                  </button>
                </div>
              </div>

              <div className="cc-brx-monaco-wrap">
                <MonacoEditor
                  value={code}
                  language={language}
                  height="100%"
                  themeOverride={editorTheme}
                  fontSize={editorFontSize}
                  wordWrap={editorWordWrap}
                  tabSize={editorTabSize}
                  onChange={handleCodeChange}
                  onRun={runBattleCode}
                  onSubmit={submitBattleSolution}
                />
              </div>

              <div className="cc-brx-editor-footer">
                <div className="cc-brx-footer-btns">
                  <button
                    type="button"
                    className="cc-brx-btn-run"
                    disabled={running}
                    onClick={runBattleCode}
                  >
                    <Play size={15} fill="currentColor" aria-hidden="true" />
                    <span>{running ? 'Running...' : 'Run Code'}</span>
                  </button>

                  <button type="button" className="cc-brx-btn-submit" onClick={submitBattleSolution}>
                    <Code2 size={16} strokeWidth={2.4} aria-hidden="true" />
                    <span>Submit Solution</span>
                  </button>

                  <button type="button" className="cc-brx-btn-cancel" onClick={cancelMatch}>
                    <X size={15} strokeWidth={2.6} aria-hidden="true" />
                    <span>Cancel Match</span>
                  </button>
                </div>

                <div className="cc-brx-shortcut-hint">
                  <kbd>Ctrl</kbd> + <kbd>Enter</kbd> Run · <kbd>Ctrl</kbd> + <kbd>S</kbd> Submit
                </div>
              </div>

              {runSummary && (
                <div className={`cc-brx-result-box ${runSummary.allPassed ? 'is-pass' : 'is-fail'}`}>
                  <div className="cc-brx-result-head">
                    <h4>
                      {runSummary.allPassed
                        ? 'Accepted — All Sample Cases Passed'
                        : runSummary.failureNo
                        ? `Failed (Test Case #${runSummary.failureNo})`
                        : 'Execution Failed'}
                    </h4>
                    <span>Runtime: {runSummary.runtimeMs} ms</span>
                  </div>
                  <pre>{runOutputText}</pre>
                </div>
              )}
            </div>
          </section>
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

      {(fullscreenWarning || (fsViolation && resultData)) && (
        <div
          className="cc-fsw-backdrop"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="ccFsExitHeading"
        >
          <div className="cc-fsw-shell">
            {/* Floating 3D Laptop + Warning Triangle Art */}
            <div className="cc-fsw-art-wrap" aria-hidden="true">
              <FullscreenExitArt />
            </div>

            <div className="cc-fsw-card">
              <svg className="cc-fsw-wave-tl" viewBox="0 0 180 120" fill="none" aria-hidden="true">
                <path d="M0 0 H145 C120 42, 76 48, 42 82 C20 100, 10 112, 0 120 Z" fill="url(#fswWaveTL)" />
                <defs>
                  <linearGradient id="fswWaveTL" x1="0" y1="0" x2="150" y2="120" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#A78BFA" stopOpacity="0.62" />
                    <stop offset="100%" stopColor="#E9D5FF" stopOpacity="0.14" />
                  </linearGradient>
                </defs>
              </svg>

              <svg className="cc-fsw-wave-bl" viewBox="0 0 160 90" fill="none" aria-hidden="true">
                <path d="M0 90 H130 C92 78, 66 56, 36 42 C18 32, 8 18, 0 6 Z" fill="url(#fswWaveBL)" />
                <defs>
                  <linearGradient id="fswWaveBL" x1="0" y1="10" x2="130" y2="90" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#9333EA" stopOpacity="0.65" />
                    <stop offset="100%" stopColor="#C4B5FD" stopOpacity="0.22" />
                  </linearGradient>
                </defs>
              </svg>

              <svg className="cc-fsw-wave-br" viewBox="0 0 190 95" fill="none" aria-hidden="true">
                <path d="M190 95 H36 C82 86, 114 58, 150 44 C170 36, 182 22, 190 6 Z" fill="url(#fswWaveBR)" />
                <defs>
                  <linearGradient id="fswWaveBR" x1="40" y1="95" x2="190" y2="6" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#FDBA74" stopOpacity="0.24" />
                    <stop offset="100%" stopColor="#FF7900" stopOpacity="0.72" />
                  </linearGradient>
                </defs>
              </svg>

              <div className="cc-fsw-body">
                <h2 id="ccFsExitHeading" className="cc-fsw-title">
                  Fullscreen Exit <span>Detected!</span>
                </h2>

                <p className="cc-fsw-msg">
                  You must stay in fullscreen during a battle.
                  <br />
                  <span>Returning to lobby...</span>
                </p>

                {fsViolation && resultData && (
                  <div className="cc-fsw-outcome">
                    <strong>{resultData.title}</strong>
                    <span>{resultData.desc}</span>
                  </div>
                )}

                {/* Real Circular Countdown Ring (uses actual autoExitSec when result resolved) */}
                <div className="cc-fsw-ring-wrap" aria-live="polite">
                  <svg className="cc-fsw-ring-svg" width="90" height="90" viewBox="0 0 90 90" aria-hidden="true">
                    <circle className="cc-fsw-ring-track" cx="45" cy="45" r="36" fill="none" strokeWidth="7" />
                    <circle
                      className={`cc-fsw-ring-progress ${resultData ? '' : 'is-spinning'}`}
                      cx="45"
                      cy="45"
                      r="36"
                      fill="none"
                      strokeWidth="7"
                      strokeLinecap="round"
                      strokeDasharray={226.19}
                      strokeDashoffset={resultData ? 226.19 * (1 - Math.max(0, Math.min(5, autoExitSec)) / 5) : 158}
                    />
                  </svg>
                  <span className="cc-fsw-ring-num">
                    {resultData ? autoExitSec : '!'}
                  </span>
                </div>

                {fsViolation && resultData && (
                  <button
                    type="button"
                    className="cc-fsw-lobby-btn"
                    onClick={() => navigate('/battle-mode')}
                  >
                    Return to Lobby
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {resultData && !fsViolation && (
        <div className="cc-res-backdrop" role="dialog" aria-modal="true" aria-labelledby="ccResultHeading">
          <div className={`cc-res-shell is-${resultData.kind || 'draw'}`}>
            {/* Confetti Celebration (ONLY on genuine win) */}
            {resultData.kind === 'win' && (
              <div className="cc-res-confetti" aria-hidden="true">
                {RES_CONFETTI.map((p, idx) => (
                  <span
                    key={idx}
                    style={{
                      '--rc-x': p.x,
                      '--rc-y': p.y,
                      '--rc-r': p.r,
                      '--rc-c': p.c,
                      '--rc-d': p.d,
                      '--rc-s': p.s,
                    }}
                  />
                ))}
              </div>
            )}

            {/* Floating Top Art */}
            <div className="cc-res-art-wrap" aria-hidden="true">
              {resultData.kind === 'win' ? (
                <VictoryTrophyArt />
              ) : resultData.kind === 'loss' ? (
                <div className="cc-res-badge-art is-loss">
                  <Swords size={46} strokeWidth={2.2} />
                </div>
              ) : (
                <div className="cc-res-badge-art is-draw">
                  <Clock size={46} strokeWidth={2.2} />
                </div>
              )}
            </div>

            <div className="cc-res-card">
              <div className="cc-res-body">
                {/* Decorative corner waves */}
                <svg className="cc-res-wave-tl" viewBox="0 0 180 120" fill="none" aria-hidden="true">
                  <path d="M0 0 H145 C120 42, 76 48, 42 82 C20 100, 10 112, 0 120 Z" fill="url(#resWaveTL)" />
                  <defs>
                    <linearGradient id="resWaveTL" x1="0" y1="0" x2="150" y2="120" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#A78BFA" stopOpacity="0.62" />
                      <stop offset="100%" stopColor="#E9D5FF" stopOpacity="0.14" />
                    </linearGradient>
                  </defs>
                </svg>
                <svg className="cc-res-wave-bl" viewBox="0 0 160 90" fill="none" aria-hidden="true">
                  <path d="M0 90 H130 C92 78, 66 56, 36 42 C18 32, 8 18, 0 6 Z" fill="url(#resWaveBL)" />
                  <defs>
                    <linearGradient id="resWaveBL" x1="0" y1="10" x2="130" y2="90" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#9333EA" stopOpacity="0.72" />
                      <stop offset="100%" stopColor="#C4B5FD" stopOpacity="0.22" />
                    </linearGradient>
                  </defs>
                </svg>
                <svg className="cc-res-wave-br" viewBox="0 0 190 95" fill="none" aria-hidden="true">
                  <path d="M190 95 H36 C82 86, 114 58, 150 44 C170 36, 182 22, 190 6 Z" fill="url(#resWaveBR)" />
                  <defs>
                    <linearGradient id="resWaveBR" x1="40" y1="95" x2="190" y2="6" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#FDBA74" stopOpacity="0.24" />
                      <stop offset="100%" stopColor="#FF7900" stopOpacity="0.72" />
                    </linearGradient>
                  </defs>
                </svg>

                {/* Status Pill */}
                <div className={`cc-res-pill is-${resultData.kind || 'draw'}`}>
                  <AlertTriangle size={14} strokeWidth={2.5} aria-hidden="true" />
                  <span>MATCH ENDED</span>
                </div>

                {/* Result Heading */}
                <h2 id="ccResultHeading" className={`cc-res-title is-${resultData.kind || 'draw'}`}>
                  {resultData.kind === 'win' ? (
                    <>
                      YOU <span>WIN!</span>
                    </>
                  ) : resultData.kind === 'loss' ? (
                    <>
                      YOU <span>LOST</span>
                    </>
                  ) : (
                    <>
                      MATCH <span>DRAW</span>
                    </>
                  )}
                </h2>

                <p className="cc-res-desc">{resultData.desc}</p>

                {/* Real Coin Reward / Refund Pill */}
                {resultData.coinLabel && (
                  <div className={`cc-res-coin-pill is-${resultData.kind}`}>
                    <CoinStackIcon />
                    <span>{resultData.coinLabel}</span>
                  </div>
                )}

                {/* Auto-exit Countdown + Animated Striped Progress Bar */}
                <div className="cc-res-timer-wrap">
                  <div className="cc-res-timer-text">Auto-exiting to lobby in {autoExitSec}s...</div>
                  <div className="cc-res-progress-track">
                    <div
                      className="cc-res-progress-fill"
                      style={{ width: `${(Math.max(0, Math.min(5, autoExitSec)) / 5) * 100}%` }}
                    />
                  </div>
                </div>

                {/* Large Orange Back to Lobby Button */}
                <button
                  type="button"
                  className="cc-res-cta"
                  onClick={() => navigate('/battle-mode')}
                >
                  <Home size={18} fill="#FFFFFF" color="#FFFFFF" aria-hidden="true" />
                  <span>Back to Lobby</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

