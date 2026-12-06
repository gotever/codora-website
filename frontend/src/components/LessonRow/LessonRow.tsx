import { Link } from 'react-router-dom'
import type { Lesson } from '../../data/courses'
import './LessonRow.css'

interface LessonRowProps {
  lesson: Lesson
}

function ArrowIcon() {
  return (
    <svg
      className="lesson-row__arrow"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14M12 5l7 7-7 7" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg
      className="lesson-row__check-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  )
}

function ClockIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      width="13"
      height="13"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  )
}

function CheckCodeIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      width="13"
      height="13"
      aria-hidden="true"
    >
      <polyline points="9 11 12 14 22 4" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </svg>
  )
}

export default function LessonRow({ lesson }: LessonRowProps) {
  const lessonNumber = lesson.number ?? Number(lesson.id)
  const padded = Number.isFinite(lessonNumber)
    ? String(lessonNumber).padStart(2, '0')
    : String(lesson.id)

  const isCompleted = Boolean(lesson.completed)
  const isNext = Boolean(lesson.isNext) && !isCompleted
  const isInProgress = lesson.status === 'in_progress' && !isCompleted

  const rowClassName = [
    'lesson-row',
    isCompleted ? 'lesson-row--completed' : '',
    isNext ? 'lesson-row--next' : '',
    isInProgress ? 'lesson-row--in-progress' : '',
  ]
    .filter(Boolean)
    .join(' ')

  const ariaStatus = isCompleted
    ? ', completed'
    : isNext
      ? ', up next'
      : isInProgress
        ? ', in progress'
        : ''

  const hasDuration = Boolean(lesson.duration)
  const hasChecks =
    typeof lesson.exerciseCount === 'number' && lesson.exerciseCount > 0

  return (
    <li className="lesson-row-item">
      <Link
        to={`/lessons/${lesson.id}`}
        className={rowClassName}
        aria-label={`Lesson ${padded}: ${lesson.title}${ariaStatus}`}
      >
        <span className="lesson-row__number" aria-hidden="true">
          {isCompleted ? <CheckIcon /> : padded}
        </span>

        <div className="lesson-row__content">
          <div className="lesson-row__title-row">
            <p className="lesson-row__title">{lesson.title}</p>
            {isNext && (
              <span className="lesson-row__badge lesson-row__badge--next">
                Up next
              </span>
            )}
            {isInProgress && !isNext && (
              <span className="lesson-row__badge lesson-row__badge--progress">
                In progress
              </span>
            )}
          </div>

          {lesson.description && (
            <p className="lesson-row__description">{lesson.description}</p>
          )}

          {(hasDuration || hasChecks) && (
            <div className="lesson-row__meta">
              {hasDuration && (
                <span className="lesson-row__meta-item">
                  <ClockIcon />
                  <span>{lesson.duration}</span>
                </span>
              )}
              {hasDuration && hasChecks && (
                <span className="lesson-row__meta-dot" aria-hidden="true">
                  ·
                </span>
              )}
              {hasChecks && (
                <span className="lesson-row__meta-item">
                  <CheckCodeIcon />
                  <span>
                    {lesson.exerciseCount}{' '}
                    {lesson.exerciseCount === 1 ? 'check' : 'checks'}
                  </span>
                </span>
              )}
            </div>
          )}
        </div>

        <span className="lesson-row__action" aria-hidden="true">
          <ArrowIcon />
        </span>
      </Link>
    </li>
  )
}
