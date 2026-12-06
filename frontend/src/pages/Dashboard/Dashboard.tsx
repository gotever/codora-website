import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth'
import AiNudgeBanner from '../../components/AiNudgeBanner/AiNudgeBanner'
import ExercisesCard from '../../components/ExercisesCard/ExercisesCard'
import Hero from '../../components/Hero/Hero'
import LearningCard from '../../components/LearningCard/LearningCard'
import SectionHeader from '../../components/SectionHeader/SectionHeader'
import {
  fetchCourseLessons,
  fetchCourses,
  fetchExercises,
  fetchProgressSnapshot,
  type ApiCourse,
  type ApiExercise,
  type ApiProgressSnapshot,
} from '../../lib/api'
import './Dashboard.css'

interface NextLessonSummary {
  id: number
  title: string
  number: number
  conceptsCount: number
}

interface LearnerDashboardData {
  userId: string
  snapshot: ApiProgressSnapshot | null
  nextLesson: NextLessonSummary | null
}

function LessonsStatIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
      <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
    </svg>
  )
}

function ExercisesStatIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="16 18 22 12 16 6" />
      <polyline points="8 6 2 12 8 18" />
    </svg>
  )
}

function ConceptsStatIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="8" r="6" />
      <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
    </svg>
  )
}

export default function Dashboard() {
  const { user, loading: authLoading } = useAuth()
  const [courses, setCourses] = useState<ApiCourse[] | null | undefined>(undefined)
  const [exercises, setExercises] = useState<ApiExercise[] | null | undefined>(undefined)
  const [learnerState, setLearnerState] = useState<LearnerDashboardData | null>(null)

  useEffect(() => {
    let cancelled = false

    async function loadDashboardStats() {
      const [coursesRes, exercisesRes] = await Promise.allSettled([
        fetchCourses(),
        fetchExercises(),
      ])

      if (cancelled) return

      if (coursesRes.status === 'fulfilled') {
        setCourses(coursesRes.value)
      } else {
        setCourses(null)
      }

      if (exercisesRes.status === 'fulfilled') {
        setExercises(exercisesRes.value)
      } else {
        setExercises(null)
      }
    }

    void loadDashboardStats()

    return () => {
      cancelled = true
    }
  }, [])

  const userId = user?.id
  const firstCourseId = courses?.[0]?.id

  useEffect(() => {
    if (authLoading || !userId || !firstCourseId) {
      return
    }

    let cancelled = false

    async function loadLearnerData(activeUserId: string, courseId: number) {
      const [snapshotRes, lessonsRes] = await Promise.allSettled([
        fetchProgressSnapshot(),
        fetchCourseLessons(courseId),
      ])

      if (cancelled) return

      const snapshot = snapshotRes.status === 'fulfilled' ? snapshotRes.value : null
      let nextLesson: NextLessonSummary | null = null

      if (lessonsRes.status === 'fulfilled' && lessonsRes.value.length > 0) {
        const sortedLessons = [...lessonsRes.value].sort(
          (a, b) => a.order_index - b.order_index
        )
        const completedIds = new Set<number>(
          snapshot?.completed_lessons.map((l) => l.id) ?? []
        )
        for (const item of snapshot?.progress ?? []) {
          if (item.item_type === 'lesson' && item.status === 'completed') {
            completedIds.add(Number(item.item_id))
          }
        }

        const nextIndex = sortedLessons.findIndex((l) => !completedIds.has(l.id))
        if (nextIndex !== -1) {
          const candidate = sortedLessons[nextIndex]
          nextLesson = {
            id: candidate.id,
            title: candidate.title,
            number: nextIndex + 1,
            conceptsCount: Array.isArray(candidate.new_concepts)
              ? candidate.new_concepts.length
              : 0,
          }
        }
      }

      setLearnerState({
        userId: activeUserId,
        snapshot,
        nextLesson,
      })
    }

    void loadLearnerData(userId, firstCourseId)

    return () => {
      cancelled = true
    }
  }, [authLoading, userId, firstCourseId])

  const courseStats = courses
    ? {
        courses: courses.length,
        lessons: courses.reduce((sum, c) => sum + c.lesson_count, 0),
      }
    : courses === null
      ? null
      : undefined

  const exerciseCount = exercises
    ? exercises.length
    : exercises === null
      ? null
      : undefined

  const learnerData =
    user && learnerState?.userId === user.id ? learnerState : null
  const snapshot = learnerData?.snapshot ?? null

  const completedLessonIds = new Set<number>(
    snapshot?.completed_lessons.map((l) => l.id) ?? []
  )
  for (const item of snapshot?.progress ?? []) {
    if (item.item_type === 'lesson' && item.status === 'completed') {
      completedLessonIds.add(Number(item.item_id))
    }
  }

  const completedExerciseIds = new Set<number>()
  for (const item of snapshot?.progress ?? []) {
    if (item.item_type === 'exercise' && item.status === 'completed') {
      completedExerciseIds.add(Number(item.item_id))
    }
  }

  const completedLessonsCount = completedLessonIds.size
  const totalLessons = courseStats?.lessons ?? 0
  const completedChallengesCount = snapshot?.completed_lesson_challenges ?? 0
  const completedExercisesCount = completedExerciseIds.size
  const totalExercises = exerciseCount ?? 0

  const totalConcepts = snapshot?.concepts.length ?? 0
  const masteredConceptsCount =
    snapshot?.concepts.filter((c) => c.status === 'mastered').length ?? 0
  const conceptsInProgressCount =
    snapshot?.concepts.filter(
      (c) =>
        c.status === 'demonstrated' ||
        c.status === 'practicing' ||
        c.status === 'studied'
    ).length ?? 0

  const lessonsRatio =
    totalLessons > 0 ? Math.min(1, completedLessonsCount / totalLessons) : 0
  const exercisesRatio =
    totalExercises > 0
      ? Math.min(1, completedExercisesCount / totalExercises)
      : 0
  const conceptsRatio =
    totalConcepts > 0 ? Math.min(1, masteredConceptsCount / totalConcepts) : 0

  const sortedExercises = exercises
    ? [...exercises].sort(
        (a, b) =>
          (a.test_cases?.number ?? a.id) - (b.test_cases?.number ?? b.id)
      )
    : []
  const unfinishedExercise = sortedExercises.find(
    (ex) => !completedExerciseIds.has(ex.id)
  )
  const nextExercise = unfinishedExercise ?? sortedExercises[0] ?? null
  const allExercisesCompleted =
    sortedExercises.length > 0 && unfinishedExercise === undefined

  const nextLesson = learnerData?.nextLesson ?? null
  const primaryLessonTarget = nextLesson ? `/lessons/${nextLesson.id}` : '/learning'
  const nextExerciseChips = nextExercise
    ? (nextExercise.concepts && nextExercise.concepts.length > 0
        ? nextExercise.concepts.map((c) => c.name)
        : nextExercise.tags
      ).slice(0, 3)
    : []

  if (user) {
    return (
      <main className="dashboard">
        <section className="dashboard-welcome" aria-labelledby="welcome-heading">
          <div className="dashboard-welcome__inner">
            <div className="dashboard-welcome__top">
              <div className="dashboard-welcome__intro">
                <div className="dashboard-welcome__heading-row">
                  <h1 className="dashboard-welcome__title" id="welcome-heading">
                    Welcome back, {user.full_name || user.username}
                  </h1>
                  <span className="dashboard__level-chip">
                    <span className="dashboard__level-dot" aria-hidden="true" />
                    {user.level ? user.level.charAt(0).toUpperCase() + user.level.slice(1) : 'Beginner'}
                  </span>
                </div>
                <p className="dashboard-welcome__subtitle">
                  {nextLesson
                    ? `Up next: Lesson ${nextLesson.number}: ${nextLesson.title}`
                    : snapshot
                      ? 'All curriculum lessons completed. Keep practicing with exercises.'
                      : 'Loading your learning workspace…'}
                </p>
              </div>

              <div className="dashboard__progress-actions">
                <Link
                  to={primaryLessonTarget}
                  className="dashboard__action-btn dashboard__action-btn--primary"
                >
                  {nextLesson ? `Continue: ${nextLesson.title}` : 'Review lessons'} →
                </Link>
                <Link
                  to="/profile"
                  className="dashboard__action-btn dashboard__action-btn--secondary"
                >
                  View profile
                </Link>
              </div>
            </div>

            {snapshot && (
              <div className="dashboard__metrics-grid">
                <div className="dashboard__metric">
                  <div className="dashboard__metric-top">
                    <span className="dashboard__metric-label">
                      <span className="dashboard__metric-icon">
                        <LessonsStatIcon />
                      </span>
                      Lessons completed
                    </span>
                    <span className="dashboard__metric-value">
                      {completedLessonsCount} / {totalLessons || '—'}
                    </span>
                  </div>
                  <div className="dashboard__metric-bar">
                    <div
                      className={`dashboard__metric-fill${
                        lessonsRatio >= 1 ? ' dashboard__metric-fill--complete' : ''
                      }`}
                      style={{ width: `${Math.round(lessonsRatio * 100)}%` }}
                    />
                  </div>
                  <span className="dashboard__metric-meta">
                    {totalLessons > 0
                      ? `${Math.round(lessonsRatio * 100)}% of curriculum`
                      : 'Structured curriculum'}
                  </span>
                </div>

                <div className="dashboard__metric">
                  <div className="dashboard__metric-top">
                    <span className="dashboard__metric-label">
                      <span className="dashboard__metric-icon">
                        <ExercisesStatIcon />
                      </span>
                      Exercises completed
                    </span>
                    <span className="dashboard__metric-value">
                      {completedExercisesCount} / {totalExercises || '—'}
                    </span>
                  </div>
                  <div className="dashboard__metric-bar">
                    <div
                      className={`dashboard__metric-fill${
                        exercisesRatio >= 1 ? ' dashboard__metric-fill--complete' : ''
                      }`}
                      style={{ width: `${Math.round(exercisesRatio * 100)}%` }}
                    />
                  </div>
                  <span className="dashboard__metric-meta">
                    {completedChallengesCount > 0
                      ? `${completedChallengesCount} lesson checks passed`
                      : 'Hands-on coding exercises'}
                  </span>
                </div>

                <div className="dashboard__metric">
                  <div className="dashboard__metric-top">
                    <span className="dashboard__metric-label">
                      <span className="dashboard__metric-icon">
                        <ConceptsStatIcon />
                      </span>
                      Concepts mastered
                    </span>
                    <span className="dashboard__metric-value">
                      {masteredConceptsCount} / {totalConcepts || '—'}
                    </span>
                  </div>
                  <div className="dashboard__metric-bar">
                    <div
                      className={`dashboard__metric-fill${
                        conceptsRatio >= 1 ? ' dashboard__metric-fill--complete' : ''
                      }`}
                      style={{ width: `${Math.round(conceptsRatio * 100)}%` }}
                    />
                  </div>
                  <span className="dashboard__metric-meta">
                    {conceptsInProgressCount > 0
                      ? `${conceptsInProgressCount} in progress`
                      : 'Earned through verified coding'}
                  </span>
                </div>
              </div>
            )}
          </div>
        </section>

        <div className="dashboard__main">
          {(nextLesson || nextExercise) && (
            <section className="dashboard__up-next" aria-labelledby="up-next-heading">
              <SectionHeader
                id="up-next-heading"
                title="Up next in your workspace"
                tagline="Pick up right where you left off across lessons and practice."
              />

              <div className="dashboard__up-next-grid">
                <article className="dashboard__up-card">
                  <div className="dashboard__up-card-top">
                    <span className="dashboard__up-label">
                      Next lesson
                    </span>
                    {nextLesson && (
                      <span className="dashboard__up-badge">
                        Lesson {nextLesson.number}
                      </span>
                    )}
                  </div>
                  <h3 className="dashboard__up-card-title">
                    {nextLesson ? nextLesson.title : 'All lessons completed'}
                  </h3>
                  <p className="dashboard__up-card-desc">
                    {nextLesson
                      ? nextLesson.conceptsCount > 0
                        ? `Introduces ${nextLesson.conceptsCount} Python concept${nextLesson.conceptsCount === 1 ? '' : 's'} with examples and inline checks.`
                        : 'Guided explanations, syntax walkthroughs, and inline tutor help.'
                      : 'Browse the full lesson catalog anytime to revisit earlier topics.'}
                  </p>
                  <div className="dashboard__up-card-footer">
                    <Link
                      to={primaryLessonTarget}
                      className="dashboard__up-card-link"
                    >
                      {nextLesson ? 'Open lesson' : 'Browse curriculum'} →
                    </Link>
                  </div>
                </article>

                {nextExercise && (
                  <article className="dashboard__up-card">
                    <div className="dashboard__up-card-top">
                      <span className="dashboard__up-label">
                        {allExercisesCompleted
                          ? 'Review practice'
                          : 'Recommended exercise'}
                      </span>
                      <span
                        className={`dashboard__diff-chip dashboard__diff-chip--${nextExercise.difficulty.toLowerCase()}`}
                      >
                        {nextExercise.difficulty}
                      </span>
                    </div>
                    <h3 className="dashboard__up-card-title">
                      {nextExercise.title}
                    </h3>
                    <p className="dashboard__up-card-desc">
                      {nextExercise.test_cases?.total
                        ? `Write ${nextExercise.function_name}() and verify against ${nextExercise.test_cases.total} automated test case${nextExercise.test_cases.total === 1 ? '' : 's'}.`
                        : `Implement ${nextExercise.function_name}() in Python with real-time test feedback.`}
                    </p>
                    {nextExerciseChips.length > 0 && (
                      <div className="dashboard__chip-row">
                        {nextExerciseChips.map((chip) => (
                          <span key={chip} className="dashboard__chip">
                            {chip}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="dashboard__up-card-footer">
                      <Link
                        to={`/exercises/${nextExercise.id}`}
                        className="dashboard__up-card-link"
                      >
                        {allExercisesCompleted
                          ? 'Revisit exercise'
                          : 'Solve exercise'}{' '}
                        →
                      </Link>
                    </div>
                  </article>
                )}
              </div>
            </section>
          )}

          <section
            className="dashboard__cards-section"
            aria-labelledby="start-section-heading"
          >
            <SectionHeader
              id="start-section-heading"
              title="Explore your workspace"
              tagline="Switch freely between structured lessons and standalone practice."
            />

            <div className="dashboard__cards-grid">
              <LearningCard databaseStats={courseStats} />
              <ExercisesCard databaseCount={exerciseCount} />
            </div>

            <AiNudgeBanner to={primaryLessonTarget} />
          </section>
        </div>
      </main>
    )
  }

  return (
    <main className="dashboard">
      <Hero
        stats={{
          lessons: courseStats?.lessons,
          exercises: exerciseCount ?? undefined,
        }}
      />

      <div className="dashboard__main">
        <section className="dashboard__how" aria-labelledby="how-heading">
          <SectionHeader
            id="how-heading"
            title="How it works"
            tagline="Three stages from first syntax to verified readiness."
          />
          <ol className="dashboard__workflow">
            <li className="dashboard__workflow-item">
              <h3 className="dashboard__how-title">Read focused lessons</h3>
              <p className="dashboard__how-desc">
                Study Python syntax and core concepts with runnable examples and quick inline checks.
              </p>
            </li>
            <li className="dashboard__workflow-item">
              <h3 className="dashboard__how-title">Write and test functions</h3>
              <p className="dashboard__how-desc">
                Solve practice problems in the editor with automated tests and step-by-step hints.
              </p>
            </li>
            <li className="dashboard__workflow-item">
              <h3 className="dashboard__how-title">Check mastery and level up</h3>
              <p className="dashboard__how-desc">
                Complete the promotion assessment once your lessons and core concepts are verified.
              </p>
            </li>
          </ol>
        </section>

        <section
          className="dashboard__cards-section"
          aria-labelledby="start-section-heading"
        >
          <SectionHeader
            id="start-section-heading"
            title="Where would you like to start?"
            tagline="Pick a track and switch anytime."
          />

          <div className="dashboard__cards-grid">
            <LearningCard databaseStats={courseStats} />
            <ExercisesCard databaseCount={exerciseCount} />
          </div>

          <AiNudgeBanner to="/learning" />
        </section>
      </div>
    </main>
  )
}
