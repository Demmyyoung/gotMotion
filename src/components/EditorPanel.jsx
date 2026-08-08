import { useCallback, useRef, useEffect } from 'react'
import Editor from '@monaco-editor/react'
import { parse } from '../engine/parser.js'

/**
 * EditorPanel
 * Left panel — hosts the Monaco code editor in JavaScript mode.
 * On every content change (debounced 150ms), it runs the DSL parser,
 * logs output, and notifies parent via onParseResult.
 */

const DEFAULT_CODE = `// ─── Motion Editor DSL ───────────────────────
// Describe your scene below.

scene({ duration: 2.4, background: "#16213E" })

text("Genie")
  .font("Plus Jakarta Sans", 64)
  .color("#FF6B35")
  .animate("fadeUp", { delay: 0.2, duration: 0.9, ease: "expo.out" })

shape("pill")
  .fill("#FF6B35")
  .size(180, 56)
  .glow("#FF6B35", 0.5)
  .animate("scaleIn", { delay: 0.5, duration: 0.7, ease: "back.out(1.7)" })
  .loop("pulse", { duration: 2 })

text("Motion Editor")
  .font("Inter", 18)
  .color("rgba(255, 255, 255, 0.5)")
  .animate("fadeUp", { delay: 0.8, duration: 0.7, ease: "power2.out" })
`

function EditorPanel({ onParseResult }) {
  const debounceRef = useRef(null)

  /**
   * Called by Monaco every time the editor content changes.
   * Debounced at 150ms for instant preview updates while typing.
   */
  const handleChange = useCallback(
    (value) => {
      clearTimeout(debounceRef.current)
      debounceRef.current = setTimeout(() => {
        const { result, errors, warnings } = parse(value)

        // ── Console output ──────────────────────────────────────
        if (errors.length > 0 || warnings.length > 0) {
          console.group('%c🎬 Motion Editor — Parse Diagnostics', 'color: #FF6B35; font-weight: bold')
          errors.forEach((e) => console.error('❌', e))
          warnings.forEach((w) => console.warn('⚠️', w))
          console.groupEnd()
        }

        if (onParseResult) {
          onParseResult(result)
        }
      }, 150)
    },
    [onParseResult]
  )

  return (
    <div id="editor-panel" style={{ width: '100%', height: '100%' }}>
      <Editor
        height="100%"
        defaultLanguage="javascript"
        defaultValue={DEFAULT_CODE}
        theme="vs-dark"
        onChange={handleChange}
        onMount={() => {
          // Parse initial default code on mount
          const { result } = parse(DEFAULT_CODE)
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
  )
}

export default EditorPanel
