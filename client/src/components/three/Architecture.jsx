import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { MeshReflectorMaterial, Text } from '@react-three/drei';
import { GLBModel } from './GLBModel';
import { STATIC_FIXTURES } from '../../data/restaurantLayout';

/**
 * Smoked taupe-walnut parquet floor matching the realistic wood planks
 * visible beneath the dining chairs in the reference photograph.
 */
function useHotelWoodFloorTexture() {
  return useMemo(() => {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#4e3e34';
    ctx.fillRect(0, 0, size, size);

    const plankW = 64;
    const plankH = 24;
    const palette = ['#5a473c', '#513f35', '#624e42', '#49382f', '#574439'];

    let idx = 0;
    for (let y = 0; y < size; y += plankH) {
      const offset = ((y / plankH) % 2) * (plankW / 2);
      for (let x = -plankW; x < size + plankW; x += plankW) {
        ctx.fillStyle = palette[(idx * 5) % palette.length];
        ctx.fillRect(x + offset + 1, y + 1, plankW - 2, plankH - 2);
        // Subtle natural grain
        ctx.fillStyle = 'rgba(35, 24, 18, 0.16)';
        ctx.fillRect(x + offset + 2, y + plankH * 0.45, plankW - 4, 1);
        idx++;
      }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(5, 5);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, []);
}

function useWallArtTexture(variant = 0) {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 320;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 256, 320);
    if (variant === 0) {
      grad.addColorStop(0, '#FAF6F0');
      grad.addColorStop(0.55, '#E8DFD1');
      grad.addColorStop(1, '#14213D');
    } else {
      grad.addColorStop(0, '#14213D');
      grad.addColorStop(0.6, '#23365E');
      grad.addColorStop(1, '#FAF6F0');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 320);

    // Sculptural Coral brushstroke accent
    ctx.strokeStyle = '#E06D53';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(128, 155, 62 + variant * 12, 0.25, Math.PI * 1.55);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [variant]);
}

function ClickTargetRing({ target }) {
  const ringRef = useRef();

  useFrame(({ clock }) => {
    if (!ringRef.current || !target) return;
    const t = clock.getElapsedTime();
    const s = 1 + Math.sin(t * 3.5) * 0.08;
    ringRef.current.scale.set(s, s, 1);
  });

  if (!target) return null;

  return (
    <group position={[target.x, 0.015, target.z]}>
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.18, 0.23, 32]} />
        <meshBasicMaterial color="#E06D53" transparent opacity={0.9} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function SheerWindowBay({ position }) {
  return (
    <group position={position} rotation={[0, Math.PI / 2, 0]}>
      {/* Soft warm daylight exterior */}
      <mesh position={[0, 2.15, -0.18]}>
        <planeGeometry args={[3.4, 4.1]} />
        <meshBasicMaterial color="#FAF6F0" />
      </mesh>

      {/* Slim Navy mullions */}
      {[-1.55, -0.52, 0.52, 1.55].map((mx, i) => (
        <mesh key={i} position={[mx, 2.15, 0.06]} castShadow>
          <boxGeometry args={[0.07, 4.1, 0.09]} />
          <meshStandardMaterial color="#14213D" metalness={0.5} roughness={0.35} />
        </mesh>
      ))}
      {[0.3, 1.55, 2.8, 3.95].map((my, i) => (
        <mesh key={i} position={[0, my, 0.06]} castShadow>
          <boxGeometry args={[3.2, 0.07, 0.09]} />
          <meshStandardMaterial color="#14213D" metalness={0.5} roughness={0.35} />
        </mesh>
      ))}

      {/* Sheer Champagne Linen Curtains (#E8DEC8) */}
      <GLBModel url="/models/curtain-champagne.glb" position={[-1.4, 0, 0.2]} />
      <GLBModel url="/models/curtain-champagne.glb" position={[1.4, 0, 0.2]} />
    </group>
  );
}

