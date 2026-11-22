import { useEffect, useRef, useState } from 'react'

// Adapted from ThreeUI Community's EmeraldHorizonBackground shader (MIT).
// https://github.com/MengTo/threeui/blob/main/src/shaders/emerald-horizon/
// Rendering uses plain WebGL1, avoiding an additional Three.js dependency for one decorative plane.
// See ../../THIRD_PARTY_NOTICES.md (at the frontend root) for the upstream license.

const VERTEX_SHADER = [
  'attribute vec2 position;',
  'void main() {',
  '  gl_Position = vec4(position, 0.0, 1.0);',
  '}',
].join('\n')

const FRAGMENT_SHADER = [
  'precision highp float;',
  'uniform float u_time;',
  'uniform vec2 u_resolution;',
  'uniform float u_wave_scale;',
  'uniform float u_variation;',
  'uniform float u_glow;',
  'uniform float u_vignette;',
  'float hash(float n) { return fract(sin(n) * 1e4); }',
  'float noise(float x) {',
  '  float i = floor(x);',
  '  float f = fract(x);',
  '  float u = f * f * (3.0 - 2.0 * f);',
  '  return mix(hash(i), hash(i + 1.0), u);',
  '}',
  'void main() {',
  '  vec2 st = gl_FragCoord.xy / max(u_resolution, vec2(1.0));',
  '  float wave1 = sin(st.x * 3.0 + u_time * 0.5) * 0.1 * u_wave_scale;',
  '  float wave2 = sin(st.x * 5.0 - u_time * 0.3) * 0.05 * u_wave_scale;',
  '  float combinedWave = wave1 + wave2;',
  '  float intensity = 1.0 - smoothstep(-0.1, 0.4, st.y + combinedWave);',
  '  float variation = noise(st.x * 2.0 + u_time * 0.1) * 0.5 + 0.5;',
  '  intensity *= variation * 1.5 * u_variation;',
  '  vec3 color = vec3(0.0, 0.02, 0.0);',
  '  vec3 glowColor1 = vec3(0.05, 0.8, 0.2);',
  '  vec3 glowColor2 = vec3(0.0, 1.0, 0.5);',
  '  vec3 finalGlow = mix(glowColor1, glowColor2, st.x + sin(u_time * 0.2) * 0.5);',
  '  color += finalGlow * pow(intensity, 1.5) * 1.2 * u_glow;',
  '  float vignette = mix(1.0, 1.0 - smoothstep(0.5, 1.2, length(st - vec2(0.5, 0.0))), u_vignette);',
  '  color *= vignette;',
  '  gl_FragColor = vec4(color, 1.0);',
  '}',
].join('\n')

function compileShader(gl, type, source) {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader)
    return null
  }
  return shader
}

function createScene(gl) {
  const vertex = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER)
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER)
  if (!vertex || !fragment) {
    if (vertex) gl.deleteShader(vertex)
    if (fragment) gl.deleteShader(fragment)
    return null
  }

  const program = gl.createProgram()
  if (!program) {
    gl.deleteShader(vertex)
    gl.deleteShader(fragment)
    return null
  }
  gl.attachShader(program, vertex)
  gl.attachShader(program, fragment)
  gl.linkProgram(program)
  gl.deleteShader(vertex)
  gl.deleteShader(fragment)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return null
  }

  const buffer = gl.createBuffer()
  if (!buffer) {
    gl.deleteProgram(program)
    return null
  }
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
    -1, -1, 1, -1, -1, 1,
    -1, 1, 1, -1, 1, 1,
  ]), gl.STATIC_DRAW)
  const position = gl.getAttribLocation(program, 'position')
  if (position < 0) {
    gl.deleteBuffer(buffer)
    gl.deleteProgram(program)
    return null
  }
  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
  gl.disable(gl.DEPTH_TEST)

  return {
    buffer,
    program,
    time: gl.getUniformLocation(program, 'u_time'),
    resolution: gl.getUniformLocation(program, 'u_resolution'),
    waveScale: gl.getUniformLocation(program, 'u_wave_scale'),
    variation: gl.getUniformLocation(program, 'u_variation'),
    glow: gl.getUniformLocation(program, 'u_glow'),
    vignette: gl.getUniformLocation(program, 'u_vignette'),
  }
}

export default function EmeraldHorizonBackground() {
  const hostRef = useRef(null)
  const canvasRef = useRef(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const host = hostRef.current
    const canvas = canvasRef.current
    if (!host || !canvas || failed) return undefined

    let gl
    try {
      gl = canvas.getContext('webgl', { alpha: false, antialias: false })
    } catch {
      gl = null
    }
    if (!gl) {
      setFailed(true)
      return undefined
    }

    const scene = createScene(gl)
    if (!scene) {
      setFailed(true)
      return undefined
    }

    // The homepage keeps this optional effect intentionally subtle.
    gl.uniform1f(scene.waveScale, 0.6)
    gl.uniform1f(scene.variation, 0.7)
    gl.uniform1f(scene.glow, 0.38)
    gl.uniform1f(scene.vignette, 0.8)

    let frameId = 0
    let visible = true
    let lastDrawn = -Infinity
    const startedAt = performance.now()

    const stop = () => {
      if (frameId) cancelAnimationFrame(frameId)
      frameId = 0
    }
    const render = (now) => {
      frameId = 0
      if (!visible || document.hidden) return
      // Cap the ambient shader at 30fps to keep integrated GPUs cool.
      if (now - lastDrawn >= 1000 / 30) {
        gl.uniform1f(scene.time, (now - startedAt) * 0.00085)
        gl.drawArrays(gl.TRIANGLES, 0, 6)
        lastDrawn = now
      }
      frameId = requestAnimationFrame(render)
    }
    const start = () => {
      if (visible && !document.hidden && !frameId) frameId = requestAnimationFrame(render)
    }
    const resize = () => {
      const bounds = host.getBoundingClientRect()
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      const width = Math.max(1, Math.round(bounds.width * ratio))
      const height = Math.max(1, Math.round(bounds.height * ratio))
      if (canvas.width !== width) canvas.width = width
      if (canvas.height !== height) canvas.height = height
      gl.viewport(0, 0, width, height)
      gl.uniform2f(scene.resolution, width, height)
    }
    const onVisibilityChange = () => (document.hidden ? stop() : start())
    const onContextLost = (event) => {
      event.preventDefault()
      stop()
      setFailed(true)
    }

    const resizeObserver = new ResizeObserver(resize)
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting)
      if (visible) start()
      else stop()
    })
    canvas.addEventListener('webglcontextlost', onContextLost)
    document.addEventListener('visibilitychange', onVisibilityChange)
    resizeObserver.observe(host)
    intersectionObserver.observe(host)
    resize()
    start()

    return () => {
      stop()
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
      canvas.removeEventListener('webglcontextlost', onContextLost)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      gl.deleteBuffer(scene.buffer)
      gl.deleteProgram(scene.program)
    }
  }, [failed])

  if (failed) return null
  return (
    <div ref={hostRef} className="market-emerald-horizon">
      <canvas ref={canvasRef} aria-hidden="true" />
    </div>
  )
}
