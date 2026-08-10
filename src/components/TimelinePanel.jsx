import React, { useRef, useEffect, useState, useCallback } from 'react'
import { LIGHT_THEME } from '../theme/theme'
import { ENTRANCE_PRESETS } from '../engine/presets'

// ─── Color palette for element tracks ─────────────────────────────────
const TRACK_COLORS = {
  text:      { bg: 'rgba(59, 130, 246, 0.15)', accent: '#3B82F6' },
  shape:     { bg: 'rgba(255, 107, 53, 0.15)',  accent: '#FF6B35' },
  image:     { bg: 'rgba(16, 185, 129, 0.15)',  accent: '#10B981' },
  group:     { bg: 'rgba(168, 85, 247, 0.15)',  accent: '#A855F7' },
  particles: { bg: 'rgba(236, 72, 153, 0.15)',  accent: '#EC4899' },
  camera:    { bg: 'rgba(99, 102, 241, 0.15)',  accent: '#6366F1' },
}

const TRACK_ICONS = {
  text:      'text_fields',
  shape:     'shape_line',
  image:     'image',
  group:     'folder',
  particles: 'auto_awesome',
  camera:    'videocam',
}

const TRACK_HEIGHT = 38
const HEADER_WIDTH = 170
const PX_PER_SECOND = 120 // How many pixels wide one second is

/**
 * TimelinePanel
 * Bottom timeline — dynamically reads sceneData and renders
 * one track per element with draggable animation clips.
 */
