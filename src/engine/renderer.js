/**
 * renderer.js — Scene Renderer & GSAP Timeline Builder
 * =====================================================
 *
 * Takes a parsed scene object (from parser.js) and a container DOM
 * element, then:
 *
 *  1. Creates absolutely-positioned DOM elements for each scene
 *     element (text → div, shape → styled div, etc.)
 *  2. Positions them using a simple vertical-stack auto-layout
 *     (or explicit positions if the user specified them)
 *  3. Builds a GSAP timeline with entrance tweens + loop tweens
 *  4. Returns a controller: { play, pause, seek, restart, destroy }
 *
 * ─── Why DOM overlay instead of canvas rendering? ───
 *
 * DOM elements are far simpler to animate with GSAP:
 *  - GSAP natively animates CSS transforms, opacity, color, etc.
 *  - Text rendering is free (fonts, wrapping, subpixel antialiasing)
 *  - Effects like box-shadow/blur map directly to CSS
 *  - No custom render loop needed
 *
 * The <canvas> element stays in the background for future use
 * (e.g. particle effects, custom drawing). DOM elements overlay it.
 */

import gsap from 'gsap'
import { ENTRANCE_PRESETS, LOOP_PRESETS_MAP } from './presets.js'


// ═══════════════════════════════════════════════════════════════════════
// DOM ELEMENT CREATION
// ═══════════════════════════════════════════════════════════════════════

/**
 * Creates a DOM element for a scene element.
 * Returns a positioned, styled div ready to be animated.
 */
function createDOMElement(element, index) {
  const node = document.createElement('div')
  node.className = `motion-el motion-${element.type}`
  node.dataset.motionIndex = index
  node.dataset.motionType = element.type

  // ── Base styles shared by all elements ──
  node.style.position = 'absolute'
  node.style.willChange = 'transform, opacity'     // GPU hint
  node.style.pointerEvents = 'none'                 // don't block mouse
  node.style.transformOrigin = 'center center'       // scale/rotate from center

  // ── Type-specific setup ──
  switch (element.type) {
    case 'text':
      setupTextElement(node, element)
      break
    case 'shape':
      setupShapeElement(node, element)
      break
    case 'image':
      setupImageElement(node, element)
      break
  }

  return node
}

/**
 * Configures a text element: sets content, font, color.
 */
function setupTextElement(node, element) {
  node.textContent = element.value

  // Text-specific base styles
  node.style.whiteSpace = 'nowrap'
  node.style.lineHeight = '1.2'
  node.style.letterSpacing = '-0.01em'

  const { font, color } = element.properties

  if (font) {
    // Wrap family in quotes so multi-word names like "Plus Jakarta Sans" work
    node.style.fontFamily = `"${font.family || 'Inter'}", system-ui, sans-serif`
    node.style.fontSize = `${font.size || 16}px`
    if (font.weight) node.style.fontWeight = font.weight
  } else {
    node.style.fontFamily = '"Inter", system-ui, sans-serif'
    node.style.fontSize = '16px'
  }

  if (color) node.style.color = color
}

/**
 * Configures a shape element: sets size, background, border-radius.
 * Different shape types (pill, circle, rect, etc.) get different CSS.
 */
function setupShapeElement(node, element) {
  const { size, fill, borderRadius, stroke } = element.properties
  const w = size?.width ?? 100
  const h = size?.height ?? 100

  node.style.width = `${w}px`
  node.style.height = `${h}px`

  // ── Shape-specific border-radius and sizing ──
  switch (element.value) {
    case 'circle':
      node.style.borderRadius = '50%'
      node.style.height = `${w}px`        // force equal w/h
      node.style.backgroundColor = fill ?? '#FFFFFF'
      break

    case 'pill':
      // pill = rectangle with fully-rounded ends
      node.style.borderRadius = `${Math.min(w, h) / 2}px`
      node.style.backgroundColor = fill ?? '#FFFFFF'
      break

    case 'rect':
      node.style.borderRadius = borderRadius != null ? `${borderRadius}px` : '4px'
      node.style.backgroundColor = fill ?? '#FFFFFF'
      break

    case 'ring':
      node.style.borderRadius = '50%'
      node.style.height = `${w}px`
      node.style.border = `${stroke?.width ?? 2}px solid ${stroke?.color ?? fill ?? '#FFFFFF'}`
      node.style.backgroundColor = 'transparent'
      break

    case 'line':
      node.style.height = `${stroke?.width ?? 2}px`
      node.style.backgroundColor = fill ?? stroke?.color ?? '#FFFFFF'
      node.style.borderRadius = '1px'
      break

    case 'triangle':
      node.style.clipPath = 'polygon(50% 0%, 0% 100%, 100% 100%)'
      node.style.backgroundColor = fill ?? '#FFFFFF'
      break

    case 'star':
      node.style.clipPath = 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)'
      node.style.backgroundColor = fill ?? '#FFFFFF'
      break

    default:
      node.style.backgroundColor = fill ?? '#FFFFFF'
  }

  // Apply explicit stroke (unless shape already handles it, like ring)
  if (stroke && element.value !== 'ring') {
    node.style.border = `${stroke.width ?? 1}px solid ${stroke.color ?? '#000'}`
  }
}

