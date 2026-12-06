import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth'
import CourseCard from '../../components/CourseCard/CourseCard'
import type { Course, Lesson } from '../../data/courses'
import { fetchCourseLessons, fetchCourses, fetchProgress } from '../../lib/api'
import { parseLessonDetail } from '../../lib/lessonContent'
import './Learning.css'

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

function formatModuleLabel(raw?: string): string {
  if (!raw) return ''
  return raw
    .trim()
    .toLowerCase()
    .replace(/\b[a-z]/g, (ch) => ch.toUpperCase())
}

function parseMinutes(duration?: string): number {
  if (!duration) return 0
  const match = duration.match(/(\d+)/)
  return match ? Number(match[1]) : 0
}

function formatTotalMinutes(totalMinutes: number): string {
  if (totalMinutes <= 0) return ''
  const hours = Math.floor(totalMinutes / 60)
  const mins = totalMinutes % 60
  if (hours === 0) return `~${mins} min`
  return mins > 0 ? `~${hours}h ${mins}m` : `~${hours}h`
}

interface FilterOption {
  id: string
  label: string
  count: number
}

interface CourseWithMeta {
  course: Course
  totalLessonCount: number
  nextLesson: Lesson | null
}

export default function Learning() {
  const { user, loading: authLoading } = useAuth()
  const [courses, setCourses] = useState<Course[] | null>(null)
  const [error, setError] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [activeFilter, setActiveFilter] = useState('all')
  const [reloadNonce, setReloadNonce] = useState(0)
  const userId = user?.id

  useEffect(() => {
    if (authLoading) return
    let active = true

    async function loadCurriculum() {
      try {
        const [records, progress] = await Promise.all([
          fetchCourses(),
          userId ? fetchProgress().catch(() => null) : Promise.resolve(null),
        ])

        const lessonStatusMap = new Map<string, 'completed' | 'in_progress' | 'not_started'>()
        for (const item of progress ?? []) {
          if (item.item_type === 'lesson') {
            lessonStatusMap.set(String(item.item_id), item.status)
          }
        }

        const coursesFromDatabase = await Promise.all(
          records.map(async (course) => {
            const rawLessons = await fetchCourseLessons(course.id)
            const sortedLessons = [...rawLessons].sort(
              (a, b) => a.order_index - b.order_index
            )

            const mappedLessons: Lesson[] = sortedLessons.map((lesson, idx) => {
              const detail = parseLessonDetail(lesson.content_markdown, lesson.id)
              const progressStatus =
                lessonStatusMap.get(String(lesson.id)) ?? 'not_started'
              const isCompleted = progressStatus === 'completed'

              return {
                id: lesson.id,
                number: detail?.lessonNumber ?? idx + 1,
                title: detail?.topic ?? lesson.title,
                description: detail?.description ?? '',
                completed: isCompleted,
                status: progressStatus,
                moduleNumber: detail?.moduleNumber,
                moduleName: detail?.moduleName,
                duration: detail?.duration,
                exerciseCount: detail?.exerciseCount,
              }
            })

            if (progress !== null) {
              const nextIndex = mappedLessons.findIndex((item) => !item.completed)
              if (nextIndex !== -1) {
                mappedLessons[nextIndex] = {
                  ...mappedLessons[nextIndex],
                  isNext: true,
                }
              }
            }

            return {
              id: course.id,
              title: course.title,
              lessonCount: mappedLessons.length,
              completedLessonCount:
                progress === null
                  ? undefined
                  : mappedLessons.filter((lesson) => lesson.completed).length,
              paceLabel: course.order_index === 1 ? course.description : undefined,
              lessons: mappedLessons,
            }
          })
        )

        if (active) {
          setError(false)
          setCourses(coursesFromDatabase)
        }
      } catch {
        if (active) setError(true)
      }
    }

    void loadCurriculum()
    return () => {
      active = false
    }
  }, [authLoading, userId, reloadNonce])

  const allLessons = courses ? courses.flatMap((c) => c.lessons) : []
  const totalLessons = courses
    ? courses.reduce((sum, c) => sum + c.lessonCount, 0)
    : 0
  const totalCompleted = allLessons.filter((l) => l.completed).length
  const totalChecks = allLessons.reduce(
    (sum, l) => sum + (l.exerciseCount ?? 0),
    0
  )
  const totalMinutes = allLessons.reduce(
    (sum, l) => sum + parseMinutes(l.duration),
    0
  )
  const totalTimeLabel = formatTotalMinutes(totalMinutes)

  const firstUnfinished = allLessons.find((l) => !l.completed) ?? null
  const heroTargetLesson = firstUnfinished ?? allLessons[0] ?? null
  const allCompleted = totalLessons > 0 && totalCompleted === totalLessons
  const progressPct =
    totalLessons > 0 ? Math.round((totalCompleted / totalLessons) * 100) : 0

  const heroTargetPadded = heroTargetLesson?.number
    ? String(heroTargetLesson.number).padStart(2, '0')
    : '01'

  let filterOptions: FilterOption[] = []
  if (courses && courses.length > 0) {
    if (user) {
      filterOptions = [
        { id: 'all', label: 'All', count: totalLessons },
        {
          id: 'remaining',
          label: 'Remaining',
          count: Math.max(0, totalLessons - totalCompleted),
        },
        { id: 'completed', label: 'Completed', count: totalCompleted },
      ]
    } else {
      const moduleCounts = new Map<string, { label: string; count: number }>()
      for (const lesson of allLessons) {
        const formatted = formatModuleLabel(lesson.moduleName)
        if (!formatted) continue
        const key = formatted.toLowerCase()
        const existing = moduleCounts.get(key)
        if (existing) {
          existing.count += 1
        } else {
          moduleCounts.set(key, { label: formatted, count: 1 })
        }
      }
      filterOptions = [
        { id: 'all', label: 'All', count: totalLessons },
        ...Array.from(moduleCounts.entries()).map(([id, info]) => ({
          id: `module:${id}`,
          label: info.label,
          count: info.count,
        })),
      ]
    }
  }

  const validFilterIds = new Set(filterOptions.map((opt) => opt.id))
  const effectiveFilter = validFilterIds.has(activeFilter) ? activeFilter : 'all'
  const normalizedQuery = searchQuery.trim().toLowerCase()

  const filteredCourses: CourseWithMeta[] = courses
    ? courses
        .map((course) => {
          const courseNextLesson =
            course.lessons.find((lesson) => !lesson.completed) ?? null

          const matchingLessons = course.lessons.filter((lesson) => {
            if (effectiveFilter === 'remaining' && lesson.completed) {
              return false
            }
            if (effectiveFilter === 'completed' && !lesson.completed) {
              return false
            }
            if (effectiveFilter.startsWith('module:')) {
              const targetModule = effectiveFilter.slice('module:'.length)
              const lessonModule = formatModuleLabel(lesson.moduleName).toLowerCase()
              if (lessonModule !== targetModule) return false
            }

            if (normalizedQuery) {
              const haystack = `${lesson.title} ${lesson.description} ${
                lesson.moduleName ?? ''
              }`.toLowerCase()
              if (!haystack.includes(normalizedQuery)) {
                return false
              }
            }

            return true
          })

          return {
            course: {
              ...course,
              lessons: matchingLessons,
            },
            totalLessonCount: course.lessonCount,
            nextLesson: courseNextLesson,
          }
        })
        .filter((item) => item.course.lessons.length > 0)
    : []

  const hasActiveFilterOrSearch =
    normalizedQuery.length > 0 || effectiveFilter !== 'all'

  function handleRetry() {
    setError(false)
    setCourses(null)
    setReloadNonce((n) => n + 1)
  }

  return (
    <main className="learning-page" id="main-content">
      {/* Top Compact Page Header */}
      <section className="learning-hero" aria-labelledby="learning-page-title">
        <div className="learning-hero__inner">
          <div className="learning-hero__intro">
            <h1 className="learning-page__title" id="learning-page-title">
              Python lessons
            </h1>
            <p className="learning-page__subtitle">
              From syntax basics to functions and recursion, with runnable
              examples and inline checks.
            </p>

            {courses !== null && courses.length > 0 && (
              <p className="learning-hero__meta">
                {totalLessons} {totalLessons === 1 ? 'lesson' : 'lessons'}
                {totalChecks > 0 ? ` · ${totalChecks} coding checks` : ''}
                {totalTimeLabel ? ` · ${totalTimeLabel} total` : ''}
              </p>
            )}
          </div>

          {courses !== null && heroTargetLesson && (
            <div className="learning-hero__card">
              {user ? (
                <>
                  <div className="learning-hero__card-top">
                    <span className="learning-hero__card-label">
                      Your progress
                    </span>
                    <span className="learning-hero__card-count">
                      {totalCompleted} / {totalLessons} lessons
                    </span>
                  </div>

                  <div
                    className="learning-hero__progress-bar"
                    role="progressbar"
                    aria-valuenow={progressPct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Overall lesson progress"
                  >
                    <div
                      className={`learning-hero__progress-fill${
                        allCompleted ? ' learning-hero__progress-fill--complete' : ''
                      }`}
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>

                  <p className="learning-hero__card-title">
                    {allCompleted
                      ? 'All curriculum lessons completed'
                      : `Up next: Lesson ${heroTargetPadded}: ${heroTargetLesson.title}`}
                  </p>

                  <Link
                    to={`/lessons/${heroTargetLesson.id}`}
                    className="learning-hero__cta"
                  >
                    {allCompleted
                      ? `Review Lesson ${heroTargetPadded}`
                      : totalCompleted > 0
                        ? `Continue Lesson ${heroTargetPadded}`
                        : `Start Lesson ${heroTargetPadded}`}{' '}
                    →
                  </Link>
                </>
              ) : (
                <>
                  <h2 className="learning-hero__card-heading">
                    Start your Python track
                  </h2>
                  <p className="learning-hero__card-title">
                    Lesson {heroTargetPadded}: {heroTargetLesson.title}
                  </p>
                  <p className="learning-hero__card-note">
                    Sign in when you open a lesson to save progress and get
                    guided hints.
                  </p>
                  <Link
                    to={`/lessons/${heroTargetLesson.id}`}
                    className="learning-hero__cta"
                  >
                    Start Lesson {heroTargetPadded} →
                  </Link>
                </>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Main Curriculum Area */}
      <div className="learning-page__content">
        {/* Search & Filter Toolbar */}
        {courses !== null && courses.length > 0 && (
          <div className="learning-controls">
            <div className="learning-search">
              <span className="learning-search__icon">
                <SearchIcon />
              </span>
              <input
                id="learning-search"
                name="learning-search"
                type="search"
                className="learning-search__input"
                placeholder="Search lessons by topic or module…"
                aria-label="Search lessons"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
              {searchQuery.length > 0 && (
                <button
                  type="button"
                  className="learning-search__clear"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery('')}
                >
                  ×
                </button>
              )}
            </div>

            {filterOptions.length > 1 && (
              <div
                className="learning-filters"
                role="group"
                aria-label="Filter lessons"
              >
                {filterOptions.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    className={`learning-filter-btn${
                      effectiveFilter === option.id
                        ? ' learning-filter-btn--active'
                        : ''
                    }`}
                    aria-pressed={effectiveFilter === option.id}
                    onClick={() => setActiveFilter(option.id)}
                  >
                    <span>{option.label}</span>
                    <span className="learning-filter-btn__count">
                      {option.count}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Courses / States */}
        <div className="learning-page__courses">
          {courses === null && !error && (
            <div className="learning-skeleton" role="status" aria-live="polite">
              <span className="sr-only">Loading courses…</span>
              <div className="learning-skeleton__header">
                <div className="learning-skeleton__bar learning-skeleton__bar--title" />
                <div className="learning-skeleton__bar learning-skeleton__bar--meta" />
              </div>
              {[1, 2, 3, 4].map((row) => (
                <div key={row} className="learning-skeleton__row">
                  <div className="learning-skeleton__badge" />
                  <div className="learning-skeleton__lines">
                    <div className="learning-skeleton__bar learning-skeleton__bar--row-title" />
                    <div className="learning-skeleton__bar learning-skeleton__bar--row-desc" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {error && (
            <div className="learning-state-card" role="alert">
              <p className="learning-state-card__title">
                Could not load courses right now
              </p>
              <p className="learning-state-card__desc">
                Please check your connection and try loading the curriculum again.
              </p>
              <button
                type="button"
                className="learning-state-card__btn"
                onClick={handleRetry}
              >
                Try again
              </button>
            </div>
          )}

          {courses !== null && courses.length === 0 && !error && (
            <div className="learning-state-card">
              <p className="learning-state-card__title">
                No courses are available yet
              </p>
              <p className="learning-state-card__desc">
                Check back soon for new Python learning tracks.
              </p>
            </div>
          )}

          {courses !== null &&
            courses.length > 0 &&
            filteredCourses.length === 0 &&
            hasActiveFilterOrSearch && (
              <div className="learning-state-card">
                <p className="learning-state-card__title">
                  No matching lessons found
                </p>
                <p className="learning-state-card__desc">
                  No lessons match your current search or filter criteria.
                </p>
                <button
                  type="button"
                  className="learning-state-card__btn"
                  onClick={() => {
                    setSearchQuery('')
                    setActiveFilter('all')
                  }}
                >
                  Reset filters
                </button>
              </div>
            )}

          {filteredCourses.map(({ course, totalLessonCount, nextLesson }) => (
            <CourseCard
              key={course.id}
              course={course}
              totalLessonCount={totalLessonCount}
              nextLessonId={user ? nextLesson?.id : undefined}
              nextLessonNumber={user ? nextLesson?.number : undefined}
            />
          ))}
        </div>
      </div>
    </main>
  )
}
