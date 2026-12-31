import * as T from 'three'
import type { Daytime, Season } from '@/lib/alive'
import type { Coat, Paint } from '@/lib/types'
import { SNOW, bake, ball, box, clamp, cone, cyl, dice, dot, dots, extrude, group, halo, matte, mesh, put, ring, room, shapeOf, shiny, smooth } from './kit'
import { WOOD, basket, car, cat, dog, far, mailbox, parcels, pineTree, snowman, type CarModel, type PetModel } from './models'

/** The living house on Начало in real 3D. This file knows nothing of the app: it is told what stands in the yard, what shines and where to look. */

export type SpotName = 'car0' | 'car1' | 'pet0' | 'pet1' | 'mail' | 'basket' | 'parcels'
export type YardLook = { cars: Paint[]; pets: { kind: 'cat' | 'dog'; coat: Coat }[]; basket: boolean; parcels: boolean; letter: boolean }
export type SceneLook = { /** Nothing moves by itself; every change is one picture. */ still: boolean; season: Season; festive: boolean; /** The colour of the household. */ door: string }
type Point = [number, number, number]
type View = { at: Point; dist: number; yaw: number; high: number }

/* The light of each part of the day; one glides into the other. */
type Light = { top: string; mid: string; low: string; fog: string; sky: string; ground: string; hemi: number; sun: string; sunI: number; sunAt: Point; glow: number; stars: number; orb: string; orbS: number; glass: string }
const LIGHTS: Record<Daytime, Light> = {
  dusk: { top: '#2a3a80', mid: '#b56a9c', low: '#ffc78f', fog: '#e2a3a6', sky: '#bcb6ff', ground: '#8a6f9c', hemi: 1.75, sun: '#ffb27c', sunI: 2.1, sunAt: [-7, 5.2, 6], glow: 0.85, stars: 0.4, orb: '#fff0dc', orbS: 1.55, glass: '#5d5f92' },
  night: { top: '#071233', mid: '#16336b', low: '#4c6fb0', fog: '#2c4a86', sky: '#7f9cf0', ground: '#24346b', hemi: 1.12, sun: '#a9c2ff', sunI: 1.15, sunAt: [6, 8, 5], glow: 1, stars: 1, orb: '#fff6dd', orbS: 1.55, glass: '#25396e' },
  day: { top: '#3f97dd', mid: '#8fcaf0', low: '#e4f4fb', fog: '#d3e9f5', sky: '#dcefff', ground: '#c9cfe0', hemi: 2, sun: '#fff0d2', sunI: 2.7, sunAt: [-6, 9, 7], glow: 0.16, stars: 0, orb: '#fff4b8', orbS: 1.8, glass: '#86aec6' },
}
const COLORS = ['top', 'mid', 'low', 'fog', 'sky', 'ground', 'sun', 'orb', 'glass'] as const
const NUMBERS = ['hemi', 'sunI', 'glow', 'stars', 'orbS'] as const
const LAND: Record<Season, string> = { winter: '#eaf1fc', spring: '#9fcc84', summer: '#8abf72', autumn: '#c8b06d' }

const WHITE = '#ffffff'
const ROOF = '#d9503b'
/** Where the house stands and how big it is. */
const [HX, HZ, W, D, H, R] = [-0.55, -0.75, 3, 2.5, 1.62, 1.42]
const DOOR = -0.72
const FRONT = HZ + D / 2
const TREE: Point = [-3.05, 0, 0.95]
const ORB: Point = [-6.5, 8.9, -52]
const HOME: View = { at: [-0.32, 2.85, 0.4], dist: 16.6, yaw: 0.28, high: 1.5 }
const PORCH: Point = [HX + DOOR + 0.47, 0.16, FRONT + 0.55]
const YARD: Point = [-2.35, 0, 2.55]

/** Where the sign of a thing stands, and from where the camera looks at it. */
const SPOTS: Record<SpotName, { pin: Point } & View> = {
  car0: { pin: [2.35, 1.3, 2.55], at: [2.2, 0.8, 2.4], dist: 7.2, yaw: 0.42, high: 1.7 },
  car1: { pin: [3.2, 1.3, 0.25], at: [3, 0.8, 0.3], dist: 7, yaw: 0.72, high: 1.9 },
  pet0: { pin: [PORCH[0], 0.98, PORCH[2]], at: [PORCH[0], 0.75, PORCH[2]], dist: 4.9, yaw: 0.24, high: 0.85 },
  pet1: { pin: [-2.35, 1.2, 2.55], at: [-2.45, 0.85, 2.5], dist: 5.6, yaw: -0.3, high: 0.9 },
  mail: { pin: [-1.62, 1.3, 4], at: [-1.45, 0.85, 3.8], dist: 5.4, yaw: -0.08, high: 1 },
  basket: { pin: [HX + DOOR - 0.9, 1.5, FRONT + 0.62], at: [HX + DOOR - 0.8, 0.6, FRONT + 0.5], dist: 5.8, yaw: 0.34, high: 1.1 },
  parcels: { pin: [HX + 0.75, 1.05, FRONT + 0.5], at: [HX + 0.7, 0.7, FRONT + 0.5], dist: 5.2, yaw: -0.42, high: 1 },
}
/** What the n-th part that lights up is. */
const PARTS: Point[] = [[HX + 0.72, 1.05, FRONT], [HX + W / 2, 1.05, HZ], [HX + DOOR, 1.5, FRONT + 0.55], [HX, 3, FRONT + 0.4], [TREE[0], 1.8, TREE[2]], [TREE[0], 3.15, TREE[2]]]

const landAt = (x: number, z: number) =>
  smooth(-5, -16, z) * (1.5 + 1.25 * Math.sin(x * 0.27 + 1.3) + 0.8 * Math.sin(x * 0.61 + z * 0.2)) +
  smooth(-15, -30, z) * (3.2 + 1.7 * Math.sin(x * 0.16)) +
  0.07 * Math.sin(x * 1.3) * Math.sin(z * 1.1) * smooth(4, 7, Math.hypot(x, z))

