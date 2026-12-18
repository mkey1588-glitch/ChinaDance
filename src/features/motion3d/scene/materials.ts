import * as THREE from 'three';

export interface AvatarMaterials {
  skin: THREE.MeshStandardMaterial;
  tunic: THREE.MeshStandardMaterial;
  collar: THREE.MeshStandardMaterial;
  sash: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  trousers: THREE.MeshStandardMaterial;
  skirt: THREE.MeshStandardMaterial;
  hair: THREE.MeshStandardMaterial;
  shoe: THREE.MeshStandardMaterial;
  jointAccent: THREE.MeshStandardMaterial;
  rightCuff: THREE.MeshStandardMaterial;
  leftCuff: THREE.MeshStandardMaterial;
  eyeBrow: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export interface AvatarGeometries {
  unitSphere: THREE.SphereGeometry;
  unitCylinder: THREE.CylinderGeometry;
  fingerSegment: THREE.CapsuleGeometry;
  palmBox: THREE.CapsuleGeometry;
  dispose: () => void;
}

export function createAvatarMaterials(isDark: boolean): AvatarMaterials {
  const skin = new THREE.MeshStandardMaterial({
    color: isDark ? '#DEC9B6' : '#EEDCC9',
    roughness: 0.62,
    metalness: 0.02,
  });

  const tunic = new THREE.MeshStandardMaterial({
    color: isDark ? '#E7E0D3' : '#F4EFE5',
    roughness: 0.78,
    metalness: 0.02,
  });

  const collar = new THREE.MeshStandardMaterial({
    color: isDark ? '#3F657A' : '#2C4959',
    roughness: 0.62,
    metalness: 0.06,
  });

  const sash = new THREE.MeshStandardMaterial({
    color: isDark ? '#D8344B' : '#C8102E',
    roughness: 0.5,
    metalness: 0.08,
  });

  const gold = new THREE.MeshStandardMaterial({
    color: '#C7A052',
    roughness: 0.36,
    metalness: 0.58,
  });

  const trousers = new THREE.MeshStandardMaterial({
    color: isDark ? '#2D343E' : '#212730',
    roughness: 0.82,
    metalness: 0.04,
  });

  const skirt = new THREE.MeshStandardMaterial({
    color: isDark ? '#4F7286' : '#314D5C',
    roughness: 0.72,
    metalness: 0.04,
    transparent: true,
    opacity: isDark ? 0.34 : 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const hair = new THREE.MeshStandardMaterial({
    color: '#181A1F',
    roughness: 0.48,
    metalness: 0.08,
  });

  const shoe = new THREE.MeshStandardMaterial({
    color: isDark ? '#262930' : '#1B1E24',
    roughness: 0.7,
    metalness: 0.06,
  });

  const jointAccent = new THREE.MeshStandardMaterial({
    color: isDark ? '#3B5666' : '#2B4452',
    roughness: 0.55,
    metalness: 0.1,
  });

  const rightCuff = new THREE.MeshStandardMaterial({
    color: isDark ? '#DC4055' : '#C8102E',
    roughness: 0.48,
    metalness: 0.12,
  });

  const leftCuff = new THREE.MeshStandardMaterial({
    color: isDark ? '#588299' : '#2F4F5F',
    roughness: 0.48,
    metalness: 0.12,
  });

  const eyeBrow = new THREE.MeshStandardMaterial({
    color: '#2A2522',
    roughness: 0.7,
    metalness: 0.02,
  });

  const all = [
    skin,
    tunic,
    collar,
    sash,
    gold,
    trousers,
    skirt,
    hair,
    shoe,
    jointAccent,
    rightCuff,
    leftCuff,
    eyeBrow,
  ];

  return {
    skin,
    tunic,
    collar,
    sash,
    gold,
    trousers,
    skirt,
    hair,
    shoe,
    jointAccent,
    rightCuff,
    leftCuff,
    eyeBrow,
    dispose: () => {
      for (const m of all) m.dispose();
    },
  };
}

export function createAvatarGeometries(): AvatarGeometries {
  const unitSphere = new THREE.SphereGeometry(1, 16, 12);
  const unitCylinder = new THREE.CylinderGeometry(1, 1, 1, 16, 1);
  const fingerSegment = new THREE.CapsuleGeometry(0.0068, 0.022, 4, 8);
  const palmBox = new THREE.CapsuleGeometry(0.024, 0.044, 6, 10);

  return {
    unitSphere,
    unitCylinder,
    fingerSegment,
    palmBox,
    dispose: () => {
      unitSphere.dispose();
      unitCylinder.dispose();
      fingerSegment.dispose();
      palmBox.dispose();
    },
  };
}
