# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Goal

Build an **interactive, minimalist study website covering Machine Learning and Computer Vision** — a combined interactive learning platform with two tracks:

- **Machine Learning** (Sessions 15–22, BINUS University): Decision Trees, Ensemble Learning, SVM, Clustering, Dimensionality Reduction.
- **Computer Vision** (Interactive Lab Vol I): Image Filtering, Feature Detection, Camera Geometry, Epipolar Geometry.

The site is a personal study tool: clean, fast, and rich in interactive visualizations.

### Design System

Unified OKLCH design tokens with Tailwind v4 `@theme` bridge, Geist (display/mono) + Source Serif 4 (body) typefaces. All color, spacing, and radius tokens are declared in `app/globals.css` and consumed via CSS custom properties (`var(--ink)`, `var(--paper)`, `var(--accent)`, etc.).

## Source Material

`materials.md` — the canonical ML content. All algorithms, definitions, tables, and comparisons live here. Derive all site content from this file; do not invent or paraphrase beyond what it contains.

## Design Philosophy

- Minimalist first. Whitespace, typography, and hierarchy over decoration.
- Interactive where it adds understanding (not novelty) — e.g., animated decision tree splits, draggable SVM margin, live k-means convergence.
- No frameworks unless justified. Prefer vanilla HTML/CSS/JS for static content; use React only if component complexity demands it.
- Activate the `minimalist-ui` skill when making visual/layout decisions.
- Activate the `impeccable` skill for UI audits and "anti-AI slop" critiques before finalizing any page.

## Available Skills (`.agents/skills/`)

| Skill | When to use |
|---|---|
| `huashu-design` | Prototyping, animations, interactive visualizations, slide decks |
| `impeccable` | UI audit, visual hierarchy critique, production-grade polish |
| `minimalist-ui` | Aesthetic direction for minimalist layouts |
| `design-taste-frontend` | General frontend design taste |
| `image-to-code` | Converting design references to code |

Skills are registered in `skills-lock.json`. Check there for skill paths.

## Toolchain

Rendering/export scripts (when needed):
- **Video**: `scripts/render-video.js` — requires Node.js + Playwright
- **PDF**: `scripts/export_deck_pdf.mjs`
- **PPTX**: `scripts/export_deck_pptx.mjs`
- **Validation**: `scripts/verify.py` — automated click-testing

System deps: Node.js, Playwright, ffmpeg, Babel (inline React in HTML prototypes).

## Dev Commands

```bash
bun dev          # start Next.js dev server (http://localhost:3000)
bun run build    # production build
bun run lint     # ESLint check
```

## Content Coverage

### Machine Learning (Sessions in `materials.md`)
- **15–16**: Decision Tree, Bagging, Boosting (AdaBoost, Gradient Boosting), Random Forest, Stacking
- **17–18**: SVM — Maximal Margin Classifier, Support Vector Classifier, Kernel Trick (Linear, Poly, RBF, Sigmoid)
- **19–20**: Clustering — K-Means (Elbow/Silhouette), Hierarchical (Agglomerative, linkage types), DBSCAN
- **21–22**: Dimensionality Reduction — PCA, LDA, t-SNE; comparison table included

### Computer Vision (Routes under `/cv/`)
- **`/cv/filtering`** (Vol I · Part 01): Spatial convolution, kernel design, edge detection
- **`/cv/features`** (Vol I · Part 02): Harris corners, ORB matching, homography estimation
- **`/cv/camera-model`** (Vol I · Part 03): Pinhole model, intrinsic and extrinsic parameters
- **`/cv/epipolar`** (Vol I · Part 04): Fundamental matrix, epipolar lines, triangulation
