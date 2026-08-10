import React from 'react'

function WelcomeScreen({ theme, onSelectMode }) {
  const cardStyle = {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '40px 24px',
    backgroundColor: theme.bgSurface,
    border: `2px solid ${theme.border}`,
    borderRadius: '16px',
    cursor: 'pointer',
    transition: 'all 0.2s ease-in-out',
    boxShadow: `0 4px 12px ${theme.borderSubtle}`,
    maxWidth: '360px',
  }

  const handleMouseEnter = (e) => {
    e.currentTarget.style.borderColor = theme.accentPrimary
    e.currentTarget.style.transform = 'translateY(-4px)'
    e.currentTarget.style.boxShadow = `0 12px 24px ${theme.border}`
  }

  const handleMouseLeave = (e) => {
    e.currentTarget.style.borderColor = theme.border
    e.currentTarget.style.transform = 'translateY(0)'
    e.currentTarget.style.boxShadow = `0 4px 12px ${theme.borderSubtle}`
  }

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.bgApp,
        color: theme.textPrimary,
        fontFamily: '"Plus Jakarta Sans", sans-serif',
      }}
    >
      <div style={{ textAlign: 'center', marginBottom: '48px' }}>
        <h1 style={{ fontSize: '48px', fontWeight: 800, margin: '0 0 16px 0', letterSpacing: '-0.02em', color: theme.accentPrimary }}>
          gotMotion
        </h1>
        <p style={{ fontSize: '18px', color: theme.textSecondary, margin: 0, fontWeight: 500 }}>
          What kind of project do you want to create?
        </p>
      </div>

      <div style={{ display: 'flex', gap: '32px', flexWrap: 'wrap', justifyContent: 'center' }}>
        {/* 2D Mode Card */}
        <div
          style={cardStyle}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          onClick={() => onSelectMode('2D')}
        >
          <span
            className="material-symbols-outlined"
            style={{ fontSize: '64px', color: theme.accentSecondary, marginBottom: '24px' }}
          >
            animation
          </span>
          <h2 style={{ fontSize: '24px', fontWeight: 700, margin: '0 0 12px 0' }}>2D Motion Graphics</h2>
          <p style={{ fontSize: '14px', color: theme.textSecondary, margin: 0, textAlign: 'center', lineHeight: 1.5 }}>
            Create vector animations and cinematic typography powered by GSAP and HTML5.
          </p>
        </div>

        {/* 3D Mode Card */}
        <div
          style={cardStyle}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          onClick={() => onSelectMode('3D')}
        >
          <span
            className="material-symbols-outlined"
            style={{ fontSize: '64px', color: theme.accentSecondary, marginBottom: '24px' }}
          >
            3d_rotation
          </span>
          <h2 style={{ fontSize: '24px', fontWeight: 700, margin: '0 0 12px 0' }}>3D Cinematic</h2>
          <p style={{ fontSize: '14px', color: theme.textSecondary, margin: 0, textAlign: 'center', lineHeight: 1.5 }}>
            Build spatial scenes and animate 3D objects powered by WebGL and Three.js.
          </p>
        </div>
      </div>
    </div>
  )
}

export default WelcomeScreen
