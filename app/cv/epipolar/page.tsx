'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import CVChapter from '@/components/cv/CVChapter';
import { LessonSection } from '@/components/layout/LessonSection';
import Figure from '@/components/ml/primitives/Figure';
import { EpipolarDemo } from '@/components/cv/EpipolarDemo';
import MathExpr from '@/components/ml/primitives/Math';

const TriangulationLab = dynamic(
  () => import('@/components/cv/TriangulationLab').then(m => ({ default: m.TriangulationLab })),
  { ssr: false }
);

const TriangulationViewer = dynamic(
  () => import('@/components/cv/TriangulationViewer').then(m => ({ default: m.TriangulationViewer })),
  { ssr: false }
);

export default function EpipolarPage() {
  return (
    <CVChapter title="Epipolar Geometry" subtitle="Vol. I · Part 04 — Fundamental matrix and triangulation">
      <div>

      <LessonSection title={<>The Fundamental Constraint <MathExpr tex="F" /></>}>
        <p>
          The <em>fundamental matrix F</em> encapsulates the algebraic representation of epipolar geometry between two uncalibrated views.
          It relates corresponding points in stereo images through a projective constraint.
        </p>
        <p>
          Given a point in the primary image plane, its correspondence in the secondary view is constrained to a single <em>epipolar line</em>.
          This search-space reduction is the cornerstone of efficient stereo matching.
        </p>
        <Figure framed align="center" caption="Epipolar line constraints between two views.">
          <EpipolarDemo />
        </Figure>
      </LessonSection>

      <LessonSection title="Principles of Triangulation">
        <p>
          To reconstruct the depth of a scene, we reverse the projection process. Through <em>triangulation</em>,
          we project rays from the optical centers through matching image coordinates. The intersection of these rays in Euclidean space
          defines the 3D position of the point.
        </p>
        <Figure framed align="center" caption="Ray intersection recovering a 3D coordinate.">
          <TriangulationLab />
        </Figure>
      </LessonSection>

      <LessonSection title={<>Spatial Reconstruction via <MathExpr tex="E" /></>}>
        <p>
          When camera intrinsics are known, we employ the <em>essential matrix E</em> to recover the precise relative pose
          of the stereo pair. This step enables the generation of metric 3D point clouds.
        </p>
        <Figure framed align="center" caption="Sparse 3D point cloud generation.">
          <TriangulationViewer />
        </Figure>
      </LessonSection>

      </div>
    </CVChapter>
  );
}
