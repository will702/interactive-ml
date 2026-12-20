'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { ImageUploader } from './ImageUploader';
import { SliderPanel } from './SliderPanel';
import { matchFeatures } from '@/lib/cv/api';
import { Zap, Loader2, Link as LinkIcon } from 'lucide-react';

export function FeatureMatching() {
  const [image1, setImage1] = useState<string | null>('/left01.jpg');
  const [image2, setImage2] = useState<string | null>('/right01.jpg');
  const [result, setResult] = useState<string | null>(null);
  const [matchCount, setMatchCount] = useState<number | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [nFeatures, setNFeatures] = useState(1000);
  const [ratio, setRatio] = useState(0.75);

  const processMatching = React.useCallback(async () => {
    if (!image1 || !image2) return;
    setIsProcessing(true);
    setError(null);
    try {
      const res = await matchFeatures(image1, image2, nFeatures, ratio);
      setResult(`data:image/jpeg;base64,${res.result_image}`);
      setMatchCount(res.match_count);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setIsProcessing(false);
    }
  }, [image1, image2, nFeatures, ratio]);

  useEffect(() => {
    if (image1 && image2) {
      const timer = setTimeout(() => processMatching(), 300);
      return () => clearTimeout(timer);
    }
  }, [image1, image2, processMatching]);

  return (
    <div className="space-y-10">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="space-y-6">
          <ImageUploader label="Left Image" currentImage={image1} onImageUpload={setImage1} />
          <ImageUploader label="Right Image" currentImage={image2} onImageUpload={setImage2} />
        </div>
        <div className="lg:col-span-2 space-y-8">
          <SliderPanel
            title="Matching Parameters (ORB)"
            sliders={[
              { label: 'Max Features', min: 100, max: 5000, step: 100, value: nFeatures, onChange: setNFeatures },
              { label: "Lowe's Ratio Test", min: 0.5, max: 0.95, step: 0.05, value: ratio, onChange: setRatio },
            ]}
          />

          <div className="rounded-lg border border-rule bg-surface-2 p-6">
            <div className="mb-2 flex items-center gap-3">
              <Zap size={18} className="text-accent" />
              <h4 className="font-sans text-[13px] font-medium text-ink">Matching status</h4>
            </div>
            {isProcessing ? (
              <div className="flex items-center gap-2 text-sm font-medium text-accent">
                <Loader2 className="animate-spin" size={20} />
                <span>Computing descriptors & matching…</span>
              </div>
            ) : matchCount !== null ? (
              <p className="text-sm font-medium leading-relaxed text-ink">
                Found <span className="font-mono text-2xl font-semibold">{matchCount}</span> consistent feature correspondences across both images using the Hamming distance.
              </p>
            ) : (
              <p className="text-sm font-medium text-ink-soft">Ready to correlate features.</p>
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
        <div className="relative flex min-h-[400px] items-center justify-center overflow-hidden rounded-lg border border-rule bg-ink">
          {result ? (
            <Image src={result} alt="Matches" fill className="object-contain" unoptimized />
          ) : (
            <div className="flex flex-col items-center gap-4 text-ink-soft">
              <LinkIcon size={64} strokeWidth={1} className="opacity-20" />
              <p className="font-sans text-[13px] font-medium">Awaiting matches</p>
            </div>
          )}

          {isProcessing && (
            <div className="absolute inset-0 flex items-center justify-center bg-ink/60 backdrop-blur-sm">
              <div className="flex flex-col items-center gap-3">
                <div className="h-16 w-16 animate-spin rounded-full border-4 border-paper/20 border-t-paper"></div>
                <span className="text-[13px] font-medium text-paper">Hamming distance…</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
