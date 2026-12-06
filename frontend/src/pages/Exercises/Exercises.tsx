import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth'
import { EXERCISE_LIST, type ExerciseListItem } from '../../data/exercises'
import {
  fetchExercises,
  fetchProgressSnapshot,
  type ApiConceptProgress,
} from '../../lib/api'
import './Exercises.css'

type Difficulty = 'Easy' | 'Medium' | 'Hard'
type DifficultyFilter = 'All' | Difficulty
type StatusFilter = 'All' | 'todo' | 'completed'

const MAX_VISIBLE_CHIPS = 3
const DIFFICULTY_OPTIONS: DifficultyFilter[] = ['All', 'Easy', 'Medium', 'Hard']
const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'All', label: 'All' },
  { value: 'todo', label: 'To do' },
  { value: 'completed', label: 'Completed' },
]
const EMPTY_SET = new Set<string>()
const EMPTY_CONCEPT_STATUSES: Record<string, ApiConceptProgress['status']> = {}

function getDifficultyClass(difficulty: Difficulty): string {
  switch (difficulty) {
    case 'Easy':
      return 'exercises-badge--easy'
    case 'Medium':
      return 'exercises-badge--medium'
    case 'Hard':
      return 'exercises-badge--hard'
  }
}

function SearchIcon() {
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
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      width="16"
      height="16"
      aria-hidden="true"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  )
}

function ArrowIcon() {
  return (
    <svg
      className="exercises-item__arrow"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      width="17"
      height="17"
    >
      <path d="M5 12h14M12 5l7 7-7 7" />
    </svg>
  )
}

