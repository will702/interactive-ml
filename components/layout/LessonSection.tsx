import React from 'react';

interface LessonSectionProps {
  title?: React.ReactNode;
  children: React.ReactNode;
}

export function LessonSection({ title, children }: LessonSectionProps) {
  return (
    <section className="mb-24 max-w-4xl">
      {title && (
        <div className="mb-10">
          <h2 className="text-4xl font-serif font-medium tracking-tight text-ink italic leading-tight [text-wrap:balance]">
            {title}
          </h2>
          <div className="h-px w-full bg-rule mt-8" />
        </div>
      )}
      <div className="prose prose-slate max-w-none text-ink leading-relaxed text-lg font-serif">
        {children}
      </div>
    </section>
  );
}
