import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth'
import {
  fetchCourses,
  fetchExercises,
  fetchProgressSnapshot,
  updateLearningPreferences,
  type ApiCompletedLesson,
  type ApiConceptProgress,
  type ApiCourse,
  type ApiProgressSnapshot,
  type AuthUser,
  type LearningPreferences,
} from '../../lib/api'
import './Profile.css'

const EMPTY_PREFERENCES: LearningPreferences = {
  explanation_style: null,
  detail_level: null,
  hint_preference: null,
}

const CONCEPT_STATUS_LABELS: Record<ApiConceptProgress['status'], string> = {
  mastered: 'Mastered',
  demonstrated: 'Demonstrated',
  practicing: 'Practicing',
  studied: 'Studied',
  not_assessed: 'Not assessed',
}

const CONCEPT_STATUS_ORDER: Record<ApiConceptProgress['status'], number> = {
  mastered: 0,
  demonstrated: 1,
  practicing: 2,
  studied: 3,
  not_assessed: 4,
}

type PreferenceField = keyof LearningPreferences

interface PreferenceRowConfig {
  field: PreferenceField
  title: string
  description: string
  options: { value: string; label: string }[]
}

const PREFERENCE_ROWS: PreferenceRowConfig[] = [
  {
    field: 'explanation_style',
    title: 'Explanation style',
    description: 'Choose the structure that helps you understand new concepts.',
    options: [
      { value: '', label: 'No preference' },
      { value: 'step_by_step', label: 'Step by step' },
      { value: 'conceptual', label: 'Conceptual' },
      { value: 'direct', label: 'Direct' },
    ],
  },
  {
    field: 'detail_level',
    title: 'Explanation detail',
    description: 'Set how much context and example detail the tutor should provide.',
    options: [
      { value: '', label: 'No preference' },
      { value: 'concise', label: 'Concise' },
      { value: 'balanced', label: 'Balanced' },
      { value: 'detailed', label: 'Detailed' },
    ],
  },
  {
    field: 'hint_preference',
    title: 'Hint style',
    description: 'Choose how much guidance to receive before seeing the next step.',
    options: [
      { value: '', label: 'No preference' },
      { value: 'progressive', label: 'Progressive hints' },
      { value: 'minimal', label: 'Minimal hints' },
      { value: 'direct', label: 'Direct next step' },
    ],
  },
]

function getUserInitials(fullName: string, username: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
  }
  const source = parts[0] || username.trim()
  return source.slice(0, 2).toUpperCase() || 'U'
}

function formatDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
}

function BookOpenIcon() {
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
      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
      <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
    </svg>
  )
}

function ArrowRightIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      width="14"
      height="14"
      aria-hidden="true"
    >
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  )
}

function CheckCircleIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      width="15"
      height="15"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  )
}

function ProfileLoading() {
  return (
    <main className="profile-state-page" id="main-content" role="status" aria-live="polite">
      <div className="profile-state-card profile-state-card--inline">
        <div className="profile-state-card__spinner" aria-hidden="true" />
        <p>Loading learner profile…</p>
      </div>
    </main>
  )
}

function SignInPrompt() {
  return (
    <main className="profile-state-page" id="main-content">
      <div className="profile-state-card">
        <h1>Sign in to view your learner profile</h1>
        <p>Your personal details, learning progress, and preferences are saved to your account.</p>
        <div className="profile-state-card__actions">
          <Link to="/login" state={{ from: { pathname: '/profile' } }} className="profile-btn profile-btn--primary">
            Log in
          </Link>
          <Link to="/" className="profile-btn profile-btn--secondary">
            Back to home
          </Link>
        </div>
      </div>
    </main>
  )
}

