/**
 * exporter.js — Canvas Exporter & MediaRecorder Integration
 * ========================================================
 *
 * Renders the stage DOM elements onto the canvas element and records
 * real-time playback into a downloadable .webm video file.
 */

/**
 * Synchronously paints the current DOM stage onto the 2D canvas context.
 * Call this inside a requestAnimationFrame loop during recording.
 */
export function renderStageToCanvas(stageEl, canvasEl, background = '#16213E') {
  if (!stageEl || !canvasEl) return
  const ctx = canvasEl.getContext('2d')
  const width = canvasEl.width
  const height = canvasEl.height

  ctx.save()

  // 1. Clear & Fill Background
  ctx.fillStyle = background
  ctx.fillRect(0, 0, width, height)

  const stageRect = stageEl.getBoundingClientRect()
  if (stageRect.width === 0 || stageRect.height === 0) {
    ctx.restore()
    return
  }

  // Calculate scale ratios between DOM layout size and Canvas resolution (800x600)
  const scaleX = width / stageRect.width
  const scaleY = height / stageRect.height

  // 2. Query all animated stage elements
  const nodes = stageEl.querySelectorAll('.motion-el')

  nodes.forEach((node) => {
    const style = window.getComputedStyle(node)
    const opacity = parseFloat(style.opacity)
    if (opacity <= 0.005) return

    const nodeRect = node.getBoundingClientRect()

    // Convert screen coordinates relative to stage into canvas coordinates
    const x = (nodeRect.left - stageRect.left) * scaleX
    const y = (nodeRect.top - stageRect.top) * scaleY
    const w = nodeRect.width * scaleX
    const h = nodeRect.height * scaleY
    const cx = x + w / 2
    const cy = y + h / 2

    ctx.save()
    ctx.globalAlpha = opacity

    // Apply glow / box-shadow if present
    const boxShadow = style.boxShadow
    if (boxShadow && boxShadow !== 'none') {
      const match = boxShadow.match(/(rgba?\([^)]+\)|#[a-fA-F0-9]+)\s+([-\d.]+px)\s+([-\d.]+px)\s+([-\d.]+px)/)
      if (match) {
        ctx.shadowColor = match[1]
        ctx.shadowBlur = parseFloat(match[4]) * ((scaleX + scaleY) / 2)
      }
    }

    const type = node.dataset.motionType

    if (type === 'text') {
      const text = node.textContent || ''
      const fontSize = parseFloat(style.fontSize) * scaleY
      const fontFamily = style.fontFamily
      const fontWeight = style.fontWeight || 'normal'
      const color = style.color || '#ffffff'

      ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`
      ctx.fillStyle = color
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'

      // Support typewriter clipping via maxWidth
      const maxWidth = parseFloat(style.maxWidth)
      if (!isNaN(maxWidth) && maxWidth < node.scrollWidth) {
        ctx.save()
        ctx.beginPath()
        ctx.rect(x, y, maxWidth * scaleX, h)
        ctx.clip()
        ctx.fillText(text, cx, cy)
        ctx.restore()
      } else {
        ctx.fillText(text, cx, cy)
      }
    } else if (type === 'shape') {
      const fill = style.backgroundColor
      const borderRadius = parseFloat(style.borderRadius) * ((scaleX + scaleY) / 2)
      ctx.fillStyle = fill

      if (borderRadius > 0) {
        ctx.beginPath()
        if (ctx.roundRect) {
          ctx.roundRect(x, y, w, h, Math.min(borderRadius, w / 2, h / 2))
        } else {
          ctx.arc(cx, cy, Math.min(w, h) / 2, 0, Math.PI * 2)
        }
        ctx.fill()
      } else {
        ctx.fillRect(x, y, w, h)
      }
    } else if (type === 'image') {
      const img = node.querySelector('img')
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, x, y, w, h)
      }
    }

    ctx.restore()
  })

  ctx.restore()
}

/**
 * Export the scene animation as a downloadable .webm video.
 *
 * @param {object} controller — timeline controller from renderer.js
 * @param {HTMLElement} stageEl — DOM stage container
 * @param {HTMLCanvasElement} canvasEl — Canvas element to record from
 * @param {string} background — Background color
 * @param {function} onProgress — Progress callback (0 to 1)
 * @returns {Promise<string>} Resolves with downloaded filename
 */
export async function exportVideo({ controller, stageEl, canvasEl, background, onProgress }) {
  if (!controller || !stageEl || !canvasEl) {
    throw new Error('Missing required export parameters')
  }

  const duration = controller.sceneDuration || controller.entranceDuration || 3
  const fps = 60
  const stream = canvasEl.captureStream(fps)

  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
    ? 'video/webm;codecs=vp8'
    : 'video/webm'

  const mediaRecorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 5000000, // 5 Mbps
  })

  const chunks = []
  mediaRecorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) {
      chunks.push(e.data)
    }
  }

  return new Promise((resolve, reject) => {
    let animId
    const startTime = Date.now()
    const recordDurationMs = duration * 1000

    // Store original timeline state
    const originalTime = controller.currentTime

    // Start playback from 0s
    controller.seek(0)
    controller.play()

    // 1. Render stage to canvas continuously during recording
    const renderLoop = () => {
      renderStageToCanvas(stageEl, canvasEl, background)

      const elapsed = Date.now() - startTime
      if (onProgress) {
        onProgress(Math.min(1, elapsed / recordDurationMs))
      }

      if (elapsed < recordDurationMs) {
        animId = requestAnimationFrame(renderLoop)
      }
    }

    mediaRecorder.onstop = () => {
      cancelAnimationFrame(animId)

      // Final render frame
      renderStageToCanvas(stageEl, canvasEl, background)

      // Reset controller back to original state & pause
      controller.pause()
      controller.seek(originalTime)

      // Trigger download
      const blob = new Blob(chunks, { type: mimeType })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `motion-export-${Date.now()}.webm`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      resolve(a.download)
    }

    mediaRecorder.onerror = (err) => {
      cancelAnimationFrame(animId)
      controller.pause()
      reject(err)
    }

    // Start recording
    mediaRecorder.start(100) // Collect 100ms slices
    animId = requestAnimationFrame(renderLoop)

    // Stop recording after full timeline duration
    setTimeout(() => {
      if (mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop()
      }
    }, recordDurationMs + 100) // Small padding to capture final frame
  })
}
