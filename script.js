/**
 * ═══════════════════════════════════════════════════════════════
 *  CAJU FILMS — script.js  (V4)
 *  Interações cinematográficas. Zero dependências. Acessível.
 * ═══════════════════════════════════════════════════════════════
 *
 *  01. Utilitários          10. Manifesto (palavras ao rolar)
 *  02. Preloader            11. Processo (linha do tempo)
 *  03. Reveal ao rolar      12. Portfólio — filtros
 *  04. Navegação            13. Portfólio — modal
 *  05. Menu mobile          14. Briefing → WhatsApp
 *  06. Âncoras suaves       15. Cards → briefing
 *  07. Cursor               16. WhatsApp flutuante
 *  08. Magnético & tilt     17. Rodapé
 *  09. Hero (camadas, vídeo, timecode)
 */

'use strict';

/* ═══ 01. UTILITÁRIOS ═══════════════════════════════════════════ */
const $  = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const lerp  = (a, b, t) => a + (b - a) * t;

const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE    = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

const WA_NUMBER = '5531995989536';
const waLink = (msg) => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;

/** Um único loop de scroll (rAF) que chama todos os assinantes. */
const onScroll = (() => {
  const subs = [];
  let ticking = false;
  const run = () => { subs.forEach(fn => fn(window.scrollY)); ticking = false; };
  const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(run); } };
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request);
  return (fn) => { subs.push(fn); fn(window.scrollY); };
})();


/* ═══ 02. PRELOADER ═════════════════════════════════════════════ */
function initLoader() {
  const loader = $('#loader');
  const body = document.body;

  const finish = () => {
    if (loader) loader.classList.add('is-done');
    body.classList.remove('is-loading');
    // libera a entrada do hero logo após a cortina começar a subir
    setTimeout(() => body.classList.add('hero-ready'), REDUCED ? 0 : 250);
  };

  if (!loader || REDUCED) { finish(); return; }

  // Visitante recorrente na sessão vê uma versão curta
  const seen = sessionStorage.getItem('caju-intro');
  const minTime = seen ? 450 : 1650;
  sessionStorage.setItem('caju-intro', '1');

  const start = performance.now();
  let done = false;
  const go = () => {
    if (done) return; done = true;
    const wait = Math.max(0, minTime - (performance.now() - start));
    setTimeout(finish, wait);
  };
  if (document.readyState === 'complete') go();
  else window.addEventListener('load', go, { once: true });
  setTimeout(go, 2600); // nunca segura o visitante por muito tempo
}


