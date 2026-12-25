import * as THREE from 'three';

function hash2D(x: number, y: number, seed = 1): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX: number,
  repeatY: number,
  maxAniso: number,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

export interface MaterialLibrary {
  textures: THREE.Texture[];
  materials: THREE.Material[];
  snowGround: THREE.MeshStandardMaterial;
  snowRoof: THREE.MeshStandardMaterial;
  asphalt: THREE.MeshStandardMaterial;
  plazaStone: THREE.MeshStandardMaterial;
  brickWall: THREE.MeshStandardMaterial;
  plasterWarm: THREE.MeshStandardMaterial;
  woodExterior: THREE.MeshStandardMaterial;
  woodFloor: THREE.MeshStandardMaterial;
  woodDark: THREE.MeshStandardMaterial;
  woodLight: THREE.MeshStandardMaterial;
  stoneWall: THREE.MeshStandardMaterial;
  roofSlate: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshStandardMaterial;
  windowWarmLit: THREE.MeshStandardMaterial;
  windowCoolView: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  ironDark: THREE.MeshStandardMaterial;
  goldOrnament: THREE.MeshStandardMaterial;
  pineFoliage: THREE.MeshStandardMaterial;
  pineBark: THREE.MeshStandardMaterial;
  rock: THREE.MeshStandardMaterial;
  rugBurgundy: THREE.MeshStandardMaterial;
  rugCream: THREE.MeshStandardMaterial;
  duvetCream: THREE.MeshStandardMaterial;
  tableclothRed: THREE.MeshStandardMaterial;
  lampGlow: THREE.MeshBasicMaterial;
  contactShadowTex: THREE.CanvasTexture;
  softGlowTex: THREE.CanvasTexture;
  smokeTex: THREE.CanvasTexture;
  makeSignMaterial: (title: string, subtitle: string, bg: string, fg: string) => THREE.MeshStandardMaterial;
  makeChalkboardMaterial: (heading: string, lines: Array<[string, string]>) => THREE.MeshStandardMaterial;
  makePaintingMaterial: (variant: 'peaks' | 'cabin' | 'pines') => THREE.MeshStandardMaterial;
  makeRoomPlaqueMaterial: (label: string) => THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createMaterialLibrary(renderer: THREE.WebGLRenderer): MaterialLibrary {
  const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];

  const trackTex = (t: THREE.CanvasTexture) => {
    textures.push(t);
    return t;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // 1. Snow albedo + bump + micro-crystal roughness (256x256 lightweight)
  const [snowC, sctx] = makeCanvas(256, 256);
  const [snowB, sbctx] = makeCanvas(256, 256);
  const [snowR, srctx] = makeCanvas(256, 256);
  sctx.fillStyle = '#d7e2f0';
  sctx.fillRect(0, 0, 256, 256);
  sbctx.fillStyle = '#808080';
  sbctx.fillRect(0, 0, 256, 256);
  srctx.fillStyle = '#e8e8e8';
  srctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 700; i++) {
    const x = hash2D(i, 1, 3) * 256;
    const y = hash2D(i, 2, 3) * 256;
    const rx = 10 + hash2D(i, 3, 3) * 26;
    const ry = 6 + hash2D(i, 4, 3) * 14;
    const bright = hash2D(i, 5, 3) > 0.48;
    sctx.fillStyle = bright ? 'rgba(248, 252, 255, 0.14)' : 'rgba(168, 189, 218, 0.13)';
    sctx.beginPath();
    sctx.ellipse(x, y, rx, ry, 0.25, 0, Math.PI * 2);
    sctx.fill();

    sbctx.fillStyle = bright ? 'rgba(220, 220, 220, 0.14)' : 'rgba(55, 55, 55, 0.14)';
    sbctx.beginPath();
    sbctx.ellipse(x, y, rx, ry, 0.25, 0, Math.PI * 2);
    sbctx.fill();
  }
  // Micro-crystal glint specks (bright albedo + glossy low roughness)
  for (let i = 0; i < 1200; i++) {
    const x = hash2D(i, 6, 9) * 256;
    const y = hash2D(i, 7, 9) * 256;
    const gl = hash2D(i, 8, 9);
    sctx.fillStyle = gl > 0.7 ? 'rgba(255,255,255,0.68)' : 'rgba(232,240,252,0.38)';
    sctx.fillRect(x, y, 1.5, 1.5);
    if (gl > 0.78) {
      srctx.fillStyle = '#383838';
      srctx.fillRect(x, y, 2, 2);
    }
  }
  const snowMap = trackTex(configureTexture(snowC, true, 16, 16, maxAniso));
  const snowBump = trackTex(configureTexture(snowB, false, 16, 16, maxAniso));
  const snowRough = trackTex(configureTexture(snowR, false, 16, 16, maxAniso));

  // 2. Detailed winter brick wall (512x512 albedo + bump + roughness)
  const [brickC, bctx] = makeCanvas(512, 512);
  const [brickB, bbctx] = makeCanvas(512, 512);
  const [brickR, brctx] = makeCanvas(512, 512);
  bctx.fillStyle = '#6c6662';
  bctx.fillRect(0, 0, 512, 512);
  bbctx.fillStyle = '#282828';
  bbctx.fillRect(0, 0, 512, 512);
  brctx.fillStyle = '#f2f2f2'; // matte mortar
  brctx.fillRect(0, 0, 512, 512);

