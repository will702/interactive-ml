import React from 'react';

interface LessonSectionProps {
  title?: React.ReactNode;
  children: React.ReactNode;
}

export function LessonSection({ title, children }: LessonSectionProps) {
  return (
    <section className="mb-16">
      {title && (
        <div className="mb-8">
          <h2 className="font-serif text-[var(--step-3)] font-semibold leading-tight tracking-[-0.01em] text-ink [text-wrap:balance]">
            {title}
          </h2>
          <div className="mt-5 h-px w-full bg-rule" />
        </div>
      )}
      <div className="prose max-w-none">
        {children}
      </div>
    </section>
  );
}
