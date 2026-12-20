'use client';

import React from 'react';
import { ReactCompareSlider, ReactCompareSliderImage } from 'react-compare-slider';

interface ImageCompareProps {
  image1: string;
  image2: string;
  alt1?: string;
  alt2?: string;
}

export function ImageCompare({ image1, image2, alt1 = "Before", alt2 = "After" }: ImageCompareProps) {
  return (
    <div className="overflow-hidden rounded-md border border-rule bg-paper-warm">
      <ReactCompareSlider
        itemOne={<ReactCompareSliderImage src={image1} alt={alt1} />}
        itemTwo={<ReactCompareSliderImage src={image2} alt={alt2} />}
        className="w-full aspect-video object-contain"
      />
    </div>
  );
}
