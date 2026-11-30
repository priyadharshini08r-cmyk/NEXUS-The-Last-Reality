import * as THREE from 'three';

function createCanvas(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return canvas;
}

function makeTex(canvas, repeatX = 1, repeatY = 1, isSRGB = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralMaterials() {
  // 1. Industrial Bulkhead Wall (Titanium Plates + Seams + Rivets + Weathering)
  const wallSize = 512;
  const wallCol = createCanvas(wallSize);
  const wCtx = wallCol.getContext('2d');
  const wallBump = createCanvas(wallSize);
  const wbCtx = wallBump.getContext('2d');
  const wallRough = createCanvas(wallSize);
  const wrCtx = wallRough.getContext('2d');

  // Base dark gunmetal
  wCtx.fillStyle = '#1d2430';
  wCtx.fillRect(0, 0, wallSize, wallSize);
  wbCtx.fillStyle = '#808080';
  wbCtx.fillRect(0, 0, wallSize, wallSize);
  wrCtx.fillStyle = '#686868';
  wrCtx.fillRect(0, 0, wallSize, wallSize);

  // Subtle brushed metal streaks
  for (let i = 0; i < 1200; i++) {
    const y = Math.random() * wallSize;
    const x = Math.random() * wallSize;
    const len = 20 + Math.random() * 80;
    const v = Math.floor(24 + Math.random() * 24);
    wCtx.fillStyle = `rgba(${v + 8}, ${v + 14}, ${v + 24}, 0.28)`;
    wCtx.fillRect(x, y, len, 1.5);
    const rv = Math.floor(80 + Math.random() * 70);
    wrCtx.fillStyle = `rgba(${rv}, ${rv}, ${rv}, 0.2)`;
    wrCtx.fillRect(x, y, len, 1.5);
  }

  // Armor panel grid
  const panels = [
    [10, 10, 240, 236],
    [262, 10, 240, 236],
    [10, 258, 492, 244],
  ];
  panels.forEach(([x, y, w, h]) => {
    wCtx.strokeStyle = '#090d14';
    wCtx.lineWidth = 6;
    wCtx.strokeRect(x, y, w, h);

    wCtx.strokeStyle = '#334155';
    wCtx.lineWidth = 2;
    wCtx.strokeRect(x + 4, y + 4, w - 8, h - 8);

    wbCtx.strokeStyle = '#202020';
    wbCtx.lineWidth = 6;
    wbCtx.strokeRect(x, y, w, h);

    // Corner bolts
    const boltOffsets = [
      [x + 14, y + 14],
      [x + w - 14, y + 14],
      [x + 14, y + h - 14],
      [x + w - 14, y + h - 14],
    ];
    boltOffsets.forEach(([bx, by]) => {
      wCtx.fillStyle = '#475569';
      wCtx.beginPath();
      wCtx.arc(bx, by, 4, 0, Math.PI * 2);
      wCtx.fill();
      wbCtx.fillStyle = '#e5e5e5';
      wbCtx.beginPath();
      wbCtx.arc(bx, by, 4, 0, Math.PI * 2);
      wbCtx.fill();
    });
  });

  // Lower grime / condensation gradient
  const grime = wCtx.createLinearGradient(0, wallSize * 0.65, 0, wallSize);
  grime.addColorStop(0, 'rgba(0,0,0,0)');
  grime.addColorStop(1, 'rgba(4,8,12,0.55)');
  wCtx.fillStyle = grime;
  wCtx.fillRect(0, wallSize * 0.65, wallSize, wallSize * 0.35);

  const bulkheadMat = new THREE.MeshStandardMaterial({
    map: makeTex(wallCol, 2, 1, true),
    bumpMap: makeTex(wallBump, 2, 1, false),
    bumpScale: 0.04,
    roughnessMap: makeTex(wallRough, 2, 1, false),
    roughness: 0.55,
    metalness: 0.72,
  });

  // 2. Wet Industrial Deck Floor (Diamond Plate + Epoxy Reflections)
  const floorSize = 512;
  const flCol = createCanvas(floorSize);
  const fCtx = flCol.getContext('2d');
  const flBump = createCanvas(floorSize);
  const fbCtx = flBump.getContext('2d');
  const flRough = createCanvas(floorSize);
  const frCtx = flRough.getContext('2d');

  fCtx.fillStyle = '#121821';
  fCtx.fillRect(0, 0, floorSize, floorSize);
  fbCtx.fillStyle = '#606060';
  fbCtx.fillRect(0, 0, floorSize, floorSize);
  frCtx.fillStyle = '#8a8a8a';
  frCtx.fillRect(0, 0, floorSize, floorSize);

  // Tile seams
  fCtx.strokeStyle = '#070a0f';
  fCtx.lineWidth = 4;
  for (let gx = 0; gx <= floorSize; gx += 128) {
    fCtx.beginPath();
    fCtx.moveTo(gx, 0);
    fCtx.lineTo(gx, floorSize);
    fCtx.stroke();
    fCtx.beginPath();
    fCtx.moveTo(0, gx);
    fCtx.lineTo(floorSize, gx);
    fCtx.stroke();

    fbCtx.strokeStyle = '#181818';
    fbCtx.lineWidth = 4;
    fbCtx.beginPath();
    fbCtx.moveTo(gx, 0);
    fbCtx.lineTo(gx, floorSize);
    fbCtx.stroke();
    fbCtx.beginPath();
    fbCtx.moveTo(0, gx);
    fbCtx.lineTo(floorSize, gx);
    fbCtx.stroke();
  }

  // Micro tread bumps
  for (let y = 12; y < floorSize; y += 24) {
    for (let x = 12; x < floorSize; x += 24) {
      fCtx.fillStyle = 'rgba(71, 85, 105, 0.25)';
      fCtx.fillRect(x - 3, y - 1, 6, 2);
      fbCtx.fillStyle = '#b5b5b5';
      fbCtx.fillRect(x - 3, y - 1, 6, 2);
    }
  }

  // Wet oil / condensation puddles (darker roughness = glossy mirror spots!)
  for (let p = 0; p < 7; p++) {
    const px = Math.random() * floorSize;
    const py = Math.random() * floorSize;
    const pr = 35 + Math.random() * 65;
    const grad = frCtx.createRadialGradient(px, py, 4, px, py, pr);
    grad.addColorStop(0, 'rgba(20, 20, 20, 0.92)');
    grad.addColorStop(1, 'rgba(138, 138, 138, 0)');
    frCtx.fillStyle = grad;
    frCtx.beginPath();
    frCtx.arc(px, py, pr, 0, Math.PI * 2);
    frCtx.fill();

    const cGrad = fCtx.createRadialGradient(px, py, 4, px, py, pr);
    cGrad.addColorStop(0, 'rgba(6, 12, 20, 0.45)');
    cGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    fCtx.fillStyle = cGrad;
    fCtx.beginPath();
    fCtx.arc(px, py, pr, 0, Math.PI * 2);
    fCtx.fill();
  }

  const floorMat = new THREE.MeshStandardMaterial({
    map: makeTex(flCol, 12, 12, true),
    bumpMap: makeTex(flBump, 12, 12, false),
    bumpScale: 0.025,
    roughnessMap: makeTex(flRough, 12, 12, false),
    roughness: 0.42,
    metalness: 0.65,
  });

  // 3. Bio-Lab Cleanroom Stained Panels
  const labCanvas = createCanvas(512);
  const lCtx = labCanvas.getContext('2d');
  lCtx.fillStyle = '#2b3544';
  lCtx.fillRect(0, 0, 512, 512);
  lCtx.fillStyle = '#384659';
  lCtx.fillRect(14, 14, 484, 340);
  // Hazard stripe band
  lCtx.fillStyle = '#18202c';
  lCtx.fillRect(0, 370, 512, 48);
  lCtx.fillStyle = '#d97706';
  for (let i = -512; i < 1024; i += 44) {
    lCtx.beginPath();
    lCtx.moveTo(i, 376);
    lCtx.lineTo(i + 22, 376);
    lCtx.lineTo(i + 4, 412);
    lCtx.lineTo(i - 18, 412);
    lCtx.closePath();
    lCtx.fill();
  }
  // Grime drips
  for (let i = 0; i < 45; i++) {
    const dx = Math.random() * 512;
    const dh = 40 + Math.random() * 180;
    lCtx.fillStyle = 'rgba(10, 15, 22, 0.35)';
    lCtx.fillRect(dx, 354, 3 + Math.random() * 4, dh);
  }

  const labWallMat = new THREE.MeshStandardMaterial({
    map: makeTex(labCanvas, 2, 1, true),
    bumpMap: makeTex(wallBump, 2, 1, false),
    bumpScale: 0.025,
    roughness: 0.48,
    metalness: 0.42,
  });

  // 4. Quantum Server Rack Texture (Emissive Micro-LEDs)
  const srvCol = createCanvas(512);
  const sCtx = srvCol.getContext('2d');
  const srvEmi = createCanvas(512);
  const seCtx = srvEmi.getContext('2d');

  sCtx.fillStyle = '#0b1018';
  sCtx.fillRect(0, 0, 512, 512);
  seCtx.fillStyle = '#000000';
  seCtx.fillRect(0, 0, 512, 512);

  for (let row = 16; row < 496; row += 28) {
    sCtx.fillStyle = '#151f2e';
    sCtx.fillRect(20, row, 472, 20);
    sCtx.strokeStyle = '#05080d';
    sCtx.strokeRect(20, row, 472, 20);

    for (let col = 34; col < 470; col += 16) {
      if (Math.random() > 0.35) {
        const isCrimson = Math.random() > 0.82;
        const c = isCrimson ? '#ef4444' : Math.random() > 0.3 ? '#38bdf8' : '#22d3ee';
        sCtx.fillStyle = c;
        sCtx.fillRect(col, row + 7, 7, 5);
        seCtx.fillStyle = c;
        seCtx.fillRect(col, row + 7, 7, 5);
      }
    }
  }

  const serverMat = new THREE.MeshStandardMaterial({
    map: makeTex(srvCol, 1, 1, true),
    emissiveMap: makeTex(srvEmi, 1, 1, true),
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 1.45,
    roughness: 0.35,
    metalness: 0.85,
  });

  // 5. Skyscraper Facade (2099 Megacity Vista)
  const skyCol = createCanvas(512);
  const skCtx = skyCol.getContext('2d');
  const skyEmi = createCanvas(512);
  const skeCtx = skyEmi.getContext('2d');
  skCtx.fillStyle = '#070b14';
  skCtx.fillRect(0, 0, 512, 512);
  skeCtx.fillStyle = '#000000';
  skeCtx.fillRect(0, 0, 512, 512);

  for (let y = 10; y < 502; y += 16) {
    for (let x = 10; x < 502; x += 22) {
      if (Math.random() > 0.42) {
        const huePick = Math.random();
        const col =
          huePick > 0.85
            ? '#f43f5e'
            : huePick > 0.65
              ? '#f59e0b'
              : huePick > 0.3
                ? '#38bdf8'
                : '#bae6fd';
        skCtx.fillStyle = col;
        skCtx.fillRect(x, y, 13, 8);
        skeCtx.fillStyle = col;
        skeCtx.fillRect(x, y, 13, 8);
      } else {
        skCtx.fillStyle = '#0f172a';
        skCtx.fillRect(x, y, 13, 8);
      }
    }
  }

  const skyscraperMat = new THREE.MeshStandardMaterial({
    map: makeTex(skyCol, 1, 3, true),
    emissiveMap: makeTex(skyEmi, 1, 3, true),
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 1.15,
    roughness: 0.25,
    metalness: 0.8,
  });

  // 6. Ceiling Truss & Dark Steel
  const ceilingMat = new THREE.MeshStandardMaterial({
    map: makeTex(wallCol, 6, 6, true),
    roughness: 0.65,
    metalness: 0.78,
    color: 0x64748b,
  });

  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.38,
    metalness: 0.88,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.22,
    roughness: 0.08,
    metalness: 0.1,
    reflectivity: 0.9,
    side: THREE.DoubleSide,
  });

  return {
    bulkheadMat,
    floorMat,
    labWallMat,
    serverMat,
    skyscraperMat,
    ceilingMat,
    darkTrimMat,
    glassMat,
  };
}
