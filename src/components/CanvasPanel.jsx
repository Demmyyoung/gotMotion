import { useRef, useEffect, useState, useCallback } from 'react'
import { buildTimeline } from '../engine/renderer.js'
import { exportVideo, renderStageToCanvas } from '../engine/exporter.js'
import { LIGHT_THEME } from '../theme/theme.js'

/**
 * CanvasPanel
 * Center viewport panel with Stitch player controls (Material Symbols icons, zero emojis).
 */
function CanvasPanel({ sceneData, theme = LIGHT_THEME }) {
  const canvasRef = useRef(null)
  const stageRef = useRef(null)
  const controllerRef = useRef(null)

  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [isExporting, setIsExporting] = useState(false)
  const [exportProgress, setExportProgress] = useState(0)

  const isPlayingRef = useRef(false)
  const currentTimeRef = useRef(0)

  const duration = controllerRef.current?.sceneDuration || controllerRef.current?.entranceDuration || sceneData?.scene?.duration || 3
  const background = sceneData?.scene?.background || '#16213E'

  useEffect(() => {
    isPlayingRef.current = isPlaying
  }, [isPlaying])

  /**
   * Rebuild timeline when sceneData changes.
   */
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
  }, [sceneData, background])

  /**
   * Smooth RAF loop
   */
  useEffect(() => {
    let animId
    const updateProgress = () => {
      if (stageRef.current && canvasRef.current) {
        renderStageToCanvas(stageRef.current, canvasRef.current, background)
      }

      if (controllerRef.current && isPlayingRef.current) {
        const t = controllerRef.current.currentTime
        currentTimeRef.current = t
        setCurrentTime(t)
      }
      animId = requestAnimationFrame(updateProgress)
    }

    animId = requestAnimationFrame(updateProgress)
    return () => cancelAnimationFrame(animId)
  }, [background])

  /**
   * Play / Pause toggle
   */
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

  /**
   * Skip to start / end
   */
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

  /**
   * Scrub slider handler
   */
  const handleScrub = useCallback((e) => {
    const newTime = parseFloat(e.target.value)
    currentTimeRef.current = newTime
    setCurrentTime(newTime)
    if (controllerRef.current) {
      controllerRef.current.seek(newTime)
      if (stageRef.current && canvasRef.current) {
        renderStageToCanvas(stageRef.current, canvasRef.current, background)
      }
    }
  }, [background])

  /**
   * Export handler
   */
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

  return (
    <div id="canvas-panel" style={{ width: '100%', height: '100%', position: 'relative', overflow: 'hidden' }}>
      {/* Background canvas — used for MediaRecorder capture */}
      <canvas
        id="motion-canvas"
        ref={canvasRef}
        width={800}
        height={600}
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
        }}
      />

      {/* Timeline Controls Overlay Bar (Stitch Design System — Zero Emojis) */}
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
          background: 'rgba(15, 23, 42, 0.88)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderRadius: '9999px',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          zIndex: 100,
          userSelect: 'none',
        }}
      >
        {/* Skip Previous */}
        <button
          onClick={handleSkipStart}
          title="Skip to Start"
          style={{
            background: 'transparent',
            border: 'none',
            color: 'rgba(255, 255, 255, 0.7)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            padding: '4px',
          }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>
            skip_previous
          </span>
        </button>

        {/* Play/Pause Button (Material Symbols Icon) */}
        <button
          id="play-pause-btn"
          onClick={togglePlayPause}
          disabled={isExporting}
          title={isPlaying ? 'Pause' : 'Play'}
          style={{
            background: 'transparent',
            color: '#fe6a34',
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
          onMouseDown={(e) => !isExporting && (e.currentTarget.style.transform = 'scale(0.92)')}
          onMouseUp={(e) => !isExporting && (e.currentTarget.style.transform = 'scale(1)')}
        >
          <span className="material-symbols-outlined" style={{ fontSize: '32px' }}>
            {isPlaying ? 'pause_circle' : 'play_circle'}
          </span>
        </button>

        {/* Skip Next */}
        <button
          onClick={handleSkipEnd}
          title="Skip to End"
          style={{
            background: 'transparent',
            border: 'none',
            color: 'rgba(255, 255, 255, 0.7)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            padding: '4px',
          }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>
            skip_next
          </span>
        </button>

        {/* Divider */}
        <div style={{ width: '1px', height: '16px', backgroundColor: 'rgba(255, 255, 255, 0.15)' }} />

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

        {/* Export Button (No Emoji) */}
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
          <span>{isExporting ? `Exporting (${Math.round(exportProgress * 100)}%)` : 'Export'}</span>
        </button>
      </div>
    </div>
  )
}

export default CanvasPanel
