import { Link } from 'react-router-dom'
import type { Course, Lesson } from '../../data/courses'
import LessonRow from '../LessonRow/LessonRow'
import './CourseCard.css'

interface CourseCardProps {
  course: Course
  totalLessonCount?: number
  nextLessonId?: number | string
  nextLessonNumber?: number
}

interface ModuleGroup {
  key: string
  number?: string
  title?: string
  lessons: Lesson[]
}

function formatModuleTitle(raw?: string): string | undefined {
  if (!raw) return undefined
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

function groupLessonsByModule(lessons: Lesson[]): ModuleGroup[] {
  const groups = new Map<string, ModuleGroup>()

  for (const lesson of lessons) {
    const key = lesson.moduleName
      ? `${lesson.moduleNumber ?? ''}::${lesson.moduleName}`
      : '__ungrouped__'
    let existing = groups.get(key)
    if (!existing) {
      existing = {
        key,
        number: lesson.moduleNumber,
        title: formatModuleTitle(lesson.moduleName),
        lessons: [],
      }
      groups.set(key, existing)
    }
    existing.lessons.push(lesson)
  }

  return Array.from(groups.values())
}

export default function CourseCard({
  course,
  totalLessonCount,
  nextLessonId,
  nextLessonNumber,
}: CourseCardProps) {
  const courseTotal = totalLessonCount ?? course.lessonCount
  const hasProgress = course.completedLessonCount !== undefined
  const completedCount = course.completedLessonCount ?? 0
  const isCompleted = courseTotal > 0 && completedCount === courseTotal
  const progressPercent =
    hasProgress && courseTotal > 0
      ? Math.min(100, Math.round((completedCount / courseTotal) * 100))
      : 0

  const visibleLessonsCount = course.lessons.length
  const totalChecks = course.lessons.reduce(
    (sum, lesson) => sum + (lesson.exerciseCount ?? 0),
    0
  )
  const totalMinutes = course.lessons.reduce(
    (sum, lesson) => sum + parseMinutes(lesson.duration),
    0
  )
  const totalTimeLabel = formatTotalMinutes(totalMinutes)
  const moduleGroups = groupLessonsByModule(course.lessons)

  const paddedNextNumber =
    nextLessonNumber !== undefined
      ? String(nextLessonNumber).padStart(2, '0')
      : ''

  return (
    <article className="course-card" aria-labelledby={`course-${course.id}-title`}>
      {/* Header */}
      <div className="course-card__header">
        <div className="course-card__header-main">
          <div className="course-card__title-row">
            <h2 className="course-card__title" id={`course-${course.id}-title`}>
              {course.title}
            </h2>
            {isCompleted ? (
              <span className="course-card__completed">Course completed</span>
            ) : course.paceLabel ? (
              <span className="course-card__pace">{course.paceLabel}</span>
            ) : null}
          </div>

          <div className="course-card__stats">
            <span>
              {visibleLessonsCount}{' '}
              {visibleLessonsCount === 1 ? 'lesson' : 'lessons'}
            </span>
            {totalChecks > 0 && (
              <>
                <span className="course-card__meta-dot" aria-hidden="true">·</span>
                <span>{totalChecks} interactive checks</span>
              </>
            )}
            {totalTimeLabel && (
              <>
                <span className="course-card__meta-dot" aria-hidden="true">·</span>
                <span>{totalTimeLabel}</span>
              </>
            )}
          </div>
        </div>

        {hasProgress && (
          <div className="course-card__progress-wrap">
            <div className="course-card__progress-top">
              <span className="course-card__progress-text">
                {completedCount} / {courseTotal} lessons
              </span>
              <span className="course-card__progress-pct">{progressPercent}%</span>
            </div>
            <div
              className="course-card__progress-bar"
              role="progressbar"
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${course.title} completion`}
            >
              <div
                className={`course-card__progress-fill${
                  isCompleted ? ' course-card__progress-fill--complete' : ''
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Modules & Lesson list */}
      <div className="course-card__modules">
        {moduleGroups.map((group) => {
          const moduleCompletedCount = group.lessons.filter(
            (lesson) => lesson.completed
          ).length
          const paddedModNum = group.number
            ? String(group.number).padStart(2, '0')
            : null

          return (
            <section
              key={group.key}
              className="course-card__module"
              aria-label={group.title ? `Module: ${group.title}` : course.title}
            >
              {group.title && (
                <div className="course-card__module-header">
                  <div className="course-card__module-left">
                    {paddedModNum && (
                      <span className="course-card__module-pill">
                        Module {paddedModNum}
                      </span>
                    )}
                    <h3 className="course-card__module-heading">{group.title}</h3>
                  </div>
                  <span className="course-card__module-meta">
                    {hasProgress
                      ? `${moduleCompletedCount} / ${group.lessons.length} done`
                      : `${group.lessons.length} ${
                          group.lessons.length === 1 ? 'lesson' : 'lessons'
                        }`}
                  </span>
                </div>
              )}

              <ul
                className="course-card__lessons"
                aria-label={
                  group.title
                    ? `Lessons in ${group.title}`
                    : `Lessons in ${course.title}`
                }
              >
                {group.lessons.map((lesson) => (
                  <LessonRow key={lesson.id} lesson={lesson} />
                ))}
              </ul>
            </section>
          )
        })}
      </div>

      {/* Footer */}
      <div className="course-card__footer">
        {nextLessonId !== undefined ? (
          <>
            <p className="course-card__footer-hint">
              Complete each lesson&apos;s inline coding checks to track your progress.
            </p>
            <Link
              to={`/lessons/${nextLessonId}`}
              className="course-card__footer-cta"
            >
              Continue Lesson {paddedNextNumber} →
            </Link>
          </>
        ) : (
          <>
            <p className="course-card__footer-hint">
              New to Python? Begin with lesson 01 and work your way down.
            </p>
            <span className="course-card__footer-label">Self-paced track</span>
          </>
        )}
      </div>
    </article>
  )
}
