// Seam · estudo. Tela de carregamento que se parte, hero com o título rachado, rolagem suave (Lenis), entradas por
// marco, o título do painel que sai do quadro de seleção, perguntas em acordeão e o vaso de kintsugi em 3D no fim.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);
const calmo = document.documentElement.classList.contains('calmo');
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

function aleatorio(semente) {
  let s = semente;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}
// uma fenda em zigue-zague, em porcentagem: vertical (x varia em volta de 'meio') ou horizontal
function zigue(semente, { n = 9, meio = 50, desvio = 7, vertical = true } = {}) {
  const r = aleatorio(semente);
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * 100;
    const d = meio + (r() - 0.5) * desvio * 2;
    pts.push(vertical ? [d, t] : [t, d]);
  }
  pts[0][vertical ? 1 : 0] = -2; pts[n][vertical ? 1 : 0] = 102;
  return pts;
}
const emTexto = (pts) => pts.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
const comprimento = (pts) => pts.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);

// ---- rolagem suave ----
let lenis = null;
if (!calmo) {
  lenis = new Lenis({ duration: 1.1, easing: (t) => 1 - Math.pow(1 - t, 4) });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
$$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const alvo = a.getAttribute('href');
  if (alvo.length < 2 || !lenis) return;
  e.preventDefault();
  lenis.scrollTo(alvo, { offset: -40 });
}));

// relógio do topo
const hora = $('[data-hora]');
const tique = () => { hora.textContent = 'SP ' + new Date().toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo' }); };
tique(); setInterval(tique, 1000);

// o topo sai quando a página desce e volta quando sobe
const topo = $('[data-topo]');
let ultimo = 0;
addEventListener('scroll', () => {
  const y = scrollY;
  topo.classList.toggle('is-fora', y > 240 && y > ultimo);
  ultimo = y;
}, { passive: true });

// ---- hero: o título partido por uma fenda diagonal ----
const partido = $('[data-partido]');
const fendaHero = (() => {
  const r = aleatorio(23);
  const pts = [];
  const n = 12;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push([-2 + t * 104, 20 + t * 62 + (r() - 0.5) * 16]);
  }
  return pts;
})();
const linhaHero = $('[data-fenda-linha]');
linhaHero.setAttribute('points', emTexto(fendaHero));
const contorno = emTexto(fendaHero).split(' ').map((p) => p.split(',').map((v) => v + '%').join(' ')).join(', ');
$('[data-parte="a"]').style.clipPath = `polygon(-5% -5%, ${contorno}, 105% -5%)`;
$('[data-parte="b"]').style.clipPath = `polygon(${contorno}, 105% 105%, -5% 105%)`;
// a fenda se desenha da esquerda para a direita (recorte no svg: o traço não escala, então o dash não serve)
const svgHero = linhaHero.ownerSVGElement;
gsap.set(svgHero, { clipPath: calmo ? 'inset(-10% -10% -10% -10%)' : 'inset(-10% 110% -10% -10%)' });
if (calmo) gsap.set('[data-parte="b"]', { x: 10, y: 8 });

