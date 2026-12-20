'use client';

import React, { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Box, Cylinder } from '@react-three/drei';
import { ImageUploader } from './ImageUploader';
import { computeTriangulation } from '@/lib/cv/api';
import { Box as BoxIcon, Loader2, Globe, Video } from 'lucide-react';

export function TriangulationViewer() {
  const [image1, setImage1] = useState<string | null>('/left01.jpg');
  const [image2, setImage2] = useState<string | null>('/right01.jpg');
  const [points3D, setPoints3D] = useState<number[][] | null>(null);
  const [cam2Pos, setCam2Pos] = useState<number[] | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleTriangulate = async () => {
    if (!image1 || !image2) return;
    setIsProcessing(true);
    setError(null);
    try {
      const res = await computeTriangulation(image1, image2, 3000, 0.75, 1.0);
      setPoints3D(res.points_3d);
      setCam2Pos(res.cam2_pos);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-16">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-start">
        <ImageUploader label="Stereo Primary" currentImage={image1} onImageUpload={setImage1} />
        <ImageUploader label="Stereo Secondary" currentImage={image2} onImageUpload={setImage2} />
      </div>

      <div className="flex flex-col items-center">
        <button
          onClick={handleTriangulate}
          disabled={isProcessing || !image1 || !image2}
          className="group relative flex min-h-[44px] items-center gap-3 rounded-md bg-accent px-8 py-3.5 font-sans text-sm font-medium text-accent-ink transition-opacity hover:opacity-90 disabled:opacity-30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        >
          {isProcessing ? <Loader2 className="animate-spin" size={14} /> : <Video size={14} />}
          {isProcessing ? 'Processing reconstruction…' : 'Run 3D triangulation'}
        </button>
        {error && <p className="mt-6 rounded-md border border-rule bg-accent-soft px-6 py-3 font-sans text-xs font-medium text-accent">{error}</p>}
      </div>

      {points3D && cam2Pos ? (() => {
        const pts = points3D.map(([x, y, z]) => [x, -y, z]);
        const c2 = [cam2Pos[0], -cam2Pos[1], cam2Pos[2]];

        const centroid = pts.length > 0
          ? pts.reduce((a, p) => [a[0]+p[0], a[1]+p[1], a[2]+p[2]], [0,0,0])
              .map(v => v / pts.length)
          : [0, 0, 5];
        const extent = pts.length > 0
          ? Math.max(2, ...pts.map(p =>
              Math.hypot(p[0]-centroid[0], p[1]-centroid[1], p[2]-centroid[2])))
          : 5;

        const camScale = Math.max(0.2, extent * 0.05);

        const camPos: [number,number,number] = [
          centroid[0],
          centroid[1] + extent * 0.8,
          centroid[2] - extent * 2,
        ];

        return (
          <div className="group relative h-[600px] w-full overflow-hidden rounded-lg border border-rule bg-paper-warm">
            <Canvas camera={{ position: camPos, fov: 50 }} gl={{ alpha: true }}>
              <ambientLight intensity={1.5} />
              <pointLight position={[10, 10, 10]} intensity={1} />
              <pointLight position={[-10, -10, -10]} intensity={0.5} />

              {pts.length > 0 && (
                <points>
                  <bufferGeometry>
                    <bufferAttribute
                      attach="attributes-position"
                      args={[new Float32Array(pts.flat()), 3]}
                    />
                  </bufferGeometry>
                  <pointsMaterial size={2} color="#1e3a8a" sizeAttenuation={false} transparent opacity={0.4} />
                </points>
              )}

              {/* Camera 1 — origin */}
              <group position={[0, 0, 0]}>
                <Box args={[camScale, camScale * 0.6, camScale * 0.8]}>
                  <meshStandardMaterial color="#94a3b8" />
                </Box>
                <Cylinder args={[camScale * 0.3, camScale * 0.3, camScale * 0.4, 32]} rotation={[Math.PI/2, 0, 0]} position={[0, 0, camScale * 0.5]}>
                  <meshStandardMaterial color="#94a3b8" />
                </Cylinder>
              </group>

              {/* Camera 2 — estimated */}
              <group position={[c2[0], c2[1], c2[2]]}>
                <Box args={[camScale, camScale * 0.6, camScale * 0.8]}>
                  <meshStandardMaterial color="#1e3a8a" />
                </Box>
                <Cylinder args={[camScale * 0.3, camScale * 0.3, camScale * 0.4, 32]} rotation={[Math.PI/2, 0, 0]} position={[0, 0, camScale * 0.5]}>
                  <meshStandardMaterial color="#1e3a8a" />
                </Cylinder>
              </group>

              <OrbitControls makeDefault target={centroid as [number,number,number]} />
            </Canvas>

            <div className="pointer-events-none absolute left-8 top-8 flex flex-col gap-2">
              <div className="flex items-center gap-3 rounded-md border border-rule bg-paper/80 px-4 py-2 font-sans text-[13px] font-medium text-ink-soft backdrop-blur-md">
                <div className="h-1.5 w-1.5 rounded-full bg-ink-soft" />
                Reference pose
              </div>
              <div className="flex items-center gap-3 rounded-md border border-rule bg-paper/80 px-4 py-2 font-sans text-[13px] font-medium text-accent backdrop-blur-md">
                <div className="h-1.5 w-1.5 rounded-full bg-accent" />
                Recovered pose
              </div>
            </div>

            <div className="pointer-events-none absolute bottom-8 left-0 flex w-full justify-center px-8 opacity-0 transition-opacity group-hover:opacity-100">
              <div className="flex items-center gap-6 rounded-md border border-rule bg-paper/90 px-6 py-3 text-ink-soft backdrop-blur-xl">
                <div className="flex items-center gap-3">
                  <Globe size={14} className="text-ink-soft" />
                  <span className="font-sans text-[13px] font-medium">{pts.length} correspondences</span>
                </div>
                <div className="h-4 w-px bg-rule" />
                <span className="font-sans text-[13px] font-medium">Rotate · Zoom · Pan</span>
              </div>
            </div>

            <div className="caption pointer-events-none absolute bottom-8 right-8">
              3D point reconstruction
            </div>
          </div>
        );
      })() : (
        <div className="relative flex h-[600px] w-full flex-col items-center justify-center gap-6 overflow-hidden rounded-lg border border-rule bg-paper-warm text-ink-soft">
          <div className="relative flex flex-col items-center gap-6">
            <BoxIcon size={64} strokeWidth={0.5} className="opacity-10" />
            {isProcessing && (
              <div className="absolute inset-0 flex items-center justify-center">
                <Loader2 className="animate-spin text-accent/20" size={32} />
              </div>
            )}
            <p className="caption">Awaiting stereo geometry</p>
          </div>
        </div>
      )}
    </div>
  );
}
