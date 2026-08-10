import { useRef, useEffect, useState, useCallback } from 'react'
import { buildTimeline } from '../engine/renderer.js'
import { exportVideo, renderStageToCanvas } from '../engine/exporter.js'
import { LIGHT_THEME } from '../theme/theme.js'
import Renderer3D from '../engine/Renderer3D.jsx'

/** Aspect ratio presets */
const ASPECT_PRESETS = [
  { label: 'Landscape 16:9', w: 1920, h: 1080 },
  { label: 'Landscape 4:3',  w: 800,  h: 600 },
  { label: 'Square 1:1',     w: 800,  h: 800 },
  { label: 'Portrait 9:16',  w: 1080, h: 1920 },
  { label: 'Portrait 4:5',   w: 1080, h: 1350 },
  { label: 'Cinematic 21:9', w: 2560, h: 1080 },
]

/** Zoom limits */
const ZOOM_MIN = 0.05
const ZOOM_MAX = 5.0
const ZOOM_STEP = 0.1

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val))
}

/**
 * CanvasPanel
 * Independent editing canvas with pan, zoom, dynamic artboard, and floating controls.
 */
function CanvasPanel({ sceneData, onAspectChange, theme = LIGHT_THEME, engineMode }) {
  const canvasRef = useRef(null)
  const stageRef = useRef(null)
  const controllerRef = useRef(null)
  const viewportRef = useRef(null)

  // Playback state
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [isExporting, setIsExporting] = useState(false)
  const [exportProgress, setExportProgress] = useState(0)

  // Pan & Zoom state
  const [zoom, setZoom] = useState(1.0)
  const [panX, setPanX] = useState(0)
  const [panY, setPanY] = useState(0)

  // Aspect ratio picker
  const [showAspectMenu, setShowAspectMenu] = useState(false)

  // Refs for animation loop
  const isPlayingRef = useRef(false)
  const currentTimeRef = useRef(0)
  const durationRef = useRef(3)

  // Panning state refs
  const isPanningRef = useRef(false)
  const panStartRef = useRef({ x: 0, y: 0 })
  const panOriginRef = useRef({ x: 0, y: 0 })
  const spaceHeldRef = useRef(false)

  // Derive artboard size from scene data (set via scene({ width, height }))
  const artboardW = sceneData?.scene?.width || 800
  const artboardH = sceneData?.scene?.height || 600

  const duration =
    controllerRef.current?.sceneDuration ||
    controllerRef.current?.entranceDuration ||
    sceneData?.scene?.duration ||
    3
  durationRef.current = duration
  const background = sceneData?.scene?.background || '#16213E'

  useEffect(() => {
    isPlayingRef.current = isPlaying
  }, [isPlaying])

  // ── Fit the artboard in the viewport on first mount & when size changes ──
  const fitToViewport = useCallback(() => {
    const el = viewportRef.current
    if (!el) return
    const vw = el.clientWidth
    const vh = el.clientHeight
    if (vw === 0 || vh === 0) return
    const scaleX = (vw - 80) / artboardW
    const scaleY = (vh - 80) / artboardH
    const fit = clamp(Math.min(scaleX, scaleY), ZOOM_MIN, ZOOM_MAX)
    setZoom(fit)
    setPanX(0)
    setPanY(0)
  }, [artboardW, artboardH])

  useEffect(() => {
    const timer = setTimeout(fitToViewport, 50)
    return () => clearTimeout(timer)
  }, [fitToViewport])

  // ── Rebuild timeline when sceneData changes ──────────────────────
  useEffect(() => {
    const stage = stageRef.current
    if (!stage || !sceneData) return

    const prevTime = currentTimeRef.current
    const wasPlaying = isPlayingRef.current

    if (controllerRef.current) {
      controllerRef.current.destroy()
      controllerRef.current = null
    }

    const controller = buildTimeline(sceneData, stage)
    controllerRef.current = controller
    window.__motionController = controller

    if (controller) {
      controller.seek(prevTime)
      if (wasPlaying) {
        controller.play()
      } else {
        controller.pause()
      }
      setCurrentTime(prevTime)
      currentTimeRef.current = prevTime

      if (canvasRef.current && stageRef.current) {
        renderStageToCanvas(stageRef.current, canvasRef.current, background)
      }
    }

    return () => {
      if (controllerRef.current) {
        try {
          currentTimeRef.current = controllerRef.current.currentTime
        } catch (_) {}
        controllerRef.current.destroy()
        controllerRef.current = null
      }
    }
  }, [sceneData, background, engineMode])

  // ── RAF loop ─────────────────────────────────────────────────────
  useEffect(() => {
    let animId
    const updateProgress = () => {
      if (stageRef.current && canvasRef.current) {
        renderStageToCanvas(stageRef.current, canvasRef.current, background)
      }

      if (controllerRef.current && isPlayingRef.current) {
        let t = controllerRef.current.currentTime
        if (t >= durationRef.current) {
          // Reached the end: stop looping
          if (controllerRef.current.timeline) {
            controllerRef.current.timeline.pause()
          } else {
            controllerRef.current.pause()
          }
          t = durationRef.current
          setIsPlaying(false)
          isPlayingRef.current = false
        }
        currentTimeRef.current = t
        setCurrentTime(t)
      }
      animId = requestAnimationFrame(updateProgress)
    }

    animId = requestAnimationFrame(updateProgress)
    return () => cancelAnimationFrame(animId)
  }, [background])

  // ── Keyboard: Space key for panning ──────────────────────────────
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.code === 'Space' && !e.repeat) {
        const tag = document.activeElement?.tagName
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
        e.preventDefault()
        spaceHeldRef.current = true
        if (viewportRef.current) {
          viewportRef.current.style.cursor = 'grab'
        }
      }
    }
    const handleKeyUp = (e) => {
      if (e.code === 'Space') {
        spaceHeldRef.current = false
        if (viewportRef.current && !isPanningRef.current) {
          viewportRef.current.style.cursor = ''
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [])

  // ── Mouse handlers for panning ───────────────────────────────────
  const handleViewportMouseDown = useCallback(
    (e) => {
      const isMiddle = e.button === 1
      const isSpaceLeft = e.button === 0 && spaceHeldRef.current

      if (!isMiddle && !isSpaceLeft) return
      e.preventDefault()

      isPanningRef.current = true
      panStartRef.current = { x: e.clientX, y: e.clientY }
      panOriginRef.current = { x: panX, y: panY }

      if (viewportRef.current) {
        viewportRef.current.style.cursor = 'grabbing'
      }

      const onMouseMove = (moveEvent) => {
        if (!isPanningRef.current) return
        const dx = moveEvent.clientX - panStartRef.current.x
        const dy = moveEvent.clientY - panStartRef.current.y
        setPanX(panOriginRef.current.x + dx)
        setPanY(panOriginRef.current.y + dy)
      }

      const onMouseUp = () => {
        isPanningRef.current = false
        if (viewportRef.current) {
          viewportRef.current.style.cursor = spaceHeldRef.current ? 'grab' : ''
        }
        window.removeEventListener('mousemove', onMouseMove)
        window.removeEventListener('mouseup', onMouseUp)
      }

      window.addEventListener('mousemove', onMouseMove)
      window.addEventListener('mouseup', onMouseUp)
    },
    [panX, panY],
  )

  // ── Scroll handler for zooming ───────────────────────────────────
  const handleWheel = useCallback(
    (e) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()

      const el = viewportRef.current
      if (!el) return

      const rect = el.getBoundingClientRect()
      const mx = e.clientX - rect.left - rect.width / 2
      const my = e.clientY - rect.top - rect.height / 2

      setZoom((prevZoom) => {
        const direction = e.deltaY < 0 ? 1 : -1
        const newZoom = clamp(prevZoom + direction * ZOOM_STEP * prevZoom * 0.5, ZOOM_MIN, ZOOM_MAX)
        const scaleFactor = newZoom / prevZoom

        setPanX((prevPanX) => mx - scaleFactor * (mx - prevPanX))
        setPanY((prevPanY) => my - scaleFactor * (my - prevPanY))

        return newZoom
      })
    },
    [],
  )

  useEffect(() => {
    const el = viewportRef.current
    if (!el) return
    el.addEventListener('wheel', handleWheel, { passive: false })
    return () => el.removeEventListener('wheel', handleWheel)
  }, [handleWheel])

  // ── Close aspect menu when clicking outside ──────────────────────
  useEffect(() => {
    if (!showAspectMenu) return
    const handleClick = () => setShowAspectMenu(false)
    window.addEventListener('click', handleClick)
    return () => window.removeEventListener('click', handleClick)
  }, [showAspectMenu])

  // ── Playback controls ────────────────────────────────────────────
  const togglePlayPause = useCallback(() => {
    const ctrl = controllerRef.current
    if (!ctrl) return
    if (isPlaying) {
      ctrl.pause()
      setIsPlaying(false)
    } else {
      ctrl.play()
      setIsPlaying(true)
    }
  }, [isPlaying])

  const handleSkipStart = useCallback(() => {
    if (controllerRef.current) {
      controllerRef.current.seek(0)
      setCurrentTime(0)
      currentTimeRef.current = 0
    }
  }, [])

  const handleSkipEnd = useCallback(() => {
    if (controllerRef.current) {
      controllerRef.current.seek(duration)
      setCurrentTime(duration)
      currentTimeRef.current = duration
    }
  }, [duration])

  const handleScrub = useCallback(
    (e) => {
      const newTime = parseFloat(e.target.value)
      currentTimeRef.current = newTime
      setCurrentTime(newTime)
      if (controllerRef.current) {
        controllerRef.current.seek(newTime)
        if (stageRef.current && canvasRef.current) {
          renderStageToCanvas(stageRef.current, canvasRef.current, background)
        }
      }
    },
    [background],
  )

  const handleExport = useCallback(async () => {
    const ctrl = controllerRef.current
    const stage = stageRef.current
    const canvas = canvasRef.current
    if (!ctrl || !stage || !canvas || isExporting) return

    setIsExporting(true)
    setIsPlaying(false)
    setExportProgress(0)

    try {
      const filename = await exportVideo({
        controller: ctrl,
        stageEl: stage,
        canvasEl: canvas,
        background,
        onProgress: (p) => setExportProgress(p),
      })
      console.log(`🎬 Export complete: ${filename}`)
    } catch (err) {
      console.error('Export failed:', err)
      alert(`Export error: ${err.message}`)
    } finally {
      setIsExporting(false)
    }
  }, [isExporting, background])

  // ── Zoom controls ────────────────────────────────────────────────
  const handleZoomIn = useCallback(() => {
    setZoom((z) => clamp(z + ZOOM_STEP, ZOOM_MIN, ZOOM_MAX))
  }, [])

  const handleZoomOut = useCallback(() => {
    setZoom((z) => clamp(z - ZOOM_STEP, ZOOM_MIN, ZOOM_MAX))
  }, [])

  const handleZoom100 = useCallback(() => {
    setZoom(1.0)
    setPanX(0)
    setPanY(0)
  }, [])

  // ── Aspect ratio handler ─────────────────────────────────────────
  const handleAspectSelect = useCallback((preset) => {
    setShowAspectMenu(false)
    if (onAspectChange) {
      onAspectChange({ width: preset.w, height: preset.h })
    }
  }, [onAspectChange])

  // ── Shared button styles ─────────────────────────────────────────
  const hudBtnStyle = {
    background: 'transparent',
    border: 'none',
    color: 'rgba(255, 255, 255, 0.7)',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    padding: '4px',
  }

  const zoomBtnStyle = {
    background: 'transparent',
    border: 'none',
    color: 'rgba(255, 255, 255, 0.75)',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 28,
    height: 28,
    borderRadius: '6px',
    transition: 'background 0.15s',
  }

  const isDark = theme.mode === 'dark'
  const gridDotColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'
  const canvasBg = isDark ? '#1a1614' : '#f0e8e4'

  // Current aspect label
  const currentAspect = ASPECT_PRESETS.find(p => p.w === artboardW && p.h === artboardH)
  const aspectLabel = currentAspect ? currentAspect.label : `${artboardW}×${artboardH}`

  return (
    <div
      id="canvas-panel"
      ref={viewportRef}
      onMouseDown={handleViewportMouseDown}
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: canvasBg,
        backgroundImage: `radial-gradient(circle, ${gridDotColor} 1px, transparent 1px)`,
        backgroundSize: '20px 20px',
        userSelect: 'none',
      }}
    >
      {/* ═══ Transform Layer (pan + zoom) ═══ */}
      <div
        id="canvas-transform-layer"
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: `translate(${panX}px, ${panY}px) translate(-50%, -50%) scale(${zoom})`,
          transformOrigin: 'center center',
          willChange: 'transform',
        }}
      >
        {/* ═══ Artboard ═══ */}
        <div
          id="canvas-artboard"
          style={{
            width: `${artboardW}px`,
            height: `${artboardH}px`,
            position: 'relative',
            overflow: 'hidden',
            borderRadius: '4px',
            boxShadow: isDark
              ? '0 4px 40px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.06)'
              : '0 4px 40px rgba(0,0,0,0.15), 0 0 0 1px rgba(0,0,0,0.08)',
            backgroundColor: background,
          }}
        >
          {/* Background canvas — used for MediaRecorder capture */}
          <canvas
            id="motion-canvas"
            ref={canvasRef}
            width={artboardW}
            height={artboardH}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              display: 'block',
            }}
          />

          {/* Stage overlay — GSAP DOM elements render here */}
          <div
            id="motion-stage"
            ref={stageRef}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              display: engineMode === '3D' ? 'none' : 'block',
            }}
          />

          {/* 3D Placeholder Overlay */}
          {engineMode === '3D' && (
            <div style={{
              position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
              zIndex: 10
            }}>
              <Renderer3D sceneData={sceneData} background={background} />
            </div>
          )}
        </div>
      </div>

      {/* ═══ Aspect Ratio + Zoom Controls HUD (bottom-left) ═══ */}
      <div
        id="zoom-controls"
        style={{
          position: 'absolute',
          bottom: 80,
          left: 16,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 2,
          padding: '4px',
          background: 'rgba(46, 42, 39, 0.85)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderRadius: '12px',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          boxShadow: '0px 10px 30px rgba(46, 42, 39, 0.15)',
          zIndex: 110,
          userSelect: 'none',
        }}
      >
        {/* Aspect ratio button */}
        <div style={{ position: 'relative' }}>
          <button
            onClick={(e) => {
              e.stopPropagation()
              setShowAspectMenu(!showAspectMenu)
            }}
            title="Change Aspect Ratio"
            style={zoomBtnStyle}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.1)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>
              aspect_ratio
            </span>
          </button>

          {/* Aspect ratio dropdown */}
          {showAspectMenu && (
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                position: 'absolute',
                left: 36,
                bottom: 0,
                background: 'rgba(46, 42, 39, 0.95)',
                backdropFilter: 'blur(16px)',
                border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: '12px',
                padding: '4px',
                minWidth: 180,
                boxShadow: '0px 10px 30px rgba(46, 42, 39, 0.15)',
                zIndex: 120,
              }}
            >
              {ASPECT_PRESETS.map((preset) => {
                const isActive = preset.w === artboardW && preset.h === artboardH
                return (
                  <button
                    key={preset.label}
                    onClick={() => handleAspectSelect(preset)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      width: '100%',
                      padding: '6px 10px',
                      border: 'none',
                      borderRadius: '5px',
                      background: isActive ? 'rgba(255,107,53,0.2)' : 'transparent',
                      color: isActive ? '#ff6b35' : 'rgba(255,255,255,0.7)',
                      cursor: 'pointer',
                      fontFamily: '"Inter", sans-serif',
                      fontSize: '12px',
                      textAlign: 'left',
                      transition: 'background 0.12s',
                    }}
                    onMouseEnter={(e) => {
                      if (!isActive) e.currentTarget.style.background = 'rgba(255,255,255,0.08)'
                    }}
                    onMouseLeave={(e) => {
                      if (!isActive) e.currentTarget.style.background = 'transparent'
                    }}
                  >
                    {/* Mini preview box */}
                    <span style={{
                      display: 'inline-block',
                      width: preset.w > preset.h ? 20 : Math.round(20 * preset.w / preset.h),
                      height: preset.h > preset.w ? 20 : Math.round(20 * preset.h / preset.w),
                      border: `1.5px solid ${isActive ? '#ff6b35' : 'rgba(255,255,255,0.3)'}`,
                      borderRadius: '2px',
                      flexShrink: 0,
                    }} />
                    <span>{preset.label}</span>
                    <span style={{ 
                      marginLeft: 'auto', 
                      fontSize: '10px', 
                      opacity: 0.5,
                      fontFamily: '"JetBrains Mono", monospace',
                    }}>
                      {preset.w}×{preset.h}
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Divider */}
        <div
          style={{
            width: '18px',
            height: '1px',
            backgroundColor: 'rgba(255, 255, 255, 0.12)',
            margin: '2px 0',
          }}
        />

        <button
          onClick={handleZoomIn}
          title="Zoom In"
          style={zoomBtnStyle}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.1)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
        >
          <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
            add
          </span>
        </button>

        {/* Zoom percentage display */}
        <span
          style={{
            color: '#ffffff',
            fontFamily: '"JetBrains Mono", monospace',
            fontSize: '10px',
            padding: '2px 0',
            minWidth: 36,
            textAlign: 'center',
            opacity: 0.7,
          }}
        >
          {Math.round(zoom * 100)}%
        </span>

        <button
          onClick={handleZoomOut}
          title="Zoom Out"
          style={zoomBtnStyle}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.1)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
        >
          <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
            remove
          </span>
        </button>

        {/* Divider */}
        <div
          style={{
            width: '18px',
            height: '1px',
            backgroundColor: 'rgba(255, 255, 255, 0.12)',
            margin: '2px 0',
          }}
        />

        <button
          onClick={fitToViewport}
          title="Fit to Viewport"
          style={zoomBtnStyle}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.1)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
        >
          <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>
            fit_screen
          </span>
        </button>

        <button
          onClick={handleZoom100}
          title="Reset to 100%"
          style={{
            ...zoomBtnStyle,
            fontSize: '10px',
            fontFamily: '"JetBrains Mono", monospace',
            fontWeight: 600,
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.1)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
        >
          1:1
        </button>
      </div>

      {/* ═══ Artboard Size Label (top-right of artboard) ═══ */}
      <div
        style={{
          position: 'absolute',
          top: 12,
          right: 16,
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '4px 10px',
          background: 'rgba(46, 42, 39, 0.75)',
          backdropFilter: 'blur(8px)',
          borderRadius: '12px',
          border: '1px solid rgba(255,255,255,0.08)',
          zIndex: 110,
          userSelect: 'none',
        }}
      >
        <span className="material-symbols-outlined" style={{ fontSize: '14px', color: 'rgba(255,255,255,0.5)' }}>
          crop
        </span>
        <span style={{
          color: 'rgba(255,255,255,0.6)',
          fontFamily: '"JetBrains Mono", monospace',
          fontSize: '11px',
        }}>
          {aspectLabel}
        </span>
      </div>

      {/* ═══ Timeline Controls Overlay Bar (floating HUD) ═══ */}
      <div
        id="timeline-controls"
        style={{
          position: 'absolute',
          bottom: 20,
          left: '50%',
          transform: 'translateX(-50%)',
          width: '90%',
          maxWidth: 640,
          padding: '8px 16px',
          background: 'rgba(46, 42, 39, 0.88)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderRadius: '9999px',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          boxShadow: '0px 10px 30px rgba(46, 42, 39, 0.15)',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          zIndex: 100,
          userSelect: 'none',
        }}
      >
        {/* Skip Previous */}
        <button onClick={handleSkipStart} title="Skip to Start" style={hudBtnStyle}>
          <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>
            skip_previous
          </span>
        </button>

        {/* Play/Pause Button */}
        <button
          id="play-pause-btn"
          onClick={togglePlayPause}
          disabled={isExporting}
          title={isPlaying ? 'Pause' : 'Play'}
          style={{
            background: 'transparent',
            color: '#ab3500',
            border: 'none',
            borderRadius: '50%',
            width: 32,
            height: 32,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: isExporting ? 'not-allowed' : 'pointer',
            flexShrink: 0,
            transition: 'transform 0.1s',
          }}
          onMouseDown={(e) =>
            !isExporting && (e.currentTarget.style.transform = 'scale(0.92)')
          }
          onMouseUp={(e) =>
            !isExporting && (e.currentTarget.style.transform = 'scale(1)')
          }
        >
          <span className="material-symbols-outlined" style={{ fontSize: '32px' }}>
            {isPlaying ? 'pause_circle' : 'play_circle'}
          </span>
        </button>

        {/* Skip Next */}
        <button onClick={handleSkipEnd} title="Skip to End" style={hudBtnStyle}>
          <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>
            skip_next
          </span>
        </button>

        {/* Divider */}
        <div
          style={{
            width: '1px',
            height: '16px',
            backgroundColor: 'rgba(255, 255, 255, 0.15)',
          }}
        />

        {/* Scrub Slider */}
        <input
          type="range"
          id="motion-scrubber"
          min={0}
          max={duration}
          step={0.01}
          value={currentTime}
          onChange={handleScrub}
          disabled={isExporting}
        />

        {/* Time Readout */}
        <span
          id="time-readout"
          style={{
            color: '#ffffff',
            fontFamily: '"JetBrains Mono", monospace',
            fontSize: '12px',
            flexShrink: 0,
            minWidth: 85,
            textAlign: 'right',
          }}
        >
          {currentTime.toFixed(2)}s / {duration.toFixed(2)}s
        </span>

        {/* Export Button */}
        <button
          id="export-btn"
          onClick={handleExport}
          disabled={isExporting}
          style={{
            background: 'rgba(255, 255, 255, 0.12)',
            color: '#ffffff',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            borderRadius: '9999px',
            padding: '0 14px',
            height: 32,
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            cursor: isExporting ? 'wait' : 'pointer',
            fontWeight: 600,
            fontSize: '12px',
            fontFamily: '"Plus Jakarta Sans", sans-serif',
            flexShrink: 0,
            transition: 'background 0.2s',
          }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>
            download
          </span>
          <span>
            {isExporting
              ? `Exporting (${Math.round(exportProgress * 100)}%)`
              : 'Export'}
          </span>
        </button>
      </div>
    </div>
  )
}

export default CanvasPanel