function AuthenticatedProfile({ user }: { user: AuthUser }) {
  const [preferences, setPreferences] = useState<LearningPreferences>(user.learning_preferences ?? EMPTY_PREFERENCES)
  const [snapshot, setSnapshot] = useState<ApiProgressSnapshot | null>(null)
  const [courses, setCourses] = useState<ApiCourse[]>([])
  const [totalExercises, setTotalExercises] = useState<number | null>(null)
  const [progressLoading, setProgressLoading] = useState(true)
  const [progressError, setProgressError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [showAllConcepts, setShowAllConcepts] = useState(false)
  const { refresh } = useAuth()

  useEffect(() => {
    let active = true
    const refreshProgress = () => {
      Promise.all([fetchProgressSnapshot(), fetchCourses(), fetchExercises().catch(() => null)])
        .then(([progressResult, courseResult, exercisesResult]) => {
          if (!active) return
          setSnapshot(progressResult)
          setCourses(courseResult)
          setTotalExercises(exercisesResult ? exercisesResult.length : null)
          setProgressError(false)
        })
        .catch(() => {
          if (active) setProgressError(true)
        })
        .finally(() => {
          if (active) setProgressLoading(false)
        })
    }
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') refreshProgress()
    }
    refreshProgress()
    window.addEventListener('focus', refreshProgress)
    document.addEventListener('visibilitychange', refreshWhenVisible)

    return () => {
      active = false
      window.removeEventListener('focus', refreshProgress)
      document.removeEventListener('visibilitychange', refreshWhenVisible)
    }
  }, [user.id, reloadKey])

  const handleRetryProgress = () => {
    setProgressLoading(true)
    setProgressError(false)
    setReloadKey((current) => current + 1)
  }

  const handlePreferenceChange = (field: PreferenceField, value: string) => {
    setPreferences((current) => ({ ...current, [field]: value || null }))
    setSaveStatus('idle')
  }

  const baseline = user.learning_preferences ?? EMPTY_PREFERENCES
  const isDirty =
    preferences.explanation_style !== baseline.explanation_style ||
    preferences.detail_level !== baseline.detail_level ||
    preferences.hint_preference !== baseline.hint_preference
  const hasCustomPreferences = Boolean(
    preferences.explanation_style || preferences.detail_level || preferences.hint_preference,
  )

  const handleResetPreferences = () => {
    setPreferences(baseline)
    setSaveStatus('idle')
  }

  const handleSavePreferences = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaveStatus('saving')
    try {
      const saved = await updateLearningPreferences(preferences)
      setPreferences(saved)
      await refresh()
      setSaveStatus('saved')
    } catch {
      setSaveStatus('error')
    }
  }

  const completedLessons = snapshot?.completed_lessons ?? []
  const totalLessons = courses.reduce((total, course) => total + course.lesson_count, 0)
  const lessonPct = totalLessons > 0 ? Math.min(100, Math.round((completedLessons.length / totalLessons) * 100)) : 0
  const completedChallenges = snapshot?.completed_lesson_challenges ?? 0
  const completedExercises =
    snapshot?.progress.filter((item) => item.item_type === 'exercise' && item.status === 'completed').length ?? 0
  const exercisePct =
    totalExercises !== null && totalExercises > 0
      ? Math.min(100, Math.round((completedExercises / totalExercises) * 100))
      : 0
  const hasLearningActivity = (snapshot?.progress.length ?? 0) > 0 || completedChallenges > 0
  const totalConcepts = snapshot?.concepts.length ?? 0
  const conceptsWithEvidence = (snapshot?.concepts ?? []).filter((concept) => concept.status !== 'not_assessed')
  const sortedConceptsWithEvidence = [...conceptsWithEvidence].sort(
    (left, right) => CONCEPT_STATUS_ORDER[left.status] - CONCEPT_STATUS_ORDER[right.status] || left.name.localeCompare(right.name),
  )
  const masteredConceptsCount = sortedConceptsWithEvidence.filter((concept) => concept.status === 'mastered').length
  const visibleConcepts = showAllConcepts ? sortedConceptsWithEvidence : sortedConceptsWithEvidence.slice(0, 8)
  const latestCompletedLessons = [...completedLessons]
    .sort((left, right) => new Date(right.completed_at).getTime() - new Date(left.completed_at).getTime())
    .slice(0, 4)
  const initials = getUserInitials(user.full_name, user.username)
  const levelLabel = user.level ? user.level.charAt(0).toUpperCase() + user.level.slice(1) : 'Beginner'

  return (
    <main className="profile-page" id="main-content">
      {/* Compact Light Profile Header */}
      <section className="profile-hero" aria-labelledby="profile-page-title">
        <div className="profile-hero__inner">
          <div className="profile-hero__intro">
            <div className="profile-identity">
              <div className="profile-avatar" aria-hidden="true">
                {initials}
              </div>
              <div className="profile-identity__meta">
                <h1 className="profile-hero__title" id="profile-page-title">
                  {user.full_name}
                </h1>
                <p className="profile-hero__handle">@{user.username}</p>
              </div>
            </div>

            <p className="profile-hero__subtitle">
              Review your learning progress, mastered concepts, and how Codora
              adapts lessons and hints for you.
            </p>

            <p className="profile-hero__meta">
              Level: <span className="profile-hero__level">{user.level}</span>
              {!progressLoading && snapshot
                ? ` · ${completedLessons.length} / ${totalLessons} lessons · ${masteredConceptsCount} ${masteredConceptsCount === 1 ? 'concept' : 'concepts'} mastered`
                : ''}
            </p>
          </div>

          <aside className="profile-hero__card" aria-labelledby="personal-info-heading">
            <div className="profile-hero__card-top">
              <h2 className="profile-hero__card-heading" id="personal-info-heading">
                Account details
              </h2>
              <span
                className={`profile-level-pill ${
                  user.level !== 'beginner' ? 'profile-level-pill--promoted' : ''
                }`}
              >
                {levelLabel}
              </span>
            </div>

            <dl className="profile-account-list">
              <div className="profile-account-row">
                <dt>Email</dt>
                <dd>{user.email}</dd>
              </div>
              <div className="profile-account-row">
                <dt>Username</dt>
                <dd>@{user.username}</dd>
              </div>
              <div className="profile-account-row">
                <dt>Member since</dt>
                <dd>{formatDate(user.created_at)}</dd>
              </div>
            </dl>

            <Link to="/assessments" className="profile-btn profile-btn--secondary profile-hero__cta">
              Tests &amp; assessment history →
            </Link>
          </aside>
        </div>
      </section>

      <div className="profile-page__container">
        {/* Card 1 — Learning Progress */}
        <section className="profile-panel" aria-labelledby="learning-progress-heading">
          <div className="profile-panel__header">
            <div>
              <h2 id="learning-progress-heading">Learning progress</h2>
              <p>Code challenges in lessons and exercises from the practice workspace are counted separately.</p>
            </div>
            <span className="profile-panel__meta">
              {progressLoading
                ? 'Loading…'
                : progressError
                  ? 'Unavailable'
                  : !hasLearningActivity
                    ? 'No activity yet'
                    : `${completedLessons.length} ${completedLessons.length === 1 ? 'lesson' : 'lessons'} · ${completedExercises} ${completedExercises === 1 ? 'exercise' : 'exercises'}`}
            </span>
          </div>

          {progressLoading && (
            <div className="profile-skeleton" role="status" aria-live="polite">
              <span className="sr-only">Loading your learning progress…</span>
              <div className="profile-skeleton__kpi-grid">
                <div className="profile-skeleton__block" />
                <div className="profile-skeleton__block" />
                <div className="profile-skeleton__block" />
                <div className="profile-skeleton__block" />
              </div>
              <div className="profile-skeleton__rows">
                <div className="profile-skeleton__row" />
                <div className="profile-skeleton__row" />
                <div className="profile-skeleton__row profile-skeleton__row--short" />
              </div>
            </div>
          )}

          {!progressLoading && progressError && (
            <div className="profile-inline-error" role="alert">
              <p>Could not load learning progress. Please try again later.</p>
              <button type="button" className="profile-btn profile-btn--secondary profile-btn--sm" onClick={handleRetryProgress}>
                Retry
              </button>
            </div>
          )}

          {!progressLoading && !progressError && snapshot && (
            hasLearningActivity ? (
              <>
                <div className="profile-kpi-strip">
                  <div className="profile-kpi-item">
                    <span className="profile-kpi-item__label">Lessons completed</span>
                    <strong className="profile-kpi-item__value">
                      {completedLessons.length}
                      <span> / {totalLessons}</span>
                    </strong>
                    <div className="profile-kpi__track" aria-hidden="true">
                      <div className="profile-kpi__fill" style={{ width: `${lessonPct}%` }} />
                    </div>
                  </div>

                  <div className="profile-kpi-item">
                    <span className="profile-kpi-item__label">Code challenges</span>
                    <strong className="profile-kpi-item__value">{completedChallenges}</strong>
                    <span className="profile-kpi-item__sub">Completed inside lessons</span>
                  </div>

                  <div className="profile-kpi-item">
                    <span className="profile-kpi-item__label">Practice exercises</span>
                    <strong className="profile-kpi-item__value">
                      {completedExercises}
                      {totalExercises !== null && <span> / {totalExercises}</span>}
                    </strong>
                    {totalExercises !== null && totalExercises > 0 ? (
                      <div className="profile-kpi__track" aria-hidden="true">
                        <div className="profile-kpi__fill" style={{ width: `${exercisePct}%` }} />
                      </div>
                    ) : (
                      <span className="profile-kpi-item__sub">Solved in workspace</span>
                    )}
                  </div>

                  <div className="profile-kpi-item">
                    <span className="profile-kpi-item__label">Concepts mastered</span>
                    <strong className="profile-kpi-item__value">
                      {masteredConceptsCount}
                      {totalConcepts > 0 && <span> / {totalConcepts}</span>}
                    </strong>
                    <span className="profile-kpi-item__sub">
                      {conceptsWithEvidence.length} with learning evidence
                    </span>
                  </div>
                </div>

                {latestCompletedLessons.length > 0 && (
                  <div className="profile-subsection">
                    <div className="profile-subsection__header">
                      <div>
                        <h3>Recently completed lessons</h3>
                      </div>
                      <Link to="/learning" className="profile-sublink">
                        All lessons →
                      </Link>
                    </div>
                    <ul className="profile-activity-list">
                      {latestCompletedLessons.map((lesson: ApiCompletedLesson) => (
                        <li key={lesson.id} className="profile-activity-list__item">
                          <Link to={`/lessons/${lesson.id}`} className="profile-activity-row">
                            <span className="profile-activity-row__main">
                              <span className="profile-activity-row__dot" aria-hidden="true" />
                              <span className="profile-activity-row__title">{lesson.title}</span>
                            </span>
                            <span className="profile-activity-row__aside">
                              <time dateTime={lesson.completed_at}>{formatDate(lesson.completed_at)}</time>
                              <span className="profile-activity-row__arrow" aria-hidden="true">
                                <ArrowRightIcon />
                              </span>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {sortedConceptsWithEvidence.length > 0 && (
                  <div className="profile-subsection">
                    <div className="profile-subsection__header">
                      <div>
                        <h3>Concepts in progress</h3>
                        <p className="profile-concept-subtitle">
                          {masteredConceptsCount} mastered · Complete 2 exercises with a strong score (≥ 8/10) to master a concept.
                        </p>
                      </div>
                      <Link to="/exercises" className="profile-sublink">
                        Practice exercises →
                      </Link>
                    </div>
                    <ul className="profile-concept-list">
                      {visibleConcepts.map((concept) => (
                        <li key={concept.id} className="profile-concept-row">
                          <div className="profile-concept-item__info">
                            <span className="profile-concept-item__name">{concept.name}</span>
                            <span className="profile-concept-item__meta">
                              {concept.status === 'mastered'
                                ? `${concept.strong_score_exercises} strong ${concept.strong_score_exercises === 1 ? 'exercise' : 'exercises'} completed`
                                : concept.total_exercises > 0
                                  ? `${concept.strong_score_exercises}/2 strong exercises · ${concept.completed_exercises}/${concept.total_exercises} completed`
                                  : 'Studied in completed lessons'}
                            </span>
                          </div>
                          <span className={`profile-concept-status profile-concept-status--${concept.status}`}>
                            {CONCEPT_STATUS_LABELS[concept.status]}
                          </span>
                        </li>
                      ))}
                    </ul>
                    {sortedConceptsWithEvidence.length > 8 && (
                      <div className="profile-concept-toggle-wrap">
                        <button
                          type="button"
                          className="profile-concept-toggle"
                          aria-expanded={showAllConcepts}
                          onClick={() => setShowAllConcepts((current) => !current)}
                        >
                          {showAllConcepts
                            ? 'Show fewer concepts'
                            : `Show all ${sortedConceptsWithEvidence.length} concepts`}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="profile-empty-progress">
                <div className="profile-empty-progress__icon" aria-hidden="true">
                  <BookOpenIcon />
                </div>
                <h3>Your learning progress will appear here</h3>
                <p>Complete lessons and code challenges to start building your learning history.</p>
                <Link to="/learning" className="profile-btn profile-btn--primary">
                  Explore lessons →
                </Link>
              </div>
            )
          )}
        </section>

        {/* Card 2 — AI Tutor Preferences */}
        <section className="profile-panel" aria-labelledby="learning-preferences-heading">
          <div className="profile-panel__header">
            <div>
              <h2 id="learning-preferences-heading">AI tutor preferences</h2>
              <p>Choose how the AI tutor explains ideas and gives hints. You can change these any time.</p>
            </div>
            <span className="profile-panel__meta">
              {hasCustomPreferences ? 'Custom' : 'Default (Auto)'}
            </span>
          </div>

          <form className="profile-preferences-form" onSubmit={handleSavePreferences}>
            <div className="profile-pref-list">
              {PREFERENCE_ROWS.map((row) => {
                const currentValue = preferences[row.field] ?? ''
                return (
                  <fieldset key={row.field} className="profile-pref-fieldset">
                    <legend className="sr-only">{row.title}</legend>
                    <div className="profile-pref-row">
                      <div className="profile-pref-row__copy">
                        <span className="profile-pref-row__title">{row.title}</span>
                        <small className="profile-pref-row__desc">{row.description}</small>
                      </div>
                      <div className="profile-pref-options">
                        {row.options.map((opt) => {
                          const selected = currentValue === opt.value
                          return (
                            <label
                              key={opt.value || 'default'}
                              className={`profile-pref-option ${selected ? 'profile-pref-option--selected' : ''}`}
                            >
                              <input
                                type="radio"
                                className="sr-only"
                                name={row.field}
                                value={opt.value}
                                checked={selected}
                                onChange={() => handlePreferenceChange(row.field, opt.value)}
                              />
                              <span>{opt.label}</span>
                            </label>
                          )
                        })}
                      </div>
                    </div>
                  </fieldset>
                )
              })}
            </div>

            <div className="profile-preferences-footer">
              <div className="profile-preferences-footer__status">
                {saveStatus === 'saved' ? (
                  <span className="profile-page__success" role="status">
                    <CheckCircleIcon />
                    Preferences saved.
                  </span>
                ) : saveStatus === 'error' ? (
                  <span className="profile-page__error" role="alert">
                    Could not save preferences. Please try again.
                  </span>
                ) : isDirty ? (
                  <span className="profile-dirty-indicator">
                    <span className="profile-dirty-indicator__dot" aria-hidden="true" />
                    Unsaved changes
                  </span>
                ) : (
                  <span className="profile-preferences-footer__hint">
                    Applied automatically in lesson and exercise AI tutor sessions.
                  </span>
                )}
              </div>

              <div className="profile-preferences-footer__actions">
                {isDirty && saveStatus !== 'saving' && (
                  <button
                    type="button"
                    className="profile-btn profile-btn--ghost"
                    onClick={handleResetPreferences}
                  >
                    Reset
                  </button>
                )}
                <button
                  type="submit"
                  className="profile-btn profile-btn--primary"
                  disabled={saveStatus === 'saving'}
                >
                  {saveStatus === 'saving' ? 'Saving…' : 'Save preferences'}
                </button>
              </div>
            </div>
          </form>
        </section>
      </div>
    </main>
  )
}

export default function Profile() {
  const { user, loading } = useAuth()
  if (loading) return <ProfileLoading />
  if (!user) return <SignInPrompt />
  return <AuthenticatedProfile key={user.id} user={user} />
}
