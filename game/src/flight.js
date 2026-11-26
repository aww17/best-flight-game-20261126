// Fixed-step flight handling, landing assessment, fuel and ordered courier checkpoints.
import { AIRSPEED, RING, RING_COURSE, RUNWAY, STORAGE } from './config.js';
import { terrainHeight } from './world.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const approach = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
export const angleDifference = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

export class Flight {
  constructor(onEvent = () => {}) {
    this.onEvent = onEvent;
    this.best = 0;
    try { this.best = Number(localStorage.getItem(STORAGE.best)) || 0; } catch {}
    this.reset();
  }

  reset() {
    Object.assign(this, {
      x: 0, y: RUNWAY.elevation + 2.7, z: -360, heading: 0, pitch: 0, bank: 0,
      speed: 0, verticalSpeed: 0, throttle: 0, fuel: 100, damage: 0,
      gear: true, flaps: true, brakes: false, grounded: true, airborne: false,
      ring: 0, score: 0, time: 0, mode: 'title', ground: RUNWAY.elevation,
      message: 'A valley to cross. A village counting on you.', messageTime: 10,
      landingRate: 0, landingBonus: 0, ringScore: 0, combo: 0, stall: false,
      mission: 'standard', cameraMode: 0, touchdown: false, lastRingTime: 0
    });
  }

  start(mission = 'standard') {
    this.reset(); this.mode = 'play'; this.mission = mission;
    this.fuel = mission === 'express' ? 48 : 100;
    this.throttle = 0.35;
    this.say('Runway 36 cleared. Full throttle, lift off at 60 knots.', 8);
  }

  say(text, seconds = 5) {
    this.message = text; this.messageTime = seconds;
    this.onEvent('message', text);
  }

  target() {
    return this.ring < 8 ? RING_COURSE[this.ring] : [0, 36, 260];
  }

  distance() {
    const t = this.target();
    return Math.hypot(this.x - t[0], this.y - t[1], this.z - t[2]);
  }

  finish(crash, reason = '') {
    this.mode = crash ? 'crash' : 'complete';
    this.throttle = 0;
    this.score = Math.max(0, Math.round(this.score));
    this.best = Math.max(this.best, this.score);
    try { localStorage.setItem(STORAGE.best, String(this.best)); } catch {}
    this.say(reason || 'Mail delivered. Welcome home, courier.', 99);
    this.onEvent(crash ? 'crash' : 'complete');
  }

