import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import {
  EYE_HEIGHT,
  INITIAL_CAMERA_POSE,
  resolveCollision,
} from '../../data/restaurantLayout';

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

export function FirstPersonController({
  tables,
  moveTarget,
  onClearMoveTarget,
  cameraFocus,
  onClearCameraFocus,
  joystickRef,
  dragThresholdRef,
}) {
  const { camera, gl } = useThree();

  const posRef = useRef({ x: INITIAL_CAMERA_POSE.x, z: INITIAL_CAMERA_POSE.z });
  const rotRef = useRef({
    yaw: INITIAL_CAMERA_POSE.yaw,
    pitch: INITIAL_CAMERA_POSE.pitch,
    targetYaw: INITIAL_CAMERA_POSE.yaw,
    targetPitch: INITIAL_CAMERA_POSE.pitch,
  });
  const keysRef = useRef(new Set());
  const dragStateRef = useRef({
    active: false,
    pointerId: null,
    lastX: 0,
    lastY: 0,
    totalDist: 0,
  });
  const lastFocusIdRef = useRef(null);
  const stuckFramesRef = useRef(0);

  // Initialize camera pose once
  useEffect(() => {
    camera.position.set(INITIAL_CAMERA_POSE.x, EYE_HEIGHT, INITIAL_CAMERA_POSE.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = INITIAL_CAMERA_POSE.yaw;
    camera.rotation.x = INITIAL_CAMERA_POSE.pitch;
  }, [camera]);

  // Keyboard listeners
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (
        ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(
          e.code
        )
      ) {
        keysRef.current.add(e.code);
        onClearMoveTarget?.();
        onClearCameraFocus?.();
      }
    };
    const onKeyUp = (e) => {
      keysRef.current.delete(e.code);
    };
    const onBlur = () => keysRef.current.clear();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [onClearMoveTarget, onClearCameraFocus]);

  // Mouse & Touch drag to rotate camera
  useEffect(() => {
    const dom = gl.domElement;

    const onPointerDown = (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      dragStateRef.current = {
        active: true,
        pointerId: e.pointerId,
        lastX: e.clientX,
        lastY: e.clientY,
        totalDist: 0,
      };
      if (dragThresholdRef?.current) {
        dragThresholdRef.current.wasDragged = false;
      }
    };

    const onPointerMove = (e) => {
      const d = dragStateRef.current;
      if (!d.active || d.pointerId !== e.pointerId) return;

      const dx = e.clientX - d.lastX;
      const dy = e.clientY - d.lastY;
      d.lastX = e.clientX;
      d.lastY = e.clientY;
      d.totalDist += Math.hypot(dx, dy);

      if (d.totalDist > 6) {
        if (dragThresholdRef?.current) dragThresholdRef.current.wasDragged = true;
        onClearCameraFocus?.();
      }

      const sensitivity = e.pointerType === 'touch' ? 0.0042 : 0.0032;
      rotRef.current.targetYaw += dx * sensitivity;
      rotRef.current.targetPitch = THREE.MathUtils.clamp(
        rotRef.current.targetPitch + dy * sensitivity,
        -0.58,
        0.48
      );
    };

    const onPointerUp = (e) => {
      if (dragStateRef.current.pointerId === e.pointerId) {
        dragStateRef.current.active = false;
        dragStateRef.current.pointerId = null;
        // Reset wasDragged on next tick after click handlers run
        setTimeout(() => {
          if (dragThresholdRef?.current) dragThresholdRef.current.wasDragged = false;
        }, 40);
      }
    };

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [gl, dragThresholdRef, onClearCameraFocus]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);

    // Handle smooth focus transition if active
    if (cameraFocus && cameraFocus.id !== lastFocusIdRef.current) {
      lastFocusIdRef.current = cameraFocus.id;
    }

    if (cameraFocus) {
      const t = 1 - Math.exp(-3.6 * dt);
      const nextX = THREE.MathUtils.lerp(posRef.current.x, cameraFocus.x, t);
      const nextZ = THREE.MathUtils.lerp(posRef.current.z, cameraFocus.z, t);
      const [rx, rz] = resolveCollision(nextX, nextZ, tables);
      posRef.current.x = rx;
      posRef.current.z = rz;

      rotRef.current.targetYaw = lerpAngle(rotRef.current.targetYaw, cameraFocus.yaw, t);
      rotRef.current.targetPitch = THREE.MathUtils.lerp(
        rotRef.current.targetPitch,
        cameraFocus.pitch,
        t
      );

      if (
        Math.hypot(rx - cameraFocus.x, rz - cameraFocus.z) < 0.08 &&
        Math.abs(rotRef.current.targetPitch - cameraFocus.pitch) < 0.02
      ) {
        onClearCameraFocus?.();
      }
    }

    // Smoothly damp camera orientation
    const rotLerp = 1 - Math.exp(-16 * dt);
    rotRef.current.yaw = lerpAngle(rotRef.current.yaw, rotRef.current.targetYaw, rotLerp);
    rotRef.current.pitch = THREE.MathUtils.lerp(
      rotRef.current.pitch,
      rotRef.current.targetPitch,
      rotLerp
    );

    // Compute movement input vector (WASD + Virtual Joystick)
    const keys = keysRef.current;
    let forward = 0;
    let strafe = 0;

    if (keys.has('KeyW') || keys.has('ArrowUp')) forward += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) forward -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) strafe += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) strafe -= 1;

    if (joystickRef?.current) {
      const jx = joystickRef.current.x || 0;
      const jy = joystickRef.current.y || 0;
      if (Math.hypot(jx, jy) > 0.08) {
        strafe += jx;
        forward += -jy; // up on joystick is negative Y screen-space
        onClearMoveTarget?.();
        onClearCameraFocus?.();
      }
    }

    const speed = 3.6;
    if (forward !== 0 || strafe !== 0) {
      const len = Math.hypot(forward, strafe);
      if (len > 1) {
        forward /= len;
        strafe /= len;
      }
      const sin = Math.sin(rotRef.current.yaw);
      const cos = Math.cos(rotRef.current.yaw);
      // Camera forward direction in XZ when rotation.y = yaw is (-sin, -cos)
      const dirX = -sin * forward + cos * strafe;
      const dirZ = -cos * forward - sin * strafe;

      const candidateX = posRef.current.x + dirX * speed * dt;
      const candidateZ = posRef.current.z + dirZ * speed * dt;
      const [resolvedX, resolvedZ] = resolveCollision(candidateX, candidateZ, tables);
      posRef.current.x = resolvedX;
      posRef.current.z = resolvedZ;
    } else if (moveTarget && !cameraFocus) {
      // Click-to-move walking
      const dx = moveTarget.x - posRef.current.x;
      const dz = moveTarget.z - posRef.current.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.2) {
        stuckFramesRef.current = 0;
        onClearMoveTarget?.();
      } else {
        const step = Math.min(dist, speed * dt);
        const candidateX = posRef.current.x + (dx / dist) * step;
        const candidateZ = posRef.current.z + (dz / dist) * step;
        const [resolvedX, resolvedZ] = resolveCollision(candidateX, candidateZ, tables);
        const moved = Math.hypot(resolvedX - posRef.current.x, resolvedZ - posRef.current.z);

        posRef.current.x = resolvedX;
        posRef.current.z = resolvedZ;

        // Gently turn camera subtly toward walking target if not actively dragging
        if (!dragStateRef.current.active && dist > 0.6) {
          const walkYaw = Math.atan2(-dx, -dz);
          rotRef.current.targetYaw = lerpAngle(rotRef.current.targetYaw, walkYaw, 1 - Math.exp(-3.5 * dt));
        }

        if (moved < 0.004) {
          stuckFramesRef.current += 1;
          if (stuckFramesRef.current > 24) {
            stuckFramesRef.current = 0;
            onClearMoveTarget?.();
          }
        } else {
          stuckFramesRef.current = 0;
        }
      }
    }

    camera.position.set(posRef.current.x, EYE_HEIGHT, posRef.current.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = rotRef.current.yaw;
    camera.rotation.x = rotRef.current.pitch;
  });

  return null;
}
