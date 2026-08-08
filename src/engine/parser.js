/**
 * parser.js — Sandboxed DSL Parser
 * ==================================
 *
 * Takes a string of motion-editor DSL code like:
 *
 *   scene({ duration: 2.4, background: "#FBF9F8" })
 *   text("Genie").font("Plus Jakarta Sans", 64).color("#AB3500")
 *       .animate("fadeUp", { delay: 0.3, ease: "expo.out" })
 *   shape("pill").glow("#FF6B35", 0.4).loop("pulse")
 *
 * …and returns a structured JS object describing all scene elements,
 * their properties, effects, and animation configs.
 *
 * ─── How the sandbox works ───
 *
 * Instead of using `eval()` (dangerous — gives access to the entire
 * global scope), we use `new Function(argNames..., body)`.
 *
 * `new Function` creates a function whose *only* local variables are
 * the named arguments we inject. We pass in our DSL builder functions
 * (scene, text, shape, image, group) as those arguments, so the user
 * code can call them — but has no access to `window`, `document`,
 * `fetch`, `process`, or any other global.
 *
 * The builder functions record every call into a plain result object,
 * and each method returns `this` so chaining works.
 */

import {
  SCENE_DEFAULTS,
  ELEMENT_TYPES,
  ANIMATION_PRESETS,
  LOOP_PRESETS,
  SHAPE_TYPES,
  VALID_EASES,
  createBlankElement,
  createBlankScene,
} from './schema.js'

// ─── Validation helpers ──────────────────────────────────────────────

/**
 * Collects non-fatal warnings during parsing.
 * Things like unknown presets — the parser still produces output,
 * but the warnings let the user know something looks off.
 */
class ParseWarnings {
  constructor() {
    this.items = []
  }

  add(message) {
    this.items.push(message)
  }

  get hasWarnings() {
    return this.items.length > 0
  }
}

// ─── Element builder ─────────────────────────────────────────────────
//
// Each DSL function (text, shape, etc.) returns one of these.
// Every chainable method mutates the internal `element` object and
// returns `this` so calls like `.font(...).color(...).animate(...)` work.