  step(dt, keys) {
    if (this.mode !== 'play') return;
    this.time += dt;
    this.messageTime = Math.max(0, this.messageTime - dt);
    const increase = keys.has('KeyW') || keys.has('ShiftLeft') || keys.has('ShiftRight');
    const decrease = keys.has('KeyS') || keys.has('ControlLeft') || keys.has('ControlRight');
    this.throttle = clamp(this.throttle + ((increase ? 1 : 0) - (decrease ? 1 : 0)) * dt * 0.3, 0, 1);
    if (this.fuel <= 0) this.throttle = 0;
    const pitchInput = (keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0);
    const rollInput = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
    const rudder = (keys.has('KeyQ') ? 1 : 0) - (keys.has('KeyE') ? 1 : 0);
    this.brakes = keys.has('KeyB');
    this.fuel = Math.max(0, this.fuel - dt * (0.017 + this.throttle * 0.17));
    const targetPitch = pitchInput * 0.40;
    this.pitch = approach(this.pitch, targetPitch, 1.9, dt);
    this.bank = approach(this.bank, rollInput * 1.03, 2.5, dt);
    const drag = 0.55 + this.speed * this.speed * 0.00155 + (this.flaps ? 0.00075 * this.speed * this.speed : 0) + (this.gear ? 0.00023 * this.speed * this.speed : 0);
    const thrust = this.throttle * (10.4 - this.damage * 0.025);
    let acceleration = thrust - drag - Math.sin(this.pitch) * 8.0;
    if (this.grounded) acceleration -= this.brakes ? 9 : 0.5;
    this.speed = clamp(this.speed + acceleration * dt, 0, AIRSPEED.max);
    const stallSpeed = this.flaps ? 25 : AIRSPEED.stall;
    this.stall = !this.grounded && this.speed < stallSpeed + 2;
    const lift = clamp((this.speed - 19) / 19, 0, 1);
    const sink = this.stall ? (stallSpeed - this.speed) * 0.6 + 3 : 0;
    let desiredClimb = Math.sin(this.pitch) * this.speed * 0.95 - sink;
    desiredClimb -= Math.abs(this.bank) * 0.8;
    if (!this.grounded && this.flaps && this.speed > 30) desiredClimb += 0.35;
    this.verticalSpeed = approach(this.verticalSpeed, desiredClimb * lift - (1 - lift) * 9, 1.3, dt);
    const turnRate = -Math.tan(this.bank) * 9.81 / Math.max(28, this.speed);
    this.heading += (this.grounded ? rudder * 0.42 + rollInput * -0.22 : turnRate + rudder * 0.12) * dt;
    const previous = [this.x, this.y, this.z];
    this.x += Math.sin(this.heading) * this.speed * dt;
    this.z += Math.cos(this.heading) * this.speed * dt;
    this.ground = terrainHeight(this.x, this.z);
    const onRunway = Math.abs(this.x) < RUNWAY.width / 2 && Math.abs(this.z) < RUNWAY.length / 2;
    const wheelHeight = this.ground + (this.gear ? 2.7 : 1.2);
    if (this.grounded && this.pitch > 0.045 && this.speed > (this.flaps ? 29 : 34)) {
      this.grounded = false; this.airborne = true; this.verticalSpeed = 2;
      this.say('Positive climb. Follow the amber ring. Gear up with G.', 7);
      this.onEvent('takeoff');
    }
    if (this.grounded) {
      this.y = wheelHeight;
      this.verticalSpeed = 0;
      if (!onRunway && this.speed > 22) {
        this.damage += dt * 12;
        if (this.damage > 50) this.finish(true, 'Runway excursion. Keep the wings level and use Q / E to steer.');
      }
    } else {
      this.y += this.verticalSpeed * dt;
      if (this.y <= wheelHeight) {
        const impact = Math.abs(this.verticalSpeed);
        const alignment = Math.min(Math.abs(angleDifference(this.heading, 0)), Math.abs(angleDifference(this.heading, Math.PI)));
        if (!onRunway || impact > 7 || Math.abs(this.bank) > 0.3 || this.speed > 65 || !this.gear || alignment > 0.28) {
          this.damage = 100;
          this.finish(true, !onRunway ? 'Terrain impact. Watch altitude above the valley floor.' : !this.gear ? 'Belly landing. Lower the landing gear with G.' : 'Hard impact. Aim for 70 knots, level wings and a gentle descent.');
        } else {
          this.grounded = true; this.y = wheelHeight; this.verticalSpeed = 0;
          this.landingRate = impact * 196.85;
          this.damage += Math.max(0, impact - 2.0) * 10;
          this.onEvent('touchdown');
          if (this.ring === 8) {
            this.touchdown = true;
            this.landingBonus = Math.round(clamp(1100 - impact * 100 - Math.abs(this.x) * 12, 200, 1100));
            const fuelBonus = Math.round(this.fuel * 3);
            const expressBonus = this.mission === 'express' && this.time < 240 ? 500 : 0;
            this.score += this.landingBonus + fuelBonus + expressBonus - this.damage * 5;
            this.finish(false);
          } else this.say('Safe touchdown. Your remaining rings are still waiting.', 6);
        }
      }
    }
    if (this.ring < 8 && !this.grounded && this.mode === 'play') {
      const t = this.target();
      const dx = this.x - previous[0], dy = this.y - previous[1], dz = this.z - previous[2];
      const length2 = dx * dx + dy * dy + dz * dz;
      const u = clamp(((t[0] - previous[0]) * dx + (t[1] - previous[1]) * dy + (t[2] - previous[2]) * dz) / Math.max(0.001, length2), 0, 1);
      const miss = Math.hypot(previous[0] + dx * u - t[0], previous[1] + dy * u - t[1], previous[2] + dz * u - t[2]);
      if (miss < RING.radius - 4) {
        const precision = Math.round((1 - miss / RING.radius) * 100);
        this.combo = this.time - this.lastRingTime < 24 ? this.combo + 1 : 1;
        const earned = RING.points + precision + Math.min(4, this.combo - 1) * 25;
        this.score += earned; this.ringScore += earned;
        this.ring++; this.lastRingTime = this.time;
        this.say(this.ring === 8 ? 'Route complete. Return to runway 18. Gear G, flaps F, 70 knots.' : `Checkpoint ${this.ring} / 8. +${earned} | Precision ${precision}%`, 5);
        this.onEvent('ring');
      }
    }
    if (this.y > 2300) this.say('Service ceiling. Ease the nose down.', 2);
    if (Math.abs(this.x) > 4700 || this.z > 6500 || this.z < -4600) this.finish(true, 'Beyond the chart. Stay inside the alpine valley.');
    if (this.mission === 'express' && this.time > 240) this.say('Express window closed. Deliver safely to bank the route score.', 3);
  }

  stage(name) {
    this.reset();
    this.best = 0;
    if (name === 'start') return;
    Object.assign(this, { mode: 'play', grounded: false, airborne: true, throttle: 0.76, flaps: false, gear: false, speed: 62, fuel: 86, time: 68, score: 325, ringScore: 325 });
    if (name === 'play') Object.assign(this, { x: -70, y: 225, z: 1330, heading: -0.27, pitch: 0.09, bank: 0.16, ring: 1, message: 'Mirror lake. Hold your line through the amber ring.', messageTime: 20 });
    if (name === 'approach') Object.assign(this, { x: 6, y: 70, z: 850, heading: Math.PI + 0.01, pitch: -0.065, bank: -0.025, speed: 36, throttle: 0.27, gear: true, flaps: true, ring: 8, score: 2765, ringScore: 2765, time: 184, fuel: 73, verticalSpeed: -2.2, message: 'Runway 18. Cleared to land. Keep it gentle.', messageTime: 20 });
    if (name === 'end') Object.assign(this, { x: 1.2, y: 24.7, z: 165, heading: Math.PI, pitch: 0.025, speed: 24, throttle: 0, gear: true, flaps: true, ring: 8, grounded: true, time: 203, fuel: 72, score: 3948, ringScore: 2765, landingBonus: 967, landingRate: 176, mode: 'complete', message: 'Mail delivered. Welcome home, courier.', messageTime: 99 });
    this.ground = terrainHeight(this.x, this.z);
  }
}
