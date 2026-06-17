import React from 'react';
import { LessonSection } from '@/components/layout/LessonSection';
import { EpipolarDemo } from '@/components/cv/EpipolarDemo';
import { TriangulationViewer } from '@/components/cv/TriangulationViewer';
import { TriangulationLab } from '@/components/cv/TriangulationLab';
import MathExpr from '@/components/ml/primitives/Math';

export default function EpipolarPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-24 pb-20">
      <div className="text-center space-y-6 pt-12">
        <h1 className="text-6xl font-serif font-medium text-ink tracking-tight leading-tight italic [text-wrap:balance]">
          Epipolar Geometry
        </h1>
        <p className="text-sm font-sans text-ink-soft uppercase tracking-[0.4em] max-w-lg mx-auto">
          Projective Constraints and Spatial Reconstruction in Stereo Vision
        </p>
        <p className="text-xs font-sans text-ink-soft uppercase tracking-wider">Vol. I · Part 04</p>
        <div className="h-px w-32 bg-rule mx-auto mt-8" />
      </div>

      <LessonSection title={<>The Fundamental Constraint <MathExpr tex="F" /></>}>
        <div className="space-y-8">
          <p>
            The <em className="italic">Fundamental Matrix F</em> encapsulates the algebraic representation of epipolar geometry between two uncalibrated views.
            It relates corresponding points in stereo images through a rigorous projective constraint.
          </p>
          <p className="text-lg">
            Given a point in the primary image plane, its correspondence in the secondary view is constrained to a singular <em className="italic">Epipolar Line</em>.
            This search-space reduction is the cornerstone of efficient stereo matching algorithms.
          </p>
          <div className="my-16 p-8 bg-paper border border-rule shadow-sm rounded">
            <EpipolarDemo />
            <p className="text-xs text-center mt-8 font-sans font-medium text-ink-soft uppercase tracking-wider">
              Plate 4.1 — Visualization of Epipolar Line Constraints
            </p>
          </div>
        </div>
      </LessonSection>

      <LessonSection title="Principles of Triangulation">
        <p className="text-lg">
          To reconstruct the depth of a scene, we must reverse the projection process. Through <em className="italic">Triangulation</em>,
          we project rays from the optical centers through matching image coordinates. The intersection of these rays in Euclidean space
          defines the 3D position of the point.
        </p>
        <div className="my-16 p-8 bg-paper border border-rule shadow-sm rounded">
          <TriangulationLab />
          <p className="text-xs text-center mt-8 font-sans font-medium text-ink-soft uppercase tracking-wider">
            Plate 4.2 — Ray Intersection and Coordinate Crystallization
          </p>
        </div>
      </LessonSection>

      <LessonSection title={<>Spatial Reconstruction via <MathExpr tex="E" /></>}>
        <p className="text-lg">
          When camera intrinsics are known, we employ the <em className="italic">Essential Matrix E</em> to recover the precise relative pose
          of the stereo pair. This enabling step allows for the generation of metric 3D point clouds.
        </p>
        <div className="my-16 p-8 bg-paper border border-rule shadow-sm rounded">
          <TriangulationViewer />
          <p className="text-xs text-center mt-8 font-sans font-medium text-ink-soft uppercase tracking-wider">
            Plate 4.3 — Sparse 3D Point Cloud Generation
          </p>
        </div>
      </LessonSection>
    </div>
  );
}
