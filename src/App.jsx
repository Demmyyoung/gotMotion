import { useState, useCallback } from 'react'
import TopNavbar from './components/TopNavbar'
import EditorPanel from './components/EditorPanel'
import CanvasPanel from './components/CanvasPanel'
import InspectorPanel from './components/InspectorPanel'
import TimelinePanel from './components/TimelinePanel'
import { ResizeHandleHorizontal, ResizeHandleVertical } from './components/ResizeHandle'
import { exportVideo } from './engine/exporter'
import { LIGHT_THEME, DARK_THEME } from './theme/theme'

/**
 * App — Modular, Resizable, Collapsible & Theme-aware Workspace
 */
function App() {
  const [sceneData, setSceneData] = useState(null)
  const [isExporting, setIsExporting] = useState(false)
  const [exportProgress, setExportProgress] = useState(0)
  const [isDarkMode, setIsDarkMode] = useState(false)

  // Panel & Header visibility toggles
  const [showNavbar, setShowNavbar] = useState(true)
  const [showLeftPanel, setShowLeftPanel] = useState(true)
  const [showRightPanel, setShowRightPanel] = useState(true)
  const [showBottomTimeline, setShowBottomTimeline] = useState(true)

  // Panel sizing states
  const [leftWidth, setLeftWidth] = useState(360)
  const [rightWidth, setRightWidth] = useState(320)
  const [timelineHeight, setTimelineHeight] = useState(210)

  // Current active theme tokens
  const theme = isDarkMode ? DARK_THEME : LIGHT_THEME

  const toggleDarkMode = useCallback(() => {
    setIsDarkMode((prev) => !prev)
  }, [])

  const handleParseResult = useCallback((result) => {
    if (result) {
      setSceneData(result)
    }
  }, [])

  // When the user picks a new aspect ratio from the canvas controls,
  // update the scene's width/height so the artboard resizes.
  const handleAspectChange = useCallback(({ width, height }) => {
    setSceneData((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        scene: { ...prev.scene, width, height },
      }
    })
  }, [])

  const handleTopExport = useCallback(async () => {
    const ctrl = window.__motionController
    const stage = document.getElementById('motion-stage')
    const canvas = document.getElementById('motion-canvas')
    if (!ctrl || !stage || !canvas || isExporting) return

    setIsExporting(true)
    setExportProgress(0)

    try {
      const filename = await exportVideo({
        controller: ctrl,
        stageEl: stage,
        canvasEl: canvas,
        background: sceneData?.scene?.background || '#16213E',
        onProgress: (p) => setExportProgress(p),
      })
      console.log(`🎬 Export complete: ${filename}`)
    } catch (err) {
      console.error('Export failed:', err)
      alert(`Export error: ${err.message}`)
    } finally {
      setIsExporting(false)
    }
  }, [isExporting, sceneData])

  // Drag handlers for resizable splitters
  const handleLeftDrag = (deltaX) => {
    setLeftWidth((prev) => Math.max(220, Math.min(600, prev + deltaX)))
  }

  const handleRightDrag = (deltaX) => {
    setRightWidth((prev) => Math.max(220, Math.min(600, prev - deltaX)))
  }

  const handleTimelineDrag = (deltaY) => {
    setTimelineHeight((prev) => Math.max(140, Math.min(450, prev - deltaY)))
  }

  return (
    <div
      id="app-shell"
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100vw',
        height: '100vh',
        overflow: 'hidden',
        backgroundColor: theme.bgApp,
        color: theme.textPrimary,
        transition: 'background-color 0.25s, color 0.25s',
        position: 'relative',
      }}
    >
      {/* Top Navbar */}
      <TopNavbar
        onExport={handleTopExport}
        isExporting={isExporting}
        exportProgress={exportProgress}
        isDarkMode={isDarkMode}
        onToggleDarkMode={toggleDarkMode}
        showLeftPanel={showLeftPanel}
        onToggleLeftPanel={() => setShowLeftPanel((prev) => !prev)}
        showRightPanel={showRightPanel}
        onToggleRightPanel={() => setShowRightPanel((prev) => !prev)}
        showBottomTimeline={showBottomTimeline}
        onToggleBottomTimeline={() => setShowBottomTimeline((prev) => !prev)}
        showNavbar={showNavbar}
        onToggleNavbar={() => setShowNavbar((prev) => !prev)}
        theme={theme}
      />

      {/* Main Workspace (Editor, Canvas, Inspector) */}
      <div
        id="main-workspace"
        style={{
          display: 'flex',
          flexDirection: 'row',
          flex: 1,
          overflow: 'hidden',
          backgroundColor: theme.bgApp,
          position: 'relative',
        }}
      >
        {/* Left Panel: Monaco Code Editor */}
        {showLeftPanel && (
          <>
            <div
              id="left-panel-wrapper"
              style={{
                width: `${leftWidth}px`,
                height: '100%',
                flexShrink: 0,
              }}
            >
              <EditorPanel onParseResult={handleParseResult} theme={theme} />
            </div>
            <ResizeHandleHorizontal onDrag={handleLeftDrag} theme={theme} />
          </>
        )}

        {/* Center Panel: Animated Canvas & Controls (Flex 1) */}
        <div
          id="center-panel-wrapper"
          style={{ flex: 1, height: '100%', position: 'relative', overflow: 'hidden' }}
        >
          <CanvasPanel sceneData={sceneData} onAspectChange={handleAspectChange} theme={theme} />
        </div>

        {/* Right Panel: Inspector & Layers */}
        {showRightPanel && (
          <>
            <ResizeHandleHorizontal onDrag={handleRightDrag} theme={theme} />
            <div
              id="right-panel-wrapper"
              style={{
                width: `${rightWidth}px`,
                height: '100%',
                flexShrink: 0,
              }}
            >
              <InspectorPanel sceneData={sceneData} theme={theme} />
            </div>
          </>
        )}
      </div>

      {/* Bottom Timeline (Resizable & Collapsible) */}
      {showBottomTimeline && (
        <>
          <ResizeHandleVertical onDrag={handleTimelineDrag} theme={theme} />
          <div style={{ height: `${timelineHeight}px`, flexShrink: 0 }}>
            <TimelinePanel sceneData={sceneData} theme={theme} />
          </div>
        </>
      )}
    </div>
  )
}

export default App
