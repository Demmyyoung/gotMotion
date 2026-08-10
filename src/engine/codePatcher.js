/**
 * codePatcher.js — Bidirectional Code ↔ Timeline Sync
 * ====================================================
 *
 * Takes the current editor source code and patches a specific
 * animation's `delay` or `duration` value for a given element.
 *
 * Strategy:
 * 1. Walk the code counting top-level DSL element calls
 *    (text, shape, image, group, particles) to find the Nth element.
 * 2. Within that element's chained calls, find the Mth .animate() or .loop().
 * 3. Inside that call's options object, find and replace the `delay:` value.
 * 4. If no `delay` key exists, insert it.
 */

/**
 * Finds the line ranges for each top-level DSL element in the code.
 * Returns an array of { type, value, startLine, endLine } objects
 * where startLine/endLine are 0-indexed line numbers.
 *
 * Also includes a 'camera' entry if camera() is found.
 */
export function findElementRanges(code) {
  const lines = code.split('\n')
  const ranges = []
  // Matches: text("..."), shape("..."), image("..."), group("..."), particles("..."), camera()
  const elementStartRegex = /^(text|shape|image|group|particles|camera)\s*\(/

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim()
    const match = trimmed.match(elementStartRegex)
    if (match) {
      // Close the previous range
      if (ranges.length > 0) {
        ranges[ranges.length - 1].endLine = i - 1
      }

      // Extract the value (the string argument inside the parentheses)
      const valueMatch = trimmed.match(/\(\s*["']([^"']*)["']/)
      ranges.push({
        type: match[1],
        value: valueMatch ? valueMatch[1] : match[1],
        startLine: i,
        endLine: lines.length - 1, // will be corrected when next element is found
      })
    }
  }

  // Trim trailing blank lines from the last range
  if (ranges.length > 0) {
    ranges[ranges.length - 1].endLine = lines.length - 1
  }

  return ranges
}

/**
 * Finds all .animate() and .loop() calls within a block of code lines.
 * Returns an array of { callType, presetName, optionsStart, optionsEnd, lineIndex, fullMatch }
 * where lineIndex is relative to the block start.
 */
function findAnimationCalls(codeBlock) {
  const calls = []
  // Matches .animate("presetName", { ... }) or .loop("presetName", { ... })
  // We need to find each one to know its index
  const lines = codeBlock.split('\n')

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    // Find .animate( or .loop( calls
    const animMatch = line.match(/\.(animate|loop)\s*\(\s*["']([^"']*)["']/)
    if (animMatch) {
      calls.push({
        callType: animMatch[1],
        presetName: animMatch[2],
        lineIndex: i,
        line: line,
      })
    }
  }

  return calls
}

/**
 * Patches the delay value for a specific animation call in the source code.
 *
 * @param {string} code - The full source code string.
 * @param {number} elementIndex - The index of the element (0-based).
 * @param {number} animationIndex - The index of the animation within that element (0-based).
 * @param {object} changes - Object with values to patch, e.g. { delay: 1.5 } or { duration: 0.8 }.
 * @returns {string|null} The patched code string, or null if the target wasn't found.
 */
export function patchAnimationValue(code, elementIndex, animationIndex, changes) {
  const ranges = findElementRanges(code)
  if (elementIndex < 0 || elementIndex >= ranges.length) return null

  const range = ranges[elementIndex]
  const lines = code.split('\n')
  const blockLines = lines.slice(range.startLine, range.endLine + 1)
  const block = blockLines.join('\n')

  const animCalls = findAnimationCalls(block)
  if (animationIndex < 0 || animationIndex >= animCalls.length) return null

  const target = animCalls[animationIndex]
  const absoluteLineIndex = range.startLine + target.lineIndex
  let targetLine = lines[absoluteLineIndex]

  for (const [key, value] of Object.entries(changes)) {
    const roundedValue = Math.round(value * 100) / 100 // Round to 2 decimal places

    // Try to find and replace existing key
    // Matches patterns like: delay: 0.5 or delay:0.5 or delay : 0.5
    const existingKeyRegex = new RegExp(`(${key}\\s*:\\s*)([\\d.]+)`)
    if (existingKeyRegex.test(targetLine)) {
      targetLine = targetLine.replace(existingKeyRegex, `$1${roundedValue}`)
    } else {
      // Key doesn't exist — insert it into the options object
      // Find the opening { of the options object
      const optsBraceIndex = targetLine.indexOf('{')
      if (optsBraceIndex !== -1) {
        // Insert after the opening brace
        targetLine =
          targetLine.slice(0, optsBraceIndex + 1) +
          ` ${key}: ${roundedValue},` +
          targetLine.slice(optsBraceIndex + 1)
      } else {
        // No options object — we need to add one
        // Find the closing ) of the animate/loop call and add options before it
        const lastParen = targetLine.lastIndexOf(')')
        if (lastParen !== -1) {
          targetLine =
            targetLine.slice(0, lastParen) +
            `, { ${key}: ${roundedValue} }` +
            targetLine.slice(lastParen)
        }
      }
    }
  }

  lines[absoluteLineIndex] = targetLine
  return lines.join('\n')
}
