import { Link } from 'react-router-dom'
import './Footer.css'

export default function Footer() {
  return (
    <footer className="footer" role="contentinfo">
      <div className="footer__inner">
        <p className="footer__left">
          <strong>Codora</strong> · Python lessons, coding practice, and guided assessments.
        </p>
        <nav className="footer__right" aria-label="Footer navigation">
          <Link to="/learning" className="footer__link">Learning</Link>
          <Link to="/exercises" className="footer__link">Exercises</Link>
          <Link to="/assessments" className="footer__link">Tests</Link>
        </nav>
      </div>
    </footer>
  )
}
