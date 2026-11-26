// Original procedural alpine scenery. All geometry and materials are generated locally.
import * as THREE from 'three';
import { RING_COURSE, RING, RUNWAY } from './config.js';
import { createRandom, createNoise2D } from './random.js';

const noise = createNoise2D(createRandom(8417));
const clamp = THREE.MathUtils.clamp;
const smooth = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);

export function terrainHeight(x, z) {
  const n = noise(x / 650 + 30, z / 650 + 30);
  const valley = Math.max(0, Math.abs(x - 90 * Math.sin(z / 700)) - 740);
  const ridge = Math.pow(valley / 1050, 1.22) * (650 + n * 1050);
  const farWall = smooth(3700, 5600, z) * (400 + n * 1300);
  let y = 23 + n * 62 + ridge + farWall;
  const basin = Math.pow((x + 490) / 430, 2) + Math.pow((z - 1620) / 780, 2);
  y = THREE.MathUtils.lerp(y, 13, 1 - smooth(0.75, 1.2, basin));
  const riverX = -470 + 100 * Math.sin(z / 270);
  if (z > 2050 && z < 3700) y -= 34 * Math.exp(-Math.pow((x - riverX) / 65, 2));
  const airfield = (1 - smooth(90, 290, Math.abs(x))) * (1 - smooth(700, 1250, Math.abs(z)));
  return THREE.MathUtils.lerp(y, RUNWAY.elevation, airfield);
}

function material(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.87, flatShading: true, ...extra });
}

function block(group, sx, sy, sz, x, y, z, mat) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
  mesh.position.set(x, y, z);
  group.add(mesh);
  return mesh;
}

function buildTerrain(scene) {
  const geometry = new THREE.PlaneGeometry(10000, 11800, 166, 196);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, 0, 900);
  const p = geometry.attributes.position;
  const colors = [];
  const green = new THREE.Color('#70936f');
  const forest = new THREE.Color('#496e63');
  const stone = new THREE.Color('#8b9d9a');
  const snow = new THREE.Color('#e8f2ed');
  const color = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = terrainHeight(x, z);
    p.setY(i, y);
    color.copy(green).lerp(forest, noise(x / 200 + 40, z / 200 + 40) * 0.7);
    color.lerp(stone, smooth(200, 750, y));
    color.lerp(snow, smooth(780 + noise(x / 250, z / 250) * 250, 1180, y));
    color.multiplyScalar(0.9 + noise(x / 80, z / 80) * 0.18);
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  scene.add(new THREE.Mesh(geometry, material('white', { vertexColors: true })));
}

function buildWater(scene) {
  const water = material('#3aadb0', { metalness: 0.38, roughness: 0.28 });
  const lake = new THREE.Mesh(new THREE.CircleGeometry(1, 72), water);
  lake.rotation.x = -Math.PI / 2;
  lake.scale.set(425, 765, 1);
  lake.position.set(-490, 27, 1620);
  scene.add(lake);
  const vertices = [], indices = [];
  for (let i = 0; i <= 90; i++) {
    const z = 2000 + i * 19;
    const x = -470 + 100 * Math.sin(z / 270);
    vertices.push(x - 25, 28 + (z - 2000) * 0.01, z, x + 25, 28 + (z - 2000) * 0.01, z);
    if (i < 90) {
      const a = i * 2;
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const river = new THREE.BufferGeometry();
  river.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  river.setIndex(indices);
  river.computeVertexNormals();
  scene.add(new THREE.Mesh(river, water));
  const gleam = material('#c1e5dc', { transparent: true, opacity: 0.24 });
  for (let i = 0; i < 32; i++) {
    const z = 1050 + i * 36, x = -470 + Math.sin(i * 17) * 150;
    const streak = new THREE.Mesh(new THREE.PlaneGeometry(35 + i % 4 * 14, 1.5), gleam);
    streak.rotation.x = -Math.PI / 2;
    streak.position.set(x, 27.4, z);
    scene.add(streak);
  }
}

function buildForest(scene, rng) {
  const count = 2100;
  const crowns = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 2.7, 5), material('#ffffff'), count);
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.35, 0.5, 4, 5), material('#665949'), count);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let placed = 0;
  for (let tries = 0; placed < count && tries < 17000; tries++) {
    const x = (rng() - 0.5) * 5600, z = -1700 + rng() * 6600;
    const y = terrainHeight(x, z);
    const basin = Math.pow((x + 490) / 465, 2) + Math.pow((z - 1620) / 810, 2);
    if (y > 780 || basin < 1.05 || (Math.abs(x) < 190 && Math.abs(z) < 750)) continue;
    if (Math.abs(x) < 95 && Math.abs(z) < 1500) continue;
    if (z > 2050 && Math.abs(x + 470 - 100 * Math.sin(z / 270)) < 42) continue;
    const size = 6 + rng() * 10;
    dummy.position.set(x, y + size * 1.1, z);
    dummy.scale.set(size * 0.65, size, size * 0.65);
    dummy.rotation.y = rng() * Math.PI;
    dummy.updateMatrix();
    crowns.setMatrixAt(placed, dummy.matrix);
    color.setHSL(0.40 + rng() * 0.04, 0.24 + rng() * 0.12, 0.19 + rng() * 0.1);
    crowns.setColorAt(placed, color);
    dummy.position.y = y + 2;
    dummy.scale.set(size * 0.22, size * 0.9, size * 0.22);
    dummy.updateMatrix();
    trunks.setMatrixAt(placed, dummy.matrix);
    placed++;
  }
  crowns.count = trunks.count = placed;
  scene.add(crowns, trunks);
}

