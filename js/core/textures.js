// V3 High-Detail Procedural CanvasTextures — Realistic asphalt (grain, tar cracks, patches, faded paint),
// sidewalk tiles, weathered Bangladeshi building facades, alpha foliage leaves, water ripples, truck/rickshaw art.
import * as THREE from 'three';

function hash2d(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

export function createRoadTextures(isHorizontal = false) {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  // Roughness map canvas (wet patches / tire wear)
  const rc = document.createElement('canvas');
  rc.width = 512;
  rc.height = 512;
  const rctx = rc.getContext('2d');
  rctx.fillStyle = '#cfcfcf';
  rctx.fillRect(0, 0, 512, 512);

  // Neat, clean, modern Dhaka highway bitumen asphalt base (ZERO distracting dark oval blobs or flicker!)
  ctx.fillStyle = '#262b31';
  ctx.fillRect(0, 0, size, size);

  // Fine uniform high-res asphalt micro-grain
  for (let i = 0; i < 18000; i++) {
    const x = (hash2d(i, 1) * size) | 0;
    const y = (hash2d(i, 2) * size) | 0;
    const v = 32 + ((hash2d(i, 3) * 18) | 0);
    ctx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle clean shoulder edge shading
  const leftEdge = ctx.createLinearGradient(0, 0, 48, 0);
  leftEdge.addColorStop(0, 'rgba(90, 96, 104, 0.22)');
  leftEdge.addColorStop(1, 'rgba(90, 96, 104, 0)');
  ctx.fillStyle = leftEdge;
  ctx.fillRect(0, 0, 48, size);

  const rightEdge = ctx.createLinearGradient(size, 0, size - 48, 0);
  rightEdge.addColorStop(0, 'rgba(90, 96, 104, 0.22)');
  rightEdge.addColorStop(1, 'rgba(90, 96, 104, 0)');
  ctx.fillStyle = rightEdge;
  ctx.fillRect(size - 48, 0, 48, size);

  // Subtle tire-wear lane depth (smooth, zero blotches)
  const laneGrad1 = ctx.createLinearGradient(170, 0, 350, 0);
  laneGrad1.addColorStop(0, 'rgba(0,0,0,0)');
  laneGrad1.addColorStop(0.5, 'rgba(10,12,15,0.16)');
  laneGrad1.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = laneGrad1;
  ctx.fillRect(170, 0, 180, size);

  const laneGrad2 = ctx.createLinearGradient(674, 0, 854, 0);
  laneGrad2.addColorStop(0, 'rgba(0,0,0,0)');
  laneGrad2.addColorStop(0.5, 'rgba(10,12,15,0.16)');
  laneGrad2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = laneGrad2;
  ctx.fillRect(674, 0, 180, size);

  // Crisp, clean modern white shoulder lines
  ctx.fillStyle = 'rgba(236, 240, 244, 0.86)';
  ctx.fillRect(36, 0, 12, size);
  ctx.fillRect(size - 48, 0, 12, size);

  // Crisp modern center dashed amber-yellow highway divider
  ctx.fillStyle = 'rgba(245, 190, 24, 0.88)';
  for (let y = 24; y < size; y += 170) {
    ctx.fillRect(size / 2 - 6, y, 12, 86);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 16;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.colorSpace = THREE.SRGBColorSpace;

  const roughTex = new THREE.CanvasTexture(rc);
  roughTex.wrapS = THREE.RepeatWrapping;
  roughTex.wrapT = THREE.RepeatWrapping;
  return { map: tex, roughnessMap: roughTex };
}

export function createSidewalkTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#737982';
  ctx.fillRect(0, 0, 256, 256);

  // Concrete paver tiles
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 32) {
      const shade = 108 + Math.floor(hash2d(x, y) * 24);
      ctx.fillStyle = `rgb(${shade},${shade + 2},${shade + 4})`;
      ctx.fillRect(x + 1, y + 1, 30, 30);
    }
  }
  // Curb dirt edge
  ctx.fillStyle = 'rgba(40, 38, 34, 0.35)';
  ctx.fillRect(0, 0, 256, 8);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createZebraTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 128);
  ctx.fillStyle = 'rgba(235, 239, 242, 0.78)';
  for (let x = 10; x < 246; x += 36) {
    ctx.fillRect(x, 8, 20, 112);
  }
  ctx.fillStyle = 'rgba(38, 42, 48, 0.3)';
  for (let i = 0; i < 65; i++) {
    ctx.fillRect(Math.random() * 256, Math.random() * 128, 8, 4);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


export function createSpeedBreakerTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#eab308' : '#18181b';
    ctx.fillRect(i * 32, 0, 32, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


export function createShadowBlobTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 14, 64, 64, 60);
  g.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  g.addColorStop(0.6, 'rgba(0, 0, 0, 0.3)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function createLightPoolTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 6, 128, 128, 124);
  g.addColorStop(0, 'rgba(255, 224, 145, 0.88)');
  g.addColorStop(0.42, 'rgba(251, 191, 36, 0.32)');
  g.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


export function createTireTreadTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#181a1f';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#0c0d10';
  for (let y = 0; y < 128; y += 16) {
    ctx.fillRect(18, y, 26, 8);
    ctx.fillRect(54, y + 6, 20, 8);
    ctx.fillRect(84, y, 26, 8);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 4);
  return tex;
}

export function createLeafClusterTexture(tint = '#1e5628') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  // Organic layered botanical leaf cluster
  for (let i = 0; i < 85; i++) {
    const ang = Math.random() * Math.PI * 2;
    const rad = Math.random() * 88;
    const cx = 128 + Math.cos(ang) * rad;
    const cy = 128 + Math.sin(ang) * rad;
    const rot = Math.random() * Math.PI;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    const gShift = Math.floor((Math.random() - 0.5) * 35);
    ctx.fillStyle = i % 3 === 0 ? '#2f7236' : i % 3 === 1 ? tint : '#143d1b';
    ctx.beginPath();
    ctx.ellipse(0, 0, 20 + (gShift % 6), 10 + (gShift % 4), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


export function createPalmFrondTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 128);
  ctx.strokeStyle = '#3f6212';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 64);
  ctx.quadraticCurveTo(128, 42, 252, 74);
  ctx.stroke();
  for (let x = 18; x < 245; x += 11) {
    const yBase = 64 - Math.sin((x / 256) * Math.PI) * 14;
    ctx.fillStyle = x % 22 === 0 ? '#2d6a2e' : '#3d7c34';
    ctx.beginPath();
    ctx.moveTo(x, yBase);
    ctx.lineTo(x + 12, yBase - 38);
    ctx.lineTo(x + 6, yBase);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, yBase);
    ctx.lineTo(x + 14, yBase + 40);
    ctx.lineTo(x + 6, yBase);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


export function createWaterRippleTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 105 + Math.floor(Math.random() * 55);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 18 + Math.random() * 24, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 4);
  return tex;
}