  const brickH = 32;
  const brickW = 72;
  for (let row = 0; row < 16; row++) {
    const y = row * brickH;
    const offset = row % 2 === 0 ? 0 : brickW / 2;
    for (let col = -1; col < 9; col++) {
      const x = col * brickW + offset;
      const v = hash2D(col + 14, row + 10, 7);
      const soot = hash2D(col + 3, row + 21, 13) > 0.8 ? -22 : 0;
      const r = Math.min(255, Math.max(45, Math.floor(118 + v * 48 + soot)));
      const g = Math.min(255, Math.max(28, Math.floor(58 + v * 28 + soot * 0.6)));
      const b = Math.min(255, Math.max(24, Math.floor(44 + v * 22 + soot * 0.5)));
      bctx.fillStyle = `rgb(${r},${g},${b})`;
      bctx.fillRect(x + 3, y + 3, brickW - 6, brickH - 6);

      // Subtle brick edge highlight + clay pitting
      bctx.fillStyle = 'rgba(255,220,196,0.12)';
      bctx.fillRect(x + 3, y + 3, brickW - 6, 3);
      for (let p = 0; p < 10; p++) {
        const px = x + 4 + hash2D(col * 17 + p, row, 29) * (brickW - 10);
        const py = y + 4 + hash2D(row * 19 + p, col, 31) * (brickH - 8);
        bctx.fillStyle = p % 2 === 0 ? 'rgba(30,15,12,0.16)' : 'rgba(235,205,185,0.1)';
        bctx.fillRect(px, py, 3, 2);
      }
      // Subtle frost dusting on mortar top edge
      if (v > 0.68) {
        bctx.fillStyle = 'rgba(225,235,248,0.28)';
        bctx.fillRect(x + 4, y + 2, brickW - 8, 2);
      }

      const bv = Math.floor(165 + v * 65);
      bbctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bbctx.fillRect(x + 3, y + 3, brickW - 6, brickH - 6);

      const rv = Math.floor(185 + (1 - v) * 38);
      brctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      brctx.fillRect(x + 3, y + 3, brickW - 6, brickH - 6);
    }
  }
  const brickMap = trackTex(configureTexture(brickC, true, 2.5, 1.4, maxAniso));
  const brickBump = trackTex(configureTexture(brickB, false, 2.5, 1.4, maxAniso));
  const brickRough = trackTex(configureTexture(brickR, false, 2.5, 1.4, maxAniso));

  // 3. Detailed wood planks with knots, butt joints & roughness map
  const makeWoodTriplet = (
    baseR: number,
    baseG: number,
    baseB: number,
    rx: number,
    ry: number,
    seed: number,
    roughBase: number,
  ) => {
    const [wc, wctx] = makeCanvas(512, 256);
    const [wb, wbctx] = makeCanvas(512, 256);
    const [wr, wrctx] = makeCanvas(512, 256);

    wctx.fillStyle = `rgb(${Math.max(0, baseR - 36)},${Math.max(0, baseG - 30)},${Math.max(0, baseB - 24)})`;
    wctx.fillRect(0, 0, 512, 256);
    wbctx.fillStyle = '#242424';
    wbctx.fillRect(0, 0, 512, 256);
    wrctx.fillStyle = '#e8e8e8';
    wrctx.fillRect(0, 0, 512, 256);

    const plankCount = 8;
    const ph = 256 / plankCount;
    for (let i = 0; i < plankCount; i++) {
      const tone = (hash2D(i, 1, seed) - 0.5) * 34;
      const r = Math.min(255, Math.max(0, Math.round(baseR + tone)));
      const g = Math.min(255, Math.max(0, Math.round(baseG + tone * 0.85)));
      const b = Math.min(255, Math.max(0, Math.round(baseB + tone * 0.72)));
      wctx.fillStyle = `rgb(${r},${g},${b})`;
      wctx.fillRect(0, i * ph + 1.5, 512, ph - 3);

      const bv = Math.round(165 + tone * 0.9);
      wbctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      wbctx.fillRect(0, i * ph + 1.5, 512, ph - 3);

      const rv = Math.min(245, Math.max(60, Math.round(roughBase + (hash2D(i, 4, seed) - 0.5) * 42)));
      wrctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      wrctx.fillRect(0, i * ph + 1.5, 512, ph - 3);

      // Butt-joint vertical seam staggered per row
      const seamX = Math.floor(hash2D(i, 9, seed) * 380 + 66);
      wctx.fillStyle = 'rgba(20,12,8,0.68)';
      wctx.fillRect(seamX, i * ph + 1, 2.5, ph - 2);
      wbctx.fillStyle = '#202020';
      wbctx.fillRect(seamX, i * ph + 1, 2.5, ph - 2);

      // Wood grain fibers
      for (let k = 0; k < 24; k++) {
        const gy = i * ph + 2 + hash2D(i, k, seed + 2) * (ph - 4);
        wctx.strokeStyle = k % 2 === 0 ? 'rgba(28,16,8,0.16)' : 'rgba(255,226,192,0.09)';
        wctx.lineWidth = k % 5 === 0 ? 1.5 : 1;
        wctx.beginPath();
        wctx.moveTo(0, gy);
        wctx.bezierCurveTo(170, gy + (hash2D(k, i, seed) - 0.5) * 5, 340, gy + (hash2D(i, k, seed + 5) - 0.5) * 5, 512, gy);
        wctx.stroke();
      }
      // Occasional wood knot
      if (hash2D(i, 12, seed) > 0.45) {
        const kx = hash2D(i, 15, seed) * 440 + 36;
        const ky = i * ph + ph * (0.35 + hash2D(i, 16, seed) * 0.3);
        wctx.fillStyle = 'rgba(34,20,10,0.42)';
        wctx.beginPath();
        wctx.ellipse(kx, ky, 9, 4.5, 0, 0, Math.PI * 2);
        wctx.fill();
        wctx.strokeStyle = 'rgba(34,20,10,0.22)';
        wctx.beginPath();
        wctx.ellipse(kx, ky, 15, 7, 0, 0, Math.PI * 2);
        wctx.stroke();
      }
    }

    return {
      map: trackTex(configureTexture(wc, true, rx, ry, maxAniso)),
      bump: trackTex(configureTexture(wb, false, rx, ry, maxAniso)),
      rough: trackTex(configureTexture(wr, false, rx, ry, maxAniso)),
    };
  };
  const woodExt = makeWoodTriplet(104, 68, 42, 2.5, 2, 11, 198);
  const woodFlr = makeWoodTriplet(136, 90, 54, 3.2, 3.2, 19, 118);

