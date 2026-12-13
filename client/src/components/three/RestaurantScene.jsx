import React, { Suspense, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import { Architecture } from './Architecture';
import { FirstPersonController } from './FirstPersonController';
import { InteractiveTable } from './InteractiveTable';
import { preloadRestaurantModels } from './GLBModel';

export function RestaurantScene({
  tables,
  selectedTable,
  selectedChairIds,
  onSelectTable,
  onToggleChair,
  onOpenMenu,
  moveTarget,
  onFloorClick,
  onClearMoveTarget,
  cameraFocus,
  onClearCameraFocus,
  joystickRef,
}) {
  const dragThresholdRef = useRef({ wasDragged: false });

  useEffect(() => {
    preloadRestaurantModels();
  }, []);

  return (
    <div className="w-full h-full relative select-none touch-none">
      <Canvas
        shadows="soft"
        dpr={[1, 2]}
        camera={{ fov: 50, near: 0.1, far: 80 }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.0,
        }}
      >
        <color attach="background" args={['#e8dfd2']} />
        <fog attach="fog" args={['#e5dccd', 22, 46]} />

        {/* Balanced Five-Star Hotel Key & Ambient Lighting */}
        <ambientLight intensity={0.32} color="#fff6e8" />
        <hemisphereLight args={['#fff5e4', '#4a3529', 0.65]} />

        {/* Warm Daylight Filtering Through West Windows */}
        <directionalLight
          position={[-13, 8.5, 2.5]}
          intensity={2.4}
          color="#fff1d8"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-near={1}
          shadow-camera-far={36}
          shadow-camera-left={-13}
          shadow-camera-right={13}
          shadow-camera-top={13}
          shadow-camera-bottom={-13}
          shadow-bias={-0.0003}
          shadow-radius={3.5}
        />

        {/* Soft Warm Architectural Ceiling Fill */}
        <directionalLight
          position={[6, 9, -4]}
          intensity={0.75}
          color="#ffe9cc"
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0005}
          shadow-radius={3}
        />

        {/* Clean Studio/Hotel Environment Reflections */}
        <Environment resolution={256}>
          <Lightformer
            form="rect"
            intensity={2.2}
            color="#fff6e5"
            scale={[14, 3, 1]}
            position={[0, 4.5, 0]}
            rotation={[Math.PI / 2, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={2.4}
            color="#f9f3ea"
            scale={[10, 4, 1]}
            position={[-9, 2.2, 0]}
            rotation={[0, Math.PI / 2, 0]}
          />
          <Lightformer
            form="circle"
            intensity={1.5}
            color="#d8c3a5"
            scale={3}
            position={[6, 2.5, -5]}
          />
        </Environment>

        <Suspense fallback={null}>
          <Architecture
            onFloorClick={onFloorClick}
            moveTarget={moveTarget}
            dragThresholdRef={dragThresholdRef}
          />

          {tables.map((table) => (
            <InteractiveTable
              key={table.tableNumber}
              table={table}
              isSelected={selectedTable?.tableNumber === table.tableNumber}
              selectedChairIds={selectedChairIds}
              onSelectTable={onSelectTable}
              onToggleChair={onToggleChair}
              onOpenMenu={onOpenMenu}
              dragThresholdRef={dragThresholdRef}
            />
          ))}

          {/* Baked Soft Contact Shadows grounding chair legs and table bases */}
          <ContactShadows
            position={[0, 0.003, 0]}
            opacity={0.38}
            scale={22}
            blur={1.85}
            far={1.4}
            resolution={512}
            frames={1}
            color="#24160e"
          />
        </Suspense>

        <FirstPersonController
          tables={tables}
          moveTarget={moveTarget}
          onClearMoveTarget={onClearMoveTarget}
          cameraFocus={cameraFocus}
          onClearCameraFocus={onClearCameraFocus}
          joystickRef={joystickRef}
          dragThresholdRef={dragThresholdRef}
        />
      </Canvas>
    </div>
  );
}