export function createUrbanGroundTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Warm sunlit urban concrete/limestone city block base (like GTA VI / aerial Dhaka concrete fabric)
  ctx.fillStyle = '#8b8880';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle concrete/pavement aggregate grain
  for (let i = 0; i < 2400; i++) {
    const x = (hash2d(i, 3) * 512) | 0;
    const y = (hash2d(i, 7) * 512) | 0;
    const v = 122 + ((hash2d(i, 11) * 34) | 0);
    ctx.fillStyle = `rgb(${v},${v - 2},${v - 6})`;
    ctx.fillRect(x, y, 4, 4);
  }

  // City block asphalt service lanes & paved courtyards
  ctx.fillStyle = '#5c6066';
  ctx.fillRect(0, 246, 512, 20);
  ctx.fillRect(246, 0, 20, 512);

  // Warm paved plazas & pedestrian sidewalk aprons
  ctx.fillStyle = '#9d988e';
  ctx.fillRect(16, 16, 214, 214);
  ctx.fillRect(282, 282, 214, 214);

  // Subtle darker parking lot concrete & courtyard tiles
  ctx.fillStyle = '#73767a';
  ctx.fillRect(282, 16, 214, 214);
  ctx.fillStyle = '#82807a';
  ctx.fillRect(16, 282, 214, 214);

  // Subtle manicured urban courtyard greenery patches (tasteful & realistic, NOT neon!)
  ctx.fillStyle = '#4c6646';
  ctx.fillRect(36, 36, 68, 52);
  ctx.fillRect(310, 310, 74, 58);
  ctx.fillStyle = '#587350';
  ctx.fillRect(42, 42, 56, 40);
  ctx.fillRect(316, 316, 62, 46);

  // Crisp subtle architectural tile/paving joint lines
  ctx.strokeStyle = 'rgba(42, 46, 52, 0.18)';
  ctx.lineWidth = 1;
  for (let p = 0; p < 512; p += 32) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 512);
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(92, 92);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createBuildingTexture(baseColor, accentColor, seed = 1, style = 'modern') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Authentic AAA architectural facade base coat
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 512, 512);

  // Fine architectural stucco/concrete grain & subtle vertical ambient occlusion
  const aoGrad = ctx.createLinearGradient(0, 0, 0, 512);
  aoGrad.addColorStop(0, 'rgba(255,255,255,0.06)');
  aoGrad.addColorStop(0.75, 'rgba(0,0,0,0.02)');
  aoGrad.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = aoGrad;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.025)' : 'rgba(255,255,255,0.025)';
    ctx.fillRect(((hash2d(i, seed) * 512) | 0), ((hash2d(i, seed + 13) * 512) | 0), 16, 3);
  }

  // Refined architectural accent vertical bays (muted terracotta, slate, travertine, brushed steel)
  const blockAccents = ['#9a5b46', '#6b7280', '#475569', '#5b7285', '#4b6b63', '#8c6d53'];
  const panelCol = style === 'posh' ? accentColor : blockAccents[seed % blockAccents.length];

  if (style !== 'posh') {
    const stripX = seed % 2 === 0 ? 316 : 14;
    ctx.fillStyle = panelCol;
    ctx.globalAlpha = 0.72;
    ctx.fillRect(stripX, 0, 114, 428);
    ctx.fillStyle = '#475569';
    ctx.globalAlpha = 0.24;
    ctx.fillRect(seed % 2 === 0 ? 156 : 332, 0, 94, 428);
    ctx.globalAlpha = 1;
  } else {
    // Sleek curtain-wall glass mullion piers (Gulshan / Banani / Purbachal high-rises)
    ctx.fillStyle = accentColor;
    ctx.globalAlpha = 0.42;
    ctx.fillRect(0, 0, 20, 512);
    ctx.fillRect(246, 0, 18, 512);
    ctx.fillRect(492, 0, 20, 512);
    ctx.globalAlpha = 1;
  }

  // Ground-floor commercial podium & glass storefronts
  ctx.fillStyle = '#262c34';
  ctx.fillRect(0, 428, 512, 84);
  for (let sx = 14; sx < 490; sx += 120) {
    const isOpen = (sx + seed) % 3 !== 0;
    ctx.fillStyle = isOpen ? '#1e3345' : '#4a525d';
    ctx.fillRect(sx, 438, 102, 70);
    if (!isOpen) {
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      for (let sy = 444; sy < 504; sy += 7) ctx.fillRect(sx, sy, 102, 2);
    } else {
      ctx.fillStyle = 'rgba(220, 232, 245, 0.16)';
      ctx.fillRect(sx + 6, 444, 90, 58);
    }
  }

  // Horizontal concrete slab ledges + realistic sky-reflective tinted architectural windows
  const rows = style === 'posh' ? 8 : 6;
  const cols = 4;
  const rowH = Math.floor(422 / rows);
  for (let r = 0; r < rows; r++) {
    const y = 12 + r * rowH;

    if (style !== 'posh') {
      ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
      ctx.fillRect(0, y + rowH - 11, 512, 7);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(0, y + rowH - 4, 512, 4);
    } else {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
      ctx.fillRect(0, y + rowH - 8, 512, 6);
    }

    for (let col = 0; col < cols; col++) {
      const x = 30 + col * 116;
      const hash = Math.sin((r * 19 + col * 37 + seed * 11) * 1.43);
      const ww = style === 'posh' ? 94 : 78;
      const wh = Math.max(22, rowH - 20);

      // Architectural window frame
      ctx.fillStyle = style === 'posh' ? 'rgba(15,23,42,0.82)' : '#e5e7eb';
      ctx.fillRect(x - 4, y - 3, ww + 8, wh + 6);

      // Realistic sky-reflective architectural glass (subtle cool blue-slate tones, NO cartoon yellow polka dots!)
      const glassGrad = ctx.createLinearGradient(x, y, x + ww, y + wh);
      if (style === 'posh') {
        glassGrad.addColorStop(0, hash > 0.35 ? '#4e6f8c' : '#2c4257');
        glassGrad.addColorStop(1, '#1a2938');
      } else if (hash > 0.68) {
        // Subtle warm interior room glow on a small fraction of apartments
        glassGrad.addColorStop(0, '#5a5648');
        glassGrad.addColorStop(1, '#2b3038');
      } else {
        glassGrad.addColorStop(0, hash > 0 ? '#364d61' : '#233240');
        glassGrad.addColorStop(1, '#17212b');
      }
      ctx.fillStyle = glassGrad;
      ctx.fillRect(x, y, ww, wh);

      // Subtle diagonal sky reflection highlight across glass
      ctx.fillStyle = 'rgba(210, 232, 250, 0.14)';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + ww * 0.55, y);
      ctx.lineTo(x, y + wh * 0.65);
      ctx.closePath();
      ctx.fill();

      // Subtle window mullion & Dhaka safety grille lines
      ctx.fillStyle = 'rgba(15, 23, 42, 0.52)';
      ctx.fillRect(x + ww / 2 - 1.5, y, 3, wh);
      ctx.fillRect(x, y + wh / 2 - 1, ww, 2);
    }
  }

  // Slight monsoon rain weathering on older buildings
  if (style === 'old') {
    for (let s = 0; s < 14; s++) {
      const sx = hash2d(s, seed) * 500;
      const g = ctx.createLinearGradient(sx, 0, sx, 130);
      g.addColorStop(0, 'rgba(30,28,25,0.22)');
      g.addColorStop(1, 'rgba(30,28,25,0)');
      ctx.fillStyle = g;
      ctx.fillRect(sx, 0, 12, 130);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


export function createBuildingEmissiveTexture(seed = 1, style = 'modern') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, 512, 512);

  for (let sx = 14; sx < 490; sx += 120) {
    if ((sx + seed) % 3 !== 0) {
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(sx + 6, 444, 90, 58);
    }
  }

  const rows = style === 'posh' ? 8 : 6;
  const cols = 4;
  const rowH = Math.floor(410 / rows);
  for (let r = 0; r < rows; r++) {
    const y = 16 + r * rowH;
    for (let col = 0; col < cols; col++) {
      const x = 34 + col * 116;
      const hash = Math.sin((r * 19 + col * 37 + seed * 11) * 1.43);
      if (hash > 0.12) {
        const ww = style === 'posh' ? 92 : 76;
        const wh = Math.max(22, rowH - 22);
        ctx.fillStyle = hash > 0.58 ? '#fef08a' : hash > 0.3 ? '#f59e0b' : '#7dd3fc';
        ctx.fillRect(x, y, ww, wh);
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


export function createBanglaSignTexture(title, sub, bg = '#064e3b', fg = '#fbbf24') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 512, 192);
  grad.addColorStop(0, bg);
  grad.addColorStop(1, '#091522');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 192);

  ctx.strokeStyle = fg;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 176);

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 60px "Hind Siliguri", "Noto Sans Bengali", Arial, sans-serif';
  ctx.fillText(title, 256, 76);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 26px "Outfit", Arial, sans-serif';
  ctx.fillText(sub, 256, 142);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


export function createLicensePlateTexture(text = 'ঢাকা মেট্রো-গ ১২-৩৪৫৬') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 80;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 80);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 74);
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 26px "Hind Siliguri", Arial, sans-serif';
  ctx.fillText(text, 128, 42);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


