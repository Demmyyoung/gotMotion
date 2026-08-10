import React, { useState, useEffect, useCallback } from 'react'
import { LIGHT_THEME } from '../theme/theme'

/**
 * InspectorPanel
 * Right panel matching the Stitch "Motion Scripting Studio" design with theme support.
 */
function InspectorPanel({ sceneData, theme = LIGHT_THEME }) {
  const [activeTab, setActiveTab] = useState('inspector') // 'inspector' | 'layers'
  const [opacity, setOpacity] = useState(100)
  const [posX, setPosX] = useState(960)
  const [posY, setPosY] = useState(540)
  const [easing, setEasing] = useState('expo.out')
  const [delay, setDelay] = useState(0.3)

  // Timeline tracks state
  const [tracks, setTracks] = useState([
    {
      id: 'track_text',
      type: 'text',
      clips: [{ id: 'clip_genie', start: 0.2, duration: 0.9, sceneId: 'text_genie' }],
    },
    {
      id: 'track_shape',
      type: 'shape',
      clips: [{ id: 'clip_pill', start: 0.5, duration: 2.0, sceneId: 'shape_pill' }],
    },
    {
      id: 'track_audio',
      type: 'audio',
      clips: [],
    },
  ])

  const genId = () => Math.random().toString(36).substr(2, 9)

  const addClip = useCallback((trackId, start, duration, sceneId) => {
    setTracks((prev) =>
      prev.map((track) => {
        if (track.id === trackId) {
          return {
            ...track,
            clips: [...track.clips, { id: genId(), start, duration, sceneId }],
          }
        }
        return track
      })
    )
  }, [])

  const deleteClip = useCallback((clipId) => {
    setTracks((prev) =>
      prev.map((track) => ({
        ...track,
        clips: track.clips.filter((c) => c.id !== clipId),
      }))
    )
  }, [])

  const duplicateClip = useCallback((clipId) => {
    setTracks((prev) =>
      prev.map((track) => {
        const clipIndex = track.clips.findIndex((c) => c.id === clipId)
        if (clipIndex === -1) return track

        const original = track.clips[clipIndex]
        const newClip = {
          ...original,
          id: genId(),
          start: original.start + original.duration,
        }

        const newClips = [...track.clips]
        newClips.splice(clipIndex + 1, 0, newClip)
        return { ...track, clips: newClips }
      })
    )
  }, [])

  const splitClip = useCallback((clipId, splitTime) => {
    setTracks((prev) =>
      prev.map((track) => {
        const clipIndex = track.clips.findIndex((c) => c.id === clipId)
        if (clipIndex === -1) return track

        const original = track.clips[clipIndex]
        if (splitTime <= original.start || splitTime >= original.start + original.duration) {
          console.warn('Split time outside bounds')
          return track
        }

        const firstHalf = { ...original, duration: splitTime - original.start }
        const secondHalf = {
          ...original,
          id: genId(),
          start: splitTime,
          duration: original.duration - (splitTime - original.start),
        }

        const newClips = [...track.clips]
        newClips.splice(clipIndex, 1, firstHalf, secondHalf)
        return { ...track, clips: newClips }
      })
    )
  }, [])

  useEffect(() => {
    window.__timelineAPI = {
      getState: () => tracks,
      addClip,
      deleteClip,
      duplicateClip,
      splitClip,
    }
    return () => {
      delete window.__timelineAPI
    }
  }, [tracks, addClip, deleteClip, duplicateClip, splitClip])

  const firstElement = sceneData?.elements?.[0]
  const elementValue = firstElement?.value || 'Genie'

  return (
    <div
      id="right-panel"
      style={{
        width: '100%',
        height: '100%',
        backgroundColor: theme.bgPanel,
        borderLeft: `1px solid ${theme.border}`,
        display: 'flex',
        flexDirection: 'column',
        boxSizing: 'border-box',
        overflow: 'hidden',
        userSelect: 'none',
        transition: 'background-color 0.25s, border-color 0.25s',
      }}
    >
      {/* Tabs Header */}
      <div
        style={{
          display: 'flex',
          borderBottom: `1px solid ${theme.border}`,
          backgroundColor: theme.bgHeader,
        }}
      >
        <button
          onClick={() => setActiveTab('layers')}
          style={{
            flex: 1,
            padding: '10px 0',
            fontFamily: '"Plus Jakarta Sans", sans-serif',
            fontSize: '12px',
            fontWeight: activeTab === 'layers' ? 700 : 600,
            color: activeTab === 'layers' ? theme.accentPrimary : theme.textSecondary,
            backgroundColor: activeTab === 'layers' ? theme.bgPanel : 'transparent',
            border: 'none',
            borderBottom: activeTab === 'layers' ? `2px solid ${theme.accentPrimary}` : '2px solid transparent',
            cursor: 'pointer',
            transition: 'all 0.15s',
          }}
        >
          Layers
        </button>
        <button
          onClick={() => setActiveTab('inspector')}
          style={{
            flex: 1,
            padding: '10px 0',
            fontFamily: '"Plus Jakarta Sans", sans-serif',
            fontSize: '12px',
            fontWeight: activeTab === 'inspector' ? 700 : 600,
            color: activeTab === 'inspector' ? theme.accentPrimary : theme.textSecondary,
            backgroundColor: activeTab === 'inspector' ? theme.bgPanel : 'transparent',
            border: 'none',
            borderBottom: activeTab === 'inspector' ? `2px solid ${theme.accentPrimary}` : '2px solid transparent',
            cursor: 'pointer',
            transition: 'all 0.15s',
          }}
        >
          Inspector
        </button>
      </div>

      {/* Tab Content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px' }}>
        {activeTab === 'inspector' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Header / Selected Node */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span className="material-symbols-outlined" style={{ color: theme.accentPrimary, fontSize: '20px' }}>
                text_fields
              </span>
              <span
                style={{
                  fontFamily: '"Plus Jakarta Sans", sans-serif',
                  fontSize: '15px',
                  fontWeight: 600,
                  color: theme.textPrimary,
                }}
              >
                {elementValue} Text
              </span>
            </div>

            <hr style={{ border: 'none', borderTop: `1px solid ${theme.border}`, margin: 0 }} />

            {/* Transform Group */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span
                  style={{
                    fontFamily: '"Plus Jakarta Sans", sans-serif',
                    fontSize: '11px',
                    fontWeight: 700,
                    color: theme.textSecondary,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                >
                  Transform
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                {/* Position X */}
                <div
                  style={{
                    backgroundColor: theme.bgSurface,
                    borderRadius: '12px',
                    padding: '8px 10px',
                    border: `1px solid ${theme.border}`,
                    boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.02)',
                  }}
                >
                  <span style={{ fontFamily: '"Plus Jakarta Sans", sans-serif', fontSize: '11px', color: theme.textSecondary, display: 'block', marginBottom: '2px' }}>
                    X
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    <input
                      type="number"
                      value={posX}
                      onChange={(e) => setPosX(Number(e.target.value))}
                      style={{
                        width: '100%',
                        background: 'transparent',
                        border: 'none',
                        outline: 'none',
                        fontFamily: '"JetBrains Mono", monospace',
                        fontSize: '13px',
                        color: theme.textPrimary,
                      }}
                    />
                    <span style={{ fontSize: '11px', color: theme.textMuted }}>px</span>
                  </div>
                </div>

                {/* Position Y */}
                <div
                  style={{
                    backgroundColor: theme.bgSurface,
                    borderRadius: '12px',
                    padding: '8px 10px',
                    border: `1px solid ${theme.border}`,
                    boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.02)',
                  }}
                >
                  <span style={{ fontFamily: '"Plus Jakarta Sans", sans-serif', fontSize: '11px', color: theme.textSecondary, display: 'block', marginBottom: '2px' }}>
                    Y
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    <input
                      type="number"
                      value={posY}
                      onChange={(e) => setPosY(Number(e.target.value))}
                      style={{
                        width: '100%',
                        background: 'transparent',
                        border: 'none',
                        outline: 'none',
                        fontFamily: '"JetBrains Mono", monospace',
                        fontSize: '13px',
                        color: theme.textPrimary,
                      }}
                    />
                    <span style={{ fontSize: '11px', color: theme.textMuted }}>px</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Appearance Group */}
            <div>
              <span
                style={{
                  fontFamily: '"Plus Jakarta Sans", sans-serif',
                  fontSize: '11px',
                  fontWeight: 700,
                  color: theme.textSecondary,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: '8px',
                  display: 'block',
                }}
              >
                Appearance
              </span>
              <div
                style={{
                  backgroundColor: theme.bgSurface,
                  borderRadius: '12px',
                  padding: '12px',
                  border: `1px solid ${theme.border}`,
                  boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.02)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontFamily: '"Plus Jakarta Sans", sans-serif', fontSize: '13px', color: theme.textPrimary }}>
                    Opacity
                  </span>
                  <span
                    style={{
                      fontFamily: '"JetBrains Mono", monospace',
                      fontSize: '11px',
                      color: theme.textSecondary,
                      backgroundColor: theme.bgVariant,
                      padding: '2px 6px',
                      borderRadius: '4px',
                    }}
                  >
                    {opacity}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={opacity}
                  onChange={(e) => setOpacity(Number(e.target.value))}
                  style={{ width: '100%', accentColor: theme.accentPrimary, cursor: 'pointer' }}
                />
              </div>
            </div>

            {/* Animation Group */}
            <div>
              <span
                style={{
                  fontFamily: '"Plus Jakarta Sans", sans-serif',
                  fontSize: '11px',
                  fontWeight: 700,
                  color: theme.textSecondary,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: '8px',
                  display: 'block',
                }}
              >
                Animation
              </span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    backgroundColor: theme.bgSurface,
                    borderRadius: '12px',
                    padding: '8px 12px',
                    border: `1px solid ${theme.border}`,
                    boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.02)',
                  }}
                >
                  <span style={{ fontFamily: '"Plus Jakarta Sans", sans-serif', fontSize: '13px', color: theme.textPrimary }}>
                    Easing
                  </span>
                  <select
                    value={easing}
                    onChange={(e) => setEasing(e.target.value)}
                    style={{
                      backgroundColor: theme.bgVariant,
                      border: 'none',
                      borderRadius: '4px',
                      fontSize: '12px',
                      padding: '4px 8px',
                      color: theme.textPrimary,
                      outline: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    <option value="expo.out">Expo Out</option>
                    <option value="power2.out">Ease-in-out</option>
                    <option value="none">Linear</option>
                    <option value="bounce.out">Spring / Bounce</option>
                  </select>
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    backgroundColor: theme.bgSurface,
                    borderRadius: '12px',
                    padding: '8px 12px',
                    border: `1px solid ${theme.border}`,
                    boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.02)',
                  }}
                >
                  <span style={{ fontFamily: '"Plus Jakarta Sans", sans-serif', fontSize: '13px', color: theme.textPrimary }}>
                    Delay
                  </span>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      backgroundColor: theme.bgVariant,
                      borderRadius: '4px',
                      padding: '2px 6px',
                    }}
                  >
                    <input
                      type="number"
                      step="0.1"
                      value={delay}
                      onChange={(e) => setDelay(Number(e.target.value))}
                      style={{
                        width: '36px',
                        background: 'transparent',
                        border: 'none',
                        outline: 'none',
                        fontSize: '12px',
                        textAlign: 'center',
                        color: theme.textPrimary,
                        fontFamily: '"JetBrains Mono", monospace',
                      }}
                    />
                    <span style={{ fontSize: '11px', color: theme.textMuted }}>s</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Layers Tab */
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <span
              style={{
                fontFamily: '"Plus Jakarta Sans", sans-serif',
                fontSize: '11px',
                fontWeight: 700,
                color: theme.textSecondary,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              Timeline Tracks
            </span>

            {tracks.map((track) => (
              <div
                key={track.id}
                style={{
                  backgroundColor: theme.bgSurface,
                  borderRadius: '12px',
                  padding: '10px',
                  border: `1px solid ${theme.border}`,
                  boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.02)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span
                    style={{
                      fontFamily: '"Plus Jakarta Sans", sans-serif',
                      fontSize: '12px',
                      fontWeight: 600,
                      color: theme.textPrimary,
                    }}
                  >
                    {track.id} ({track.type})
                  </span>
                  <button
                    onClick={() => addClip(track.id, 0, 2, 'new_clip')}
                    style={{
                      backgroundColor: theme.bgVariant,
                      border: 'none',
                      borderRadius: '4px',
                      padding: '2px 8px',
                      fontSize: '11px',
                      color: theme.accentPrimary,
                      cursor: 'pointer',
                      fontWeight: 600,
                    }}
                  >
                    + Add Clip
                  </button>
                </div>

                {track.clips.length === 0 ? (
                  <span style={{ fontSize: '11px', color: theme.textMuted }}>No clips</span>
                ) : (
                  track.clips.map((clip) => (
                    <div
                      key={clip.id}
                      style={{
                        backgroundColor: theme.bgVariant,
                        border: `1px solid ${theme.accentSecondary}`,
                        borderRadius: '4px',
                        padding: '6px',
                        fontSize: '11px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <span
                        style={{
                          fontFamily: '"JetBrains Mono", monospace',
                          color: theme.textPrimary,
                          fontWeight: 600,
                        }}
                      >
                        {clip.id} ({clip.start}s–{clip.start + clip.duration}s)
                      </span>
                      <div style={{ display: 'flex', gap: '4px' }}>
                        <button
                          onClick={() => duplicateClip(clip.id)}
                          title="Duplicate Clip"
                          style={{ border: 'none', background: 'transparent', color: theme.accentPrimary, cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>
                            content_copy
                          </span>
                        </button>
                        <button
                          onClick={() => deleteClip(clip.id)}
                          title="Delete Clip"
                          style={{ border: 'none', background: 'transparent', color: '#ba1a1a', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>
                            close
                          </span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default InspectorPanel
