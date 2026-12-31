import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { PAINTS } from '@/lib/cars'
import { COATS } from '@/lib/pets'
import type { Coat, Paint } from '@/lib/types'
import { SNOW, bake, ball, box, cone, cyl, extrude, group, paint, put, ring, shapeOf, shiny } from './kit'

export const WOOD = '#8a5a34'
const WHITE = '#ffffff'
const shade = (hex: string, by: number) => `#${new T.Color(hex).multiplyScalar(by).getHexString()}`

export function pineTree(snowy: boolean) {
  const parts = [paint(new T.CylinderGeometry(0.09, 0.12, 0.4, 8).translate(0, 0.2, 0), WOOD)]
  for (let i = 0; i < 4; i++) {
    const r = 0.72 - i * 0.15
    const y = 0.32 + i * 0.42
    parts.push(paint(new T.ConeGeometry(r, 0.78, 14).translate(0, y + 0.39, 0), i % 2 ? '#2b7f5f' : '#24704f'))
    if (snowy) parts.push(paint(new T.ConeGeometry(r * 0.66, 0.5, 14).translate(0, y + 0.56, 0), SNOW))
  }
  return mergeGeometries(parts)
}

export type CarModel = { is: 'car'; body: T.Group; lamps: T.MeshBasicMaterial }
export function car(color: Paint, snowy: boolean): CarModel {
  // A white car would be lost in the snow.
  const main = color === 'light' ? '#c9d8d6' : PAINTS[color].hex
  const dark = shade(main, 0.45)
  const g = group(
    box(1.72, 0.36, 0.86, main, 0, 0.2, 0, 0.15, shiny), box(1.6, 0.12, 0.8, dark, 0, 0.16, 0, 0.05),
    box(0.98, 0.4, 0.74, main, -0.08, 0.5, 0, 0.16, shiny), box(0.86, 0.27, 0.755, '#1d3347', -0.08, 0.54, 0, 0.08, shiny), box(1, 0.25, 0.6, '#1d3347', -0.08, 0.54, 0, 0.09, shiny),
    box(0.07, 0.3, 0.78, main, -0.08, 0.53, 0, 0.02, shiny),
    box(0.8, 0.1, 0.66, SNOW, -0.08, 0.87, 0, 0.05), box(0.36, 0.06, 0.6, SNOW, 0.6, 0.54, 0, 0.03),
    box(0.07, 0.1, 0.5, dark, 0.85, 0.27, 0, 0.03), box(0.1, 0.06, 0.84, '#e8edf2', 0.84, 0.2, 0, 0.03), box(0.1, 0.06, 0.84, '#e8edf2', -0.84, 0.2, 0, 0.03),
  )
  for (const x of [-0.53, 0.53])
    for (const z of [-0.4, 0.4])
      for (const wheel of [cyl(0.19, 0.19, 0.15, '#1b2126', 0, 0, 0), cyl(0.1, 0.1, 0.17, '#dfe6ec', 0, 0, 0, 20)]) {
        wheel.rotation.x = Math.PI / 2
        wheel.position.set(x, 0.19, z)
        g.add(wheel)
      }
  const body = bake(g, snowy)
  const lamps = new T.MeshBasicMaterial({ color: '#fff3c4' })
  for (const z of [-0.28, 0.28]) {
    const lamp = new T.Mesh(new T.SphereGeometry(0.075, 16, 12), lamps)
    lamp.scale.x = 0.5
    lamp.position.set(0.86, 0.39, z)
    const back = new T.Mesh(new T.BoxGeometry(0.04, 0.08, 0.14), new T.MeshBasicMaterial({ color: '#c62e22' }))
    back.position.set(-0.86, 0.4, z)
    body.add(lamp, back)
  }
  return { is: 'car', body, lamps }
}

