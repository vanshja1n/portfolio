import React from 'react';
import { motion } from 'framer-motion';
import { projects, skillGroups, skillsIntro } from '../data/content';
import '../styles/Skills.scss';

function Skills() {
  const year = new Date().getFullYear();
  const totalProducts = String(projects.length).padStart(2, '0');
  const totalDomains = String(skillGroups.length).padStart(2, '0');
  const totalTech = skillGroups.reduce((acc, group) => acc + group.items.length, 0);

  return (
    <section className="newspaper-skills" id="stack">
      <div className="newspaper-skills__inner">
        {/* ── Section Header ── */}
        <header className="newspaper-skills__header">
          <span className="newspaper-skills__eyebrow">COLUMN 03 | TECHNICAL INDEX</span>
          <h2 className="newspaper-skills__title">STACK</h2>
          <p className="newspaper-skills__subtitle">
            A comprehensive inventory of languages, frameworks, and architectural paradigms
            deployable across web, native, and systems engineering.
          </p>
          <div className="newspaper-skills__header-rule" />
        </header>

        {/* ── Main Two-Column Editorial Layout ── */}
        <div className="newspaper-skills__layout">
          {/* Left Column: Drop-Cap Intro + Catalogue Summary + Seal */}
          <aside className="newspaper-skills__abstract-col">
            <p className="newspaper-skills__abstract">
              <span className="newspaper-skills__dropcap" aria-hidden="true">
                {skillsIntro.charAt(0)}
              </span>
              {skillsIntro.slice(1)}
            </p>

            <div className="newspaper-skills__summary">
              <div className="newspaper-skills__summary-rule" />
              <span className="newspaper-skills__summary-label">
                CATALOGUE SUMMARY &middot; ISSUE 01
              </span>
              <ul className="newspaper-skills__summary-stats">
                <li>{totalProducts} SHIPPED PRODUCTS</li>
                <li>{totalDomains} CORE DOMAINS</li>
                <li>{totalTech}+ DEPLOYED TECHNOLOGIES</li>
              </ul>

              <div className="newspaper-skills__seal">
                <svg
                  className="newspaper-skills__seal-icon"
                  viewBox="0 0 36 36"
                  width="26"
                  height="26"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.25"
                  aria-hidden="true"
                >
                  <path d="M18 3l3.2 2.9 4.3-.4 1.8 3.9 4 1.6-.4 4.3 2.9 3.2-2.9 3.2.4 4.3-4 1.6-1.8 3.9-4.3-.4L18 34l-3.2-2.9-4.3.4-1.8-3.9-4-1.6.4-4.3L2.2 18.5l2.9-3.2-.4-4.3 4-1.6 1.8-3.9 4.3.4L18 3z" />
                  <circle cx="18" cy="18.5" r="7" />
                  <path d="M18 14.5l1.3 2.7 2.9.4-2.1 2 .5 2.9-2.6-1.4-2.6 1.4.5-2.9-2.1-2 2.9-.4L18 14.5z" />
                </svg>
                <span>CERTIFIED CAPABILITY &middot; DEC {year}</span>
              </div>
            </div>
          </aside>

          {/* Right Column: 2x2 Technical Index Grid */}
          <div className="newspaper-skills__grid">
            {skillGroups.map((group, gi) => (
              <motion.div
                key={group.title}
                className="newspaper-skills__category"
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-8%' }}
                transition={{ duration: 0.7, delay: gi * 0.08 }}
              >
                <h3 className="newspaper-skills__cat-title">
                  <span className="newspaper-skills__cat-num">{group.number} /</span>{' '}
                  {group.title}
                </h3>
                <p className="newspaper-skills__cat-desc">{group.description}</p>

                <ul className="newspaper-skills__list">
                  {group.items.map((skill) => (
                    <li key={skill.name} className="newspaper-skills__item">
                      <span className="newspaper-skills__item-name">{skill.name}</span>
                      <span className="newspaper-skills__item-leader" aria-hidden="true" />
                      <span className="newspaper-skills__item-tag">[ {skill.tag} ]</span>
                    </li>
                  ))}
                </ul>

                <div className="newspaper-skills__cat-rule" aria-hidden="true" />
              </motion.div>
            ))}
          </div>
        </div>

        {/* ── Bottom Publication Footer Strip ── */}
        <div className="newspaper-skills__footer">
          <div className="newspaper-skills__footer-rule" aria-hidden="true" />
          <div className="newspaper-skills__footer-row">
            <span className="newspaper-skills__footer-left">
              <span className="newspaper-skills__crosshair" aria-hidden="true">+</span>
              <span>PRINTED PUBLICATION</span>
            </span>
            <span className="newspaper-skills__footer-center">
              TECHNICAL INDEX SUMMARY &middot; ALL TECHNOLOGIES PROVEN IN PRODUCTION
            </span>
            <span className="newspaper-skills__footer-right">
              <span>&copy; {year} VANSH JAIN &middot; VOL. 1</span>
              <span className="newspaper-skills__crosshair" aria-hidden="true">+</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Skills;
