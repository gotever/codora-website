import { useEffect, useMemo, useRef, useState } from 'react'
import { highlightPythonDark } from '../../utils/highlight'
import './CodeBlock.css'

interface CodeBlockProps {
  filename?: string
  language?: string
  code: string
  caption?: string
}

export default function CodeBlock({
  filename = 'main.py',
  language = 'Python',
  code,
  caption,
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false)
  const resetTimerRef = useRef<number | undefined>(undefined)

  const lines = useMemo(() => code.split('\n'), [code])
  const highlighted = useMemo(() => highlightPythonDark(code), [code])

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== undefined) {
        window.clearTimeout(resetTimerRef.current)
      }
    }
  }, [])

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      if (resetTimerRef.current !== undefined) {
        window.clearTimeout(resetTimerRef.current)
      }
      resetTimerRef.current = window.setTimeout(() => {
        setCopied(false)
      }, 1800)
    } catch {
      // Clipboard API may be unavailable in restricted contexts.
    }
  }

  return (
    <div className="code-block-wrapper">
      <div className="code-block" role="region" aria-label={`Code example: ${filename}`}>
        {/* Header bar */}
        <div className="code-block__header">
          <span className="code-block__filename">{filename}</span>
          <div className="code-block__header-right">
            <span className="code-block__language">{language}</span>
            <button
              type="button"
              className={`code-block__copy-btn ${copied ? 'code-block__copy-btn--copied' : ''}`}
              onClick={handleCopy}
              aria-label={`Copy ${filename} code`}
            >
              {copied ? (
                <>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    width="12"
                    height="12"
                    aria-hidden="true"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    width="12"
                    height="12"
                    aria-hidden="true"
                  >
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Content area: gutter with line numbers and code text */}
        <div className="code-block__body">
          <div className="code-block__gutter" aria-hidden="true">
            {lines.map((_, i) => (
              <span key={i} className="code-block__line-num">
                {i + 1}
              </span>
            ))}
          </div>
          <pre
            className="code-block__pre"
            dangerouslySetInnerHTML={{ __html: highlighted }}
          />
        </div>
      </div>

      {caption && <p className="code-block__caption">{caption}</p>}
    </div>
  )
}
