import React, { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html, useGLTF } from '@react-three/drei';

/**
 * Natural five-star hotel chair material states:
 * - Available: Cream/Champagne leather untouched, subtle sage-green floor indicator
 * - Selected: Muted sapphire-blue upholstered tint + blue floor indicator
 * - Booked: Muted burgundy-red upholstered tint + muted red floor indicator
 */
const STATUS_COLORS = {
  available: {
    cushion: new THREE.Color('#ffffff'), // preserve authentic champagne leather
    cushionEmissive: new THREE.Color('#000000'),
    ring: new THREE.Color('#46825F'),
    ringEmissive: new THREE.Color('#2d5940'),
    ringOpacity: 0.6,
  },
  selected: {
    cushion: new THREE.Color('#4e7eb5'), // rich natural slate-blue leather
    cushionEmissive: new THREE.Color('#163254'),
    ring: new THREE.Color('#336699'),
    ringEmissive: new THREE.Color('#254d75'),
    ringOpacity: 0.95,
  },
  booked: {
    cushion: new THREE.Color('#8f4646'), // rich oxblood-burgundy leather (non-plastic)
    cushionEmissive: new THREE.Color('#3b1818'),
    ring: new THREE.Color('#A84848'),
    ringEmissive: new THREE.Color('#6e2b2b'),
    ringOpacity: 0.78,
  },
};

function InteractiveChair({
  chair,
  tableActive,
  isSelected,
  onToggleChair,
  dragThresholdRef,
}) {
  const { scene } = useGLTF('/models/chair.glb');
  const [hovered, setHovered] = useState(false);

  const status =
    !tableActive || !chair.isActive || chair.isBooked
      ? 'booked'
      : isSelected
        ? 'selected'
        : 'available';

  const chairObj = useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        if (
          child.name === 'ChairCushion' ||
          child.name === 'ChairBackInner' ||
          child.name === 'StatusRing'
        ) {
          child.material = child.material.clone();
        }
      }
    });
    return copy;
  }, [scene]);

  useFrame(() => {
    const palette = STATUS_COLORS[status];
    const emissiveAmt =
      status === 'selected' ? 0.25 : hovered && status === 'available' ? 0.08 : status === 'booked' ? 0.14 : 0;

    chairObj.traverse((child) => {
      if (!child.isMesh) return;
      if (child.name === 'ChairCushion' || child.name === 'ChairBackInner') {
        child.material.color.lerp(palette.cushion, 0.18);
        child.material.emissive.lerp(palette.cushionEmissive, 0.18);
        child.material.emissiveIntensity = emissiveAmt;
      } else if (child.name === 'StatusRing') {
        child.material.color.lerp(palette.ring, 0.22);
        child.material.emissive.lerp(palette.ringEmissive, 0.22);
        child.material.opacity = hovered ? Math.min(1, palette.ringOpacity + 0.25) : palette.ringOpacity;
        child.material.emissiveIntensity = status === 'selected' ? 0.85 : hovered ? 0.65 : 0.35;
      }
    });
  });

  const handleClick = (e) => {
    e.stopPropagation();
    if (dragThresholdRef?.current?.wasDragged) return;
    onToggleChair(chair);
  };

  return (
    <group
      position={[chair.localPosition.x, chair.localPosition.y || 0, chair.localPosition.z]}
      rotation={[0, chair.rotationY || 0, 0]}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = status === 'booked' ? 'not-allowed' : 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
      onPointerUp={handleClick}
    >
      <primitive object={chairObj} />

      {/* Compact micro-label shown only on hover or when chair is actively selected */}
      {(hovered || status === 'selected') && (
        <Html position={[0, 0.96, 0]} center distanceFactor={4.2} zIndexRange={[8, 0]}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleChair(chair);
            }}
            className={`px-1.5 py-0.5 rounded-md text-[10px] font-medium shadow-sm border backdrop-blur-sm transition whitespace-nowrap ${
              status === 'selected'
                ? 'bg-[#336699]/95 text-[#FAF7F2] border-[#FAF7F2]/40'
                : status === 'booked'
                  ? 'bg-[#A84848]/90 text-[#FAF7F2] border-[#FAF7F2]/25 cursor-not-allowed'
                  : 'bg-[#FAF7F2]/92 text-[#24201D] border-[#46825F]/50'
            }`}
          >
            {chair.label.replace('Chair ', 'C')} ·{' '}
            {status === 'selected' ? 'Selected' : status === 'booked' ? 'Booked' : 'Free'}
          </button>
        </Html>
      )}
    </group>
  );
}

/**
 * Refined small table-side menu card stand + compact Menu pill
 */