/**
 * Configures an image element: creates an <img> tag inside the div.
 */
function setupImageElement(node, element) {
  const img = document.createElement('img')
  img.src = element.value
  img.style.width = '100%'
  img.style.height = '100%'
  img.style.objectFit = 'cover'
  img.style.display = 'block'
  node.appendChild(img)

  const { size } = element.properties
  node.style.width = `${size?.width ?? 200}px`
  node.style.height = `${size?.height ?? 200}px`
  node.style.overflow = 'hidden'
  node.style.borderRadius = `${element.properties.borderRadius ?? 0}px`
}


// ═══════════════════════════════════════════════════════════════════════
// VISUAL EFFECTS
// ═══════════════════════════════════════════════════════════════════════

/**
 * Applies visual effects (glow, shadow, blur) to a DOM node via CSS.
 */
function applyEffects(node, effects) {
  if (!effects || effects.length === 0) return

  const shadows = []
  const filters = []

  effects.forEach(effect => {
    switch (effect.type) {
      case 'glow': {
        // Two-layer glow: inner (sharper) + outer (softer)
        const intensity = effect.intensity ?? 0.5
        const spread = Math.round(20 * intensity)
        const blur = Math.round(30 * intensity)
        const color = effect.color ?? '#FFFFFF'
        shadows.push(`0 0 ${blur}px ${spread}px ${color}44`)     // 27% opacity
        shadows.push(`0 0 ${blur * 2}px ${spread}px ${color}22`) // 13% opacity
        break
      }
      case 'shadow':
        shadows.push(
          `${effect.offsetX ?? 0}px ${effect.offsetY ?? 4}px ` +
          `${effect.blur ?? 10}px ${effect.color ?? 'rgba(0,0,0,0.2)'}`
        )
        break
      case 'blur':
        filters.push(`blur(${effect.amount ?? 4}px)`)
        break
    }
  })

  if (shadows.length) node.style.boxShadow = shadows.join(', ')
  if (filters.length) node.style.filter = filters.join(' ')
}


// ═══════════════════════════════════════════════════════════════════════
// AUTO-LAYOUT
// ═══════════════════════════════════════════════════════════════════════

/**
 * Estimates an element's rendered height (without needing it in the DOM).
 * Used for vertical-stack layout calculation.
 */
function estimateElementHeight(element) {
  if (element.type === 'text') {
    // Font size × line-height (1.2) gives approximate rendered height
    return (element.properties.font?.size ?? 16) * 1.2
  }
  if (element.type === 'shape') {
    const s = element.properties.size
    if (element.value === 'circle' || element.value === 'ring') {
      return s?.width ?? 100
    }
    if (element.value === 'line') {
      return element.properties.stroke?.width ?? 2
    }
    return s?.height ?? s?.width ?? 100
  }
  if (element.type === 'image') {
    return element.properties.size?.height ?? 200
  }
  return 50
}

/**
 * Calculates default center-positions for elements that don't have
 * explicit .position() set. Stacks them vertically in the container.
 *
 *   ┌────────────────────────┐
 *   │                        │
 *   │      [ Element 1 ]     │  ← centered horizontally
 *   │         30px gap       │
 *   │      [ Element 2 ]     │
 *   │         30px gap       │
 *   │      [ Element 3 ]     │
 *   │                        │
 *   └────────────────────────┘
 */
function calculateLayout(elements, containerWidth, containerHeight) {
  const spacing = 30   // px between elements

  // Estimate heights
  const heights = elements.map(estimateElementHeight)
  const totalHeight = heights.reduce((sum, h) => sum + h, 0) +
                      spacing * Math.max(0, elements.length - 1)

  // Start Y so the block is vertically centered
  let currentY = (containerHeight - totalHeight) / 2

  return elements.map((el, i) => {
    // Position is the CENTER of the element (we'll use xPercent/yPercent
    // in GSAP to offset so the center aligns with this point)
    const pos = {
      x: containerWidth / 2,
      y: currentY + heights[i] / 2,
    }
    currentY += heights[i] + spacing
    return pos
  })
}