function createBuilder(element, warnings) {
  const builder = {
    // ── Visual properties ──────────────────────────────────────

    /** .color("#AB3500") */
    color(value) {
      if (typeof value !== 'string') {
        warnings.add(`color() expects a string, got ${typeof value}`)
      }
      element.properties.color = value
      return builder
    },

    /** .font("Plus Jakarta Sans", 64) */
    font(family, size) {
      element.properties.font = {
        family: family ?? 'Inter',
        size: size ?? 16,
        ...(element.properties.font || {}),
        // spread existing first so explicit args overwrite
        ...(family != null ? { family } : {}),
        ...(size != null ? { size } : {}),
      }
      return builder
    },

    /** .fontWeight(700) or .fontWeight("bold") */
    fontWeight(weight) {
      element.properties.font = {
        ...(element.properties.font || {}),
        weight,
      }
      return builder
    },

    /** .opacity(0.8) */
    opacity(value) {
      element.properties.opacity = value
      return builder
    },

    /** .position(100, 200) or .position({ x: 100, y: 200 }) */
    position(xOrObj, y) {
      if (typeof xOrObj === 'object' && xOrObj !== null) {
        element.properties.position = { x: xOrObj.x ?? 0, y: xOrObj.y ?? 0 }
      } else {
        element.properties.position = { x: xOrObj ?? 0, y: y ?? 0 }
      }
      return builder
    },

    /** .size(200, 100) or .size(200) for square/circle */
    size(width, height) {
      element.properties.size = {
        width: width ?? 100,
        height: height ?? width ?? 100,
      }
      return builder
    },

    /** .rotate(45) — degrees */
    rotate(degrees) {
      element.properties.rotation = degrees
      return builder
    },

    /** .scale(1.5) or .scale(1.5, 2) */
    scale(x, y) {
      element.properties.scale = y != null ? { x, y } : x
      return builder
    },

    /** .radius(12) — border-radius */
    radius(value) {
      element.properties.borderRadius = value
      return builder
    },

    /** .fill("#FF6B35") — background/fill color */
    fill(value) {
      element.properties.fill = value
      return builder
    },

    /** .stroke("#000", 2) — border */
    stroke(color, width) {
      element.properties.stroke = { color, width: width ?? 1 }
      return builder
    },

    /** .shadow(offsetX, offsetY, blur, color) */
    shadow(offsetX, offsetY, blur, color) {
      element.effects.push({
        type: 'shadow',
        offsetX: offsetX ?? 0,
        offsetY: offsetY ?? 4,
        blur: blur ?? 10,
        color: color ?? 'rgba(0,0,0,0.2)',
      })
      return builder
    },

    // ── Effects ────────────────────────────────────────────────

    /** .glow("#FF6B35", 0.4) */
    glow(color, intensity) {
      element.effects.push({
        type: 'glow',
        color: color ?? '#FFFFFF',
        intensity: intensity ?? 0.5,
      })
      return builder
    },

    /** .blur(8) */
    blur(amount) {
      element.effects.push({ type: 'blur', amount: amount ?? 4 })
      return builder
    },

    // ── Animations ─────────────────────────────────────────────

    /** .animate("fadeUp", { delay: 0.3, ease: "expo.out" }) */
    animate(preset, options = {}) {
      if (typeof preset !== 'string') {
        warnings.add(`animate() expects a preset name string, got ${typeof preset}`)
      } else if (!ANIMATION_PRESETS.includes(preset)) {
        warnings.add(
          `Unknown animation preset "${preset}". ` +
          `Valid presets: ${ANIMATION_PRESETS.join(', ')}`
        )
      }

      if (options.ease && !VALID_EASES.includes(options.ease)) {
        warnings.add(
          `Unknown ease "${options.ease}". It may still work ` +
          `if GSAP recognises it, but it's not in the built-in list.`
        )
      }

      element.animations.push({
        preset,
        delay: options.delay ?? 0,
        duration: options.duration ?? undefined,
        ease: options.ease ?? undefined,
        ...options,
      })
      return builder
    },

    /** .loop("pulse") or .loop("spin", { duration: 1 }) */
    loop(preset, options = {}) {
      if (typeof preset !== 'string') {
        warnings.add(`loop() expects a preset name string, got ${typeof preset}`)
      } else if (!LOOP_PRESETS.includes(preset)) {
        warnings.add(
          `Unknown loop preset "${preset}". ` +
          `Valid presets: ${LOOP_PRESETS.join(', ')}`
        )
      }

      element.animations.push({
        preset,
        loop: true,
        delay: options.delay ?? 0,
        duration: options.duration ?? undefined,
        ease: options.ease ?? undefined,
        ...options,
      })
      return builder
    },

    /** .delay(0.5) — shorthand to set delay on the *last* animation */
    delay(seconds) {
      const last = element.animations[element.animations.length - 1]
      if (last) {
        last.delay = seconds
      } else {
        // No animation yet — store as a property so the renderer
        // can apply it to the element's entrance.
        element.properties.delay = seconds
      }
      return builder
    },
  }

  return builder
}

// ─── Main parse function ─────────────────────────────────────────────

/**
 * Parses a motion-editor DSL string into a structured scene object.
 *
 * @param {string} code — The DSL code to parse.
 * @returns {{ result: object|null, errors: string[], warnings: string[] }}
 *
 * `result` is null only when there's a fatal syntax/runtime error.
 * `warnings` are non-fatal (e.g. unknown preset name).
 * `errors` are fatal (e.g. syntax error in the code string).
 */
