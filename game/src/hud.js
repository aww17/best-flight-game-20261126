// Illuminated flight instruments, route chart and diegetic courier dispatch interface.
import * as THREE from 'three';
import { RING_COURSE, RING_NAMES } from './config.js';

const tau = Math.PI * 2;
const el = id => document.getElementById(id);
const pad = (v, n) => String(Math.max(0, Math.round(v))).padStart(n, '0');
const compass = h => ((-h * 180 / Math.PI) % 360 + 360) % 360;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const amber = '#f5cb78', ink = '#d5e7d8', muted = '#829e94';

function needle(c, angle, length, color = '#f2b76b') {
  c.save(); c.rotate(angle);
  c.fillStyle = color; c.shadowColor = color; c.shadowBlur = 5;
  c.beginPath(); c.moveTo(-2, 7); c.lineTo(0, -length); c.lineTo(2, 7); c.fill();
  c.shadowBlur = 0; c.fillStyle = '#e3d6ad'; c.beginPath(); c.arc(0, 0, 3.5, 0, tau); c.fill(); c.restore();
}

function bezel(c, r, name) {
  c.shadowColor = '#0008'; c.shadowBlur = 8; c.shadowOffsetY = 3;
  let grad = c.createLinearGradient(-r, -r, r, r);
  grad.addColorStop(0, '#6d8177'); grad.addColorStop(.2, '#31464a'); grad.addColorStop(.65, '#0c1b22'); grad.addColorStop(1, '#6a8075');
  c.fillStyle = grad; c.beginPath(); c.arc(0, 0, r + 4, 0, tau); c.fill();
  c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.fillStyle = '#0a1c23'; c.beginPath(); c.arc(0, 0, r, 0, tau); c.fill();
  c.strokeStyle = '#829f7e55'; c.lineWidth = 1; c.stroke();
  c.fillStyle = '#a5bbb0'; c.font = '7px monospace'; c.textAlign = 'center'; c.fillText(name, 0, r + 15);
}

function scale(c, r, max, step, minor = 5) {
  for (let v = 0; v <= max; v += minor) {
    const a = -Math.PI * .76 + v / max * Math.PI * 1.52;
    c.save(); c.rotate(a);
    c.strokeStyle = v % step === 0 ? '#c9dec9' : '#6b9481'; c.lineWidth = v % step === 0 ? 1.4 : .7;
    c.beginPath(); c.moveTo(0, -r + 4); c.lineTo(0, -r + (v % step === 0 ? 10 : 7)); c.stroke();
    c.restore();
    if (v % step === 0) {
      c.fillStyle = '#bcd9bf'; c.font = '8px monospace';
      c.fillText(String(v), Math.sin(a) * (r - 17), -Math.cos(a) * (r - 17) + 3);
    }
  }
}

export class HUD {
  constructor() {
    this.canvas = el('instruments'); this.c = this.canvas.getContext('2d');
    this.map = el('map').getContext('2d');
    this.ids = {};
    ['speed','altitude','heading','phase','timer','objective','ring-count','score','target-label','target-name','target-distance','target-arrow','flight-message','message-text','warning','camera-label','airframe','gear-state','flaps-state','gear-button','flaps-button','brake-state'].forEach(id => { this.ids[id] = el(id); });
    el('ring-progress').innerHTML = '<i></i>'.repeat(8);
    this.progress = [...el('ring-progress').children];
    this.lastMode = '';
  }