// ═══════════════════════════════════════════════════════════════════════
// TYPEWRITER SPECIAL HANDLER
// ═══════════════════════════════════════════════════════════════════════

/**
 * Implements the typewriter effect by animating a clip mask
 * that reveals text character by character.
 */
function addTypewriterTween(tl, domNode, anim, preset) {
  const text = domNode.textContent || ''
  const charCount = text.length
  if (charCount === 0) return 0

  const delay = anim.delay ?? 0
  const duration = anim.duration ?? preset.defaults.duration

  // Use a proxy object to animate the "progress" from 0 to charCount
  const proxy = { chars: 0 }

  // Set initial clip to hide all text
  domNode.style.overflow = 'hidden'
  domNode.style.whiteSpace = 'nowrap'

  // We'll use maxWidth to reveal text progressively
  const fullWidth = domNode.scrollWidth || 500
  domNode.style.maxWidth = '0px'

  tl.to(proxy, {
    chars: charCount,
    duration,
    ease: `steps(${charCount})`,
    onUpdate() {
      const progress = proxy.chars / charCount
      domNode.style.maxWidth = `${progress * fullWidth}px`
    },
  }, delay)

  return delay + duration
}


// ═══════════════════════════════════════════════════════════════════════
// MAIN EXPORT — buildTimeline
// ═══════════════════════════════════════════════════════════════════════

/**
 * Builds a GSAP timeline from a parsed scene object.
 *
 * @param {object} sceneData  — Parsed scene from parser.js
 * @param {HTMLElement} containerEl — The stage div to render into
 * @returns {object} Controller with play/pause/seek/restart/destroy
 *
 * ─── How the timeline is structured ───
 *
 * All entrance animations (fadeUp, scaleIn, etc.) are placed on the
 * main GSAP timeline at their specified delay positions.
 *
 * Loop animations (pulse, spin, etc.) are also on the main timeline,
 * placed at the time where the element's entrance finishes. Since
 * loops use repeat: -1, the timeline itself becomes infinite — but
 * play/pause/seek all work correctly.
 *
 *  Time →  0s      0.3s    0.6s    1.0s    1.5s    ∞
 *  ────────┼───────┼───────┼───────┼───────┼────────
 *  Text    │░░░░░░░████████│       │       │
 *  Shape   │       │░░░░░░░████████│~pulse~│~pulse~│
 *  Subtitle│       │       │░░░░░░░████████│       │
 *
 *  ░ = waiting (in "from" state)  █ = entrance  ~ = loop
 */
