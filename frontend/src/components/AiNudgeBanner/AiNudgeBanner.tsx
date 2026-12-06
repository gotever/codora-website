import { Link } from 'react-router-dom'
import './AiNudgeBanner.css'

// Icon: chat bubble
function ChatIcon() {
  return (
    <svg className="ai-nudge__btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" width="16" height="16">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  )
}

interface AiNudgeBannerProps {
  to?: string
}

export default function AiNudgeBanner({ to = '/learning' }: AiNudgeBannerProps) {
  return (
    <aside className="ai-nudge" aria-label="Tutor help">
      <div className="ai-nudge__text">
        <p className="ai-nudge__title">Stuck on a concept or error message?</p>
        <p className="ai-nudge__subtitle">
          Open the tutor inside any lesson or exercise for a step-by-step explanation or a small hint.
        </p>
      </div>

      <Link to={to} className="ai-nudge__btn" id="btn-figure-it-out">
        <ChatIcon />
        <span>Open lessons</span>
      </Link>
    </aside>
  )
}
