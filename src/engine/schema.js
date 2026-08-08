/**
 * schema.js — Motion Editor Scene Schema
 * ========================================
 *
 * This file documents the shape of a parsed scene object.
 * The DSL (scene/text/shape/image/group functions) gets parsed
 * into this exact structure by parser.js.
 *
 * ─── Quick overview ───
 *
 *  {
 *    scene: { duration, fps, background, ... },
 *    elements: [
 *      {
 *        type: "text" | "shape" | "image" | "group",
 *        value: "...",
 *        properties: { color, font, position, ... },
 *        effects: [ { type: "glow", ... } ],
 *        animations: [ { preset: "fadeUp", ... } ],
 *        children: []          // only for "group" type
 *      }
 *    ]
 *  }
 */

// ─── Scene-level defaults ────────────────────────────────────────────

export const SCENE_DEFAULTS = {
  duration: 3,           // seconds
  fps: 60,
  background: '#FFFFFF',
  width: 800,
  height: 600,
}

// ─── Supported element types ─────────────────────────────────────────

export const ELEMENT_TYPES = {
  TEXT: 'text',
  SHAPE: 'shape',
  IMAGE: 'image',
  GROUP: 'group',
}

// ─── Built-in animation presets ──────────────────────────────────────
// These map to GSAP tweens that the renderer will interpret later.

export const ANIMATION_PRESETS = [
  'fadeIn',
  'fadeOut',
  'fadeUp',
  'fadeDown',
  'fadeLeft',
  'fadeRight',
  'scaleIn',
  'scaleOut',
  'slideUp',
  'slideDown',
  'slideLeft',
  'slideRight',
  'rotateIn',
  'bounceIn',
  'typewriter',
]

// ─── Built-in loop presets ───────────────────────────────────────────

export const LOOP_PRESETS = [
  'pulse',
  'breathe',
  'spin',
  'bounce',
  'float',
  'shake',
  'blink',
]

// ─── Built-in shape types ────────────────────────────────────────────

export const SHAPE_TYPES = [
  'rect',
  'circle',
  'pill',
  'triangle',
  'star',
  'line',
  'ring',
]

// ─── GSAP easing strings the DSL accepts ─────────────────────────────

export const VALID_EASES = [
  'none',
  'power1.in', 'power1.out', 'power1.inOut',
  'power2.in', 'power2.out', 'power2.inOut',
  'power3.in', 'power3.out', 'power3.inOut',
  'power4.in', 'power4.out', 'power4.inOut',
  'back.in', 'back.out', 'back.inOut',
  'bounce.in', 'bounce.out', 'bounce.inOut',
  'elastic.in', 'elastic.out', 'elastic.inOut',
  'expo.in', 'expo.out', 'expo.inOut',
  'circ.in', 'circ.out', 'circ.inOut',
  'sine.in', 'sine.out', 'sine.inOut',
  'steps',
]

/**
 * Creates a blank element structure.
 * Used internally by the parser — exported here so tests can reference it.
 */
export function createBlankElement(type, value) {
  return {
    type,
    value,
    properties: {},
    effects: [],
    animations: [],
    ...(type === ELEMENT_TYPES.GROUP ? { children: [] } : {}),
  }
}

/**
 * Creates a blank scene result.
 */
export function createBlankScene() {
  return {
    scene: { ...SCENE_DEFAULTS },
    elements: [],
  }
}
