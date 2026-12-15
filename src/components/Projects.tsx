import React from 'react';
import { motion } from 'framer-motion';
import { projects } from '../data/content';
import '../styles/Projects.scss';

function Projects() {
  return (
    <section className="newspaper-projects" id="work">
      
      {/* ── Section Header ── */}
      <div className="newspaper-section-header">
        <span className="editorial-label">Column 02</span>
        <h2 className="newspaper-section-title">Work</h2>
        <div className="editorial-rule" />
      </div>

      <div className="newspaper-projects__feed">
        {projects.map((project, index) => {
          const issueNumber = String(index + 1).padStart(2, '0');
          const figureNumber = String(index + 2).padStart(2, '0');
          const hasExternalLink = project.link && project.link !== '#';

          return (
            <article key={project.id} className="newspaper-article">
              <div className="newspaper-article__grid">
                
                {/* ── Left Column: Editorial Content ── */}
                <div className="newspaper-article__content">
                  <div className="newspaper-article__meta-bar">
                    <span className="editorial-label">Project {issueNumber}</span>
                    <span className="editorial-label">{project.type}</span>
                  </div>

                  <a
                    href={project.link}
                    target={hasExternalLink ? '_blank' : undefined}
                    rel={hasExternalLink ? 'noreferrer' : undefined}
                    onClick={!hasExternalLink ? (e) => e.preventDefault() : undefined}
                    className="newspaper-article__title-link"
                  >
                    <h3 className="newspaper-article__headline">{project.title}</h3>
                  </a>
                  
                  <blockquote className="newspaper-article__pull-quote">
                    {project.tagline}
                  </blockquote>
                  
                  <p className="newspaper-article__summary">{project.description}</p>
                  
                  <div className="newspaper-article__tech-list">
                    <span className="editorial-label">Built With</span>
                    <p className="editorial-value">{project.tech.join('   •   ')}</p>
                  </div>
                  
                  <div className="newspaper-article__links">
                    {project.links.map((item) => {
                      const isExternal = item.href && item.href !== '#';
                      return (
                        <a
                          key={item.label}
                          href={item.href}
                          target={isExternal ? '_blank' : undefined}
                          rel={isExternal ? 'noreferrer' : undefined}
                          onClick={!isExternal ? (e) => e.preventDefault() : undefined}
                          className="editorial-text-link"
                          aria-label={`${item.label} for ${project.title}`}
                        >
                          {item.label}
                        </a>
                      );
                    })}
                  </div>
                </div>

                {/* ── Right Column: Standardized Crisp Image ── */}
                <div className="newspaper-article__image-column">
                  <a 
                    href={project.link} 
                    target={hasExternalLink ? '_blank' : undefined}
                    rel={hasExternalLink ? 'noreferrer' : undefined}
                    onClick={!hasExternalLink ? (e) => e.preventDefault() : undefined}
                    className="newspaper-article__image-link"
                    aria-label={`View ${project.title}`}
                  >
                    <div className="newspaper-article__image-mask">
                      {project.image ? (
                        <motion.img 
                          src={project.image} 
                          alt={project.title}
                          width="800"
                          height="500"
                          initial={{ opacity: 0.85, y: 12 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true, margin: '-10%' }}
                          transition={{ duration: 1.0, ease: [0.19, 1, 0.22, 1] }}
                          loading="lazy"
                          decoding="async"
                        />
                      ) : (
                        <div className="newspaper-article__image-placeholder">
                          <span className="editorial-label">FIG. {figureNumber}</span>
                          <span className="newspaper-article__placeholder-title">
                            {project.figureCaption || project.title}
                          </span>
                          <span className="editorial-label">Preview Coming Soon</span>
                        </div>
                      )}
                      {hasExternalLink && (
                        <div className="newspaper-article__image-overlay" aria-hidden="true">
                          <span className="newspaper-article__image-badge">
                            View Project &rarr;
                          </span>
                        </div>
                      )}
                    </div>
                  </a>
                  <div className="newspaper-article__image-caption">
                    <span className="editorial-label">Fig. {figureNumber}</span>
                    <span className="editorial-label">{project.figureCaption || 'Project Preview'}</span>
                  </div>
                </div>

              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export default Projects;
