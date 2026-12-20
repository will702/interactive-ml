'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import CVChapter from '@/components/cv/CVChapter';
import MathExpr from '@/components/ml/primitives/Math';
import { LessonSection } from '@/components/layout/LessonSection';
import { ConvAnimation } from '@/components/cv/ConvAnimation';
import { KernelEditor } from '@/components/cv/KernelEditor';
import { ImageUploader } from '@/components/cv/ImageUploader';
import { ImageCompare } from '@/components/cv/ImageCompare';
import Figure from '@/components/ml/primitives/Figure';
import { KERNELS, ASYMMETRIC_KERNEL } from '@/lib/cv/kernels';
import { applyKernel, convVsCorr } from '@/lib/cv/api';
import { Cpu, Repeat, Square, Loader2, ChevronDown } from 'lucide-react';

export default function FilteringPage() {
  const [activeKernel, setActiveKernel] = useState(KERNELS['Box Blur 3x3']);
  const [sourceImage, setSourceImage] = useState<string | null>('/fruits.jpg');
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Conv vs Corr state
  const [cvcKernelName, setCvcKernelName] = useState('Asymmetric Shift');
  const [cvcSource, setCvcSource] = useState<string | null>('/fruits.jpg');
  const [cvcConv, setCvcConv] = useState<string | null>(null);
  const [cvcCorr, setCvcCorr] = useState<string | null>(null);
  const [cvcProcessing, setCvcProcessing] = useState(false);
  const [cvcError, setCvcError] = useState<string | null>(null);

  const handleApplyKernel = async () => {
    if (!sourceImage) return;
    setIsProcessing(true);
    setError(null);
    try {
      const res = await applyKernel(sourceImage, activeKernel);
      setResultImage(`data:image/jpeg;base64,${res.result_image}`);
    } catch (e: unknown) {
      setError((e as Error).message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConvVsCorr = async () => {
    if (!cvcSource) return;
    setCvcProcessing(true);
    setCvcError(null);
    try {
      const kernel = cvcKernelName === 'Asymmetric Shift' ? ASYMMETRIC_KERNEL : KERNELS[cvcKernelName];
      const res = await convVsCorr(cvcSource, kernel);
      setCvcConv(`data:image/jpeg;base64,${res.convolution}`);
      setCvcCorr(`data:image/jpeg;base64,${res.correlation}`);
    } catch (e: unknown) {
      setCvcError((e as Error).message);
    } finally {
      setCvcProcessing(false);
    }
  };

  return (
    <CVChapter title="Image Filtering" subtitle="Vol. I · Part 01 — Spatial convolution and linear operators">
      <div>

        <LessonSection title="The Anatomy of Convolution">
          <p>
            Convolution is the fundamental operation for image filtering. It slides a small matrix
            called a <em>kernel</em> over an image. At each position, we multiply the kernel
            values with the underlying image pixels and sum them to produce a single new pixel in the output.
          </p>
          <Figure framed align="center" caption="The sliding kernel operator in action.">
            <ConvAnimation />
          </Figure>
          <p>
            The operation for a kernel <MathExpr>{`H`}</MathExpr> and image <MathExpr>{`I`}</MathExpr> at pixel <MathExpr>{`(x, y)`}</MathExpr> is:
          </p>
          <div className="my-8 rounded-lg border border-rule bg-surface-2 px-6 py-8">
            <MathExpr block>{`(I * H)[x, y] = \\sum_{i=-k}^k \\sum_{j=-k}^k I[x-i, y-j] \\cdot H[i, j]`}</MathExpr>
          </div>
        </LessonSection>

        <LessonSection title="Interactive Laboratory">
          <p className="mb-8">
            Different kernels produce different effects. A <em>box blur</em> averages neighboring pixels,
            while an <em>edge detector</em> like Sobel highlights gradients. Observe the transformation below.
          </p>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            <div className="space-y-8 lg:col-span-1">
              <ImageUploader
                label="Input image"
                currentImage={sourceImage}
                onImageUpload={(b64) => { setSourceImage(b64); setResultImage(null); }}
              />
              <KernelEditor
                kernel={activeKernel}
                onChange={setActiveKernel}
              />
              <button
                onClick={handleApplyKernel}
                disabled={isProcessing || !sourceImage}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-accent py-3 font-sans text-sm font-medium text-accent-ink shadow-[var(--shadow-sm)] transition-all hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
              >
                {isProcessing ? <Loader2 className="animate-spin" size={15} /> : <Cpu size={15} />}
                {isProcessing ? 'Processing…' : 'Apply operator'}
              </button>
              {error && <p className="rounded-md border border-rule bg-accent-soft p-3 font-sans text-sm text-accent">{error}</p>}
            </div>

            <div className="lg:col-span-2">
              <figure>
                <div className="relative flex min-h-[400px] items-center justify-center overflow-hidden rounded-lg border border-rule bg-surface-2">
                  {sourceImage && resultImage ? (
                    <ImageCompare image1={sourceImage} image2={resultImage} alt1="Original" alt2="Filtered" />
                  ) : sourceImage ? (
                    <div className="relative aspect-video w-full">
                      <Image src={sourceImage} alt="Source" fill className="object-contain" unoptimized />
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-3 text-ink-faint">
                      <Square size={40} strokeWidth={1} className="opacity-30" />
                      <p className="font-sans text-sm">Select an image to begin</p>
                    </div>
                  )}
                </div>
                <figcaption className="caption mt-3 text-center">Drag the handle to compare input and output.</figcaption>
              </figure>
            </div>
          </div>
        </LessonSection>

        <LessonSection title="Correlation vs. Convolution">
          <p>
            In deep learning, what we call &ldquo;convolution&rdquo; is mathematically often <strong>correlation</strong>.
            The only difference is that true convolution flips the kernel horizontally
            and vertically (a <MathExpr>{`180^\\circ`}</MathExpr> rotation) before sliding it over the image.
          </p>

          <div className="my-8 grid grid-cols-1 items-start gap-6 rounded-lg border border-rule bg-surface p-6 md:grid-cols-2 md:p-8">
            <div className="space-y-4">
              <h4 className="font-sans text-sm font-medium text-ink-soft">Reference operator</h4>
              <div className="flex flex-col items-center gap-5 rounded-md border border-rule bg-surface-2 p-5">
                <div className="relative w-full">
                  <select
                    value={cvcKernelName}
                    onChange={(e) => setCvcKernelName(e.target.value)}
                    className="w-full appearance-none rounded-md border border-rule bg-surface p-3 pr-10 font-sans text-sm text-ink transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <option value="Asymmetric Shift">Asymmetric Shift</option>
                    {Object.keys(KERNELS).map(name => (
                      <option key={name} value={name}>{name}</option>
                    ))}
                  </select>
                  <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-faint" />
                </div>
                <div className="text-center">
                  <MathExpr block>{cvcKernelName === 'Asymmetric Shift'
                    ? 'K = \\begin{bmatrix} 0 & 0 & 0 \\\\ 0 & 0 & 0 \\\\ 0 & 0 & 1 \\end{bmatrix}'
                    : `\\text{${cvcKernelName}}`}</MathExpr>
                  <p className="caption mt-3">
                    {cvcKernelName === 'Asymmetric Shift' ? 'Notice the directional shift disparity.' : 'Symmetric operator — no disparity.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-5">
              <ImageUploader
                label="Target image"
                currentImage={cvcSource}
                onImageUpload={setCvcSource}
              />
              <button
                onClick={handleConvVsCorr}
                disabled={cvcProcessing || !cvcSource}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-accent py-3 font-sans text-sm font-medium text-accent-ink shadow-[var(--shadow-sm)] transition-all hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
              >
                {cvcProcessing ? <Loader2 className="animate-spin" size={15} /> : <Repeat size={15} />}
                {cvcProcessing ? 'Computing…' : 'Compare'}
              </button>
              {cvcError && <p className="rounded-md border border-rule bg-accent-soft p-3 font-sans text-sm text-accent">{cvcError}</p>}
            </div>
          </div>

          {cvcConv && cvcCorr && (
            <Figure framed align="center" caption="The disparity between correlation (left) and convolution (right).">
              <div className="mb-3 flex items-center justify-between">
                <span className="font-sans text-sm text-ink-soft">Correlation</span>
                <span className="font-sans text-sm text-ink-soft">Convolution</span>
              </div>
              <div className="overflow-hidden rounded-md border border-rule bg-paper">
                <ImageCompare image1={cvcCorr} image2={cvcConv} alt1="Correlation" alt2="Convolution" />
              </div>
            </Figure>
          )}
        </LessonSection>

      </div>
    </CVChapter>
  );
}
