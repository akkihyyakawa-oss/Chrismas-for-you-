import * as THREE from 'three';
import type { PoseState } from './types';

export interface CharacterOptions {
  name?: string;
  coatColor: string;
  scarfColor: string;
  hatColor?: string;
  pantsColor?: string;
  skinColor?: string;
  hairColor?: string;
  isFemale?: boolean;
  showBeanie?: boolean;
  showNameTag?: boolean;
  contactShadowTex: THREE.Texture;
}

export interface CharacterRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftShin: THREE.Group;
  rightShin: THREE.Group;
  scarfTail: THREE.Mesh;
  cupProp: THREE.Group;
  contactShadow: THREE.Mesh;
  nameTag: THREE.Sprite | null;
  setPose: (pose: PoseState, time: number, moveSpeed?: number) => void;
  setColors: (coatColor: string, scarfColor: string, hatColor?: string, pantsColor?: string) => void;
  dispose: () => void;
}

function makeNameSprite(text: string, accent: string): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'rgba(13, 21, 36, 0.78)';
  const w = Math.min(230, Math.max(92, text.length * 16 + 40));
  const x = (256 - w) / 2;
  ctx.beginPath();
  ctx.roundRect(x, 12, w, 40, 20);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = '#f8f2e8';
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 33);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.5, 0.375, 1);
  sprite.position.set(0, 2.02, 0);
  return sprite;
}