/* ═══ 03. REVEAL AO ROLAR ═══════════════════════════════════════ */
function initReveal() {
  const els = $$('.reveal');
  if (REDUCED || !('IntersectionObserver' in window)) {
    els.forEach(el => el.classList.add('is-visible'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });
  els.forEach(el => io.observe(el));
}


/* ═══ 04. NAVEGAÇÃO ═════════════════════════════════════════════ */
function initNav() {
  const nav = $('#nav');
  if (!nav) return;
  const darkZones = $$('#processo, #projetos, .marquee, .site-footer');
  const links = $$('.nav-link');
  const sections = links.map(l => $(l.getAttribute('href'))).filter(Boolean);
  let lastY = window.scrollY;

  onScroll((y) => {
    const navH = nav.offsetHeight;
    nav.classList.toggle('is-scrolled', y > 40);

    // Esconde ao descer, mostra ao subir (após o hero)
    const goingDown = y > lastY + 4;
    const goingUp   = y < lastY - 4;
    if (y > window.innerHeight * 0.9 && goingDown && !document.body.classList.contains('is-locked')) nav.classList.add('is-hidden');
    if (goingUp || y < 120) nav.classList.remove('is-hidden');
    lastY = y;

    // Tema escuro quando a barra está sobre uma seção escura
    const probe = navH / 2;
    const overDark = darkZones.some(z => {
      const r = z.getBoundingClientRect();
      return r.top <= probe && r.bottom >= probe;
    });
    nav.classList.toggle('is-dark', y > 40 && overDark);

    // Link ativo
    let current = null;
    sections.forEach(s => {
      const r = s.getBoundingClientRect();
      if (r.top <= window.innerHeight * 0.4 && r.bottom > window.innerHeight * 0.4) current = s.id;
    });
    links.forEach(l => l.classList.toggle('is-active', l.dataset.section === current));
  });
}


/* ═══ 05. MENU MOBILE ═══════════════════════════════════════════ */
function initMobileMenu() {
  const burger  = $('#navBurger');
  const overlay = $('#navOverlay');
  if (!burger || !overlay) return;
  const links = $$('a', overlay);
  let open = false;

  const set = (state) => {
    open = state;
    burger.setAttribute('aria-expanded', String(state));
    burger.setAttribute('aria-label', state ? 'Fechar menu' : 'Abrir menu');
    overlay.classList.toggle('open', state);
    overlay.setAttribute('aria-hidden', String(!state));
    document.body.classList.toggle('is-locked', state);
    if (state) setTimeout(() => links[0] && links[0].focus(), 350);
  };

  burger.addEventListener('click', () => set(!open));
  links.forEach(a => a.addEventListener('click', () => set(false)));
  document.addEventListener('keydown', e => {
    if (!open) return;
    if (e.key === 'Escape') { set(false); burger.focus(); }
    if (e.key === 'Tab') {
      const items = [burger, ...links];
      const i = items.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); items[items.length - 1].focus(); }
      else if (!e.shiftKey && i === items.length - 1) { e.preventDefault(); items[0].focus(); }
    }
  });
  window.addEventListener('resize', () => { if (open && window.innerWidth > 860) set(false); });
}


/* ═══ 06. ÂNCORAS SUAVES ════════════════════════════════════════ */
function initAnchors() {
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const target = $(id);
    if (!target) return;
    e.preventDefault();
    const top = id === '#hero' ? 0 : target.getBoundingClientRect().top + window.scrollY - 20;
    window.scrollTo({ top, behavior: REDUCED ? 'auto' : 'smooth' });
    history.replaceState(null, '', id === '#hero' ? location.pathname : id);
  });
}


/* ═══ 07. CURSOR ════════════════════════════════════════════════ */
function initCursor() {
  const cursor = $('#cursor');
  const label  = $('#cursorLabel');
  if (!cursor || !FINE || REDUCED) return;

  let x = -100, y = -100, cx = x, cy = y;
  window.addEventListener('pointermove', (e) => {
    x = e.clientX; y = e.clientY;
    cursor.classList.add('is-visible');
  }, { passive: true });
  document.addEventListener('pointerleave', () => cursor.classList.remove('is-visible'));

  document.addEventListener('pointerover', (e) => {
    const view = e.target.closest('.project-open');
    const hover = e.target.closest('a, button, input, .chip');
    cursor.classList.toggle('is-view', !!view);
    cursor.classList.toggle('is-hover', !view && !!hover);
    label.textContent = view ? 'Ver' : '';
  });

  (function loop() {
    cx = lerp(cx, x, 0.2);
    cy = lerp(cy, y, 0.2);
    cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
    requestAnimationFrame(loop);
  })();
}


/* ═══ 08. MAGNÉTICO & TILT ══════════════════════════════════════ */
function initMagnetic() {
  if (!FINE || REDUCED) return;
  $$('.magnetic').forEach(el => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--bx', `${(e.clientX - r.left - r.width / 2) * 0.25}px`);
      el.style.setProperty('--by', `${(e.clientY - r.top - r.height / 2) * 0.35}px`);
    });
    el.addEventListener('pointerleave', () => {
      el.style.setProperty('--bx', '0px');
      el.style.setProperty('--by', '0px');
    });
  });
}

function initTilt() {
  $$('.tilt').forEach(el => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      el.style.setProperty('--mx', `${px * 100}%`);
      el.style.setProperty('--my', `${py * 100}%`);
      if (FINE && !REDUCED) {
        el.classList.add('is-tilting');
        el.style.setProperty('--rx', `${(0.5 - py) * 8}deg`);
        el.style.setProperty('--ry', `${(px - 0.5) * 8}deg`);
      }
    });
    el.addEventListener('pointerleave', () => {
      el.classList.remove('is-tilting');
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
    });
  });
}


