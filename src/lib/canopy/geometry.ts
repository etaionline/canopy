import * as THREE from "three";
import type { FileNode, Kind } from "./types";

function hash32(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function blobScale(size: number): number {
  if (size <= 0) return 0.18;
  return Math.min(3.4, 0.32 + Math.log2(size + 1) * 0.085);
}

export function makeBlobGeometry(node: FileNode): THREE.BufferGeometry {
  if (node.isDir) return makeBagGeometry(node);
  const kind = node.kind;
  const seed = hash32(node.path);
  let geo: THREE.BufferGeometry;
  switch (kind) {
    case "image":
      geo = new THREE.IcosahedronGeometry(1, 2);
      squash(geo, 1.15, 0.42, 1.05);
      break;
    case "video":
      geo = new THREE.CapsuleGeometry(0.55, 1.35, 4, 10);
      break;
    case "audio":
      geo = new THREE.TorusGeometry(0.72, 0.28, 8, 18);
      break;
    case "document":
      geo = new THREE.BoxGeometry(1.2, 0.18, 0.9);
      break;
    case "code":
      geo = new THREE.OctahedronGeometry(1, 0);
      break;
    case "archive":
      geo = new THREE.DodecahedronGeometry(1, 0);
      break;
    case "disk":
      geo = new THREE.CylinderGeometry(1, 1, 0.22, 24);
      break;
    case "package":
      geo = new THREE.BoxGeometry(1, 1, 1);
      break;
    case "zero":
      geo = new THREE.TetrahedronGeometry(0.55, 0);
      break;
    default:
      geo = new THREE.IcosahedronGeometry(1, 1);
  }
  rumple(geo, seed, kind === "zero" ? 0.04 : 0.12);
  geo.computeVertexNormals();
  return geo;
}

function makeBagGeometry(node: FileNode): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1, 3);
  const pos = geo.attributes.position;
  const tmp = new THREE.Vector3();
  const kids = node.children.slice(0, 14);
  const total = Math.max(1, node.size);
  const dirs = kids.map((c, i) => {
    const t = (i + 0.5) / Math.max(1, kids.length);
    const phi = Math.acos(1 - 2 * ((hash32(c.id) % 1000) / 1000));
    const theta = 2 * Math.PI * t * 1.618;
    return {
      dir: new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta),
        Math.cos(phi),
        Math.sin(phi) * Math.sin(theta),
      ).normalize(),
      w: Math.pow(c.size / total, 0.55),
    };
  });
  const seed = hash32(node.path);
  for (let i = 0; i < pos.count; i++) {
    tmp.fromBufferAttribute(pos, i);
    const n = tmp.clone().normalize();
    let extra = 0;
    for (const d of dirs) {
      extra += Math.max(0, n.dot(d.dir)) ** 3 * d.w * 1.15;
    }
    const nse = simplexish(n.x, n.y, n.z, seed) * 0.08;
    tmp.setLength(1 + extra + nse);
    pos.setXYZ(i, tmp.x, tmp.y, tmp.z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function squash(geo: THREE.BufferGeometry, x: number, y: number, z: number) {
  geo.scale(x, y, z);
}

function rumple(geo: THREE.BufferGeometry, seed: number, amp: number) {
  const pos = geo.attributes.position;
  const tmp = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    tmp.fromBufferAttribute(pos, i);
    const n = tmp.clone().normalize();
    const d = 1 + simplexish(n.x, n.y, n.z, seed) * amp;
    tmp.multiplyScalar(d);
    pos.setXYZ(i, tmp.x, tmp.y, tmp.z);
  }
  pos.needsUpdate = true;
}

function simplexish(x: number, y: number, z: number, seed: number): number {
  const s = seed * 0.000001;
  return (
    Math.sin(x * 3.1 + s) * Math.cos(y * 2.7 - s) * 0.55 +
    Math.sin(z * 4.3 + y * 1.2) * 0.45
  );
}

export function layoutPhyllotaxis(
  nodes: FileNode[],
  spread = 6.4,
): Map<string, THREE.Vector3> {
  const map = new Map<string, THREE.Vector3>();
  const golden = Math.PI * (3 - Math.sqrt(5));
  const sorted = [...nodes].sort((a, b) => b.size - a.size);
  sorted.forEach((n, i) => {
    const r = spread * Math.sqrt((i + 1) / Math.max(1, sorted.length)) * (0.55 + blobScale(n.size) * 0.18);
    const a = i * golden;
    const y = ((hash32(n.id) % 100) / 100 - 0.5) * 1.4;
    map.set(n.id, new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
  });
  return map;
}

export function kindMetal(kind: Kind): { metal: number; rough: number; trans: number } {
  if (kind === "folder") return { metal: 0.72, rough: 0.28, trans: 0.22 };
  if (kind === "zero") return { metal: 0.1, rough: 0.55, trans: 0.05 };
  if (kind === "code") return { metal: 0.85, rough: 0.18, trans: 0 };
  if (kind === "image") return { metal: 0.2, rough: 0.4, trans: 0.08 };
  return { metal: 0.55, rough: 0.35, trans: 0 };
}