export function createBusRouteTexture(route = 'উত্তরা → ফার্মগেট → মতিঝিল') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 5;
  ctx.strokeRect(3, 3, 506, 90);
  ctx.fillStyle = '#facc15';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 34px "Hind Siliguri", Arial, sans-serif';
  ctx.fillText(route, 256, 50);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


export function createRickshawArtTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 240, 176);
  ctx.fillStyle = '#15803d';
  ctx.fillRect(24, 24, 208, 144);
  ctx.fillStyle = '#facc15';
  ctx.beginPath(); ctx.arc(128, 96, 48, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ef4444';
  ctx.beginPath(); ctx.arc(128, 96, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#38bdf8';
  [[54, 54], [202, 54], [54, 138], [202, 138]].forEach(([x, y]) => {
    ctx.beginPath(); ctx.arc(x, y, 13, 0, Math.PI * 2); ctx.fill();
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


export function createTruckArtTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0f766e';
  ctx.fillRect(0, 0, 512, 192);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 16, 512, 18);
  ctx.fillRect(0, 158, 512, 18);
  ctx.fillStyle = '#dc2626';
  for (let x = 32; x < 500; x += 90) {
    ctx.beginPath(); ctx.arc(x, 96, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.arc(x, 96, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#dc2626';
  }
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 34px "Hind Siliguri", Arial, sans-serif';
  ctx.fillText('মা-বাবার দোয়া • পরিবহন', 256, 96);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


export function createPoliceDoorTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1e40af';
  ctx.fillRect(0, 0, 256, 96);
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 28px "Outfit", Arial, sans-serif';
  ctx.fillText('DHAKA POLICE', 128, 32);
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 24px "Hind Siliguri", Arial, sans-serif';
  ctx.fillText('বাংলাদেশ পুলিশ', 128, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


export function createAmbulanceTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 96);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 0, 256, 16);
  ctx.fillRect(20, 30, 14, 42);
  ctx.fillRect(6, 44, 42, 14);
  ctx.fillStyle = '#b91c1c';
  ctx.font = 'bold 24px "Outfit", Arial, sans-serif';
  ctx.fillText('AMBULANCE', 62, 52);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 20px "Hind Siliguri", Arial, sans-serif';
  ctx.fillText('জরুরি সেবা', 62, 80);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


export function createParliamentTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#1e293b';
  ctx.beginPath(); ctx.moveTo(256, 26); ctx.lineTo(198, 168); ctx.lineTo(314, 168); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(108, 112, 44, 0, Math.PI * 2); ctx.arc(404, 112, 44, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(40, 192, 72, 40); ctx.fillRect(400, 192, 72, 40);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(0, 62, 512, 6); ctx.fillRect(0, 180, 512, 6);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


export function createHumanFaceTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Warm South Asian skin base with soft forehead/cheek/jaw shading
  const baseGrad = ctx.createLinearGradient(0, 0, 0, 512);
  baseGrad.addColorStop(0, '#a8724e');
  baseGrad.addColorStop(0.45, '#be8660');
  baseGrad.addColorStop(0.85, '#aa724d');
  baseGrad.addColorStop(1, '#8d5b3b');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle pore / skin tone warmth
  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,220,190,0.035)' : 'rgba(90,48,25,0.035)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
  }

  // Face center sits at U=0.5 (x=256) on Three.js SphereGeometry rotated to face +Z
  const cx = 256;

  // Soft cheek & nose bridge highlight
  const noseH = ctx.createRadialGradient(cx, 255, 6, cx, 260, 52);
  noseH.addColorStop(0, 'rgba(255,228,200,0.22)');
  noseH.addColorStop(1, 'rgba(255,228,200,0)');
  ctx.fillStyle = noseH;
  ctx.fillRect(cx - 60, 200, 120, 120);

  // Under-eye soft contour
  [-36, 36].forEach((ox) => {
    const eg = ctx.createRadialGradient(cx + ox, 232, 4, cx + ox, 232, 26);
    eg.addColorStop(0, 'rgba(80, 45, 30, 0.28)');
    eg.addColorStop(1, 'rgba(80, 45, 30, 0)');
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.arc(cx + ox, 232, 26, 0, Math.PI * 2);
    ctx.fill();
  });

  // Eyebrows (expressive dark arched strokes)
  ctx.fillStyle = '#191614';
  [-38, 38].forEach((ox) => {
    ctx.save();
    ctx.translate(cx + ox, 202);
    ctx.rotate(ox < 0 ? -0.06 : 0.06);
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Realistic Eyes (sclera, dark brown iris, pupil, specular catchlight, upper eyelid crease)
  [-36, 36].forEach((ox) => {
    const ex = cx + ox;
    const ey = 228;
    // Sclera
    ctx.fillStyle = '#ece9e4';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 16, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Iris
    ctx.fillStyle = '#2a1b12';
    ctx.beginPath();
    ctx.arc(ex, ey, 7.5, 0, Math.PI * 2);
    ctx.fill();
    // Pupil
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(ex, ey, 4, 0, Math.PI * 2);
    ctx.fill();
    // Catchlight
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.beginPath();
    ctx.arc(ex + 2.6, ey - 2.4, 2.0, 0, Math.PI * 2);
    ctx.fill();
    // Upper lash line
    ctx.strokeStyle = '#181412';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(ex, ey - 1, 16.5, 8.5, 0, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
  });

  // Nose nostrils shadow
  ctx.fillStyle = 'rgba(65, 36, 20, 0.45)';
  ctx.beginPath();
  ctx.ellipse(cx - 8, 276, 5, 3, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 8, 276, 5, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Groomed light mustache
  ctx.fillStyle = 'rgba(22, 19, 17, 0.85)';
  ctx.beginPath();
  ctx.moveTo(cx - 32, 304);
  ctx.quadraticCurveTo(cx, 286, cx + 32, 304);
  ctx.quadraticCurveTo(cx, 297, cx - 32, 304);
  ctx.fill();

  // Natural lips
  ctx.fillStyle = '#995c4e';
  ctx.beginPath();
  ctx.ellipse(cx, 314, 21, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(70, 32, 24, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 20, 314);
  ctx.lineTo(cx + 20, 314);
  ctx.stroke();

  // Neat chin goatee beard & subtle jawline stubble
  const beardGrad = ctx.createRadialGradient(cx, 355, 8, cx, 355, 42);
  beardGrad.addColorStop(0, 'rgba(18, 16, 15, 0.92)');
  beardGrad.addColorStop(0.65, 'rgba(22, 19, 17, 0.72)');
  beardGrad.addColorStop(1, 'rgba(22, 19, 17, 0)');
  ctx.fillStyle = beardGrad;
  ctx.beginPath();
  ctx.ellipse(cx, 356, 34, 38, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hairline back & top coverage
  ctx.fillStyle = '#14151a';
  ctx.fillRect(0, 0, 512, 152);
  ctx.fillRect(0, 140, 120, 200);
  ctx.fillRect(392, 140, 120, 200);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


export function createFabricTexture(baseHex = '#2e343c') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.045)';
    ctx.fillRect(0, y, 256, 1);
  }
  for (let x = 0; x < 256; x += 4) {
    ctx.fillStyle = 'rgba(0,0,0,0.03)';
    ctx.fillRect(x, 0, 1, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBuildingBumpTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#909090';
  ctx.fillRect(0, 0, 512, 512);
  const rows = 6;
  const cols = 4;
  const rowH = Math.floor(422 / rows);
  for (let r = 0; r < rows; r++) {
    const y = 12 + r * rowH;
    // Projecting floor slab ledge (bright = raised)
    ctx.fillStyle = '#e8e8e8';
    ctx.fillRect(0, y + rowH - 12, 512, 8);
    // Recessed windows (dark = sunken)
    for (let col = 0; col < cols; col++) {
      const x = 32 + col * 116;
      ctx.fillStyle = '#202020';
      ctx.fillRect(x, y, 76, Math.max(22, rowH - 22));
    }
  }
  // Recessed ground floor shutters
  ctx.fillStyle = '#303030';
  ctx.fillRect(0, 434, 512, 78);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

export function createBusSideTexture(primaryHex = '#1d4ed8') {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 384;
  const ctx = c.getContext('2d');

  // Main painted body
  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, 1024, 384);

  // Subtle top roof band & lower skirt shading
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, 1024, 34);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(0, 326, 1024, 58);

  // Classic Dhaka express bus dual livery stripes
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 224, 1024, 24);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 250, 1024, 12);

  // Bangla bus service lettering along lower side
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 34px "Hind Siliguri", Arial, sans-serif';
  ctx.fillText('ঢাকা মেট্রো এক্সপ্রেস • উত্তরা — ফার্মগেট — মতিঝিল', 540, 294);

  // Passenger front entry folding door (right side of canvas = front of bus)
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(884, 56, 98, 286);
  ctx.fillStyle = '#1e3a5f';
  ctx.fillRect(892, 68, 38, 132);
  ctx.fillRect(936, 68, 38, 132);
  // Glass reflection on door
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(894, 72, 12, 120);
  ctx.fillRect(938, 72, 12, 120);

  // 6 Individually framed passenger windows with black rubber gaskets, sliding mid-rail & visible seat backs!
  for (let i = 0; i < 6; i++) {
    const wx = 34 + i * 138;
    const wy = 56;
    const ww = 122;
    const wh = 136;

    // Outer dark rubber frame
    ctx.fillStyle = '#0c1118';
    ctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);

    // Tinted glass gradient
    const wg = ctx.createLinearGradient(wx, wy, wx, wy + wh);
    wg.addColorStop(0, '#0f253d');
    wg.addColorStop(0.5, '#1b3b5c');
    wg.addColorStop(1, '#0b1826');
    ctx.fillStyle = wg;
    ctx.fillRect(wx, wy, ww, wh);

    // Subtle interior passenger seat headrests visible inside bus!
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fillRect(wx + 12, wy + 82, 34, 50);
    ctx.fillRect(wx + 74, wy + 82, 34, 50);

    // Sliding window aluminum divider bar + center vertical mullion
    ctx.fillStyle = '#334155';
    ctx.fillRect(wx, wy + 44, ww, 5);
    ctx.fillRect(wx + ww / 2 - 2, wy, 4, wh);

    // Diagonal sky specular reflection streak
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.beginPath();
    ctx.moveTo(wx + 10, wy);
    ctx.lineTo(wx + 42, wy);
    ctx.lineTo(wx + 18, wy + wh);
    ctx.lineTo(wx, wy + wh);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle side luggage hatch panel seams
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 3;
  for (let hx = 140; hx < 820; hx += 160) {
    ctx.strokeRect(hx, 326, 146, 48);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createFuelDispenserTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Dispenser metal cabinet
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 0, 256, 512);
  // Green top header
  ctx.fillStyle = '#059669';
  ctx.fillRect(0, 0, 256, 86);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px "Outfit", Arial, sans-serif';
  ctx.fillText('OCTANE / CNG', 128, 52);

  // Dark digital LED display bezel
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(24, 108, 208, 168);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 108, 208, 168);

  // Glowing digital meter readouts
  ctx.fillStyle = '#4ade80';
  ctx.font = 'bold 30px monospace';
  ctx.fillText('0000.00', 128, 158);
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 26px monospace';
  ctx.fillText('00.00 L', 128, 206);
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 16px "Outfit", Arial, sans-serif';
  ctx.fillText('RATE: BDT 125 / L', 128, 250);

  // Lower body branding + nozzle plate
  ctx.fillStyle = '#047857';
  ctx.fillRect(0, 310, 256, 202);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 310, 256, 12);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px "Hind Siliguri", Arial, sans-serif';
  ctx.fillText('পদ্মা অয়েল', 128, 410);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


export function createFuelTotemTexture(stationName = 'PADMA OIL', stationBn = 'পদ্মা ফিলিং স্টেশন') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#064e3b';
  ctx.fillRect(0, 0, 256, 512);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 10;
  ctx.strokeRect(6, 6, 244, 500);

  ctx.fillStyle = '#facc15';
  ctx.textAlign = 'center';
  ctx.font = 'bold 30px "Outfit", Arial, sans-serif';
  ctx.fillText(stationName, 128, 56);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px "Hind Siliguri", Arial, sans-serif';
  ctx.fillText(stationBn, 128, 96);

  const fuels = [
    ['OCTANE', '125', '#4ade80'],
    ['PETROL', '120', '#fbbf24'],
    ['DIESEL', '105', '#38bdf8'],
    ['CNG', '43', '#f472b6'],
  ];
  fuels.forEach(([label, price, col], idx) => {
    const y = 148 + idx * 84;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(20, y, 216, 64);
    ctx.fillStyle = '#e2e8f0';
    ctx.textAlign = 'left';
    ctx.font = 'bold 22px "Outfit", Arial, sans-serif';
    ctx.fillText(label, 34, y + 40);
    ctx.fillStyle = col;
    ctx.textAlign = 'right';
    ctx.font = 'bold 28px monospace';
    ctx.fillText(`৳${price}`, 222, y + 41);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


export function createHoneycombGrilleTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0c0f14';
  ctx.fillRect(0, 0, 256, 96);
  ctx.fillStyle = '#475569';
  for (let y = 8; y < 88; y += 14) {
    for (let x = (y % 28 === 0 ? 8 : 16); x < 248; x += 16) {
      ctx.beginPath();
      ctx.arc(x, y, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


export function createBangladeshFlagTexture() {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#006a4e';
  ctx.fillRect(0, 0, 160, 96);
  ctx.fillStyle = '#f42a41';
  ctx.beginPath(); ctx.arc(72, 48, 28, 0, Math.PI * 2); ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


// V9 Tactical Bangladesh Army Woodland Olive Camo Texture
export function createArmyCamoTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3b4a2e';
  ctx.fillRect(0, 0, 512, 512);

  const patches = [
    ['#28331f', 18],
    ['#546240', 14],
    ['#4b402d', 12],
    ['#1d2417', 10],
  ];
  let s = 17;
  patches.forEach(([col, count]) => {
    ctx.fillStyle = col;
    for (let i = 0; i < count; i++) {
      s = (s * 48271) % 2147483647;
      const x = (s % 512);
      s = (s * 48271) % 2147483647;
      const y = (s % 512);
      const rx = 28 + (s % 54);
      const ry = 18 + ((s >> 4) % 42);
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, ((s % 314) / 100), 0, Math.PI * 2);
      ctx.fill();
    }
  });
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// V9 Bangladesh Army Stencil Plate Texture
export function createArmyStencilTexture(topText = 'বাংলাদেশ সেনাবাহিনী', subText = 'BD ARMY • DHAKA') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2d3924';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#d4c89b';
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 500, 116);
  // Subtle green/red Bangladesh tactical flash on left
  ctx.fillStyle = '#006a4e';
  ctx.fillRect(18, 30, 58, 38);
  ctx.fillStyle = '#e11d48';
  ctx.beginPath(); ctx.arc(44, 49, 12, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#f8f5e6';
  ctx.textAlign = 'center';
  ctx.font = 'bold 34px "Hind Siliguri", Arial, sans-serif';
  ctx.fillText(topText, 290, 58);
  ctx.fillStyle = '#d4c89b';
  ctx.font = 'bold 20px "Outfit", Arial, sans-serif';
  ctx.fillText(subText, 290, 96);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


// V9 Illuminated Dhaka Helipad "H" Landing Pad Texture
export function createHelipadTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#252c36';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle asphalt grain
  for (let i = 0; i < 2400; i++) {
    const x = (i * 97) % 512;
    const y = (i * 193) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Outer dashed hazard border
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(256, 256, 214, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(256, 256, 178, 0, Math.PI * 2);
  ctx.stroke();

  // Crisp Bold Center "H"
  ctx.fillStyle = '#facc15';
  ctx.fillRect(164, 134, 38, 244);
  ctx.fillRect(310, 134, 38, 244);
  ctx.fillRect(164, 236, 184, 40);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// V11 Executive Tailored Blazer over Crisp Dress Shirt Texture (sharp lapels, pocket square, back seam — naturalfront & behind!)
export function createHeroJacketTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  // Rich deep midnight-charcoal tailored blazer base
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#1a2738');
  g.addColorStop(0.55, '#131d2b');
  g.addColorStop(1, '#0e1621');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Fine suiting wool weave micro-grain
  ctx.fillStyle = 'rgba(255,255,255,0.025)';
  for (let y = 0; y < 512; y += 3) ctx.fillRect(0, y, 512, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.03)';
  for (let x = 0; x < 512; x += 3) ctx.fillRect(x, 0, 1, 512);

  // Crisp ice-white / pale-sky collared dress shirt V-zone down front center (tucked cleanly within front chest U=0.44..0.56!)
  ctx.fillStyle = '#edf3f9';
  ctx.beginPath();
  ctx.moveTo(228, 0);
  ctx.lineTo(284, 0);
  ctx.lineTo(268, 330);
  ctx.lineTo(244, 330);
  ctx.closePath();
  ctx.fill();

  // Subtle vertical shirt placket & buttons
  ctx.fillStyle = '#dbe5f0';
  ctx.fillRect(252, 20, 8, 300);
  ctx.fillStyle = '#94a3b8';
  for (let by = 70; by < 295; by += 56) {
    ctx.beginPath();
    ctx.arc(256, by, 3.0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sculpted blazer notched lapels & shadow edges
  ctx.strokeStyle = '#27384f';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(226, 0);
  ctx.lineTo(242, 332);
  ctx.moveTo(286, 0);
  ctx.lineTo(270, 332);
  ctx.stroke();

  // Emerald & silver executive breast pocket square
  ctx.fillStyle = '#0c131d';
  ctx.fillRect(318, 152, 46, 8);
  ctx.fillStyle = '#19d48b';
  ctx.beginPath();
  ctx.moveTo(323, 152);
  ctx.lineTo(338, 136);
  ctx.lineTo(356, 152);
  ctx.closePath();
  ctx.fill();

  // Blazer front button below V-opening
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(256, 362, 6, 0, Math.PI * 2);
  ctx.fill();

  // Back center tailored seam, shoulder yoke & natural waist taper shading (visible in 3rd-person camera!)
  ctx.strokeStyle = 'rgba(255,255,255,0.09)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 112); ctx.lineTo(192, 112);
  ctx.moveTo(320, 112); ctx.lineTo(512, 112);
  ctx.moveTo(2, 112); ctx.lineTo(2, 512);
  ctx.stroke();

  // Subtle side-rib contour shadows for athletic V-taper
  const leftShade = ctx.createLinearGradient(110, 0, 195, 0);
  leftShade.addColorStop(0, 'rgba(0,0,0,0.22)');
  leftShade.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = leftShade;
  ctx.fillRect(110, 120, 85, 380);

  const rightShade = ctx.createLinearGradient(402, 0, 317, 0);
  rightShade.addColorStop(0, 'rgba(0,0,0,0.22)');
  rightShade.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rightShade;
  ctx.fillRect(317, 120, 85, 380);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// V11 Tailored Charcoal-Navy Dress Trousers Texture (clean crease, fine weave)
export function createHeroJeansTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#182230');
  g.addColorStop(0.5, '#1e2b3c');
  g.addColorStop(1, '#141d29');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let y = 0; y < 256; y += 3) ctx.fillRect(0, y, 256, 1);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(64, 0); ctx.lineTo(64, 256);
  ctx.moveTo(192, 0); ctx.lineTo(192, 256);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// V10 Airport Runway Strip Texture (threshold piano keys + dashed centerline)
export function createRunwayTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 1024;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1f252e';
  ctx.fillRect(0, 0, 512, 1024);

  // Side white edge lines
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(28, 0, 12, 1024);
  ctx.fillRect(472, 0, 12, 1024);

  // Threshold piano keys at both ends
  for (let kx = 76; kx <= 406; kx += 48) {
    if (Math.abs(kx - 241) < 28) continue;
    ctx.fillRect(kx, 26, 24, 96);
    ctx.fillRect(kx, 902, 24, 96);
  }
  // Centerline dashes
  for (let y = 160; y < 860; y += 84) {
    ctx.fillRect(248, y, 16, 48);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
