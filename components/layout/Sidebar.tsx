'use client';

import Link from 'next/link';
import { Home, Search, Camera, Globe, Layers, BookOpen, TreePine, Box, CircleDot, Maximize2 } from 'lucide-react';
import { usePathname } from 'next/navigation';

const cvLinks = [
  { href: '/cv/filtering', label: 'Image Filtering', icon: Search, vol: 'I' },
  { href: '/cv/features', label: 'Feature Points', icon: Layers, vol: 'II' },
  { href: '/cv/camera-model', label: 'Camera Model', icon: Camera, vol: 'III' },
  { href: '/cv/epipolar', label: 'Epipolar Geometry', icon: Globe, vol: 'IV' },
];

const mlLinks = [
  { href: '/ml/trees', label: 'Decision Trees', icon: TreePine, vol: 'I' },
  { href: '/ml/svm', label: 'SVM', icon: Box, vol: 'II' },
  { href: '/ml/clustering', label: 'Clustering', icon: CircleDot, vol: 'III' },
  { href: '/ml/dimred', label: 'Dim. Reduction', icon: Maximize2, vol: 'IV' },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden md:flex w-72 bg-paper-warm border-r border-rule flex-col h-full shrink-0 relative overflow-hidden">

      <div className="relative z-10 p-8 pt-12 border-b border-rule">
        <Link href="/" className="group block">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-6 h-px bg-accent group-hover:w-10 transition-all duration-500" />
            <span className="text-[10px] font-sans font-bold text-ink-soft tracking-[0.4em] uppercase">
              Interactive Lab
            </span>
          </div>
          <h1 className="text-2xl font-serif font-medium tracking-tight text-ink leading-none">
            ML & CV <span className="italic">Series</span>
          </h1>
        </Link>
      </div>

      <nav className="relative z-10 flex-1 p-6 space-y-8 overflow-y-auto mt-4">
        {/* Home */}
        <div>
          <Link
            href="/"
            className={`flex items-center justify-between px-3 py-3 group transition-all duration-300 rounded-sm ${
              pathname === '/' ? 'bg-paper shadow-sm border border-rule' : 'hover:translate-x-1'
            }`}
          >
            <div className="flex items-center gap-4">
              <Home size={16} strokeWidth={1.5} className={`${pathname === '/' ? 'text-accent' : 'text-ink-soft/50 group-hover:text-ink-soft'} transition-colors`} />
              <span className={`text-[13px] font-serif ${pathname === '/' ? 'text-accent font-medium' : 'text-ink-soft group-hover:text-ink'} transition-colors`}>
                Introduction
              </span>
            </div>
          </Link>
        </div>

        {/* Computer Vision Section */}
        <div>
          <span className="text-[9px] font-sans font-bold text-ink-soft/40 uppercase tracking-[0.3em] ml-2 block mb-6">
            Computer Vision
          </span>
          <div className="space-y-1">
            {cvLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center justify-between px-3 py-3 group transition-all duration-300 rounded-sm ${
                    isActive ? 'bg-paper shadow-sm border border-rule' : 'hover:translate-x-1'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <link.icon size={16} strokeWidth={1.5} className={`${isActive ? 'text-accent' : 'text-ink-soft/50 group-hover:text-ink-soft'} transition-colors`} />
                    <span className={`text-[13px] font-serif ${isActive ? 'text-accent font-medium' : 'text-ink-soft group-hover:text-ink'} transition-colors`}>
                      {link.label}
                    </span>
                  </div>
                  {link.vol && (
                    <span className={`text-[9px] font-sans font-bold transition-colors ${isActive ? 'text-accent/40' : 'text-ink-soft/30'}`}>
                      {link.vol}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Machine Learning Section */}
        <div>
          <span className="text-[9px] font-sans font-bold text-ink-soft/40 uppercase tracking-[0.3em] ml-2 block mb-6">
            Machine Learning
          </span>
          <div className="space-y-1">
            {mlLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center justify-between px-3 py-3 group transition-all duration-300 rounded-sm ${
                    isActive ? 'bg-paper shadow-sm border border-rule' : 'hover:translate-x-1'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <link.icon size={16} strokeWidth={1.5} className={`${isActive ? 'text-accent' : 'text-ink-soft/50 group-hover:text-ink-soft'} transition-colors`} />
                    <span className={`text-[13px] font-serif ${isActive ? 'text-accent font-medium' : 'text-ink-soft group-hover:text-ink'} transition-colors`}>
                      {link.label}
                    </span>
                  </div>
                  {link.vol && (
                    <span className={`text-[9px] font-sans font-bold transition-colors ${isActive ? 'text-accent/40' : 'text-ink-soft/30'}`}>
                      {link.vol}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      <div className="relative z-10 p-8 border-t border-rule">
        <div className="flex items-center gap-3 text-ink-soft/40 mb-4">
          <BookOpen size={14} />
          <span className="text-[9px] font-sans font-bold uppercase tracking-[0.2em]">Curated Series</span>
        </div>
        <div className="text-[9px] font-serif italic text-ink-soft leading-relaxed">
          A physical exploration of vision & learning principles. <br />
          Volume I — Edition 2026
        </div>
      </div>
    </aside>
  );
}
