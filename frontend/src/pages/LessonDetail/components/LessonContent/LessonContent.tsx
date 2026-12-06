import { useRef } from 'react'
import { Link } from 'react-router-dom'
import type { LessonChallengeContext, LessonDetail } from '../../../../data/lessons'
import { saveLessonChallengeProgress } from '../../../../lib/api'
import CodeBlock from './CodeBlock'
import EmbeddedChallenge from '../EmbeddedChallenge/EmbeddedChallenge'
import './LessonContent.css'

function renderInlineCode(text: string) {
  return text.split(/(`[^`]+`)/g).map((part, index) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 1) {
      return (
        <code key={index} className="lesson-content__inline-code">
          {part.slice(1, -1)}
        </code>
      )
    }
    return part.replace(/<=/g, '≤')
  })
}

interface LessonContentProps {
  lesson: LessonDetail
  personalization?: {
    adapted: boolean
    level?: 'beginner' | 'intermediate' | 'advanced'
  }
  completedChallengeIds?: string[]
  userId?: string
  onAskAIHint?: (context: LessonChallengeContext) => void
  onChallengeContextChange?: (context: LessonChallengeContext) => void
  onAllChallengesPassed?: () => Promise<boolean>
  completionStatus?: 'saving' | 'completed' | 'auth_required' | 'error'
}

export default function LessonContent({
  lesson,
  personalization,
  completedChallengeIds: previouslyCompletedChallengeIds = [],
  userId,
  onAskAIHint,
  onChallengeContextChange,
  onAllChallengesPassed,
  completionStatus,
}: LessonContentProps) {
  const completedChallengeIds = useRef(new Set(previouslyCompletedChallengeIds))
  const isSavingCompletion = useRef(false)
  const lessonCompletionSaved = useRef(false)
  const challengeIds = lesson.sections.flatMap((section) => (section.challenge ? [section.challenge.id] : []))

  const handleChallengePassed = async (challengeId: string) => {
    if (userId) await saveLessonChallengeProgress(Number(lesson.id), challengeId)
    completedChallengeIds.current.add(challengeId)
    const allChallengesPassed =
      challengeIds.length > 0 && challengeIds.every((id) => completedChallengeIds.current.has(id))
    if (!allChallengesPassed || !onAllChallengesPassed || isSavingCompletion.current || lessonCompletionSaved.current) {
      return
    }

    isSavingCompletion.current = true
    void onAllChallengesPassed()
      .then((saved) => {
        lessonCompletionSaved.current = saved
      })
      .catch(() => {
        lessonCompletionSaved.current = false
      })
      .finally(() => {
        isSavingCompletion.current = false
      })
  }

  const adaptedLevelLabel = personalization?.level
    ? personalization.level.charAt(0).toUpperCase() + personalization.level.slice(1)
    : 'Learner'

  return (
    <main className="lesson-content" id="main-content">
      {/* 1. Lesson Header */}
      <header className="lesson-content__header">
        <div className="lesson-content__breadcrumb-row">
          <span className="lesson-content__breadcrumb">
            {lesson.moduleName} · LESSON {String(lesson.lessonNumber).padStart(2, '0')}
          </span>
          <span className="lesson-content__topic">{lesson.topic}</span>
        </div>

        <h1 className="lesson-content__title">{lesson.title}</h1>
        <p className="lesson-content__desc">{renderInlineCode(lesson.description)}</p>

        <div className="lesson-content__meta-row">
          <div className="lesson-content__chips">
            <span className="lesson-content__chip">{lesson.duration}</span>
            <span className="lesson-content__chip">
              {lesson.exerciseCount} coding {lesson.exerciseCount === 1 ? 'exercise' : 'exercises'}
            </span>
            <span className="lesson-content__chip">{lesson.language}</span>
          </div>

          {personalization && (
            <span
              className={`lesson-content__chip ${
                personalization.adapted
                  ? 'lesson-content__chip--adapted'
                  : 'lesson-content__chip--muted'
              }`}
              role="status"
            >
              {personalization.adapted ? `Adapted for ${adaptedLevelLabel}` : 'Standard lesson'}
            </span>
          )}
        </div>
      </header>

      {/* 2. Lesson Sections */}
      <div className="lesson-content__sections">
        {lesson.sections.map((sec) => (
          <section key={sec.id} className="lesson-content__section">
            <div className="lesson-content__section-header">
              <span className="lesson-content__section-num">{sec.number}</span>
              <h2 className="lesson-content__section-title">{renderInlineCode(sec.title)}</h2>
            </div>

            {sec.paragraphs.map((p, idx) => (
              <p key={idx} className="lesson-content__paragraph">
                {renderInlineCode(p)}
              </p>
            ))}

            {/* Code example if present */}
            {sec.codeExample && (
              <CodeBlock
                filename={sec.codeExample.filename}
                language={sec.codeExample.language}
                code={sec.codeExample.code}
                caption={sec.codeExample.caption}
              />
            )}

            {/* Embedded coding challenge if present */}
            {sec.challenge && (
              <EmbeddedChallenge
                key={`${userId ?? 'guest'}:${lesson.id}:${sec.challenge.id}`}
                challenge={sec.challenge}
                lessonId={lesson.id}
                userId={userId}
                initiallyCompleted={previouslyCompletedChallengeIds.includes(sec.challenge.id)}
                onAskAIHint={onAskAIHint}
                onContextChange={onChallengeContextChange}
                onPassed={handleChallengePassed}
              />
            )}

            {/* Takeaway card if present */}
            {sec.takeaway && (
              <div className="lesson-content__takeaway-card">
                <span className="lesson-content__takeaway-label">
                  {sec.takeaway.label}
                </span>
                <p className="lesson-content__takeaway-text">
                  {renderInlineCode(sec.takeaway.text)}
                </p>
              </div>
            )}
          </section>
        ))}
      </div>

      {/* 3. Lesson Bottom Navigation */}
      <footer className="lesson-content__footer">
        <div className="lesson-content__footer-top">
          {completionStatus ? (
            <span
              className={`lesson-content__completion-status lesson-content__completion-status--${completionStatus}`}
              role="status"
            >
              {completionStatus === 'saving'
                ? 'All Code challenges passed. Saving lesson progress…'
                : completionStatus === 'completed'
                  ? 'Lesson completed.'
                  : completionStatus === 'auth_required'
                    ? 'All Code challenges passed. Sign in to save lesson progress, then run a passed challenge again.'
                    : 'All Code challenges passed, but progress could not be saved. Run a passed challenge again to retry.'}
            </span>
          ) : (
            <span />
          )}

          <span className="lesson-content__footer-hint">
            {lesson.nextLesson ? `Up next: ${lesson.nextLesson.title}` : 'You have reached the end of this module.'}
          </span>
        </div>

        <div className="lesson-content__nav-row">
          {lesson.prevLesson ? (
            <Link to={`/lessons/${lesson.prevLesson.id}`} className="lesson-content__prev-link">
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
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
              <span>{lesson.prevLesson.title}</span>
            </Link>
          ) : (
            <div />
          )}

          {lesson.nextLesson ? (
            <Link to={`/lessons/${lesson.nextLesson.id}`} className="lesson-content__continue-btn">
              <span>Continue lesson</span>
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
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </Link>
          ) : (
            <Link to="/learning" className="lesson-content__continue-btn">
              <span>Finish module</span>
            </Link>
          )}
        </div>
      </footer>
    </main>
  )
}
