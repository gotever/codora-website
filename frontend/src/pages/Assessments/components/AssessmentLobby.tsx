import { Link } from 'react-router-dom'
import type { AssessmentHistory, AuthUser } from '../../../lib/api'
import { formatDate } from './assessmentUtils'

interface AssessmentLobbyProps {
  user: AuthUser
  history: AssessmentHistory
  busy: boolean
  creating: boolean
  onCreate: () => void
  onLoadMore: () => void
}

function BookIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      width="16"
      height="16"
      aria-hidden="true"
    >
      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
      <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
    </svg>
  )
}

function AwardIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      width="16"
      height="16"
      aria-hidden="true"
    >
      <circle cx="12" cy="8" r="6" />
      <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
    </svg>
  )
}

function HistoryEmptyIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      width="20"
      height="20"
      aria-hidden="true"
    >
      <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <path d="M12 11h4" />
      <path d="M12 16h4" />
      <path d="M8 11h.01" />
      <path d="M8 16h.01" />
    </svg>
  )
}

export default function AssessmentLobby({
  user,
  history,
  busy,
  creating,
  onCreate,
  onLoadMore,
}: AssessmentLobbyProps) {
  const requiredMastered = history.required_mastered ?? 4
  const masteredCount = history.mastered_count ?? 0
  const lessonsDone = history.completed_count >= 6
  const masteryDone = masteredCount >= requiredMastered
  const lessonPct = Math.min(100, Math.round((history.completed_count / 6) * 100))
  const masteryPct = Math.min(100, Math.round((masteredCount / requiredMastered) * 100))
  const metCount = (lessonsDone ? 1 : 0) + (masteryDone ? 1 : 0)
  const lessonsRemaining = Math.max(0, 6 - history.completed_count)
  const isPromoted = Boolean(history.promoted) || user.level !== 'beginner'
  const hasActiveAttempt = Boolean(history.active_id)
  const levelLabel = user.level ? user.level.charAt(0).toUpperCase() + user.level.slice(1) : 'Intermediate'

  const statusPillClass = hasActiveAttempt
    ? 'exam-status-pill--active'
    : isPromoted || history.unlocked
      ? 'exam-status-pill--passed'
      : 'exam-status-pill--locked'

  const statusPillLabel = hasActiveAttempt
    ? 'In progress'
    : isPromoted
      ? 'Completed'
      : history.unlocked
        ? 'Unlocked'
        : 'Locked'

  const readinessHeading = hasActiveAttempt
    ? 'Unfinished assessment in progress'
    : isPromoted
      ? 'Promotion assessment completed'
      : history.unlocked
        ? 'Ready for your promotion exam'
        : 'Complete both requirements to unlock'

  const readinessCopy = hasActiveAttempt
    ? 'Resuming restores your latest saved draft answers.'
    : isPromoted
      ? `You have already reached ${levelLabel} level. Retaking the Beginner → Intermediate exam is no longer needed.`
      : history.unlocked
        ? 'Both requirements met. Generate a personalized 10-question assessment.'
        : `Finish the first 6 lessons and master ${requiredMastered} concepts in Exercises.`

  const ctaLabel = creating
    ? 'Generating test…'
    : busy
      ? 'Opening test…'
      : hasActiveAttempt
        ? 'Resume unfinished assessment →'
        : history.unlocked
          ? 'Start new assessment →'
          : 'Assessment locked'

  const cardNote =
    isPromoted && !hasActiveAttempt
      ? 'Past scorecards and explanations remain available in your history below.'
      : 'No time limit · Autosaved drafts · Server-graded coding tasks'

  return (
    <div className="exam-lobby">
      {/* Top Compact Page Header */}
      <section className="exam-hero" aria-labelledby="exam-lobby-title">
        <div className="exam-hero__inner">
          <div className="exam-hero__intro">
            <h1 className="exam-hero__title" id="exam-lobby-title">
              Tests &amp; Assessments
            </h1>
            <p className="exam-hero__subtitle">
              Verify your understanding of Python fundamentals with an exam
              tailored to your concept mastery and recurring error patterns.
            </p>

            <p className="exam-hero__meta">
              10 questions (7 MCQ, 3 coding) · Pass at 8 / 10 · Level:{' '}
              <span className="exam-hero__level-text">{user.level}</span>
            </p>
          </div>

          <div className="exam-hero__card">
            <div className="exam-hero__card-top">
              <span className="exam-hero__card-label">
                Beginner to Intermediate
              </span>
              <span className={`exam-status-pill ${statusPillClass}`}>
                {statusPillLabel}
              </span>
            </div>

            <h2 className="exam-hero__card-heading">{readinessHeading}</h2>
            <p className="exam-hero__card-desc">{readinessCopy}</p>

            {isPromoted && !hasActiveAttempt ? (
              <Link
                to="/learning"
                className="exam-btn exam-btn--primary exam-hero__cta"
              >
                Continue learning →
              </Link>
            ) : (
              <button
                type="button"
                className="exam-btn exam-btn--primary exam-hero__cta"
                onClick={onCreate}
                disabled={(!hasActiveAttempt && !history.unlocked) || busy}
              >
                {ctaLabel}
              </button>
            )}

            <p className="exam-hero__card-note">{cardNote}</p>
          </div>
        </div>
      </section>

      <div className="exam-lobby__container">
        {creating && (
          <section
            className="exam-generating-card"
            role="status"
            aria-live="polite"
          >
            <div className="exam-generating-card__spinner" aria-hidden="true" />
            <div className="exam-generating-card__copy">
              <h2>Generating assessment questions…</h2>
              <p>
                Selecting 7 multiple-choice and 3 Python coding problems tailored
                to your progress and validating test cases. This usually takes
                10–25 seconds.
              </p>
            </div>
            <div className="exam-generating-card__progress" aria-hidden="true" />
          </section>
        )}

        {/* Promotion Requirements */}
        <section
          className="exam-requirements-card"
          aria-labelledby="exam-requirements-title"
        >
          <div className="exam-card-header">
            <h2 id="exam-requirements-title">Promotion requirements</h2>
            <span className="exam-card-header__meta">{metCount} / 2 met</span>
          </div>

          <div className="exam-unlock-grid">
            <div className="exam-unlock-meter">
              <div className="exam-unlock-meter__top">
                <div className="exam-unlock-meter__label-wrap">
                  <span className="exam-req-icon" aria-hidden="true">
                    <BookIcon />
                  </span>
                  <span className="exam-unlock-meter__label">
                    First 6 lessons
                  </span>
                </div>
                <strong className="exam-unlock-meter__value">
                  {history.completed_count} / 6
                </strong>
              </div>
              <div
                className="exam-unlock-meter__track"
                role="progressbar"
                aria-valuenow={history.completed_count}
                aria-valuemin={0}
                aria-valuemax={6}
                aria-label="First 6 lessons completed"
              >
                <div
                  className={`exam-unlock-meter__fill ${
                    lessonsDone ? 'exam-unlock-meter__fill--done' : ''
                  }`}
                  style={{ width: `${lessonPct}%` }}
                />
              </div>
              <p className="exam-unlock-meter__hint">
                {lessonsDone ? (
                  'Requirement met.'
                ) : (
                  <>
                    {lessonsRemaining}{' '}
                    {lessonsRemaining === 1 ? 'lesson' : 'lessons'} remaining ·{' '}
                    <Link to="/learning">Go to Learning →</Link>
                  </>
                )}
              </p>
            </div>

            <div className="exam-unlock-meter">
              <div className="exam-unlock-meter__top">
                <div className="exam-unlock-meter__label-wrap">
                  <span className="exam-req-icon" aria-hidden="true">
                    <AwardIcon />
                  </span>
                  <span className="exam-unlock-meter__label">
                    Mastered concepts
                  </span>
                </div>
                <strong className="exam-unlock-meter__value">
                  {masteredCount} / {requiredMastered}
                </strong>
              </div>
              <div
                className="exam-unlock-meter__track"
                role="progressbar"
                aria-valuenow={masteredCount}
                aria-valuemin={0}
                aria-valuemax={requiredMastered}
                aria-label="Mastered concepts requirement"
              >
                <div
                  className={`exam-unlock-meter__fill ${
                    masteryDone ? 'exam-unlock-meter__fill--done' : ''
                  }`}
                  style={{ width: `${masteryPct}%` }}
                />
              </div>
              <p className="exam-unlock-meter__hint">
                {masteryDone ? (
                  'Requirement met.'
                ) : (
                  <>
                    Complete at least 2 distinct exercises (&ge; 8/10) per
                    concept · <Link to="/exercises">Go to Exercises →</Link>
                  </>
                )}
              </p>
            </div>
          </div>
        </section>

        {/* Clean 4-column Divided Format Strip */}
        <section className="exam-specs-card" aria-label="Exam format summary">
          <div className="exam-spec-item">
            <span className="exam-spec-item__label">Format</span>
            <strong className="exam-spec-item__value">10 Questions</strong>
            <span className="exam-spec-item__sub">7 MCQ + 3 Python coding</span>
          </div>
          <div className="exam-spec-item">
            <span className="exam-spec-item__label">Passing score</span>
            <strong className="exam-spec-item__value">8 / 10</strong>
            <span className="exam-spec-item__sub">
              1 pt each · all coding tests pass
            </span>
          </div>
          <div className="exam-spec-item">
            <span className="exam-spec-item__label">Pacing</span>
            <strong className="exam-spec-item__value">No Time Limit</strong>
            <span className="exam-spec-item__sub">
              Optional timer · autosaved
            </span>
          </div>
          <div className="exam-spec-item">
            <span className="exam-spec-item__label">Promotion</span>
            <strong className="exam-spec-item__value">Intermediate</strong>
            <span className="exam-spec-item__sub">
              {isPromoted ? 'Milestone achieved' : 'Pass 8/10 while unlocked'}
            </span>
          </div>
        </section>

        {/* Assessment History */}
        <section
          className="exam-history-card"
          aria-labelledby="exam-history-title"
        >
          <div className="exam-card-header">
            <h2 id="exam-history-title">Assessment history</h2>
            <span className="exam-card-header__meta">
              {history.assessments.length === 0
                ? 'No attempts yet'
                : `${history.assessments.length} ${
                    history.assessments.length === 1 ? 'attempt' : 'attempts'
                  }`}
            </span>
          </div>

          {!history.assessments.length ? (
            <div className="exam-history-empty">
              <div className="exam-history-empty__icon" aria-hidden="true">
                <HistoryEmptyIcon />
              </div>
              <p className="exam-history-empty__title">
                No assessments taken yet
              </p>
              <p className="exam-history-empty__desc">
                Your completed attempts, scores, and question-by-question
                reports will appear here.
              </p>
            </div>
          ) : (
            <div className="exam-history-list">
              <div className="exam-history-head" aria-hidden="true">
                <span>Date</span>
                <span>Status</span>
                <span>Score</span>
                <span className="exam-history-head__action">Action</span>
              </div>
              <ul className="exam-history-rows">
                {history.assessments.map((item) => {
                  const statusClass =
                    item.status === 'passed'
                      ? 'exam-status-pill--passed'
                      : item.status === 'failed'
                        ? 'exam-status-pill--failed'
                        : 'exam-status-pill--active'
                  const statusLabel =
                    item.status === 'in_progress'
                      ? 'In progress'
                      : item.status === 'passed'
                        ? 'Passed'
                        : 'Needs practice'

                  return (
                    <li key={item.id} className="exam-history-rows__item">
                      <Link
                        to={`/assessments/${item.id}`}
                        className="exam-history-row"
                      >
                        <span className="exam-history-row__date">
                          {formatDate(item.created_at)}
                        </span>
                        <span className="exam-history-row__status">
                          <span className={`exam-status-pill ${statusClass}`}>
                            {statusLabel}
                          </span>
                        </span>
                        <span className="exam-history-row__score">
                          {item.score !== null ? `${item.score} / 10` : '—'}
                        </span>
                        <span className="exam-history-row__cta">
                          {item.status === 'in_progress'
                            ? 'Resume →'
                            : 'View report →'}
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}

          {history.has_more && (
            <div className="exam-history-card__more">
              <button
                type="button"
                className="exam-btn exam-btn--secondary"
                disabled={busy}
                onClick={onLoadMore}
              >
                Load older tests
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
