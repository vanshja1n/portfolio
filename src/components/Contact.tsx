import { site } from '../data/content';
import PressPassCard from './PressPassCard';
import '../styles/Contact.scss';

function Contact() {

  return (
    <section className="newspaper-contact" id="contact">
      
      <div className="newspaper-section-header">
        <span className="editorial-label">Column 04</span>
        <h2 className="newspaper-section-title">Footnotes & Contact</h2>
        <div className="editorial-rule" />
      </div>

      <div className="newspaper-contact__layout">
        
        {/* ── Left — Editorial Intro ── */}
        <div className="newspaper-contact__intro">
          <h2 className="newspaper-contact__headline">
            Correspond<br />
            <span className="italic">With The Editor</span>
          </h2>

          <p className="newspaper-contact__sub">
            Currently accepting inquiries for software engineering internships, 
            full-stack roles, and interesting digital collaborations.
          </p>

          <div className="newspaper-contact__details">
            <span className="editorial-label">Direct Line</span>
            <a href={`mailto:${site.email}`} className="editorial-value">
              {site.email}
            </a>
            
            <div className="editorial-rule editorial-rule--thin" />
            
            <span className="editorial-label">Based In</span>
            <span className="editorial-value">{site.location}</span>
          </div>
        </div>

        {/* ── Right — Interactive Press Credentials Card ── */}
        <div className="newspaper-contact__form-section">
          <PressPassCard />
        </div>

      </div>
    </section>
  );
}

export default Contact;