const heroVideo = $('[data-hero-video]');
new IntersectionObserver(([e]) => { if (calmo) return; e.isIntersecting ? heroVideo.play().catch(() => {}) : heroVideo.pause(); }).observe(heroVideo);
function abreHero() {
  if (calmo) return;
  heroVideo.play().catch(() => {});
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.from('.hero__fundo video', { scale: 1.18, duration: 2.2 }, 0)
    .from('.hero__veu', { opacity: 0.4, duration: 1.4 }, 0)
    .from('.partido__t', { yPercent: 30, opacity: 0, duration: 1.2 }, 0.1)
    .to(svgHero, { clipPath: 'inset(-10% -10% -10% -10%)', duration: 0.9, ease: 'power2.inOut' }, 0.7)
    .to('[data-parte="b"]', { x: 14, y: 10, rotate: 0.6, duration: 0.9, ease: 'back.out(3)' }, 1.45)
    .from('.hero__txt > *', { y: 24, opacity: 0, duration: 1, stagger: 0.08 }, 1.1)
    .from('[data-alvo]', { scale: 1.6, opacity: 0, duration: 0.9 }, 1.5)
    .from('[data-alvo] .etq', { x: -10, opacity: 0, duration: 0.6 }, 2.0);
  // com a rolagem: o olho desce mais devagar e as metades do título se afastam
  gsap.to('.hero__fundo video', { yPercent: 10, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('[data-parte="b"]', { x: 60, y: 34, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  // o alvo segue o mouse de leve
  if (matchMedia('(hover: hover)').matches) {
    const alvo = $('[data-alvo]');
    const ax = gsap.quickTo(alvo, 'x', { duration: 1.2, ease: 'expo.out' });
    const ay = gsap.quickTo(alvo, 'y', { duration: 1.2, ease: 'expo.out' });
    $('.hero').addEventListener('pointermove', (e) => {
      ax((e.clientX / innerWidth - 0.5) * 60);
      ay((e.clientY / innerHeight - 0.5) * 40);
    });
  }
}

// ---- tela de carregamento: conta até 100 enquanto a foto e as fontes chegam, a fenda desce e a tela se parte ----
function carrega() {
  const carga = $('[data-carga]');
  if (calmo || !carga) { carga?.classList.add('is-fim'); abreHero(); return; }
  document.documentElement.style.overflow = 'hidden';
  lenis?.stop();
  const pts = zigue(5, { n: 10, meio: 50, desvio: 6 });
  const linha = $('[data-carga-fenda]');
  linha.setAttribute('points', emTexto(pts));
  const svgC = linha.ownerSVGElement;
  gsap.set(svgC, { clipPath: 'inset(0% 0% 100% 0%)' });
  const contornoC = pts.map(([x, y]) => `${x}% ${y}%`).join(', ');
  const [ma, mb] = $$('.carga__metade', carga);
  ma.style.clipPath = `polygon(-1% -2%, ${contornoC}, -1% 102%)`;
  mb.style.clipPath = `polygon(101% -2%, ${contornoC}, 101% 102%)`;

  const num = $('[data-carga-num]');
  const estado = { v: 0 };
  const video = $('[data-hero-video]');
  const pronto = Promise.all([
    video.readyState >= 3 ? 0 : new Promise((r) => video.addEventListener('canplay', r, { once: true })),
    document.fonts.ready,
    new Promise((r) => setTimeout(r, 1300)), // um mínimo para a contagem ser lida
  ]);
  gsap.to(svgC, { clipPath: 'inset(0% 0% 18% 0%)', duration: 1.3, ease: 'power2.out' });
  const sobe = gsap.to(estado, { v: 86, duration: 1.3, ease: 'power2.out', onUpdate: () => { num.textContent = String(Math.round(estado.v)).padStart(3, '0'); } });
  const limite = new Promise((r) => setTimeout(r, 4500)); // nunca prende a pessoa
  Promise.race([pronto, limite]).then(() => {
    sobe.kill();
    gsap.timeline()
      .to(estado, { v: 100, duration: 0.45, ease: 'power2.out', onUpdate: () => { num.textContent = String(Math.round(estado.v)).padStart(3, '0'); } })
      .to(svgC, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.4, ease: 'power3.in' }, 0.1)
      .to('.carga__num, .carga__marca', { opacity: 0, duration: 0.3 }, 0.7)
      .to(ma, { xPercent: -100, duration: 1.1, ease: 'expo.inOut' }, 0.85)
      .to(mb, { xPercent: 100, duration: 1.1, ease: 'expo.inOut' }, 0.85)
      .to(linha, { opacity: 0, duration: 0.3 }, 0.9)
      .add(() => abreHero(), 1.05)
      .add(() => {
        carga.classList.add('is-fim');
        document.documentElement.style.overflow = '';
        lenis?.start();
        ScrollTrigger.refresh();
      });
  });
}
scrollTo(0, 0);
lenis?.scrollTo(0, { immediate: true, force: true });
carrega();

// ---- entradas por marco ----
const entra = ['.logos__lista li', '.problema__foto', '.problema__txt > *', '.como__t', '.passo', '.ui', '.voz', '.precos__t', '.plano', '.perguntas > h2', '.p', '.final__txt > *'];
if (!calmo) {
  entra.forEach((sel) => $$(sel).forEach((el) => el.setAttribute('data-entra', '')));
  ScrollTrigger.batch('[data-entra]', {
    start: 'top 88%',
    once: true,
    onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 1, ease: 'expo.out', stagger: 0.08 }),
  });
}

// ---- "Toda IA / racha.": as metades se juntam e a costura de ouro fecha a fenda ----
const costura = $('[data-costura]');
if (costura && !calmo) {
  gsap.timeline({ scrollTrigger: { trigger: costura, start: 'top 80%', end: 'top 35%', scrub: 0.6 } })
    .fromTo('.costura__a', { x: -40, y: -10 }, { x: 0, y: 0, ease: 'none' }, 0)
    .fromTo('.costura__b', { x: 60, y: 14 }, { x: 0, y: 0, ease: 'none' }, 0)
    .fromTo(costura, { '--costura': 0 }, { '--costura': 1, ease: 'none' }, 0.3);
} else if (costura) costura.style.setProperty('--costura', 1);

// ---- números que contam ----
$$('[data-conta]').forEach((el) => {
  const fim = +el.dataset.conta;
  if (calmo) { el.textContent = fim; return; }
  ScrollTrigger.create({
    trigger: el, start: 'top 90%', once: true,
    onEnter: () => gsap.to({ v: 0 }, { v: fim, duration: 1.6, ease: 'power3.out', onUpdate() { el.textContent = Math.round(this.targets()[0].v); } }),
  });
});

// ---- painel: o título nasce pequeno dentro do quadro de seleção e cresce até sair dele, deixando contornos ----
const estoura = $('[data-estoura]');
if (estoura) {
  const t = $('[data-estoura-t]');
  const quadro = $('[data-estoura-quadro]');
  const med = $('[data-estoura-med]');
  const INI = 0.42, FIM = 1;
  // o quadro de seleção acompanha o título enquanto ele cresce (como redimensionar uma caixa de texto no Figma);
  // no fim ele é "solto" e o quadro some
  // a medida é lida a cada quadro (o transform não muda offsetWidth, e a fonte pode chegar depois)
  addEventListener('resize', () => desenha(gsap.getProperty(t, 'scale')));
  document.fonts.ready.then(() => desenha(gsap.getProperty(t, 'scale')));
  function desenha(s) {
    const w = t.offsetWidth, h = t.offsetHeight;
    gsap.set(quadro, { width: w * s + 24, height: h * s + 24 });
    med.textContent = `W ${Math.round(w * s)} × H ${Math.round(h * s)}`;
  }
  if (calmo) { gsap.set(quadro, { opacity: 0 }); }
  else {
    gsap.set(t, { scale: INI });
    desenha(INI);
    gsap.timeline({
      scrollTrigger: { trigger: estoura, start: 'top 85%', end: 'top 30%', scrub: 0.5 },
      onUpdate: () => desenha(gsap.getProperty(t, 'scale')),
    })
      .to(t, { scale: FIM, ease: 'power1.inOut', duration: 1 }, 0)
      .to(quadro, { opacity: 0, duration: 0.12 }, 0.92);
  }
}

// ---- o painel: a linha da falha acende, o alerta entra; o botão aplica o conserto ----
const ui = $('[data-ui]');
const linhaUi = $('[data-fenda-linha-ui]');
ScrollTrigger.create({
  trigger: ui, start: 'top 60%', once: true,
  onEnter: () => {
    linhaUi.classList.add('is-acesa');
    if (!calmo) gsap.from('[data-alerta] > *', { opacity: 0, x: 16, duration: 0.8, stagger: 0.08, ease: 'expo.out', delay: 0.3 });
  },
});
$('[data-costurar]').addEventListener('click', (e) => {
  ui.classList.add('is-costurada');
  linhaUi.classList.remove('is-acesa');
  e.currentTarget.hidden = true;
  $('[data-ok]').hidden = false;
});

// ---- perguntas: uma aberta por vez, com a altura animada ----
const perguntas = $$('[data-perguntas] .p');
const fecha = (p) => {
  const b = $('button', p), r = $('.p__r', p);
  if (b.getAttribute('aria-expanded') !== 'true') return;
  b.setAttribute('aria-expanded', 'false');
  if (calmo) { r.hidden = true; return; }
  gsap.to(r, { height: 0, duration: 0.6, ease: 'expo.inOut', onComplete: () => { r.hidden = true; gsap.set(r, { clearProps: 'height' }); } });
  gsap.to($('p', r), { opacity: 0, y: -8, duration: 0.3 });
};
const abre = (p) => {
  const b = $('button', p), r = $('.p__r', p);
  b.setAttribute('aria-expanded', 'true');
  r.hidden = false;
  if (calmo) return;
  gsap.fromTo(r, { height: 0 }, { height: 'auto', duration: 0.7, ease: 'expo.inOut' });
  gsap.fromTo($('p', r), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.7, delay: 0.2, ease: 'expo.out' });
};
perguntas.forEach((p) => $('button', p).addEventListener('click', () => {
  const aberta = $('button', p).getAttribute('aria-expanded') === 'true';
  perguntas.forEach((o) => o !== p && fecha(o));
  aberta ? fecha(p) : abre(p);
}));
if (perguntas[0]) abre(perguntas[0]);

// ---- o vaso 3D: só carrega quando a seção final se aproxima ----
const tela = $('[data-placa]');
new IntersectionObserver(async (es, io) => {
  if (!es.some((e) => e.isIntersecting)) return;
  io.disconnect();
  const { iniciaVaso } = await import('./vaso.js');
  iniciaVaso(tela, { calmo });
}, { rootMargin: '600px' }).observe(tela);
