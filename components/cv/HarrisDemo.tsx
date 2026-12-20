'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { ImageUploader } from './ImageUploader';
import { SliderPanel } from './SliderPanel';
import { harrisCorners } from '@/lib/cv/api';
import { Sparkles, Loader2 } from 'lucide-react';

export function HarrisDemo() {
  const [image, setImage] = useState<string | null>('/fruits.jpg');
  const [result, setResult] = useState<string | null>(null);
  const [cornerCount, setCornerCount] = useState<number | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [blockSize, setBlockSize] = useState(2);
  const [ksize, setKsize] = useState(3);
  const [k, setK] = useState(0.04);
  const [threshold, setThreshold] = useState(0.01);

  const processImage = React.useCallback(async () => {
    if (!image) return;
    setIsProcessing(true);
    setError(null);
    try {
      const res = await harrisCorners(image, blockSize, ksize, k, threshold);
      setResult(`data:image/jpeg;base64,${res.result_image}`);
      setCornerCount(res.corner_count);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setIsProcessing(false);
    }
  }, [image, blockSize, ksize, k, threshold]);

  useEffect(() => {
    if (image) {
      const timer = setTimeout(() => processImage(), 300);
      return () => clearTimeout(timer);
    }
  }, [image, processImage]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 items-start">
      <div className="lg:col-span-1 space-y-8">
        <ImageUploader label="Source Image" currentImage={image} onImageUpload={setImage} />

        <SliderPanel
          title="Harris Parameters"
          sliders={[
            { label: 'Block Size', min: 2, max: 10, step: 1, value: blockSize, onChange: setBlockSize },
            { label: 'Sobel K-Size', min: 3, max: 7, step: 2, value: ksize, onChange: setKsize },
            { label: 'k (Sensitivity)', min: 0.01, max: 0.1, step: 0.01, value: k, onChange: setK },
            { label: 'Threshold Ratio', min: 0.001, max: 0.1, step: 0.001, value: threshold, onChange: setThreshold },
          ]}
        />
        {error && (
          <p className="rounded-md border border-rule bg-surface-2 p-4 font-sans text-[13px] font-medium text-accent">
            {error}
          </p>
        )}
      </div>

      <div className="space-y-4 lg:col-span-2">
        <div className="group relative">
          <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-lg border border-rule bg-paper-warm">
            {result ? (
              <Image src={result} alt="Harris Corners" fill className="object-contain p-2" unoptimized />
            ) : (
              <div className="flex flex-col items-center gap-4 text-ink-soft">
                {isProcessing ? (
                  <Loader2 className="w-10 h-10 animate-spin text-accent" />
                ) : (
                  <Sparkles className="w-10 h-10 opacity-20" />
                )}
                <p className="font-sans text-[13px] font-medium">
                  {isProcessing ? 'Detecting corners…' : 'Ready for detection'}
                </p>
              </div>
            )}

            {isProcessing && (
              <div className="absolute inset-0 flex items-center justify-center bg-paper/60 backdrop-blur-[2px] transition-opacity">
                <div className="flex items-center gap-3 rounded-md border border-rule bg-surface px-6 py-3 shadow-[var(--shadow-sm)]">
                  <Loader2 className="h-5 w-5 animate-spin text-accent" />
                  <span className="text-sm font-medium text-ink">Analyzing gradients…</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {cornerCount !== null && !isProcessing && (
          <div className="mx-auto flex w-fit items-center gap-3 rounded-md border border-rule bg-surface-2 px-6 py-3">
            <Sparkles size={18} className="text-accent" />
            <p className="text-sm font-medium tracking-tight text-ink">
              Corners detected: <span className="ml-1 font-mono text-xl font-semibold">{cornerCount}</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
