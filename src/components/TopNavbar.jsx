import React from 'react'
import { LIGHT_THEME } from '../theme/theme'

/**
 * TopNavbar
 * Header navigation with collapse/expand capability, panel visibility toggles,
 * dark mode switch, and export action.
 */
function TopNavbar({
  onExport,
  isExporting,
  exportProgress,
  isDarkMode,
  onToggleDarkMode,
  showLeftPanel,
  onToggleLeftPanel,
  showRightPanel,
  onToggleRightPanel,
  showBottomTimeline,
  onToggleBottomTimeline,
  showNavbar,
  onToggleNavbar,
  theme = LIGHT_THEME,
}) {
  // If navbar is collapsed, render a minimal floating trigger button to re-expand it
  if (!showNavbar) {
    return (
      <div
        style={{
          position: 'absolute',
          top: 8,
          left: 16,
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          gap: 6,
        }}
      >
        <button
          onClick={onToggleNavbar}
          title="Show Header Navigation"
          style={{
            background: theme.bgSurface,
            border: `1px solid ${theme.border}`,
            borderRadius: '9999px',
            padding: '6px 14px',
            color: theme.textPrimary,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '12px',
            fontFamily: '"Plus Jakarta Sans", sans-serif',
            fontWeight: 700,
            boxShadow: `0 4px 12px ${theme.accentGlow}`,
            transition: 'all 0.2s',
          }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: '18px', color: theme.accentPrimary }}>
            expand_more
          </span>
          <span style={{ color: theme.accentPrimary }}>Motion</span>
        </button>
      </div>
    )
  }

  return (
    <header
      id="top-navbar"
      style={{
        backgroundColor: theme.bgHeader,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '0 16px',
        height: '52px',
        width: '100%',
        zIndex: 50,
        borderBottom: `1px solid ${theme.border}`,
        flexShrink: 0,
        boxSizing: 'border-box',
        userSelect: 'none',
        transition: 'background-color 0.25s, border-color 0.25s',
      }}
    >
      {/* Brand & Workspace Title */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        <span
          style={{
            fontFamily: '"Plus Jakarta Sans", sans-serif',
            fontSize: '20px',
            fontWeight: 700,
            color: theme.accentPrimary,
            letterSpacing: '-0.02em',
          }}
        >
          Motion
        </span>
        <div style={{ height: '18px', width: '1px', backgroundColor: theme.border }} />
        <span
          style={{
            fontFamily: '"Plus Jakarta Sans", sans-serif',
            fontSize: '13px',
            fontWeight: 600,
            color: theme.textSecondary,
          }}
        >
          New Composition
        </span>
      </div>

      {/* Panel Toggle Shortcuts */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
          backgroundColor: theme.bgPanel,
          padding: '3px 6px',
          borderRadius: '8px',
          border: `1px solid ${theme.border}`,
        }}
      >
        <button
          onClick={onToggleLeftPanel}
          title={showLeftPanel ? 'Hide Code Editor' : 'Show Code Editor'}
          style={{
            background: showLeftPanel ? theme.bgSurface : 'transparent',
            border: showLeftPanel ? `1px solid ${theme.border}` : 'none',
            borderRadius: '6px',
            padding: '4px 8px',
            color: showLeftPanel ? theme.accentPrimary : theme.textMuted,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            fontSize: '12px',
            fontFamily: '"Plus Jakarta Sans", sans-serif',
            fontWeight: 600,
          }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
            code
          </span>
          <span>Editor</span>
        </button>

        <button
          onClick={onToggleBottomTimeline}
          title={showBottomTimeline ? 'Hide Timeline' : 'Show Timeline'}
          style={{
            background: showBottomTimeline ? theme.bgSurface : 'transparent',
            border: showBottomTimeline ? `1px solid ${theme.border}` : 'none',
            borderRadius: '6px',
            padding: '4px 8px',
            color: showBottomTimeline ? theme.accentPrimary : theme.textMuted,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            fontSize: '12px',
            fontFamily: '"Plus Jakarta Sans", sans-serif',
            fontWeight: 600,
          }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
            view_timeline
          </span>
          <span>Timeline</span>
        </button>

        <button
          onClick={onToggleRightPanel}
          title={showRightPanel ? 'Hide Inspector' : 'Show Inspector'}
          style={{
            background: showRightPanel ? theme.bgSurface : 'transparent',
            border: showRightPanel ? `1px solid ${theme.border}` : 'none',
            borderRadius: '6px',
            padding: '4px 8px',
            color: showRightPanel ? theme.accentPrimary : theme.textMuted,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            fontSize: '12px',
            fontFamily: '"Plus Jakarta Sans", sans-serif',
            fontWeight: 600,
          }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
            tune
          </span>
          <span>Inspector</span>
        </button>
      </div>

      {/* Right Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        {/* Dark Mode Toggle Button */}
        <button
          id="darkmode-toggle-btn"
          onClick={onToggleDarkMode}
          title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          style={{
            background: theme.bgSurface,
            border: `1px solid ${theme.border}`,
            borderRadius: '8px',
            padding: '5px 10px',
            color: theme.textPrimary,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '12px',
            fontFamily: '"Plus Jakarta Sans", sans-serif',
            fontWeight: 600,
          }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: '18px', color: theme.accentPrimary }}>
            {isDarkMode ? 'light_mode' : 'dark_mode'}
          </span>
          <span>{isDarkMode ? 'Light' : 'Dark'}</span>
        </button>

        {/* Export Button (No Emoji) */}
        <button
          id="top-export-btn"
          onClick={onExport}
          disabled={isExporting}
          style={{
            backgroundColor: isExporting ? theme.textMuted : theme.accentPrimary,
            color: '#ffffff',
            border: 'none',
            borderRadius: '9999px',
            padding: '6px 16px',
            fontFamily: '"Plus Jakarta Sans", sans-serif',
            fontSize: '12px',
            fontWeight: 600,
            cursor: isExporting ? 'wait' : 'pointer',
            boxShadow: `0 2px 8px ${theme.accentGlow}`,
            transition: 'background-color 0.2s, transform 0.1s',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>
            movie
          </span>
          <span>{isExporting ? `Exporting (${Math.round(exportProgress * 100)}%)` : 'Export'}</span>
        </button>

        {/* User Avatar */}
        <div
          style={{
            width: '30px',
            height: '30px',
            borderRadius: '50%',
            backgroundColor: theme.bgVariant,
            overflow: 'hidden',
            border: `1px solid ${theme.border}`,
            flexShrink: 0,
          }}
        >
          <img
            alt="User avatar"
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuAi6PlbMIcInt7tGlsaA90a32GkyEiJVfvqkv4lkAJTnAoDYVQ82SY8SiDCw8WCkfVzCuumIyM0vLL16RrIErRbcM_tyFd1SMw7g0YyZnZmflu0DFbL-k73W4wTUu_2B-Pz-LhxLhHc7JqkNgg51NCrERpBzy0Dq3-zrMVmPrlpi1Y_p7nJkbYzzrbBj7A-0BMp3evRBCIPDngkzMim5YhUPRoVUH3h6fXQUUL6wSGhm6WMiiQCShCz"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </div>

        {/* Collapse Header Button */}
        <button
          onClick={onToggleNavbar}
          title="Collapse Header to save space"
          style={{
            background: 'transparent',
            border: 'none',
            borderRadius: '6px',
            padding: '4px',
            color: theme.textMuted,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>
            expand_less
          </span>
        </button>
      </div>
    </header>
  )
}

export default TopNavbar
