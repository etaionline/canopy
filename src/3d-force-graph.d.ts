declare module "3d-force-graph" {
  import type { Object3D } from "three";
  export interface ForceGraph3DInstance {
    graphData: (data?: unknown) => ForceGraph3DInstance;
    backgroundColor: (c: string) => ForceGraph3DInstance;
    showNavInfo: (v: boolean) => ForceGraph3DInstance;
    nodeVal: (fn: string | ((n: any) => number)) => ForceGraph3DInstance;
    nodeColor: (fn: string | ((n: any) => string)) => ForceGraph3DInstance;
    nodeRelSize: (n: number) => ForceGraph3DInstance;
    nodeOpacity: (n: number) => ForceGraph3DInstance;
    nodeThreeObject: (fn: ((n: any) => Object3D) | null) => ForceGraph3DInstance;
    nodeThreeObjectExtend: (v: boolean) => ForceGraph3DInstance;
    nodeLabel: (fn: string | ((n: any) => string)) => ForceGraph3DInstance;
    linkColor: (fn: string | ((l: any) => string)) => ForceGraph3DInstance;
    linkWidth: (n: number | ((l: any) => number)) => ForceGraph3DInstance;
    linkOpacity: (n: number) => ForceGraph3DInstance;
    linkDirectionalParticles: (n: number) => ForceGraph3DInstance;
    enableNodeDrag: (v: boolean) => ForceGraph3DInstance;
    enableNavigationControls: (v: boolean) => ForceGraph3DInstance;
    warmupTicks: (n: number) => ForceGraph3DInstance;
    cooldownTicks: (n: number) => ForceGraph3DInstance;
    d3AlphaDecay: (n: number) => ForceGraph3DInstance;
    d3VelocityDecay: (n: number) => ForceGraph3DInstance;
    d3Force: (name: string, force?: unknown) => any;
    onNodeClick: (fn: (n: any, e: MouseEvent) => void) => ForceGraph3DInstance;
    onNodeRightClick: (fn: (n: any, e: MouseEvent) => void) => ForceGraph3DInstance;
    onBackgroundClick: (fn: () => void) => ForceGraph3DInstance;
    cameraPosition: (pos?: { x: number; y: number; z: number }, lookAt?: unknown, ms?: number) => any;
    width: (n: number) => ForceGraph3DInstance;
    height: (n: number) => ForceGraph3DInstance;
    pauseAnimation: () => ForceGraph3DInstance;
    resumeAnimation: () => ForceGraph3DInstance;
    refresh: () => ForceGraph3DInstance;
    _destructor: () => void;
  }
  export default function ForceGraph3D(): (el: HTMLElement) => ForceGraph3DInstance;
}