  // 4. Cobblestone plaza pavers (512x512 albedo + bump + roughness)
  const [stoneC, pctx] = makeCanvas(512, 512);
  const [stoneB, pbctx] = makeCanvas(512, 512);
  const [stoneR, prctx] = makeCanvas(512, 512);
  pctx.fillStyle = '#aeb8c6'; // frosty snow-packed mortar
  pctx.fillRect(0, 0, 512, 512);
  pbctx.fillStyle = '#2d2d2d';
  pbctx.fillRect(0, 0, 512, 512);
  prctx.fillStyle = '#f0f0f0';
  prctx.fillRect(0, 0, 512, 512);

  const cell = 64;
  for (let y = 0; y < 8; y++) {
    const off = y % 2 === 0 ? 0 : 32;
    for (let x = -1; x < 9; x++) {
      const v = hash2D(x + 2, y + 2, 23);
      const shade = Math.floor(88 + v * 42);
      const snowDust = v > 0.72 ? 28 : 0;
      const sx = x * cell + off + 4;
      const sy = y * cell + 4;
      const sw = cell - 8;
      const sh = cell - 8;
      pctx.fillStyle = `rgb(${shade + snowDust},${shade + 4 + snowDust},${shade + 12 + snowDust})`;
      pctx.beginPath();
      pctx.roundRect(sx, sy, sw, sh, 8);
      pctx.fill();
      // Subtle specular bevel on upper face
      pctx.fillStyle = 'rgba(230,238,250,0.12)';
      pctx.fillRect(sx + 6, sy + 4, sw - 12, 5);

      const bv = Math.floor(155 + v * 75);
      pbctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      pbctx.beginPath();
      pbctx.roundRect(sx, sy, sw, sh, 8);
      pbctx.fill();

      // Damp winter granite crowns (slightly glossier roughness)
      const rv = Math.floor(138 + (1 - v) * 62);
      prctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      prctx.beginPath();
      prctx.roundRect(sx, sy, sw, sh, 8);
      prctx.fill();
    }
  }
  const stoneMap = trackTex(configureTexture(stoneC, true, 5, 5, maxAniso));
  const stoneBump = trackTex(configureTexture(stoneB, false, 5, 5, maxAniso));
  const stoneRough = trackTex(configureTexture(stoneR, false, 5, 5, maxAniso));