function FloatingMenuBeacon({ position, tableNumber, onOpenMenu, dragThresholdRef }) {
  const cardRef = useRef();
  const [hovered, setHovered] = useState(false);

  useFrame(({ clock }) => {
    if (!cardRef.current) return;
    const t = clock.getElapsedTime();
    cardRef.current.position.y = Math.sin(t * 1.6 + Number(tableNumber)) * 0.014;
  });

  return (
    <group position={position}>
      <group
        ref={cardRef}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
        onPointerUp={(e) => {
          e.stopPropagation();
          if (dragThresholdRef?.current?.wasDragged) return;
          onOpenMenu(tableNumber);
        }}
      >
        <mesh castShadow>
          <boxGeometry args={[0.085, 0.115, 0.014]} />
          <meshStandardMaterial
            color="#FAF7F2"
            roughness={0.35}
            emissive="#A67C52"
            emissiveIntensity={hovered ? 0.35 : 0.08}
          />
        </mesh>
        <mesh position={[0, 0, -0.008]}>
          <boxGeometry args={[0.092, 0.122, 0.006]} />
          <meshStandardMaterial color="#A67C52" metalness={0.8} roughness={0.28} />
        </mesh>
      </group>

      {/* Compact Small Menu Tag (Cream + Navy + Coral) */}
      <Html position={[0, 0.14, 0]} center distanceFactor={3.9} zIndexRange={[9, 0]}>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenMenu(tableNumber);
          }}
          title={`Open Menu for Table ${tableNumber}`}
          className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FAF6F0]/95 hover:bg-[#14213D] text-[#14213D] hover:text-[#FAF6F0] border border-[#E06D53]/55 shadow-sm backdrop-blur-sm transition-colors duration-200 cursor-pointer whitespace-nowrap"
        >
          <svg
            className="w-2.5 h-2.5 shrink-0 text-[#E06D53]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
            <path d="M7 2v20" />
            <path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
          </svg>
          <span className="text-[10px] font-medium tracking-wide">Menu</span>
        </button>
      </Html>
    </group>
  );
}

export function InteractiveTable({
  table,
  isSelected,
  selectedChairIds,
  onSelectTable,
  onToggleChair,
  onOpenMenu,
  dragThresholdRef,
}) {
  const modelPath =
    table.capacity >= 6
      ? '/models/table-6.glb'
      : table.capacity >= 4
        ? '/models/table-4.glb'
        : '/models/table-2.glb';

  const { scene } = useGLTF(modelPath);
  const [hovered, setHovered] = useState(false);

  const tableObj = useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    return copy;
  }, [scene]);

  const auraRadius = table.shape === 'banquet' ? 1.68 : table.shape === 'square' ? 1.22 : 1.02;
  const menuBeaconPos =
    table.shape === 'banquet' ? [1.05, 0.85, -0.48] : [0.46, 0.85, -0.44];

  const handleTableClick = (e) => {
    e.stopPropagation();
    if (dragThresholdRef?.current?.wasDragged) return;
    onSelectTable(table);
  };

  return (
    <group
      position={[table.position.x, table.position.y || 0, table.position.z]}
      rotation={[0, table.rotationY || 0, 0]}
    >
      {/* Clickable Walnut Table Mesh */}
      <group
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
        onPointerUp={handleTableClick}
      >
        <primitive object={tableObj} />
        <pointLight
          position={[0, 1.05, 0]}
          intensity={isSelected ? 1.0 : 0.45}
          distance={3.0}
          color="#ffdca8"
        />
      </group>

      {/* Subtle Selected / Hovered Coral Floor Ring */}
      {(isSelected || hovered) && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
          <ringGeometry args={[auraRadius - 0.035, auraRadius, 56]} />
          <meshBasicMaterial
            color={isSelected ? '#E06D53' : '#14213D'}
            transparent
            opacity={isSelected ? 0.85 : 0.45}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {/* Compact Small Table Pill */}
      <Html position={[0, 1.25, 0]} center distanceFactor={4.1} zIndexRange={[9, 0]}>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelectTable(table);
          }}
          className={`px-2 py-0.5 rounded-md text-[10px] font-medium border backdrop-blur-sm shadow-sm transition-colors cursor-pointer whitespace-nowrap ${
            isSelected
              ? 'bg-[#14213D] text-[#FAF6F0] border-[#E06D53]'
              : !table.isActive
                ? 'bg-[#A84848]/90 text-[#FAF6F0] border-[#FAF6F0]/30'
                : 'bg-[#FAF6F0]/92 text-[#14213D] border-[#14213D]/25 hover:border-[#E06D53]'
          }`}
        >
          T{table.tableNumber} · {table.isActive ? `${table.availableCount}/${table.capacity} Free` : 'Closed'}
        </button>
      </Html>

      {/* Compact Floating Menu Icon */}
      <FloatingMenuBeacon
        position={menuBeaconPos}
        tableNumber={table.tableNumber}
        onOpenMenu={onOpenMenu}
        dragThresholdRef={dragThresholdRef}
      />

      {/* Individual Clickable Chairs */}
      {table.chairs.map((chair) => (
        <InteractiveChair
          key={chair.chairId}
          chair={chair}
          tableActive={table.isActive}
          isSelected={isSelected && selectedChairIds.includes(chair.chairId)}
          onToggleChair={(c) => onToggleChair(table, c)}
          dragThresholdRef={dragThresholdRef}
        />
      ))}
    </group>
  );
}
