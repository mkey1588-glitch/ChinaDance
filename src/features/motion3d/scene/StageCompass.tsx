import { useEffect, useMemo, type ReactElement } from 'react';
import * as THREE from 'three';
import { DIRECTION_POINTS } from '../kinematics';

export interface StageCompassProps {
  showCompass: boolean;
  isDark: boolean;
}

function createCompassTexture(isDark: boolean): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const cx = size / 2;
  const cy = size / 2;
  const outerR = 408;
  const innerR = 300;

  ctx.clearRect(0, 0, size, size);

  const ink = isDark ? 'rgba(235, 228, 215, 0.65)' : 'rgba(35, 38, 43, 0.52)';
  const inkSoft = isDark ? 'rgba(235, 228, 215, 0.24)' : 'rgba(35, 38, 43, 0.2)';
  const vermilion = isDark ? '#E5485D' : '#C8102E';

  // Outer compass ring
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
  ctx.stroke();

  // Inner reference ring
  ctx.strokeStyle = inkSoft;
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 10]);
  ctx.beginPath();
  ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Draw 8 BDA direction lines & labels
  // Note: PlaneGeometry rotated -Math.PI/2 around X maps:
  //   plane local +X -> world +X (avatar left, 7点)
  //   plane local -Y (canvas +Y down) -> world +Z (avatar front, 1点)!
  for (const dp of DIRECTION_POINTS) {
    const [dx, dz] = dp.xz;
    const isFront = dp.point === 1;
    const r0 = innerR - (dp.cardinal ? 40 : 12);
    const r1 = outerR;

    ctx.strokeStyle = isFront ? vermilion : dp.cardinal ? ink : inkSoft;
    ctx.lineWidth = isFront ? 5 : dp.cardinal ? 2.5 : 1.8;
    ctx.beginPath();
    ctx.moveTo(cx + dx * r0, cy + dz * r0);
    ctx.lineTo(cx + dx * r1, cy + dz * r1);
    ctx.stroke();

    // Front direction arrowhead pointing to 1点
    if (isFront) {
      const tipY = cy + (outerR + 22);
      ctx.fillStyle = vermilion;
      ctx.beginPath();
      ctx.moveTo(cx, tipY);
      ctx.lineTo(cx - 12, tipY - 22);
      ctx.lineTo(cx + 12, tipY - 22);
      ctx.closePath();
      ctx.fill();
    }

    // Badge background circle
    const labelR = outerR + 62;
    const lx = cx + dx * labelR;
    const ly = cy + dz * labelR;

    ctx.fillStyle = isFront
      ? isDark
        ? 'rgba(229, 72, 93, 0.22)'
        : 'rgba(200, 16, 46, 0.12)'
      : isDark
        ? 'rgba(38, 35, 31, 0.85)'
        : 'rgba(255, 252, 245, 0.88)';
    ctx.strokeStyle = isFront ? vermilion : ink;
    ctx.lineWidth = isFront ? 3 : 1.5;
    ctx.beginPath();
    ctx.arc(lx, ly, dp.cardinal ? 38 : 31, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Point label (1点..8点)
    ctx.fillStyle = isFront
      ? vermilion
      : isDark
        ? '#F0E9DC'
        : '#1F1F1F';
    ctx.font = `${dp.cardinal ? '700 26px' : '600 22px'} "Noto Serif SC", "PingFang SC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(dp.label, lx, ly - (dp.cardinal ? 7 : 0));

    if (dp.cardinal) {
      ctx.fillStyle = isFront
        ? vermilion
        : isDark
          ? 'rgba(235, 228, 215, 0.72)'
          : 'rgba(60, 56, 50, 0.72)';
      ctx.font = '500 15px "PingFang SC", sans-serif';
      ctx.fillText(dp.direction, lx, ly + 17);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Ink-wash dance studio floor mat + toggleable Beijing Dance Academy 8 方位点 compass.
 */
export function StageCompass({ showCompass, isDark }: StageCompassProps): ReactElement {
  const { floorGeo, ringGeo, compassGeo } = useMemo(() => {
    return {
      floorGeo: new THREE.CircleGeometry(1.48, 48),
      ringGeo: new THREE.RingGeometry(1.45, 1.485, 64),
      compassGeo: new THREE.PlaneGeometry(2.72, 2.72),
    };
  }, []);

  const { floorMat, ringMat, compassMat, compassTex } = useMemo(() => {
    const fMat = new THREE.MeshStandardMaterial({
      color: isDark ? '#211F1C' : '#EFE9DC',
      roughness: 0.94,
      metalness: 0.02,
    });

    const rMat = new THREE.MeshBasicMaterial({
      color: isDark ? '#433E37' : '#C8BFA9',
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide,
    });

    const tex = createCompassTexture(isDark);
    const cMat = new THREE.MeshBasicMaterial({
      map: tex ?? undefined,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
    });

    return {
      floorMat: fMat,
      ringMat: rMat,
      compassMat: cMat,
      compassTex: tex,
    };
  }, [isDark]);

  useEffect(() => {
    return () => {
      floorGeo.dispose();
      ringGeo.dispose();
      compassGeo.dispose();
    };
  }, [floorGeo, ringGeo, compassGeo]);

  useEffect(() => {
    return () => {
      floorMat.dispose();
      ringMat.dispose();
      compassMat.dispose();
      compassTex?.dispose();
    };
  }, [floorMat, ringMat, compassMat, compassTex]);

  return (
    <group>
      {/* Subtle circular studio mat */}
      <mesh
        geometry={floorGeo}
        material={floorMat}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.002, 0]}
        receiveShadow
      />
      <mesh
        geometry={ringGeo}
        material={ringMat}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.001, 0]}
      />

      {/* Toggleable BDA 8 方位点 compass */}
      {showCompass && (
        <mesh
          geometry={compassGeo}
          material={compassMat}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.003, 0]}
        />
      )}
    </group>
  );
}
