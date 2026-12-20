'use client';

import Link from 'next/link';
import { Home, Search, Camera, Globe, Layers, TreePine, Box, CircleDot, Maximize2, type LucideIcon } from 'lucide-react';
import { usePathname } from 'next/navigation';

type NavItem = { href: string; label: string; icon: LucideIcon };

const cvLinks: NavItem[] = [
  { href: '/cv/filtering', label: 'Image Filtering', icon: Search },
  { href: '/cv/features', label: 'Feature Points', icon: Layers },
  { href: '/cv/camera-model', label: 'Camera Model', icon: Camera },
  { href: '/cv/epipolar', label: 'Epipolar Geometry', icon: Globe },
];

const mlLinks: NavItem[] = [
  { href: '/ml/trees', label: 'Decision Trees', icon: TreePine },
  { href: '/ml/svm', label: 'SVM', icon: Box },
  { href: '/ml/clustering', label: 'Clustering', icon: CircleDot },
  { href: '/ml/dimred', label: 'Dim. Reduction', icon: Maximize2 },
];

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? 'page' : undefined}
      className={`group/link relative flex items-center gap-3 rounded-md py-2 pl-3.5 pr-3 font-sans text-sm transition-colors duration-150 ${
        active
          ? 'bg-surface text-ink font-medium shadow-[var(--shadow-sm)] ring-1 ring-rule'
          : 'text-ink-soft hover:bg-surface-2 hover:text-ink'
      }`}
    >
      <span
        className={`absolute left-0 top-1/2 w-[3px] -translate-y-1/2 rounded-full bg-accent transition-all duration-200 ${
          active ? 'h-5 opacity-100' : 'h-2 opacity-0 group-hover/link:h-3.5 group-hover/link:opacity-40'
        }`}
      />
      <Icon
        size={16}
        strokeWidth={1.75}
        className={`shrink-0 transition-colors ${active ? 'text-accent' : 'text-ink-faint group-hover/link:text-ink-soft'}`}
      />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

function NavGroup({ label, items, pathname }: { label: string; items: NavItem[]; pathname: string }) {
  return (
    <div>
      <span className="mb-2.5 block px-3.5 font-sans text-[10.5px] font-semibold uppercase tracking-[0.16em] text-ink-faint">
        {label}
      </span>
      <div className="space-y-0.5">
        {items.map((item) => (
          <NavLink key={item.href} item={item} active={pathname === item.href} />
        ))}
      </div>
    </div>
  );
}

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden h-full w-[var(--sidebar-w)] shrink-0 flex-col border-r border-rule bg-paper-warm md:flex">
      {/* Brand */}
      <div className="border-b border-rule px-5 py-6">
        <Link href="/" className="group block">
          <div className="mb-2.5 flex items-center gap-2">
            <span className="h-px w-5 bg-accent transition-all duration-500 group-hover:w-8" />
            <span className="font-sans text-[10.5px] font-semibold uppercase tracking-[0.16em] text-ink-faint">
              Interactive Lab
            </span>
          </div>
          <h1 className="font-serif text-xl font-semibold leading-tight tracking-tight text-ink">
            ML &amp; CV Series
          </h1>
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-7 overflow-y-auto px-3 py-6">
        <NavLink item={{ href: '/', label: 'Introduction', icon: Home }} active={pathname === '/'} />
        <NavGroup label="Computer Vision" items={cvLinks} pathname={pathname} />
        <NavGroup label="Machine Learning" items={mlLinks} pathname={pathname} />
      </nav>

      {/* Footer */}
      <div className="border-t border-rule px-5 py-4">
        <p className="font-sans text-[11px] leading-relaxed text-ink-faint">
          A study of vision &amp; learning principles. Volume I.
        </p>
      </div>
    </aside>
  );
}
