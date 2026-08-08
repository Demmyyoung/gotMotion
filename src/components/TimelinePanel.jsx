import React from 'react'
import { LIGHT_THEME } from '../theme/theme'

/**
 * TimelinePanel
 * Bottom timeline tracks section with theme support.
 */
function TimelinePanel({ sceneData, theme = LIGHT_THEME }) {
  return (
    <section
      id="bottom-timeline"
      style={{
        height: '210px',
        backgroundColor: theme.bgPanel,
        borderTop: `1px solid ${theme.border}`,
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
          padding: '6px 16px',
          borderBottom: `1px solid ${theme.border}`,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          backgroundColor: theme.bgHeader,
        }}
      >
        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            title="Cut"
            onClick={() => console.log('Cut clip')}
            style={{
              padding: '4px 8px',
              borderRadius: '6px',
              border: `1px solid ${theme.border}`,
              backgroundColor: theme.bgSurface,
              color: theme.textSecondary,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
              content_cut
            </span>
          </button>

          <button
            title="Split"
            onClick={() => console.log('Split clip')}
            style={{
              padding: '4px 8px',
              borderRadius: '6px',
              border: `1px solid ${theme.border}`,
              backgroundColor: theme.bgSurface,
              color: theme.textSecondary,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
              splitscreen
            </span>
          </button>

          <button
            title="Duplicate"
            onClick={() => console.log('Duplicate clip')}
            style={{
              padding: '4px 8px',
              borderRadius: '6px',
              border: `1px solid ${theme.border}`,
              backgroundColor: theme.bgSurface,
              color: theme.textSecondary,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
              content_copy
            </span>
          </button>
        </div>

        {/* Time Ruler Labels */}
        <div
          style={{
            flex: 1,
            marginLeft: '24px',
            display: 'flex',
            justifyContent: 'space-between',
            fontFamily: '"JetBrains Mono", monospace',
            fontSize: '11px',
            color: theme.textMuted,
            paddingRight: '16px',
          }}
        >
          <span>00:00</span>
          <span>00:01</span>
          <span>00:02</span>
          <span>00:03</span>
          <span>00:04</span>
          <span>00:05</span>
        </div>
      </div>

      {/* Tracks Area */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* Track Headers Column */}
        <div
          style={{
            width: '180px',
            backgroundColor: theme.bgPanel,
            borderRight: `1px solid ${theme.border}`,
            display: 'flex',
            flexDirection: 'column',
            zIndex: 10,
          }}
        >
          {/* Text Track Header */}
          <div
            style={{
              height: '42px',
              borderBottom: `1px solid ${theme.border}`,
              display: 'flex',
              alignItems: 'center',
              padding: '0 12px',
              gap: '8px',
            }}
          >
            <span className="material-symbols-outlined" style={{ color: theme.textMuted, fontSize: '18px' }}>
              text_fields
            </span>
            <span
              style={{
                fontFamily: '"Plus Jakarta Sans", sans-serif',
                fontSize: '12px',
                color: theme.textPrimary,
                fontWeight: 600,
                flex: 1,
              }}
            >
              Genie Text
            </span>
            <span className="material-symbols-outlined" style={{ color: theme.textMuted, fontSize: '16px', cursor: 'pointer' }}>
              visibility
            </span>
          </div>

          {/* Shape Track Header */}
          <div
            style={{
              height: '42px',
              borderBottom: `1px solid ${theme.border}`,
              display: 'flex',
              alignItems: 'center',
              padding: '0 12px',
              gap: '8px',
            }}
          >
            <span className="material-symbols-outlined" style={{ color: theme.textMuted, fontSize: '18px' }}>
              shape_line
            </span>
            <span
              style={{
                fontFamily: '"Plus Jakarta Sans", sans-serif',
                fontSize: '12px',
                color: theme.textPrimary,
                fontWeight: 600,
                flex: 1,
              }}
            >
              Orange Pill
            </span>
            <span className="material-symbols-outlined" style={{ color: theme.textMuted, fontSize: '16px', cursor: 'pointer' }}>
              visibility
            </span>
          </div>

          {/* Audio Track Header */}
          <div
            style={{
              height: '42px',
              borderBottom: `1px solid ${theme.border}`,
              display: 'flex',
              alignItems: 'center',
              padding: '0 12px',
              gap: '8px',
            }}
          >
            <span className="material-symbols-outlined" style={{ color: theme.textMuted, fontSize: '18px' }}>
              graphic_eq
            </span>
            <span
              style={{
                fontFamily: '"Plus Jakarta Sans", sans-serif',
                fontSize: '12px',
                color: theme.textPrimary,
                fontWeight: 600,
                flex: 1,
              }}
            >
              Swoosh.wav
            </span>
            <span className="material-symbols-outlined" style={{ color: theme.textMuted, fontSize: '16px', cursor: 'pointer' }}>
              volume_up
            </span>
          </div>
        </div>

        {/* Track Timeline Canvas Container */}
        <div style={{ flex: 1, position: 'relative', overflowX: 'auto', backgroundColor: theme.bgApp }}>
          {/* Text Clip Track */}
          <div style={{ height: '42px', borderBottom: `1px solid ${theme.border}`, position: 'relative', display: 'flex', alignItems: 'center' }}>
            <div
              style={{
                marginLeft: '15%',
                width: '45%',
                height: '30px',
                backgroundColor: theme.mode === 'dark' ? 'rgba(255, 107, 53, 0.25)' : 'rgba(254, 106, 52, 0.25)',
                border: `1px solid ${theme.accentSecondary}`,
                borderRadius: '6px',
                display: 'flex',
                alignItems: 'center',
                padding: '0 10px',
                position: 'relative',
                cursor: 'pointer',
              }}
            >
              <span
                style={{
                  fontFamily: '"JetBrains Mono", monospace',
                  fontSize: '11px',
                  fontWeight: 600,
                  color: theme.accentPrimary,
                }}
              >
                FADE UP (0.9s)
              </span>
              {/* Keyframe Badge */}
              <div
                style={{
                  position: 'absolute',
                  left: '12px',
                  width: '8px',
                  height: '8px',
                  transform: 'rotate(45deg)',
                  backgroundColor: theme.accentPrimary,
                  border: '1px solid #ffffff',
                  boxShadow: `0 0 4px ${theme.accentGlow}`,
                }}
              />
            </div>
          </div>

          {/* Shape Clip Track */}
          <div style={{ height: '42px', borderBottom: `1px solid ${theme.border}`, position: 'relative', display: 'flex', alignItems: 'center' }}>
            <div
              style={{
                marginLeft: '25%',
                width: '60%',
                height: '30px',
                backgroundColor: theme.bgVariant,
                border: `1px solid ${theme.border}`,
                borderRadius: '6px',
                display: 'flex',
                alignItems: 'center',
                padding: '0 10px',
                cursor: 'pointer',
              }}
            >
              <span
                style={{
                  fontFamily: '"JetBrains Mono", monospace',
                  fontSize: '11px',
                  color: theme.textSecondary,
                }}
              >
                SCALE IN + PULSE LOOP
              </span>
            </div>
          </div>

          {/* Audio Clip Track */}
          <div style={{ height: '42px', borderBottom: `1px solid ${theme.border}`, position: 'relative', display: 'flex', alignItems: 'center' }}>
            <div
              style={{
                marginLeft: '35%',
                width: '30%',
                height: '30px',
                backgroundColor: theme.bgSurface,
                border: `1px solid ${theme.border}`,
                borderRadius: '6px',
                display: 'flex',
                alignItems: 'center',
                padding: '0 10px',
                cursor: 'pointer',
              }}
            >
              <span
                style={{
                  fontFamily: '"JetBrains Mono", monospace',
                  fontSize: '11px',
                  color: theme.textPrimary,
                }}
              >
                SFX_Swoosh.wav
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default TimelinePanel
