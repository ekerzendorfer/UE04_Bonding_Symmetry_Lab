/**
 * Zero-dependency custom orthographic 3D vector/projection math engine.
 * Used by both Tab 3 (3D Symmetry Explorer) and Tab 4 (3D Polarity Methane Series).
 */

import { roundTo } from './formatting';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface CameraAngles {
  yaw: number;   // radians around world z axis
  pitch: number; // radians tilting up/down
}

export interface ProjectedPoint {
  sx: number;
  sy: number;
  depth: number; // higher = closer to viewer
}

export function add3(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

export function sub3(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

export function scale3(v: Vec3, s: number): Vec3 {
  return { x: v.x * s, y: v.y * s, z: v.z * s };
}

export function dot3(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

export function cross3(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

export function len3(v: Vec3): number {
  return Math.hypot(v.x, v.y, v.z);
}

export function norm3(v: Vec3): Vec3 {
  const l = len3(v);
  if (l < 1e-9) return { x: 0, y: 0, z: 1 };
  return { x: v.x / l, y: v.y / l, z: v.z / l };
}

export function lerp3(a: Vec3, b: Vec3, t: number): Vec3 {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
  };
}

export function dist3(a: Vec3, b: Vec3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

/**
 * Rodrigues' rotation formula: rotate point p around unit axis u by angleRad.
 */
export function rotateAroundAxis(p: Vec3, axis: Vec3, angleRad: number): Vec3 {
  const u = norm3(axis);
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  const d = dot3(u, p);
  const cr = cross3(u, p);
  return {
    x: roundTo(p.x * c + cr.x * s + u.x * d * (1 - c), 6),
    y: roundTo(p.y * c + cr.y * s + u.y * d * (1 - c), 6),
    z: roundTo(p.z * c + cr.z * s + u.z * d * (1 - c), 6),
  };
}

/**
 * Reflection across a plane passing through the origin with normal n.
 */
export function reflectAcrossPlane(p: Vec3, normal: Vec3): Vec3 {
  const n = norm3(normal);
  const d = dot3(p, n);
  return {
    x: roundTo(p.x - 2 * d * n.x, 6),
    y: roundTo(p.y - 2 * d * n.y, 6),
    z: roundTo(p.z - 2 * d * n.z, 6),
  };
}

/**
 * Inversion through the origin (0, 0, 0).
 */
export function invertThroughOrigin(p: Vec3): Vec3 {
  return {
    x: roundTo(-p.x, 6),
    y: roundTo(-p.y, 6),
    z: roundTo(-p.z, 6),
  };
}

/**
 * Generate an orthonormal basis (u, v) spanning a plane with given normal.
 */
export function planeBasis(normal: Vec3): { u: Vec3; v: Vec3 } {
  const n = norm3(normal);
  const ref: Vec3 = Math.abs(n.z) < 0.9 ? { x: 0, y: 0, z: 1 } : { x: 1, y: 0, z: 0 };
  const u = norm3(cross3(n, ref));
  const v = norm3(cross3(n, u));
  return { u, v };
}

/**
 * Custom orthographic 3D-to-2D projection where world +z is "up" when pitch = 0,
 * yaw orbits horizontally around world z, and pitch tilts toward the +z pole.
 */
export function projectOrthographic(
  p: Vec3,
  camera: CameraAngles,
  cx: number,
  cy: number,
  scale: number
): ProjectedPoint {
  // 1. Rotate around world Z by -yaw
  const cyaw = Math.cos(camera.yaw);
  const syaw = Math.sin(camera.yaw);
  const x1 = p.x * cyaw - p.y * syaw;
  const y1 = p.x * syaw + p.y * cyaw;
  const z1 = p.z;

  // 2. Tilt by pitch around screen-right (x1) axis
  // At pitch = 0: viewer looks along +y1 toward origin, screen right = +x1, screen up = +z1, depth = -y1
  // At pitch = +pi/2: viewer looks from +z1 straight down onto xy plane (Top view along principal axis!)
  const cp = Math.cos(camera.pitch);
  const sp = Math.sin(camera.pitch);

  const sx3 = x1;
  const sy3 = z1 * cp + y1 * sp;
  const depth = z1 * sp - y1 * cp;

  return {
    sx: cx + sx3 * scale,
    sy: cy - sy3 * scale,
    depth,
  };
}

/**
 * Computes orthographic camera angles (yaw, pitch) so the camera looks straight down
 * the given 3D axis vector toward the origin (making the axis project to the viewport center).
 */
export function cameraLookingAlongAxis(axis: Vec3): CameraAngles {
  const u = norm3(axis);
  const clampedZ = Math.max(-1, Math.min(1, u.z));
  const pitch =
    Math.abs(clampedZ) > 0.9999
      ? clampedZ >= 0
        ? Math.PI / 2 - 0.004
        : -Math.PI / 2 + 0.004
      : Math.asin(clampedZ);
  const horiz = Math.hypot(u.x, u.y);
  const yaw = horiz < 1e-6 ? 0 : Math.atan2(-u.x, -u.y);
  return { yaw, pitch };
}

export const CAMERA_PRESETS: Record<'iso' | 'top' | 'side', CameraAngles> = {
  iso: { yaw: 0.58, pitch: 0.42 },
  top: { yaw: 0, pitch: Math.PI / 2 - 0.004 },
  side: { yaw: 0.08, pitch: 0.04 },
};