  instruments(f) {
    const canvas = this.canvas, c = this.c;
    const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = w * dpr; canvas.height = h * dpr; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
    const cell = w / 7, r = Math.min(40, cell * .40, h * .32), cy = h * .45;
    const alt = f.y * 3.28084, kts = f.speed * 1.94384;
    for (let i = 0; i < 7; i++) {
      c.save(); c.translate(cell * (i + .5), cy); c.textAlign = 'center';
      bezel(c, r, ['AIRSPEED / KTS','ATTITUDE','ALTIMETER / FT','HEADING','VERTICAL / FPM','THROTTLE / %','FUEL / %'][i]);
      if (i === 0) {
        c.strokeStyle = '#8ed7a3'; c.lineWidth = 3;
        c.beginPath(); c.arc(0, 0, r - 3, -.83 * Math.PI, .28 * Math.PI); c.stroke();
        scale(c, r, 180, 30, 10);
        c.fillStyle = muted; c.font = '6px monospace'; c.fillText('TRUE AIR', 0, 17);
        needle(c, -.76 * Math.PI + clamp(kts / 180, 0, 1) * 1.52 * Math.PI, r - 11);
      }
      if (i === 1) {
        c.save(); c.beginPath(); c.arc(0, 0, r - 3, 0, tau); c.clip();
        c.rotate(f.bank); c.translate(0, f.pitch * r * 1.9);
        const sky = c.createLinearGradient(0, -r * 2, 0, 0); sky.addColorStop(0, '#23627e'); sky.addColorStop(1, '#62a0a9');
        c.fillStyle = sky; c.fillRect(-r * 3, -r * 4, r * 6, r * 4);
        c.fillStyle = '#866d4b'; c.fillRect(-r * 3, 0, r * 6, r * 4);
        c.strokeStyle = '#e8e4bd'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-r * 3, 0); c.lineTo(r * 3, 0); c.stroke();
        c.strokeStyle = '#d7e4c999';
        for (let p = -2; p <= 2; p++) if (p) { c.beginPath(); c.moveTo(-10, p * 12); c.lineTo(10, p * 12); c.stroke(); }
        c.restore();
        c.strokeStyle = amber; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-23, 0); c.lineTo(-8, 0); c.lineTo(-5, 4); c.moveTo(23, 0); c.lineTo(8, 0); c.lineTo(5, 4); c.stroke();
        c.fillStyle = amber; c.beginPath(); c.arc(0, 0, 2, 0, tau); c.fill();
        c.fillStyle = '#e9eccd'; c.beginPath(); c.moveTo(0, -r + 6); c.lineTo(-3, -r + 12); c.lineTo(3, -r + 12); c.fill();
      }
      if (i === 2) {
        scale(c, r, 10, 2, 1);
        c.fillStyle = '#203b3f'; c.fillRect(-17, 11, 34, 12);
        c.fillStyle = ink; c.font = '9px monospace'; c.fillText(pad(alt, 4), 0, 20);
        needle(c, -.76 * Math.PI + (alt % 1000) / 1000 * Math.PI * 1.52, r - 12, '#dfecd0');
        needle(c, -.76 * Math.PI + alt / 10000 * Math.PI * 1.52, r * .5, amber);
      }
      if (i === 3) {
        c.save(); c.rotate(-compass(f.heading) * Math.PI / 180);
        for (let j = 0; j < 24; j++) {
          const a = j / 24 * tau;
          c.save(); c.rotate(a); c.strokeStyle = j % 6 ? '#7b9e8b' : amber; c.beginPath(); c.moveTo(0, -r + 4); c.lineTo(0, -r + 10); c.stroke(); c.restore();
          if (j % 6 === 0) { c.fillStyle = j === 0 ? amber : ink; c.font = '10px monospace'; c.fillText(['N','E','S','W'][j / 6], Math.sin(a) * (r - 18), -Math.cos(a) * (r - 18) + 3); }
        }
        c.restore();
        c.strokeStyle = '#e6e7ca'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, -12); c.lineTo(0, 13); c.moveTo(-10, 0); c.lineTo(10, 0); c.moveTo(-5, 9); c.lineTo(5, 9); c.stroke();
        c.fillStyle = amber; c.beginPath(); c.moveTo(0, -r + 4); c.lineTo(-3, -r - 1); c.lineTo(3, -r - 1); c.fill();
      }
      if (i === 4) {
        for (let j = -2; j <= 2; j++) {
          const a = j / 2 * Math.PI * .68;
          c.save(); c.rotate(a); c.strokeStyle = '#bfd5b9'; c.beginPath(); c.moveTo(0, -r + 4); c.lineTo(0, -r + 10); c.stroke(); c.restore();
          c.fillStyle = '#bdd5be'; c.font = '8px monospace'; c.fillText(String(j), Math.sin(a) * (r - 18), -Math.cos(a) * (r - 18) + 3);
        }
        c.fillStyle = muted; c.font = '6px monospace'; c.fillText('x1000', 0, 17);
        needle(c, clamp(f.verticalSpeed * 196.85 / 2000, -1, 1) * .68 * Math.PI, r - 11);
      }
      if (i === 5 || i === 6) {
        scale(c, r, 100, 25, 5);
        const value = i === 5 ? f.throttle * 100 : f.fuel;
        c.fillStyle = i === 6 && f.fuel < 20 ? '#ff9b70' : '#c0dfc2'; c.font = '9px monospace'; c.fillText(`${Math.round(value)}%`, 0, 20);
        needle(c, -.76 * Math.PI + value / 100 * 1.52 * Math.PI, r - 11, i === 6 ? '#aee3b4' : amber);
      }
      c.restore();
    }
  }

  route(f) {
    const c = this.map, w = c.canvas.width, h = c.canvas.height;
    c.clearRect(0, 0, w, h);
    const pos = (x, z) => [45 + (1050 - x) / 1650 * 355, 171 - (z + 500) / 3900 * 150];
    c.strokeStyle = '#91b8a118'; c.lineWidth = 1;
    for (let x = 15; x < w; x += 45) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    for (let y = 20; y < h; y += 35) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    c.fillStyle = '#439b9b39'; c.beginPath(); c.ellipse(...pos(-490, 1620), 34, 31, -.17, 0, tau); c.fill();
    c.strokeStyle = '#8db5a36b'; c.setLineDash([4, 5]); c.lineWidth = 2; c.beginPath();
    c.moveTo(...pos(0, 0)); RING_COURSE.forEach(r => c.lineTo(...pos(r[0], r[2]))); c.lineTo(...pos(0, 0)); c.stroke(); c.setLineDash([]);
    RING_COURSE.forEach((r, i) => { const [x, y] = pos(r[0], r[2]); c.strokeStyle = i < f.ring ? '#92d5b6' : i === f.ring ? amber : '#91aa9c'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, i === f.ring ? 6 : 3.5, 0, tau); c.stroke(); });
    const [rx, ry] = pos(0, 0); c.fillStyle = '#d2debd'; c.fillRect(rx - 2, ry - 12, 4, 25);
    const [px, py] = pos(f.x, f.z); c.save(); c.translate(px, py); c.rotate(-f.heading);
    c.fillStyle = amber; c.shadowColor = amber; c.shadowBlur = 9; c.beginPath(); c.moveTo(0, -9); c.lineTo(-6, 7); c.lineTo(0, 4); c.lineTo(6, 7); c.closePath(); c.fill(); c.restore();
    c.fillStyle = '#a8c4b2'; c.font = '12px monospace'; c.fillText('N', 433, 22);
  }

  update(f, camera) {
    const d = this.ids;
    const title = f.mode === 'title';
    if (this.lastMode !== f.mode) {
      document.body.classList.toggle('title', title);
      el('title-card').classList.toggle('hidden', !title);
      el('pause-card').classList.toggle('hidden', f.mode !== 'pause');
      el('result-card').classList.toggle('hidden', !['crash','complete'].includes(f.mode));
      el('best').textContent = `BEST ${pad(f.best, 5)}`;
      if (['crash','complete'].includes(f.mode)) this.result(f);
      this.lastMode = f.mode;
    }
    d.speed.textContent = pad(f.speed * 1.94384, 3);
    d.altitude.textContent = pad(f.y * 3.28084, 4);
    d.heading.textContent = pad(compass(f.heading), 3);
    d.timer.textContent = `${pad(Math.floor(f.time / 60),2)}:${pad(f.time % 60,2)}`;
    d.phase.textContent = f.ring === 8 ? '03 / HOMEBOUND' : f.airborne ? '02 / THE MAIL RUN' : '01 / DEPARTURE';
    d.objective.textContent = f.ring === 8 ? 'Land at Oberfeld / RWY 18' : title ? 'The morning mail run' : `${String(f.ring + 1).padStart(2,'0')} / ${RING_NAMES[f.ring]}`;
    d['ring-count'].textContent = `${f.ring} / 8 CHECKPOINTS`;
    d.score.textContent = `${pad(f.score, 5)} PTS`;
    this.progress.forEach((p, i) => { p.className = i < f.ring ? 'done' : i === f.ring ? 'next' : ''; });
    d['message-text'].textContent = f.message;
    d['flight-message'].style.opacity = f.messageTime > 0 ? '1' : '0';
    const agl = f.y - f.ground;
    d.warning.textContent = f.stall ? 'STALL / LOWER NOSE' : f.fuel < 18 ? 'LOW FUEL / RETURN HOME' : f.airborne && !f.grounded && agl < 24 ? 'TERRAIN / PULL UP' : '';
    d['camera-label'].textContent = ['CAM 01 / CHASE','CAM 02 / COCKPIT','CAM 03 / TOWER'][f.cameraMode];
    d.airframe.textContent = `AIRFRAME ${Math.max(0, Math.round(100 - f.damage))}%`;
    d['gear-state'].textContent = f.gear ? 'DOWN' : 'UP'; d['gear-button'].classList.toggle('active', f.gear);
    d['flaps-state'].textContent = f.flaps ? 'DOWN' : 'UP'; d['flaps-button'].classList.toggle('active', f.flaps);
    d['brake-state'].textContent = f.brakes ? 'BRAKES APPLIED' : 'BRAKE RELEASED';
    const target = new THREE.Vector3(...f.target()).project(camera);
    const visible = target.z < 1;
    const sx = (target.x * .5 + .5) * innerWidth, sy = (-target.y * .5 + .5) * innerHeight;
    d['target-label'].style.left = `${visible ? clamp(sx, 85, innerWidth - 285) : 460}px`;
    d['target-label'].style.top = `${visible ? clamp(sy - 42, 190, innerHeight - 240) : 190}px`;
    d['target-name'].textContent = f.ring < 8 ? RING_NAMES[f.ring].toUpperCase() : 'RUNWAY 18';
    d['target-distance'].textContent = `${(f.distance() / 1000).toFixed(2)} KM${visible ? '' : ' / TURN BACK'}`;
    d['target-arrow'].textContent = visible ? 'v' : '<';
    d['target-label'].classList.toggle('hidden', title || f.mode === 'complete' || f.mode === 'crash');
    this.instruments(f); this.route(f);
  }

  result(f) {
    const crash = f.mode === 'crash';
    el('result-eyebrow').textContent = crash ? 'SORTIE ENDED / FLIGHT RECORDER' : 'DELIVERY CONFIRMED / OBERFELD';
    el('result-title').innerHTML = crash ? 'A rough<br>day at work.' : 'Welcome<br>home, courier.';
    el('result-copy').textContent = crash ? f.message : 'All eight checkpoints. All the mail. One soft landing.';
    el('result-score').textContent = Math.round(f.score).toLocaleString('en-US');
    el('result-grade').textContent = crash ? 'REVIEW THE FLIGHT NOTES AND TRY AGAIN' : f.landingRate < 300 ? 'PRECISION LANDING / GOLD WINGS' : 'MAIL DELIVERED / SAFE LANDING';
    const rows = crash ? [['Checkpoints', `${f.ring} / 8`],['Flight time', `${Math.round(f.time)} sec`],['Personal best', pad(f.best,5)]] : [['Route + precision', Math.round(f.ringScore)],['Landing quality', `+${f.landingBonus}`],['Touchdown', `${Math.round(f.landingRate)} ft/min`]];
    el('result-details').innerHTML = rows.map(([k,v]) => `<div><span>${k}</span><strong>${v}</strong></div>`).join('');
  }
}