/* ═══ 09. HERO — camadas, vídeo, timecode ═══════════════════════ */
function initHero() {
  const hero    = $('#hero');
  const content = $('#heroContent');
  const video   = $('#heroVideo');
  const layers  = $$('[data-depth]', hero || document);
  if (!hero) return;

  // Vídeo: some sem deixar rastro se o arquivo não existir
  if (video) {
    const source = $('source', video);
    const missing = () => video.classList.add('is-missing');
    if (source) source.addEventListener('error', missing);
    video.addEventListener('error', missing);
    video.addEventListener('playing', () => video.classList.add('is-playing'));
    if (REDUCED) video.removeAttribute('autoplay');
    else {
      const p = video.play();
      if (p && p.catch) p.catch(() => {});
    }
  }

  if (REDUCED) return;

  // Paralaxe por mouse
  let mx = 0, my = 0, tx = 0, ty = 0, scrollOff = 0;
  if (FINE) {
    hero.addEventListener('pointermove', (e) => {
      tx = e.clientX / window.innerWidth - 0.5;
      ty = e.clientY / window.innerHeight - 0.5;
    });
  }

  let heroVisible = true;
  new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; }).observe(hero);

  onScroll((y) => {
    scrollOff = Math.min(y, window.innerHeight);
    const p = scrollOff / window.innerHeight;
    if (content) {
      content.style.transform = `translate3d(0, ${scrollOff * 0.35}px, 0)`;
      content.style.opacity = String(1 - p * 1.3);
    }
    if (video) video.style.transform = `translate3d(0, ${scrollOff * 0.2}px, 0) scale(${1 + p * 0.08})`;
  });

  (function loop() {
    if (heroVisible) {
      mx = lerp(mx, tx, 0.06);
      my = lerp(my, ty, 0.06);
      layers.forEach(l => {
        const d = parseFloat(l.dataset.depth) || 0;
        l.style.transform = `translate3d(${mx * d}px, ${my * d + scrollOff * d * -0.004}px, 0)`;
      });
    }
    requestAnimationFrame(loop);
  })();

  // Timecode 24 fps
  const tc = $('#timecode');
  if (tc) {
    const t0 = performance.now();
    const pad = n => String(n).padStart(2, '0');
    setInterval(() => {
      if (!heroVisible) return;
      const f = Math.floor((performance.now() - t0) / (1000 / 24));
      const s = Math.floor(f / 24);
      tc.textContent = `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}:${pad(f % 24)}`;
    }, 1000 / 24);
  }
}


/* ═══ 10. MANIFESTO — palavras acendem ao rolar ═════════════════ */
function initManifesto() {
  const el = $('#manifesto');
  if (!el) return;
  const KEYS = ['convence.', 'escuta,', 'identidade', 'própria.'];
  const words = el.textContent.trim().split(/\s+/);
  el.innerHTML = words.map(w =>
    `<span class="w${KEYS.includes(w) ? ' key' : ''}">${w}</span>`
  ).join(' ');
  const spans = $$('.w', el);
  if (REDUCED) { spans.forEach(s => s.classList.add('on')); return; }

  onScroll(() => {
    const r = el.getBoundingClientRect();
    const vh = window.innerHeight;
    const p = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.35));
    const n = Math.round(p * spans.length);
    spans.forEach((s, i) => s.classList.toggle('on', i < n));
  });
}