function buildAirfield(scene) {
  const group = new THREE.Group();
  const asphalt = material('#354749');
  const paint = material('#e6ecd5');
  const red = material('#b44c3e');
  const y = RUNWAY.elevation;
  block(group, 65, 0.4, 1010, 0, y + 0.1, 0, material('#a4a17e'));
  block(group, RUNWAY.width, 0.5, RUNWAY.length, 0, y + 0.45, 0, asphalt);
  for (let z = -425; z <= 425; z += 55) block(group, 1.6, 0.05, 25, 0, y + 0.75, z, paint);
  for (const side of [-1, 1]) {
    block(group, 0.5, 0.05, 938, side * 20, y + 0.76, 0, paint);
    for (let z = -460; z <= 460; z += 45) {
      const light = new THREE.Mesh(new THREE.SphereGeometry(0.9, 6, 4), material('#b6fff0', { emissive: '#80eac4', emissiveIntensity: 2 }));
      light.position.set(side * 24, y + 1, z);
      group.add(light);
    }
    for (const end of [-1, 1]) {
      for (let i = 0; i < 4; i++) block(group, 2.4, 0.06, 25, side * (4 + i * 4), y + 0.76, end * 440, paint);
      for (let i = 1; i < 10; i++) {
        block(group, 11, 0.5, 1, 0, y + 0.2, end * (490 + i * 22), paint);
        for (const x of [-5, 0, 5]) block(group, 1.1, 1.2, 1.1, x, y + 1, end * (490 + i * 22), material('#ffdb87', { emissive: '#ffaa33', emissiveIntensity: 1.2 }));
      }
    }
  }
  block(group, 120, 0.35, 155, 100, y + 0.25, -175, asphalt);
  block(group, 75, 19, 47, 140, y + 9.5, -140, material('#e2d9b7'));
  const roof = block(group, 80, 3, 52, 140, y + 21, -140, red);
  roof.rotation.z = 0.03;
  block(group, 6, 15, 6, 110, y + 28, -132, material('#b2c4bc'));
  block(group, 13, 8, 13, 110, y + 37, -132, material('#548b91', { metalness: 0.3 }));
  for (let i = 0; i < 5; i++) block(group, 8, 6, 0.3, 112 + i * 13, y + 11, -164, material('#ffd78c', { emissive: '#ffbd62', emissiveIntensity: 0.4 }));
  for (let i = 0; i < 8; i++) block(group, 6, 0.2, 2, 58 + i * 11, y + 0.6, -220, paint);
  block(group, 0.7, 20, 0.7, -60, y + 10, -240, paint);
  const sock = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 0.65, 12, 10, 1, true), material('#eb744f', { side: THREE.DoubleSide }));
  sock.rotation.z = 1.35;
  sock.position.set(-54, y + 19, -240);
  group.add(sock);
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 256;
  const c = canvas.getContext('2d');
  c.fillStyle = '#e6ecd5'; c.font = 'bold 150px monospace'; c.textAlign = 'center';
  c.fillText('36', 256, 185);
  const number = new THREE.Mesh(new THREE.PlaneGeometry(19, 11), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true }));
  number.rotation.x = -Math.PI / 2;
  number.rotation.z = Math.PI;
  number.position.set(0, y + 0.8, -380);
  group.add(number);
  scene.add(group);
  return sock;
}

