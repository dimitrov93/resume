import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

/** Small tools for building with three.js. Every solid has one of two materials and its colour in the vertices, so what never moves becomes one mesh. */
export const matte = new T.MeshLambertMaterial({ vertexColors: true })
export const shiny = new T.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: '#4a4a4a' })
/** What has this colour is there only in the winter. */
export const SNOW = '#f4f8ff'

export const clamp = (x: number, from = 0, to = 1) => Math.min(to, Math.max(from, x))
export const smooth = (from: number, to: number, x: number) => {
  const u = clamp((x - from) / (to - from))
  return u * u * (3 - 2 * u)
}
/** The same numbers every time, so the trees stand where they stood. */
export function dice(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647
}

export function paint(from: T.BufferGeometry, color: string) {
  const g = from.index ? from.toNonIndexed() : from
  g.deleteAttribute('uv')
  const n = g.attributes.position.count
  const colors = new Float32Array(n * 3)
  const c = new T.Color(color)
  for (let i = 0; i < n; i++) c.toArray(colors, i * 3)
  g.setAttribute('color', new T.BufferAttribute(colors, 3))
  return g
}
export function mesh(g: T.BufferGeometry, color: string, x = 0, y = 0, z = 0, material: T.Material = matte) {
  const m = new T.Mesh(paint(g, color), material)
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = true
  m.userData.snow = color === SNOW
  return m
}
/** For boxes and cylinders `y` is the bottom. */
export const box = (w: number, h: number, d: number, color: string, x: number, y: number, z: number, r = 0.04, material?: T.Material) =>
  mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), color, x, y + h / 2, z, material)
export const cyl = (top: number, bottom: number, h: number, color: string, x: number, y: number, z: number, sides = 28) => mesh(new T.CylinderGeometry(top, bottom, h, sides), color, x, y + h / 2, z)
export const cone = (r: number, h: number, color: string, x: number, y: number, z: number, sides = 28) => mesh(new T.ConeGeometry(r, h, sides), color, x, y + h / 2, z)
export function ball(r: number, color: string, x: number, y: number, z: number, [sx, sy, sz] = [1, 1, 1], material?: T.Material) {
  const m = mesh(new T.SphereGeometry(r, 24, 18), color, x, y, z, material)
  m.scale.set(sx, sy, sz)
  return m
}
export const ring = (r: number, tube: number, color: string, arc = Math.PI * 2) => mesh(new T.TorusGeometry(r, tube, 12, 30, arc), color)
export const shapeOf = (points: [number, number][]) => new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
export const extrude = (shape: T.Shape, depth: number, color: string, x: number, y: number, z: number, bevel = 0) =>
  mesh(new T.ExtrudeGeometry(shape, { depth, bevelEnabled: !!bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 24 }), color, x, y, z)
export function group(...parts: T.Object3D[]) {
  const g = new T.Group()
  if (parts.length) g.add(...parts)
  return g
}
export function put<O extends T.Object3D>(o: O, x: number, y: number, z: number, turn = 0, size = 1) {
  o.position.set(x, y, z)
  o.rotation.y = turn
  o.scale.setScalar(size)
  return o
}

/** All solids of a group as one mesh for each material, without the snow when it is not winter. */
export function bake(from: T.Object3D, snowy: boolean) {
  from.updateMatrixWorld(true)
  const back = from.matrixWorld.clone().invert()
  const out = new T.Group()
  for (const material of [matte, shiny]) {
    const parts: T.BufferGeometry[] = []
    from.traverse((o) => {
      if (!(o instanceof T.Mesh) || o.material !== material || (o.userData.snow && !snowy)) return
      parts.push(o.geometry.clone().applyMatrix4(back.clone().multiply(o.matrixWorld)))
    })
    if (!parts.length) continue
    const m = new T.Mesh(mergeGeometries(parts), material)
    m.castShadow = m.receiveShadow = true
    out.add(m)
  }
  out.position.copy(from.position)
  out.quaternion.copy(from.quaternion)
  out.scale.copy(from.scale)
  return out
}

function texture(side: number, draw: (x: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = side
  draw(canvas.getContext('2d')!)
  return new T.CanvasTexture(canvas)
}
/** A round spot of light, or a softer one for the smoke. */
export const dot = (soft = false) =>
  texture(64, (x) => {
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32)
    const stops: [number, number][] = soft ? [[0, 0.75], [0.45, 0.5], [1, 0]] : [[0, 1], [0.18, 0.62], [0.5, 0.16], [1, 0]]
    for (const [at, alpha] of stops) g.addColorStop(at, `rgba(255,255,255,${alpha})`)
    x.fillStyle = g
    x.fillRect(0, 0, 64, 64)
  })
/** What is seen through a window: a warm room with curtains, and a plant or a lamp. */
export function room(what: 'plant' | 'lamp') {
  const map = texture(160, (x) => {
    const g = x.createLinearGradient(0, 0, 0, 160)
    g.addColorStop(0, '#ffe7a6')
    g.addColorStop(1, '#ffb648')
    x.fillStyle = g
    x.fillRect(0, 0, 160, 160)
    x.fillStyle = 'rgba(190,95,30,.55)'
    if (what === 'lamp') {
      x.fillRect(76, 0, 5, 34)
      x.fill(new Path2D('M56 58h45L90 32H67z'))
      x.fillRect(30, 118, 100, 42)
    } else {
      for (const [a, b, r] of [[80, 88, 22], [62, 102, 17], [99, 101, 18], [82, 70, 15]]) {
        x.beginPath()
        x.arc(a, b, r, 0, 7)
        x.fill()
      }
      x.fillRect(68, 112, 26, 26)
      x.fillRect(20, 137, 120, 23)
    }
    x.fillStyle = 'rgba(255,250,235,.8)'
    const curtain = new Path2D('M0 0h62Q46 70 20 104l4 56H0z')
    x.fill(curtain)
    x.translate(160, 0)
    x.scale(-1, 1)
    x.fill(curtain)
  })
  map.colorSpace = T.SRGBColorSpace
  return map
}
/** Light that is added to what is behind it. */
export function halo(map: T.Texture, color: string, size: number, opacity = 0) {
  const s = new T.Sprite(new T.SpriteMaterial({ map, color, transparent: true, opacity, depthWrite: false, fog: false, blending: T.AdditiveBlending }))
  s.scale.setScalar(size)
  return s
}
export function dots(map: T.Texture, positions: number[], size: number, look: T.PointsMaterialParameters = {}) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(positions), 3))
  return new T.Points(g, new T.PointsMaterial({ map, size, transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending, ...look }))
}
