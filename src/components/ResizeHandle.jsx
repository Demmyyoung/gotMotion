import React from 'react'

/**
 * ResizeHandle
 * Draggable splitter handle for resizing panels horizontally or vertically.
 */
export function ResizeHandleHorizontal({ onDrag, theme }) {
  const handleMouseDown = (e) => {
    e.preventDefault()
    const startX = e.clientX

    const onMouseMove = (moveEvent) => {
      const deltaX = moveEvent.clientX - startX
      onDrag(deltaX)
    }

    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
    }

    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
  }

  return (
    <div
      onMouseDown={handleMouseDown}
      style={{
        width: '12px',
        height: '100%',
        cursor: 'col-resize',
        backgroundColor: 'transparent',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 20,
        flexShrink: 0,
        position: 'relative',
      }}
      title="Drag to resize panel width"
    >
      <div
        style={{
          width: '2px',
          height: '32px',
          borderRadius: '1px',
          backgroundColor: theme.border,
          transition: 'background-color 0.2s',
        }}
      />
    </div>
  )
}

export function ResizeHandleVertical({ onDrag, theme }) {
  const handleMouseDown = (e) => {
    e.preventDefault()
    const startY = e.clientY

    const onMouseMove = (moveEvent) => {
      const deltaY = moveEvent.clientY - startY
      onDrag(deltaY)
    }

    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
    }

    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
  }

  return (
    <div
      onMouseDown={handleMouseDown}
      style={{
        height: '12px',
        width: '100%',
        cursor: 'row-resize',
        backgroundColor: 'transparent',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 20,
        flexShrink: 0,
      }}
      title="Drag to resize timeline height"
    >
      <div
        style={{
          height: '2px',
          width: '32px',
          borderRadius: '1px',
          backgroundColor: theme.border,
          transition: 'background-color 0.2s',
        }}
      />
    </div>
  )
}
