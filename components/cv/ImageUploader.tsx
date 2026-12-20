'use client';

import React, { useRef } from 'react';
import Image from 'next/image';

interface ImageUploaderProps {
  onImageUpload: (base64: string) => void;
  currentImage?: string | null;
  label?: string;
}

export function ImageUploader({ onImageUpload, currentImage, label = "Upload Image" }: ImageUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result;
      if (typeof result === 'string') {
        onImageUpload(result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex flex-col items-start gap-2">
      <label className="font-sans text-sm font-medium text-ink-soft">{label}</label>
      <div className="flex gap-4 items-center">
        <button
          onClick={() => fileInputRef.current?.click()}
          className="min-h-[44px] rounded-md bg-surface px-4 py-2.5 font-sans text-sm font-medium text-ink border border-rule-strong hover:bg-surface-2 active:scale-[0.98] transition-all shadow-[var(--shadow-sm)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        >
          Choose file
        </button>
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept="image/*"
          className="hidden"
        />
        {currentImage && (
          <div className="relative h-16 w-16 overflow-hidden rounded-md border border-rule">
            <Image src={currentImage} alt="Preview" fill className="object-cover" unoptimized />
          </div>
        )}
      </div>
    </div>
  );
}