export function createCharacterRig(opts: CharacterOptions): CharacterRig {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackG = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackM = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const isFemale = Boolean(opts.isFemale);
  const scaleH = isFemale ? 0.96 : 1.0;

  const coatMat = trackM(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(opts.coatColor),
      roughness: 0.84,
      metalness: 0.04,
    }),
  );
  const scarfMat = trackM(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(opts.scarfColor),
      roughness: 0.92,
      metalness: 0.02,
    }),
  );
  const hatMat = trackM(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(opts.hatColor || '#262028'),
      roughness: 0.92,
      metalness: 0.02,
    }),
  );
  const pantsMat = trackM(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(opts.pantsColor || '#232830'),
      roughness: 0.86,
      metalness: 0.03,
    }),
  );
  const skinMat = trackM(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(opts.skinColor || (isFemale ? '#eabfa5' : '#dfb092')),
      roughness: 0.62,
      metalness: 0.02,
    }),
  );
  const blushMat = trackM(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#d9847c'),
      roughness: 0.72,
      metalness: 0.0,
      transparent: true,
      opacity: 0.35,
    }),
  );
  const hairMat = trackM(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(opts.hairColor || (isFemale ? '#2d1c16' : '#2b2019')),
      roughness: 0.68,
      metalness: 0.08,
    }),
  );
  const bootMat = trackM(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#2b1e16'),
      roughness: 0.44,
      metalness: 0.14,
    }),
  );
  const furTrimMat = trackM(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#e6dfd4'),
      roughness: 0.96,
      metalness: 0.0,
    }),
  );
  const buttonMat = trackM(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#d4a65a'),
      roughness: 0.28,
      metalness: 0.85,
    }),
  );
  const eyeMat = trackM(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#181414'),
      roughness: 0.18,
      metalness: 0.1,
    }),
  );
  const lipMat = trackM(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(isFemale ? '#b56162' : '#a86b64'),
      roughness: 0.48,
      metalness: 0.0,
    }),
  );

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.scale.setScalar(scaleH);
  root.add(bodyPivot);

  // Soft contact shadow disc on ground
  const contactShadowMat = trackM(
    new THREE.MeshBasicMaterial({
      map: opts.contactShadowTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  const contactShadow = new THREE.Mesh(trackG(new THREE.CircleGeometry(0.46, 20)), contactShadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.02;
  root.add(contactShadow);

  // --- Sculpted Wool Overcoat Torso (LatheGeometry silhouette — realistic waist & flared coat hem) ---
  const coatProfile = isFemale
    ? [
        new THREE.Vector2(0.01, -0.26),
        new THREE.Vector2(0.245, -0.24),
        new THREE.Vector2(0.215, -0.05),
        new THREE.Vector2(0.165, 0.12),
        new THREE.Vector2(0.145, 0.24),
        new THREE.Vector2(0.185, 0.42),
        new THREE.Vector2(0.165, 0.5),
        new THREE.Vector2(0.065, 0.54),
      ]
    : [
        new THREE.Vector2(0.01, -0.24),
        new THREE.Vector2(0.23, -0.22),
        new THREE.Vector2(0.21, -0.02),
        new THREE.Vector2(0.195, 0.18),
        new THREE.Vector2(0.225, 0.42),
        new THREE.Vector2(0.195, 0.51),
        new THREE.Vector2(0.075, 0.55),
      ];
  const torsoMesh = new THREE.Mesh(trackG(new THREE.LatheGeometry(coatProfile, 18)), coatMat);
  torsoMesh.position.y = 0.88;
  torsoMesh.scale.set(1.06, 1, 0.72);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  bodyPivot.add(torsoMesh);

  // Belt around waist
  const belt = new THREE.Mesh(
    trackG(new THREE.CylinderGeometry(isFemale ? 0.16 : 0.192, isFemale ? 0.168 : 0.196, 0.048, 16)),
    bootMat,
  );
  belt.scale.set(1.06, 1, 0.73);
  belt.position.y = 1.03;
  bodyPivot.add(belt);
  const buckle = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.055, 0.042, 0.02)), buttonMat);
  buckle.position.set(0, 1.03, isFemale ? 0.125 : 0.145);
  bodyPivot.add(buckle);

  // Brass double-breasted coat buttons
  const buttonGeo = trackG(new THREE.SphereGeometry(0.013, 8, 8));
  for (let i = 0; i < 3; i++) {
    const by = 1.11 + i * 0.085;
    for (const side of [-0.045, 0.045]) {
      const btn = new THREE.Mesh(buttonGeo, buttonMat);
      btn.position.set(side, by, isFemale ? 0.125 : 0.145);
      bodyPivot.add(btn);
    }
  }

  // Soft shearling fur hem trim on female coat
  if (isFemale) {
    const hemTrim = new THREE.Mesh(trackG(new THREE.TorusGeometry(0.235, 0.026, 8, 20)), furTrimMat);
    hemTrim.rotation.x = Math.PI / 2;
    hemTrim.scale.set(1.04, 0.72, 1);
    hemTrim.position.y = 0.64;
    bodyPivot.add(hemTrim);
  }

  // Scarf wrap + fluttering tail
  const scarfWrap = new THREE.Mesh(trackG(new THREE.TorusGeometry(0.115, 0.042, 10, 18)), scarfMat);
  scarfWrap.rotation.x = Math.PI / 2 + 0.08;
  scarfWrap.position.y = 1.41;
  scarfWrap.castShadow = true;
  bodyPivot.add(scarfWrap);

  const scarfTailGeo = trackG(new THREE.BoxGeometry(0.09, 0.34, 0.028));
  scarfTailGeo.translate(0, -0.17, 0);
  const scarfTail = new THREE.Mesh(scarfTailGeo, scarfMat);
  scarfTail.position.set(0.075, 1.39, 0.115);
  scarfTail.rotation.set(0.12, 0.1, -0.12);
  scarfTail.castShadow = true;
  bodyPivot.add(scarfTail);

  // --- Head & Realistic Face ---
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.45, 0);
  bodyPivot.add(headPivot);

  const neck = new THREE.Mesh(trackG(new THREE.CylinderGeometry(0.052, 0.06, 0.11, 12)), skinMat);
  neck.position.y = 0.01;
  headPivot.add(neck);

  const head = new THREE.Mesh(trackG(new THREE.SphereGeometry(0.115, 18, 16)), skinMat);
  head.scale.set(0.92, 1.08, 0.98);
  head.position.y = 0.145;
  head.castShadow = true;
  headPivot.add(head);

  // Ears
  const earGeo = trackG(new THREE.SphereGeometry(0.022, 8, 8));
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.position.set(-0.102, 0.14, -0.005);
  const earR = earL.clone();
  earR.position.x = 0.102;
  headPivot.add(earL, earR);

  // Nose bridge
  const nose = new THREE.Mesh(trackG(new THREE.ConeGeometry(0.018, 0.045, 8)), skinMat);
  nose.rotation.x = Math.PI * 0.48;
  nose.position.set(0, 0.135, 0.112);
  headPivot.add(nose);

  // Eyes & brows
  const eyeGeo = trackG(new THREE.SphereGeometry(0.013, 8, 8));
  const browGeo = trackG(new THREE.BoxGeometry(0.032, 0.008, 0.01));
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(sx * 0.038, 0.162, 0.098);
    headPivot.add(eye);

    const brow = new THREE.Mesh(browGeo, hairMat);
    brow.position.set(sx * 0.038, 0.184, 0.1);
    brow.rotation.z = sx * -0.08;
    headPivot.add(brow);

    const cheek = new THREE.Mesh(trackG(new THREE.CircleGeometry(0.02, 8)), blushMat);
    cheek.position.set(sx * 0.058, 0.125, 0.093);
    cheek.rotation.y = sx * 0.36;
    headPivot.add(cheek);
  }

  // Gentle smile / lips
  const mouth = new THREE.Mesh(trackG(new THREE.TorusGeometry(0.02, 0.0055, 6, 12, Math.PI)), lipMat);
  mouth.rotation.x = Math.PI * 0.9;
  mouth.position.set(0, 0.105, 0.101);
  headPivot.add(mouth);

  // Hair sculpted per gender
  if (isFemale) {
    // Warm flowing winter hair for Maya
    const crown = new THREE.Mesh(trackG(new THREE.SphereGeometry(0.122, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.62)), hairMat);
    crown.scale.set(0.95, 1.08, 1.02);
    crown.position.set(0, 0.155, -0.01);
    crown.castShadow = true;
    headPivot.add(crown);

    const backHair = new THREE.Mesh(trackG(new THREE.CylinderGeometry(0.105, 0.132, 0.32, 14)), hairMat);
    backHair.scale.set(0.98, 1, 0.58);
    backHair.position.set(0, 0.03, -0.068);
    backHair.castShadow = true;
    headPivot.add(backHair);

    for (const sx of [-1, 1]) {
      const sideLock = new THREE.Mesh(trackG(new THREE.CapsuleGeometry(0.028, 0.17, 6, 8)), hairMat);
      sideLock.position.set(sx * 0.092, 0.075, 0.02);
      sideLock.rotation.z = sx * -0.12;
      headPivot.add(sideLock);
    }

    // Soft cream knit beret/beanie rim accent
    const headband = new THREE.Mesh(trackG(new THREE.TorusGeometry(0.112, 0.022, 8, 18)), furTrimMat);
    headband.rotation.x = Math.PI / 2 - 0.18;
    headband.position.set(0, 0.21, -0.004);
    headPivot.add(headband);
  } else {
    const hairCap = new THREE.Mesh(trackG(new THREE.SphereGeometry(0.118, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58)), hairMat);
    hairCap.scale.set(0.95, 1.05, 1.02);
    hairCap.position.set(0, 0.158, -0.01);
    headPivot.add(hairCap);
  }

  if (opts.showBeanie !== false && !isFemale) {
    const beanie = new THREE.Mesh(trackG(new THREE.SphereGeometry(0.124, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)), hatMat);
    beanie.scale.set(0.96, 1.06, 1.0);
    beanie.position.set(0, 0.18, -0.005);
    beanie.castShadow = true;
    headPivot.add(beanie);

    const cuff = new THREE.Mesh(trackG(new THREE.TorusGeometry(0.118, 0.025, 8, 18)), hatMat);
    cuff.rotation.x = Math.PI / 2 - 0.12;
    cuff.position.set(0, 0.2, -0.005);
    headPivot.add(cuff);

    const pom = new THREE.Mesh(trackG(new THREE.SphereGeometry(0.032, 10, 10)), furTrimMat);
    pom.position.set(0, 0.315, -0.015);
    headPivot.add(pom);
  }

  // --- Articulated Arms ---
  const shoulderX = isFemale ? 0.21 : 0.24;
  const makeArm = (sx: number) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(sx * shoulderX, 1.32, 0);
    const upper = new THREE.Mesh(trackG(new THREE.CapsuleGeometry(0.048, 0.21, 6, 10)), coatMat);
    upper.position.y = -0.14;
    upper.castShadow = true;
    armPivot.add(upper);

    const forearmPivot = new THREE.Group();
    forearmPivot.position.set(0, -0.27, 0);
    armPivot.add(forearmPivot);

    const lower = new THREE.Mesh(trackG(new THREE.CapsuleGeometry(0.042, 0.19, 6, 10)), coatMat);
    lower.position.y = -0.12;
    lower.castShadow = true;
    forearmPivot.add(lower);

    const cuff = new THREE.Mesh(trackG(new THREE.CylinderGeometry(0.048, 0.046, 0.04, 10)), furTrimMat);
    cuff.position.y = -0.22;
    forearmPivot.add(cuff);

    const hand = new THREE.Mesh(trackG(new THREE.SphereGeometry(0.038, 10, 10)), skinMat);
    hand.scale.set(0.95, 1.15, 0.72);
    hand.position.y = -0.265;
    forearmPivot.add(hand);

    bodyPivot.add(armPivot);
    return { armPivot, forearmPivot };
  };

  const leftA = makeArm(-1);
  const rightA = makeArm(1);

  // Hot cocoa mug prop attached to right hand (visible during drink/eat)
  const cupProp = new THREE.Group();
  const mugBody = new THREE.Mesh(
    trackG(new THREE.CylinderGeometry(0.04, 0.034, 0.088, 12)),
    trackM(new THREE.MeshStandardMaterial({ color: 0xf4eee4, roughness: 0.25, metalness: 0.08 })),
  );
  const mugCocoa = new THREE.Mesh(
    trackG(new THREE.CircleGeometry(0.036, 12)),
    trackM(new THREE.MeshStandardMaterial({ color: 0x3b2214, roughness: 0.3 })),
  );
  mugCocoa.rotation.x = -Math.PI / 2;
  mugCocoa.position.y = 0.039;
  cupProp.add(mugBody, mugCocoa);
  cupProp.position.set(0, -0.28, 0.04);
  cupProp.visible = false;
  rightA.forearmPivot.add(cupProp);

  // --- Articulated Legs & Winter Boots ---
  const hipX = isFemale ? 0.092 : 0.102;
  const makeLeg = (sx: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(sx * hipX, 0.76, 0);

    const thigh = new THREE.Mesh(trackG(new THREE.CapsuleGeometry(0.064, 0.28, 6, 10)), pantsMat);
    thigh.position.y = -0.19;
    thigh.castShadow = true;
    legPivot.add(thigh);

    const shinPivot = new THREE.Group();
    shinPivot.position.set(0, -0.37, 0);
    legPivot.add(shinPivot);

    const calf = new THREE.Mesh(trackG(new THREE.CapsuleGeometry(0.054, 0.24, 6, 10)), pantsMat);
    calf.position.y = -0.15;
    calf.castShadow = true;
    shinPivot.add(calf);

    const bootShaft = new THREE.Mesh(trackG(new THREE.CylinderGeometry(0.064, 0.06, 0.14, 12)), bootMat);
    bootShaft.position.y = -0.31;
    bootShaft.castShadow = true;
    shinPivot.add(bootShaft);

    const bootTrim = new THREE.Mesh(trackG(new THREE.TorusGeometry(0.064, 0.015, 6, 12)), furTrimMat);
    bootTrim.rotation.x = Math.PI / 2;
    bootTrim.position.y = -0.245;
    shinPivot.add(bootTrim);

    const bootFoot = new THREE.Mesh(trackG(new THREE.BoxGeometry(0.105, 0.068, 0.21)), bootMat);
    bootFoot.position.set(0, -0.358, 0.048);
    bootFoot.castShadow = true;
    shinPivot.add(bootFoot);

    bodyPivot.add(legPivot);
    return { legPivot, shinPivot };
  };

  const leftL = makeLeg(-1);
  const rightL = makeLeg(1);

  let nameTag: THREE.Sprite | null = null;
  if (opts.showNameTag && opts.name) {
    const tag = makeNameSprite(opts.name, opts.coatColor);
    textures.push((tag.material as THREE.SpriteMaterial).map!);
    materials.push(tag.material);
    nameTag = tag;
    root.add(tag);
  }

  // Floating glowing heart sprite shown briefly during 'heart' emote
  const heartCanvas = document.createElement('canvas');
  heartCanvas.width = 64;
  heartCanvas.height = 64;
  const hctx = heartCanvas.getContext('2d');
  if (hctx) {
    hctx.fillStyle = '#e85d75';
    hctx.beginPath();
    hctx.moveTo(32, 52);
    hctx.bezierCurveTo(10, 36, 8, 16, 22, 16);
    hctx.bezierCurveTo(28, 16, 32, 22, 32, 22);
    hctx.bezierCurveTo(32, 22, 36, 16, 42, 16);
    hctx.bezierCurveTo(56, 16, 54, 36, 32, 52);
    hctx.fill();
    hctx.strokeStyle = '#ffd9df';
    hctx.lineWidth = 2.5;
    hctx.stroke();
  }
  const heartTex = new THREE.CanvasTexture(heartCanvas);
  const heartMat = new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthWrite: false });
  const heartSprite = new THREE.Sprite(heartMat);
  heartSprite.scale.set(0.45, 0.45, 1);
  heartSprite.position.set(0, 2.05, 0);
  heartSprite.visible = false;
  textures.push(heartTex);
  materials.push(heartMat);
  root.add(heartSprite);

  let currentPose: PoseState = 'idle';

  const setPose = (pose: PoseState, time: number, moveSpeed = 0) => {
    currentPose = pose;
    cupProp.visible = pose === 'drink' || pose === 'eat';
    heartSprite.visible = pose === 'heart';

    // Reset baseline transforms cleanly
    bodyPivot.rotation.set(0, 0, 0);
    bodyPivot.position.set(0, 0, 0);
    contactShadow.visible = pose !== 'sleep';
    headPivot.rotation.set(0, 0, 0);
    leftA.armPivot.rotation.set(0, 0, 0.08);
    rightA.armPivot.rotation.set(0, 0, -0.08);
    leftA.forearmPivot.rotation.set(-0.1, 0, 0);
    rightA.forearmPivot.rotation.set(-0.1, 0, 0);
    leftL.legPivot.rotation.set(0, 0, 0);
    rightL.legPivot.rotation.set(0, 0, 0);
    leftL.shinPivot.rotation.set(0, 0, 0);
    rightL.shinPivot.rotation.set(0, 0, 0);

    // Subtle scarf sway in winter breeze
    scarfTail.rotation.x = 0.12 + Math.sin(time * 2.2) * 0.07 + moveSpeed * 0.08;
    scarfTail.rotation.z = -0.12 + Math.cos(time * 1.7) * 0.05;

    if (pose === 'idle') {
      const breath = Math.sin(time * 2.1);
      bodyPivot.position.y = breath * 0.008;
      headPivot.rotation.y = Math.sin(time * 0.7) * 0.1;
      headPivot.rotation.x = Math.sin(time * 0.5) * 0.03;
      leftA.armPivot.rotation.x = breath * 0.025;
      rightA.armPivot.rotation.x = -breath * 0.025;
    } else if (pose === 'walk' || pose === 'run') {
      const freq = pose === 'run' ? 10.5 : 6.8;
      const amp = pose === 'run' ? 0.65 : 0.44;
      const phase = time * freq;
      const s = Math.sin(phase);
      const c = Math.cos(phase);

      leftL.legPivot.rotation.x = s * amp;
      rightL.legPivot.rotation.x = -s * amp;
      leftL.shinPivot.rotation.x = Math.max(0, -c) * amp * 0.9;
      rightL.shinPivot.rotation.x = Math.max(0, c) * amp * 0.9;

      leftA.armPivot.rotation.x = -s * amp * 0.68;
      rightA.armPivot.rotation.x = s * amp * 0.68;
      leftA.forearmPivot.rotation.x = -0.25 - Math.max(0, -s) * 0.35;
      rightA.forearmPivot.rotation.x = -0.25 - Math.max(0, s) * 0.35;

      bodyPivot.position.y = Math.abs(c) * (pose === 'run' ? 0.055 : 0.028);
      bodyPivot.rotation.x = pose === 'run' ? 0.09 : 0.03;
      bodyPivot.rotation.z = s * 0.025;
    } else if (pose === 'sit') {
      bodyPivot.position.y = -0.32;
      leftL.legPivot.rotation.x = -1.42;
      rightL.legPivot.rotation.x = -1.42;
      leftL.shinPivot.rotation.x = 1.38;
      rightL.shinPivot.rotation.x = 1.38;
      leftA.armPivot.rotation.x = -0.45;
      rightA.armPivot.rotation.x = -0.45;
      leftA.forearmPivot.rotation.x = -0.55;
      rightA.forearmPivot.rotation.x = -0.55;
      headPivot.rotation.y = Math.sin(time * 0.6) * 0.14;
    } else if (pose === 'drink' || pose === 'eat') {
      // Properly seated at the café / bistro / home dining chair with ordered meal or cup
      const sip = Math.max(0, Math.sin(time * (pose === 'drink' ? 1.8 : 2.6)));
      bodyPivot.position.y = -0.32;
      leftL.legPivot.rotation.x = -1.42;
      rightL.legPivot.rotation.x = -1.42;
      leftL.shinPivot.rotation.x = 1.38;
      rightL.shinPivot.rotation.x = 1.38;
      leftA.armPivot.rotation.x = -0.5;
      leftA.forearmPivot.rotation.x = -0.6;
      rightA.armPivot.rotation.x = -0.88 - sip * 0.42;
      rightA.armPivot.rotation.z = -0.18;
      rightA.forearmPivot.rotation.x = -1.05 - sip * 0.24;
      headPivot.rotation.x = 0.1 - sip * 0.16;
      headPivot.rotation.y = Math.sin(time * 0.7) * 0.12;
    } else if (pose === 'wave') {
      rightA.armPivot.rotation.z = -2.45 + Math.sin(time * 8.2) * 0.26;
      rightA.armPivot.rotation.x = -0.15;
      rightA.forearmPivot.rotation.z = -0.35 + Math.sin(time * 8.2) * 0.18;
      headPivot.rotation.z = -0.06;
      headPivot.rotation.y = Math.sin(time * 1.4) * 0.08;
    } else if (pose === 'cheer') {
      const bounce = Math.abs(Math.sin(time * 6.5));
      bodyPivot.position.y = bounce * 0.09;
      leftA.armPivot.rotation.z = 2.6 + Math.sin(time * 9.0) * 0.18;
      rightA.armPivot.rotation.z = -2.6 - Math.sin(time * 9.0) * 0.18;
      leftA.forearmPivot.rotation.z = 0.22;
      rightA.forearmPivot.rotation.z = -0.22;
      headPivot.rotation.x = -0.14;
      leftL.shinPivot.rotation.x = bounce * 0.15;
      rightL.shinPivot.rotation.x = bounce * 0.15;
    } else if (pose === 'dance') {
      const sway = Math.sin(time * 5.2);
      const bob = Math.abs(Math.sin(time * 10.4));
      bodyPivot.position.y = bob * 0.05;
      bodyPivot.rotation.z = sway * 0.12;
      bodyPivot.rotation.y = sway * 0.28;
      leftA.armPivot.rotation.x = -0.6 + sway * 0.55;
      leftA.armPivot.rotation.z = 0.55 + sway * 0.25;
      rightA.armPivot.rotation.x = -0.6 - sway * 0.55;
      rightA.armPivot.rotation.z = -0.55 + sway * 0.25;
      leftA.forearmPivot.rotation.x = -0.75;
      rightA.forearmPivot.rotation.x = -0.75;
      leftL.legPivot.rotation.x = sway * 0.2;
      rightL.legPivot.rotation.x = -sway * 0.2;
      headPivot.rotation.z = -sway * 0.1;
    } else if (pose === 'heart') {
      const pulse = Math.sin(time * 4.5);
      bodyPivot.position.y = Math.max(0, pulse) * 0.025;
      leftA.armPivot.rotation.x = -0.95;
      leftA.armPivot.rotation.z = -0.35;
      leftA.forearmPivot.rotation.x = -0.75;
      rightA.armPivot.rotation.x = -0.95;
      rightA.armPivot.rotation.z = 0.35;
      rightA.forearmPivot.rotation.x = -0.75;
      headPivot.rotation.z = 0.09;
      headPivot.rotation.x = -0.05;
      heartSprite.position.y = 2.02 + Math.sin(time * 4.0) * 0.14;
      heartSprite.scale.setScalar(0.42 + Math.sin(time * 6.0) * 0.06);
    } else if (pose === 'spin') {
      bodyPivot.rotation.y = time * 6.4;
      bodyPivot.position.y = Math.abs(Math.sin(time * 6.4)) * 0.06;
      leftA.armPivot.rotation.z = 1.25;
      rightA.armPivot.rotation.z = -1.25;
      leftA.forearmPivot.rotation.x = -0.15;
      rightA.forearmPivot.rotation.x = -0.15;
      headPivot.rotation.x = -0.08;
    } else if (pose === 'sleep') {
      // Lying horizontally along bed length (head towards north pillows)
      bodyPivot.rotation.x = -Math.PI / 2;
      bodyPivot.position.set(0, 0.2, 0.72);
      const breath = Math.sin(time * 1.3);
      leftA.armPivot.rotation.x = -0.12 + breath * 0.02;
      rightA.armPivot.rotation.x = -0.12 + breath * 0.02;
      headPivot.rotation.y = 0.22;
    }
    void currentPose;
  };

  setPose('idle', 0);

  return {
    root,
    bodyPivot,
    headPivot,
    leftArm: leftA.armPivot,
    rightArm: rightA.armPivot,
    leftForearm: leftA.forearmPivot,
    rightForearm: rightA.forearmPivot,
    leftLeg: leftL.legPivot,
    rightLeg: rightL.legPivot,
    leftShin: leftL.shinPivot,
    rightShin: rightL.shinPivot,
    scarfTail,
    cupProp,
    contactShadow,
    nameTag,
    setPose,
    setColors(coatColor, scarfColor, hatColor, pantsColor) {
      coatMat.color.set(coatColor);
      scarfMat.color.set(scarfColor);
      if (hatColor) hatMat.color.set(hatColor);
      if (pantsColor) pantsMat.color.set(pantsColor);
    },
    dispose() {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      for (const t of textures) t.dispose();
    },
  };
}
