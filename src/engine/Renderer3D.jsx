import React, { useEffect, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Text, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import gsap from 'gsap'

// ─── 3D Element Components ──────────────────────────────────────────

function Shape3D({ element, timeline }) {
  const meshRef = useRef()
  const type = element.value
  const { position, material, color, scale } = element.properties

  // Setup GSAP animations
  useEffect(() => {
    if (!meshRef.current || !timeline) return

    element.animations.forEach((anim) => {
      const { preset, duration = 2, delay = 0, ease = 'power2.out', loop } = anim
      const target = meshRef.current

      // Convert "rotate3D" preset to a GSAP tween on the Three.js mesh rotation
      if (preset === 'rotate3D') {
        const tween = gsap.to(target.rotation, {
          y: target.rotation.y + Math.PI * 2,
          x: target.rotation.x + Math.PI,
          duration,
          ease: ease === 'linear' ? 'none' : ease,
          repeat: loop ? -1 : 0,
        })
        timeline.add(tween, delay)
      }
    })
  }, [element, timeline])

  // Map position from DSL (which uses standard coordinates) to WebGL space
  const pos = position ? [position.x / 10, -position.y / 10, position.z / 10] : [0, 0, 0]
  const matColor = material?.color || color || '#FFFFFF'
  const isWireframe = material?.type === 'wireframe'

  return (
    <mesh ref={meshRef} position={pos}>
      {type === 'sphere' && <sphereGeometry args={[10, 32, 32]} />}
      {type === 'cube' && <boxGeometry args={[15, 15, 15]} />}
      {type === 'plane' && <planeGeometry args={[20, 20]} />}
      <meshStandardMaterial color={matColor} wireframe={isWireframe} />
    </mesh>
  )
}

function Text3D({ element, timeline }) {
  const textRef = useRef()
  const { position, color, font } = element.properties
  const textContent = element.value

  useEffect(() => {
    if (!textRef.current || !timeline) return

    element.animations.forEach((anim) => {
      const { preset, duration = 1.5, delay = 0, ease = 'power2.out' } = anim
      const target = textRef.current

      if (preset === 'flyIn') {
        // Initial state
        target.position.z -= 100
        target.material.opacity = 0
        target.material.transparent = true

        const tween = gsap.to(target.position, {
          z: target.position.z + 100,
          duration,
          ease,
        })
        const alphaTween = gsap.to(target.material, {
          opacity: 1,
          duration,
          ease,
        })
        
        timeline.add(tween, delay)
        timeline.add(alphaTween, delay)
      }
    })
  }, [element, timeline])

  const pos = position ? [position.x / 10, -position.y / 10, position.z / 10] : [0, 0, 0]
  const matColor = color || '#FFFFFF'

  return (
    <Text
      ref={textRef}
      position={pos}
      fontSize={font?.size ? font.size / 10 : 3}
      color={matColor}
      anchorX="center"
      anchorY="middle"
    >
      {textContent}
    </Text>
  )
}

function CameraController({ cameraConfig, timeline }) {
  const { pan, zoom } = cameraConfig.properties

  useEffect(() => {
    if (!timeline) return
    
    // We can animate the camera via GSAP or Drei's OrbitControls
    // For this minimal test, we'll let OrbitControls handle the view,
    // or we can attach GSAP to the camera itself via useThree() in a real implementation.
  }, [cameraConfig, timeline])

  return <OrbitControls autoRotate={cameraConfig.animations.some(a => a.preset === 'orbit')} />
}

// ─── Main 3D Renderer Component ─────────────────────────────────────

export default function Renderer3D({ sceneData, background }) {
  const [timeline, setTimeline] = React.useState(null)

  // Initialize a master GSAP timeline when sceneData changes
  useEffect(() => {
    const tl = gsap.timeline()
    setTimeline(tl)
    
    // Make it accessible globally for play/pause from CanvasPanel
    if (window.__motionController) {
      window.__motionController.destroy && window.__motionController.destroy()
    }
    window.__motionController = {
      timeline: tl,
      play: () => tl.play(),
      pause: () => tl.pause(),
      seek: (t) => tl.seek(t),
      get currentTime() { return tl.time() },
      destroy: () => tl.kill()
    }

    return () => {
      tl.kill()
    }
  }, [sceneData])

  if (!sceneData) return null

  return (
    <div style={{ width: '100%', height: '100%', background: background || '#000000' }}>
      <Canvas camera={{ position: [0, 0, 50], fov: 50 }}>
        <ambientLight intensity={0.5} />
        <pointLight position={[10, 10, 10]} intensity={1} />
        
        {timeline && sceneData.elements.map((el, i) => {
          if (el.type === 'shape') {
            return <Shape3D key={i} element={el} timeline={timeline} />
          }
          if (el.type === 'text') {
            return <Text3D key={i} element={el} timeline={timeline} />
          }
          return null
        })}

        <CameraController cameraConfig={sceneData.camera} timeline={timeline} />
      </Canvas>
    </div>
  )
}