export function buildTimeline(sceneData, containerEl) {
  // ── Guard against bad input ──
  if (!sceneData || !containerEl) {
    console.warn('buildTimeline: missing sceneData or containerEl')
    return null
  }

  const { scene: sceneConfig, elements } = sceneData

  // ── Handle empty scenes — return a stub controller ──
  // This avoids null-checks in all callers.
  if (!elements || elements.length === 0) {
    containerEl.innerHTML = ''
    containerEl.style.backgroundColor = sceneConfig?.background ?? '#FFFFFF'
    containerEl.style.overflow = 'hidden'
    const emptyTl = gsap.timeline({ paused: true })
    return {
      timeline: emptyTl,
      sceneDuration: sceneConfig?.duration ?? 3,
      entranceDuration: sceneConfig?.duration ?? 3,
      play() { return this },
      pause() { return this },
      seek() { return this },
      restart() { return this },
      get currentTime() { return 0 },
      destroy() { emptyTl.kill() },
    }
  }

  // ── Prepare the container ──
  containerEl.innerHTML = ''
  containerEl.style.backgroundColor = sceneConfig?.background ?? '#FFFFFF'
  containerEl.style.overflow = 'hidden'

  const containerWidth = containerEl.clientWidth || sceneConfig?.width || 800
  const containerHeight = containerEl.clientHeight || sceneConfig?.height || 600

  // ── Create the master GSAP timeline (starts paused) ──
  const tl = gsap.timeline({ paused: true })
  const domNodes = []
  let globalEntranceEndTime = 0   // tracks the latest entrance end across all elements

  // ── Calculate auto-layout positions ──
  const defaultPositions = calculateLayout(elements, containerWidth, containerHeight)

  // ── Build each element ──
  elements.forEach((el, i) => {
    // 1. Create the DOM element
    const domNode = createDOMElement(el, i)
    containerEl.appendChild(domNode)
    domNodes.push(domNode)

    // 2. Position it
    //    Use explicit position if set, otherwise use auto-layout.
    //    We use GSAP's xPercent/yPercent for centering so it doesn't
    //    conflict with x/y animation transforms.
    const pos = el.properties.position ?? defaultPositions[i]
    domNode.style.left = `${pos.x}px`
    domNode.style.top = `${pos.y}px`
    gsap.set(domNode, { xPercent: -50, yPercent: -50 })

    // 3. Apply initial rotation/scale if set as properties
    if (el.properties.rotation != null) {
      gsap.set(domNode, { rotation: el.properties.rotation })
    }
    if (el.properties.scale != null) {
      const s = el.properties.scale
      if (typeof s === 'object') {
        gsap.set(domNode, { scaleX: s.x, scaleY: s.y })
      } else {
        gsap.set(domNode, { scale: s })
      }
    }

    // 4. Apply visual effects (glow, shadow, blur)
    applyEffects(domNode, el.effects)

    // 5. Add animations to the timeline
    let entranceEndTime = 0

    const animations = el.animations || []

    animations.forEach(anim => {
      if (anim.loop) {
        // ── LOOP animation ──
        // Placed at the time the entrance finishes, repeats forever.
        const loopPreset = LOOP_PRESETS_MAP[anim.preset]
        if (!loopPreset) {
          console.warn(`Unknown loop preset: "${anim.preset}"`)
          return
        }

        tl.to(domNode, {
          ...loopPreset.vars,
          duration: anim.duration ?? loopPreset.defaults.duration,
          ease: anim.ease ?? loopPreset.defaults.ease,
          yoyo: loopPreset.defaults.yoyo !== false,
          repeat: -1,
        }, entranceEndTime)

      } else {
        // ── ENTRANCE animation ──
        const preset = ENTRANCE_PRESETS[anim.preset]
        if (!preset) {
          console.warn(`Unknown entrance preset: "${anim.preset}"`)
          return
        }

        const delay = anim.delay ?? 0
        const duration = anim.duration ?? preset.defaults.duration
        const ease = anim.ease ?? preset.defaults.ease

        if (preset.method === 'special') {
          // ── Typewriter ──
          if (anim.preset === 'typewriter') {
            const endTime = addTypewriterTween(tl, domNode, anim, preset)
            entranceEndTime = Math.max(entranceEndTime, endTime)
          }
        } else if (preset.method === 'from') {
          // ── From tween ──
          // immediateRender: true makes the element start in the "from"
          // state right away (hidden/displaced), even though the tween
          // doesn't play until `delay` on the timeline. Without it,
          // elements would flash their final state then jump to hidden.
          tl.from(domNode, {
            ...preset.vars,
            duration,
            ease,
            immediateRender: true,
          }, delay)
        } else {
          // ── To tween ──
          tl.to(domNode, {
            ...preset.vars,
            duration,
            ease,
          }, delay)
        }

        entranceEndTime = Math.max(entranceEndTime, delay + duration)
      }
    })

    // Update global entrance end time
    globalEntranceEndTime = Math.max(globalEntranceEndTime, entranceEndTime)
  })

  // ── Build and return the controller ──
  const controller = {
    /** The raw GSAP timeline — for advanced use */
    timeline: tl,

    /** The authored scene duration (for UI progress bars, etc.) */
    sceneDuration: sceneConfig?.duration ?? 3,

    /** Computed end time of all entrance animations (for scrub slider range) */
    entranceDuration: Math.max(globalEntranceEndTime, sceneConfig?.duration ?? 3),

    /** Start or resume playback */
    play() {
      tl.play()
      return this
    },

    /** Pause playback */
    pause() {
      tl.pause()
      return this
    },

    /** Jump to a specific time in seconds */
    seek(time) {
      tl.seek(time)
      return this
    },

    /** Replay from the beginning */
    restart() {
      tl.restart()
      return this
    },

    /** Get current playhead time in seconds */
    get currentTime() {
      return tl.time()
    },

    /** Clean up — kills the timeline and removes all DOM elements */
    destroy() {
      tl.kill()
      domNodes.forEach(node => node.remove())
    },
  }

  return controller
}
