import { useEffect, useMemo, useRef, type MutableRefObject, type ReactElement } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { HandShape, JointName, SampledPose } from '@/core/types';
import { ALL_JOINTS, SKELETON_MAP } from '../kinematics';
import { HandMesh } from './HandMesh';
import { RibbonTrail } from './RibbonTrail';
import { createAvatarGeometries, createAvatarMaterials } from './materials';

const DEG2RAD = Math.PI / 180;

export interface DancerAvatarProps {
  sampledRef: MutableRefObject<SampledPose>;
  isDark: boolean;
  showRibbons: boolean;
}

const SKIRT_PANELS = [0, 60, 120, 180, 240, 300];

/**
 * Stylized ink-wash Chinese dancer 3D avatar.
 * Hierarchy & offsets match SKELETON_MAP verbatim (Y-up, meters, facing +Z, Euler 'XYZ').
 * Driven directly from `sampledRef` in useFrame (zero per-frame React re-renders).
 */
export function DancerAvatar({
  sampledRef,
  isDark,
  showRibbons,
}: DancerAvatarProps): ReactElement {
  const materials = useMemo(() => createAvatarMaterials(isDark), [isDark]);
  const geometries = useMemo(() => createAvatarGeometries(), []);

  // Additional custom geometries disposed on unmount
  const customGeos = useMemo(() => {
    const skirtPanel = new THREE.PlaneGeometry(0.16, 0.29, 2, 4);
    // Subtle graceful outward flare at bottom of each gauze skirt panel
    const pos = skirtPanel.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const t = (0.145 - y) / 0.29; // 0 at top waist, 1 at hem
      const x = pos.getX(i);
      pos.setX(i, x * (0.72 + t * 0.62));
      pos.setZ(i, t * t * 0.065);
    }
    skirtPanel.computeVertexNormals();

    const sashTorus = new THREE.TorusGeometry(0.106, 0.017, 10, 28);
    const lapelGeo = new THREE.BoxGeometry(0.013, 0.16, 0.009);
    const bunRing = new THREE.TorusGeometry(0.044, 0.006, 8, 20);
    const shoeUpper = new THREE.CapsuleGeometry(0.036, 0.125, 6, 12);
    const sleeveCuff = new THREE.CylinderGeometry(0.05, 0.042, 0.15, 14);
    // Smooth organic sculpted torso capsules so spinal bends never show gaps
    const torsoUpper = new THREE.CapsuleGeometry(0.108, 0.12, 8, 18);
    const waistCore = new THREE.CapsuleGeometry(0.09, 0.14, 8, 16);
    const thighGeo = new THREE.CylinderGeometry(0.068, 0.048, 0.39, 14);
    const shinGeo = new THREE.CylinderGeometry(0.045, 0.03, 0.38, 14);
    const forearmGeo = new THREE.CylinderGeometry(0.032, 0.023, 0.23, 12);
    const upperArmGeo = new THREE.CylinderGeometry(0.038, 0.031, 0.25, 12);

    return {
      skirtPanel,
      sashTorus,
      lapelGeo,
      bunRing,
      shoeUpper,
      sleeveCuff,
      torsoUpper,
      waistCore,
      thighGeo,
      shinGeo,
      forearmGeo,
      upperArmGeo,
      dispose: () => {
        skirtPanel.dispose();
        sashTorus.dispose();
        lapelGeo.dispose();
        bunRing.dispose();
        shoeUpper.dispose();
        sleeveCuff.dispose();
        torsoUpper.dispose();
        waistCore.dispose();
        thighGeo.dispose();
        shinGeo.dispose();
        forearmGeo.dispose();
        upperArmGeo.dispose();
      },
    };
  }, []);

  useEffect(() => {
    return () => {
      materials.dispose();
    };
  }, [materials]);

  useEffect(() => {
    return () => {
      geometries.dispose();
      customGeos.dispose();
    };
  }, [geometries, customGeos]);

  const rootRef = useRef<THREE.Group>(null);
  const skirtGroupRef = useRef<THREE.Group>(null);
  const lHandAnchorRef = useRef<THREE.Object3D | null>(null);
  const rHandAnchorRef = useRef<THREE.Object3D | null>(null);
  const lHandShapeRef = useRef<HandShape>('natural');
  const rHandShapeRef = useRef<HandShape>('natural');
  const prevRotYRef = useRef(0);
  const skirtSwayRef = useRef(0);

  const jointRefs = useRef<Record<JointName, THREE.Group | null>>({
    pelvis: null,
    spine: null,
    chest: null,
    neck: null,
    head: null,
    lShoulder: null,
    lUpperArm: null,
    lForearm: null,
    lHand: null,
    rShoulder: null,
    rUpperArm: null,
    rForearm: null,
    rHand: null,
    lThigh: null,
    lShin: null,
    lFoot: null,
    rThigh: null,
    rShin: null,
    rFoot: null,
  });

  useFrame((_, delta) => {
    const sampled = sampledRef.current;
    const rootGroup = rootRef.current;

    if (rootGroup) {
      rootGroup.position.set(sampled.root.pos[0], sampled.root.pos[1], sampled.root.pos[2]);
      rootGroup.rotation.set(0, sampled.root.rotY * DEG2RAD, 0, 'XYZ');
    }

    for (const joint of ALL_JOINTS) {
      const grp = jointRefs.current[joint];
      if (!grp) continue;
      const rot = sampled.pose[joint];
      if (rot) {
        grp.rotation.set(rot[0] * DEG2RAD, rot[1] * DEG2RAD, rot[2] * DEG2RAD, 'XYZ');
      } else {
        grp.rotation.set(0, 0, 0, 'XYZ');
      }
    }

    lHandShapeRef.current = sampled.hands.l;
    rHandShapeRef.current = sampled.hands.r;

    // Subtle secondary sway on pleated overskirt from pelvic / root rotational velocity
    const dt = Math.min(delta, 0.05);
    const totalYaw = sampled.root.rotY + (sampled.pose.pelvis?.[1] ?? 0);
    const yawVel = dt > 1e-4 ? (totalYaw - prevRotYRef.current) / dt : 0;
    prevRotYRef.current = totalYaw;
    const targetSway = Math.max(-0.28, Math.min(0.28, -yawVel * 0.0014));
    skirtSwayRef.current += (targetSway - skirtSwayRef.current) * (1 - Math.exp(-8 * dt));
    if (skirtGroupRef.current) {
      skirtGroupRef.current.rotation.y = skirtSwayRef.current;
    }
  });

  const bindJoint = (name: JointName) => (el: THREE.Group | null) => {
    jointRefs.current[name] = el;
    if (name === 'lHand') lHandAnchorRef.current = el;
    if (name === 'rHand') rHandAnchorRef.current = el;
  };

  return (
    <>
      <group ref={rootRef}>
        {/* PELVIS */}
        <group ref={bindJoint('pelvis')} position={SKELETON_MAP.pelvis.offset}>
          {/* Sculpted hips */}
          <mesh
            geometry={geometries.unitSphere}
            material={materials.trousers}
            position={[0, -0.02, 0]}
            scale={[0.132, 0.088, 0.095]}
            castShadow
          />

          {/* 朱红 Vermilion waist sash + antique gold front clasp */}
          <mesh
            geometry={customGeos.sashTorus}
            material={materials.sash}
            position={[0, 0.068, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[1.08, 0.86, 1.35]}
          />
          <mesh
            geometry={geometries.unitSphere}
            material={materials.gold}
            position={[0, 0.068, 0.096]}
            scale={[0.022, 0.017, 0.012]}
          />
          {/* Short sash ribbon tails on left-front hip */}
          <mesh
            geometry={customGeos.lapelGeo}
            material={materials.sash}
            position={[0.04, -0.03, 0.095]}
            rotation={[0.08, 0, 0.14]}
            scale={[1.15, 0.9, 0.8]}
          />

          {/* Flowing translucent ink-mist overskirt panels */}
          <group ref={skirtGroupRef} position={[0, 0.04, 0]}>
            {SKIRT_PANELS.map((deg) => {
              const rad = deg * DEG2RAD;
              const r = 0.11;
              return (
                <group key={deg} rotation={[0, rad, 0]}>
                  <mesh
                    geometry={customGeos.skirtPanel}
                    material={materials.skirt}
                    position={[0, -0.145, r]}
                  />
                </group>
              );
            })}
          </group>

          {/* SPINE (lumbar waist — overlaps pelvis & chest seamlessly during 提沉/含腆) */}
          <group ref={bindJoint('spine')} position={SKELETON_MAP.spine.offset}>
            <mesh
              geometry={customGeos.waistCore}
              material={materials.tunic}
              position={[0, 0.075, 0]}
              scale={[1.04, 1.08, 0.82]}
              castShadow
            />

            {/* CHEST (thoracic ribcage + Chinese 右衽交领 crossover V-collar) */}
            <group ref={bindJoint('chest')} position={SKELETON_MAP.chest.offset}>
              {/* Seamless bridge sphere at thoracic hinge */}
              <mesh
                geometry={geometries.unitSphere}
                material={materials.tunic}
                position={[0, 0.0, 0]}
                scale={[0.096, 0.078, 0.078]}
              />
              <mesh
                geometry={customGeos.torsoUpper}
                material={materials.tunic}
                position={[0, 0.092, 0]}
                scale={[1.1, 1.02, 0.82]}
                castShadow
              />
              {/* Soft sculpted upper shoulder yoke */}
              <mesh
                geometry={geometries.unitSphere}
                material={materials.tunic}
                position={[0, 0.168, 0]}
                scale={[0.145, 0.056, 0.092]}
              />

              {/* 中式立领 + 右衽交领 (V-neck opening upward toward neck, overlapping right-front placket) */}
              <mesh
                geometry={geometries.unitCylinder}
                material={materials.collar}
                position={[0, 0.196, 0.004]}
                scale={[0.054, 0.032, 0.052]}
              />
              {/* Left-to-right outer lapel (starts left neck +X, crosses diagonally down to right rib -X) */}
              <mesh
                geometry={customGeos.lapelGeo}
                material={materials.collar}
                position={[-0.006, 0.118, 0.091]}
                rotation={[0.06, -0.06, -0.44]}
                scale={[1.05, 1.05, 1]}
              />
              {/* Right-to-center inner V-lapel (starts right neck -X, slopes down to meet sternum center) */}
              <mesh
                geometry={customGeos.lapelGeo}
                material={materials.collar}
                position={[-0.025, 0.148, 0.088]}
                rotation={[0.06, 0.06, 0.42]}
                scale={[0.92, 0.58, 1]}
              />
              {/* Antique gold frog-button accents along the right-front placket */}
              <mesh
                geometry={geometries.unitSphere}
                material={materials.gold}
                position={[-0.052, 0.122, 0.088]}
                scale={[0.0085, 0.006, 0.006]}
              />
              <mesh
                geometry={geometries.unitSphere}
                material={materials.gold}
                position={[-0.066, 0.082, 0.085]}
                scale={[0.0085, 0.006, 0.006]}
              />

              {/* NECK */}
              <group ref={bindJoint('neck')} position={SKELETON_MAP.neck.offset}>
                <mesh
                  geometry={geometries.unitCylinder}
                  material={materials.skin}
                  position={[0, 0.05, 0]}
                  scale={[0.041, 0.11, 0.042]}
                  castShadow
                />

                {/* HEAD */}
                <group ref={bindJoint('head')} position={SKELETON_MAP.head.offset}>
                  {/* Sculpted porcelain head */}
                  <mesh
                    geometry={geometries.unitSphere}
                    material={materials.skin}
                    position={[0, 0.052, 0.004]}
                    scale={[0.082, 0.102, 0.088]}
                    castShadow
                  />
                  {/* Subtle nose bridge on +Z face (clearly shows gaze direction!) */}
                  <mesh
                    geometry={geometries.unitSphere}
                    material={materials.skin}
                    position={[0, 0.042, 0.092]}
                    scale={[0.012, 0.018, 0.018]}
                  />
                  {/* Delicate ink brows / eyes hint on +Z front */}
                  <mesh
                    geometry={geometries.unitSphere}
                    material={materials.eyeBrow}
                    position={[0.028, 0.064, 0.082]}
                    scale={[0.014, 0.0038, 0.004]}
                  />
                  <mesh
                    geometry={geometries.unitSphere}
                    material={materials.eyeBrow}
                    position={[-0.028, 0.064, 0.082]}
                    scale={[0.014, 0.0038, 0.004]}
                  />

                  {/* Classical ink hair crown & high-back dancer bun (发髻) */}
                  <mesh
                    geometry={geometries.unitSphere}
                    material={materials.hair}
                    position={[0, 0.074, -0.012]}
                    scale={[0.084, 0.086, 0.088]}
                  />
                  <mesh
                    geometry={geometries.unitSphere}
                    material={materials.hair}
                    position={[0, 0.132, -0.062]}
                    scale={[0.046, 0.044, 0.046]}
                    castShadow
                  />
                  {/* Vermilion hair ribbon ring & gold hairpin (发簪) */}
                  <mesh
                    geometry={customGeos.bunRing}
                    material={materials.sash}
                    position={[0, 0.125, -0.056]}
                    rotation={[0.6, 0, 0]}
                  />
                  <mesh
                    geometry={geometries.unitCylinder}
                    material={materials.gold}
                    position={[0, 0.136, -0.062]}
                    rotation={[0, 0, 1.3]}
                    scale={[0.004, 0.155, 0.004]}
                  />
                  <mesh
                    geometry={geometries.unitSphere}
                    material={materials.sash}
                    position={[0.072, 0.156, -0.062]}
                    scale={[0.011, 0.011, 0.011]}
                  />
                </group>
              </group>

              {/* LEFT ARM CHAIN */}
              <group ref={bindJoint('lShoulder')} position={SKELETON_MAP.lShoulder.offset}>
                <mesh
                  geometry={geometries.unitCylinder}
                  material={materials.tunic}
                  position={[0.065, 0, 0]}
                  rotation={[0, 0, Math.PI / 2]}
                  scale={[0.036, 0.13, 0.038]}
                />
                <group ref={bindJoint('lUpperArm')} position={SKELETON_MAP.lUpperArm.offset}>
                  {/* Shoulder cap + tunic upper sleeve */}
                  <mesh
                    geometry={geometries.unitSphere}
                    material={materials.tunic}
                    scale={[0.048, 0.046, 0.048]}
                    castShadow
                  />
                  <mesh
                    geometry={customGeos.sleeveCuff}
                    material={materials.tunic}
                    position={[0, -0.08, 0]}
                    castShadow
                  />
                  <mesh
                    geometry={customGeos.upperArmGeo}
                    material={materials.skin}
                    position={[0, -0.145, 0]}
                    castShadow
                  />
                  <group ref={bindJoint('lForearm')} position={SKELETON_MAP.lForearm.offset}>
                    <mesh
                      geometry={geometries.unitSphere}
                      material={materials.skin}
                      scale={[0.031, 0.031, 0.031]}
                    />
                    <mesh
                      geometry={customGeos.forearmGeo}
                      material={materials.skin}
                      position={[0, -0.125, 0]}
                      castShadow
                    />
                    <group ref={bindJoint('lHand')} position={SKELETON_MAP.lHand.offset}>
                      <HandMesh
                        side="l"
                        shapeRef={lHandShapeRef}
                        materials={materials}
                        geometries={geometries}
                      />
                    </group>
                  </group>
                </group>
              </group>

              {/* RIGHT ARM CHAIN */}
              <group ref={bindJoint('rShoulder')} position={SKELETON_MAP.rShoulder.offset}>
                <mesh
                  geometry={geometries.unitCylinder}
                  material={materials.tunic}
                  position={[-0.065, 0, 0]}
                  rotation={[0, 0, Math.PI / 2]}
                  scale={[0.036, 0.13, 0.038]}
                />
                <group ref={bindJoint('rUpperArm')} position={SKELETON_MAP.rUpperArm.offset}>
                  <mesh
                    geometry={geometries.unitSphere}
                    material={materials.tunic}
                    scale={[0.048, 0.046, 0.048]}
                    castShadow
                  />
                  <mesh
                    geometry={customGeos.sleeveCuff}
                    material={materials.tunic}
                    position={[0, -0.08, 0]}
                    castShadow
                  />
                  <mesh
                    geometry={customGeos.upperArmGeo}
                    material={materials.skin}
                    position={[0, -0.145, 0]}
                    castShadow
                  />
                  <group ref={bindJoint('rForearm')} position={SKELETON_MAP.rForearm.offset}>
                    <mesh
                      geometry={geometries.unitSphere}
                      material={materials.skin}
                      scale={[0.031, 0.031, 0.031]}
                    />
                    <mesh
                      geometry={customGeos.forearmGeo}
                      material={materials.skin}
                      position={[0, -0.125, 0]}
                      castShadow
                    />
                    <group ref={bindJoint('rHand')} position={SKELETON_MAP.rHand.offset}>
                      <HandMesh
                        side="r"
                        shapeRef={rHandShapeRef}
                        materials={materials}
                        geometries={geometries}
                      />
                    </group>
                  </group>
                </group>
              </group>
            </group>
          </group>

          {/* LEFT LEG CHAIN */}
          <group ref={bindJoint('lThigh')} position={SKELETON_MAP.lThigh.offset}>
            <mesh
              geometry={geometries.unitSphere}
              material={materials.trousers}
              scale={[0.066, 0.064, 0.066]}
            />
            <mesh
              geometry={customGeos.thighGeo}
              material={materials.trousers}
              position={[0, -0.205, 0]}
              castShadow
            />
            <group ref={bindJoint('lShin')} position={SKELETON_MAP.lShin.offset}>
              {/* Subtle knee cap contour so knee alignment ("膝盖对脚尖") is clearly visible */}
              <mesh
                geometry={geometries.unitSphere}
                material={materials.jointAccent}
                position={[0, 0, 0.012]}
                scale={[0.044, 0.044, 0.042]}
              />
              <mesh
                geometry={customGeos.shinGeo}
                material={materials.trousers}
                position={[0, -0.2, 0]}
                castShadow
              />
              <group ref={bindJoint('lFoot')} position={SKELETON_MAP.lFoot.offset}>
                <mesh
                  geometry={geometries.unitSphere}
                  material={materials.skin}
                  scale={[0.03, 0.028, 0.032]}
                />
                {/* Soft Chinese dance slipper resting flush at y = -0.07 (world y = 0) */}
                <mesh
                  geometry={customGeos.shoeUpper}
                  material={materials.shoe}
                  position={[0, -0.042, 0.06]}
                  rotation={[Math.PI / 2, 0, 0]}
                  scale={[0.92, 1.0, 0.78]}
                  castShadow
                />
                {/* Elastic ankle strap accent */}
                <mesh
                  geometry={geometries.unitCylinder}
                  material={materials.leftCuff}
                  position={[0, -0.012, 0.015]}
                  rotation={[0.45, 0, 0]}
                  scale={[0.032, 0.01, 0.034]}
                />
              </group>
            </group>
          </group>

          {/* RIGHT LEG CHAIN */}
          <group ref={bindJoint('rThigh')} position={SKELETON_MAP.rThigh.offset}>
            <mesh
              geometry={geometries.unitSphere}
              material={materials.trousers}
              scale={[0.066, 0.064, 0.066]}
            />
            <mesh
              geometry={customGeos.thighGeo}
              material={materials.trousers}
              position={[0, -0.205, 0]}
              castShadow
            />
            <group ref={bindJoint('rShin')} position={SKELETON_MAP.rShin.offset}>
              <mesh
                geometry={geometries.unitSphere}
                material={materials.jointAccent}
                position={[0, 0, 0.012]}
                scale={[0.044, 0.044, 0.042]}
              />
              <mesh
                geometry={customGeos.shinGeo}
                material={materials.trousers}
                position={[0, -0.2, 0]}
                castShadow
              />
              <group ref={bindJoint('rFoot')} position={SKELETON_MAP.rFoot.offset}>
                <mesh
                  geometry={geometries.unitSphere}
                  material={materials.skin}
                  scale={[0.03, 0.028, 0.032]}
                />
                <mesh
                  geometry={customGeos.shoeUpper}
                  material={materials.shoe}
                  position={[0, -0.042, 0.06]}
                  rotation={[Math.PI / 2, 0, 0]}
                  scale={[0.92, 1.0, 0.78]}
                  castShadow
                />
                <mesh
                  geometry={geometries.unitCylinder}
                  material={materials.rightCuff}
                  position={[0, -0.012, 0.015]}
                  rotation={[0.45, 0, 0]}
                  scale={[0.032, 0.01, 0.034]}
                />
              </group>
            </group>
          </group>
        </group>
      </group>

      {/* Flowing 水袖 (water-sleeve) world-space silk ribbons anchored at wrists */}
      <RibbonTrail anchorRef={lHandAnchorRef} visible={showRibbons} isDark={isDark} tint="ivory" />
      <RibbonTrail anchorRef={rHandAnchorRef} visible={showRibbons} isDark={isDark} tint="ivory" />
    </>
  );
}
