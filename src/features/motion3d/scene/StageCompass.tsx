import { useEffect, useMemo, type ReactElement } from 'react';
import * as THREE from 'three';
import { DIRECTION_POINTS } from '../kinematics';

export interface StageCompassProps {
  showCompass: boolean;
  isDark: boolean;
}

function createStageFloorTexture(isDark: boolean): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const cx = size / 2;
  const cy = size / 2;

  // Warm sunlit dance studio 宣纸 / pale maple gradient
  const grad = ctx.createRadialGradient(cx, cy, size * 0.04, cx, cy, size * 0.5);
  if (isDark) {
    grad.addColorStop(0, '#2B2723');
    grad.addColorStop(0.68, '#221F1B');
    grad.addColorStop(1, '#191714');
  } else {
    grad.addColorStop(0, '#F5EFE3');
    grad.addColorStop(0.68, '#EAE1D0');
    grad.addColorStop(1, '#DDD2BE');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle horizontal dance-studio wood grain lines
  ctx.strokeStyle = isDark ? 'rgba(255, 245, 230, 0.03)' : 'rgba(138, 118, 92, 0.055)';
  ctx.lineWidth = 1;
  for (let y = 16; y < size; y += 22) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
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

  const ink = isDark ? 'rgba(235, 228, 215, 0.56)' : 'rgba(35, 38, 43, 0.44)';
  const inkSoft = isDark ? 'rgba(235, 228, 215, 0.2)' : 'rgba(35, 38, 43, 0.16)';
  const vermilion = isDark ? '#E5485D' : '#C8102E';

  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = inkSoft;
  ctx.lineWidth = 1.8;
  ctx.setLineDash([8, 10]);
  ctx.beginPath();
  ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  for (const dp of DIRECTION_POINTS) {
    const [dx, dz] = dp.xz;
    const isFront = dp.point === 1;
    const r0 = innerR - (dp.cardinal ? 40 : 12);
    const r1 = outerR;

    ctx.strokeStyle = isFront ? vermilion : dp.cardinal ? ink : inkSoft;
    ctx.lineWidth = isFront ? 4.5 : dp.cardinal ? 2.2 : 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + dx * r0, cy + dz * r0);
    ctx.lineTo(cx + dx * r1, cy + dz * r1);
    ctx.stroke();

    if (isFront) {
      const tipY = cy + (outerR + 22);
      ctx.fillStyle = vermilion;
      ctx.beginPath();
      ctx.moveTo(cx, tipY);
      ctx.lineTo(cx - 11, tipY - 20);
      ctx.lineTo(cx + 11, tipY - 20);
      ctx.closePath();
      ctx.fill();
    }

    const labelR = outerR + 62;
    const lx = cx + dx * labelR;
    const ly = cy + dz * labelR;

    ctx.fillStyle = isFront
      ? isDark
        ? 'rgba(229, 72, 93, 0.22)'
        : 'rgba(200, 16, 46, 0.11)'
      : isDark
        ? 'rgba(38, 35, 31, 0.85)'
        : 'rgba(255, 252, 245, 0.9)';
    ctx.strokeStyle = isFront ? vermilion : ink;
    ctx.lineWidth = isFront ? 2.5 : 1.4;
    ctx.beginPath();
    ctx.arc(lx, ly, dp.cardinal ? 38 : 31, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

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
 * Sunlit Chinese dance studio floor mat + toggleable Beijing Dance Academy 8 方位点 compass.
 */
export function StageCompass({ showCompass, isDark }: StageCompassProps): ReactElement {
  const { floorGeo, ringGeo, compassGeo } = useMemo(() => {
    return {
      floorGeo: new THREE.CircleGeometry(1.56, 64),
      ringGeo: new THREE.RingGeometry(1.525, 1.56, 64),
      compassGeo: new THREE.PlaneGeometry(2.74, 2.74),
    };
  }, []);

  const { floorMat, ringMat, compassMat, floorTex, compassTex } = useMemo(() => {
    const fTex = createStageFloorTexture(isDark);
    const fMat = new THREE.MeshStandardMaterial({
      map: fTex ?? undefined,
      color: '#FFFFFF',
      roughness: 0.86,
      metalness: 0.02,
      envMapIntensity: 0.35,
    });

    const rMat = new THREE.MeshBasicMaterial({
      color: isDark ? '#4B443B' : '#C9BFA9',
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    });

    const cTex = createCompassTexture(isDark);
    const cMat = new THREE.MeshBasicMaterial({
      map: cTex ?? undefined,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
    });

    return {
      floorMat: fMat,
      ringMat: rMat,
      compassMat: cMat,
      floorTex: fTex,
      compassTex: cTex,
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
      floorTex?.dispose();
      compassTex?.dispose();
    };
  }, [floorMat, ringMat, compassMat, floorTex, compassTex]);

  return (
    <group>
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
