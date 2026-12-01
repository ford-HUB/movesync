"use client";

import { Box, CircleAlert } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "cn";

import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/api/api-error";

type ModelStats = { vertices: number; faces: number; size: { x: number; y: number; z: number }; hasColors: boolean };

type Props = { load: () => Promise<ArrayBuffer>; cacheKey: string; label: string; className?: string };

type ViewerState = { kind: "loading" } | { kind: "ready"; stats: ModelStats } | { kind: "error"; message: string };

const formatMetres = (value: number) => (value >= 10 ? value.toFixed(1) : value.toFixed(2));

export function PlyModelViewer({ load, cacheKey, label, className }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<ViewerState>({ kind: "loading" });

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let disposed = false;
    let cleanup = () => {};

    void (async () => {
      try {
        const [THREE, { PLYLoader }, { OrbitControls }] = await Promise.all([
          import("three"),
          import("three/examples/jsm/loaders/PLYLoader.js"),
          import("three/examples/jsm/controls/OrbitControls.js"),
        ]);
        const geometry = new PLYLoader().parse(await load());
        if (disposed) {
          geometry.dispose();
          return;
        }

        if (!geometry.getAttribute("normal")) geometry.computeVertexNormals();
        geometry.computeBoundingBox();
        const box = geometry.boundingBox!;
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        geometry.translate(-center.x, -center.y, -center.z);
        const radius = Math.max(size.x, size.y, size.z) / 2 || 1;

        const hasColors = Boolean(geometry.getAttribute("color"));
        const material = new THREE.MeshStandardMaterial({
          color: hasColors ? 0xffffff : 0xb8bcc4,
          vertexColors: hasColors,
          roughness: 0.75,
          metalness: 0.05,
          side: THREE.DoubleSide,
        });
        const mesh = new THREE.Mesh(geometry, material);

        const scene = new THREE.Scene();
        scene.add(mesh);
        scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f98, 2.2));
        const sun = new THREE.DirectionalLight(0xffffff, 1.6);
        sun.position.set(radius * 2, radius * 3, radius * 2);
        scene.add(sun);

        const camera = new THREE.PerspectiveCamera(40, 1, radius / 100, radius * 100);
        camera.position.set(radius * 2.2, radius * 1.4, radius * 2.2);

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        mount.appendChild(renderer.domElement);
        renderer.domElement.style.display = "block";
        renderer.domElement.setAttribute("aria-hidden", "true");

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.autoRotate = true;
        controls.autoRotateSpeed = 1.5;
        controls.addEventListener("start", () => {
          controls.autoRotate = false;
        });

        const resize = () => {
          const { clientWidth, clientHeight } = mount;
          if (clientWidth === 0 || clientHeight === 0) return;
          renderer.setSize(clientWidth, clientHeight, false);
          renderer.domElement.style.width = "100%";
          renderer.domElement.style.height = "100%";
          camera.aspect = clientWidth / clientHeight;
          camera.updateProjectionMatrix();
        };
        const observer = new ResizeObserver(resize);
        observer.observe(mount);
        resize();

        renderer.setAnimationLoop(() => {
          controls.update();
          renderer.render(scene, camera);
        });

        setState({
          kind: "ready",
          stats: {
            vertices: geometry.getAttribute("position").count,
            faces: geometry.index ? geometry.index.count / 3 : geometry.getAttribute("position").count / 3,
            size: { x: size.x, y: size.y, z: size.z },
            hasColors,
          },
        });

        cleanup = () => {
          observer.disconnect();
          renderer.setAnimationLoop(null);
          controls.dispose();
          geometry.dispose();
          material.dispose();
          renderer.dispose();
          renderer.domElement.remove();
        };
      } catch (error) {
        if (!disposed) {
          setState({ kind: "error", message: errorMessage(error) });
        }
      }
    })();

    return () => {
      disposed = true;
      cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload only when the model changes, not when the caller re-creates load
  }, [cacheKey]);

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div
        role="img"
        aria-label={`Rotatable 3D preview of the ${label}. Drag to rotate, scroll to zoom.`}
        className="relative min-h-[320px] flex-1 overflow-hidden rounded-xl bg-muted"
      >
        <div ref={mountRef} className="absolute inset-0 cursor-grab active:cursor-grabbing" />
        {state.kind === "loading" ? <Skeleton className="absolute inset-0 rounded-none" /> : null}
        {state.kind === "error" ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center">
            <CircleAlert aria-hidden className="size-6 text-destructive-strong" />
            <p className="text-sm font-semibold">Couldn&apos;t open this 3D model</p>
            <p className="text-sm text-muted-foreground">{state.message}</p>
          </div>
        ) : null}
      </div>
      {state.kind === "ready" ? (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <Box aria-hidden className="size-3.5" />
          <span>{state.stats.vertices.toLocaleString("en-PH")} vertices</span>
          <span>{Math.round(state.stats.faces).toLocaleString("en-PH")} faces</span>
          <span>
            {formatMetres(state.stats.size.x)} × {formatMetres(state.stats.size.y)} × {formatMetres(state.stats.size.z)} (file units, usually metres)
          </span>
          <span>{state.stats.hasColors ? "Has its own colours" : "No colours (shown in grey)"}</span>
        </p>
      ) : null}
    </div>
  );
}
