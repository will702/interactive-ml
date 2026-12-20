'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { ImageUploader } from './ImageUploader';
import { SliderPanel } from './SliderPanel';
import { estimateHomography } from '@/lib/cv/api';
import { Wand2, Loader2, ShieldCheck } from 'lucide-react';

export function HomographyDemo() {
  const [image1, setImage1] = useState<string | null>('/left01.jpg');
  const [image2, setImage2] = useState<string | null>('/right01.jpg');
  const [result, setResult] = useState<string | null>(null);
  const [inliers, setInliers] = useState<number | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [nFeatures, setNFeatures] = useState(3000);
  const [ratio, setRatio] = useState(0.75);
  const [ransac, setRansac] = useState(5.0);

  const processHomography = React.useCallback(async () => {
    if (!image1 || !image2) return;
    setIsProcessing(true);
    setError(null);
    try {
      const res = await estimateHomography(image1, image2, nFeatures, ratio, ransac);
      setResult(`data:image/jpeg;base64,${res.result_image}`);
      setInliers(res.inlier_count);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setIsProcessing(false);
    }
  }, [image1, image2, nFeatures, ratio, ransac]);

  useEffect(() => {
    if (image1 && image2) {
      const timer = setTimeout(() => processHomography(), 400);
      return () => clearTimeout(timer);
    }
  }, [image1, image2, processHomography]);

  return (
    <div className="space-y-10">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="space-y-6">
          <ImageUploader label="Source (Image 1)" currentImage={image1} onImageUpload={setImage1} />
          <ImageUploader label="Target (Image 2)" currentImage={image2} onImageUpload={setImage2} />
        </div>
        <div className="lg:col-span-2 space-y-8">
          <SliderPanel
            title="Geometric Solver (RANSAC)"
            sliders={[
              { label: 'Max Features', min: 1000, max: 5000, step: 500, value: nFeatures, onChange: setNFeatures },
              { label: "Lowe's Ratio", min: 0.5, max: 0.95, step: 0.05, value: ratio, onChange: setRatio },
              { label: 'RANSAC Threshold', min: 1.0, max: 20.0, step: 1.0, value: ransac, onChange: setRansac },
            ]}
          />

          <div className="rounded-lg border border-rule bg-surface-2 p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <ShieldCheck size={18} className="text-accent" />
                <h4 className="font-sans text-[13px] font-medium text-ink">Solver consensus</h4>
              </div>
              {inliers !== null && !isProcessing && (
                <span className="rounded border border-rule bg-surface px-2 py-1 text-[11px] font-medium text-ink-soft">Verified</span>
              )}
            </div>

            {isProcessing ? (
              <div className="flex items-center gap-3 text-sm font-medium text-accent">
                <Loader2 className="animate-spin" size={20} />
                <span>Estimating homography matrix…</span>
              </div>
            ) : inliers !== null ? (
              <div className="space-y-1">
                <p className="text-lg font-medium leading-none text-ink">
                  <span className="font-mono text-3xl font-semibold">{inliers}</span> inliers
                </p>
                <p className="text-sm font-medium text-ink-soft">Matched points after outlier rejection.</p>
              </div>
            ) : (
              <p className="text-sm font-medium text-ink-soft">Ready to compute the perspective warp.</p>
            )}
          </div>
        </div>
      </div>

      {error && (
        <p className="rounded-md border border-rule bg-surface-2 p-4 text-center font-sans text-[13px] font-medium text-accent">
          {error}
        </p>
      )}

      <div className="group relative">
        <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-lg border border-rule bg-paper-warm">
          {result ? (
            <Image src={result} alt="Warped Overlay" fill className="object-contain" unoptimized />
          ) : (
            <div className="flex flex-col items-center gap-4 text-ink-soft">
              <Wand2 size={64} strokeWidth={1} className="opacity-20" />
              <p className="font-sans text-[13px] font-medium">Awaiting warp</p>
            </div>
          )}

          {isProcessing && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-paper/70 backdrop-blur-md">
              <div className="relative">
                <div className="h-20 w-20 animate-spin rounded-full border-4 border-accent/10 border-t-accent"></div>
                <Wand2 className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-accent" size={24} />
              </div>
              <span className="text-[13px] font-medium text-ink">Solving RANSAC…</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
