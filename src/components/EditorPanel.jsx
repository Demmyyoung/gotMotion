import { useCallback, useRef, useState } from 'react'
import Editor from '@monaco-editor/react'
import { parse } from '../engine/parser.js'

/**
 * EditorPanel
 * Left panel — hosts the Monaco code editor in JavaScript mode.
 * On every content change (debounced 150ms), it runs the DSL parser,
 * displays errors/warnings in-app, and notifies parent via onParseResult.
 */

const DEFAULT_CODE = `// ─── Motion Editor DSL ───────────────────────
// Describe your scene below.

scene({ duration: 2.4, background: "#16213E" })

text("Genie")
  .font("Plus Jakarta Sans", 64)
  .color("#FF6B35")
  .position(0, -50)
  .animate("fadeUp", { delay: 0.2, duration: 0.9, ease: "expo.out" })

shape("pill")
  .fill("#FF6B35")
  .size(180, 56)
  .position(0, 50)
  .glow("#FF6B35", 0.5)
  .animate("scaleIn", { delay: 0.5, duration: 0.8, ease: "back.out(1.7)" })
  .loop("pulse", { delay: 1.3 })

text("Motion Editor")
  .font("Inter", 18)
  .color("rgba(255, 255, 255, 0.5)")
  .animate("fadeUp", { delay: 0.8, duration: 0.7, ease: "power2.out" })

// Camera — subtle cinematic zoom
camera()
  .animate("zoom", { to: 1.08, delay: 0.3, duration: 2, ease: "power2.inOut" })
`

function EditorPanel({ onParseResult, theme }) {
  const debounceRef = useRef(null)
  const [diagnostics, setDiagnostics] = useState({ errors: [], warnings: [] })
  const [isPanelCollapsed, setIsPanelCollapsed] = useState(false)

  /**
   * Called by Monaco every time the editor content changes.
   * Debounced at 150ms for instant preview updates while typing.
   */
  const handleChange = useCallback(
    (value) => {
      clearTimeout(debounceRef.current)
      debounceRef.current = setTimeout(() => {
        const { result, errors, warnings } = parse(value)

        // Update diagnostics state for in-app display
        setDiagnostics({ errors, warnings })

        // Also keep console output for devs
        if (errors.length > 0 || warnings.length > 0) {
          console.group('%c🎬 Motion Editor — Parse Diagnostics', 'color: #FF6B35; font-weight: bold')
          errors.forEach((e) => console.error('❌', e))
          warnings.forEach((w) => console.warn('⚠️', w))
          console.groupEnd()
        }

        // Auto-expand panel when new errors arrive
        if (errors.length > 0) {
          setIsPanelCollapsed(false)
        }

        if (onParseResult) {
          onParseResult(result)
        }
      }, 150)
    },
    [onParseResult]
  )

  const hasIssues = diagnostics.errors.length > 0 || diagnostics.warnings.length > 0
  const errorCount = diagnostics.errors.length
  const warningCount = diagnostics.warnings.length

  return (
    <div id="editor-panel" style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Monaco Editor — takes all available space */}
      <div style={{ flex: 1, minHeight: 0 }}>
        <Editor
          height="100%"
          defaultLanguage="javascript"
          defaultValue={DEFAULT_CODE}
          theme={theme.monacoTheme || 'vs'}
          onChange={handleChange}
          onMount={() => {
            // Parse initial default code on mount
            const { result, errors, warnings } = parse(DEFAULT_CODE)
            setDiagnostics({ errors, warnings })
            if (onParseResult) {
              onParseResult(result)
            }
          }}
          options={{
            minimap: { enabled: false },
            fontSize: 14,
            wordWrap: 'on',
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 2,
            padding: { top: 16 },
          }}
        />
      </div>

      {/* ═══ Diagnostics Panel ═══ */}
      {hasIssues && (
        <div
          id="diagnostics-panel"
          style={{
            flexShrink: 0,
            backgroundColor: theme.bgSurface,
            borderTop: `1px solid ${errorCount > 0 ? 'rgba(186, 26, 26, 0.4)' : 'rgba(254, 106, 52, 0.4)'}`,
            fontFamily: '"JetBrains Mono", monospace',
            fontSize: '12px',
            overflow: 'hidden',
            transition: 'max-height 0.2s ease',
          }}
        >
          {/* Header bar — always visible, clickable to collapse/expand */}
          <button
            onClick={() => setIsPanelCollapsed((prev) => !prev)}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '6px 12px',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: theme.textSecondary,
              fontFamily: '"Plus Jakarta Sans", sans-serif',
              fontSize: '11px',
              fontWeight: 600,
              textAlign: 'left',
              userSelect: 'none',
            }}
          >
            {/* Chevron */}
            <span
              className="material-symbols-outlined"
              style={{
                fontSize: '14px',
                transition: 'transform 0.15s',
                transform: isPanelCollapsed ? 'rotate(-90deg)' : 'rotate(0deg)',
                opacity: 0.6,
              }}
            >
              expand_more
            </span>

            <span>Problems</span>

            {/* Error count badge */}
            {errorCount > 0 && (
              <span
                style={{
                  backgroundColor: 'rgba(239, 68, 68, 0.2)',
                  color: '#f87171',
                  padding: '1px 6px',
                  borderRadius: '8px',
                  fontSize: '10px',
                  fontWeight: 700,
                }}
              >
                {errorCount}
              </span>
            )}

            {/* Warning count badge */}
            {warningCount > 0 && (
              <span
                style={{
                  backgroundColor: 'rgba(245, 158, 11, 0.15)',
                  color: '#fbbf24',
                  padding: '1px 6px',
                  borderRadius: '8px',
                  fontSize: '10px',
                  fontWeight: 700,
                }}
              >
                {warningCount}
              </span>
            )}

            {/* Spacer */}
            <span style={{ flex: 1 }} />

            {/* Clear button */}
            <span
              className="material-symbols-outlined"
              onClick={(e) => {
                e.stopPropagation()
                setDiagnostics({ errors: [], warnings: [] })
              }}
              title="Dismiss"
              style={{
                fontSize: '14px',
                opacity: 0.4,
                cursor: 'pointer',
                transition: 'opacity 0.15s',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.opacity = '0.8')}
              onMouseLeave={(e) => (e.currentTarget.style.opacity = '0.4')}
            >
              close
            </span>
          </button>

          {/* Diagnostics list — collapsible */}
          {!isPanelCollapsed && (
            <div
              style={{
                maxHeight: '140px',
                overflowY: 'auto',
                padding: '0 12px 8px 12px',
              }}
            >
              {/* Errors */}
              {diagnostics.errors.map((err, i) => (
                <div
                  key={`err-${i}`}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '8px',
                    padding: '4px 0',
                    color: '#ba1a1a', // Tactile Modernism error color
                    lineHeight: 1.4,
                  }}
                >
                  <span
                    className="material-symbols-outlined"
                    style={{ fontSize: '14px', marginTop: '1px', flexShrink: 0 }}
                  >
                    error
                  </span>
                  <span style={{ wordBreak: 'break-word' }}>{err}</span>
                </div>
              ))}

              {/* Warnings */}
              {diagnostics.warnings.map((warn, i) => (
                <div
                  key={`warn-${i}`}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '8px',
                    padding: '4px 0',
                    color: theme.accentSecondary,
                    lineHeight: 1.4,
                  }}
                >
                  <span
                    className="material-symbols-outlined"
                    style={{ fontSize: '14px', marginTop: '1px', flexShrink: 0 }}
                  >
                    warning
                  </span>
                  <span style={{ wordBreak: 'break-word' }}>{warn}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default EditorPanel