function WallArtwork({ position, rotation, variant }) {
  const tex = useWallArtTexture(variant);
  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow>
        <boxGeometry args={[1.32, 1.66, 0.05]} />
        <meshStandardMaterial color="#8c6844" metalness={0.65} roughness={0.32} />
      </mesh>
      <mesh position={[0, 0, 0.03]}>
        <planeGeometry args={[1.18, 1.52]} />
        <meshStandardMaterial map={tex} roughness={0.45} metalness={0.04} />
      </mesh>
    </group>
  );
}

export function Architecture({ onFloorClick, moveTarget, dragThresholdRef }) {
  const floorTex = useHotelWoodFloorTexture();
  const [hoverPoint, setHoverPoint] = React.useState(null);

  const handleFloorPointerUp = (e) => {
    e.stopPropagation();
    if (dragThresholdRef?.current?.wasDragged) return;
    onFloorClick?.(e.point);
  };

  return (
    <group>
      {/* Realistic Satin Walnut Wood Flooring with subtle reflections & grain relief */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        receiveShadow
        onPointerMove={(e) => {
          e.stopPropagation();
          setHoverPoint({ x: e.point.x, z: e.point.z });
        }}
        onPointerOut={() => setHoverPoint(null)}
        onPointerUp={handleFloorPointerUp}
      >
        <planeGeometry args={[18, 16.4]} />
        <MeshReflectorMaterial
          blur={[340, 100]}
          resolution={512}
          mixBlur={0.95}
          mixStrength={8}
          roughness={0.55}
          depthScale={0.5}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.4}
          color="#8f7868"
          metalness={0.14}
          map={floorTex}
          bumpMap={floorTex}
          bumpScale={0.012}
        />
      </mesh>

      {hoverPoint && !moveTarget && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[hoverPoint.x, 0.009, hoverPoint.z]}>
          <ringGeometry args={[0.13, 0.16, 28]} />
          <meshBasicMaterial color="#A67C52" transparent opacity={0.45} side={THREE.DoubleSide} />
        </mesh>
      )}

      <ClickTargetRing target={moveTarget} />

      {/* Warm Cream Coffered Ceiling (#EFE9DF) with Warm Walnut Beams */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 4.72, 0]}>
        <planeGeometry args={[18, 16.4]} />
        <meshStandardMaterial color="#e8dfd1" roughness={0.78} />
      </mesh>

      {[-5.5, 0, 5.5].map((bx, i) => (
        <mesh key={i} position={[bx, 4.56, 0]}>
          <boxGeometry args={[0.32, 0.3, 16.2]} />
          <meshStandardMaterial color="#4a3328" roughness={0.48} />
        </mesh>
      ))}
      {[-5.0, 0, 5.0].map((bz, i) => (
        <mesh key={i} position={[0, 4.56, bz]}>
          <boxGeometry args={[17.8, 0.3, 0.32]} />
          <meshStandardMaterial color="#4a3328" roughness={0.48} />
        </mesh>
      ))}

      {/* Soft Recessed Cove Warm Glow */}
      {[
        [0, 4.62, -7.8, 17.5, 0.06],
        [0, 4.62, 7.8, 17.5, 0.06],
        [-8.7, 4.62, 0, 0.06, 15.5],
        [8.7, 4.62, 0, 0.06, 15.5],
      ].map(([x, y, z, w, d], i) => (
        <mesh key={i} position={[x, y, z]}>
          <boxGeometry args={[w, 0.04, d]} />
          <meshStandardMaterial color="#faf3e6" emissive="#f3d8ae" emissiveIntensity={1.1} />
        </mesh>
      ))}

      {/* Warm Cream Plaster Walls (#F4EDE2) */}
      <mesh position={[0, 2.35, -8.15]} receiveShadow>
        <boxGeometry args={[18, 4.7, 0.3]} />
        <meshStandardMaterial color="#EFE7DB" roughness={0.76} />
      </mesh>
      <mesh position={[0, 2.35, 8.15]} receiveShadow>
        <boxGeometry args={[18, 4.7, 0.3]} />
        <meshStandardMaterial color="#EFE7DB" roughness={0.76} />
      </mesh>
      <mesh position={[8.95, 2.35, 0]} receiveShadow>
        <boxGeometry args={[0.3, 4.7, 16.4]} />
        <meshStandardMaterial color="#EFE7DB" roughness={0.76} />
      </mesh>
      {/* West Window Wall Header & Pillars */}
      <mesh position={[-8.95, 4.35, 0]} receiveShadow>
        <boxGeometry args={[0.35, 0.75, 16.4]} />
        <meshStandardMaterial color="#EAE0D1" roughness={0.74} />
      </mesh>
      {[-6.9, -2.5, 2.1, 6.9].map((wz, i) => (
        <mesh key={i} position={[-8.9, 2.35, wz]} castShadow receiveShadow>
          <boxGeometry args={[0.4, 4.7, 1.35]} />
          <meshStandardMaterial color="#EAE0D1" roughness={0.7} />
        </mesh>
      ))}

      {/* Vertical Fluted Navy Blue Architectural Wall Paneling (#162440) */}
      {[-5.6, -4.8, -4.0, -3.2, 4.0, 4.8, 5.6, 6.4].map((wx, i) => (
        <mesh key={i} position={[wx, 2.1, -7.95]} castShadow receiveShadow>
          <boxGeometry args={[0.34, 4.2, 0.09]} />
          <meshStandardMaterial color="#182744" roughness={0.48} />
        </mesh>
      ))}

      {/* Navy Wainscoting Lower Paneling + Coral-Bronze Rail */}
      <mesh position={[0, 0.55, -7.96]} receiveShadow>
        <boxGeometry args={[17.6, 1.1, 0.08]} />
        <meshStandardMaterial color="#14213D" roughness={0.48} />
      </mesh>
      <mesh position={[8.76, 0.55, 0]} receiveShadow>
        <boxGeometry args={[0.08, 1.1, 16]} />
        <meshStandardMaterial color="#14213D" roughness={0.48} />
      </mesh>
      <mesh position={[0, 1.11, -7.92]}>
        <boxGeometry args={[17.6, 0.035, 0.08]} />
        <meshStandardMaterial color="#C88A6B" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[8.72, 1.11, 0]}>
        <boxGeometry args={[0.08, 0.035, 16]} />
        <meshStandardMaterial color="#C88A6B" metalness={0.7} roughness={0.3} />
      </mesh>

      {/* Sheer-Draped West Windows */}
      <SheerWindowBay position={[-8.78, 0, -4.7]} />
      <SheerWindowBay position={[-8.78, 0, -0.2]} />
      <SheerWindowBay position={[-8.78, 0, 4.5]} />

      {/* Entrance Double Doors (South Wall) */}
      <group position={[0, 0, 7.95]}>
        <mesh position={[0, 1.5, 0]}>
          <boxGeometry args={[2.5, 3.0, 0.12]} />
          <meshStandardMaterial color="#3b2820" roughness={0.42} />
        </mesh>
        <mesh position={[-0.58, 1.45, -0.06]}>
          <boxGeometry args={[1.05, 2.7, 0.06]} />
          <meshStandardMaterial color="#4e372c" roughness={0.38} />
        </mesh>
        <mesh position={[0.58, 1.45, -0.06]}>
          <boxGeometry args={[1.05, 2.7, 0.06]} />
          <meshStandardMaterial color="#4e372c" roughness={0.38} />
        </mesh>
        <mesh position={[-0.12, 1.25, -0.12]}>
          <cylinderGeometry args={[0.018, 0.018, 0.42, 12]} />
          <meshStandardMaterial color="#A67C52" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh position={[0.12, 1.25, -0.12]}>
          <cylinderGeometry args={[0.018, 0.018, 0.42, 12]} />
          <meshStandardMaterial color="#A67C52" metalness={0.85} roughness={0.25} />
        </mesh>
      </group>

      {/* Fluted Walnut Architectural Columns */}
      {STATIC_FIXTURES.columns.map((col, idx) => (
        <GLBModel key={idx} url="/models/column.glb" position={col.position} />
      ))}

      {/* Reception Concierge Desk + Hotel Crest */}
      <GLBModel
        url="/models/reception.glb"
        position={STATIC_FIXTURES.reception.position}
        rotation={[0, STATIC_FIXTURES.reception.rotationY, 0]}
      />
      <group position={[-5.4, 2.55, 7.85]} rotation={[0, Math.PI, 0]}>
        <Text fontSize={0.48} letterSpacing={0.28} color="#14213D" anchorX="center" anchorY="middle">
          AURELIA
        </Text>
        <Text
          position={[0, -0.38, 0]}
          fontSize={0.13}
          letterSpacing={0.18}
          color="#E06D53"
          anchorX="center"
          anchorY="middle"
        >
          HOTEL DINING ROOM
        </Text>
      </group>

      {/* Chef's Pass Serving Counter */}
      <GLBModel
        url="/models/serving-station.glb"
        position={STATIC_FIXTURES.servingStation.position}
        rotation={[0, STATIC_FIXTURES.servingStation.rotationY, 0]}
      />
      <group position={[0.4, 2.85, -7.85]}>
        <Text fontSize={0.26} letterSpacing={0.22} color="#14213D" anchorX="center" anchorY="middle">
          THE CULINARY PASS
        </Text>
      </group>
      <pointLight position={[0.4, 2.1, -5.8]} intensity={2.2} distance={7.5} color="#ffdfb8" />

      {/* Wine Display Wall */}
      <GLBModel
        url="/models/wine-display.glb"
        position={STATIC_FIXTURES.wineDisplay.position}
        rotation={[0, STATIC_FIXTURES.wineDisplay.rotationY, 0]}
      />
      <pointLight position={[7.4, 2.2, -1.2]} intensity={1.8} distance={5} color="#ffdfb8" />

      {/* Indoor Decorative Olive/Ficus Trees */}
      {STATIC_FIXTURES.plants.map((plant, idx) => (
        <GLBModel key={idx} url="/models/plant.glb" position={plant.position} />
      ))}

      {/* Warm Ceiling Pendant Chandeliers */}
      {[
        [1.1, 3.65, 0.1],
        [-3.6, 3.65, 1.1],
        [4.8, 3.65, 1.0],
      ].map(([cx, cy, cz], idx) => (
        <group key={idx} position={[cx, cy, cz]}>
          <GLBModel url="/models/chandelier.glb" />
          <pointLight position={[0, -0.25, 0]} intensity={3.2} distance={11} decay={1.5} color="#ffe3bd" />
        </group>
      ))}

      {/* Wall Sconces */}
      {[
        { pos: [-5.2, 2.2, -7.92], rot: [0, 0, 0] },
        { pos: [5.4, 2.2, -7.92], rot: [0, 0, 0] },
        { pos: [8.72, 2.2, -5.2], rot: [0, -Math.PI / 2, 0] },
        { pos: [8.72, 2.2, 3.2], rot: [0, -Math.PI / 2, 0] },
        { pos: [-4.5, 2.2, 7.92], rot: [0, Math.PI, 0] },
        { pos: [4.5, 2.2, 7.92], rot: [0, Math.PI, 0] },
      ].map((s, idx) => (
        <group key={idx} position={s.pos} rotation={s.rot}>
          <GLBModel url="/models/sconce.glb" />
        </group>
      ))}

      {/* Gallery Wall Art */}
      <WallArtwork position={[8.76, 2.3, 5.2]} rotation={[0, -Math.PI / 2, 0]} variant={0} />
      <WallArtwork position={[8.76, 2.3, -4.4]} rotation={[0, -Math.PI / 2, 0]} variant={1} />
      <WallArtwork position={[-4.5, 2.3, -7.92]} rotation={[0, 0, 0]} variant={1} />
      <WallArtwork position={[5.6, 2.3, -7.92]} rotation={[0, 0, 0]} variant={0} />
    </group>
  );
}
