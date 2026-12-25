import * as THREE from 'three';
import { BUILDINGS, CAMPFIRE_POS } from './worldData';
import type { MaterialLibrary } from './textures';
import type { BuildingDef, CircleCollider } from './types';

export interface AnimatedWorldHandles {
  fireFlames: THREE.Mesh[];
  fireLight: THREE.PointLight | null;
  starTopper: THREE.Mesh;
  treeOrnamentsGlow: THREE.PointLight | null;
  fairySprites: THREE.Sprite[];
  smokeParticles: Array<{ sprite: THREE.Sprite; baseX: number; baseY: number; baseZ: number; phase: number; speed: number }>;
  emberPoints: THREE.Points;
  emberPositions: Float32Array;
  snowMesh: THREE.InstancedMesh;
  snowData: Array<{ x: number; y: number; z: number; speed: number; drift: number; size: number }>;
  skyStars: THREE.Points;
  moonMesh: THREE.Mesh;
  pineColliders: CircleCollider[];
  dispose: () => void;
}

function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  castShadow = true,
  receiveShadow = true,
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = castShadow;
  m.receiveShadow = receiveShadow;
  parent.add(m);
  return m;
}

function buildWallWithOpening(
  parent: THREE.Group,
  wallLen: number,
  wallH: number,
  wallT: number,
  openingOffset: number,
  openingW: number,
  openingH: number,
  mat: THREE.Material,
  trimMat: THREE.Material,
  hasDoorFrame = true,
) {
  const leftW = Math.max(0.1, wallLen / 2 + openingOffset - openingW / 2);
  const rightW = Math.max(0.1, wallLen / 2 - openingOffset - openingW / 2);
  const leftX = -wallLen / 2 + leftW / 2;
  const rightX = wallLen / 2 - rightW / 2;

  addBox(parent, leftW, wallH, wallT, mat, leftX, wallH / 2, 0);
  addBox(parent, rightW, wallH, wallT, mat, rightX, wallH / 2, 0);
  const topH = Math.max(0.1, wallH - openingH);
  addBox(parent, openingW, topH, wallT, mat, openingOffset, openingH + topH / 2, 0);

  if (hasDoorFrame) {
    // Grounded timber doorway jambs & lintel
    addBox(parent, 0.22, openingH + 0.15, wallT + 0.16, trimMat, openingOffset - openingW / 2, openingH / 2, 0);
    addBox(parent, 0.22, openingH + 0.15, wallT + 0.16, trimMat, openingOffset + openingW / 2, openingH / 2, 0);
    addBox(parent, openingW + 0.44, 0.24, wallT + 0.22, trimMat, openingOffset, openingH + 0.08, 0);
  }
}

function buildPitchedSnowRoof(
  parent: THREE.Group,
  w: number,
  d: number,
  baseY: number,
  peakH: number,
  mats: MaterialLibrary,
) {
  const overhang = 0.85;
  const rw = w + overhang * 2;
  const rd = d + overhang * 2;

  const shape = new THREE.Shape();
  shape.moveTo(-rd / 2, 0);
  shape.lineTo(0, peakH);
  shape.lineTo(rd / 2, 0);
  shape.closePath();

  const gableGeo = new THREE.ExtrudeGeometry(shape, { depth: rw, bevelEnabled: false });
  gableGeo.rotateY(Math.PI / 2);
  gableGeo.translate(-rw / 2, baseY, 0);
  const gableMesh = new THREE.Mesh(gableGeo, mats.roofSlate);
  gableMesh.castShadow = true;
  gableMesh.receiveShadow = true;
  parent.add(gableMesh);

  // Thick cozy snow blanket resting on both pitched slopes
  const slopeLen = Math.hypot(rd / 2, peakH) + 0.18;
  const slopeAngle = Math.atan2(peakH, rd / 2);
  const snowMat = mats.snowRoof;

  const snowL = new THREE.Mesh(new THREE.BoxGeometry(rw + 0.15, 0.22, slopeLen), snowMat);
  snowL.position.set(0, baseY + peakH / 2 + 0.1, -rd / 4);
  snowL.rotation.x = -slopeAngle;
  snowL.receiveShadow = true;
  parent.add(snowL);

  const snowR = new THREE.Mesh(new THREE.BoxGeometry(rw + 0.15, 0.22, slopeLen), snowMat);
  snowR.position.set(0, baseY + peakH / 2 + 0.1, rd / 4);
  snowR.rotation.x = slopeAngle;
  snowR.receiveShadow = true;
  parent.add(snowR);
}

function addWreath(parent: THREE.Object3D, x: number, y: number, z: number, rotY = 0) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.1, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0x1e472d, roughness: 0.85 }),
  );
  const bow = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.14, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x9b1f2c, roughness: 0.65 }),
  );
  bow.position.set(0, -0.36, 0.08);
  g.add(ring, bow);
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  parent.add(g);
}

function addWindowFrame(
  parent: THREE.Object3D,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
  rotY: number,
  glassMat: THREE.Material,
  frameMat: THREE.Material,
  snowMat: THREE.Material,
) {
  const wg = new THREE.Group();
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glassMat);
  wg.add(pane);
  // Outer frame + mullions
  addBox(wg, w + 0.18, 0.12, 0.14, frameMat, 0, h / 2, 0.04, false, false);
  addBox(wg, w + 0.18, 0.14, 0.18, frameMat, 0, -h / 2, 0.06, false, false);
  addBox(wg, 0.1, h + 0.12, 0.12, frameMat, -w / 2, 0, 0.04, false, false);
  addBox(wg, 0.1, h + 0.12, 0.12, frameMat, w / 2, 0, 0.04, false, false);
  addBox(wg, 0.06, h, 0.08, frameMat, 0, 0, 0.04, false, false);
  addBox(wg, w, 0.06, 0.08, frameMat, 0, 0, 0.04, false, false);
  // Snow resting on window sill
  addBox(wg, w + 0.16, 0.08, 0.16, snowMat, 0, -h / 2 + 0.09, 0.09, false, false);

  wg.position.set(x, y, z);
  wg.rotation.y = rotY;
  parent.add(wg);
}

function addChimney(
  parent: THREE.Group,
  x: number,
  yBase: number,
  z: number,
  h: number,
  mats: MaterialLibrary,
  smokeTargets: Array<{ x: number; y: number; z: number }>,
  worldX: number,
  worldZ: number,
) {
  addBox(parent, 1.05, h, 1.05, mats.stoneWall, x, yBase + h / 2, z);
  addBox(parent, 1.24, 0.22, 1.24, mats.stoneWall, x, yBase + h + 0.1, z);
  addBox(parent, 1.12, 0.12, 1.12, mats.snowRoof, x, yBase + h + 0.24, z, false, false);
  smokeTargets.push({ x: worldX + x, y: yBase + h + 0.45, z: worldZ + z });
}

function buildChair(parent: THREE.Object3D, x: number, z: number, rotY: number, woodMat: THREE.Material, cushionMat: THREE.Material) {
  const g = new THREE.Group();
  addBox(g, 0.48, 0.06, 0.48, cushionMat, 0, 0.48, 0, true, true);
  addBox(g, 0.48, 0.52, 0.06, woodMat, 0, 0.74, -0.21, true, true);
  for (const lx of [-0.19, 0.19]) {
    for (const lz of [-0.19, 0.19]) {
      addBox(g, 0.055, 0.46, 0.055, woodMat, lx, 0.23, lz, false, true);
    }
  }
  g.position.set(x, 0.04, z);
  g.rotation.y = rotY;
  parent.add(g);
}

function addFramedPainting(
  parent: THREE.Object3D,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
  rotY: number,
  artMat: THREE.Material,
  frameMat: THREE.Material,
) {
  const pg = new THREE.Group();
  addBox(pg, w + 0.14, h + 0.14, 0.06, frameMat, 0, 0, 0, false, false);
  const art = new THREE.Mesh(new THREE.PlaneGeometry(w, h), artMat);
  art.position.z = 0.036;
  pg.add(art);
  pg.position.set(x, y, z);
  pg.rotation.y = rotY;
  parent.add(pg);
}

function addPottedPine(
  parent: THREE.Object3D,
  x: number,
  z: number,
  scale: number,
  mats: MaterialLibrary,
  fairySprites: THREE.Sprite[],
) {
  const pg = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.36, 10), mats.brickWall);
  pot.position.y = 0.18;
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.04, 10), mats.pineBark);
  soil.position.y = 0.35;
  const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.85, 8), mats.pineFoliage);
  c1.position.y = 0.78;
  const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.7, 8), mats.pineFoliage);
  c2.position.y = 1.24;
  const c3 = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.52, 8), mats.pineFoliage);
  c3.position.y = 1.62;
  const topper = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), mats.goldOrnament);
  topper.position.y = 1.94;
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mats.softGlowTex,
      color: 0xffd98a,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  halo.position.y = 1.94;
  halo.scale.set(0.75, 0.75, 1);
  fairySprites.push(halo);
  pg.add(pot, soil, c1, c2, c3, topper, halo);
  pg.position.set(x, 0.08, z);
  pg.scale.setScalar(scale);
  parent.add(pg);
}

