import { useState, useEffect, useCallback } from 'react'

/**
 * RightPanel
 * Timeline multi-track state logic and unstyled rendering.
 */
function RightPanel() {
  const [tracks, setTracks] = useState([
    { id: 'track_text', type: 'text', clips: [] },
    { id: 'track_shape', type: 'shape', clips: [] },
    { id: 'track_audio', type: 'audio', clips: [] },
  ])

  // Helper to generate unique IDs
  const genId = () => Math.random().toString(36).substr(2, 9)

  // 1. Add Clip
  const addClip = useCallback((trackId, start, duration, sceneId) => {
    setTracks(prev => prev.map(track => {
      if (track.id === trackId) {
        return {
          ...track,
          clips: [...track.clips, { id: genId(), start, duration, sceneId }]
        }
      }
      return track
    }))
  }, [])

  // 2. Delete Clip
  const deleteClip = useCallback((clipId) => {
    setTracks(prev => prev.map(track => ({
      ...track,
      clips: track.clips.filter(c => c.id !== clipId)
    })))
  }, [])

  // 3. Duplicate Clip (places it right after the original)
  const duplicateClip = useCallback((clipId) => {
    setTracks(prev => prev.map(track => {
      const clipIndex = track.clips.findIndex(c => c.id === clipId)
      if (clipIndex === -1) return track

      const originalClip = track.clips[clipIndex]
      const newClip = {
        ...originalClip,
        id: genId(),
        start: originalClip.start + originalClip.duration // Place after
      }

      const newClips = [...track.clips]
      newClips.splice(clipIndex + 1, 0, newClip)
      return { ...track, clips: newClips }
    }))
  }, [])

  // 4. Split Clip
  const splitClip = useCallback((clipId, splitTime) => {
    setTracks(prev => prev.map(track => {
      const clipIndex = track.clips.findIndex(c => c.id === clipId)
      if (clipIndex === -1) return track

      const originalClip = track.clips[clipIndex]
      
      // Ensure splitTime is within the clip
      if (splitTime <= originalClip.start || splitTime >= originalClip.start + originalClip.duration) {
        console.warn('Split time is outside the bounds of the clip')
        return track
      }

      const firstHalf = {
        ...originalClip,
        duration: splitTime - originalClip.start
      }
      const secondHalf = {
        ...originalClip,
        id: genId(),
        start: splitTime,
        duration: originalClip.duration - (splitTime - originalClip.start)
      }

      const newClips = [...track.clips]
      newClips.splice(clipIndex, 1, firstHalf, secondHalf)
      return { ...track, clips: newClips }
    }))
  }, [])

  // Expose functions and state to window for console testing
  useEffect(() => {
    window.__timelineAPI = {
      getState: () => tracks,
      addClip,
      deleteClip,
      duplicateClip,
      splitClip
    }
    
    console.log('Timeline state updated:', tracks)
    
    return () => {
      delete window.__timelineAPI
    }
  }, [tracks, addClip, deleteClip, duplicateClip, splitClip])

  // Conversion scale for rendering: 1 second = 50 pixels
  const pxPerSec = 50

  return (
    <div id="right-panel" style={{ width: '100%', height: '100%', padding: '20px', backgroundColor: '#1e1e1e', color: 'white', overflow: 'auto' }}>
      <h3>Timeline Tracks (Unstyled)</h3>
      <p style={{fontSize: '12px', color: '#ccc'}}>Test via window.__timelineAPI</p>
      
      <div style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {tracks.map(track => (
          <div key={track.id} style={{ border: '1px solid #444', padding: '10px', position: 'relative', height: '60px' }}>
            <div style={{ position: 'absolute', top: '5px', left: '5px', fontSize: '10px', color: '#888' }}>
              {track.id} ({track.type})
            </div>
            
            {/* The actual track area where clips are positioned */}
            <div style={{ position: 'relative', top: '15px', height: '30px', width: '100%', backgroundColor: '#2a2a2a' }}>
              {track.clips.map(clip => (
                <div
                  key={clip.id}
                  style={{
                    position: 'absolute',
                    left: `${clip.start * pxPerSec}px`,
                    width: `${clip.duration * pxPerSec}px`,
                    height: '100%',
                    backgroundColor: 'rgba(255, 107, 53, 0.5)',
                    border: '1px solid #FF6B35',
                    fontSize: '10px',
                    padding: '2px',
                    boxSizing: 'border-box',
                    overflow: 'hidden',
                    whiteSpace: 'nowrap'
                  }}
                  title={`${clip.id} | Start: ${clip.start}s | Dur: ${clip.duration}s`}
                >
                  {clip.id}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default RightPanel