export default function Exercises() {
  const { user, loading: authLoading } = useAuth()
  const [exercises, setExercises] = useState<ExerciseListItem[]>(EXERCISE_LIST)
  const [progressState, setProgressState] = useState<{
    userId: string
    completedIds: Set<string>
    conceptStatuses: Record<string, ApiConceptProgress['status']>
  } | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [difficultyFilter, setDifficultyFilter] =
    useState<DifficultyFilter>('All')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All')
  const [topicFilter, setTopicFilter] = useState('All')
  const userId = user?.id

  useEffect(() => {
    let active = true
    fetchExercises()
      .then((records) => {
        if (!active) return
        setExercises(
          records
            .map((record, index) => {
              const fallback = EXERCISE_LIST.find(
                (item) => item.id === record.id || item.title === record.title
              )
              return {
                id: record.id,
                number:
                  record.test_cases.number ?? fallback?.number ?? index + 1,
                title: record.title,
                difficulty: record.difficulty,
                tags: record.tags,
                concepts: record.concepts ?? [],
                courseId:
                  record.test_cases.courseId ??
                  fallback?.courseId ??
                  String(record.course_id),
                courseTitle: record.course_title,
                functionName: record.function_name ?? fallback?.functionName,
                description: record.description ?? fallback?.description,
                testCaseCount:
                  record.test_cases.runner?.length ??
                  record.test_cases.examples?.length ??
                  fallback?.testCaseCount,
              }
            })
            .sort((left, right) => left.number - right.number)
        )
      })
      .catch(() => {
        // The local curriculum remains usable while the optional API is offline.
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (authLoading || !userId) return
    let active = true
    fetchProgressSnapshot()
      .then((snapshot) => {
        if (!active) return
        const completedIds = new Set(
          snapshot.progress
            .filter(
              (item) =>
                item.item_type === 'exercise' && item.status === 'completed'
            )
            .map((item) => String(item.item_id))
        )
        const conceptStatuses: Record<string, ApiConceptProgress['status']> = {}
        for (const concept of snapshot.concepts) {
          conceptStatuses[concept.id] = concept.status
        }
        setProgressState({ userId, completedIds, conceptStatuses })
      })
      .catch(() => {
        // Progress is account-specific and unavailable when offline or signed out.
      })
    return () => {
      active = false
    }
  }, [authLoading, userId])

  const completedExerciseIds =
    user && progressState?.userId === user.id
      ? progressState.completedIds
      : EMPTY_SET
  const conceptStatuses =
    user && progressState?.userId === user.id
      ? progressState.conceptStatuses
      : EMPTY_CONCEPT_STATUSES

  const hasConcepts = useMemo(
    () => exercises.some((exercise) => (exercise.concepts?.length ?? 0) > 0),
    [exercises]
  )

  const topicOptions = useMemo(() => {
    if (hasConcepts) {
      const byId = new Map<string, string>()
      for (const exercise of exercises) {
        for (const concept of exercise.concepts ?? []) {
          if (!byId.has(concept.id)) byId.set(concept.id, concept.name)
        }
      }
      return Array.from(byId.entries())
        .map(([value, label]) => ({ value, label }))
        .sort((left, right) => left.label.localeCompare(right.label))
    }

    const tags = new Set<string>()
    for (const exercise of exercises) {
      for (const tag of exercise.tags) tags.add(tag)
    }
    return Array.from(tags)
      .sort((left, right) => left.localeCompare(right))
      .map((tag) => ({ value: tag, label: tag }))
  }, [exercises, hasConcepts])

  const effectiveStatusFilter: StatusFilter = user ? statusFilter : 'All'
  const effectiveTopicFilter = topicOptions.some(
    (option) => option.value === topicFilter
  )
    ? topicFilter
    : 'All'

  const {
    completedInList,
    easyCount,
    mediumCount,
    hardCount,
    easySolved,
    mediumSolved,
    hardSolved,
    totalTestCases,
    nextExercise,
  } = useMemo(() => {
    let completed = 0
    let easy = 0
    let medium = 0
    let hard = 0
    let easyDone = 0
    let mediumDone = 0
    let hardDone = 0
    let tests = 0
    let firstUnfinished: ExerciseListItem | null = null

    for (const exercise of exercises) {
      const isDone = completedExerciseIds.has(String(exercise.id))
      if (isDone) {
        completed += 1
      } else if (!firstUnfinished) {
        firstUnfinished = exercise
      }

      if (exercise.difficulty === 'Easy') {
        easy += 1
        if (isDone) easyDone += 1
      } else if (exercise.difficulty === 'Medium') {
        medium += 1
        if (isDone) mediumDone += 1
      } else if (exercise.difficulty === 'Hard') {
        hard += 1
        if (isDone) hardDone += 1
      }

      tests += exercise.testCaseCount ?? 0
    }

    return {
      completedInList: completed,
      easyCount: easy,
      mediumCount: medium,
      hardCount: hard,
      easySolved: easyDone,
      mediumSolved: mediumDone,
      hardSolved: hardDone,
      totalTestCases: tests,
      nextExercise: firstUnfinished,
    }
  }, [exercises, completedExerciseIds])

  const heroTarget = nextExercise ?? exercises[0] ?? null
  const allCompleted =
    exercises.length > 0 && completedInList === exercises.length
  const progressRatio =
    exercises.length > 0
      ? Math.min(100, Math.round((completedInList / exercises.length) * 100))
      : 0

  const filteredExercises = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return exercises.filter((exercise) => {
      if (
        difficultyFilter !== 'All' &&
        exercise.difficulty !== difficultyFilter
      ) {
        return false
      }

      const isCompleted = completedExerciseIds.has(String(exercise.id))
      if (effectiveStatusFilter === 'completed' && !isCompleted) return false
      if (effectiveStatusFilter === 'todo' && isCompleted) return false

      if (effectiveTopicFilter !== 'All') {
        const matchesTopic = hasConcepts
          ? Boolean(
              exercise.concepts?.some(
                (concept) => concept.id === effectiveTopicFilter
              )
            )
          : exercise.tags.includes(effectiveTopicFilter)
        if (!matchesTopic) return false
      }

      if (query) {
        const matchesTitle = exercise.title.toLowerCase().includes(query)
        const matchesFn = Boolean(
          exercise.functionName?.toLowerCase().includes(query)
        )
        const matchesTags = exercise.tags.some((tag) =>
          tag.toLowerCase().includes(query)
        )
        const matchesConcepts = Boolean(
          exercise.concepts?.some((concept) =>
            concept.name.toLowerCase().includes(query)
          )
        )
        if (!matchesTitle && !matchesFn && !matchesTags && !matchesConcepts) {
          return false
        }
      }

      return true
    })
  }, [
    exercises,
    completedExerciseIds,
    searchQuery,
    difficultyFilter,
    effectiveStatusFilter,
    effectiveTopicFilter,
    hasConcepts,
  ])

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    difficultyFilter !== 'All' ||
    effectiveStatusFilter !== 'All' ||
    effectiveTopicFilter !== 'All'

  const handleClearFilters = () => {
    setSearchQuery('')
    setDifficultyFilter('All')
    setStatusFilter('All')
    setTopicFilter('All')
  }

  const difficultyCounts: Record<DifficultyFilter, number> = {
    All: exercises.length,
    Easy: easyCount,
    Medium: mediumCount,
    Hard: hardCount,
  }

  const statusCounts: Record<StatusFilter, number> = {
    All: exercises.length,
    todo: Math.max(0, exercises.length - completedInList),
    completed: completedInList,
  }

  const heroTargetPadded = heroTarget
    ? String(heroTarget.number).padStart(2, '0')
    : '01'

  return (
    <main className="exercises-page" id="main-content">
      {/* Top Compact Page Header */}
      <section className="exercises-hero" aria-labelledby="exercises-page-title">
        <div className="exercises-hero__inner">
          <div className="exercises-hero__intro">
            <h1 className="exercises-hero__title" id="exercises-page-title">
              Coding exercises
            </h1>
            <p className="exercises-hero__subtitle">
              Practice Python fundamentals by implementing real functions tested
              automatically, with progressive hints when needed.
            </p>

            <p className="exercises-hero__meta">
              {exercises.length}{' '}
              {exercises.length === 1 ? 'exercise' : 'exercises'} · {easyCount}{' '}
              Easy, {mediumCount} Medium
              {hardCount > 0 ? `, ${hardCount} Hard` : ''}
              {totalTestCases > 0 ? ` · ${totalTestCases} automated tests` : ''}
            </p>
          </div>

          {heroTarget && (
            <div className="exercises-hero__card">
              {user ? (
                <>
                  <div className="exercises-hero__card-top">
                    <span className="exercises-hero__card-label">
                      Your practice
                    </span>
                    <span className="exercises-hero__card-count">
                      {completedInList} / {exercises.length} solved
                    </span>
                  </div>

                  <div
                    className="exercises-hero__progress-bar"
                    role="progressbar"
                    aria-valuenow={progressRatio}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Overall exercise completion"
                  >
                    <div
                      className={`exercises-hero__progress-fill${
                        allCompleted
                          ? ' exercises-hero__progress-fill--complete'
                          : ''
                      }`}
                      style={{ width: `${progressRatio}%` }}
                    />
                  </div>

                  <div className="exercises-hero__breakdown">
                    <span className="exercises-hero__diff-chip exercises-hero__diff-chip--easy">
                      Easy {easySolved}/{easyCount}
                    </span>
                    <span className="exercises-hero__diff-chip exercises-hero__diff-chip--medium">
                      Medium {mediumSolved}/{mediumCount}
                    </span>
                    {hardCount > 0 && (
                      <span className="exercises-hero__diff-chip exercises-hero__diff-chip--hard">
                        Hard {hardSolved}/{hardCount}
                      </span>
                    )}
                  </div>

                  <p className="exercises-hero__card-title">
                    {allCompleted
                      ? 'All practice exercises completed!'
                      : `Up next: #${heroTargetPadded}: ${heroTarget.title}`}
                  </p>

                  <Link
                    to={`/exercises/${heroTarget.id}`}
                    className="exercises-hero__cta"
                  >
                    {allCompleted
                      ? `Revisit Exercise ${heroTargetPadded}`
                      : completedInList > 0
                        ? 'Solve next exercise'
                        : `Start Exercise ${heroTargetPadded}`}{' '}
                    →
                  </Link>
                </>
              ) : (
                <>
                  <h2 className="exercises-hero__card-heading">
                    Start practicing
                  </h2>
                  <p className="exercises-hero__card-title">
                    Exercise {heroTargetPadded}: {heroTarget.title}
                  </p>
                  <p className="exercises-hero__card-note">
                    Sign in when you open an exercise to run code, save
                    submissions, and track concept mastery.
                  </p>
                  <Link
                    to={`/exercises/${heroTarget.id}`}
                    className="exercises-hero__cta"
                  >
                    Start Exercise {heroTargetPadded} →
                  </Link>
                </>
              )}
            </div>
          )}
        </div>
      </section>

      <div className="exercises-page__content">
        {/* Filter toolbar */}
        <section
          className="exercises-controls"
          aria-label="Filter exercises"
        >
          <div className="exercises-search">
            <span className="exercises-search__icon">
              <SearchIcon />
            </span>
            <input
              id="exercises-search"
              name="exercises-search"
              type="search"
              className="exercises-search__input"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={
                hasConcepts
                  ? 'Search by title, function, concept, or tag…'
                  : 'Search by title, function, or tag…'
              }
              aria-label="Search exercises"
            />
            {searchQuery.length > 0 && (
              <button
                type="button"
                className="exercises-search__clear"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
              >
                ×
              </button>
            )}
          </div>

          <div className="exercises-filters">
            <div
              className="exercises-filter-group"
              role="group"
              aria-label="Difficulty filter"
            >
              {DIFFICULTY_OPTIONS.map((difficulty) => (
                <button
                  key={difficulty}
                  type="button"
                  className={`exercises-filter-btn${
                    difficultyFilter === difficulty
                      ? ' exercises-filter-btn--active'
                      : ''
                  }`}
                  aria-pressed={difficultyFilter === difficulty}
                  onClick={() => setDifficultyFilter(difficulty)}
                >
                  <span>{difficulty}</span>
                  <span className="exercises-filter-btn__count">
                    {difficultyCounts[difficulty]}
                  </span>
                </button>
              ))}
            </div>

            {user && (
              <div
                className="exercises-filter-group"
                role="group"
                aria-label="Completion status filter"
              >
                {STATUS_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={`exercises-filter-btn${
                      effectiveStatusFilter === option.value
                        ? ' exercises-filter-btn--active'
                        : ''
                    }`}
                    aria-pressed={effectiveStatusFilter === option.value}
                    onClick={() => setStatusFilter(option.value)}
                  >
                    <span>{option.label}</span>
                    <span className="exercises-filter-btn__count">
                      {statusCounts[option.value]}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {topicOptions.length > 0 && (
              <select
                id="exercises-concept-filter"
                name="exercises-concept-filter"
                className="exercises-select"
                value={effectiveTopicFilter}
                onChange={(event) => setTopicFilter(event.target.value)}
                aria-label={
                  hasConcepts ? 'Filter by concept' : 'Filter by topic'
                }
              >
                <option value="All">
                  {hasConcepts ? 'All concepts' : 'All topics'}
                </option>
                {topicOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            )}
          </div>
        </section>

        <div className="exercises-results-bar">
          <span className="exercises-results-count">
            Showing {filteredExercises.length} of {exercises.length}{' '}
            {exercises.length === 1 ? 'exercise' : 'exercises'}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              className="exercises-clear-link"
              onClick={handleClearFilters}
            >
              Reset filters
            </button>
          )}
        </div>

        {/* Exercise list card */}
        <section className="exercises-card" aria-label="Exercise list">
          <div className="exercises-card__header">
            <h2 className="exercises-card__title">Python fundamentals</h2>
            {user && hasConcepts && (
              <span className="exercises-card__legend">
                <span className="exercises-concept-dot" aria-hidden="true" />
                Mastered concept
              </span>
            )}
          </div>

          {filteredExercises.length === 0 ? (
            <div className="exercises-empty">
              <div className="exercises-empty__icon" aria-hidden="true">
                <SearchIcon />
              </div>
              <p className="exercises-empty__title">
                No matching exercises found
              </p>
              <p className="exercises-empty__desc">
                No exercises match your current search or filter criteria.
              </p>
              <button
                type="button"
                className="exercises-empty__btn"
                onClick={handleClearFilters}
              >
                Reset filters
              </button>
            </div>
          ) : (
            <ul className="exercises-list">
              {filteredExercises.map((exercise) => {
                const paddedNumber = String(exercise.number).padStart(2, '0')
                const isCompleted = completedExerciseIds.has(
                  String(exercise.id)
                )
                const isNext =
                  Boolean(user) &&
                  nextExercise?.id === exercise.id &&
                  !isCompleted
                const hasExerciseConcepts =
                  (exercise.concepts?.length ?? 0) > 0

                const chips = hasExerciseConcepts
                  ? (exercise.concepts ?? []).map((concept) => ({
                      key: concept.id,
                      label: concept.name,
                      mastered: conceptStatuses[concept.id] === 'mastered',
                    }))
                  : exercise.tags.map((tag) => ({
                      key: tag,
                      label: tag,
                      mastered: false,
                    }))

                const visibleChips = chips.slice(0, MAX_VISIBLE_CHIPS)
                const hiddenChips = chips.slice(MAX_VISIBLE_CHIPS)

                const itemClassName = [
                  'exercises-item',
                  isCompleted ? 'exercises-item--completed' : '',
                  isNext ? 'exercises-item--next' : '',
                ]
                  .filter(Boolean)
                  .join(' ')

                return (
                  <li key={exercise.id} className="exercises-list__row">
                    <Link
                      to={`/exercises/${exercise.id}`}
                      className={itemClassName}
                      aria-label={`Exercise ${paddedNumber}: ${exercise.title}${
                        isCompleted
                          ? ', completed'
                          : isNext
                            ? ', up next'
                            : ''
                      }`}
                    >
                      <span
                        className="exercises-item__number"
                        aria-hidden="true"
                      >
                        {isCompleted ? <CheckIcon /> : paddedNumber}
                      </span>

                      <div className="exercises-item__info">
                        <div className="exercises-item__title-row">
                          <span className="exercises-item__title">
                            {exercise.title}
                          </span>
                          {isNext && (
                            <span className="exercises-status-pill exercises-status-pill--next">
                              Up next
                            </span>
                          )}
                        </div>

                        {(exercise.functionName || visibleChips.length > 0) && (
                          <div className="exercises-item__meta">
                            {exercise.functionName && (
                              <code className="exercises-item__fn">
                                {exercise.functionName}()
                              </code>
                            )}

                          {visibleChips.length > 0 && (
                            <div className="exercises-item__tags">
                              {visibleChips.map((chip) => (
                                <span
                                  key={chip.key}
                                  className={`exercises-chip${
                                    chip.mastered
                                      ? ' exercises-chip--mastered'
                                      : ''
                                  }`}
                                  title={
                                    chip.mastered
                                      ? `${chip.label} (Mastered)`
                                      : chip.label
                                  }
                                >
                                  {chip.mastered && (
                                    <span
                                      className="exercises-concept-dot"
                                      aria-hidden="true"
                                    />
                                  )}
                                  {chip.label}
                                </span>
                              ))}
                              {hiddenChips.length > 0 && (
                                <span
                                  className="exercises-chip exercises-chip--more"
                                  title={hiddenChips
                                    .map((chip) => chip.label)
                                    .join(', ')}
                                >
                                  +{hiddenChips.length}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                        )}
                      </div>

                      <div className="exercises-item__right">
                        <span
                          className={`exercises-badge ${getDifficultyClass(
                            exercise.difficulty as Difficulty
                          )}`}
                        >
                          {exercise.difficulty}
                        </span>
                        <span
                          className="exercises-item__action"
                          aria-hidden="true"
                        >
                          <ArrowIcon />
                        </span>
                      </div>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>
    </main>
  )
}
