import { useState, useCallback } from 'react'
import TopNavbar from './components/TopNavbar'
import EditorPanel, { DEFAULT_CODE_2D, DEFAULT_CODE_3D } from './components/EditorPanel'
import CanvasPanel from './components/CanvasPanel'
import InspectorPanel from './components/InspectorPanel'
import TimelinePanel from './components/TimelinePanel'
import { ResizeHandleHorizontal, ResizeHandleVertical } from './components/ResizeHandle'
import { exportVideo } from './engine/exporter'
import { LIGHT_THEME } from './theme/theme'
import WelcomeScreen from './components/WelcomeScreen'
import { patchAnimationValue } from './engine/codePatcher'
import { parse } from './engine/parser'

/**
 * App — Modular, Resizable, Collapsible & Theme-aware Workspace
 */
function App() {
  const [engineMode, setEngineMode] = useState(null) // null = Welcome Screen, '2D' or '3D' = Workspace
  const [sceneData, setSceneData] = useState(null)
  const [code, setCode] = useState(null) // Lifted code state — single source of truth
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

  // Current active theme tokens (Tactile Modernism is Light by default)
  const theme = LIGHT_THEME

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

  /**
   * Called by TimelinePanel when a clip is dragged to a new position.
   * Patches the source code with the new delay value and re-parses.
   */
  const handleTimelineEdit = useCallback((elementIndex, animationIndex, changes) => {
    if (!code) return
    const patched = patchAnimationValue(code, elementIndex, animationIndex, changes)
    if (patched) {
      setCode(patched)
      // Re-parse immediately so the canvas and timeline update live
      const { result } = parse(patched)
      if (result) {
        setSceneData(result)
      }
    }
  }, [code])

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
      console.log(`Export complete: ${filename}`)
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
      {engineMode === null ? (
        <WelcomeScreen theme={theme} onSelectMode={(mode) => setEngineMode(mode)} />
      ) : (
        <>
          {/* Top Navbar */}
      <TopNavbar
        onExport={handleTopExport}
        isExporting={isExporting}
        exportProgress={exportProgress}
        showLeftPanel={showLeftPanel}
        onToggleLeftPanel={() => setShowLeftPanel((prev) => !prev)}
        showRightPanel={showRightPanel}
        onToggleRightPanel={() => setShowRightPanel((prev) => !prev)}
        showBottomTimeline={showBottomTimeline}
        onToggleBottomTimeline={() => setShowBottomTimeline((prev) => !prev)}
        showNavbar={showNavbar}
        onToggleNavbar={() => setShowNavbar((prev) => !prev)}
        theme={theme}
        onReturnToWelcome={() => setEngineMode(null)}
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
          padding: '12px 12px 0 12px', // 12px all around except bottom where timeline will handle it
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
                borderRadius: '12px',
                border: `1px solid ${theme.border}`,
                overflow: 'hidden',
                backgroundColor: theme.bgPanel,
              }}
            >
              <EditorPanel
                onParseResult={handleParseResult}
                theme={theme}
                engineMode={engineMode}
                code={code}
                onCodeChange={setCode}
              />
            </div>
            <ResizeHandleHorizontal onDrag={handleLeftDrag} theme={theme} />
          </>
        )}

        {/* Center Panel: Animated Canvas & Controls (Flex 1) */}
        <div
          id="center-panel-wrapper"
          style={{ 
            flex: 1, 
            height: '100%', 
            position: 'relative', 
            overflow: 'hidden',
            borderRadius: '12px',
            border: `1px solid ${theme.border}`,
            backgroundColor: theme.bgPanel,
          }}
        >
          <CanvasPanel sceneData={sceneData} onAspectChange={handleAspectChange} theme={theme} engineMode={engineMode} />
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
                borderRadius: '12px',
                border: `1px solid ${theme.border}`,
                overflow: 'hidden',
                backgroundColor: theme.bgPanel,
              }}
            >
              <InspectorPanel sceneData={sceneData} theme={theme} />
            </div>
          </>
        )}
      </div>

      {/* Bottom Timeline (Resizable & Collapsible) */}
      {showBottomTimeline && (
        <div style={{ padding: '0 12px 12px 12px', backgroundColor: theme.bgApp }}>
          <ResizeHandleVertical onDrag={handleTimelineDrag} theme={theme} />
          <div style={{ 
            height: `${timelineHeight}px`, 
            flexShrink: 0,
            borderRadius: '12px',
            border: `1px solid ${theme.border}`,
            overflow: 'hidden',
            backgroundColor: theme.bgPanel,
          }}>
            <TimelinePanel
              sceneData={sceneData}
              theme={theme}
              code={code}
              onTimelineEdit={handleTimelineEdit}
            />
          </div>
        </div>
      )}
        </>
      )}
    </div>
  )
}

export default App