function addFairyGarland(
  parent: THREE.Object3D,
  x1: number,
  y1: number,
  z1: number,
  x2: number,
  y2: number,
  z2: number,
  count: number,
  mats: MaterialLibrary,
  fairySprites: THREE.Sprite[],
) {
  const mat = new THREE.SpriteMaterial({
    map: mats.softGlowTex,
    color: 0xffda8f,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const sag = Math.sin(t * Math.PI) * 0.28;
    const sp = new THREE.Sprite(mat);
    sp.position.set(
      THREE.MathUtils.lerp(x1, x2, t),
      THREE.MathUtils.lerp(y1, y2, t) - sag,
      THREE.MathUtils.lerp(z1, z2, t),
    );
    sp.scale.set(0.42, 0.42, 1);
    parent.add(sp);
    fairySprites.push(sp);
  }
}

function addGlowHalo(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  size: number,
  opacity: number,
  mats: MaterialLibrary,
  fairySprites: THREE.Sprite[],
) {
  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mats.softGlowTex,
      color: 0xffd58b,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  sp.position.set(x, y, z);
  sp.scale.set(size, size, 1);
  parent.add(sp);
  fairySprites.push(sp);
}

function buildEnterableShell(
  b: BuildingDef,
  mats: MaterialLibrary,
  wallMat: THREE.Material,
  smokeTargets: Array<{ x: number; y: number; z: number }>,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(b.cx, 0, b.cz);

  // Raised hardwood interior floor (Y=0.05 prevents Z-fighting with outdoor snow)
  addBox(g, b.width - 0.1, 0.08, b.depth - 0.1, mats.woodFloor, 0, 0.04, 0, false, true);
  // Warm interior ceiling panel
  addBox(g, b.width - 0.2, 0.12, b.depth - 0.2, mats.woodLight, 0, b.height, 0, false, true);

  const hw = b.width / 2;
  const hd = b.depth / 2;
  const t = b.wallThickness;

  // Build 4 perimeter walls with wide doorway on b.doorSide
  const sideConfigs: Array<{
    side: 'north' | 'south' | 'east' | 'west';
    len: number;
    pos: [number, number, number];
    rotY: number;
  }> = [
    { side: 'north', len: b.width, pos: [0, 0, -hd + t / 2], rotY: 0 },
    { side: 'south', len: b.width, pos: [0, 0, hd - t / 2], rotY: Math.PI },
    { side: 'west', len: b.depth, pos: [-hw + t / 2, 0, 0], rotY: Math.PI / 2 },
    { side: 'east', len: b.depth, pos: [hw - t / 2, 0, 0], rotY: -Math.PI / 2 },
  ];

  for (const sc of sideConfigs) {
    const wg = new THREE.Group();
    wg.position.set(...sc.pos);
    wg.rotation.y = sc.rotY;
    if (b.doorSide === sc.side) {
      buildWallWithOpening(wg, sc.len, b.height, t, b.doorOffset, b.doorWidth, b.doorHeight, wallMat, mats.woodDark, true);
    } else {
      addBox(wg, sc.len, b.height, t, wallMat, 0, b.height / 2, 0);
    }
    g.add(wg);
  }

  // Timber corner pilasters for architectural realism
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBox(g, 0.36, b.height + 0.12, 0.36, mats.woodDark, sx * (hw - 0.05), b.height / 2, sz * (hd - 0.05));
    }
  }

  // Exterior stone base plinth
  addBox(g, b.width + 0.25, 0.45, 0.22, mats.stoneWall, 0, 0.225, hd + 0.02);

  buildPitchedSnowRoof(g, b.width, b.depth, b.height + 0.05, 2.35, mats);
  addChimney(g, -hw * 0.55, b.height + 0.4, -hd * 0.35, 3.0, mats, smokeTargets, b.cx, b.cz);

  return g;
}

