import React, { useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  playClaimSound,
  playCoinBurstSound,
  playCoinCollectSound,
  playCoinWhooshSound,
} from '../utils/coinSound';

const COIN_COUNT = 16;
const SPARKLE_COUNT = 14;

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * 3-phase 3D golden coin burst -> hang-time -> curved Bezier flight to Total Coins card.
 * Uses GPU-composited transforms & opacity only, zero external dependencies.
 */
export default function CoinRewardBurst({ sourceRect, targetRect, onFirstArrive, onComplete }) {
  const coinRefs = useRef([]);
  const sparkRefs = useRef([]);
  const callbacksRef = useRef({ onFirstArrive, onComplete });
  callbacksRef.current = { onFirstArrive, onComplete };

  const reducedMotion = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );

  // Precompute deterministic per-coin explosion vectors & flight delays
  const particles = useMemo(() => {
    const startX = sourceRect.left + sourceRect.width / 2;
    const startY = sourceRect.top + sourceRect.height / 2;
    const endX = targetRect.left + targetRect.width / 2;
    const endY = targetRect.top + targetRect.height / 2;

    const coins = Array.from({ length: COIN_COUNT }, (_, i) => {
      const spread = (Math.PI * 2 * i) / COIN_COUNT + (Math.random() - 0.5) * 0.34;
      const dist = 70 + Math.random() * 115;
      const burstX = startX + Math.cos(spread) * dist;
      const burstY = startY + Math.sin(spread) * (dist * 0.78) - (26 + Math.random() * 44);
      const midX = (burstX + endX) / 2 + (Math.random() - 0.5) * 240;
      const midY = Math.min(burstY, endY) - (60 + Math.random() * 90);
      return {
        startX,
        startY,
        burstX,
        burstY,
        midX,
        midY,
        endX,
        endY,
        size: 26 + (i % 3) * 5,
        burstDur: 400 + (i % 4) * 28,
        pauseDur: 130 + (i % 5) * 34,
        flyDur: 640 + (i % 4) * 55,
        flyDelay: i * 42,
        spinSpeed: (i % 2 === 0 ? 1 : -1) * (540 + (i % 4) * 180),
        tiltSpeed: (i % 2 === 0 ? 1 : -1) * (180 + (i % 3) * 90),
      };
    });

    const sparks = Array.from({ length: SPARKLE_COUNT }, (_, i) => {
      const angle = (Math.PI * 2 * i) / SPARKLE_COUNT + (Math.random() - 0.5) * 0.25;
      const dist = 48 + Math.random() * 96;
      return {
        startX,
        startY,
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist - 14,
        size: 6 + (i % 3) * 3,
        dur: 460 + (i % 4) * 70,
        color: i % 3 === 0 ? '#FFE066' : i % 3 === 1 ? '#FF9E2C' : '#FFFFFF',
      };
    });

    return { coins, sparks };
  }, [sourceRect, targetRect]);

  useEffect(() => {
    playClaimSound();

    if (reducedMotion) {
      callbacksRef.current.onFirstArrive?.();
      playCoinCollectSound(4);
      const t = setTimeout(() => callbacksRef.current.onComplete?.(), 950);
      return () => clearTimeout(t);
    }

    let rafId = 0;
    let firstArrived = false;
    let whooshPlayed = false;
    let burstPlayed = false;
    const arrivedFlags = new Array(COIN_COUNT).fill(false);
    let soundCount = 0;

    const startTime = performance.now();

    const frame = (now) => {
      const elapsed = now - startTime;

      if (!burstPlayed && elapsed >= 40) {
        burstPlayed = true;
        playCoinBurstSound();
      }
      if (!whooshPlayed && elapsed >= 470) {
        whooshPlayed = true;
        playCoinWhooshSound();
      }

      // Animate burst sparkles
      particles.sparks.forEach((sp, i) => {
        const el = sparkRefs.current[i];
        if (!el) return;
        const p = Math.min(1, elapsed / sp.dur);
        const eased = easeOutCubic(p);
        const x = sp.startX + sp.dx * eased;
        const y = sp.startY + sp.dy * eased;
        const scale = p < 0.35 ? 0.4 + p * 2.2 : 1.17 * (1 - (p - 0.35) / 0.65);
        el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(${Math.max(0, scale)}) rotate(${p * 120}deg)`;
        el.style.opacity = String(p < 0.15 ? p / 0.15 : Math.max(0, 1 - (p - 0.15) / 0.85));
      });

      let allDone = true;

      particles.coins.forEach((c, i) => {
        const el = coinRefs.current[i];
        if (!el) return;

        const burstEnd = c.burstDur;
        const flyStart = burstEnd + c.pauseDur + c.flyDelay;
        const flyEnd = flyStart + c.flyDur;

        if (elapsed < flyEnd) allDone = false;

        let x = c.startX;
        let y = c.startY;
        let scale = 1;
        let opacity = 1;
        let rotY = 0;
        let rotZ = 0;

        if (elapsed <= burstEnd) {
          // Phase 1: Explosive outward scatter
          const p = easeOutCubic(Math.min(1, elapsed / burstEnd));
          x = c.startX + (c.burstX - c.startX) * p;
          y = c.startY + (c.burstY - c.startY) * p;
          scale = 0.45 + 0.68 * p;
          rotY = p * c.spinSpeed * 0.45;
          rotZ = p * c.tiltSpeed * 0.45;
          opacity = Math.min(1, elapsed / 70);
        } else if (elapsed < flyStart) {
          // Brief dramatic hang-time shimmer
          const hp = (elapsed - burstEnd) / Math.max(1, flyStart - burstEnd);
          x = c.burstX;
          y = c.burstY - Math.sin(hp * Math.PI) * 10;
          scale = 1.13 + Math.sin(hp * Math.PI) * 0.08;
          rotY = c.spinSpeed * 0.45 + hp * 240;
          rotZ = c.tiltSpeed * 0.45 + hp * 40;
        } else if (elapsed < flyEnd) {
          // Phase 2: Curved Bezier flight straight to Total Coins card
          const p = easeInOutCubic(Math.min(1, (elapsed - flyStart) / c.flyDur));
          const inv = 1 - p;
          x = inv * inv * c.burstX + 2 * inv * p * c.midX + p * p * c.endX;
          y = inv * inv * c.burstY + 2 * inv * p * c.midY + p * p * c.endY;
          scale = 1.12 - 0.56 * p;
          rotY = c.spinSpeed * 0.45 + 240 + p * c.spinSpeed;
          rotZ = c.tiltSpeed * 0.45 + 40 + p * c.tiltSpeed;
          opacity = p > 0.86 ? (1 - p) / 0.14 : 1;
        } else {
          // Phase 3: Arrived!
          opacity = 0;
          if (!arrivedFlags[i]) {
            arrivedFlags[i] = true;
            if (!firstArrived) {
              firstArrived = true;
              callbacksRef.current.onFirstArrive?.();
            }
            if (soundCount < 7 && i % 2 === 0) {
              playCoinCollectSound(soundCount);
              soundCount += 1;
            }
          }
        }

        el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) perspective(420px) rotateY(${rotY}deg) rotateZ(${rotZ}deg) scale(${scale})`;
        el.style.opacity = String(opacity);
      });

      if (allDone) {
        callbacksRef.current.onComplete?.();
        return;
      }
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [particles, reducedMotion]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="cc-coin-fx-layer" aria-hidden="true">
      {!reducedMotion &&
        particles.sparks.map((sp, i) => (
          <span
            key={`sp-${i}`}
            ref={(node) => {
              sparkRefs.current[i] = node;
            }}
            className="cc-fx-spark"
            style={{
              width: sp.size,
              height: sp.size,
              background: sp.color,
              boxShadow: `0 0 10px ${sp.color}`,
            }}
          />
        ))}

      {!reducedMotion &&
        particles.coins.map((c, i) => (
          <span
            key={`coin-${i}`}
            ref={(node) => {
              coinRefs.current[i] = node;
            }}
            className="cc-fx-coin"
            style={{ width: c.size, height: c.size }}
          >
            <span className="cc-fx-coin-face">
              <span className="cc-fx-coin-bolt">⚡</span>
            </span>
          </span>
        ))}
    </div>,
    document.body
  );
}

