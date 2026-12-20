'use client';

import React from 'react';
import CVChapter from '@/components/cv/CVChapter';
import { LessonSection } from '@/components/layout/LessonSection';
import Figure from '@/components/ml/primitives/Figure';
import { HarrisDemo } from '@/components/cv/HarrisDemo';
import { FeatureMatching } from '@/components/cv/FeatureMatching';
import { HomographyDemo } from '@/components/cv/HomographyDemo';

export default function FeaturesPage() {
  return (
    <CVChapter title="Feature Detection" subtitle="Vol. I · Part 02 — Invariant interest points and descriptors">
      <div>

        <LessonSection title="The Harris Operator">
          <p>
            Corners are the most significant local features within an image, characterized by high variance in all directions.
            The <em>Harris Corner Detector</em> analyzes the local auto-correlation function, measuring intensity changes
            through gradient analysis in the spatial domain.
          </p>
          <Figure framed align="center" caption="Gradient analysis and the resulting corner response.">
            <HarrisDemo />
          </Figure>
        </LessonSection>

        <LessonSection title="Correspondence & Descriptors">
          <p>
            Beyond simple detection, the challenge of computer vision lies in <em>matching</em> features across disparate viewpoints.
            Modern algorithms like ORB use binary descriptors to represent the neighborhood of a point in a rotationally invariant manner.
          </p>
          <p>
            To ensure robustness, we apply <em>Lowe&apos;s ratio test</em>, filtering matches by comparing the distance of the nearest neighbor
            to that of the second-nearest. This statistical thresholding preserves only the most unique correspondences.
          </p>
          <Figure framed align="center" caption="Keypoint correspondence under a Euclidean transformation.">
            <FeatureMatching />
          </Figure>
        </LessonSection>

        <LessonSection title="Homography & Perspective Projection">
          <p>
            Given a set of point correspondences between two images of a planar surface, we can compute a <em>homography</em>:
            a 3×3 projective transformation matrix that maps coordinates from one image plane to another.
          </p>
          <Figure framed align="center" caption="Planar warping via perspective rectification.">
            <HomographyDemo />
          </Figure>
          <p>
            In practice, we employ <em>RANSAC (Random Sample Consensus)</em> to iteratively estimate this matrix while
            rejecting outlier matches that do not conform to the geometry of the scene.
          </p>
        </LessonSection>

      </div>
    </CVChapter>
  );
}
