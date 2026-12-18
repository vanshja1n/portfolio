import React from 'react';
import { motion } from 'framer-motion';
import { navItems, site } from '../data/content';
import { useWeather } from '../hooks/useWeather';
import '../styles/Navigation.scss';

interface NavigationProps {
  visible: boolean;
}

function Navigation({ visible }: NavigationProps) {
  const now = new Date();
  const date = now.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const shortMonthYear = now
    .toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
    .toUpperCase();
  const weather = useWeather();
  const weatherText =
    weather.loading || weather.error
      ? '--°C | --'
      : `${weather.temperature}°C | ${weather.city}`;

  return (
    <>
      {/* ── Mobile Front-Page Masthead (Scrolls Naturally) ── */}
      <motion.header
        className="newspaper-masthead-mobile-top"
        initial={{ opacity: 0 }}
        animate={visible ? { opacity: 1 } : {}}
        transition={{ duration: 0.8, ease: [0.19, 1, 0.22, 1], delay: 0.4 }}
      >
        <div className="newspaper-masthead-mobile-top__meta">
          <span>EDITION 01 | VOL. 1</span>
          <span className="newspaper-masthead__dot" aria-hidden="true">
            &bull;
          </span>
          <span>WEATHER: {weatherText.toUpperCase()}</span>
          <span className="newspaper-masthead__dot" aria-hidden="true">
            &bull;
          </span>
          <span>{shortMonthYear}</span>
        </div>

        <a href="#home" className="newspaper-masthead-mobile-top__logo">
          VANSH JAIN
        </a>
      </motion.header>

      {/* ── Desktop Fixed Masthead / Mobile Clean Sticky Nav Bar ── */}
      <motion.nav
        className="newspaper-masthead"
        aria-label="Primary navigation"
        initial={{ opacity: 0 }}
        animate={visible ? { opacity: 1 } : {}}
        transition={{ duration: 0.9, ease: [0.19, 1, 0.22, 1], delay: 0.6 }}
      >
        <div className="newspaper-masthead__layout">
          {/* ── Top Bar: Intense Metadata (Desktop) ── */}
          <div className="newspaper-masthead__top">
            <div className="newspaper-masthead__meta">
              <span>Edition 01</span>
              <div className="newspaper-masthead__divider" />
              <span>Vol. 1</span>
            </div>

            <div className="newspaper-masthead__meta">
              <span>{date}</span>
              <div className="newspaper-masthead__divider" />
              <span>{site.location}</span>
            </div>

            <div className="newspaper-masthead__meta">
              <span>Weather: {weatherText}</span>
            </div>
          </div>

          {/* ── Main Nav & Title ── */}
          <div className="newspaper-masthead__bottom">
            <ul className="newspaper-masthead__links">
              {navItems.map((item, idx) => (
                <React.Fragment key={item.href}>
                  {idx > 0 && (
                    <li className="newspaper-masthead__link-sep" aria-hidden="true">
                      &bull;
                    </li>
                  )}
                  <li>
                    <a href={item.href}>{item.label}</a>
                  </li>
                </React.Fragment>
              ))}
            </ul>

            <a href="#home" className="newspaper-masthead__logo">
              VANSH JAIN
            </a>
          </div>
        </div>
      </motion.nav>
    </>
  );
}

export default Navigation;