export type PetModel = { is: 'pet'; body: T.Group; head: T.Group; tail: T.Group; wags: boolean }
function eyes(head: T.Group, x: number, y: number, z: number, r = 0.028) {
  for (const s of [-1, 1]) head.add(ball(r, '#17201f', s * x, y, z, [1, 1.2, 0.6], shiny), ball(r * 0.34, WHITE, s * x + r * 0.3, y + r * 0.4, z + r * 0.55))
}
/** The body, the head and the tail are one mesh each, so the last two can move. */
const animal = (body: T.Object3D, head: T.Group, tail: T.Group, wags: boolean): PetModel => {
  const [h, t] = [bake(head, true), bake(tail, true)]
  return { is: 'pet', body: group(bake(body, true), h, t), head: h, tail: t, wags }
}
export function cat(coat: Coat): PetModel {
  const { hex, dark } = COATS[coat]
  const light = coat === 'white' ? WHITE : '#fff1d8'
  const body = group(ball(0.2, hex, 0, 0.2, -0.02, [0.86, 1.12, 0.95]), ball(0.13, light, 0, 0.19, 0.1, [0.8, 1.1, 0.7]), cyl(0.105, 0.115, 0.045, '#e5533d', 0, 0.315, 0.03))
  for (const s of [-1, 1]) body.add(ball(0.055, light, s * 0.075, 0.04, 0.15, [1, 0.75, 1.3]), ball(0.1, hex, s * 0.13, 0.1, 0.02, [0.8, 0.9, 1.2]))
  const head = group(ball(0.175, hex, 0, 0.02, 0, [1.1, 0.94, 0.95]), ball(0.075, light, 0, -0.045, 0.125, [1.15, 0.75, 0.8]), ball(0.02, '#a93520', 0, -0.015, 0.185))
  for (const s of [-1, 1]) {
    const ear = cone(0.07, 0.13, hex, s * 0.11, 0.12, 0, 4)
    ear.rotation.set(0, 0.78, -s * 0.2)
    head.add(ear)
  }
  for (const x of [-0.045, 0, 0.045]) head.add(box(0.018, 0.075, 0.02, dark, x, 0.12, 0.135, 0.006))
  eyes(head, 0.07, 0.03, 0.152)
  const curl = ring(0.17, 0.042, hex, 3.4)
  curl.position.set(0.15, 0.03, 0)
  const tail = put(group(curl), 0.1, 0.07, -0.14)
  tail.rotation.set(-0.4, 0.5, 0)
  return animal(body, put(head, 0, 0.46, 0.06), tail, false)
}
export function dog(coat: Coat): PetModel {
  const { hex, dark } = COATS[coat]
  const patch = coat === 'white' ? '#a9794a' : dark
  const muzzle = coat === 'black' ? '#8d7a66' : WHITE
  const body = group(ball(0.25, hex, 0, 0.25, -0.03, [0.88, 1.15, 0.95]), cyl(0.14, 0.16, 0.08, '#167a62', 0, 0.4, 0.03), box(0.09, 0.2, 0.04, '#167a62', 0.09, 0.24, 0.17, 0.02))
  for (const s of [-1, 1]) body.add(cyl(0.055, 0.06, 0.24, hex, s * 0.1, 0, 0.15), ball(0.07, hex, s * 0.1, 0.04, 0.19, [1, 0.7, 1.3]), ball(0.12, hex, s * 0.17, 0.11, 0.02, [0.8, 0.9, 1.25]))
  const head = group(ball(0.2, hex, 0, 0, 0, [1, 0.95, 0.95]), ball(0.1, muzzle, 0, -0.06, 0.15, [1.05, 0.8, 1]), ball(0.036, '#20201f', 0, -0.02, 0.25, [1.2, 0.85, 0.8], shiny), ball(0.075, patch, 0.085, 0.045, 0.125, [0.95, 1, 0.5]), ball(0.04, '#ee7c74', 0, -0.135, 0.19, [0.9, 1.2, 0.4]))
  for (const s of [-1, 1]) {
    const ear = ball(0.09, patch, s * 0.2, -0.03, 0, [0.5, 1.35, 0.9])
    ear.rotation.z = s * 0.22
    head.add(ear)
  }
  eyes(head, 0.078, 0.045, 0.178, 0.03)
  const end = ball(0.05, hex, 0, 0.12, -0.06, [0.8, 2.6, 0.8])
  end.rotation.x = -0.5
  return animal(body, put(head, 0, 0.6, 0.08), put(group(end), 0, 0.16, -0.24), true)
}