function TimelinePanel({ sceneData, theme = LIGHT_THEME, code, onTimelineEdit }) {
  const tracksContainerRef = useRef(null)
  const [playheadTime, setPlayheadTime] = useState(0)
  const [isScrubbing, setIsScrubbing] = useState(false)
  const rafRef = useRef(null)
  const scrubStartXRef = useRef(0)
  const scrubStartTimeRef = useRef(0)

  // Scene duration from parsed data
  const sceneDuration = sceneData?.scene?.duration ?? 3
  const trackWidth = sceneDuration * PX_PER_SECOND

  const handleScrubMouseDown = useCallback((e) => {
    e.preventDefault()
    setIsScrubbing(true)
    scrubStartXRef.current = e.clientX
    
    const ctrl = window.__motionController
    if (ctrl) {
      scrubStartTimeRef.current = ctrl.currentTime ?? 0
      ctrl.pause() // Stop playback if playing
    } else {
      scrubStartTimeRef.current = 0
    }

    const handleMouseMove = (e) => {
      const dx = e.clientX - scrubStartXRef.current
      const dSeconds = dx / PX_PER_SECOND
      let newTime = scrubStartTimeRef.current + dSeconds
      newTime = Math.max(0, Math.min(sceneDuration, newTime))
      
      if (window.__motionController) {
        window.__motionController.seek(newTime)
      }
    }

    const handleMouseUp = () => {
      setIsScrubbing(false)
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
  }, [sceneDuration])

  // ── Playhead sync with GSAP timeline ──────────────────────────
  useEffect(() => {
    const tick = () => {
      const ctrl = window.__motionController
      if (ctrl) {
        setPlayheadTime(ctrl.currentTime ?? 0)
      }
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [])

  // ── Build track data from sceneData ───────────────────────────
  const tracks = []
  if (sceneData) {
    // Element tracks
    sceneData.elements?.forEach((el, elIdx) => {
      const anims = el.animations || []
      tracks.push({
        type: el.type,
        label: el.type === 'particles'
          ? `Particles (${el.properties.count ?? 20})`
          : `${el.type.charAt(0).toUpperCase() + el.type.slice(1)}: ${el.value || ''}`,
        elementIndex: elIdx,
        animations: anims.map((a, aIdx) => ({
          preset: a.preset,
          delay: a.delay ?? 0,
          duration: a.duration ?? (ENTRANCE_PRESETS[a.preset]?.defaults?.duration ?? 0.8),
          isLoop: !!a.loop,
          animIndex: aIdx,
        })),
      })
    })

    // Camera track
    if (sceneData.camera?.animations?.length > 0) {
      tracks.push({
        type: 'camera',
        label: 'Camera',
        elementIndex: -1, // Will be handled specially in codePatcher
        animations: sceneData.camera.animations.map((a, aIdx) => ({
          preset: a.preset,
          delay: a.delay ?? 0,
          duration: a.duration ?? 1,
          isLoop: false,
          animIndex: aIdx,
        })),
      })
    }
  }

  // ── Time ruler ticks ──────────────────────────────────────────
  const ticks = []
  for (let t = 0; t <= sceneDuration; t += 0.5) {
    const isWhole = t === Math.floor(t)
    ticks.push(
      <div
        key={t}
        style={{
          position: 'absolute',
          left: `${t * PX_PER_SECOND}px`,
          top: 0,
          width: '1px',
          height: isWhole ? '100%' : '50%',
          backgroundColor: isWhole ? theme.border : `${theme.border}80`,
          zIndex: 1,
        }}
      >
        {isWhole && (
          <span
            style={{
              position: 'absolute',
              top: '-18px',
              left: '-12px',
              fontFamily: '"JetBrains Mono", monospace',
              fontSize: '10px',
              color: theme.textMuted,
              userSelect: 'none',
            }}
          >
            {`${Math.floor(t / 60).toString().padStart(2, '0')}:${(t % 60).toString().padStart(2, '0')}`}
          </span>
        )}
      </div>
    )
  }

  return (
    <section
      id="bottom-timeline"
      style={{
        height: '100%',
        backgroundColor: theme.bgPanel,
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0,
        boxSizing: 'border-box',
        overflow: 'hidden',
        userSelect: 'none',
        transition: 'background-color 0.25s, border-color 0.25s',
      }}
    >
      {/* Timeline Toolbar Header */}
      <div
        style={{
          padding: '4px 16px',
          borderBottom: `1px solid ${theme.border}`,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          backgroundColor: theme.bgHeader,
          height: '32px',
          boxSizing: 'border-box',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span
            className="material-symbols-outlined"
            style={{ fontSize: '16px', color: theme.accentPrimary }}
          >
            view_timeline
          </span>
          <span
            style={{
              fontFamily: '"Plus Jakarta Sans", sans-serif',
              fontSize: '12px',
              fontWeight: 700,
              color: theme.textPrimary,
            }}
          >
            Timeline
          </span>
          <span
            style={{
              fontFamily: '"JetBrains Mono", monospace',
              fontSize: '10px',
              color: theme.textMuted,
              backgroundColor: theme.bgSurface,
              padding: '2px 8px',
              borderRadius: '4px',
            }}
          >
            {sceneDuration.toFixed(1)}s
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span
            style={{
              fontFamily: '"JetBrains Mono", monospace',
              fontSize: '10px',
              color: theme.accentPrimary,
              fontWeight: 600,
            }}
          >
            {playheadTime.toFixed(2)}s
          </span>
        </div>
      </div>

      {/* Tracks Area */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* Track Headers Column (fixed) */}
        <div
          style={{
            width: `${HEADER_WIDTH}px`,
            backgroundColor: theme.bgPanel,
            borderRight: `1px solid ${theme.border}`,
            display: 'flex',
            flexDirection: 'column',
            flexShrink: 0,
            zIndex: 10,
            overflow: 'hidden',
          }}
        >
          {/* Ruler header spacer */}
          <div style={{ height: '22px', borderBottom: `1px solid ${theme.border}`, flexShrink: 0 }} />

          {/* Track headers */}
          {tracks.map((track, i) => (
            <div
              key={i}
              style={{
                height: `${TRACK_HEIGHT}px`,
                borderBottom: `1px solid ${theme.border}`,
                display: 'flex',
                alignItems: 'center',
                padding: '0 10px',
                gap: '6px',
                flexShrink: 0,
              }}
            >
              <span
                className="material-symbols-outlined"
                style={{
                  fontSize: '16px',
                  color: TRACK_COLORS[track.type]?.accent ?? theme.textMuted,
                }}
              >
                {TRACK_ICONS[track.type] || 'layers'}
              </span>
              <span
                style={{
                  fontFamily: '"Plus Jakarta Sans", sans-serif',
                  fontSize: '11px',
                  color: theme.textPrimary,
                  fontWeight: 600,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  flex: 1,
                }}
              >
                {track.label}
              </span>
            </div>
          ))}

          {/* Empty state */}
          {tracks.length === 0 && (
            <div style={{
              flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: theme.textMuted, fontSize: '11px',
              fontFamily: '"Plus Jakarta Sans", sans-serif',
            }}>
              No elements
            </div>
          )}
        </div>

        {/* Track Timeline Scrollable Area */}
        <div
          ref={tracksContainerRef}
          style={{
            flex: 1,
            position: 'relative',
            overflowX: 'auto',
            overflowY: 'hidden',
            backgroundColor: theme.bgApp,
          }}
        >
          {/* Time Ruler Row */}
          <div style={{
            height: '22px',
            position: 'relative',
            borderBottom: `1px solid ${theme.border}`,
            minWidth: `${trackWidth + 40}px`,
            flexShrink: 0,
          }}>
            {ticks}
          </div>

          {/* Track rows */}
          {tracks.map((track, trackIdx) => (
            <TrackRow
              key={trackIdx}
              track={track}
              sceneDuration={sceneDuration}
              trackWidth={trackWidth}
              theme={theme}
              onClipDrag={onTimelineEdit}
            />
          ))}

          {/* Playhead */}
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: `${playheadTime * PX_PER_SECOND}px`,
              width: '2px',
              height: '100%',
              backgroundColor: theme.accentPrimary,
              zIndex: 20,
              pointerEvents: 'none',
              transition: isScrubbing ? 'none' : 'left 0.05s linear',
            }}
          >
            {/* Playhead handle */}
            <div 
              onMouseDown={handleScrubMouseDown}
              style={{
                position: 'absolute',
                top: 0,
                left: '-5px',
                width: '12px',
                height: '12px',
                backgroundColor: theme.accentPrimary,
                borderRadius: '0 0 6px 6px',
                clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
                pointerEvents: 'auto',
                cursor: 'ew-resize',
              }} 
            />
          </div>
        </div>
      </div>
    </section>
  )
}

// ─── Individual Track Row ───────────────────────────────────────────

function TrackRow({ track, sceneDuration, trackWidth, theme, onClipDrag }) {
  return (
    <div
      style={{
        height: `${TRACK_HEIGHT}px`,
        borderBottom: `1px solid ${theme.border}`,
        position: 'relative',
        minWidth: `${trackWidth + 40}px`,
        flexShrink: 0,
      }}
    >
      {track.animations.map((anim, clipIdx) => (
        <ClipBlock
          key={clipIdx}
          anim={anim}
          track={track}
          sceneDuration={sceneDuration}
          theme={theme}
          onDragEnd={(newDelay) => {
            if (onClipDrag) {
              onClipDrag(track.elementIndex, anim.animIndex, { delay: newDelay })
            }
          }}
        />
      ))}
    </div>
  )
}

// ─── Draggable Clip Block ───────────────────────────────────────────

function ClipBlock({ anim, track, sceneDuration, theme, onDragEnd }) {
  const clipRef = useRef(null)
  const [isDragging, setIsDragging] = useState(false)
  const [dragOffset, setDragOffset] = useState(0)
  const startX = useRef(0)
  const startDelay = useRef(0)

  const colors = TRACK_COLORS[track.type] || TRACK_COLORS.shape
  const left = (anim.delay / sceneDuration) * (sceneDuration * PX_PER_SECOND)
  const currentLeft = isDragging ? (startDelay.current * PX_PER_SECOND) + dragOffset : left
  
  const width = Math.max(
    anim.isLoop
      ? (sceneDuration - anim.delay) * PX_PER_SECOND // Loops extend to end
      : anim.duration * PX_PER_SECOND,
    24 // minimum width
  )

  const handleMouseDown = useCallback((e) => {
    e.preventDefault()
    setIsDragging(true)
    startX.current = e.clientX
    startDelay.current = anim.delay

    const handleMouseMove = (e) => {
      const dx = e.clientX - startX.current
      const dSeconds = dx / PX_PER_SECOND
      // Snap to 0.1s intervals for a cleaner grid feel
      const newDelay = Math.max(0, Math.round((startDelay.current + dSeconds) * 10) / 10)
      
      // Calculate visual offset based on the SNAPPED time difference
      const snappedDx = (newDelay - startDelay.current) * PX_PER_SECOND
      setDragOffset(snappedDx)

      // Live update while dragging
      if (onDragEnd) {
        onDragEnd(newDelay)
      }
    }

    const handleMouseUp = () => {
      setIsDragging(false)
      setDragOffset(0)
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
  }, [anim.delay, onDragEnd])

  return (
    <div
      ref={clipRef}
      onMouseDown={handleMouseDown}
      style={{
        position: 'absolute',
        top: '4px',
        left: `${currentLeft}px`,
        width: `${width}px`,
        height: `${TRACK_HEIGHT - 8}px`,
        backgroundColor: colors.bg,
        borderLeft: `3px solid ${colors.accent}`,
        borderRadius: '4px',
        display: 'flex',
        alignItems: 'center',
        padding: '0 8px',
        cursor: isDragging ? 'grabbing' : 'grab',
        zIndex: isDragging ? 15 : 5,
        boxShadow: isDragging ? `0 4px 12px rgba(0,0,0,0.15)` : 'none',
        transition: 'box-shadow 0.15s',
        overflow: 'visible', // allow tooltip to show outside
      }}
    >
      {/* Floating Timer Tooltip (visible only while dragging) */}
      {isDragging && (
        <div style={{
          position: 'absolute',
          top: '-24px',
          left: '0px',
          backgroundColor: theme.bgSurface,
          border: `1px solid ${theme.border}`,
          padding: '2px 6px',
          borderRadius: '4px',
          fontFamily: '"JetBrains Mono", monospace',
          fontSize: '10px',
          color: theme.accentPrimary,
          fontWeight: 'bold',
          pointerEvents: 'none',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
        }}>
          {anim.delay.toFixed(1)}s
        </div>
      )}
      <span
        style={{
          fontFamily: '"JetBrains Mono", monospace',
          fontSize: '10px',
          fontWeight: 600,
          color: colors.accent,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {anim.isLoop ? `[LOOP] ${anim.preset}` : anim.preset}
      </span>

      {/* Duration label on the right */}
      {width > 60 && (
        <span
          style={{
            marginLeft: 'auto',
            fontFamily: '"JetBrains Mono", monospace',
            fontSize: '9px',
            color: theme.textMuted,
            flexShrink: 0,
          }}
        >
          {anim.isLoop ? '∞' : `${anim.duration.toFixed(1)}s`}
        </span>
      )}

      {/* Keyframe diamond */}
      <div
        style={{
          position: 'absolute',
          left: '0px',
          top: '50%',
          transform: 'translate(-50%, -50%) rotate(45deg)',
          width: '7px',
          height: '7px',
          backgroundColor: colors.accent,
          borderRadius: '1px',
          boxShadow: `0 0 4px ${colors.accent}40`,
        }}
      />
    </div>
  )
}

export default TimelinePanel
