'use client';

import React from 'react';
import CVChapter from '@/components/cv/CVChapter';
import { LessonSection } from '@/components/layout/LessonSection';
import { HarrisDemo } from '@/components/cv/HarrisDemo';
import { FeatureMatching } from '@/components/cv/FeatureMatching';
import { HomographyDemo } from '@/components/cv/HomographyDemo';

export default function FeaturesPage() {
  return (
    <CVChapter title="Feature Detection" subtitle="Vol. I · Part 02 — Identification of Invariant Interest Points and Descriptor Localities">
      <div className="space-y-24 pb-20">

        <LessonSection title="The Harris Operator">
          <p>
            Corners are the most significant local features within an image, characterized by high variance in all directions.
            The <em className="italic">Harris Corner Detector</em> analyzes the local auto-correlation function, effectively measuring intensity changes
            through gradient analysis in the spatial domain.
          </p>
          <div className="my-16 p-8 bg-paper border border-rule rounded-sm">
            <HarrisDemo />
            <p className="text-[10px] text-center mt-8 font-sans font-medium text-ink-soft uppercase tracking-wider">
              Plate 2.1 — Gradient Analysis and Corner Response
            </p>
          </div>
        </LessonSection>

        <LessonSection title="Correspondence & Descriptors">
          <p>
            Beyond simple detection, the challenge of computer vision lies in <em className="italic">matching</em> features across disparate viewpoints.
            Modern algorithms like ORB utilize binary descriptors to represent the neighborhood of a point in a rotationally invariant manner.
          </p>
          <p className="mt-8">
            To ensure robustness, we apply <em className="italic">Lowe&apos;s Ratio Test</em>, filtering matches by comparing the distance of the nearest neighbor
            to that of the second-nearest. This statistical thresholding preserves only the most unique correspondences.
          </p>
          <div className="my-16 p-8 bg-paper border border-rule rounded-sm">
            <FeatureMatching />
            <p className="text-[10px] text-center mt-8 font-sans font-medium text-ink-soft uppercase tracking-wider">
              Plate 2.2 — Keypoint Correspondence under Euclidean Transformation
            </p>
          </div>
        </LessonSection>

        <LessonSection title="Homography & Perspective Projection">
          <p>
            Given a set of point correspondences between two images of a planar surface, we can compute a <em className="italic">Homography</em>:
            a 3x3 projective transformation matrix that maps coordinates from one image plane to another.
          </p>
          <div className="my-16 p-8 bg-paper border border-rule rounded-sm">
            <HomographyDemo />
            <p className="text-[10px] text-center mt-8 font-sans font-medium text-ink-soft uppercase tracking-wider">
              Plate 2.3 — Planar Warping via Perspective Rectification
            </p>
          </div>
          <p className="mt-8">
            In practice, we employ <em className="italic">RANSAC (Random Sample Consensus)</em> to iteratively estimate this matrix while effectively
            rejecting outlier matches that do not conform to the geometry of the scene.
          </p>
        </LessonSection>

      </div>
    </CVChapter>
  );
}