  // 5. Winter frosted asphalt road with black-ice patches & center dashed line
  const [aspC, actx] = makeCanvas(256, 256);
  const [aspB, abctx] = makeCanvas(256, 256);
  const [aspR, arctx] = makeCanvas(256, 256);
  actx.fillStyle = '#292f38';
  actx.fillRect(0, 0, 256, 256);
  abctx.fillStyle = '#808080';
  abctx.fillRect(0, 0, 256, 256);
  arctx.fillStyle = '#b4b4b4';
  arctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 2200; i++) {
    const x = hash2D(i, 1, 31) * 256;
    const y = hash2D(i, 2, 31) * 256;
    const c = hash2D(i, 3, 31);
    actx.fillStyle = c > 0.88 ? 'rgba(218,230,245,0.22)' : c > 0.45 ? 'rgba(65,73,86,0.36)' : 'rgba(22,26,32,0.42)';
    actx.fillRect(x, y, 2, 2);
    const bv = Math.floor(82 + c * 92);
    abctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    abctx.fillRect(x, y, 2, 2);
  }
  // Subtle damp/icy sheen patches along tire tracks
  for (let i = 0; i < 12; i++) {
    const px = i % 2 === 0 ? 78 + hash2D(i, 4, 31) * 24 : 158 + hash2D(i, 5, 31) * 24;
    const py = hash2D(i, 6, 31) * 256;
    arctx.fillStyle = 'rgba(72,72,72,0.45)';
    arctx.beginPath();
    arctx.ellipse(px, py, 20, 48, 0, 0, Math.PI * 2);
    arctx.fill();
  }
  // Faint center dashed stripe
  actx.fillStyle = 'rgba(215, 202, 165, 0.34)';
  actx.fillRect(125, 20, 6, 62);
  actx.fillRect(125, 148, 6, 62);
  // Snow frost drifts along curbs
  const gradL = actx.createLinearGradient(0, 0, 54, 0);
  gradL.addColorStop(0, 'rgba(220,232,246,0.68)');
  gradL.addColorStop(1, 'rgba(220,232,246,0)');
  actx.fillStyle = gradL;
  actx.fillRect(0, 0, 54, 256);
  const gradR = actx.createLinearGradient(256, 0, 202, 0);
  gradR.addColorStop(0, 'rgba(220,232,246,0.68)');
  gradR.addColorStop(1, 'rgba(220,232,246,0)');
  actx.fillStyle = gradR;
  actx.fillRect(202, 0, 54, 256);

  const aspMap = trackTex(configureTexture(aspC, true, 1, 8, maxAniso));
  const aspBump = trackTex(configureTexture(aspB, false, 1, 8, maxAniso));
  const aspRough = trackTex(configureTexture(aspR, false, 1, 8, maxAniso));

  // 6. Roof slate texture (with bump + frost rim)
  const [rfC, rctx] = makeCanvas(256, 256);
  const [rfB, rbctx] = makeCanvas(256, 256);
  rctx.fillStyle = '#242d38';
  rctx.fillRect(0, 0, 256, 256);
  rbctx.fillStyle = '#383838';
  rbctx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 12; row++) {
    for (let col = 0; col < 10; col++) {
      const v = hash2D(col, row, 43);
      const tone = 38 + Math.floor(v * 26);
      const rx = col * 26 + (row % 2 ? 12 : 0);
      const ry = row * 22;
      rctx.fillStyle = `rgb(${tone},${tone + 8},${tone + 20})`;
      rctx.fillRect(rx, ry, 24, 20);
      rbctx.fillStyle = `rgb(${155 + Math.floor(v * 65)},${155 + Math.floor(v * 65)},${155 + Math.floor(v * 65)})`;
      rbctx.fillRect(rx, ry, 24, 20);
      if (v > 0.58) {
        rctx.fillStyle = 'rgba(220,234,248,0.36)';
        rctx.fillRect(rx, ry, 24, 6);
      }
    }
  }
  const roofMap = trackTex(configureTexture(rfC, true, 3, 2, maxAniso));
  const roofBump = trackTex(configureTexture(rfB, false, 3, 2, maxAniso));

  // 7. Hand-troweled warm plaster stucco
  const [plC, plctx] = makeCanvas(256, 256);
  const [plB, plbctx] = makeCanvas(256, 256);
  plctx.fillStyle = '#dfd1bc';
  plctx.fillRect(0, 0, 256, 256);
  plbctx.fillStyle = '#808080';
  plbctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 600; i++) {
    const x = hash2D(i, 1, 51) * 256;
    const y = hash2D(i, 2, 51) * 256;
    const r = 8 + hash2D(i, 3, 51) * 24;
    const hi = hash2D(i, 4, 51) > 0.5;
    plctx.fillStyle = hi ? 'rgba(255,248,236,0.09)' : 'rgba(155,134,108,0.09)';
    plctx.beginPath();
    plctx.arc(x, y, r, 0, Math.PI * 2);
    plctx.fill();
    plbctx.fillStyle = hi ? 'rgba(185,185,185,0.12)' : 'rgba(85,85,85,0.12)';
    plbctx.beginPath();
    plbctx.arc(x, y, r, 0, Math.PI * 2);
    plbctx.fill();
  }
  const plasterMap = trackTex(configureTexture(plC, true, 2, 1.5, maxAniso));
  const plasterBump = trackTex(configureTexture(plB, false, 2, 1.5, maxAniso));

  // 8. Fieldstone masonry for fireplaces, chimneys, plinths
  const [stWC, stwctx] = makeCanvas(256, 256);
  const [stWB, stwbctx] = makeCanvas(256, 256);
  stwctx.fillStyle = '#484d55';
  stwctx.fillRect(0, 0, 256, 256);
  stwbctx.fillStyle = '#2c2c2c';
  stwbctx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    let curX = 0;
    while (curX < 256) {
      const v = hash2D(curX, row, 67);
      const w = 36 + Math.floor(v * 34);
      const shade = 86 + Math.floor(v * 44);
      stwctx.fillStyle = `rgb(${shade},${shade + 4},${shade + 10})`;
      stwctx.beginPath();
      stwctx.roundRect(curX + 2, row * 32 + 2, w - 4, 28, 6);
      stwctx.fill();
      stwbctx.fillStyle = `rgb(${155 + Math.floor(v * 70)},${155 + Math.floor(v * 70)},${155 + Math.floor(v * 70)})`;
      stwbctx.beginPath();
      stwbctx.roundRect(curX + 2, row * 32 + 2, w - 4, 28, 6);
      stwbctx.fill();
      curX += w;
    }
  }
  const stoneWallMap = trackTex(configureTexture(stWC, true, 2, 2, maxAniso));
  const stoneWallBump = trackTex(configureTexture(stWB, false, 2, 2, maxAniso));

  // 9. Furrowed pine bark
  const [bkC, bkctx] = makeCanvas(128, 256);
  const [bkB, bkbctx] = makeCanvas(128, 256);
  bkctx.fillStyle = '#463022';
  bkctx.fillRect(0, 0, 128, 256);
  bkbctx.fillStyle = '#555555';
  bkbctx.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 42; i++) {
    const x = (i / 42) * 128;
    const v = hash2D(i, 3, 73);
    bkctx.fillStyle = v > 0.5 ? '#5b3f2d' : '#2f1e14';
    bkctx.fillRect(x, 0, 3 + v * 3, 256);
    bkbctx.fillStyle = v > 0.5 ? '#c4c4c4' : '#282828';
    bkbctx.fillRect(x, 0, 3 + v * 3, 256);
  }
  const barkMap = trackTex(configureTexture(bkC, true, 2, 2, maxAniso));
  const barkBump = trackTex(configureTexture(bkB, false, 2, 2, maxAniso));

  // 10. Woven textile bump + patterned festive rugs
  const [wvB, wvbctx] = makeCanvas(128, 128);
  wvbctx.fillStyle = '#757575';
  wvbctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    for (let x = 0; x < 128; x += 4) {
      const checker = (x / 4 + y / 4) % 2 === 0;
      wvbctx.fillStyle = checker ? '#a8a8a8' : '#585858';
      wvbctx.fillRect(x, y, 4, 2);
      wvbctx.fillStyle = checker ? '#585858' : '#a8a8a8';
      wvbctx.fillRect(x, y + 2, 2, 2);
    }
  }
  const weaveBump = trackTex(configureTexture(wvB, false, 6, 6, maxAniso));

  const makeRugTexture = (baseHex: string, borderHex: string, accentHex: string) => {
    const [rc, rctx2] = makeCanvas(256, 256);
    rctx2.fillStyle = baseHex;
    rctx2.fillRect(0, 0, 256, 256);
    rctx2.strokeStyle = borderHex;
    rctx2.lineWidth = 14;
    rctx2.strokeRect(16, 16, 224, 224);
    rctx2.strokeStyle = accentHex;
    rctx2.lineWidth = 4;
    rctx2.strokeRect(32, 32, 192, 192);
    // Subtle diamond medallion pattern
    rctx2.strokeStyle = accentHex;
    rctx2.lineWidth = 3;
    rctx2.beginPath();
    rctx2.moveTo(128, 62);
    rctx2.lineTo(194, 128);
    rctx2.lineTo(128, 194);
    rctx2.lineTo(62, 128);
    rctx2.closePath();
    rctx2.stroke();
    rctx2.fillStyle = borderHex;
    rctx2.beginPath();
    rctx2.moveTo(128, 94);
    rctx2.lineTo(162, 128);
    rctx2.lineTo(128, 162);
    rctx2.lineTo(94, 128);
    rctx2.closePath();
    rctx2.fill();
    const tex = trackTex(new THREE.CanvasTexture(rc));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    return tex;
  };
  const rugBurgTex = makeRugTexture('#6e1f29', '#d8b068', '#efe0be');
  const rugCreamTex = makeRugTexture('#d5c4aa', '#7a2c32', '#9e7f52');

  // 11. Warm curtained lit window texture (realistic golden interior depth + frost corners)
  const [wwC, wwctx] = makeCanvas(256, 256);
  const wGrad = wwctx.createLinearGradient(0, 0, 0, 256);
  wGrad.addColorStop(0, '#ffe6ad');
  wGrad.addColorStop(0.55, '#ffb758');
  wGrad.addColorStop(1, '#c86f28');
  wwctx.fillStyle = wGrad;
  wwctx.fillRect(0, 0, 256, 256);
  // Warm interior chandelier bokeh hints
  for (let i = 0; i < 6; i++) {
    const bx = 55 + hash2D(i, 2, 81) * 146;
    const by = 44 + hash2D(i, 3, 81) * 110;
    const bg = wwctx.createRadialGradient(bx, by, 4, bx, by, 28);
    bg.addColorStop(0, 'rgba(255,252,232,0.75)');
    bg.addColorStop(1, 'rgba(255,205,120,0)');
    wwctx.fillStyle = bg;
    wwctx.beginPath();
    wwctx.arc(bx, by, 28, 0, Math.PI * 2);
    wwctx.fill();
  }
  // Draped curtain silhouettes flanking sides
  wwctx.fillStyle = 'rgba(72, 26, 20, 0.56)';
  wwctx.beginPath();
  wwctx.moveTo(0, 0);
  wwctx.lineTo(54, 0);
  wwctx.quadraticCurveTo(36, 128, 62, 256);
  wwctx.lineTo(0, 256);
  wwctx.closePath();
  wwctx.fill();
  wwctx.beginPath();
  wwctx.moveTo(256, 0);
  wwctx.lineTo(202, 0);
  wwctx.quadraticCurveTo(220, 128, 194, 256);
  wwctx.lineTo(256, 256);
  wwctx.closePath();
  wwctx.fill();
  // Subtle frost along bottom panes
  const fGrad = wwctx.createLinearGradient(0, 256, 0, 205);
  fGrad.addColorStop(0, 'rgba(225,240,255,0.42)');
  fGrad.addColorStop(1, 'rgba(225,240,255,0)');
  wwctx.fillStyle = fGrad;
  wwctx.fillRect(0, 205, 256, 51);
  const windowWarmTex = trackTex(new THREE.CanvasTexture(wwC));
  windowWarmTex.colorSpace = THREE.SRGBColorSpace;
  windowWarmTex.anisotropy = maxAniso;

  // 12. Scenic snowy pine night view window texture (for interior hotel suites)
  const [wcC, wcctx] = makeCanvas(256, 256);
  const skyG = wcctx.createLinearGradient(0, 0, 0, 256);
  skyG.addColorStop(0, '#0f1f3a');
  skyG.addColorStop(0.65, '#25426b');
  skyG.addColorStop(1, '#98b4d6');
  wcctx.fillStyle = skyG;
  wcctx.fillRect(0, 0, 256, 256);
  // Glowing moon disc
  wcctx.fillStyle = '#fff5dc';
  wcctx.beginPath();
  wcctx.arc(185, 58, 22, 0, Math.PI * 2);
  wcctx.fill();
  // Distant snow slope
  wcctx.fillStyle = '#ceddf0';
  wcctx.beginPath();
  wcctx.moveTo(0, 210);
  wcctx.quadraticCurveTo(120, 165, 256, 198);
  wcctx.lineTo(256, 256);
  wcctx.lineTo(0, 256);
  wcctx.closePath();
  wcctx.fill();
  // Pine tree silhouettes outside window
  for (const [px, ph] of [[38, 92], [86, 70], [148, 86], [218, 96]]) {
    wcctx.fillStyle = '#142c24';
    wcctx.beginPath();
    wcctx.moveTo(px, 214 - ph);
    wcctx.lineTo(px - ph * 0.28, 214);
    wcctx.lineTo(px + ph * 0.28, 214);
    wcctx.closePath();
    wcctx.fill();
  }
  // Falling snow dots
  for (let i = 0; i < 42; i++) {
    wcctx.fillStyle = 'rgba(255,255,255,0.75)';
    wcctx.beginPath();
    wcctx.arc(hash2D(i, 1, 99) * 256, hash2D(i, 2, 99) * 210, 1.5 + hash2D(i, 3, 99) * 1.5, 0, Math.PI * 2);
    wcctx.fill();
  }
  const windowCoolTex = trackTex(new THREE.CanvasTexture(wcC));
  windowCoolTex.colorSpace = THREE.SRGBColorSpace;
  windowCoolTex.anisotropy = maxAniso;

  // 13. Contact shadow radial texture
  const [csC, csctx] = makeCanvas(128, 128);
  const csGrad = csctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  csGrad.addColorStop(0, 'rgba(10,16,28,0.62)');
  csGrad.addColorStop(0.55, 'rgba(10,16,28,0.28)');
  csGrad.addColorStop(1, 'rgba(10,16,28,0)');
  csctx.fillStyle = csGrad;
  csctx.fillRect(0, 0, 128, 128);
  const contactShadowTex = trackTex(new THREE.CanvasTexture(csC));
  contactShadowTex.colorSpace = THREE.SRGBColorSpace;

  // 14. Soft glow sprite texture (for fairy halos, embers, lamp bloom)
  const [sgC, sgctx] = makeCanvas(128, 128);
  const sgGrad = sgctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  sgGrad.addColorStop(0, 'rgba(255,244,214,0.95)');
  sgGrad.addColorStop(0.35, 'rgba(255,204,120,0.45)');
  sgGrad.addColorStop(1, 'rgba(255,180,80,0)');
  sgctx.fillStyle = sgGrad;
  sgctx.fillRect(0, 0, 128, 128);
  const softGlowTex = trackTex(new THREE.CanvasTexture(sgC));
  softGlowTex.colorSpace = THREE.SRGBColorSpace;

  // 15. Smoke / Steam puff texture
  const [smC, smctx] = makeCanvas(128, 128);
  const smGrad = smctx.createRadialGradient(64, 64, 6, 64, 64, 58);
  smGrad.addColorStop(0, 'rgba(225,232,244,0.42)');
  smGrad.addColorStop(0.5, 'rgba(200,210,226,0.18)');
  smGrad.addColorStop(1, 'rgba(200,210,226,0)');
  smctx.fillStyle = smGrad;
  smctx.fillRect(0, 0, 128, 128);
  const smokeTex = trackTex(new THREE.CanvasTexture(smC));
  smokeTex.colorSpace = THREE.SRGBColorSpace;

  const makeSignMaterial = (title: string, subtitle: string, bg: string, fg: string) => {
    const [c, ctx] = makeCanvas(512, 128);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#e5b869';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, 492, 108);
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 46px Georgia, serif';
    ctx.fillText(title, 256, 54);
    ctx.fillStyle = '#e5b869';
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.fillText(subtitle, 256, 94);
    const tex = trackTex(new THREE.CanvasTexture(c));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    return trackMat(
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.52,
        metalness: 0.08,
        emissive: new THREE.Color('#2a1d0e'),
        emissiveIntensity: 0.48,
      }),
    );
  };

  const makeChalkboardMaterial = (heading: string, lines: Array<[string, string]>) => {
    const [c, ctx] = makeCanvas(512, 256);
    ctx.fillStyle = '#1c2426';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#d8b068';
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, 484, 228);
    ctx.fillStyle = '#f2cf84';
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.fillText(heading, 256, 58);
    ctx.strokeStyle = 'rgba(242,207,132,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(86, 74);
    ctx.lineTo(426, 74);
    ctx.stroke();

    ctx.font = '500 22px system-ui, sans-serif';
    lines.forEach(([item, price], idx) => {
      const y = 114 + idx * 36;
      ctx.fillStyle = '#f3ede2';
      ctx.textAlign = 'left';
      ctx.fillText(item, 48, y);
      ctx.fillStyle = '#e9b96e';
      ctx.textAlign = 'right';
      ctx.fillText(price, 464, y);
    });
    const tex = trackTex(new THREE.CanvasTexture(c));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    return trackMat(
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.9,
        metalness: 0.02,
        emissive: new THREE.Color('#1a1f1c'),
        emissiveIntensity: 0.35,
      }),
    );
  };

  const makePaintingMaterial = (variant: 'peaks' | 'cabin' | 'pines') => {
    const [c, ctx] = makeCanvas(256, 192);
    const sky = ctx.createLinearGradient(0, 0, 0, 192);
    if (variant === 'peaks') {
      sky.addColorStop(0, '#2a3d66');
      sky.addColorStop(0.55, '#d89b72');
      sky.addColorStop(1, '#f4d9b5');
    } else if (variant === 'cabin') {
      sky.addColorStop(0, '#14223d');
      sky.addColorStop(0.7, '#34527a');
      sky.addColorStop(1, '#c9d7ea');
    } else {
      sky.addColorStop(0, '#1e3545');
      sky.addColorStop(0.65, '#4b7380');
      sky.addColorStop(1, '#dbe6ee');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 256, 192);
    // Distant alpine peaks
    ctx.fillStyle = '#f0f4fa';
    ctx.beginPath();
    ctx.moveTo(0, 140);
    ctx.lineTo(68, 72);
    ctx.lineTo(128, 124);
    ctx.lineTo(192, 58);
    ctx.lineTo(256, 126);
    ctx.lineTo(256, 192);
    ctx.lineTo(0, 192);
    ctx.closePath();
    ctx.fill();
    // Subtle pine row foreground
    for (const [px, h] of [[34, 64], [78, 52], [184, 70], [224, 56]]) {
      ctx.fillStyle = '#18372a';
      ctx.beginPath();
      ctx.moveTo(px, 168 - h);
      ctx.lineTo(px - h * 0.3, 168);
      ctx.lineTo(px + h * 0.3, 168);
      ctx.closePath();
      ctx.fill();
    }
    if (variant === 'cabin') {
      ctx.fillStyle = '#5a3a26';
      ctx.fillRect(104, 126, 48, 34);
      ctx.fillStyle = '#e7edf5';
      ctx.beginPath();
      ctx.moveTo(96, 128);
      ctx.lineTo(128, 102);
      ctx.lineTo(160, 128);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffcf70';
      ctx.fillRect(118, 138, 16, 14);
    }
    const tex = trackTex(new THREE.CanvasTexture(c));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    return trackMat(
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.65,
        metalness: 0.04,
        emissive: new THREE.Color('#201c16'),
        emissiveIntensity: 0.25,
      }),
    );
  };

  const makeRoomPlaqueMaterial = (label: string) => {
    const [c, ctx] = makeCanvas(256, 64);
    ctx.fillStyle = '#2d1e14';
    ctx.fillRect(0, 0, 256, 64);
    ctx.strokeStyle = '#dfb264';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 248, 56);
    ctx.fillStyle = '#f6ebd9';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText(label, 128, 33);
    const tex = trackTex(new THREE.CanvasTexture(c));
    tex.colorSpace = THREE.SRGBColorSpace;
    return trackMat(
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.45,
        metalness: 0.16,
        emissive: new THREE.Color('#24180c'),
        emissiveIntensity: 0.35,
      }),
    );
  };

  return {
    textures,
    materials,
    snowGround: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd9e5f3,
        map: snowMap,
        bumpMap: snowBump,
        bumpScale: 0.11,
        roughnessMap: snowRough,
        roughness: 0.96,
        metalness: 0.02,
      }),
    ),
    snowRoof: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xcbd9eb,
        bumpMap: snowBump,
        bumpScale: 0.07,
        roughnessMap: snowRough,
        roughness: 0.92,
        metalness: 0.02,
      }),
    ),
    asphalt: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: aspMap,
        bumpMap: aspBump,
        bumpScale: 0.05,
        roughnessMap: aspRough,
        roughness: 0.82,
        metalness: 0.1,
      }),
    ),
    plazaStone: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: stoneMap,
        bumpMap: stoneBump,
        bumpScale: 0.08,
        roughnessMap: stoneRough,
        roughness: 0.84,
        metalness: 0.06,
      }),
    ),
    brickWall: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: brickMap,
        bumpMap: brickBump,
        bumpScale: 0.1,
        roughnessMap: brickRough,
        roughness: 0.92,
        metalness: 0.02,
      }),
    ),
    plasterWarm: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: plasterMap,
        bumpMap: plasterBump,
        bumpScale: 0.04,
        roughness: 0.86,
        metalness: 0.02,
      }),
    ),
    woodExterior: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: woodExt.map,
        bumpMap: woodExt.bump,
        bumpScale: 0.07,
        roughnessMap: woodExt.rough,
        roughness: 0.9,
        metalness: 0.04,
      }),
    ),
    woodFloor: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: woodFlr.map,
        bumpMap: woodFlr.bump,
        bumpScale: 0.04,
        roughnessMap: woodFlr.rough,
        roughness: 0.72,
        metalness: 0.06,
      }),
    ),
    woodDark: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b2619,
        bumpMap: woodExt.bump,
        bumpScale: 0.025,
        roughness: 0.58,
        metalness: 0.06,
      }),
    ),
    woodLight: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x946740,
        bumpMap: woodFlr.bump,
        bumpScale: 0.02,
        roughness: 0.52,
        metalness: 0.05,
      }),
    ),
    stoneWall: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: stoneWallMap,
        bumpMap: stoneWallBump,
        bumpScale: 0.1,
        roughness: 0.88,
        metalness: 0.05,
      }),
    ),
    roofSlate: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: roofMap,
        bumpMap: roofBump,
        bumpScale: 0.07,
        roughness: 0.7,
        metalness: 0.1,
      }),
    ),
    windowGlass: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xc2d8ee,
        roughness: 0.1,
        metalness: 0.25,
        transparent: true,
        opacity: 0.26,
        depthWrite: false,
      }),
    ),
    windowWarmLit: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: windowWarmTex,
        emissive: new THREE.Color('#ffaa44'),
        emissiveMap: windowWarmTex,
        emissiveIntensity: 1.08,
        roughness: 0.18,
        metalness: 0.12,
      }),
    ),
    windowCoolView: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: windowCoolTex,
        emissive: new THREE.Color('#80a6dc'),
        emissiveMap: windowCoolTex,
        emissiveIntensity: 0.62,
        roughness: 0.12,
        metalness: 0.18,
      }),
    ),
    brass: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd9a858,
        roughness: 0.22,
        metalness: 0.9,
      }),
    ),
    ironDark: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x20252d,
        roughness: 0.4,
        metalness: 0.78,
      }),
    ),
    goldOrnament: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf4c96b,
        roughness: 0.18,
        metalness: 0.92,
        emissive: new THREE.Color('#5a3d0a'),
        emissiveIntensity: 0.35,
      }),
    ),
    pineFoliage: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x244734,
        roughness: 0.86,
        metalness: 0.02,
      }),
    ),
    pineBark: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: barkMap,
        bumpMap: barkBump,
        bumpScale: 0.09,
        roughness: 0.94,
        metalness: 0.01,
      }),
    ),
    rock: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x67707b,
        bumpMap: stoneWallBump,
        bumpScale: 0.06,
        roughness: 0.9,
        metalness: 0.04,
      }),
    ),
    rugBurgundy: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: rugBurgTex,
        bumpMap: weaveBump,
        bumpScale: 0.03,
        roughness: 0.95,
        metalness: 0.0,
      }),
    ),
    rugCream: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: rugCreamTex,
        bumpMap: weaveBump,
        bumpScale: 0.03,
        roughness: 0.94,
        metalness: 0.0,
      }),
    ),
    duvetCream: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xeae1d4,
        bumpMap: weaveBump,
        bumpScale: 0.025,
        roughness: 0.92,
        metalness: 0.0,
      }),
    ),
    tableclothRed: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x82222c,
        bumpMap: weaveBump,
        bumpScale: 0.025,
        roughness: 0.88,
        metalness: 0.0,
      }),
    ),
    lampGlow: trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffe4ad,
      }),
    ),
    contactShadowTex,
    softGlowTex,
    smokeTex,
    makeSignMaterial,
    makeChalkboardMaterial,
    makePaintingMaterial,
    makeRoomPlaqueMaterial,
    dispose() {
      for (const t of textures) t.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
