// A hand-built high-wing courier, with animated control surfaces and retracting gear.
import * as THREE from 'three';

export function createAircraft() {
  const plane = new THREE.Group();
  const ivory = new THREE.MeshStandardMaterial({ color: '#f8eace', roughness: 0.54, metalness: 0.12 });
  const orange = new THREE.MeshStandardMaterial({ color: '#e65d37', roughness: 0.45, metalness: 0.12 });
  const dark = new THREE.MeshStandardMaterial({ color: '#263e46', roughness: 0.55, metalness: 0.4 });
  const glass = new THREE.MeshStandardMaterial({ color: '#4e9da7', roughness: 0.16, metalness: 0.65 });
  const tire = new THREE.MeshStandardMaterial({ color: '#18282d', roughness: 0.94 });
  function mesh(geo, mat, x = 0, y = 0, z = 0, parent = plane) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m;
  }
  function box(w, h, d, mat, x, y, z, parent = plane) {
    return mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent);
  }
  function strut(a, b, r = 0.1, mat = dark, parent = plane) {
    const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b);
    const m = mesh(new THREE.CylinderGeometry(r, r, p.distanceTo(q), 7), mat, 0, 0, 0, parent);
    m.position.copy(p).add(q).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.sub(p).normalize());
    return m;
  }
  const fuselage = mesh(new THREE.SphereGeometry(1, 24, 14), ivory, 0, 0.1, -0.2);
  fuselage.scale.set(1.12, 1.16, 6.5);
  const belly = mesh(new THREE.SphereGeometry(1, 20, 10), orange, 0, -0.32, 0.1);
  belly.scale.set(1.14, 0.8, 5.8);
  const cowling = mesh(new THREE.CylinderGeometry(0.9, 1.05, 2.1, 20), orange, 0, 0.1, 4.3);
  cowling.rotation.x = Math.PI / 2;
  const cockpit = mesh(new THREE.SphereGeometry(1, 20, 14), glass, 0, 1.02, 1.05);
  cockpit.scale.set(0.96, 0.84, 2.08);
  strut([-0.94, 0.9, 2.3], [-0.7, 1.77, 1.8], 0.075, ivory);
  strut([0.94, 0.9, 2.3], [0.7, 1.77, 1.8], 0.075, ivory);
  box(20, 0.24, 2.5, ivory, 0, 1.75, 0.15);
  box(1.65, 0.27, 2.55, orange, -9.25, 1.76, 0.15);
  box(1.65, 0.27, 2.55, orange, 9.25, 1.76, 0.15);
  box(6.8, 0.2, 1.65, ivory, 0, 0.82, -4.9);
  box(1.1, 0.23, 1.72, orange, -2.9, 0.83, -4.9);
  box(1.1, 0.23, 1.72, orange, 2.9, 0.83, -4.9);
  const fin = box(0.22, 2.65, 2.1, orange, 0, 1.3, -5.05);
  fin.rotation.x = -0.23;
  for (const s of [-1, 1]) {
    strut([s * 0.65, -0.3, 0], [s * 6.2, 1.65, 0.5], 0.09, ivory);
    box(0.16, 0.035, 1.1, dark, s * 4.0, 1.9, 0.2);
    box(0.16, 0.035, 1.1, dark, s * 4.6, 1.9, 0.2);
    const light = new THREE.MeshBasicMaterial({ color: s < 0 ? '#ff7755' : '#6affbd' });
    mesh(new THREE.SphereGeometry(0.15, 8, 6), light, s * 10.1, 1.8, 0.6);
  }
  const gear = new THREE.Group(); plane.add(gear);
  for (const s of [-1, 1]) {
    strut([s * 0.5, -0.5, 1.3], [s * 1.7, -2.05, 1.7], 0.11, dark, gear);
    const wheel = mesh(new THREE.CylinderGeometry(0.59, 0.59, 0.42, 18), tire, s * 1.75, -2.0, 1.7, gear);
    wheel.rotation.z = Math.PI / 2;
    const hub = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.45, 12), ivory, s * 1.75, -2, 1.7, gear);
    hub.rotation.z = Math.PI / 2;
  }
  const tailwheel = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.25, 12), tire, 0, -0.9, -5.1, gear);
  tailwheel.rotation.z = Math.PI / 2;
  const prop = new THREE.Group(); prop.position.set(0, 0.12, 5.55); plane.add(prop);
  const spinner = mesh(new THREE.ConeGeometry(0.43, 1.0, 16), ivory, 0, 0, 0.3, prop);
  spinner.rotation.x = Math.PI / 2;
  box(0.23, 4.5, 0.11, dark, 0, 0, 0, prop);
  const blur = mesh(new THREE.CircleGeometry(2.3, 40), new THREE.MeshBasicMaterial({ color: '#dbe8da', transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false }), 0, 0, 0.03, prop);
  const flaps = [];
  for (const s of [-1, 1]) {
    const f = box(5.0, 0.1, 0.65, orange, s * 4, 1.7, -1.25); flaps.push(f);
  }
  const labelCanvas = document.createElement('canvas');
  labelCanvas.width = 512; labelCanvas.height = 128;
  const c = labelCanvas.getContext('2d');
  c.fillStyle = '#30474b'; c.font = 'bold 66px monospace'; c.textAlign = 'center';
  c.fillText('AC-08', 256, 90);
  const labelMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(labelCanvas), transparent: true, side: THREE.DoubleSide });
  const label = mesh(new THREE.PlaneGeometry(3.8, 1), labelMat, -5.5, 1.9, 0.2);
  label.rotation.x = -Math.PI / 2;
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: '#142d2c', transparent: true, opacity: 0.19, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(9, 5, 1);
  return {
    plane, shadow,
    update(flight, time) {
      plane.position.set(flight.x, flight.y, flight.z);
      plane.rotation.set(-flight.pitch, flight.heading, flight.bank, 'YXZ');
      gear.scale.y = flight.gear ? 1 : 0.12;
      flaps.forEach(f => { f.rotation.x = flight.flaps ? -0.3 : 0; });
      prop.rotation.z = time * (20 + flight.throttle * 100);
      blur.visible = flight.throttle > 0.08;
      shadow.position.set(flight.x, flight.ground + 0.9, flight.z);
      shadow.material.opacity = Math.max(0, 0.2 - (flight.y - flight.ground) / 550);
      shadow.rotation.z = -flight.heading;
    }
  };
}