export function buildWinterWorld(
  scene: THREE.Scene,
  mats: MaterialLibrary,
  isSoftwareGl: boolean,
): AnimatedWorldHandles {
  const worldRoot = new THREE.Group();
  scene.add(worldRoot);

  const fireFlames: THREE.Mesh[] = [];
  const fairySprites: THREE.Sprite[] = [];
  const smokeTargets: Array<{ x: number; y: number; z: number }> = [];

  // 1. Vast snowy terrain ground extending well beyond fog horizon (no floating box edge!)
  const ground = new THREE.Mesh(new THREE.CircleGeometry(145, 48), mats.snowGround);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  worldRoot.add(ground);

  // Subtle rolling snow hills framing the far perimeter
  const moundGeo = new THREE.SphereGeometry(1, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  const mounds: Array<[number, number, number, number]> = [
    [-55, -45, 22, 9],
    [0, -68, 32, 13],
    [58, -42, 24, 10],
    [-64, 18, 22, 8],
    [64, 15, 26, 11],
    [-25, 65, 28, 9],
    [35, 62, 26, 10],
  ];
  for (const [mx, mz, mr, mh] of mounds) {
    const mound = new THREE.Mesh(moundGeo, mats.snowRoof);
    mound.scale.set(mr, mh, mr * 0.8);
    mound.position.set(mx, -0.4, mz);
    mound.receiveShadow = true;
    worldRoot.add(mound);
  }

  // 2. Central cobblestone Town Plaza & Snow-Frosted Asphalt Streets (Y >= 0.025 avoids Z-fighting)
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(11.4, 11.7, 0.07, 36), mats.plazaStone);
  plaza.position.set(0, 0.02, 0);
  plaza.receiveShadow = true;
  worldRoot.add(plaza);

  // Decorative outer curb ring around plaza
  const plazaCurb = new THREE.Mesh(new THREE.TorusGeometry(11.45, 0.16, 8, 42), mats.stoneWall);
  plazaCurb.rotation.x = Math.PI / 2;
  plazaCurb.position.y = 0.08;
  worldRoot.add(plazaCurb);

  // North-South Avenue
  const roadNS = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.05, 66), mats.asphalt);
  roadNS.position.set(0, 0.018, 8);
  roadNS.receiveShadow = true;
  worldRoot.add(roadNS);

  // East-West Avenue
  const roadEW = new THREE.Mesh(new THREE.BoxGeometry(74, 0.05, 5.2), mats.asphalt);
  roadEW.position.set(0, 0.015, -5.8);
  roadEW.receiveShadow = true;
  worldRoot.add(roadEW);

  // Walkways connecting streets cleanly into enterable doorways
  addBox(worldRoot, 3.6, 0.05, 4.4, mats.plazaStone, -17, 0.025, -8.5, false, true);
  addBox(worldRoot, 3.6, 0.05, 4.4, mats.plazaStone, 17, 0.025, -8.5, false, true);
  addBox(worldRoot, 4.6, 0.05, 11, mats.plazaStone, 0, 0.025, -18.5, false, true);
  addBox(worldRoot, 14, 0.05, 3.2, mats.plazaStone, -10.5, 0.025, 14, false, true);
  addBox(worldRoot, 3.2, 0.05, 3.0, mats.plazaStone, -3.5, 0.025, 26.5, false, true);

  // Wooden hiking trail to the Forest Campfire Clearing (SE)
  const trailSteps = 15;
  for (let i = 0; i < trailSteps; i++) {
    const t = i / (trailSteps - 1);
    const tx = THREE.MathUtils.lerp(4.0, CAMPFIRE_POS.x - 3.6, t);
    const tz = THREE.MathUtils.lerp(13.5, CAMPFIRE_POS.z - 1.2, t) + Math.sin(t * Math.PI) * 2.2;
    const plank = addBox(worldRoot, 2.2, 0.06, 0.9, mats.woodDark, tx, 0.03, tz, false, true);
    plank.rotation.y = Math.atan2(CAMPFIRE_POS.x - 4.0, CAMPFIRE_POS.z - 13.5) + Math.cos(t * Math.PI) * 0.2;

    if (i % 4 === 1) {
      // Warm trail lantern post
      const lp = new THREE.Group();
      addBox(lp, 0.14, 1.35, 0.14, mats.woodDark, 0, 0.675, 0, false, false);
      addBox(lp, 0.26, 0.28, 0.26, mats.ironDark, 0, 1.42, 0, false, false);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), mats.lampGlow);
      bulb.position.y = 1.4;
      lp.add(bulb);
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: mats.softGlowTex, transparent: true, opacity: 0.72, depthWrite: false, blending: THREE.AdditiveBlending }),
      );
      sp.scale.set(1.8, 1.8, 1);
      sp.position.y = 1.4;
      lp.add(sp);
      fairySprites.push(sp);
      lp.position.set(tx - 1.5, 0, tz + 1.0);
      worldRoot.add(lp);
    }
  }

  // 3. Giant Centerpiece Christmas Tree Plaza
  const treeGroup = new THREE.Group();
  worldRoot.add(treeGroup);

  // Octagonal stone planter base
  const planter = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.55, 0.55, 8), mats.stoneWall);
  planter.position.y = 0.275;
  planter.receiveShadow = true;
  treeGroup.add(planter);
  const planterSnow = new THREE.Mesh(new THREE.CylinderGeometry(2.22, 2.22, 0.14, 8), mats.snowRoof);
  planterSnow.position.y = 0.56;
  treeGroup.add(planterSnow);

  // Trunk
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.52, 2.2, 10), mats.pineBark);
  trunk.position.y = 1.2;
  trunk.castShadow = true;
  treeGroup.add(trunk);

  // 8 lush tiered boughs with snow-frosted rim caps
  const tierCount = 8;
  const ornamentPositions: Array<{ x: number; y: number; z: number; c: number }> = [];
  for (let i = 0; i < tierCount; i++) {
    const t = i / (tierCount - 1);
    const radius = THREE.MathUtils.lerp(3.8, 0.75, t);
    const height = THREE.MathUtils.lerp(2.4, 1.55, t);
    const y = 2.0 + i * 1.16;

    const cone = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 11), mats.pineFoliage);
    cone.position.y = y;
    cone.rotation.y = i * 0.4;
    cone.castShadow = true;
    cone.receiveShadow = true;
    treeGroup.add(cone);

    // Subtle snow dusting ring on each bough tier
    const cap = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.88, height * 0.34, 11), mats.snowRoof);
    cap.position.y = y + height * 0.28;
    cap.rotation.y = i * 0.4;
    treeGroup.add(cap);

    // Spiral ornaments & fairy lights
    const count = Math.max(4, Math.floor(radius * 3.8));
    for (let k = 0; k < count; k++) {
      const a = (k / count) * Math.PI * 2 + i * 0.55;
      const r = radius * 0.84;
      const oy = y - height * 0.32 + Math.sin(k * 2) * 0.14;
      ornamentPositions.push({
        x: Math.cos(a) * r,
        y: oy,
        z: Math.sin(a) * r,
        c: (i + k) % 3,
      });
    }
  }

  // Instanced shiny ornaments
  const ornGeo = new THREE.SphereGeometry(0.14, 10, 10);
  const ornMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.18,
    metalness: 0.85,
  });
  const ornInst = new THREE.InstancedMesh(ornGeo, ornMat, ornamentPositions.length);
  const dummy = new THREE.Object3D();
  const ornColors = [new THREE.Color('#c82834'), new THREE.Color('#f4c45c'), new THREE.Color('#e6eef8')];
  ornamentPositions.forEach((op, idx) => {
    dummy.position.set(op.x, op.y, op.z);
    dummy.scale.setScalar(idx % 4 === 0 ? 1.25 : 0.95);
    dummy.updateMatrix();
    ornInst.setMatrixAt(idx, dummy.matrix);
    ornInst.setColorAt(idx, ornColors[op.c]);
  });
  ornInst.instanceMatrix.needsUpdate = true;
  if (ornInst.instanceColor) ornInst.instanceColor.needsUpdate = true;
  ornInst.computeBoundingSphere();
  treeGroup.add(ornInst);

  // Warm fairy glow sprites spiraled on tree
  for (let i = 0; i < 18; i++) {
    const t = i / 17;
    const angle = t * Math.PI * 6;
    const r = THREE.MathUtils.lerp(3.2, 0.72, t);
    const y = THREE.MathUtils.lerp(1.9, 10.1, t);
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: mats.softGlowTex,
        color: i % 2 === 0 ? 0xffdc96 : 0xffb36c,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    sp.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
    sp.scale.set(0.85, 0.85, 1);
    treeGroup.add(sp);
    fairySprites.push(sp);
  }

  // Radiant golden star topper
  const starTopper = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.55, 0),
    new THREE.MeshStandardMaterial({
      color: 0xffe082,
      emissive: new THREE.Color('#ffbd3f'),
      emissiveIntensity: 1.8,
      roughness: 0.16,
      metalness: 0.9,
    }),
  );
  starTopper.position.y = 11.15;
  treeGroup.add(starTopper);

  const starHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mats.softGlowTex,
      color: 0xffe08a,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  starHalo.position.set(0, 11.15, 0);
  starHalo.scale.set(3.2, 3.2, 1);
  treeGroup.add(starHalo);

  // Wrapped gift boxes around planter base
  const giftColors = [0x9e2530, 0x204d3a, 0xd4a448, 0x2d4b75];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.2;
    const r = 2.65 + (i % 2) * 0.3;
    const s = 0.42 + (i % 3) * 0.12;
    const gift = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(s, s * 0.82, s),
      new THREE.MeshStandardMaterial({ color: giftColors[i % giftColors.length], roughness: 0.55 }),
    );
    box.position.y = s * 0.41;
    box.castShadow = true;
    const rib = new THREE.Mesh(
      new THREE.BoxGeometry(s + 0.02, s * 0.84, 0.07),
      mats.goldOrnament,
    );
    rib.position.y = s * 0.41;
    gift.add(box, rib);
    gift.position.set(Math.cos(a) * r, 0.06, Math.sin(a) * r);
    gift.rotation.y = a + 0.4;
    treeGroup.add(gift);
  }

  // Plaza warm tree PointLight (richer golden pool contrasting cool night snow)
  const treeOrnamentsGlow = new THREE.PointLight(0xffbe5c, 22, 26, 1.45);
  treeOrnamentsGlow.position.set(0, 5.2, 1.8);
  worldRoot.add(treeOrnamentsGlow);

  // 4. Streetlamps & Wooden Plaza Benches
  const lampCoords: Array<[number, number]> = [
    [-7.6, -7.6],
    [7.6, -7.6],
    [-7.6, 7.6],
    [7.6, 7.6],
    [-3.4, 16.5],
    [3.4, 16.5],
    [-11.5, -5.8],
    [11.5, -5.8],
  ];
  for (const [lx, lz] of lampCoords) {
    const lg = new THREE.Group();
    lg.position.set(lx, 0, lz);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.6, 8), mats.ironDark);
    base.position.y = 0.3;
    base.castShadow = true;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.09, 3.8, 8), mats.ironDark);
    pole.position.y = 2.4;
    pole.castShadow = true;
    const lanternHead = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.18, 0.48, 6), mats.lampGlow);
    lanternHead.position.y = 4.42;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.24, 6), mats.ironDark);
    cap.position.y = 4.78;
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: mats.softGlowTex,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    halo.position.y = 4.42;
    halo.scale.set(2.9, 2.9, 1);
    fairySprites.push(halo);
    lg.add(base, pole, lanternHead, cap, halo);
    worldRoot.add(lg);
  }

  // Plaza wooden benches
  const addBench = (x: number, z: number, rotY: number) => {
    const bg = new THREE.Group();
    addBox(bg, 2.1, 0.08, 0.56, mats.woodLight, 0, 0.48, 0);
    addBox(bg, 2.1, 0.48, 0.08, mats.woodLight, 0, 0.78, -0.25);
    addBox(bg, 0.1, 0.48, 0.52, mats.ironDark, -0.92, 0.24, 0);
    addBox(bg, 0.1, 0.48, 0.52, mats.ironDark, 0.92, 0.24, 0);
    addBox(bg, 2.02, 0.05, 0.2, mats.snowRoof, 0, 1.04, -0.25, false, false);
    bg.position.set(x, 0.05, z);
    bg.rotation.y = rotY;
    worldRoot.add(bg);
  };
  addBench(-6.2, 2.2, Math.PI / 2);
  addBench(6.2, 2.2, -Math.PI / 2);

  // Velvet upholstery material so rugs keep crisp woven borders while seating looks plush
  const velvetBurgundy = new THREE.MeshStandardMaterial({
    color: 0x6f1f2b,
    roughness: 0.9,
    metalness: 0.02,
  });

  // 5. Enterable Buildings & Furnished Interiors
  for (const b of BUILDINGS) {
    if (b.id === 'cafe') {
      const g = buildEnterableShell(b, mats, mats.brickWall, smokeTargets);
      // Striped warm storefront awning & wooden signboard
      const awning = addBox(g, 7.6, 0.22, 1.65, velvetBurgundy, 0, 3.25, b.depth / 2 + 0.75);
      awning.rotation.x = 0.25;
      addBox(g, 4.4, 0.9, 0.18, mats.makeSignMaterial('Hearth & Bean', 'CAFE & HOT COCOA', '#2b1b14', '#f8efe2'), 0, 4.02, b.depth / 2 + 0.22);
      addWreath(g, -2.05, 2.35, b.depth / 2 + 0.12, 0);
      addWreath(g, 2.05, 2.35, b.depth / 2 + 0.12, 0);

      // Warm glowing storefront windows
      addWindowFrame(g, 2.5, 2.1, -3.55, 1.85, b.depth / 2 + 0.03, 0, mats.windowWarmLit, mats.woodDark, mats.snowRoof);
      addWindowFrame(g, 2.5, 2.1, 3.55, 1.85, b.depth / 2 + 0.03, 0, mats.windowWarmLit, mats.woodDark, mats.snowRoof);

      // Interior Espresso Bar & Brass Machine
      addBox(g, 9.6, 1.08, 1.05, mats.woodDark, 0, 0.56, -3.4);
      addBox(g, 9.8, 0.08, 1.18, mats.woodLight, 0, 1.12, -3.4);
      addBox(g, 1.2, 0.65, 0.6, mats.brass, -1.8, 1.48, -3.4);
      addBox(g, 1.6, 0.6, 0.68, mats.windowGlass, 1.6, 1.45, -3.4);
      // Croissants & holiday pastries inside glass display case
      for (const px of [1.15, 1.55, 1.95]) {
        const pastry = new THREE.Mesh(
          new THREE.SphereGeometry(0.11, 8, 8),
          new THREE.MeshStandardMaterial({ color: 0xc98b49, roughness: 0.72 }),
        );
        pastry.scale.set(1.25, 0.65, 0.95);
        pastry.position.set(px, 1.24, -3.42);
        g.add(pastry);
      }

      // Chalkboard Menu & wooden coffee shelves on back brick wall
      const menuMat = mats.makeChalkboardMaterial('WINTER MENU', [
        ['Hot Cocoa & Marshmallows', '$4.50'],
        ['Peppermint Mocha', '$5.25'],
        ['Spiced Chai Latte', '$4.75'],
        ['Cinnamon Swirl Roll', '$3.90'],
      ]);
      addFramedPainting(g, 3.4, 1.7, 0, 2.75, -b.depth / 2 + 0.42, 0, menuMat, mats.woodDark);
      for (const sx of [-3.3, 3.3]) {
        addBox(g, 2.3, 0.09, 0.38, mats.woodLight, sx, 2.2, -b.depth / 2 + 0.52, false, false);
        addBox(g, 2.3, 0.09, 0.38, mats.woodLight, sx, 2.85, -b.depth / 2 + 0.52, false, false);
        // Coffee tins & ceramic mugs on shelves
        for (let k = -2; k <= 2; k++) {
          const tin = new THREE.Mesh(
            new THREE.CylinderGeometry(0.08, 0.08, 0.22 + (Math.abs(k) % 2) * 0.08, 8),
            k % 2 === 0 ? mats.brass : mats.duvetCream,
          );
          tin.position.set(sx + k * 0.4, 2.36, -b.depth / 2 + 0.54);
          g.add(tin);
          const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.14, 8), velvetBurgundy);
          cup.position.set(sx + k * 0.4, 2.97, -b.depth / 2 + 0.54);
          g.add(cup);
        }
      }
      addWreath(g, 0, 3.85, -b.depth / 2 + 0.42, 0);

      // Framed winter artwork on side walls + potted evergreens
      addFramedPainting(g, 1.9, 1.35, -b.width / 2 + 0.42, 2.2, 0.4, Math.PI / 2, mats.makePaintingMaterial('cabin'), mats.woodDark);
      addFramedPainting(g, 1.9, 1.35, b.width / 2 - 0.42, 2.2, 0.4, -Math.PI / 2, mats.makePaintingMaterial('pines'), mats.woodDark);
      addPottedPine(g, -4.65, 3.4, 0.85, mats, fairySprites);
      addPottedPine(g, 4.65, 3.4, 0.85, mats, fairySprites);

      // Interior tables, chairs, steaming mugs
      for (const tx of [-2.8, 2.8]) {
        const table = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.07, 16), mats.woodLight);
        table.position.set(tx, 0.78, 0.4);
        table.castShadow = true;
        g.add(table);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.24, 0.74, 10), mats.ironDark);
        leg.position.set(tx, 0.41, 0.4);
        g.add(leg);
        // Porcelain cocoa mugs + festive pastry saucer plates
        const saucerGeo = new THREE.CylinderGeometry(0.14, 0.12, 0.025, 12);
        const s1 = new THREE.Mesh(saucerGeo, mats.duvetCream);
        s1.position.set(tx - 0.34, 0.83, 0.42);
        const s2 = s1.clone();
        s2.position.set(tx + 0.34, 0.83, 0.42);
        const bun1 = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), mats.brass);
        bun1.scale.set(1.1, 0.65, 1.1);
        bun1.position.set(tx - 0.34, 0.87, 0.42);
        const bun2 = bun1.clone();
        bun2.position.set(tx + 0.34, 0.87, 0.42);
        const m1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.11, 10), mats.duvetCream);
        m1.position.set(tx - 0.18, 0.87, 0.24);
        const m2 = m1.clone();
        m2.position.set(tx + 0.18, 0.87, 0.56);
        g.add(s1, s2, bun1, bun2, m1, m2);

        buildChair(g, tx - 1.0, 0.4, Math.PI / 2, mats.woodDark, velvetBurgundy);
        buildChair(g, tx + 1.0, 0.4, -Math.PI / 2, mats.woodDark, velvetBurgundy);
      }

      // Cozy patterned rug, ceiling fairy garland & warm pendant lamps
      addBox(g, 8.6, 0.02, 4.4, mats.rugCream, 0, 0.09, 0.5, false, true);
      addFairyGarland(g, -5.0, 3.9, -1.6, 5.0, 3.9, -1.6, 11, mats, fairySprites);
      addFairyGarland(g, -5.0, 3.9, 2.3, 5.0, 3.9, 2.3, 11, mats, fairySprites);
      for (const px of [-2.8, 2.8]) {
        addBox(g, 0.04, 1.15, 0.04, mats.ironDark, px, 3.85, 0.4, false, false);
        const shade = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.32, 12), mats.brass);
        shade.position.set(px, 3.2, 0.4);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), mats.lampGlow);
        bulb.position.set(px, 3.05, 0.4);
        g.add(shade, bulb);
        addGlowHalo(g, px, 3.0, 0.4, 1.5, 0.48, mats, fairySprites);
      }
      // Single interior warm light
      const cafeLight = new THREE.PointLight(0xffbe6a, 16, 17, 1.45);
      cafeLight.position.set(0, 3.3, 0.2);
      g.add(cafeLight);

      worldRoot.add(g);
    } else if (b.id === 'restaurant') {
      const g = buildEnterableShell(b, mats, mats.plasterWarm, smokeTargets);
      // Lower stone wainscot & festive signboard
      addBox(g, 4.9, 0.9, 0.18, mats.makeSignMaterial('Noël Bistro', 'CHRISTMAS DINING', '#40151b', '#f8efe2'), 0, 4.15, b.depth / 2 + 0.22);
      addWreath(g, -3.5, 2.4, b.depth / 2 + 0.12, 0);
      addWreath(g, 3.5, 2.4, b.depth / 2 + 0.12, 0);
      addWindowFrame(g, 2.7, 2.0, -4.0, 1.85, b.depth / 2 + 0.03, 0, mats.windowWarmLit, mats.woodDark, mats.snowRoof);
      addWindowFrame(g, 2.7, 2.0, 4.0, 1.85, b.depth / 2 + 0.03, 0, mats.windowWarmLit, mats.woodDark, mats.snowRoof);

      // Service counter & back wall menu + wine rack
      addBox(g, 9.6, 1.06, 1.0, mats.woodDark, 0, 0.55, -3.4);
      addBox(g, 9.8, 0.08, 1.15, mats.stoneWall, 0, 1.12, -3.4);
      const bistroMenu = mats.makeChalkboardMaterial('NOËL FEAST', [
        ['Herb Roast Dinner', '$18.00'],
        ['Truffle Winter Soup', '$9.50'],
        ['Spiced Apple Cider', '$5.00'],
        ['Yule Log Cake', '$7.50'],
      ]);
      addFramedPainting(g, 3.6, 1.75, 0, 2.75, -b.depth / 2 + 0.42, 0, bistroMenu, mats.woodDark);
      for (const sx of [-3.5, 3.5]) {
        addBox(g, 2.2, 0.1, 0.36, mats.woodDark, sx, 2.2, -b.depth / 2 + 0.52, false, false);
        for (let k = -2; k <= 2; k++) {
          const bottle = new THREE.Mesh(
            new THREE.CylinderGeometry(0.055, 0.07, 0.36, 8),
            new THREE.MeshStandardMaterial({ color: k % 2 === 0 ? 0x20472e : 0x5c1a22, roughness: 0.22, metalness: 0.15 }),
          );
          bottle.position.set(sx + k * 0.36, 2.44, -b.depth / 2 + 0.54);
          g.add(bottle);
        }
      }
      // Side stone hearth & winter art
      addBox(g, 0.9, 3.0, 2.2, mats.stoneWall, -b.width / 2 + 0.65, 1.5, 0.4);
      addBox(g, 0.25, 0.85, 1.25, mats.ironDark, -b.width / 2 + 1.02, 0.56, 0.4);
      const bFlame = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.62, 8), mats.lampGlow);
      bFlame.position.set(-b.width / 2 + 1.32, 0.52, 0.4);
      const bFlame2 = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.44, 7), mats.lampGlow);
      bFlame2.position.set(-b.width / 2 + 1.35, 0.45, 0.58);
      fireFlames.push(bFlame, bFlame2);
      g.add(bFlame, bFlame2);
      addGlowHalo(g, -b.width / 2 + 1.42, 0.72, 0.4, 1.65, 0.62, mats, fairySprites);
      addFramedPainting(g, 2.0, 1.4, b.width / 2 - 0.42, 2.25, 0.4, -Math.PI / 2, mats.makePaintingMaterial('peaks'), mats.woodDark);
      addPottedPine(g, -4.9, 3.6, 0.9, mats, fairySprites);
      addPottedPine(g, 4.9, 3.6, 0.9, mats, fairySprites);
      addFairyGarland(g, -5.4, 3.95, -0.5, 5.4, 3.95, -0.5, 12, mats, fairySprites);

      // Candlelit dining tables draped in festive red tablecloths
      for (const tx of [-3.2, 3.2]) {
        addBox(g, 1.35, 0.08, 1.15, mats.tableclothRed, tx, 0.78, 0.5);
        addBox(g, 1.25, 0.34, 1.05, mats.tableclothRed, tx, 0.6, 0.5);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.26, 0.6, 10), mats.ironDark);
        leg.position.set(tx, 0.34, 0.5);
        g.add(leg);
        // Tapered glowing candle centerpiece + halo
        const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.24, 8), mats.duvetCream);
        candle.position.set(tx, 0.94, 0.5);
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 6), mats.lampGlow);
        flame.position.set(tx, 1.1, 0.5);
        fireFlames.push(flame);
        g.add(candle, flame);
        addGlowHalo(g, tx, 1.14, 0.5, 0.95, 0.52, mats, fairySprites);

        // Dinner plates + plated Christmas roast & cider mugs
        const pGeo = new THREE.CylinderGeometry(0.18, 0.16, 0.03, 12);
        const p1 = new THREE.Mesh(pGeo, mats.duvetCream);
        p1.position.set(tx - 0.38, 0.84, 0.5);
        const p2 = p1.clone();
        p2.position.set(tx + 0.38, 0.84, 0.5);
        const roastGeo = new THREE.SphereGeometry(0.09, 10, 8);
        const r1 = new THREE.Mesh(roastGeo, mats.woodLight);
        r1.scale.set(1.25, 0.65, 1.0);
        r1.position.set(tx - 0.38, 0.89, 0.5);
        const r2 = r1.clone();
        r2.position.set(tx + 0.38, 0.89, 0.5);
        const herb1 = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), mats.pineFoliage);
        herb1.position.set(tx - 0.28, 0.88, 0.44);
        const herb2 = herb1.clone();
        herb2.position.set(tx + 0.28, 0.88, 0.56);
        const cider1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.11, 8), velvetBurgundy);
        cider1.position.set(tx - 0.28, 0.88, 0.72);
        const cider2 = cider1.clone();
        cider2.position.set(tx + 0.28, 0.88, 0.28);
        g.add(p1, p2, r1, r2, herb1, herb2, cider1, cider2);

        // Overhead brass pendant
        addBox(g, 0.04, 1.3, 0.04, mats.ironDark, tx, 3.9, 0.5, false, false);
        const shade = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.3, 12), mats.brass);
        shade.position.set(tx, 3.15, 0.5);
        g.add(shade);
        addGlowHalo(g, tx, 3.0, 0.5, 1.4, 0.45, mats, fairySprites);

        buildChair(g, tx - 1.1, 0.5, Math.PI / 2, mats.woodDark, velvetBurgundy);
        buildChair(g, tx + 1.1, 0.5, -Math.PI / 2, mats.woodDark, velvetBurgundy);
      }

      addBox(g, 9.8, 0.02, 4.6, mats.rugBurgundy, 0, 0.09, 0.4, false, true);
      const restLight = new THREE.PointLight(0xffb45c, 17, 19, 1.45);
      restLight.position.set(0, 3.6, 0.2);
      g.add(restLight);
      worldRoot.add(g);
    } else if (b.id === 'hotel') {
      const g = buildEnterableShell(b, mats, mats.woodExterior, smokeTargets);
      // Grand lodge covered entrance porch
      addBox(g, 7.6, 0.25, 2.4, mats.woodDark, 0, 3.55, b.depth / 2 + 1.1);
      addBox(g, 7.8, 0.18, 2.5, mats.snowRoof, 0, 3.74, b.depth / 2 + 1.1, false, false);
      addBox(g, 0.32, 3.55, 0.32, mats.woodDark, -3.4, 1.77, b.depth / 2 + 2.0);
      addBox(g, 0.32, 3.55, 0.32, mats.woodDark, 3.4, 1.77, b.depth / 2 + 2.0);
      addBox(g, 5.8, 1.0, 0.22, mats.makeSignMaterial('Alpine Star Lodge', 'WINTER HOTEL & SUITES', '#1d2d2a', '#f6ecdd'), 0, 4.35, b.depth / 2 + 0.26);
      addWreath(g, -4.8, 2.6, b.depth / 2 + 0.12, 0);
      addWreath(g, 4.8, 2.6, b.depth / 2 + 0.12, 0);

      // Front facade warm glowing windows
      addWindowFrame(g, 2.8, 2.1, -5.6, 1.9, b.depth / 2 + 0.03, 0, mats.windowWarmLit, mats.woodDark, mats.snowRoof);
      addWindowFrame(g, 2.8, 2.1, 5.6, 1.9, b.depth / 2 + 0.03, 0, mats.windowWarmLit, mats.woodDark, mats.snowRoof);
      // Back scenic snowy pine night windows inside hotel suites
      addWindowFrame(g, 3.2, 2.2, -5.6, 2.1, -b.depth / 2 + 0.38, 0, mats.windowCoolView, mats.woodDark, mats.snowRoof);
      addWindowFrame(g, 3.2, 2.2, 5.6, 2.1, -b.depth / 2 + 0.38, 0, mats.windowCoolView, mats.woodDark, mats.snowRoof);

      // Grand central view straight through the doorway arch: stone lodge hearth + mantle + alpine peaks art!
      addBox(g, 3.2, 3.9, 0.85, mats.stoneWall, 0, 1.95, -b.depth / 2 + 0.72);
      addBox(g, 3.6, 0.18, 1.05, mats.woodDark, 0, 1.68, -b.depth / 2 + 0.78);
      addBox(g, 1.65, 1.0, 0.65, mats.ironDark, 0, 0.62, -b.depth / 2 + 0.92);
      const lFlame = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.78, 8), mats.lampGlow);
      lFlame.position.set(0, 0.62, -b.depth / 2 + 1.05);
      fireFlames.push(lFlame);
      g.add(lFlame);
      addGlowHalo(g, 0, 0.85, -b.depth / 2 + 1.2, 2.1, 0.62, mats, fairySprites);
      addWreath(g, 0, 1.88, -b.depth / 2 + 1.26, 0);
      addFramedPainting(g, 2.35, 1.32, 0, 3.12, -b.depth / 2 + 1.2, 0, mats.makePaintingMaterial('peaks'), mats.woodDark);

      // Overhead brass lodge chandelier centered in lobby
      addBox(g, 0.06, 0.9, 0.06, mats.ironDark, 0, 4.05, 2.2, false, false);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.05, 8, 20), mats.brass);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, 3.55, 2.2);
      g.add(ring);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const bx = Math.cos(a) * 0.9;
        const bz = 2.2 + Math.sin(a) * 0.9;
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), mats.lampGlow);
        bulb.position.set(bx, 3.68, bz);
        g.add(bulb);
        addGlowHalo(g, bx, 3.68, bz, 0.65, 0.45, mats, fairySprites);
      }

      // Welcoming runner carpet leading from entrance straight through arch to hearth
      addBox(g, 3.4, 0.025, 9.6, mats.rugBurgundy, 0, 0.095, 0.1, false, true);
      // Lobby rug, reception desk, cozy waiting bench & evergreens
      addBox(g, 11.4, 0.02, 4.2, mats.rugCream, 0, 0.09, 2.5, false, true);
      addBox(g, 4.2, 1.05, 0.9, mats.woodDark, 5.2, 0.56, 3.1);
      addBox(g, 4.35, 0.08, 1.05, mats.woodLight, 5.2, 1.12, 3.1);
      const deskLamp = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.22, 10), mats.lampGlow);
      deskLamp.position.set(4.1, 1.38, 3.1);
      g.add(deskLamp);
      addGlowHalo(g, 4.1, 1.38, 3.1, 0.95, 0.5, mats, fairySprites);
      // Cozy lobby seating bench on west side
      addBox(g, 2.4, 0.44, 0.8, velvetBurgundy, -5.0, 0.3, 3.0);
      addBox(g, 2.4, 0.58, 0.16, mats.woodDark, -5.0, 0.72, 3.32);
      addPottedPine(g, -2.75, 1.25, 0.95, mats, fairySprites);
      addPottedPine(g, 2.75, 1.25, 0.95, mats, fairySprites);
      addFairyGarland(g, -6.2, 3.9, 1.4, 6.2, 3.9, 1.4, 13, mats, fairySprites);

      // Hallway interior partition with spacious central arch (x in [-2.2, 2.2]) + brass suite plaques
      addBox(g, 6.3, 4.4, 0.42, mats.plasterWarm, -5.35, 2.2, 0.35);
      addBox(g, 6.3, 4.4, 0.42, mats.plasterWarm, 5.35, 2.2, 0.35);
      addBox(g, 4.4, 1.1, 0.42, mats.plasterWarm, 0, 3.85, 0.35);
      addBox(g, 1.85, 0.46, 0.08, mats.makeRoomPlaqueMaterial('Pine Suite'), -3.55, 2.55, 0.6);
      addBox(g, 2.05, 0.46, 0.08, mats.makeRoomPlaqueMaterial('Starlight Suite'), 3.6, 2.55, 0.6);
      addFramedPainting(g, 1.9, 1.35, -5.9, 2.35, 0.6, 0, mats.makePaintingMaterial('cabin'), mats.woodDark);
      addFramedPainting(g, 1.9, 1.35, 5.9, 2.35, 0.6, 0, mats.makePaintingMaterial('pines'), mats.woodDark);

      // Two cozy hotel bedroom suites (west & east)
      for (const sx of [-5.6, 5.6]) {
        // Patterned rug under bed
        addBox(g, 4.2, 0.02, 3.8, mats.rugCream, sx, 0.09, -3.1, false, true);
        // Bed frame & headboard
        addBox(g, 2.75, 0.42, 2.45, mats.woodDark, sx, 0.28, -3.5);
        addBox(g, 2.85, 1.15, 0.16, mats.woodDark, sx, 0.72, -4.68);
        // Mattress + plush duvet + folded velvet throw blanket
        addBox(g, 2.55, 0.32, 2.25, mats.duvetCream, sx, 0.62, -3.45);
        addBox(g, 2.6, 0.12, 0.9, velvetBurgundy, sx, 0.8, -2.75);
        // Pillows
        addBox(g, 0.9, 0.18, 0.52, mats.snowRoof, sx - 0.58, 0.84, -4.22);
        addBox(g, 0.9, 0.18, 0.52, mats.snowRoof, sx + 0.58, 0.84, -4.22);
        addBox(g, 0.56, 0.18, 0.36, velvetBurgundy, sx, 0.84, -3.86);
        // Nightstands & glowing bedside lamps with soft halos
        for (const nx of [-1.75, 1.75]) {
          addBox(g, 0.56, 0.58, 0.56, mats.woodDark, sx + nx, 0.32, -4.25);
          const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.24, 10), mats.lampGlow);
          shade.position.set(sx + nx, 0.82, -4.25);
          g.add(shade);
          addGlowHalo(g, sx + nx, 0.88, -4.25, 0.95, 0.48, mats, fairySprites);
        }
        // Wooden suite wardrobe against outer side wall
        const wardX = sx < 0 ? -b.width / 2 + 0.78 : b.width / 2 - 0.78;
        addBox(g, 0.78, 2.2, 1.55, mats.woodDark, wardX, 1.18, -2.4);
        addBox(g, 0.08, 0.24, 0.06, mats.brass, wardX + (sx < 0 ? 0.41 : -0.41), 1.25, -2.5);
      }

      const hotelLight = new THREE.PointLight(0xffca80, 18, 24, 1.4);
      hotelLight.position.set(0, 3.8, -1.8);
      g.add(hotelLight);
      worldRoot.add(g);
    } else if (b.id === 'cabin_enterable') {
      const g = buildEnterableShell(b, mats, mats.woodExterior, smokeTargets);
      addBox(g, 3.6, 0.78, 0.16, mats.makeSignMaterial('Maple Cottage', 'COZY CABIN', '#352218', '#f5ecdf'), b.width / 2 + 0.2, 3.7, 0).rotation.y = Math.PI / 2;
      addWindowFrame(g, 2.2, 1.6, 0, 1.8, b.depth / 2 + 0.03, 0, mats.windowWarmLit, mats.woodDark, mats.snowRoof);
      // Stone fireplace, wooden mantle, hearth flame & stacked firewood
      addBox(g, 1.2, 3.2, 2.4, mats.stoneWall, -b.width / 2 + 0.75, 1.6, 0);
      addBox(g, 1.38, 0.18, 2.65, mats.woodDark, -b.width / 2 + 0.8, 1.68, 0);
      addBox(g, 0.25, 0.92, 1.35, mats.ironDark, -b.width / 2 + 1.28, 0.6, 0);
      const cLog1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.9, 8), mats.pineBark);
      cLog1.rotation.set(Math.PI / 2, 0, 0.25);
      cLog1.position.set(-b.width / 2 + 1.46, 0.24, 0);
      const cLog2 = cLog1.clone();
      cLog2.rotation.set(Math.PI / 2, 0, -0.35);
      cLog2.position.set(-b.width / 2 + 1.5, 0.28, 0.05);
      const cFlame = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.74, 8), mats.lampGlow);
      cFlame.position.set(-b.width / 2 + 1.5, 0.62, -0.05);
      const cFlame2 = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.48, 7), mats.lampGlow);
      cFlame2.position.set(-b.width / 2 + 1.52, 0.5, 0.22);
      fireFlames.push(cFlame, cFlame2);
      g.add(cLog1, cLog2, cFlame, cFlame2);
      addGlowHalo(g, -b.width / 2 + 1.65, 0.78, 0, 1.9, 0.7, mats, fairySprites);
      addFramedPainting(g, 1.75, 1.15, -b.width / 2 + 1.38, 2.65, 0, Math.PI / 2, mats.makePaintingMaterial('cabin'), mats.woodDark);
      for (const lz of [-1.45, -1.65]) {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.7, 8), mats.pineBark);
        log.rotation.z = Math.PI / 2;
        log.position.set(-b.width / 2 + 1.15, 0.18, lz);
        g.add(log);
      }

      // Cozy plush velvet sofa, wooden coffee table with mugs & corner tree
      addBox(g, 0.95, 0.5, 2.4, velvetBurgundy, -1.5, 0.34, 0);
      addBox(g, 0.24, 0.65, 2.4, velvetBurgundy, -1.12, 0.72, 0);
      addBox(g, 0.62, 0.42, 1.35, mats.woodLight, -2.55, 0.29, 0);
      const mugA = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.12, 8), mats.duvetCream);
      mugA.position.set(-2.55, 0.56, -0.22);
      const mugB = mugA.clone();
      mugB.position.set(-2.55, 0.56, 0.22);
      g.add(mugA, mugB);
      addBox(g, 3.8, 0.02, 3.6, mats.rugCream, -1.8, 0.09, 0, false, true);
      addPottedPine(g, 2.9, -2.4, 1.0, mats, fairySprites);
      addFairyGarland(g, -3.5, 3.65, -2.0, 3.5, 3.65, -2.0, 9, mats, fairySprites);

      const cabinLight = new THREE.PointLight(0xffb563, 14, 16, 1.5);
      cabinLight.position.set(-1.6, 2.8, 0);
      g.add(cabinLight);
      worldRoot.add(g);
    } else if (b.id === 'gf_home') {
      const g = buildEnterableShell(b, mats, mats.plasterWarm, smokeTargets);
      // Prominent exterior "GF" sign above east front door + twin wreaths & windows
      addBox(
        g,
        3.2,
        0.92,
        0.18,
        mats.makeSignMaterial('GF', 'SWEET HOME', '#4a1b27', '#fcefd8'),
        b.width / 2 + 0.22,
        3.75,
        0,
      ).rotation.y = Math.PI / 2;
      addWreath(g, b.width / 2 + 0.12, 2.25, -2.6, Math.PI / 2);
      addWreath(g, b.width / 2 + 0.12, 2.25, 2.6, Math.PI / 2);
      addWindowFrame(g, 2.2, 1.6, 0, 1.85, b.depth / 2 + 0.03, 0, mats.windowWarmLit, mats.woodDark, mats.snowRoof);
      addWindowFrame(g, 2.6, 1.8, 0.3, 2.05, -b.depth / 2 + 0.38, 0, mats.windowCoolView, mats.woodDark, mats.snowRoof);

      // West wall stone fireplace, mantle, flame & alpine framed art
      addBox(g, 1.2, 3.2, 2.4, mats.stoneWall, -b.width / 2 + 0.75, 1.6, 0);
      addBox(g, 1.38, 0.18, 2.65, mats.woodDark, -b.width / 2 + 0.8, 1.68, 0);
      addBox(g, 0.25, 0.92, 1.35, mats.ironDark, -b.width / 2 + 1.28, 0.6, 0);
      const gfLog1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.9, 8), mats.pineBark);
      gfLog1.rotation.set(Math.PI / 2, 0, 0.25);
      gfLog1.position.set(-b.width / 2 + 1.46, 0.24, 0);
      const gfLog2 = gfLog1.clone();
      gfLog2.rotation.set(Math.PI / 2, 0, -0.35);
      gfLog2.position.set(-b.width / 2 + 1.5, 0.28, 0.05);
      const gfFlame = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.78, 8), mats.lampGlow);
      gfFlame.position.set(-b.width / 2 + 1.5, 0.64, -0.05);
      const gfFlame2 = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.52, 7), mats.lampGlow);
      gfFlame2.position.set(-b.width / 2 + 1.52, 0.52, 0.24);
      fireFlames.push(gfFlame, gfFlame2);
      g.add(gfLog1, gfLog2, gfFlame, gfFlame2);
      addGlowHalo(g, -b.width / 2 + 1.65, 0.8, 0, 2.0, 0.72, mats, fairySprites);
      addFramedPainting(g, 1.8, 1.2, -b.width / 2 + 1.38, 2.65, 0, Math.PI / 2, mats.makePaintingMaterial('peaks'), mats.woodDark);

      // Plush burgundy hearth sofa facing west toward fireplace + cocoa coffee table
      addBox(g, 0.95, 0.5, 2.4, velvetBurgundy, -1.5, 0.34, 0);
      addBox(g, 0.24, 0.65, 2.4, velvetBurgundy, -1.12, 0.72, 0);
      addBox(g, 0.62, 0.42, 1.35, mats.woodLight, -2.55, 0.29, 0);
      const gm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.12, 8), mats.duvetCream);
      gm1.position.set(-2.55, 0.56, -0.22);
      const gm2 = gm1.clone();
      gm2.position.set(-2.55, 0.56, 0.22);
      g.add(gm1, gm2);
      addBox(g, 3.8, 0.02, 3.6, mats.rugCream, -1.8, 0.09, 0, false, true);

      // Cozy double bed on north side (local x = 0.3, z = -2.85)
      addBox(g, 2.35, 0.4, 2.15, mats.woodDark, 0.3, 0.26, -2.85);
      addBox(g, 2.45, 1.05, 0.15, mats.woodDark, 0.3, 0.68, -3.88);
      addBox(g, 2.15, 0.3, 1.98, mats.duvetCream, 0.3, 0.58, -2.82);
      addBox(g, 2.2, 0.12, 0.8, velvetBurgundy, 0.3, 0.76, -2.22);
      addBox(g, 0.76, 0.16, 0.44, mats.snowRoof, -0.2, 0.8, -3.45);
      addBox(g, 0.76, 0.16, 0.44, mats.snowRoof, 0.8, 0.8, -3.45);
      // Bedside table & warm lamp
      addBox(g, 0.52, 0.55, 0.52, mats.woodDark, 1.85, 0.3, -3.55);
      const gfLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.2, 0.24, 10), mats.lampGlow);
      gfLamp.position.set(1.85, 0.76, -3.55);
      g.add(gfLamp);
      addGlowHalo(g, 1.85, 0.84, -3.55, 1.0, 0.5, mats, fairySprites);

      // Two-seat Tea & Meal dining table on south side (local x = 1.3, z = 2.5 -> world -8.2, 29.0)
      addBox(g, 1.3, 0.08, 1.05, mats.tableclothRed, 1.3, 0.78, 2.5);
      addBox(g, 1.2, 0.32, 0.96, mats.tableclothRed, 1.3, 0.6, 2.5);
      const gLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.22, 0.6, 10), mats.ironDark);
      gLeg.position.set(1.3, 0.34, 2.5);
      g.add(gLeg);
      const gCandle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.2, 8), mats.duvetCream);
      gCandle.position.set(1.3, 0.92, 2.5);
      const gFlame = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.11, 6), mats.lampGlow);
      gFlame.position.set(1.3, 1.07, 2.5);
      fireFlames.push(gFlame);
      g.add(gCandle, gFlame);
      addGlowHalo(g, 1.3, 1.1, 2.5, 0.85, 0.45, mats, fairySprites);
      const gp1 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.03, 12), mats.duvetCream);
      gp1.position.set(0.95, 0.84, 2.5);
      const gp2 = gp1.clone();
      gp2.position.set(1.65, 0.84, 2.5);
      g.add(gp1, gp2);
      buildChair(g, 0.2, 2.5, Math.PI / 2, mats.woodDark, velvetBurgundy);
      buildChair(g, 2.4, 2.5, -Math.PI / 2, mats.woodDark, velvetBurgundy);

      // Corner potted pine & warm overhead fairy lights
      addPottedPine(g, 3.2, -2.6, 1.0, mats, fairySprites);
      addFairyGarland(g, -3.5, 3.75, -1.8, 3.5, 3.75, -1.8, 9, mats, fairySprites);
      addFairyGarland(g, -3.5, 3.75, 1.8, 3.5, 3.75, 1.8, 9, mats, fairySprites);
      const gfLight = new THREE.PointLight(0xffbc78, 16, 17, 1.45);
      gfLight.position.set(0.2, 3.1, 0);
      g.add(gfLight);
      worldRoot.add(g);
    } else {
      // Decorative houses / villas / multi-story winter city buildings
      const g = new THREE.Group();
      g.position.set(b.cx, 0, b.cz);
      const bodyMat = b.style === 'city' ? (b.cx < 0 ? mats.brickWall : mats.plasterWarm) : mats.woodExterior;
      addBox(g, b.width, b.height, b.depth, bodyMat, 0, b.height / 2, 0);

      if (b.style === 'city') {
        // Cornice & snow rooftop blanket
        addBox(g, b.width + 0.5, 0.45, b.depth + 0.5, mats.stoneWall, 0, b.height + 0.2, 0);
        addBox(g, b.width + 0.4, 0.24, b.depth + 0.4, mats.snowRoof, 0, b.height + 0.5, 0, false, false);
        // Multi-story glowing warm apartment windows
        const floors = Math.max(2, Math.floor(b.height / 3.2));
        for (let f = 0; f < floors; f++) {
          const wy = 2.0 + f * 3.1;
          for (const wx of [-b.width * 0.28, 0, b.width * 0.28]) {
            addWindowFrame(g, 1.35, 1.65, wx, wy, b.depth / 2 + 0.03, 0, mats.windowWarmLit, mats.woodDark, mats.snowRoof);
          }
        }
      } else {
        buildPitchedSnowRoof(g, b.width, b.depth, b.height, 2.4, mats);
        addChimney(g, -1.6, b.height + 0.3, -1.2, 2.8, mats, smokeTargets, b.cx, b.cz);
        const frontRot = b.doorSide === 'east' ? Math.PI / 2 : -Math.PI / 2;
        const sideX = b.doorSide === 'east' ? b.width / 2 + 0.03 : -b.width / 2 - 0.03;
        addWindowFrame(g, 1.9, 1.5, sideX, 2.1, 2.1, frontRot, mats.windowWarmLit, mats.woodDark, mats.snowRoof);
        addWindowFrame(g, 1.9, 1.5, sideX, 2.1, -2.1, frontRot, mats.windowWarmLit, mats.woodDark, mats.snowRoof);
        addWindowFrame(g, 2.1, 1.6, 0, 2.1, b.depth / 2 + 0.03, 0, mats.windowWarmLit, mats.woodDark, mats.snowRoof);
        addWreath(g, sideX + (b.doorSide === 'east' ? 0.05 : -0.05), 2.1, 0, frontRot);
      }

      worldRoot.add(g);
    }
  }

  // 6. Secluded Forest Campfire Clearing (SE)
  const fireGroup = new THREE.Group();
  fireGroup.position.set(CAMPFIRE_POS.x, 0, CAMPFIRE_POS.z);
  worldRoot.add(fireGroup);

  // Cleared stone hearth base & ring of boulders
  const firePad = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.4, 0.06, 20), mats.plazaStone);
  firePad.position.y = 0.02;
  firePad.receiveShadow = true;
  fireGroup.add(firePad);

  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), mats.rock);
    stone.position.set(Math.cos(a) * 0.92, 0.2, Math.sin(a) * 0.92);
    stone.scale.set(1.1, 0.72, 1.0);
    fireGroup.add(stone);
  }
  // Crossed firewood logs
  for (let i = 0; i < 4; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.25, 8), mats.pineBark);
    log.rotation.z = Math.PI / 2 - 0.35;
    log.rotation.y = (i * Math.PI) / 2 + 0.4;
    log.position.y = 0.22;
    fireGroup.add(log);
  }
  // Multi-layered flickering campfire flame
  const outerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.46, 1.25, 8),
    new THREE.MeshBasicMaterial({ color: 0xff7a22, transparent: true, opacity: 0.88 }),
  );
  outerFlame.position.y = 0.72;
  const innerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.88, 7),
    new THREE.MeshBasicMaterial({ color: 0xffe484, transparent: true, opacity: 0.95 }),
  );
  innerFlame.position.y = 0.62;
  fireFlames.push(outerFlame, innerFlame);
  fireGroup.add(outerFlame, innerFlame);

  const fireLight = new THREE.PointLight(0xff943d, 18, 18, 1.45);
  fireLight.position.set(0, 1.4, 0);
  fireGroup.add(fireLight);

  // Split-log benches around campfire
  for (const [bx, bz, ry] of [
    [-2.6, 0, Math.PI / 2],
    [0, -2.6, 0],
    [2.6, 0, Math.PI / 2],
    [0, 2.6, 0],
  ] as Array<[number, number, number]>) {
    const bench = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 2.0, 10), mats.pineBark);
    bench.rotation.z = Math.PI / 2;
    bench.rotation.y = ry;
    bench.position.set(bx, 0.32, bz);
    bench.castShadow = true;
    fireGroup.add(bench);
  }

  // Rising campfire embers
  const emberCount = 34;
  const emberPositions = new Float32Array(emberCount * 3);
  for (let i = 0; i < emberCount; i++) {
    emberPositions[i * 3] = CAMPFIRE_POS.x + (Math.random() - 0.5) * 0.9;
    emberPositions[i * 3 + 1] = 0.6 + Math.random() * 4.5;
    emberPositions[i * 3 + 2] = CAMPFIRE_POS.z + (Math.random() - 0.5) * 0.9;
  }
  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPositions, 3));
  const emberPoints = new THREE.Points(
    emberGeo,
    new THREE.PointsMaterial({
      color: 0xffb347,
      size: 0.16,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  worldRoot.add(emberPoints);

  // 7. Dense Instanced Snowy Pine Forest (Jungle) surrounding the entire town
  const treeCoords: Array<{ x: number; z: number; s: number; rot: number }> = [];
  const pineColliders: CircleCollider[] = [];
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 420 && treeCoords.length < 185; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = 20 + rand() * 56;
    const tx = Math.cos(angle) * dist;
    const tz = Math.sin(angle) * dist;

    // Keep roads, plaza, campfire clearing, trail, and buildings clear
    if (Math.hypot(tx, tz) < 16) continue;
    if (Math.abs(tx) < 5.5 && tz > -24 && tz < 42) continue;
    if (Math.abs(tz + 5.8) < 5.2 && Math.abs(tx) < 42) continue;
    if (Math.hypot(tx - CAMPFIRE_POS.x, tz - CAMPFIRE_POS.z) < 7.2) continue;
    // Trail corridor SE
    if (tx > 3 && tx < 26 && tz > 11 && tz < 30 && Math.abs((tx - 4) * 0.72 - (tz - 13.5)) < 4.5) continue;

    let blocked = false;
    for (const b of BUILDINGS) {
      if (Math.abs(tx - b.cx) < b.width / 2 + 3.2 && Math.abs(tz - b.cz) < b.depth / 2 + 3.2) {
        blocked = true;
        break;
      }
    }
    if (blocked) continue;
    for (const existing of treeCoords) {
      if (Math.hypot(tx - existing.x, tz - existing.z) < 3.6) {
        blocked = true;
        break;
      }
    }
    if (blocked) continue;

    treeCoords.push({ x: tx, z: tz, s: 0.8 + rand() * 0.75, rot: rand() * Math.PI * 2 });
    if (Math.hypot(tx, tz) < 46) {
      pineColliders.push({ id: `pine_${treeCoords.length}`, x: tx, z: tz, radius: 0.65 });
    }
  }

  const trunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.3, 2.2, 7), mats.pineBark, treeCoords.length);
  const foliage1 = new THREE.InstancedMesh(new THREE.ConeGeometry(2.1, 3.2, 8), mats.pineFoliage, treeCoords.length);
  const foliage2 = new THREE.InstancedMesh(new THREE.ConeGeometry(1.65, 2.9, 8), mats.pineFoliage, treeCoords.length);
  const foliage3 = new THREE.InstancedMesh(new THREE.ConeGeometry(1.15, 2.4, 8), mats.pineFoliage, treeCoords.length);
  const snowCap1 = new THREE.InstancedMesh(new THREE.ConeGeometry(1.82, 1.05, 8), mats.snowRoof, treeCoords.length);
  const snowCap2 = new THREE.InstancedMesh(new THREE.ConeGeometry(1.38, 0.9, 8), mats.snowRoof, treeCoords.length);
  const snowCap3 = new THREE.InstancedMesh(new THREE.ConeGeometry(0.95, 0.82, 8), mats.snowRoof, treeCoords.length);

  treeCoords.forEach((tc, i) => {
    const shade = 0.84 + (i % 5) * 0.06;
    const tint = new THREE.Color(0x214431).multiplyScalar(shade);

    dummy.rotation.set(0, tc.rot, 0);
    dummy.position.set(tc.x, 1.0 * tc.s, tc.z);
    dummy.scale.set(tc.s, tc.s, tc.s);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tc.x, 2.8 * tc.s, tc.z);
    dummy.updateMatrix();
    foliage1.setMatrixAt(i, dummy.matrix);
    foliage1.setColorAt(i, tint);

    dummy.position.set(tc.x, 4.4 * tc.s, tc.z);
    dummy.updateMatrix();
    foliage2.setMatrixAt(i, dummy.matrix);
    foliage2.setColorAt(i, tint);

    dummy.position.set(tc.x, 5.8 * tc.s, tc.z);
    dummy.updateMatrix();
    foliage3.setMatrixAt(i, dummy.matrix);
    foliage3.setColorAt(i, tint);

    dummy.position.set(tc.x, 3.8 * tc.s, tc.z);
    dummy.updateMatrix();
    snowCap1.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tc.x, 5.3 * tc.s, tc.z);
    dummy.updateMatrix();
    snowCap2.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tc.x, 6.55 * tc.s, tc.z);
    dummy.updateMatrix();
    snowCap3.setMatrixAt(i, dummy.matrix);
  });

  for (const inst of [trunkInst, foliage1, foliage2, foliage3, snowCap1, snowCap2, snowCap3]) {
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    inst.castShadow = !isSoftwareGl && inst === foliage1;
    inst.receiveShadow = true;
    worldRoot.add(inst);
  }

  // Rising chimney smoke sprites
  const smokeParticles: AnimatedWorldHandles['smokeParticles'] = [];
  for (const st of smokeTargets) {
    for (let k = 0; k < 4; k++) {
      const sm = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: mats.smokeTex,
          transparent: true,
          opacity: 0.45,
          depthWrite: false,
        }),
      );
      sm.position.set(st.x, st.y + k * 1.1, st.z);
      sm.scale.setScalar(0.9 + k * 0.45);
      worldRoot.add(sm);
      smokeParticles.push({
        sprite: sm,
        baseX: st.x,
        baseY: st.y,
        baseZ: st.z,
        phase: k * 0.25 + Math.random() * 0.2,
        speed: 0.26 + Math.random() * 0.08,
      });
    }
  }

  // 8. Instanced Falling Snow Particles (dense, silky, low-memory)
  const snowCount = 720;
  const snowGeo = new THREE.OctahedronGeometry(0.055, 0);
  const snowMat = new THREE.MeshBasicMaterial({ color: 0xf2f7ff, transparent: true, opacity: 0.85 });
  const snowMesh = new THREE.InstancedMesh(snowGeo, snowMat, snowCount);
  snowMesh.frustumCulled = false;
  const snowData: AnimatedWorldHandles['snowData'] = [];
  for (let i = 0; i < snowCount; i++) {
    const item = {
      x: (Math.random() - 0.5) * 68,
      y: Math.random() * 24,
      z: (Math.random() - 0.5) * 68,
      speed: 1.4 + Math.random() * 1.5,
      drift: Math.random() * Math.PI * 2,
      size: 0.6 + Math.random() * 0.9,
    };
    snowData.push(item);
    dummy.position.set(item.x, item.y, item.z);
    dummy.scale.setScalar(item.size);
    dummy.updateMatrix();
    snowMesh.setMatrixAt(i, dummy.matrix);
  }
  snowMesh.instanceMatrix.needsUpdate = true;
  worldRoot.add(snowMesh);

  // 9. Starfield & Moon for atmospheric winter sky
  const starCount = 280;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.42;
    const r = 118;
    starPos[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
    starPos[i * 3 + 1] = Math.sin(phi) * r + 14;
    starPos[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const skyStars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: 0xeef4ff, size: 0.72, transparent: true, opacity: 0.85, depthWrite: false }),
  );
  worldRoot.add(skyStars);

  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(4.2, 18, 16),
    new THREE.MeshBasicMaterial({ color: 0xfff3d8, fog: false }),
  );
  moonMesh.position.set(-48, 46, -86);
  worldRoot.add(moonMesh);

  return {
    fireFlames,
    fireLight,
    starTopper,
    treeOrnamentsGlow,
    fairySprites,
    smokeParticles,
    emberPoints,
    emberPositions,
    snowMesh,
    snowData,
    skyStars,
    moonMesh,
    pineColliders,
    dispose() {
      const sharedMats = new Set<THREE.Material>(mats.materials);
      const localMats = new Set<THREE.Material>();
      worldRoot.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) {
          mesh.geometry.dispose();
        }
        const rawMat = (obj as THREE.Mesh | THREE.Sprite | THREE.Points).material;
        if (!rawMat) return;
        const list = Array.isArray(rawMat) ? rawMat : [rawMat];
        for (const m of list) {
          if (!sharedMats.has(m)) {
            localMats.add(m);
          }
        }
      });
      for (const m of localMats) {
        m.dispose();
      }
      scene.remove(worldRoot);
    },
  };
}
