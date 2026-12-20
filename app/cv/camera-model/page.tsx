'use client';

import React from 'react';
import CVChapter from '@/components/cv/CVChapter';
import { LessonSection } from '@/components/layout/LessonSection';
import Figure from '@/components/ml/primitives/Figure';
import { IntrinsicDemo } from '@/components/cv/IntrinsicDemo';
import { ExtrinsicDemo } from '@/components/cv/ExtrinsicDemo';
import { Callout } from '@/components/layout/Callout';
import MathExpr from '@/components/ml/primitives/Math';

export default function CameraModelPage() {
  return (
    <CVChapter title="Camera Model" subtitle="Vol. I · Part 03 — Intrinsic and extrinsic parameters">
      <div>

      <LessonSection title="The Pinhole Paradigm">
        <p>
          In computer vision, the transformation of the three-dimensional world onto a two-dimensional manifold is classically modeled via
          the <em>pinhole camera model</em>. This abstraction decomposes the projection into two essential components:
        </p>
        <div className="my-8 grid grid-cols-1 gap-6 md:grid-cols-2 md:items-start">
          <ul className="space-y-4">
            <li className="flex items-start gap-3">
              <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
              <span>
                <strong className="font-semibold text-ink">Extrinsics</strong>{' '}
                — the rigid-body transformation <MathExpr tex="(R, t)" /> from world coordinates to the camera frame.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
              <span>
                <strong className="font-semibold text-ink">Intrinsics</strong>{' '}
                — the internal projection <MathExpr tex="K" /> that maps 3D rays onto discrete pixel coordinates.
              </span>
            </li>
          </ul>
          <Callout title="In this module" type="info">
            We explore the relationship between focal length <MathExpr tex="f" /> and perspective distortion, while visualizing the relative motion <MathExpr tex="(R, t)" /> of the optical center.
          </Callout>
        </div>
      </LessonSection>

      <LessonSection title={<>Intrinsic Calibration <MathExpr tex="K" /></>}>
        <p>
          The intrinsic matrix <em>K</em> encapsulates the internal geometry of the optical system.
          In the interactive view below, observe how focal length and principal-point offsets shape the projection.
        </p>
        <Figure framed align="center" caption="Focal length and principal point under the intrinsic matrix K.">
          <IntrinsicDemo />
        </Figure>
        <Callout title="Optical magnification" type="tip">
          Increasing the focal parameters <MathExpr tex="(f_x, f_y)" /> narrows the viewing frustum, producing a linear magnification of the observed features.
        </Callout>
      </LessonSection>

      <LessonSection title={<>Extrinsic Orientation <MathExpr tex="[R \\mid t]" /></>}>
        <p>
          The extrinsic parameters define the camera&apos;s pose relative to a global coordinate system, transforming world points into the local optical reference.
        </p>
        <Figure framed align="center" caption="Camera pose [R | t] relative to the world frame.">
          <ExtrinsicDemo />
        </Figure>
        <Callout title="The optical axis" type="info">
          In our convention the Z-axis projects forward into the scene. For an object to remain within the visible frustum, its translation <MathExpr tex="T_z" /> must stay positive relative to the camera origin.
        </Callout>
      </LessonSection>
      </div>
    </CVChapter>
  );
}
