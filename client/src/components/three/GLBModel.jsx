import React, { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';

export function GLBModel({ url, position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, ...props }) {
  const { scene } = useGLTF(url);

  const cloned = useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    return copy;
  }, [scene]);

  return (
    <primitive
      object={cloned}
      position={position}
      rotation={rotation}
      scale={scale}
      {...props}
    />
  );
}

export function preloadRestaurantModels() {
  const models = [
    '/models/table-2.glb',
    '/models/table-4.glb',
    '/models/table-6.glb',
    '/models/chair.glb',
    '/models/plant.glb',
    '/models/chandelier.glb',
    '/models/reception.glb',
    '/models/serving-station.glb',
    '/models/wine-display.glb',
    '/models/sconce.glb',
    '/models/column.glb',
    '/models/curtain-champagne.glb',
  ];
  models.forEach((m) => useGLTF.preload(m));
}
