// Smooth Sims / OSRS-Style Obstructing Wall Cutaway Controller
// Automatically lowers walls positioned between the orbiting 3rd-person/decorate camera and the room center,
// and restores all 4 walls to full height during 1st-Person Interior Stroll. Zero vector markup, zero emojis.

const WALL_NORMALS = {
  north: { x: 0, z: -1 },
  south: { x: 0, z: 1 },
  west: { x: -1, z: 0 },
  east: { x: 1, z: 0 }
};

export function updateRoomWallCutaway(cutawayWalls, camera, dt, { forceFullWalls = false } = {}) {
  if (!cutawayWalls || !camera) return;

  const camX = camera.position.x;
  const camZ = camera.position.z;
  const horizLen = Math.hypot(camX, camZ) || 1;
  const dirX = camX / horizLen;
  const dirZ = camZ / horizLen;
  const lerpK = 1 - Math.pow(0.0008, Math.min(0.05, dt));

  for (const [dirKey, assembly] of Object.entries(cutawayWalls)) {
    if (!assembly) continue;
    const wn = WALL_NORMALS[dirKey];
    let targetScaleY = 1.0;

    if (!forceFullWalls && wn) {
      // Dot product > 0.22 means this perimeter wall faces the camera and blocks the room interior view
      const alignment = dirX * wn.x + dirZ * wn.z;
      if (alignment > 0.22) {
        targetScaleY = 0.06;
      }
    }

    const nextScale = assembly.scale.y + (targetScaleY - assembly.scale.y) * lerpK;
    assembly.scale.y = nextScale;
    assembly.visible = nextScale > 0.08;
  }
}
