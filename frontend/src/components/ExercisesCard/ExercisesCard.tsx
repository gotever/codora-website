import { Link } from 'react-router-dom'
import './ExercisesCard.css'

// Icon: code brackets </> 
function CodeIcon() {
  return (
    <svg className="exercises-card__label-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="16 18 22 12 16 6" />
      <polyline points="8 6 2 12 8 18" />
    </svg>
  )
}

interface ExercisesCardProps {
  databaseCount: number | null | undefined
}

export default function ExercisesCard({ databaseCount }: ExercisesCardProps) {
  return (
    <article className="exercises-card" aria-labelledby="exercises-card-heading">
      {/* Top label row */}
      <div className="exercises-card__top">
        <div className="exercises-card__label">
          <CodeIcon />
          Exercises
        </div>
        <span className="exercises-card__badge">Test-verified</span>
      </div>

      {/* Heading */}
      <h3 className="exercises-card__heading" id="exercises-card-heading">
        Practice with real functions.
      </h3>

      {/* Description */}
      <p className="exercises-card__description">
        Write Python functions against visible and hidden test cases and verify each concept through practice.
      </p>

      {/* Code preview */}
      <div className="exercises-card__code-block" role="region" aria-label="Sample exercise preview">
        <div className="exercises-card__code-header">
          <span className="exercises-card__filename">practice.py</span>
          <span className="exercises-card__difficulty">
            {databaseCount === undefined ? 'Loading…' : databaseCount === null ? 'Offline' : `${databaseCount} ${databaseCount === 1 ? 'exercise' : 'exercises'}`}
          </span>
        </div>
        <div className="exercises-card__code-body">
          <span className="exercises-card__line-number" aria-hidden="true">1</span>
          <code className="exercises-card__code-line">
            <span className="exercises-card__code-fn">print</span>
            (<span className="exercises-card__code-str">"Hello, world!"</span>)
          </code>
        </div>
      </div>

      {/* Footer */}
      <div className="exercises-card__footer">
        <span className="exercises-card__footer-note">
          Instant feedback
          <span>·</span>
          Helpful hints
        </span>
        <Link to="/exercises" className="exercises-card__link" id="link-browse-exercises">
          Browse exercises →
        </Link>
      </div>
    </article>
  )
}