function buildTown(scene, rng) {
  const group = new THREE.Group();
  const wall = [material('#e4d4ac'), material('#b6bfa2'), material('#d0b99d')];
  const roof = material('#945c49');
  const windowMat = material('#ffe2a1', { emissive: '#ffc577', emissiveIntensity: 0.7 });
  for (let i = 0; i < 42; i++) {
    const x = 280 + rng() * 480, z = -440 + rng() * 700, y = terrainHeight(x, z);
    const w = 12 + rng() * 15, h = 9 + rng() * 12, d = 14 + rng() * 13;
    block(group, w, h, d, x, y + h / 2, z, wall[i % 3]);
    const top = new THREE.Mesh(new THREE.ConeGeometry(w * 0.8, 8, 4), roof);
    top.rotation.y = Math.PI / 4; top.scale.z = d / w;
    top.position.set(x, y + h + 3, z); group.add(top);
    for (let j = -1; j <= 1; j++) block(group, 2.1, 2.6, 0.25, x + j * w * 0.26, y + h * 0.65, z - d / 2 - 0.1, windowMat);
  }
  scene.add(group);
}

function buildSky(scene, rng) {
  const dome = new THREE.Mesh(new THREE.SphereGeometry(16000, 32, 18), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'varying vec3 v; void main(){ float h=clamp(normalize(v).y,0.0,1.0); vec3 col=mix(vec3(0.85,0.89,0.79),vec3(0.20,0.49,0.63),pow(h,0.5)); gl_FragColor=vec4(col,1.0); }'
  }));
  scene.add(dome);
  const sun = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 16), new THREE.MeshBasicMaterial({ color: '#fff1c7' }));
  sun.position.set(-4300, 3200, 6500); scene.add(sun);
  const clouds = new THREE.Group();
  const cloudMat = material('#f4f1de', { transparent: true, opacity: 0.78, depthWrite: false });
  const geo = new THREE.IcosahedronGeometry(1, 1);
  for (let i = 0; i < 24; i++) {
    const cloud = new THREE.Group();
    cloud.position.set((rng() - 0.5) * 10500, 1300 + rng() * 1000, -2500 + rng() * 11000);
    for (let j = 0; j < 4; j++) {
      const puff = new THREE.Mesh(geo, cloudMat);
      puff.position.set(j * 100, rng() * 35, rng() * 65);
      puff.scale.set(100 + rng() * 100, 30 + rng() * 45, 70 + rng() * 70);
      cloud.add(puff);
    }
    clouds.add(cloud);
  }
  scene.add(clouds);
  return clouds;
}

function buildRings(scene) {
  return RING_COURSE.map((position, i) => {
    const group = new THREE.Group();
    group.position.fromArray(position);
    const next = RING_COURSE[Math.min(i + 1, 7)];
    const prev = RING_COURSE[Math.max(0, i - 1)];
    group.rotation.y = Math.atan2(next[0] - prev[0], next[2] - prev[2]);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(RING.radius, 1.8, 8, 80), material('#ffdd7b', { emissive: '#f6bc3c', emissiveIntensity: 1.3 }));
    group.add(ring);
    const aura = new THREE.Mesh(new THREE.TorusGeometry(RING.radius, 4, 6, 80), new THREE.MeshBasicMaterial({ color: '#ffc85e', transparent: true, opacity: 0.16, depthWrite: false }));
    group.add(aura);
    for (let j = 0; j < 12; j++) {
      const a = j / 12 * Math.PI * 2;
      const tick = new THREE.Mesh(new THREE.BoxGeometry(2.5, 7, 1.5), material('#fff3ba', { emissive: '#fff0a0', emissiveIntensity: 0.7 }));
      tick.position.set(Math.sin(a) * RING.radius, Math.cos(a) * RING.radius, 0);
      tick.rotation.z = -a; group.add(tick);
    }
    scene.add(group);
    return group;
  });
}

export function createWorld(seed = 17) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#afc6bd', 2200, 10600);
  scene.add(new THREE.HemisphereLight('#e5f4ef', '#576c54', 2.05));
  const sun = new THREE.DirectionalLight('#fff0cf', 3.0);
  sun.position.set(-1800, 2700, 2200); scene.add(sun);
  const rng = createRandom(seed);
  buildTerrain(scene);
  buildWater(scene);
  buildForest(scene, rng);
  const windsock = buildAirfield(scene);
  buildTown(scene, rng);
  const clouds = buildSky(scene, rng);
  const rings = buildRings(scene);
  return {
    scene, rings,
    update(time, nextRing) {
      clouds.position.x = Math.sin(time / 90) * 35;
      windsock.rotation.y = Math.sin(time * 2) * 0.08;
      rings.forEach((g, i) => {
        g.visible = i >= nextRing;
        g.scale.setScalar(i === nextRing ? 1 + Math.sin(time * 2) * 0.012 : 1);
        g.children[0].material.color.set(i === nextRing ? '#ffe192' : '#8edbd0');
        g.children[0].material.emissive.set(i === nextRing ? '#f6bc3c' : '#4a9f9a');
      });
    }
  };
}
