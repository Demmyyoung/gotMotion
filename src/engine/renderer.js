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

    case 'blob': {
      // Organic rounded polygon using an inline SVG
      const svg = `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" style="width:100%; height:100%; display:block;">
        <path fill="${fill ?? '#FFFFFF'}" d="M47.7,-59.3C60,-49.9,67.1,-33.2,71,-16.1C74.9,0.9,75.6,18.4,68.7,32.7C61.8,47,47.4,58.2,31.7,64.2C16,70.3,-1,71.2,-16.6,67.7C-32.2,64.2,-46.5,56.3,-58.5,44.2C-70.5,32.1,-80.3,16,-82,-1.1C-83.8,-18.2,-77.5,-36.5,-65.4,-46.6C-53.3,-56.8,-35.3,-59,-19,-58.7C-2.7,-58.5,12.1,-55.8,25.8,-57.4C39.4,-59.1,52.2,-65.3,47.7,-59.3Z" transform="translate(100 100)" />
      </svg>`
      node.innerHTML = svg
      node.style.backgroundColor = 'transparent'
      break
    }

    case 'grid': {
      const spacing = element.properties.spacing ?? 40
      const count = element.properties.count
      
      // Compute size based on count if provided, otherwise fallback to explicit size or defaults
      const gridW = count ? count * spacing : w
      const gridH = count ? count * spacing : h
      
      node.style.width = `${gridW}px`
      node.style.height = `${gridH}px`
      
      const gridColor = fill ?? '#FFFFFF'
      
      // Repeating dot pattern
      node.style.backgroundImage = `radial-gradient(${gridColor} 2px, transparent 2px)`
      node.style.backgroundSize = `${spacing}px ${spacing}px`
      node.style.backgroundColor = 'transparent'
      break
    }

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

  const { scene: sceneConfig, elements, camera } = sceneData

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

  // Use the scene's authored dimensions for all layout calculations.
  // This guarantees consistent element positioning regardless of
  // the container's actual rendered size in the viewport.
  const containerWidth = sceneConfig?.width || 800
  const containerHeight = sceneConfig?.height || 600

  // ── Create the master GSAP timeline (starts paused) ──
  const tl = gsap.timeline({ paused: true })
  const domNodes = []
  let globalEntranceEndTime = 0   // tracks the latest entrance end across all elements

  // ── Create camera rig wrapper ──
  // All scene elements go inside this rig so camera pan/zoom/rotate
  // applies to the entire scene without affecting individual transforms.
  const cameraRig = document.createElement('div')
  cameraRig.id = 'camera-rig'
  cameraRig.style.position = 'absolute'
  cameraRig.style.top = '0'
  cameraRig.style.left = '0'
  cameraRig.style.width = '100%'
  cameraRig.style.height = '100%'
  cameraRig.style.willChange = 'transform'
  cameraRig.style.transformOrigin = 'center center'
  containerEl.appendChild(cameraRig)

  // ── Apply Camera Initial State ──
  if (camera && camera.properties) {
    const p = camera.properties
    // If perspective is used, apply it to the container for 3D depth
    if (p.perspective > 0) {
      containerEl.style.perspective = `${p.perspective}px`
      containerEl.style.perspectiveOrigin = 'center center'
      cameraRig.style.transformStyle = 'preserve-3d'
    }

    // Set initial transform state
    gsap.set(cameraRig, { 
      x: p.pan.x, 
      y: p.pan.y, 
      scale: p.zoom, 
      rotateX: p.rotateX, 
      rotateY: p.rotateY 
    })
  }

  // ── Calculate auto-layout positions ──
  const defaultPositions = calculateLayout(elements, containerWidth, containerHeight)

  // ── Build each element ──
  elements.forEach((el, i) => {

    // ═══ PARTICLES — special batch rendering ═══
    if (el.type === 'particles') {
      const count = el.properties.count ?? 20
      const colors = el.properties.colorRange ?? ['#FFFFFF']
      const sizeRange = el.properties.sizeRange ?? { min: 3, max: 8 }
      // Resolve base position — explicit .position() is center-relative,
      // auto-layout positions are already absolute
      let basePos
      if (el.properties.position) {
        basePos = {
          x: containerWidth / 2 + el.properties.position.x,
          y: containerHeight / 2 + el.properties.position.y,
        }
      } else {
        basePos = defaultPositions[i] ?? { x: containerWidth / 2, y: containerHeight / 2 }
      }
      const baseOpacity = el.properties.opacity ?? 1
      const spread = el.properties.spread ?? 400

      // Generate individual particle DOM nodes
      const particleNodes = []
      for (let p = 0; p < count; p++) {
        const pNode = document.createElement('div')
        pNode.className = 'motion-el motion-particle'
        pNode.dataset.motionIndex = i
        pNode.dataset.particleIndex = p
        pNode.style.position = 'absolute'
        pNode.style.willChange = 'transform, opacity'
        pNode.style.pointerEvents = 'none'
        pNode.style.transformOrigin = 'center center'

        // Randomize size within range
        const size = sizeRange.min + Math.random() * (sizeRange.max - sizeRange.min)
        pNode.style.width = `${size}px`
        pNode.style.height = `${size}px`
        pNode.style.borderRadius = '50%'

        // Random color from palette
        const color = colors[Math.floor(Math.random() * colors.length)]
        pNode.style.backgroundColor = color

        // Random resting position scattered around base
        const restX = basePos.x + (Math.random() - 0.5) * spread
        const restY = basePos.y + (Math.random() - 0.5) * spread
        pNode.style.left = `${restX}px`
        pNode.style.top = `${restY}px`

        gsap.set(pNode, { xPercent: -50, yPercent: -50, opacity: baseOpacity })

        cameraRig.appendChild(pNode)
        domNodes.push(pNode)
        particleNodes.push(pNode)
      }

      // Process animations for the particle batch
      let entranceEndTime = 0
      const animations = el.animations || []

      animations.forEach(anim => {
        if (anim.loop) {
          // ── LOOP for particles — apply to each with stagger ──
          const loopPreset = LOOP_PRESETS_MAP[anim.preset]
          if (!loopPreset) {
            console.warn(`Unknown loop preset: "${anim.preset}"`)
            return
          }

          const vars = typeof loopPreset.vars === 'function'
            ? loopPreset.vars(anim)
            : { ...loopPreset.vars }

          tl.to(particleNodes, {
            ...vars,
            duration: anim.duration ?? loopPreset.defaults.duration,
            ease: anim.ease ?? loopPreset.defaults.ease,
            yoyo: loopPreset.defaults.yoyo !== false,
            repeat: -1,
            stagger: {
              each: anim.stagger ?? 0.08,
              from: 'random',
            },
            repeatRefresh: loopPreset.defaults.repeatRefresh ?? false,
          }, entranceEndTime)

        } else if (anim.preset === 'scatterIn') {
          // ── ScatterIn — particles fly in from random far positions ──
          const scatterSpread = anim.spread ?? spread ?? 600
          const delay = anim.delay ?? 0
          const duration = anim.duration ?? 1.5
          const staggerVal = anim.stagger ?? 0.04

          tl.from(particleNodes, {
            x: () => (Math.random() - 0.5) * scatterSpread * 2,
            y: () => (Math.random() - 0.5) * scatterSpread * 2,
            scale: 0,
            opacity: 0,
            duration,
            ease: anim.ease ?? 'power3.out',
            stagger: {
              each: staggerVal,
              from: 'random',
            },
            immediateRender: true,
          }, delay)

          entranceEndTime = Math.max(entranceEndTime, delay + duration + staggerVal * count)

        } else {
          // ── Other entrance presets applied with stagger ──
          const preset = ENTRANCE_PRESETS[anim.preset]
          if (!preset) {
            console.warn(`Unknown entrance preset: "${anim.preset}"`)
            return
          }
          const delay = anim.delay ?? 0
          const duration = anim.duration ?? preset.defaults.duration
          const ease = anim.ease ?? preset.defaults.ease
          const staggerVal = anim.stagger ?? 0.04

          if (preset.method === 'from') {
            tl.from(particleNodes, {
              ...preset.vars,
              duration,
              ease,
              stagger: { each: staggerVal, from: 'random' },
              immediateRender: true,
            }, delay)
          } else if (preset.method === 'to') {
            tl.to(particleNodes, {
              ...preset.vars,
              duration,
              ease,
              stagger: { each: staggerVal, from: 'random' },
            }, delay)
          }
          entranceEndTime = Math.max(entranceEndTime, delay + duration + staggerVal * count)
        }
      })

      globalEntranceEndTime = Math.max(globalEntranceEndTime, entranceEndTime)
      return // skip the regular element logic below
    }

    // ═══ REGULAR ELEMENTS (text, shape, image, group) ═══
    // 1. Create the DOM element
    const domNode = createDOMElement(el, i)
    cameraRig.appendChild(domNode)
    domNodes.push(domNode)

    // 2. Position it
    //    Explicit .position(x, y) is center-relative: (0,0) = center of artboard.
    //    Auto-layout positions from calculateLayout are already absolute.
    let pos
    if (el.properties.position) {
      pos = {
        x: containerWidth / 2 + el.properties.position.x,
        y: containerHeight / 2 + el.properties.position.y,
      }
    } else {
      pos = defaultPositions[i]
    }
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
        const loopPreset = LOOP_PRESETS_MAP[anim.preset]
        if (!loopPreset) {
          console.warn(`Unknown loop preset: "${anim.preset}"`)
          return
        }

        const vars = typeof loopPreset.vars === 'function' 
          ? loopPreset.vars(anim) 
          : { ...loopPreset.vars }

        let targetNode = domNode
        if (anim.preset === 'morph' && el.value === 'blob') {
          const pathNode = domNode.querySelector('path')
          if (pathNode) targetNode = pathNode
        }

        tl.to(targetNode, {
          ...vars,
          duration: anim.duration ?? loopPreset.defaults.duration,
          ease: anim.ease ?? loopPreset.defaults.ease,
          yoyo: loopPreset.defaults.yoyo !== false,
          repeat: -1,
          repeatRefresh: loopPreset.defaults.repeatRefresh ?? false,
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
          if (anim.preset === 'typewriter') {
            const endTime = addTypewriterTween(tl, domNode, anim, preset)
            entranceEndTime = Math.max(entranceEndTime, endTime)
          }
        } else if (preset.method === 'from') {
          tl.from(domNode, {
            ...preset.vars,
            duration,
            ease,
            immediateRender: true,
          }, delay)
        } else {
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

  // ── Camera animations ──────────────────────────────────────────
  if (camera && camera.animations && camera.animations.length > 0) {
    camera.animations.forEach((anim) => {
      const tweenVars = {
        duration: anim.duration ?? 1,
        ease: anim.ease ?? 'power2.inOut',
      }

      if (anim.preset === "pan") {
        if (anim.to) {
          tweenVars.x = anim.to.x ?? 0
          tweenVars.y = anim.to.y ?? 0
        }
      } else if (anim.preset === "zoom") {
        if (anim.to !== undefined) tweenVars.scale = anim.to
      } else if (anim.preset === "rotate") {
        if (anim.to) {
          if (anim.to.x !== undefined) tweenVars.rotateX = anim.to.x
          if (anim.to.y !== undefined) tweenVars.rotateY = anim.to.y
        }
      }
      
      tl.to(cameraRig, tweenVars, anim.delay ?? 0)

      const kfEnd = (anim.delay ?? 0) + (anim.duration ?? 1)
      globalEntranceEndTime = Math.max(globalEntranceEndTime, kfEnd)
    })
  }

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
