import { Link } from 'react-router-dom'
import './Hero.css'

interface HeroProps {
  stats?: {
    lessons?: number
    exercises?: number
  }
}

export default function Hero({ stats }: HeroProps) {
  const lessonsLabel =
    typeof stats?.lessons === 'number' && stats.lessons > 0
      ? `${stats.lessons} structured lessons`
      : 'Guided Python lessons'

  const exercisesLabel =
    typeof stats?.exercises === 'number' && stats.exercises > 0
      ? `${stats.exercises} coding exercises`
      : 'Hands-on exercises'

  return (
    <section className="hero" aria-labelledby="hero-heading">
      <div className="hero__inner">
        <div className="hero__content">
          <h1 className="hero__headline" id="hero-heading">
            Learn Python by writing real code.
          </h1>

          <p className="hero__subtitle">
            Work through clear fundamentals, check your functions against automated tests,
            and get focused hints whenever you get stuck.
          </p>

          <div className="hero__actions">
            <Link
              to="/learning"
              className="hero__btn hero__btn--primary"
              id="btn-start-learning"
            >
              Start learning
              <svg
                className="hero__btn-svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </Link>
            <Link
              to="/exercises"
              className="hero__btn hero__btn--secondary"
              id="btn-try-exercise"
            >
              Browse exercises
            </Link>
          </div>

          <p className="hero__meta">
            {lessonsLabel} · {exercisesLabel} · Guided hints
          </p>
        </div>

        <div className="hero__showcase" aria-hidden="true">
          <div className="hero__preview-card">
            <div className="hero__preview-top">
              <span className="hero__preview-filename">sum_even.py</span>
              <span className="hero__preview-status">
                <span className="hero__preview-status-dot" />
                3 / 3 tests passed
              </span>
            </div>

            <pre className="hero__preview-code">
              <code>
                <span className="hero__line">
                  <span className="hero__ln">1</span>
                  <span className="hero__tok-kw">def</span>{' '}
                  <span className="hero__tok-fn">sum_even</span>(nums):
                </span>
                <span className="hero__line">
                  <span className="hero__ln">2</span>
                  {'    '}total = <span className="hero__tok-num">0</span>
                </span>
                <span className="hero__line">
                  <span className="hero__ln">3</span>
                  {'    '}
                  <span className="hero__tok-kw">for</span> n{' '}
                  <span className="hero__tok-kw">in</span> nums:
                </span>
                <span className="hero__line">
                  <span className="hero__ln">4</span>
                  {'        '}
                  <span className="hero__tok-kw">if</span> n %{' '}
                  <span className="hero__tok-num">2</span> =={' '}
                  <span className="hero__tok-num">0</span>:
                </span>
                <span className="hero__line">
                  <span className="hero__ln">5</span>
                  {'            '}total += n
                </span>
                <span className="hero__line">
                  <span className="hero__ln">6</span>
                  {'    '}
                  <span className="hero__tok-kw">return</span> total
                </span>
              </code>
            </pre>

            <div className="hero__preview-footer">
              <span className="hero__preview-note-label">Tutor note</span>
              <p className="hero__preview-ai-text">
                Handles empty lists cleanly by returning <code>0</code> after the loop.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