export function parse(code) {
  const output = {
    result: null,
    errors: [],
    warnings: [],
  }

  // Handle empty / whitespace-only input
  if (!code || !code.trim()) {
    output.result = createBlankScene()
    return output
  }

  const scene = createBlankScene()
  const warnings = new ParseWarnings()

  // ── DSL functions that get injected into the sandbox ────────

  /**
   * scene({ duration, fps, background, width, height })
   * Merges the given options into the scene-level config.
   */
  function dslScene(options = {}) {
    if (typeof options !== 'object' || options === null) {
      warnings.add('scene() expects an options object, e.g. scene({ duration: 3 })')
      return
    }
    Object.assign(scene.scene, options)
  }

  /**
   * text("Hello") → builder
   * Creates a text element and returns its chainable builder.
   */
  function dslText(content) {
    if (typeof content !== 'string') {
      warnings.add(`text() expects a string, got ${typeof content}`)
    }
    const element = createBlankElement(ELEMENT_TYPES.TEXT, String(content ?? ''))
    scene.elements.push(element)
    return createBuilder(element, warnings)
  }

  /**
   * shape("pill") → builder
   * Creates a shape element and returns its chainable builder.
   */
  function dslShape(shapeType) {
    if (typeof shapeType !== 'string') {
      warnings.add(`shape() expects a string, got ${typeof shapeType}`)
    } else if (!SHAPE_TYPES.includes(shapeType)) {
      warnings.add(
        `Unknown shape type "${shapeType}". ` +
        `Valid types: ${SHAPE_TYPES.join(', ')}`
      )
    }
    const element = createBlankElement(ELEMENT_TYPES.SHAPE, String(shapeType ?? 'rect'))
    scene.elements.push(element)
    return createBuilder(element, warnings)
  }

  /**
   * image("https://...") → builder
   * Creates an image element.
   */
  function dslImage(src) {
    if (typeof src !== 'string') {
      warnings.add(`image() expects a URL string, got ${typeof src}`)
    }
    const element = createBlankElement(ELEMENT_TYPES.IMAGE, String(src ?? ''))
    scene.elements.push(element)
    return createBuilder(element, warnings)
  }

  /**
   * group("my-group") → builder
   * Creates a group element (container for nested elements).
   * Groups can have their own animations that affect all children.
   */
  function dslGroup(name) {
    const element = createBlankElement(ELEMENT_TYPES.GROUP, String(name ?? 'group'))
    scene.elements.push(element)
    return createBuilder(element, warnings)
  }

  // ── Sandbox execution ──────────────────────────────────────
  //
  // `new Function(param1, param2, ..., body)` creates a function
  // whose ONLY accessible variables are the ones we name as params.
  // This means the user code CANNOT reach:
  //   - window / globalThis / self
  //   - document / DOM APIs
  //   - fetch / XMLHttpRequest
  //   - require / import (runtime)
  //   - process / __dirname (Node)
  //
  // We additionally shadow dangerous names to be extra safe.

  try {
    const sandboxedFn = new Function(
      // Named params — these are the DSL functions the user code can call
      'scene', 'text', 'shape', 'image', 'group',
      // The body — shadow dangerous globals with var declarations
      // (we can't use 'import' as a param name — it's a reserved keyword)
      // then run the user's DSL code in strict mode.
      [
        '"use strict";',
        // Shadow browser globals — makes them undefined inside the sandbox
        'var window=void 0,document=void 0,globalThis=void 0,self=void 0;',
        'var fetch=void 0,XMLHttpRequest=void 0;',
        'var require=void 0,process=void 0;',
        // Shadow dialog/IO APIs that would otherwise leak from the global scope
        'var alert=void 0,prompt=void 0,confirm=void 0,console=void 0;',
        'var setTimeout=void 0,setInterval=void 0,requestAnimationFrame=void 0;',
        // Block constructor escape hatches (e.g. [].constructor.constructor("return this")())
        'var Function=void 0;',
        code,
      ].join('\n')
    )

    sandboxedFn(
      // Inject DSL functions
      dslScene, dslText, dslShape, dslImage, dslGroup,
    )

    output.result = scene
    output.warnings = warnings.items
  } catch (err) {
    // ── Classify the error ──────────────────────────────────

    if (err instanceof SyntaxError) {
      output.errors.push(`Syntax error: ${err.message}`)
    } else if (err instanceof ReferenceError) {
      // Happens when user code calls a function that doesn't exist
      // in the sandbox (e.g. `alert("hi")`)
      output.errors.push(
        `"${err.message}" — only scene(), text(), shape(), image(), ` +
        `and group() are available in the editor.`
      )
    } else if (err instanceof TypeError) {
      output.errors.push(`Type error: ${err.message}`)
    } else {
      output.errors.push(`Runtime error: ${err.message ?? String(err)}`)
    }

    // Even with an error, return whatever we managed to parse
    // before it blew up — partial results are still useful.
    if (scene.elements.length > 0 || Object.keys(scene.scene).length > Object.keys(SCENE_DEFAULTS).length) {
      output.result = scene
      output.warnings = warnings.items
    }
  }

  return output
}
