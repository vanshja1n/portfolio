import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { indexItems } from '../data/content';
import { MacWorkstation } from './MacWorkstation';
import '../styles/Hero.scss';

function Hero() {
  const workstationRef = useRef<HTMLElement | null>(null);
  const headline = "VANSH JAIN".split('');

  useEffect(() => {
    const container = workstationRef.current ?? document.getElementById('mac-workstation');
    if (!container) return;

    const workstation = new MacWorkstation(container);
    workstation.mount();

    return () => {
      workstation.destroy();
    };
  }, []);

  const charVariants = {
    hidden: { opacity: 0, y: 150, rotate: 10 },
    visible: { 
      opacity: 1, 
      y: 0, 
      rotate: 0,
      transition: { duration: 1.2, ease: [0.19, 1, 0.22, 1] as [number, number, number, number] } 
    }
  };

  return (
    <section className="newspaper-hero" id="home">
      
      {/* ── Massive Staggered Headline ── */}
      <div className="newspaper-hero__headline-wrapper">
        <motion.h1 
          className="newspaper-hero__headline"
          initial="hidden"
          animate="visible"
          transition={{ staggerChildren: 0.08, delayChildren: 0.5 }}
        >
          {headline.map((char, index) => (
            <motion.span key={index} variants={charVariants} style={{ display: 'inline-block' }}>
              {char === ' ' ? '\u00A0' : char}
            </motion.span>
          ))}
        </motion.h1>
      </div>

      {/* ── Intense Irregular Grid ── */}
      <div className="newspaper-hero__grid">
        
        {/* Abstract / Intro */}
        <div className="newspaper-hero__col-text">
          <span className="editorial-label">Abstract — 01</span>
          <div className="editorial-rule" />
          <p className="newspaper-hero__abstract">
            <span className="newspaper-hero__dropcap">I</span>
build native systems, quantitative trading pipelines, and high-performance digital
products. Blending systems
engineering, analytical rigor, and a curiosity for how code and markets intersect.
          </p>
          <div className="newspaper-hero__meta-group">
            <span className="editorial-label">Est. Read Time</span>
            <span className="editorial-value">04 Minutes</span>
          </div>
        </div>

        {/* Interactive 3D 1984 Macintosh 128K Workstation */}
        <div className="newspaper-hero__col-image">
          <figure className="mac-workstation" id="mac-workstation" ref={workstationRef}>
            <div className="mac-workstation__stage">
              <span className="mac-workstation__crosshair mac-workstation__crosshair--tl" aria-hidden="true" />
              <span className="mac-workstation__crosshair mac-workstation__crosshair--tr" aria-hidden="true" />
              <span className="mac-workstation__crosshair mac-workstation__crosshair--bl" aria-hidden="true" />
              <span className="mac-workstation__crosshair mac-workstation__crosshair--br" aria-hidden="true" />

              <div className="mac-workstation__controls">
                <button
                  type="button"
                  className="mac-workstation__ctrl-btn mac-workstation__ctrl-btn--hidden js-mac-reset"
                >
                  [ RESET VIEW ]
                </button>
                <button
                  type="button"
                  className="mac-workstation__ctrl-btn js-mac-sfx"
                >
                  [ SFX: ON ]
                </button>
              </div>

              <div
                className="mac-workstation__canvas-mount js-mac-mount"
                aria-label="Interactive 3D 1984 Macintosh 128K Workstation"
              />

              <div className="mac-workstation__hud">
                <span className="mac-workstation__status">
                  <span className="mac-workstation__dot" aria-hidden="true" />
                  <span className="js-mac-status">DRAG TO ORBIT</span>
                </span>
                <button type="button" className="mac-workstation__action-btn js-mac-play">
                  <span className="js-mac-play-label">CLICK SCREEN TO PLAY</span>
                  <span className="mac-workstation__action-dot" aria-hidden="true" />
                </button>
              </div>
            </div>

            <figcaption className="mac-workstation__caption">
              <span>FIG. 01</span>
              <span>INTERACTIVE WORKSTATION</span>
            </figcaption>
          </figure>
        </div>

        {/* Secondary Metadata Column */}
        <div className="newspaper-hero__col-meta">
          <span className="editorial-label">Index</span>
          <div className="editorial-rule" />
          <ul className="newspaper-hero__index-list">
            {indexItems.map((item) => (
              <li key={item.href}>
                <a href={item.href} className="newspaper-hero__index-link">
                  <span>{item.number}.</span> {item.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

      </div>
    </section>
  );
}

export default Hero;