export function basket() {
  const rim = ring(0.3, 0.035, '#f0bb5a')
  rim.rotation.x = Math.PI / 2
  rim.position.y = 0.3
  const handle = ring(0.27, 0.028, '#a9702a', Math.PI)
  handle.position.y = 0.3
  const bread = put(cyl(0.055, 0.06, 0.42, '#dba15c', 0, 0, 0, 14), -0.08, 0.44, -0.08)
  bread.rotation.z = 0.35
  return group(cyl(0.3, 0.24, 0.3, '#d79a3a', 0, 0, 0, 26), rim, handle, bread, ball(0.1, '#e5533d', -0.12, 0.34, 0.1), ball(0.095, '#7bbf4e', 0.1, 0.33, 0.13), ball(0.09, '#f5b82e', 0.14, 0.34, -0.08), box(0.13, 0.3, 0.13, WHITE, 0.02, 0.2, -0.02, 0.02), box(0.135, 0.1, 0.135, '#2f74b5', 0.02, 0.32, -0.02, 0.01))
}
export const parcels = () =>
  group(
    box(0.52, 0.4, 0.44, '#c99660', 0, 0, 0, 0.02), box(0.1, 0.404, 0.446, '#e8c999', 0, 0, 0, 0.01), box(0.4, 0.32, 0.36, '#d5a670', 0.04, 0.4, 0.02, 0.02),
    box(0.08, 0.324, 0.366, '#e8c999', 0.04, 0.4, 0.02, 0.01), box(0.36, 0.28, 0.34, '#c99660', 0.5, 0, 0.1, 0.02), box(0.08, 0.284, 0.346, '#e8c999', 0.5, 0, 0.1, 0.01),
  )
export function snowman() {
  const nose = cone(0.035, 0.2, '#f08a2c', 0, 0, 0, 12)
  nose.rotation.x = Math.PI / 2
  nose.position.set(0, 1.21, 0.28)
  const g = group(ball(0.38, SNOW, 0, 0.32, 0), ball(0.27, SNOW, 0, 0.84, 0), ball(0.2, SNOW, 0, 1.22, 0), cyl(0.22, 0.24, 0.06, '#e5533d', 0, 1.03, 0), box(0.1, 0.28, 0.05, '#e5533d', 0.14, 0.8, 0.2, 0.02), cyl(0.23, 0.23, 0.03, '#233043', 0, 1.36, 0), cyl(0.15, 0.16, 0.22, '#233043', 0, 1.38, 0), nose)
  for (const y of [0.78, 0.9]) g.add(ball(0.026, '#233043', 0, y, 0.265))
  for (const s of [-1, 1]) {
    const arm = cyl(0.02, 0.025, 0.5, WOOD, 0, 0, 0, 8)
    arm.position.set(s * 0.42, 0.98, 0)
    arm.rotation.z = -s
    g.add(ball(0.024, '#233043', s * 0.07, 1.27, 0.185), arm)
  }
  return g
}
export function mailbox() {
  const top = cyl(0.16, 0.16, 0.46, '#2f74b5', 0, 0, 0, 24)
  top.rotation.x = Math.PI / 2
  top.position.set(0, 0.18, 0)
  return group(box(0.32, 0.2, 0.46, '#2f74b5', 0, 0, 0, 0.06), top, box(0.22, 0.13, 0.02, '#1f4e79', 0, 0.06, 0.235, 0.01), box(0.3, 0.07, 0.44, SNOW, 0, 0.31, 0, 0.035))
}
export const far = (snowy: boolean) => group(box(1.7, 1, 1.4, '#efe0cf', 0, 0, 0, 0.03), box(0.3, 0.6, 0.3, '#b87a62', 0.45, 1.3, -0.2, 0.02), extrude(shapeOf([[-1.1, 0.9], [1.1, 0.9], [0, 1.95]]), 1.7, snowy ? '#f3f7ff' : '#c4573f', 0, 0, -0.85))
