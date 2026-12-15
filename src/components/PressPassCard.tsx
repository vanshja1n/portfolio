import React, { useCallback, useEffect, useRef, useState } from 'react';
import { site } from '../data/content';

export interface PressPassCardProps {
  email?: string;
  maxTilt?: number;
  restRotateZ?: number;
  defaultSfx?: boolean;
}

interface TiltVector {
  rx: number;
  ry: number;
  rz: number;
  sx: number;
  sy: number;
}

const IST_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Kolkata',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: true,
});

function formatIstClock(): string {
  return `${IST_FORMATTER.format(new Date())} IST`;
}

function copyText(text: string): void {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    return;
  }
  fallbackCopy(text);
}

function fallbackCopy(text: string): void {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  try {
    document.execCommand('copy');
  } catch {
    // Ignore clipboard fallback errors in restricted environments
  }
  document.body.removeChild(textarea);
}

export function PressPassCard({
  email = site.email,
  maxTilt = 10,
  restRotateZ = -1.5,
  defaultSfx = true,
}: PressPassCardProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLElement | null>(null);
  const sheenRef = useRef<HTMLDivElement | null>(null);
  const stampRef = useRef<HTMLDivElement | null>(null);
  const dispatchRef = useRef<HTMLDivElement | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const stampTimerRef = useRef<number | null>(null);
  const recoilZRef = useRef<number>(0);
  const reducedMotionRef = useRef<boolean>(false);

  const targetRef = useRef<TiltVector>({ rx: 0, ry: 0, rz: restRotateZ, sx: 50, sy: 50 });
  const currentRef = useRef<TiltVector>({ rx: 0, ry: 0, rz: restRotateZ, sx: 50, sy: 50 });

  const [clockText, setClockText] = useState<string>(() => formatIstClock());
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(defaultSfx);
  const [copied, setCopied] = useState<boolean>(false);
  const [stampAngle, setStampAngle] = useState<number>(-11);
  const [isStamping, setIsStamping] = useState<boolean>(false);
  const [isTouching, setIsTouching] = useState<boolean>(false);
  const [isCoarsePointer, setIsCoarsePointer] = useState<boolean>(false);

  const sfxEnabledRef = useRef<boolean>(defaultSfx);
  useEffect(() => {
    sfxEnabledRef.current = sfxEnabled;
  }, [sfxEnabled]);

  const playStampThud = useCallback((force = false) => {
    if (!force && !sfxEnabledRef.current) return;
    try {
      if (!audioCtxRef.current) {
        const win = window as unknown as {
          AudioContext?: typeof AudioContext;
          webkitAudioContext?: typeof AudioContext;
        };
        const Ctx = win.AudioContext || win.webkitAudioContext;
        if (Ctx) audioCtxRef.current = new Ctx();
      }
      const ctx = audioCtxRef.current;
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      const now = ctx.currentTime;

      // Low woody/rubber thump
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.085);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);

      // Filtered paper-contact noise burst
      const bufferSize = Math.floor(ctx.sampleRate * 0.045);
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(900, now);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.08, now);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);
    } catch {
      // Ignore Web Audio errors when autoplay is blocked
    }
  }, []);

  const triggerStampPress = useCallback(() => {
    const nextAngle = Number(-(8 + Math.random() * 6).toFixed(1));
    setStampAngle(nextAngle);

    if (!reducedMotionRef.current) {
      setIsStamping(false);
      window.requestAnimationFrame(() => {
        setIsStamping(true);
      });
      if (stampTimerRef.current !== null) {
        window.clearTimeout(stampTimerRef.current);
      }
      stampTimerRef.current = window.setTimeout(() => {
        setIsStamping(false);
      }, 480);
      recoilZRef.current = -10;
    }

    playStampThud();
  }, [playStampThud]);

  // Live IST clock + cleanup
  useEffect(() => {
    setClockText(formatIstClock());
    const intervalId = window.setInterval(() => {
      setClockText(formatIstClock());
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  // Motion preference + requestAnimationFrame 3D tilt loop + listeners
  useEffect(() => {
    const stageEl = stageRef.current;
    const cardEl = cardRef.current;
    if (!stageEl || !cardEl) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pointerQuery = window.matchMedia('(hover: none) and (pointer: coarse)');
    setIsCoarsePointer(pointerQuery.matches);

    const syncMotionPreference = () => {
      reducedMotionRef.current = motionQuery.matches;
      if (motionQuery.matches && cardRef.current) {
        cardRef.current.style.transform = `rotateZ(${restRotateZ}deg)`;
        cardRef.current.style.boxShadow = '';
      }
    };
    const syncPointerPreference = () => {
      setIsCoarsePointer(pointerQuery.matches);
    };
    syncMotionPreference();

    const updateTiltFromPointer = (clientX: number, clientY: number) => {
      if (reducedMotionRef.current) return;
      const rect = stageEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));

      targetRef.current.ry = (nx - 0.5) * 2 * maxTilt;
      targetRef.current.rx = (0.5 - ny) * 2 * maxTilt;
      targetRef.current.rz = restRotateZ * 0.25;
      targetRef.current.sx = nx * 100;
      targetRef.current.sy = ny * 100;
    };

    const resetTilt = () => {
      setIsTouching(false);
      targetRef.current.rx = 0;
      targetRef.current.ry = 0;
      targetRef.current.rz = restRotateZ;
      targetRef.current.sx = 50;
      targetRef.current.sy = 50;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        setIsTouching(true);
        updateTiltFromPointer(e.clientX, e.clientY);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' && e.buttons === 0) return;
      updateTiltFromPointer(e.clientX, e.clientY);
    };

    stageEl.addEventListener('pointerdown', onPointerDown);
    stageEl.addEventListener('pointermove', onPointerMove);
    stageEl.addEventListener('pointerup', resetTilt);
    stageEl.addEventListener('pointercancel', resetTilt);
    stageEl.addEventListener('pointerleave', resetTilt);
    if (typeof motionQuery.addEventListener === 'function') {
      motionQuery.addEventListener('change', syncMotionPreference);
    }
    if (typeof pointerQuery.addEventListener === 'function') {
      pointerQuery.addEventListener('change', syncPointerPreference);
    }

    const animate = () => {
      rafIdRef.current = window.requestAnimationFrame(animate);
      if (reducedMotionRef.current || !cardRef.current) return;

      const ease = 0.1;
      const cur = currentRef.current;
      const tgt = targetRef.current;

      cur.rx += (tgt.rx - cur.rx) * ease;
      cur.ry += (tgt.ry - cur.ry) * ease;
      cur.rz += (tgt.rz - cur.rz) * ease;
      cur.sx += (tgt.sx - cur.sx) * ease;
      cur.sy += (tgt.sy - cur.sy) * ease;

      recoilZRef.current += (0 - recoilZRef.current) * 0.16;

      cardRef.current.style.transform =
        `perspective(1000px) translateZ(${recoilZRef.current.toFixed(2)}px) ` +
        `rotateX(${cur.rx.toFixed(2)}deg) ` +
        `rotateY(${cur.ry.toFixed(2)}deg) ` +
        `rotateZ(${cur.rz.toFixed(2)}deg)`;

      const shadowX = Number((-cur.ry * 1.45).toFixed(1));
      const shadowY = Number((14 + cur.rx * 1.35).toFixed(1));
      cardRef.current.style.boxShadow =
        `0 1px 0 rgba(255, 255, 255, 0.72) inset, ` +
        `${shadowX}px ${shadowY}px 30px -10px rgba(22, 21, 19, 0.24), ` +
        `${(shadowX * 0.35).toFixed(1)}px ${(shadowY * 0.35).toFixed(1)}px 10px -4px rgba(22, 21, 19, 0.12)`;

      if (sheenRef.current) {
        sheenRef.current.style.setProperty('--sheen-x', `${cur.sx.toFixed(1)}%`);
        sheenRef.current.style.setProperty('--sheen-y', `${cur.sy.toFixed(1)}%`);
      }
    };

    rafIdRef.current = window.requestAnimationFrame(animate);

    return () => {
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
      }
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      if (stampTimerRef.current !== null) {
        window.clearTimeout(stampTimerRef.current);
      }
      stageEl.removeEventListener('pointerdown', onPointerDown);
      stageEl.removeEventListener('pointermove', onPointerMove);
      stageEl.removeEventListener('pointerup', resetTilt);
      stageEl.removeEventListener('pointercancel', resetTilt);
      stageEl.removeEventListener('pointerleave', resetTilt);
      if (typeof motionQuery.removeEventListener === 'function') {
        motionQuery.removeEventListener('change', syncMotionPreference);
      }
      if (typeof pointerQuery.removeEventListener === 'function') {
        pointerQuery.removeEventListener('change', syncPointerPreference);
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, [maxTilt, restRotateZ]);

  const handleCardClick = (e: React.MouseEvent<HTMLElement>) => {
    if (dispatchRef.current && dispatchRef.current.contains(e.target as Node)) return;
    triggerStampPress();
  };

  const handleStampClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    triggerStampPress();
  };

  const handleStampKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      triggerStampPress();
    }
  };

  const handleDispatchCopy = (e: React.SyntheticEvent) => {
    e.stopPropagation();
    copyText(email);
    setCopied(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false);
    }, 2000);
  };

  const handleDispatchKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleDispatchCopy(e);
    }
  };

  const handleSfxToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const next = !sfxEnabled;
    setSfxEnabled(next);
    if (next) playStampThud(true);
  };

  return (
    <figure className="press-pass" id="press-pass-widget">
      <div className={`press-pass__stage${isTouching ? ' is-touching' : ''}`} ref={stageRef}>
        <span className="press-pass__crosshair press-pass__crosshair--tl" aria-hidden="true" />
        <span className="press-pass__crosshair press-pass__crosshair--tr" aria-hidden="true" />
        <span className="press-pass__crosshair press-pass__crosshair--bl" aria-hidden="true" />
        <span className="press-pass__crosshair press-pass__crosshair--br" aria-hidden="true" />

        <article
          className="press-pass__card"
          ref={cardRef}
          onClick={handleCardClick}
          aria-label="Interactive Press Credentials Card"
        >
          <div className="press-pass__sheen" ref={sheenRef} aria-hidden="true" />

          <div className="press-pass__inner">
            <p className="press-pass__card-kicker">PRESS CREDENTIALS &middot; NO. 026</p>

            <svg className="press-pass__barcode" viewBox="0 0 360 18" preserveAspectRatio="none" aria-hidden="true">
              <g fill="currentColor">
                <rect x="0" y="0" width="2" height="18" /><rect x="4" y="0" width="1" height="18" /><rect x="8" y="0" width="3" height="18" />
                <rect x="14" y="0" width="1" height="18" /><rect x="17" y="0" width="2" height="18" /><rect x="22" y="0" width="1" height="18" />
                <rect x="25" y="0" width="4" height="18" /><rect x="32" y="0" width="1" height="18" /><rect x="36" y="0" width="2" height="18" />
                <rect x="41" y="0" width="1" height="18" /><rect x="45" y="0" width="3" height="18" /><rect x="51" y="0" width="1" height="18" />
                <rect x="55" y="0" width="2" height="18" /><rect x="60" y="0" width="1" height="18" /><rect x="64" y="0" width="4" height="18" />
                <rect x="71" y="0" width="2" height="18" /><rect x="76" y="0" width="1" height="18" /><rect x="80" y="0" width="2" height="18" />
                <rect x="85" y="0" width="3" height="18" /><rect x="91" y="0" width="1" height="18" /><rect x="95" y="0" width="1" height="18" />
                <rect x="99" y="0" width="3" height="18" /><rect x="105" y="0" width="2" height="18" /><rect x="110" y="0" width="1" height="18" />
                <rect x="114" y="0" width="4" height="18" /><rect x="121" y="0" width="1" height="18" /><rect x="125" y="0" width="2" height="18" />
                <rect x="130" y="0" width="1" height="18" /><rect x="134" y="0" width="3" height="18" /><rect x="140" y="0" width="2" height="18" />
                <rect x="145" y="0" width="1" height="18" /><rect x="149" y="0" width="2" height="18" /><rect x="154" y="0" width="4" height="18" />
                <rect x="161" y="0" width="1" height="18" /><rect x="165" y="0" width="2" height="18" /><rect x="170" y="0" width="1" height="18" />
                <rect x="174" y="0" width="3" height="18" /><rect x="180" y="0" width="1" height="18" /><rect x="184" y="0" width="2" height="18" />
                <rect x="189" y="0" width="3" height="18" /><rect x="195" y="0" width="1" height="18" /><rect x="199" y="0" width="2" height="18" />
                <rect x="204" y="0" width="4" height="18" /><rect x="211" y="0" width="1" height="18" /><rect x="215" y="0" width="2" height="18" />
                <rect x="220" y="0" width="1" height="18" /><rect x="224" y="0" width="3" height="18" /><rect x="230" y="0" width="2" height="18" />
                <rect x="235" y="0" width="1" height="18" /><rect x="239" y="0" width="2" height="18" /><rect x="244" y="0" width="3" height="18" />
                <rect x="250" y="0" width="1" height="18" /><rect x="254" y="0" width="4" height="18" /><rect x="261" y="0" width="1" height="18" />
                <rect x="265" y="0" width="2" height="18" /><rect x="270" y="0" width="1" height="18" /><rect x="274" y="0" width="3" height="18" />
                <rect x="280" y="0" width="2" height="18" /><rect x="285" y="0" width="1" height="18" /><rect x="289" y="0" width="2" height="18" />
                <rect x="294" y="0" width="3" height="18" /><rect x="300" y="0" width="1" height="18" /><rect x="304" y="0" width="2" height="18" />
                <rect x="309" y="0" width="4" height="18" /><rect x="316" y="0" width="1" height="18" /><rect x="320" y="0" width="2" height="18" />
                <rect x="325" y="0" width="1" height="18" /><rect x="329" y="0" width="3" height="18" /><rect x="335" y="0" width="1" height="18" />
                <rect x="339" y="0" width="2" height="18" /><rect x="344" y="0" width="3" height="18" /><rect x="350" y="0" width="1" height="18" />
                <rect x="354" y="0" width="2" height="18" /><rect x="358" y="0" width="2" height="18" />
              </g>
            </svg>

            <div className="press-pass__identity">
              <h3 className="press-pass__name">VANSH JAIN</h3>
              <p className="press-pass__subtitle">&bull; DEVOPS OF DHANDHA &bull;</p>
            </div>

            <div
              className={`press-pass__stamp${isStamping ? ' is-stamping' : ''}`}
              ref={stampRef}
              style={{ '--stamp-angle': `${stampAngle}deg` } as React.CSSProperties}
              role="button"
              tabIndex={0}
              onClick={handleStampClick}
              onKeyDown={handleStampKeyDown}
              aria-label="Press Open to Work rubber stamp"
            >
              <span className="press-pass__ink-ring" aria-hidden="true" />
              <svg viewBox="0 0 140 72" width="100%" height="100%" aria-hidden="true">
                <defs>
                  <filter id="press-pass-ink-roughness" x="-5%" y="-5%" width="110%" height="110%">
                    <feTurbulence type="fractalNoise" baseFrequency="0.14" numOctaves="2" result="noise" />
                    <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.4" xChannelSelector="R" yChannelSelector="G" />
                  </filter>
                </defs>
                <g filter="url(#press-pass-ink-roughness)" fill="none" stroke="#7F2323">
                  <ellipse cx="70" cy="36" rx="64" ry="28" strokeWidth="2.4" opacity="0.92" />
                  <ellipse cx="70" cy="36" rx="58" ry="22.5" strokeWidth="1.1" strokeDasharray="3 1.5" opacity="0.82" />
                  <text
                    x="70"
                    y="40"
                    textAnchor="middle"
                    fill="#7F2323"
                    stroke="none"
                    fontFamily="'Space Mono', ui-monospace, monospace"
                    fontWeight="700"
                    fontSize="11"
                    letterSpacing="1.5"
                  >
                    OPEN TO WORK
                  </text>
                </g>
              </svg>
            </div>

            <ul className="press-pass__rows">
              <li className="press-pass__row">
                <span className="press-pass__row-key">ROLE</span>
                <span className="press-pass__row-val">SOFTWARE ENGINEER &middot; FULL-STACK</span>
              </li>
              <li className="press-pass__row">
                <span className="press-pass__row-key">DESK</span>
                <span className="press-pass__row-val">
                  LUCKNOW, IN &middot; <span>{clockText}</span>
                </span>
              </li>
              <li className="press-pass__row">
                <span className="press-pass__row-key">RESPONSE</span>
                <span className="press-pass__row-val">&lt; 24 HRS</span>
              </li>
              <li className="press-pass__row">
                <span className="press-pass__row-key">STATUS</span>
                <span className="press-pass__row-val">
                  <span className="press-pass__pulse-dot" aria-hidden="true" />
                  <span>AVAILABLE FOR INQUIRIES</span>
                </span>
              </li>
            </ul>

            <div className="press-pass__colophon">
              <div className="press-pass__signature-block">
                <svg className="press-pass__signature-svg" viewBox="0 0 110 32" fill="none" aria-hidden="true">
                  <path
                    d="M6 8 C11 22, 14 27, 17 26 C21 24, 26 9, 32 6 M27 23 C28 23, 29 22, 29 23 M42 8 C52 7, 61 6, 68 7 M54 8 C53 18, 50 26, 44 27 C40 27, 38 24, 41 21 C45 18, 56 17, 63 19 C67 20, 69 16, 73 17 C76 18, 76 22, 80 21 C84 20, 86 15, 90 17 C93 18, 94 21, 98 19 C101 18, 104 16, 106 16"
                    stroke="currentColor"
                    strokeWidth="1.45"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="press-pass__signature-label">V. JAIN &middot; AUTHORIZED ISSUE</span>
              </div>

              <div
                className={`press-pass__dispatch${copied ? ' is-copied' : ''}`}
                ref={dispatchRef}
                role="button"
                tabIndex={0}
                onClick={handleDispatchCopy}
                onKeyDown={handleDispatchKeyDown}
                aria-label={`Copy dispatch email ${email}`}
              >
                <span className="press-pass__dispatch-email">{email.toUpperCase()}</span>
                <span className="press-pass__dispatch-status" aria-live="polite">
                  {copied ? 'COPIED ✓' : 'CLICK TO COPY DISPATCH'}
                </span>
              </div>
            </div>
          </div>
        </article>

        <div className="press-pass__hud">
          <span className="press-pass__hud-left">
            <span className="press-pass__pulse-dot" aria-hidden="true" />
            <span>{isCoarsePointer ? 'TOUCH TO TILT' : 'HOVER TO TILT'}</span>
          </span>
          <span className="press-pass__hud-right">
            <span>{isCoarsePointer ? 'TAP TO STAMP' : 'CLICK STAMP TO PRESS'}</span>
            <button type="button" className="press-pass__sfx-toggle" onClick={handleSfxToggle}>
              {sfxEnabled ? 'SFX: ON' : 'SFX: OFF'}
            </button>
          </span>
        </div>
      </div>

      <figcaption className="press-pass__caption">
        <span>FIG. 07</span>
        <span>PRESS CREDENTIALS &middot; CLICK STAMP TO ENDORSE</span>
      </figcaption>
    </figure>
  );
}

export default PressPassCard;
