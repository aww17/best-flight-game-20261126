// Alpine Courier: renderer, input, cameras and deterministic scene capture.
import * as THREE from 'three';
import { STEP } from './config.js';
import { createWorld } from './world.js';
import { createAircraft } from './aircraft.js';
import { Flight } from './flight.js';
import { FlightAudio } from './audio.js';
import { HUD } from './hud.js';

const parameters = new URLSearchParams(location.search);
const staged = ['start','play','approach','end'].includes(parameters.get('shot'));
const seed = Number(parameters.get('seed')) || 17;
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('game'), antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: staged });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const world = createWorld(seed);
const aircraft = createAircraft();
world.scene.add(aircraft.plane, aircraft.shadow);
const camera = new THREE.PerspectiveCamera(56, innerWidth / innerHeight, 0.3, 28000);
const audio = new FlightAudio();
const flight = new Flight(name => audio.event(name));
const hud = new HUD();
const keys = new Set();
let frozen = staged;
let selectedMission = 'standard';
let cameraInitialized = false;
let sceneTime = staged ? 32 : 0;
let frames = 0;
let accumulator = 0;
let previous = performance.now();
const cameraPosition = new THREE.Vector3(), lookPosition = new THREE.Vector3();

function updateCamera(dt) {
  const p = new THREE.Vector3(flight.x, flight.y, flight.z);
  const forward = new THREE.Vector3(Math.sin(flight.heading), 0, Math.cos(flight.heading));
  const right = new THREE.Vector3(-Math.cos(flight.heading), 0, Math.sin(flight.heading));
  let targetPosition, look;
  if (camera.view?.enabled) camera.clearViewOffset();
  if (flight.mode === 'title') {
    targetPosition = new THREE.Vector3(-22, 32, -399);
    look = new THREE.Vector3(0, 31, -220);
    camera.fov = 56;
    camera.setViewOffset(innerWidth, innerHeight, -innerWidth * 0.33, 0, innerWidth, innerHeight);
  } else if (flight.mode === 'complete') {
    targetPosition = p.clone().add(forward.clone().multiplyScalar(-49)).add(right.clone().multiplyScalar(-24)).add(new THREE.Vector3(0, 13, 0));
    look = p.clone().add(right.clone().multiplyScalar(-18)).add(new THREE.Vector3(0, 3, 0));
    camera.fov = 56;
  } else if (flight.cameraMode === 1) {
    targetPosition = p.clone().add(forward.clone().multiplyScalar(2.1)).add(new THREE.Vector3(0, 2.0, 0));
    look = p.clone().add(forward.clone().multiplyScalar(200)).add(new THREE.Vector3(0, Math.sin(flight.pitch) * 170 + 2, 0));
    camera.fov = 70;
  } else if (flight.cameraMode === 2) {
    targetPosition = new THREE.Vector3(135, 68, -170);
    look = p.clone(); camera.fov = 50;
  } else {
    targetPosition = p.clone().addScaledVector(forward, -42).add(new THREE.Vector3(0, 9, 0));
    look = p.clone().addScaledVector(forward, 55).add(new THREE.Vector3(0, flight.pitch * 18, 0));
    camera.fov = 56;
  }
  const blend = cameraInitialized ? 1 - Math.exp(-dt * 6) : 1;
  cameraPosition.lerp(targetPosition, blend); lookPosition.lerp(look, blend);
  camera.position.copy(cameraPosition); camera.up.set(0, 1, 0); camera.lookAt(lookPosition);
  camera.updateProjectionMatrix(); cameraInitialized = true;
}

function begin() {
  frozen = false; flight.start(selectedMission); cameraInitialized = false; keys.clear();
  audio.start().catch(() => {});
}
function togglePause() {
  if (flight.mode === 'play') flight.mode = 'pause';
  else if (flight.mode === 'pause') flight.mode = 'play';
  keys.clear();
}
function toggleGear() { if (flight.mode === 'play') { flight.gear = !flight.gear; flight.say(`Landing gear ${flight.gear ? 'down and locked' : 'retracted'}.`, 3); } }
function toggleFlaps() { if (flight.mode === 'play') { flight.flaps = !flight.flaps; flight.say(`Flaps ${flight.flaps ? 'down / landing configuration' : 'up / cruise configuration'}.`, 3); } }
function toggleSound() {
  audio.muted = !audio.muted;
  document.getElementById('sound').textContent = audio.muted ? 'SOUND OFF' : 'SOUND ON';
  if (!audio.muted) audio.start().catch(() => {});
}
document.getElementById('start').addEventListener('click', begin);
document.getElementById('again').addEventListener('click', begin);
document.getElementById('restart-pause').addEventListener('click', begin);
document.getElementById('pause').addEventListener('click', togglePause);
document.getElementById('resume').addEventListener('click', togglePause);
document.getElementById('sound').addEventListener('click', toggleSound);
document.getElementById('gear-button').addEventListener('click', toggleGear);
document.getElementById('flaps-button').addEventListener('click', toggleFlaps);
document.getElementById('help-toggle').addEventListener('click', () => document.getElementById('help').classList.toggle('hidden'));
for (const mode of ['standard','express']) document.getElementById(mode).addEventListener('click', () => {
  selectedMission = mode;
  for (const m of ['standard','express']) document.getElementById(m).classList.toggle('selected', mode === m);
});
addEventListener('keydown', e => {
  if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ControlLeft','ControlRight'].includes(e.code)) e.preventDefault();
  keys.add(e.code);
  if (e.repeat) return;
  if (e.code === 'Enter' && flight.mode === 'title') begin();
  if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
  if (e.code === 'KeyR') begin();
  if (e.code === 'KeyF') toggleFlaps();
  if (e.code === 'KeyG') toggleGear();
  if (e.code === 'KeyM') toggleSound();
  if (e.code === 'KeyC') { flight.cameraMode = (flight.cameraMode + 1) % 3; cameraInitialized = false; }
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); if (!frozen && flight.mode === 'play') flight.mode = 'pause'; });
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

if (staged) flight.stage(parameters.get('shot'));

function paint(now) {
  const dt = Math.min((now - previous) / 1000, 0.08); previous = now;
  if (!frozen && flight.mode !== 'pause') {
    sceneTime += dt; accumulator += dt;
    while (accumulator >= STEP) { flight.step(STEP, keys); accumulator -= STEP; }
  }
  aircraft.update(flight, sceneTime);
  world.update(sceneTime, flight.ring);
  updateCamera(frozen ? 1 : dt);
  renderer.render(world.scene, camera);
  hud.update(flight, camera);
  audio.update(flight);
  frames++;
  if (staged && frames >= 2) window.__shotReady = true;
  requestAnimationFrame(paint);
}
// Expose read-only telemetry for a headless browser to verify the live simulation.
window.__courier = { get state() { return { mode: flight.mode, frames, x: flight.x, y: flight.y, z: flight.z, speed: flight.speed, heading: flight.heading, throttle: flight.throttle, gear: flight.gear, flaps: flight.flaps, ring: flight.ring, score: flight.score, fuel: flight.fuel, bank: flight.bank, grounded: flight.grounded }; } };
requestAnimationFrame(paint);
