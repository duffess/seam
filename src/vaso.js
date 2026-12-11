// O vaso de kintsugi: porcelana clara partida em cacos (cada triângulo vai para a semente mais próxima), com uma
// camada de ouro por dentro que aparece pelas fendas. Conforme a seção sobe, os cacos voltam ao lugar e sobra só a
// linha de ouro. Leve: um torno (LatheGeometry), luz de estúdio pré-calculada (RoomEnvironment), sem sombras.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export function iniciaVaso(tela, { calmo = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas: tela, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const cena = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  cena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
  camera.position.set(0, 0.3, 7.6);
  camera.lookAt(0, 0, 0);
  const chave = new THREE.DirectionalLight(0xfff0d8, 1.6);
  chave.position.set(-3, 4, 4);
  cena.add(chave);

  // o perfil do vaso (raio, altura), girado no torno
  const perfil = [[0.0, -1.3], [0.5, -1.3], [0.62, -1.22], [0.8, -0.9], [0.92, -0.45], [0.94, -0.05], [0.84, 0.4], [0.6, 0.8], [0.44, 1.02], [0.42, 1.2], [0.5, 1.34]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const curva = new THREE.SplineCurve(perfil);
  const pontos = curva.getPoints(110);
  const forma = new THREE.LatheGeometry(pontos, 200).toNonIndexed();
  const pos = forma.attributes.position;
  const nTri = pos.count / 3;

  // cacos: sementes espalhadas na superfície
  const r = (() => { let s = 31; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })();
  const sementes = Array.from({ length: 22 }, () => {
    const a = r() * Math.PI * 2, y = -1.2 + r() * 2.45;
    return new THREE.Vector3(Math.cos(a), y * 0.9, Math.sin(a));
  });
  const dono = new Int16Array(nTri);
  const c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let t = 0; t < nTri; t++) {
    c.set(0, 0, 0);
    for (let k = 0; k < 3; k++) c.add(v.fromBufferAttribute(pos, t * 3 + k));
    c.divideScalar(3);
    const n = new THREE.Vector3(c.x, c.y * 0.9, c.z);
    let melhor = 0, d = Infinity;
    sementes.forEach((s, i) => { const q = s.distanceToSquared(n); if (q < d) { d = q; melhor = i; } });
    dono[t] = melhor;
  }
  // cada caco sai na direção da sua semente (para fora do eixo)
  const saida = sementes.map((s) => new THREE.Vector3(s.x, s.y * 0.35, s.z).normalize());
  const original = pos.array.slice();

  const porcelana = new THREE.Mesh(forma, new THREE.MeshPhysicalMaterial({
    color: 0xefece4, roughness: 0.28, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12, side: THREE.DoubleSide, flatShading: false,
  }));
  const ouro = new THREE.Mesh(
    new THREE.LatheGeometry(pontos.map((p) => new THREE.Vector2(Math.max(0, p.x - 0.02), p.y)), 120),
    new THREE.MeshStandardMaterial({ color: 0xd8b25a, metalness: 1, roughness: 0.22, emissive: 0x3a2604, side: THREE.DoubleSide }),
  );
  const grupo = new THREE.Group();
  grupo.add(ouro, porcelana);
  cena.add(grupo);

  function abre(q) {
    const a = pos.array;
    for (let t = 0; t < nTri; t++) {
      const s = saida[dono[t]];
      for (let k = 0; k < 3; k++) {
        const i = (t * 3 + k) * 3;
        a[i] = original[i] + s.x * q;
        a[i + 1] = original[i + 1] + s.y * q;
        a[i + 2] = original[i + 2] + s.z * q;
      }
    }
    pos.needsUpdate = true;
    forma.computeVertexNormals();
  }

  function ajusta() {
    const w = tela.clientWidth, h = tela.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const largo = w > 960;
    grupo.position.set(largo ? 1.35 : 0, largo ? -0.05 : -0.55, 0);
    grupo.scale.setScalar(largo ? 0.78 : 0.6);
  }
  ajusta();
  addEventListener('resize', ajusta);

  const secao = tela.parentElement;
  let mx = 0, my = 0, visivel = true, ultimoQ = -1;
  addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });
  new IntersectionObserver((es) => { visivel = es[0].isIntersecting; }).observe(secao);

  const relogio = new THREE.Clock();
  let ry = 0, rx = 0;
  function quadro() {
    requestAnimationFrame(quadro);
    if (!visivel) return;
    const t = relogio.getElapsedTime();
    const caixa = secao.getBoundingClientRect();
    // 0 quando a seção encosta no pé da tela, 1 quando o topo dela chega a um terço da tela
    const p = Math.min(1, Math.max(0, (innerHeight - caixa.top) / (innerHeight * 0.75)));
    const q = calmo ? 0.012 : 0.012 + 0.22 * Math.pow(1 - p, 1.6);
    if (Math.abs(q - ultimoQ) > 0.0004) { abre(q); ultimoQ = q; }
    if (!calmo) {
      ry += ((t * 0.18 + mx * 0.6) - ry) * 0.05;
      rx += ((my * 0.18) - rx) * 0.05;
      grupo.rotation.set(rx, ry, 0.08);
      grupo.position.y = (tela.clientWidth > 960 ? -0.05 : -0.55) + Math.sin(t * 0.8) * 0.03;
    }
    renderer.render(cena, camera);
  }
  quadro();
}