/** Goes to a value softly, also when that changes on the way: critically damped. */
class Glide {
  private speed = 0
  constructor(public now: number) {}
  to(goal: number, dt: number, time: number) {
    const w = 2 / time
    const x = w * dt
    const e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x)
    const off = this.now - goal
    const t = (this.speed + w * off) * dt
    this.speed = (this.speed - w * t) * e
    this.now = goal + (off + t) * e
  }
}

export function createScene(canvas: HTMLCanvasElement, { still, season, festive, door }: SceneLook) {
  const snowy = season === 'winter'
  const rnd = dice(11)
  const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  gl.shadowMap.enabled = true
  gl.shadowMap.type = T.PCFShadowMap
  gl.shadowMap.autoUpdate = false
  gl.toneMapping = T.NeutralToneMapping
  const scene = new T.Scene()
  const cam = new T.PerspectiveCamera(31, 1, 0.5, 120)
  const fog = new T.Fog('#000', 17, 46)
  scene.fog = fog
  const light = dot()

  /* The sky with the stars and the moon. */
  const skyLook = { a: { value: new T.Color() }, b: { value: new T.Color() }, c: { value: new T.Color() } }
  scene.add(new T.Mesh(new T.SphereGeometry(80, 32, 24), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, uniforms: skyLook,
    vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 a,b,c;varying vec3 p;void main(){float h=p.y;vec3 k=mix(c,b,smoothstep(-.02,.13,h));k=mix(k,a,smoothstep(.1,.4,h));gl_FragColor=vec4(k,1.);\n#include <colorspace_fragment>\n}',
  })))
  const heaven: number[] = []
  for (let i = 0; i < 260; i++) {
    const a = -Math.PI / 2 + (rnd() - 0.5) * 2.4
    const e = 0.1 + rnd() * 0.55
    heaven.push(Math.cos(a) * Math.cos(e) * 60, Math.sin(e) * 60, Math.sin(a) * Math.cos(e) * 60)
  }
  const stars = dots(light, heaven, 0.75)
  const orbLook = new T.MeshBasicMaterial({ fog: false, toneMapped: false })
  const orb = new T.Mesh(new T.SphereGeometry(1.15, 40, 30), orbLook)
  orb.position.set(...ORB)
  orb.add(halo(light, '#ffe9c4', 9, 0.5))
  scene.add(stars, orb)

  /* The land, the wood and the houses far away. */
  const land = new T.PlaneGeometry(90, 70, 130, 110).rotateX(-Math.PI / 2).translate(0, 0, -14)
  const spots = land.attributes.position
  for (let i = 0; i < spots.count; i++) spots.setY(i, landAt(spots.getX(i), spots.getZ(i)))
  land.computeVertexNormals()
  const ground = mesh(land, LAND[season])
  ground.castShadow = false
  scene.add(ground)
  const near: T.Matrix4[] = []
  const distant: T.Matrix4[] = []
  const one = new T.Object3D()
  while (near.length + distant.length < 95) {
    const [x, z] = [(rnd() - 0.5) * 46, -4.6 - rnd() * 21]
    if (Math.abs(x) < 3.6 && z > -6.4) continue
    put(one, x, landAt(x, z) - 0.05, z, rnd() * 6, 0.75 + rnd() * 0.95).updateMatrix()
    ;(z > -9 && Math.abs(x) < 10 ? near : distant).push(one.matrix.clone())
  }
  const wood = pineTree(snowy)
  for (const places of [near, distant]) {
    const trees = new T.InstancedMesh(wood, matte, places.length)
    places.forEach((m, i) => trees.setMatrixAt(i, m))
    trees.castShadow = places === near
    scene.add(trees)
  }
  const farLook = new T.MeshBasicMaterial({ fog: false })
  const farGlow: T.Sprite[] = []
  for (const [x, z, s] of [[-8.5, -13, 1], [-5.2, -17.5, 0.9], [7.6, -14, 1.05], [11.5, -18, 1], [1.5, -20, 0.9], [-13, -19, 1.1]]) {
    const y = landAt(x, z) - 0.1
    scene.add(put(bake(far(snowy), true), x, y, z, 0, s))
    for (const side of [-0.4, 0.4]) scene.add(put(new T.Mesh(new T.PlaneGeometry(0.36, 0.4), farLook), x + side * s, y + 0.55 * s, z + 0.72 * s))
    const glow = put(halo(light, '#ffb24d', 2.6), x, y + 0.6, z + 0.9, 0, 2.6)
    farGlow.push(glow)
    scene.add(glow)
  }

  /* The house. */
  const house = new T.Group()
  const shine = new T.Group()
  house.position.set(HX, 0, HZ)
  shine.position.copy(house.position)
  const views = { plant: room('plant'), lamp: room('lamp') }
  const windows: { look: T.MeshBasicMaterial; glow: T.Sprite; part: number }[] = []
  const pane = (g: T.BufferGeometry, what: 'plant' | 'lamp', part: number, size: number) => {
    const look = new T.MeshBasicMaterial({ map: views[what], toneMapped: false })
    const glow = halo(light, '#ffab3d', size)
    windows.push({ look, glow, part })
    return [new T.Mesh(g, look), glow] as const
  }
  const addWindow = (w: number, h: number, x: number, z: number, turn: number, part: number, what: 'plant' | 'lamp') => {
    const frame = put(group(
      box(w + 0.2, h + 0.2, 0.1, WHITE, 0, -h / 2 - 0.1, 0, 0.03), box(w + 0.34, 0.08, 0.22, WHITE, 0, -h / 2 - 0.17, 0.08, 0.03), box(w + 0.24, 0.06, 0.16, SNOW, 0, -h / 2 - 0.1, 0.11, 0.03),
      box(0.045, h, 0.05, WHITE, 0, -h / 2, 0.085, 0.01), box(w, 0.045, 0.05, WHITE, 0, -0.02, 0.085, 0.01),
    ), x, 1, z, turn)
    const [glass, glow] = pane(new T.PlaneGeometry(w, h), what, part, Math.max(w, h) * (part ? 2.1 : 3.3))
    glass.position.z = 0.066
    glow.position.z = part ? 0.08 : 0.3
    shine.add(put(group(glass, glow), x, 1, z, turn))
    house.add(frame)
  }
  const wall = extrude(shapeOf([[-W / 2, 0.1], [W / 2, 0.1], [W / 2, H], [0, H + R], [-W / 2, H]]), D, '#fff3df', 0, 0, -D / 2)
  house.add(box(W + 0.2, 0.16, D + 0.2, '#c9bda9', 0, 0, 0), wall)
  for (const y of [0.18, 0.44, 0.7, 0.96, 1.22]) for (const s of [-1, 1]) house.add(box(0.03, 0.02, D, '#ead9bf', (s * W) / 2, y, 0, 0.005))
  const slope = Math.hypot(W / 2, R) + 0.42
  const steep = Math.atan2(R, W / 2)
  /** A place on the roof: so far down from the ridge and so high over it. */
  const roofAt = (down: number, up: number, side: number) => [side * (down * Math.cos(steep) + up * Math.sin(steep)), H + R + 0.1 - down * Math.sin(steep) + up * Math.cos(steep)]
  for (const s of [-1, 1]) {
    const slab = (len: number, h: number, d: number, color: string, down: number, up: number, z = 0, r = 0.05) => {
      const o = box(len, h, d, color, 0, 0, 0, r)
      const [x, y] = roofAt(down, up, s)
      o.position.set(x, y, z)
      o.rotation.z = -s * steep
      house.add(o)
    }
    slab(slope, 0.16, D + 0.62, ROOF, slope / 2 - 0.03, 0)
    slab(slope * 0.8, 0.15, D + 0.5, SNOW, slope * 0.4 - 0.02, 0.11, 0, 0.07)
    for (let i = 0; i < 6; i++) slab(0.3 + 0.16 * (i % 3), 0.13, 0.4, SNOW, slope * 0.8 + 0.02 * (i % 2), 0.1, -D / 2 + 0.1 + i * 0.46, 0.06)
    if (!snowy) for (let i = 1; i < 6; i++) slab(0.04, 0.03, D + 0.62, '#b8402e', (slope / 6) * i, 0.09, 0, 0.01)
    for (const f of [-1, 1]) slab(slope, 0.24, 0.1, WHITE, slope / 2 - 0.03, -0.02, f * (D / 2 + 0.33), 0.03)
  }
  house.add(box(0.42, 1.1, 0.42, '#b8674e', 0.8, H + 0.62, -0.45, 0.03), box(0.54, 0.12, 0.54, '#8f4a37', 0.8, H + 1.68, -0.45, 0.03), box(0.5, 0.1, 0.5, SNOW, 0.8, H + 1.79, -0.45, 0.05))
  const arch = (w: number, h: number) => {
    const s = new T.Shape()
    s.moveTo(-w / 2, 0)
    s.lineTo(w / 2, 0)
    s.lineTo(w / 2, h - w / 2)
    s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false)
    return s
  }
  house.add(extrude(arch(0.96, 1.39), 0.09, WHITE, DOOR, 0.14, D / 2, 0.015), extrude(arch(0.74, 1.28), 0.06, door, DOOR, 0.15, D / 2 + 0.1, 0.015), ball(0.045, '#ffd98a', DOOR + 0.25, 0.72, D / 2 + 0.2, [1, 1, 1], shiny))
  if (festive) {
    house.add(put(ring(0.17, 0.06, '#2f8a63'), DOOR, 1, D / 2 + 0.2), box(0.12, 0.07, 0.04, '#e5533d', DOOR, 0.8, D / 2 + 0.23, 0.02))
    for (let i = 0; i < 7; i++) house.add(ball(0.026, '#e5533d', DOOR + Math.cos(i * 0.9) * 0.17, 1 + Math.sin(i * 0.9) * 0.17, D / 2 + 0.26))
  }
  // The steps, and a small roof over the door.
  house.add(box(1.5, 0.16, 0.8, '#d8cbb6', DOOR, 0, D / 2 + 0.42, 0.05), box(1.1, 0.09, 0.4, '#d8cbb6', DOOR, 0, D / 2 + 0.95))
  for (const x of [-0.62, 0.62]) house.add(cyl(0.045, 0.045, 1.5, WHITE, DOOR + x, 0.16, D / 2 + 0.72, 14))
  for (const lid of [box(1.56, 0.1, 0.92, ROOF, DOOR, 1.66, D / 2 + 0.4), box(1.5, 0.13, 0.86, SNOW, DOOR, 1.74, D / 2 + 0.4, 0.06)]) {
    lid.rotation.x = 0.16
    house.add(lid)
  }
  addWindow(0.86, 0.74, 0.72, D / 2 + 0.03, 0, 0, 'lamp')
  for (const s of [-1, 1]) {
    addWindow(0.66, 0.66, s * (W / 2 + 0.03), 0.52, (s * Math.PI) / 2, 1, 'plant')
    addWindow(0.66, 0.66, s * (W / 2 + 0.03), -0.52, (s * Math.PI) / 2, 1, 'lamp')
  }
  {
    const y = H + 0.52
    const z = D / 2 + 0.02
    house.add(put(ring(0.27, 0.06, WHITE), 0, y, z), box(0.5, 0.04, 0.05, WHITE, 0, y - 0.02, z + 0.03, 0.01), box(0.04, 0.5, 0.05, WHITE, 0, y - 0.25, z + 0.03, 0.01))
    const [glass, glow] = pane(new T.CircleGeometry(0.26, 36), 'lamp', 2, 1.7)
    glass.position.set(0, y, z + 0.015)
    glow.position.set(0, y, z + 0.3)
    shine.add(glass, glow)
  }
  const lampLook = new T.MeshBasicMaterial({ color: '#ffd98a' })
  const lampGlow = halo(light, '#ffb24d', 1.7)
  const lamp = put(new T.Mesh(new T.SphereGeometry(0.09, 18, 14), lampLook), HX + DOOR, 1.5, FRONT + 0.55)
  lamp.add(lampGlow)
  scene.add(bake(house, snowy), shine, lamp)

  /* What always stands in the yard. */
  const yard = new T.Group()
  yard.add(box(2.5, 0.05, 5.4, '#b9c2d4', 2.65, -0.025, 1.35, 0.02))
  for (const x of [1.36, 3.95]) for (let i = 0; i < 9; i++) yard.add(ball(0.26 + 0.1 * rnd(), SNOW, x + (rnd() - 0.5) * 0.14, 0.02, -1 + i * 0.6, [1, 0.6, 1.5]))
  for (const [x, z, r] of [[-1.25, 1.95, 0.34], [-1.12, 2.5, 0.31], [-1.3, 3.08, 0.33], [-1.15, 3.66, 0.3]]) {
    const stone = cyl(r, r * 1.05, 0.08, '#cfd5e2', x, -0.02, z, 24)
    stone.scale.z = 0.8
    yard.add(stone)
  }
  const fence = (x0: number, z0: number, x1: number, z1: number, posts: number) => {
    const len = Math.hypot(x1 - x0, z1 - z0)
    const g = group(box(len, 0.07, 0.04, '#fffaf2', len / 2, 0.16, 0, 0.02), box(len, 0.07, 0.04, '#fffaf2', len / 2, 0.34, 0, 0.02))
    for (let i = 0; i <= posts; i++) g.add(box(0.1, 0.5, 0.07, '#fffaf2', (i * len) / posts, 0, 0, 0.03), box(0.13, 0.06, 0.11, SNOW, (i * len) / posts, 0.48, 0, 0.03))
    yard.add(put(g, x0, 0, z0, -Math.atan2(z1 - z0, x1 - x0)))
  }
  fence(-4.15, 3.5, -1.75, 3.95, 8)
  fence(-0.7, 3.95, 1.25, 3.95, 6)
  fence(-4.15, 3.5, -4.35, -0.6, 11)
  const FLOWERS = ['#ff8fb0', '#ffd15c', '#ffffff', '#b99cf0']
  for (const [x, z, s] of [[-2.4, 0.95, 1], [0.45, 0.85, 0.85], [0.98, 0.95, 1.05], [-2.75, 0.3, 0.8]]) {
    yard.add(ball(0.27 * s, '#3b8f68', x, 0.16 * s, z), ball(0.25 * s, SNOW, x, 0.27 * s, z, [1, 0.6, 1]), ball(0.18 * s, '#3b8f68', x + 0.26 * s, 0.12 * s, z + 0.05), ball(0.17 * s, SNOW, x + 0.26 * s, 0.19 * s, z + 0.05, [1, 0.6, 1]))
    if (season === 'spring' || season === 'summer') for (let i = 0; i < 9; i++) yard.add(ball(0.045, FLOWERS[i % 4], x + Math.cos(i * 2.4) * 0.2 * s, (0.2 + 0.16 * rnd()) * s + 0.06, z + Math.sin(i * 2.4) * 0.22 * s + 0.06))
  }
  if (snowy) yard.add(put(snowman(), 0.5, 0, 2.75, -0.1, 0.82))
  yard.add(cyl(0.045, 0.05, 0.72, WOOD, -1.62, 0, 4, 12), put(mailbox(), -1.62, 0.7, 4, 0.15))
  scene.add(bake(yard, snowy))
  const flag = put(group(box(0.03, 0.3, 0.03, '#e5533d', 0, 0, 0, 0.01), box(0.03, 0.12, 0.17, '#e5533d', 0, 0.2, 0.07, 0.01)), -1.44, 0.84, 3.97)
  const letter = put(group(box(0.2, 0.13, 0.02, WHITE, 0, 0, 0, 0.008), box(0.05, 0.05, 0.024, '#e5533d', 0, 0.04, 0, 0.008)), -1.58, 0.8, 4.27, 0.15)
  letter.rotation.x = -0.2
  scene.add(flag, letter)

  /* The tree by the house; for the holidays it is the one with the star. */
  const fir = group(cyl(0.12, 0.15, 0.4, WOOD, 0, 0, 0))
  for (let i = 0; i < 5; i++) {
    const r = 1.02 - i * 0.185
    const y = 0.3 + i * 0.47
    fir.add(cone(r, 0.9, i % 2 ? '#2a8a62' : '#1f7452', 0, y, 0, 26), cone(r * 0.5, 0.4, SNOW, 0, y + 0.52, 0, 22))
  }
  if (festive)
    for (let i = 0; i < 22; i++) {
      const r = 0.93 * (1 - i / 22) + 0.08
      fir.add(ball(0.06, ['#e5533d', '#ffc95c', WHITE][i % 3], Math.cos(i * 2.4) * r, 0.5 + (i / 22) * 2.1, Math.sin(i * 2.4) * r, [1, 1, 1], shiny))
    }
  scene.add(put(bake(fir, snowy), ...TREE))
  const starLook = new T.MeshBasicMaterial({ color: '#ffd04a' })
  const starShape = shapeOf(Array.from({ length: 10 }, (_, i) => {
    const a = (i * Math.PI) / 5 + Math.PI / 2
    const r = i % 2 ? 0.12 : 0.27
    return [Math.cos(a) * r, Math.sin(a) * r]
  }))
  const star = put(new T.Mesh(new T.ExtrudeGeometry(starShape, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }), starLook), TREE[0], 3.12, TREE[2])
  const starGlow = halo(light, '#ffc23d', 2.6)
  star.add(starGlow)
  if (festive) scene.add(star)

  /* The small lights on the roof and on the tree. */
  const HUES = festive ? ['#ffd27a', '#ff6a55', '#ffd27a', '#5fd6a0', '#ffd27a', '#6cb8ff'] : ['#ffd27a']
  const bulbs: { at: T.Vector3; color: T.Color; part: number; beat: number }[] = []
  const bulb = (x: number, y: number, z: number, part: number) => bulbs.push({ at: new T.Vector3(x, y, z), color: new T.Color(HUES[bulbs.length % HUES.length]), part, beat: rnd() * 6 })
  for (const s of [-1, 1]) {
    for (let i = s > 0 ? 1 : 0; i <= 13; i++) {
      const [x, y] = roofAt(0.12 + (i * (slope - 0.2)) / 13, i % 2 ? -0.25 : -0.2, s)
      bulb(HX + x, y, FRONT + 0.42, 3)
    }
    for (let i = 1; i <= 11; i++) {
      const [x, y] = roofAt(slope - 0.1, -0.14, s)
      bulb(HX + x, y - 0.06 * (i % 2), FRONT + 0.42 - i * 0.27, 3)
    }
  }
  for (let i = 0; i < 46; i++) {
    const u = i / 46
    const r = 0.98 * (1 - u) + 0.1
    bulb(TREE[0] + Math.cos(u * 31.4) * r, 0.5 + u * 2.4, TREE[2] + Math.sin(u * 31.4) * r, 4)
  }
  const bulbMesh = new T.InstancedMesh(new T.SphereGeometry(0.042, 10, 8), new T.MeshBasicMaterial({ toneMapped: false }), bulbs.length)
  bulbs.forEach((b, i) => {
    bulbMesh.setMatrixAt(i, new T.Matrix4().makeTranslation(b.at))
    bulbMesh.setColorAt(i, b.color)
  })
  const bulbGlow = dots(light, bulbs.flatMap((b) => b.at.toArray()), 0.62, { vertexColors: true })
  const glowColors = new T.BufferAttribute(new Float32Array(bulbs.length * 3), 3)
  bulbGlow.geometry.setAttribute('color', glowColors)
  scene.add(bulbMesh, bulbGlow)

  /* The lights that fall on things. */
  const hemi = new T.HemisphereLight()
  const sun = new T.DirectionalLight()
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 9, bottom: -7, near: 0.5, far: 34 })
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.03
  sun.shadow.radius = 4
  const lampOf = (color: string, reach: number, ...at: Point) => {
    const l = new T.PointLight(color, 0, reach, 1.7)
    l.position.set(...at)
    scene.add(l)
    return l
  }
  const warm = [
    { light: lampOf('#ffab4a', 6, HX + 0.72, 1.05, FRONT + 0.95), power: 7 }, { light: lampOf('#ffab4a', 6, HX + W / 2 + 0.85, 1.1, HZ), power: 8 }, { light: lampOf('#ffb65e', 5.5, HX + DOOR, 1.42, FRONT + 0.7), power: 6 },
    { light: lampOf('#ffc98a', 8, HX, 2.6, FRONT + 1.5), power: 6 }, { light: lampOf('#ffcf7a', 7, TREE[0] + 0.5, 1.5, TREE[2] + 1.5), power: 10 },
  ]
  const flash = lampOf('#fff', 40, 0, 9, -3)
  scene.add(hemi, sun)

  /* The smoke, the snow, the fireworks and the hearts. */
  const smokeMap = dot(true)
  const smoke = Array.from({ length: 14 }, (_, i) => {
    const look = new T.SpriteMaterial({ map: smokeMap, transparent: true, depthWrite: false, rotation: i * 1.7 })
    const puff = new T.Sprite(look)
    scene.add(puff)
    return { puff, look, from: i / 14 }
  })
  const flakes: number[] = []
  for (let i = 0; i < 420; i++) flakes.push((rnd() - 0.5) * 17, rnd() * 12, 11 - rnd() * 20)
  // It falls on the graphics chip, so it costs the phone nothing.
  const snowLook = new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, k: { value: 1 }, map: { value: light } },
    vertexShader: 'uniform float t,k;void main(){vec3 p=position;float n=fract(position.x*7.13+position.z*3.7);p.y=mod(position.y-t*(.42+.34*n),12.);p.x+=.34*sin(t*(.5+.4*n)+n*40.);p.z+=.2*cos(t*.45+n*60.);vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=k*(.055+.05*n)/-v.z;}',
    fragmentShader: 'uniform sampler2D map;void main(){gl_FragColor=vec4(1.,1.,1.,texture2D(map,gl_PointCoord).a*.9);}',
  })
  if (snowy) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(flakes), 3))
    const snow = new T.Points(g, snowLook)
    snow.frustumCulled = false
    scene.add(snow)
  }
  const SPARKS = 110
  const bursts = Array.from({ length: 6 }, () => {
    const places = new Float32Array(SPARKS * 3)
    const look = new T.PointsMaterial({ map: light, size: 1.5, transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending, opacity: 0 })
    const g = new T.BufferGeometry()
    const at = new T.BufferAttribute(places, 3)
    g.setAttribute('position', at)
    const points = new T.Points(g, look)
    points.frustumCulled = false
    scene.add(points)
    return { points, look, at, places, speed: new Float32Array(SPARKS * 3), age: 9 }
  })
  let party = 0
  let nextBurst = 0
  let burstCount = 0
  let flashPower = 0
  const burst = () => {
    const b = bursts[burstCount % bursts.length]
    const color = ['#ff6f5e', '#6fe0b0', '#7fc0ff', '#ff9bd0', '#fff2c8', '#ffd15c'][burstCount++ % 6]
    b.look.color.set(color)
    b.points.position.set(-2.2 + (Math.random() - 0.5) * 8, 6.4 + Math.random() * 2.6, -6 - Math.random() * 3)
    b.age = 0
    for (let i = 0; i < SPARKS; i++) {
      const y = 1 - (2 * (i + 0.5)) / SPARKS
      const r = Math.sqrt(1 - y * y)
      const a = i * 2.39996
      const k = (i % 3 ? 3 : 1.9) + Math.random() * 0.35
      b.speed.set([Math.cos(a) * r * k, y * k, Math.sin(a) * r * k], i * 3)
    }
    flash.color.set(color)
    flash.position.copy(b.points.position).setZ(1)
    flashPower = 260
  }
  const heartShape = new T.Shape()
  heartShape.moveTo(0, -0.11)
  heartShape.bezierCurveTo(-0.22, 0.03, -0.11, 0.17, 0, 0.07)
  heartShape.bezierCurveTo(0.11, 0.17, 0.22, 0.03, 0, -0.11)
  const heartForm = new T.ShapeGeometry(heartShape)
  const hearts = Array.from({ length: 7 }, () => {
    const look = new T.MeshBasicMaterial({ color: '#ff5b4a', transparent: true, side: T.DoubleSide, toneMapped: false })
    const heart = new T.Mesh(heartForm, look)
    heart.visible = false
    scene.add(heart)
    return { heart, look, age: 9, from: new T.Vector3(), beat: 0 }
  })

  /* What the household has: it can change while the picture is on the screen. */
  type Thing = (CarModel | PetModel) & { base: number; size: number; hop: number; squash: number }
  const things = new Map<SpotName, Thing>()
  const own = new T.Group()
  scene.add(own)
  const shopping = put(bake(basket(), true), HX + DOOR - 0.98, 0, FRONT + 0.62, 0.3, 1.12)
  const boxes = put(bake(parcels(), true), HX + 0.62, 0, FRONT + 0.5, -0.15)
  scene.add(shopping, boxes)
  let shadows = 2
  let shown = { basket: false, parcels: false, letter: false }
  /** From 1, there, to 0, gone. */
  const there = { basket: 0, parcels: 0, letter: 0 }
  let yardKey = ''
  const free = (o: T.Object3D) =>
    o.traverse((x) => {
      if (!(x instanceof T.Mesh)) return
      x.geometry.dispose()
      if (x.material !== matte && x.material !== shiny) x.material.dispose()
    })
  function setYard(look: YardLook) {
    const key = JSON.stringify([look.cars, look.pets])
    const first = !yardKey
    shown = look
    if (first) for (const k of ['basket', 'parcels', 'letter'] as const) there[k] = look[k] ? 1 : 0
    if (key === yardKey) return
    yardKey = key
    things.clear()
    free(own)
    own.clear()
    const add = (name: SpotName, model: CarModel | PetModel, [x, y, z]: Point, turn: number, size: number) => {
      things.set(name, { ...model, base: y, size, hop: 9, squash: 0 })
      own.add(put(model.body, x, y, z, turn, size))
    }
    if (look.cars[0]) add('car0', car(look.cars[0], snowy), [2.35, 0, 2.55], -Math.PI / 2 - 0.32, 1)
    if (look.cars[1]) add('car1', car(look.cars[1], snowy), [3.2, 0, 0.25], -Math.PI / 2 + 0.06, 1)
    look.pets.forEach(({ kind, coat }, i) => add(i ? 'pet1' : 'pet0', kind === 'cat' ? cat(coat) : dog(coat), i ? YARD : PORCH, i ? 0.5 : 0.02, 1.12))
    shadows = 2
  }

  /* The camera. */
  let goal = HOME
  const eye = { x: new Glide(HOME.at[0]), y: new Glide(HOME.at[1]), z: new Glide(HOME.at[2]), dist: new Glide(HOME.dist), yaw: new Glide(HOME.yaw), high: new Glide(HOME.high), turn: new Glide(0) }
  if (!still) Object.assign(eye, { x: new Glide(0), y: new Glide(6), z: new Glide(-4), dist: new Glide(34), yaw: new Glide(-0.55), high: new Glide(9) })
  let turn = 0
  let spin = 0
  let held = false
  let [width, height, fit] = [1, 1, 1]

  /* The time of the day. */
  const toLook = (l: Light) => ({ ...l, ...(Object.fromEntries(COLORS.map((k) => [k, new T.Color(l[k])])) as Record<(typeof COLORS)[number], T.Color>), sunAt: new T.Vector3(...l.sunAt) })
  const now = toLook(LIGHTS.dusk)
  let want = toLook(LIGHTS.dusk)
  let sunUp = 1
  const lit = new Array(6).fill(0)
  const level = new Array(6).fill(0)
  let time = 0
  let starTurn = 0
  let starKick = 0
  const v = new T.Vector3()
  const c = new T.Color()
  const DARK = new T.Color('#39406b')
  const FULL = new T.Color(WHITE)
  const LAMP = new T.Color('#ffe2a0')
  const DULL = new T.Color('#8d7a3e')
  const GOLD = new T.Color('#ffd94f')

  /** Three hops, each lower and shorter, with a squash at every landing. */
  function hop(o: Thing, dt: number) {
    o.hop += dt
    const high = o.is === 'car' ? 0.17 : 0.52
    let [t, h, lasts, y, press] = [o.hop, high, 0.5, 0, 0]
    for (let i = 0; i < 3; i++) {
      if (t < lasts) {
        const u = t / lasts
        y = h * 4 * u * (1 - u)
        press = (0.5 - Math.abs(u - 0.5)) * 0.22 - 0.1 * (1 - smooth(0, 0.16, u)) - 0.1 * smooth(0.84, 1, u)
        break
      }
      t -= lasts
      lasts *= 0.74
      h *= 0.42
    }
    o.squash += ((o.is === 'car' ? press * 0.4 : press) - o.squash) * (1 - Math.exp(-dt * 26))
    o.body.position.y = o.base + y
    o.body.scale.set(o.size * (1 - o.squash / 2), o.size * (1 + o.squash), o.size * (1 - o.squash / 2))
  }

  function step(dt: number, draw = true) {
    time += dt
    const soft = 1 - Math.exp(-dt * 1.9)
    for (const k of COLORS) now[k].lerp(want[k], soft)
    for (const k of NUMBERS) now[k] += (want[k] - now[k]) * soft
    // The sun dims, moves while it is dark and comes back: one new shadow and not one in every frame.
    const away = now.sunAt.distanceTo(want.sunAt) > 0.01
    sunUp += ((away ? 0 : 1) - sunUp) * (1 - Math.exp(-dt * (away ? 7 : 2.6)))
    if (away && sunUp < 0.06) {
      now.sunAt.copy(want.sunAt)
      shadows = 1
    }
    sun.intensity = now.sunI * sunUp
    sun.position.copy(now.sunAt)
    sun.color.copy(now.sun)
    skyLook.a.value.copy(now.top)
    skyLook.b.value.copy(now.mid)
    skyLook.c.value.copy(now.low)
    fog.color.copy(now.fog)
    hemi.color.copy(now.sky)
    hemi.groundColor.copy(now.ground)
    hemi.intensity = now.hemi
    orb.scale.setScalar(now.orbS)
    orbLook.color.copy(now.orb)
    stars.material.opacity = now.stars * 0.95
    farLook.color.copy(now.glass).lerp(c.set('#ffcb6b'), clamp(now.glow * 1.3))
    for (const g of farGlow) g.material.opacity = 0.55 * now.glow

    for (let i = 0; i < 6; i++) level[i] += (lit[i] - level[i]) * (1 - Math.exp(-dt * 4.5))
    for (const { look, glow, part } of windows) {
      look.color.copy(now.glass).lerp(FULL, level[part] * (0.62 + 0.38 * now.glow))
      glow.material.opacity = level[part] * now.glow * 0.5
    }
    lampLook.color.copy(DARK).lerp(LAMP, Math.max(level[2], 0.15))
    lampGlow.material.opacity = level[2] * now.glow * 0.75
    const flicker = still ? 1 : 1 + 0.04 * Math.sin(time * 7) + 0.03 * Math.sin(time * 11.3)
    warm.forEach((w, i) => (w.light.intensity = level[i] * now.glow * w.power * (i < 2 ? flicker : 1)))
    bulbs.forEach((b, i) => {
      const l = level[b.part] * (still ? 1 : 0.68 + 0.32 * Math.sin(time * 2.1 + b.beat))
      bulbMesh.setColorAt(i, c.copy(DARK).lerp(b.color, clamp(l * 1.5)))
      const g = l * (0.25 + 0.75 * now.glow) * 0.8
      glowColors.setXYZ(i, b.color.r * g, b.color.g * g, b.color.b * g)
    })
    bulbMesh.instanceColor!.needsUpdate = glowColors.needsUpdate = true
    starLook.color.copy(DULL).lerp(GOLD, level[5])
    starGlow.material.opacity = level[5] * (0.35 + 0.55 * now.glow)
    starKick *= Math.exp(-dt * 0.9)
    starTurn += dt * (0.25 + 5 * starKick)
    star.rotation.y = still ? 0.3 : starTurn

    if (!still) snowLook.uniforms.t.value = time
    for (const { puff, look, from } of smoke) {
      const u = still ? from : (time * 0.13 + from) % 1
      puff.position.set(HX + 0.8 - u * u * 1.7 + 0.07 * Math.sin(u * 9 + from * 6), 3.52 + u * 2.5, HZ - 0.45)
      puff.scale.setScalar(0.42 + u * 1.9)
      look.color.copy(now.sky).lerp(FULL, 0.45)
      look.opacity = 0.6 * smooth(0, 0.12, u) * (1 - smooth(0.45, 1, u))
    }

    for (const [name, o] of things) {
      hop(o, dt)
      if (o.is === 'car') {
        o.lamps.color.set(o.hop < 1.6 && Math.sin(o.hop * 15) > 0 ? WHITE : '#fff0bd')
        continue
      }
      // Two of a kind do not move together.
      const t = still ? 0 : time + (name === 'pet1' ? 2.3 : 0)
      o.head.rotation.set(0.05 * Math.sin(t * 0.9), 0.3 * Math.sin(t * 0.5), 0.08 * Math.sin(t * 0.7))
      if (o.wags) o.tail.rotation.z = 0.55 * Math.sin(t * (o.hop < 2 ? 22 : 9))
      else o.tail.rotation.set(-0.4, 0.5, 0.16 * Math.sin(t * 1.6))
    }
    for (const k of ['basket', 'parcels', 'letter'] as const) {
      const to = shown[k] ? 1 : 0
      if (Math.abs(to - there[k]) < 0.002) there[k] = to
      there[k] += (to - there[k]) * (1 - Math.exp(-dt * 6))
    }
    for (const [o, k, size] of [[shopping, 'basket', 1.12], [boxes, 'parcels', 1]] as const) {
      const visible = there[k] > 0.02
      if (visible !== o.visible) {
        o.visible = visible
        shadows = 1
      }
      o.scale.setScalar(size * there[k])
      o.position.y = Math.sin((1 - there[k]) * Math.PI) * 0.9
    }
    flag.rotation.x = (1 - there.letter) * 1.75
    letter.visible = there.letter > 0.03
    letter.position.z = 4.02 + there.letter * 0.25
    letter.scale.setScalar(0.1 + there.letter * 0.9)
    for (const h of hearts) {
      h.age += dt
      h.heart.visible = h.age > 0 && h.age < 1.7
      if (!h.heart.visible) continue
      h.heart.position.copy(h.from).add(v.set(0.18 * Math.sin(h.age * 4 + h.beat), h.age * 0.75, 0))
      h.heart.quaternion.copy(cam.quaternion)
      h.heart.scale.setScalar(1.05 * smooth(0, 0.25, h.age))
      h.look.opacity = 1 - smooth(1, 1.7, h.age)
    }

    if (party > 0) {
      party -= dt
      nextBurst -= dt
      if (nextBurst < 0) {
        burst()
        nextBurst = 0.32 + Math.random() * 0.5
      }
    }
    flashPower *= Math.exp(-dt * 3.2)
    flash.intensity = flashPower
    for (const b of bursts) {
      if (b.age > 2.4) {
        b.look.opacity = 0
        continue
      }
      b.age += dt
      const e = 1 - Math.exp(-b.age * 2.6)
      for (let i = 0; i < b.places.length; i++) b.places[i] = b.speed[i] * e - (i % 3 === 1 ? b.age * b.age * 0.42 : 0)
      b.at.needsUpdate = true
      b.look.opacity = smooth(0.02, 0.16, b.age) * (1 - smooth(1.1, 2.3, b.age))
      b.look.size = 1.5 - 0.4 * b.age
    }

    if (!held) {
      turn += spin * dt
      const over = turn - clamp(turn, -0.8, 0.5)
      spin *= Math.exp(-dt * (over ? 9 : 2.4))
      if (goal === HOME) turn -= over * (1 - Math.exp(-dt * 5))
    }
    const lasts = time < 3.4 && !still ? 1.05 : 0.62
    eye.turn.to(turn, dt, 0.11)
    eye.dist.to(goal.dist * fit, dt, lasts)
    eye.high.to(goal.high, dt, lasts)
    eye.yaw.to(goal.yaw, dt, lasts)
    eye.x.to(goal.at[0], dt, lasts)
    eye.y.to(goal.at[1], dt, lasts)
    eye.z.to(goal.at[2], dt, lasts)
    const yaw = eye.yaw.now + eye.turn.now + (still ? 0 : 0.03 * Math.sin(time * 0.35))
    cam.position.set(eye.x.now + Math.sin(yaw) * eye.dist.now, eye.y.now + eye.high.now, eye.z.now + Math.cos(yaw) * eye.dist.now)
    cam.lookAt(eye.x.now, eye.y.now, eye.z.now)
    if (shadows > 0) {
      shadows--
      gl.shadowMap.needsUpdate = true
    }
    if (draw) gl.render(scene, cam)
  }

  const onScreen = (p: Point) => {
    v.set(...p).project(cam)
    return { x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height }
  }
  const onBack = () => (shadows = 2)
  canvas.addEventListener('webglcontextrestored', onBack)

  return {
    resize(w: number, h: number, ratio: number) {
      ;[width, height] = [w, h]
      gl.setPixelRatio(ratio)
      gl.setSize(w, h, false)
      cam.aspect = w / h
      cam.updateProjectionMatrix()
      snowLook.uniforms.k.value = (h * ratio) / Math.tan((cam.fov * Math.PI) / 360)
      fit = clamp(0.86 / cam.aspect, 0.8, 1.35)
    },
    /** Prepares every material before the first picture, the hidden ones too, so that nothing stops later. */
    async warm() {
      const hidden: T.Object3D[] = []
      scene.traverse((o) => {
        if (!o.visible) hidden.push(o)
      })
      for (const o of hidden) o.visible = true
      await gl.compileAsync(scene, cam)
      gl.shadowMap.needsUpdate = true
      gl.render(scene, cam)
      for (const o of hidden) o.visible = false
      shadows = 2
    },
    step,
    /** Goes at once to where everything is heading, for a picture that does not move. */
    settle() {
      for (let i = 0; i < 90; i++) step(1 / 30, i > 88)
    },
    pin: (name: SpotName) => onScreen(SPOTS[name].pin),
    part: (n: number) => onScreen(PARTS[Math.min(n, festive ? 5 : 4)]),
    orb: () => onScreen(ORB),
    setYard,
    focus(name: SpotName | null) {
      goal = name ? SPOTS[name] : HOME
      if (name) turn = 0
      spin = 0
    },
    grab() {
      held = true
      spin = 0
    },
    drag(dx: number, dt: number) {
      const move = -dx * 0.0052
      const past = turn > 0.5 ? turn - 0.5 : turn < -0.8 ? -0.8 - turn : 0
      turn += move * (past && move * turn > 0 ? 1 / (1 + past * 9) : 1)
      spin = spin * 0.6 + (0.4 * move) / Math.max(dt, 0.008)
    },
    drop() {
      held = false
      spin = clamp(spin, -2.4, 2.4)
    },
    /** The first `n` parts shine. */
    light(n: number) {
      if (n > 5 && !lit[5]) starKick = 1
      for (let i = 0; i < 6; i++) lit[i] = i < n ? 1 : 0
    },
    daytime(t: Daytime) {
      want = toLook(LIGHTS[t])
    },
    /** A pet is glad, with hearts; a car blinks. */
    cheer(name: SpotName) {
      const o = things.get(name)
      if (!o) return
      o.hop = 0
      if (o.is === 'pet')
        hearts.forEach((h, i) => {
          h.age = -i * 0.11
          h.from.copy(o.body.position).add(v.set((Math.random() - 0.5) * 0.5, 0.55, 0.2))
          h.beat = Math.random() * 6
        })
    },
    party(seconds: number) {
      party = seconds
      nextBurst = 0
    },
    dispose() {
      canvas.removeEventListener('webglcontextrestored', onBack)
      scene.traverse((o) => {
        if (o instanceof T.Mesh || o instanceof T.Points) o.geometry.dispose()
      })
      gl.dispose()
      gl.forceContextLoss()
    },
  }
}
export type Scene = ReturnType<typeof createScene>
