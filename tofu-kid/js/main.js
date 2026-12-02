// Visualizador de modelos/cenários (fase de modelagem). O jogo em si entra no Marco 1.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import * as village from './scenes/village.js';
import * as city from './scenes/city.js';
import * as lineup from './scenes/lineup.js';
import { canvasTex } from './models/util.js';

const SCENES = {
  vila: [village.buildVillage, village.sky],
  cidade: [city.buildCity, city.sky],
  personagens: [lineup.buildLineup, lineup.sky],
};

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

scene.add(new THREE.HemisphereLight('#FFE8F0', '#6A5A7A', 1.6));
const sun = new THREE.DirectionalLight('#FFF2DD', 1.6); sun.position.set(5, 10, 8); scene.add(sun);

let current;
function load(name) {
  if (current) scene.remove(current.group);
  const [build, sky] = SCENES[name];
  current = build();
  scene.add(current.group);
  scene.background = canvasTex(4, 256, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    sky.forEach((c, i) => grd.addColorStop(i / (sky.length - 1), c));
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  });
  scene.fog = new THREE.Fog(sky.at(-1), 30, 70);
  const [fx, fy, fz] = current.focus;
  controls.target.set(fx, fy, fz);
  camera.position.set(fx, fy + 2.5, fz + 14);
  document.querySelectorAll('#ui button').forEach((b) => b.classList.toggle('on', b.dataset.s === name));
}

document.querySelectorAll('#ui button').forEach((b) => (b.onclick = () => load(b.dataset.s)));
load(new URLSearchParams(location.search).get('cena') ?? 'vila');

function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  for (const o of current.anim) o.userData.update(t, dt);
  controls.update();
  renderer.render(scene, camera);
});