/* ═══ 11. PROCESSO — linha do tempo preenchendo ═════════════════ */
function initSteps() {
  const wrap = $('#steps');
  const fill = $('#stepsFill');
  if (!wrap) return;
  const steps = $$('.step', wrap);

  onScroll(() => {
    const vh = window.innerHeight;
    const r = wrap.getBoundingClientRect();
    const p = clamp((vh * 0.8 - r.top) / (vh * 0.5));
    if (fill) fill.style.transform = `scaleX(${REDUCED ? 1 : p})`;
    const railVisible = fill && fill.offsetParent !== null;
    steps.forEach((s, i) => {
      const lit = railVisible
        ? p >= i / (steps.length - 1) - 0.001
        : s.getBoundingClientRect().top < vh * 0.72;
      s.classList.toggle('is-lit', lit);
    });
  });
}


/* ═══ 12. PORTFÓLIO — filtros ═══════════════════════════════════ */
function initFilters() {
  const buttons = $$('.filter');
  const cards = $$('.project-card');
  buttons.forEach(btn => btn.addEventListener('click', () => {
    const f = btn.dataset.filter;
    buttons.forEach(b => {
      const on = b === btn;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    cards.forEach(c => {
      const match = f === 'all' || c.dataset.cat.split(' ').includes(f);
      c.classList.toggle('is-filtered', !match);
      if (match) {
        c.classList.add('is-entering', 'is-visible');
        requestAnimationFrame(() => requestAnimationFrame(() => c.classList.remove('is-entering')));
      }
    });
  }));
}


/* ═══ 13. PORTFÓLIO — modal ═════════════════════════════════════ */
function initModal() {
  const modal = $('#modal');
  if (!modal) return;
  const media = $('#modalMedia');
  const cat   = $('#modalCat');
  const title = $('#modalTitle');
  const desc  = $('#modalDesc');
  const cta   = $('#modalCta');
  const close = $('.modal-close', modal);
  const cards = $$('.project-card');
  let current = -1;
  let lastFocus = null;

  const embed = (url) => {
    if (!url) return null;
    const yt = url.match(/(?:youtu\.be\/|v=|embed\/)([\w-]{11})/);
    if (yt) return `<iframe src="https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1&rel=0" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="Vídeo do projeto"></iframe>`;
    const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (vm) return `<iframe src="https://player.vimeo.com/video/${vm[1]}?autoplay=1&dnt=1" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="Vídeo do projeto"></iframe>`;
    if (/\.(mp4|webm)(\?|$)/i.test(url)) return `<video src="${url}" controls autoplay playsinline></video>`;
    return null;
  };

  const fill = (i) => {
    const card = cards[i];
    current = i;
    const t = $('.project-title', card).textContent.trim();
    title.textContent = t;
    cat.textContent = $('.project-cat', card).textContent.trim();
    desc.textContent = card.dataset.desc || '';
    const html = embed(card.dataset.video);
    if (html) media.innerHTML = html;
    else {
      const img = $('.project-thumb img', card);
      media.innerHTML = '';
      media.appendChild((img || $('.project-placeholder', card)).cloneNode(true));
    }
    cta.href = waLink(`Olá, Caju Films! Vi o projeto "${t}" no site e quero algo nesse nível para a minha marca. Podemos conversar?`);
  };

  const visibleIdx = () => cards.map((c, i) => c.classList.contains('is-filtered') ? -1 : i).filter(i => i >= 0);

  const open = (i) => {
    lastFocus = document.activeElement;
    fill(i);
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');
    setTimeout(() => close.focus(), 50);
  };
  const shut = () => {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-locked');
    setTimeout(() => { media.innerHTML = ''; }, 500); // para o vídeo
    if (lastFocus) lastFocus.focus();
  };
  const step = (dir) => {
    const list = visibleIdx();
    const pos = list.indexOf(current);
    fill(list[(pos + dir + list.length) % list.length]);
  };

  cards.forEach((c, i) => $('.project-open', c).addEventListener('click', () => open(i)));
  $$('[data-close]', modal).forEach(el => el.addEventListener('click', shut));
  $('#modalPrev').addEventListener('click', () => step(-1));
  $('#modalNext').addEventListener('click', () => step(1));
  document.addEventListener('keydown', (e) => {
    if (!modal.classList.contains('is-open')) return;
    if (e.key === 'Escape') shut();
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'Tab') {
      const f = $$('button, a[href], iframe, video', modal.querySelector('.modal-panel'));
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
}


/* ═══ 14. BRIEFING → WHATSAPP ═══════════════════════════════════ */
const Brief = (() => {
  const state = { tipo: '', prazo: '' };
  let form, preview, nome, empresa;

  const message = () => {
    const n = nome.value.trim();
    const e = empresa.value.trim();
    let msg = 'Olá, Caju Films!';
    if (n) msg += ` Sou ${n}${e ? `, da ${e}` : ''}.`;
    else if (e) msg += ` Falo em nome da ${e}.`;
    msg += state.tipo
      ? ` Quero conversar sobre um projeto de ${state.tipo}`
      : ' Quero conversar sobre um projeto';
    msg += state.prazo ? ` — ${state.prazo}.` : '.';
    msg += ' Cheguei pelo site.';
    return msg;
  };

  const render = () => {
    preview.textContent = `“${message()}”`;
    $$('.brief-step', form).forEach((fs, i) => {
      const done = i === 0 ? !!state.tipo : i === 1 ? !!state.prazo : !!nome.value.trim();
      fs.classList.toggle('is-done', done);
    });
  };

  const select = (group, value, flash = false) => {
    state[group] = state[group] === value && !flash ? '' : value;
    $$(`.chips[data-group="${group}"] .chip`, form).forEach(c => {
      const on = c.dataset.value === state[group];
      c.setAttribute('aria-pressed', String(on));
      if (on && flash) {
        c.classList.remove('is-flash'); void c.offsetWidth; c.classList.add('is-flash');
      }
    });
    render();
  };

  const init = () => {
    form = $('#brief');
    if (!form) return;
    preview = $('#briefPreview');
    nome = $('#briefNome');
    empresa = $('#briefEmpresa');

    $$('.chip', form).forEach(c => {
      c.setAttribute('aria-pressed', 'false');
      c.addEventListener('click', () => select(c.closest('.chips').dataset.group, c.dataset.value));
    });
    [nome, empresa].forEach(i => i.addEventListener('input', render));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const url = waLink(message());
      const w = window.open(url, '_blank', 'noopener');
      if (!w) window.location.href = url;
    });
    render();
  };

  return { init, select };
})();


/* ═══ 15. CARDS DE LINGUAGEM → BRIEFING ═════════════════════════ */
function initCardsToBrief() {
  $$('.card[data-type]').forEach(card => card.addEventListener('click', () => {
    Brief.select('tipo', card.dataset.type, true);
    const target = $('#brief');
    const top = target.getBoundingClientRect().top + window.scrollY - 100;
    window.scrollTo({ top, behavior: REDUCED ? 'auto' : 'smooth' });
  }));
}


/* ═══ 16. WHATSAPP FLUTUANTE ════════════════════════════════════ */
function initFloatWA() {
  const btn = $('#waFloat');
  const contato = $('#contato');
  if (!btn) return;
  onScroll((y) => {
    const r = contato ? contato.getBoundingClientRect() : null;
    const atContact = r && r.top < window.innerHeight * 0.75 && r.bottom > 0;
    btn.classList.toggle('is-visible', y > window.innerHeight * 0.8 && !atContact);
  });
}


/* ═══ 17. RODAPÉ & PROGRESSO ════════════════════════════════════ */
function initFooterAndProgress() {
  const bar  = $('#progress');
  const word = $('.footer-word');
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  onScroll((y) => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    if (word) {
      const r = word.getBoundingClientRect();
      const p = clamp((window.innerHeight - r.top) / (window.innerHeight * 0.6));
      word.style.setProperty('--fill', `${p * 100}%`);
    }
  });
}


/* ═══ INIT ══════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  initLoader();
  initReveal();
  initNav();
  initMobileMenu();
  initAnchors();
  initCursor();
  initMagnetic();
  initTilt();
  initHero();
  initManifesto();
  initSteps();
  initFilters();
  initModal();
  Brief.init();
  initCardsToBrief();
  initFloatWA();
  initFooterAndProgress();
});
