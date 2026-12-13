export const ROOM_BOUNDS = {
  minX: -8.2,
  maxX: 8.2,
  minZ: -7.1,
  maxZ: 7.2,
};

export const CAMERA_PLAYER_RADIUS = 0.42;
export const EYE_HEIGHT = 1.62;

export const INITIAL_CAMERA_POSE = {
  x: -0.4,
  z: 6.3,
  yaw: 0.05,
  pitch: -0.06,
};

export const STATIC_FIXTURES = {
  reception: { position: [-5.5, 0, 5.2], rotationY: 0.2, halfW: 1.42, halfD: 0.62 },
  servingStation: { position: [0.4, 0, -6.3], rotationY: 0, halfW: 2.45, halfD: 0.7 },
  wineDisplay: { position: [8.15, 0, -1.2], rotationY: -Math.PI / 2, halfW: 0.45, halfD: 1.5 },
  columns: [
    { position: [-2.7, 0, -4.4], halfW: 0.42, halfD: 0.42 },
    { position: [3.6, 0, -4.4], halfW: 0.42, halfD: 0.42 },
  ],
  plants: [
    { position: [-7.6, 0, -6.4], radius: 0.48 },
    { position: [7.6, 0, -6.4], radius: 0.48 },
    { position: [-7.7, 0, 1.4], radius: 0.45 },
    { position: [7.6, 0, 6.2], radius: 0.48 },
  ],
};

function pushOutFromBox(x, z, cx, cz, halfW, halfD, radius) {
  const minX = cx - halfW - radius;
  const maxX = cx + halfW + radius;
  const minZ = cz - halfD - radius;
  const maxZ = cz + halfD + radius;

  if (x > minX && x < maxX && z > minZ && z < maxZ) {
    const dxLeft = Math.abs(x - minX);
    const dxRight = Math.abs(maxX - x);
    const dzTop = Math.abs(z - minZ);
    const dzBottom = Math.abs(maxZ - z);
    const minPen = Math.min(dxLeft, dxRight, dzTop, dzBottom);

    if (minPen === dxLeft) return [minX, z];
    if (minPen === dxRight) return [maxX, z];
    if (minPen === dzTop) return [x, minZ];
    return [x, maxZ];
  }
  return [x, z];
}

function pushOutFromCircle(x, z, cx, cz, obstacleRadius, playerRadius) {
  const dx = x - cx;
  const dz = z - cz;
  const minDist = obstacleRadius + playerRadius;
  const distSq = dx * dx + dz * dz;
  if (distSq < minDist * minDist) {
    const dist = Math.sqrt(distSq) || 0.001;
    const scale = minDist / dist;
    return [cx + dx * scale, cz + dz * scale];
  }
  return [x, z];
}

export function resolveCollision(nextX, nextZ, tables = []) {
  let x = Math.max(ROOM_BOUNDS.minX, Math.min(ROOM_BOUNDS.maxX, nextX));
  let z = Math.max(ROOM_BOUNDS.minZ, Math.min(ROOM_BOUNDS.maxZ, nextZ));

  [x, z] = pushOutFromBox(
    x,
    z,
    STATIC_FIXTURES.reception.position[0],
    STATIC_FIXTURES.reception.position[2],
    STATIC_FIXTURES.reception.halfW,
    STATIC_FIXTURES.reception.halfD,
    CAMERA_PLAYER_RADIUS
  );

  [x, z] = pushOutFromBox(
    x,
    z,
    STATIC_FIXTURES.servingStation.position[0],
    STATIC_FIXTURES.servingStation.position[2],
    STATIC_FIXTURES.servingStation.halfW,
    STATIC_FIXTURES.servingStation.halfD,
    CAMERA_PLAYER_RADIUS
  );

  [x, z] = pushOutFromBox(
    x,
    z,
    STATIC_FIXTURES.wineDisplay.position[0],
    STATIC_FIXTURES.wineDisplay.position[2],
    STATIC_FIXTURES.wineDisplay.halfW,
    STATIC_FIXTURES.wineDisplay.halfD,
    CAMERA_PLAYER_RADIUS
  );

  for (const col of STATIC_FIXTURES.columns) {
    [x, z] = pushOutFromBox(x, z, col.position[0], col.position[2], col.halfW, col.halfD, CAMERA_PLAYER_RADIUS);
  }

  for (const plant of STATIC_FIXTURES.plants) {
    [x, z] = pushOutFromCircle(x, z, plant.position[0], plant.position[2], plant.radius, CAMERA_PLAYER_RADIUS);
  }

  for (const table of tables) {
    const tx = table.position.x;
    const tz = table.position.z;
    const halfW = table.shape === 'banquet' ? 1.55 : table.shape === 'square' ? 1.05 : 0.92;
    const halfD = table.shape === 'banquet' ? 1.08 : table.shape === 'square' ? 1.05 : 0.92;
    [x, z] = pushOutFromBox(x, z, tx, tz, halfW, halfD, CAMERA_PLAYER_RADIUS);
  }

  x = Math.max(ROOM_BOUNDS.minX, Math.min(ROOM_BOUNDS.maxX, x));
  z = Math.max(ROOM_BOUNDS.minZ, Math.min(ROOM_BOUNDS.maxZ, z));
  return [x, z];
}

export function getTableVantagePose(table, tables = []) {
  const tx = table.position.x;
  const tz = table.position.z;
  const offsetZ = tz < 3.4 ? 3.15 : -3.15;
  const offsetX = tx > 3 ? -0.4 : tx < -3 ? 0.5 : 0.25;
  const [vx, vz] = resolveCollision(tx + offsetX, tz + offsetZ, tables);
  const dx = tx - vx;
  const dz = tz - vz;
  const yaw = Math.atan2(-dx, -dz);
  return { x: vx, z: vz, yaw, pitch: -0.22 };
}
