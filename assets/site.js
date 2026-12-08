// Ahmar Hassan, portfolio (version C): hash routing, carousels, scrollytelling, gentle reveal and the document viewer. No dependencies.
(function () {
  document.documentElement.classList.add('js');
  const main = document.querySelector('main');
  const stories = [...document.querySelectorAll('.story')];
  const DOCS = JSON.parse(document.getElementById('docmeta').textContent);
  const pad = n => String(n).padStart(2, '0');
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- visitor counts (GoatCounter, no cookies): one page view per page shown, plus a few named events ---------- */
  const gcQueue = [];
  const track = o => { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count(o); else gcQueue.push(o); };
  const gcs = document.getElementById('gcscript');
  if (gcs) gcs.addEventListener('load', () => gcQueue.splice(0).forEach(o => window.goatcounter.count(o)));
  const ev = (path, title) => track({ path, title, event: true });
  let lastView = null;

  /* ---------- routing: #case-x, #about, #more-work, or a heading inside one of them ---------- */
  const navLinks = [...document.querySelectorAll('nav.main a[href^="#"]')];
  function markNav(story) {
    const key = !story ? '#' : story.id === 'about' ? '#about' : '#work';
    navLinks.forEach(a => a.getAttribute('href') === key ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  }
  function route() {
    const id = decodeURIComponent(location.hash.slice(1));
    const target = id ? document.getElementById(id) : null;
    if (target && !main.contains(target)) { target.scrollIntoView(); return; }   // footer: stay on the current page
    const story = target && target.closest('.story');
    stories.forEach(s => s.classList.toggle('on', s === story));
    main.classList.toggle('case-open', !!story);
    markNav(story);
    document.title = story ? `${story.dataset.title} | Ahmar Hassan` : document.body.dataset.title;
    const view = story ? story.id : 'home';
    if (view !== lastView) { lastView = view; track({ path: '/' + view, title: story ? story.dataset.title : 'Home' }); }
    requestAnimationFrame(() => {
      if (story && target === story) { window.scrollTo(0, 0); story.querySelector('h1').focus({ preventScroll: true }); }
      else if (target) target.scrollIntoView();
      else window.scrollTo(0, 0);
      if (story) story.querySelectorAll('.carousel').forEach(sync);
    });
  }
  window.addEventListener('hashchange', route);
  document.querySelector('.skip').addEventListener('click', e => {
    e.preventDefault();
    const h1 = (stories.find(s => s.classList.contains('on')) || document.getElementById('home')).querySelector('h1');
    h1.focus(); h1.scrollIntoView();
  });

  /* ---------- carousels ---------- */
  const slides = box => [...box.querySelector('.track').children];
  function current(box) {
    const tr = box.querySelector('.track'), list = slides(box), x = tr.scrollLeft + 4;
    let i = 0;
    list.forEach((s, k) => { if (s.offsetLeft - tr.offsetLeft <= x) i = k; });
    if (tr.scrollLeft + tr.clientWidth >= tr.scrollWidth - 4) i = list.length - 1;
    return i;
  }
  function go(box, i) {
    const tr = box.querySelector('.track'), list = slides(box);
    i = Math.max(0, Math.min(list.length - 1, i));
    tr.scrollTo({ left: list[i].offsetLeft - tr.offsetLeft, behavior: reduced() ? 'auto' : 'smooth' });
  }
  function sync(box) {
    const list = slides(box), i = current(box);
    box.querySelector('.count').textContent = `${i + 1} of ${list.length}`;
    box.querySelector('[data-prev]').disabled = i === 0;
    box.querySelector('[data-next]').disabled = i === list.length - 1;
  }
  document.querySelectorAll('.carousel').forEach(box => {
    const tr = box.querySelector('.track');
    let t; tr.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(() => sync(box), 60); }, { passive: true });
    box.querySelector('[data-prev]').addEventListener('click', () => go(box, current(box) - 1));
    box.querySelector('[data-next]').addEventListener('click', () => go(box, current(box) + 1));
    tr.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(box, current(box) + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(box, current(box) - 1); }
    });
    sync(box);
  });
  window.addEventListener('resize', () => document.querySelectorAll('.carousel').forEach(sync));

  /* ---------- document viewer ---------- */
  const dlg = document.getElementById('viewer');
  const vImg = dlg.querySelector('.v-stage img'), vTitle = dlg.querySelector('.v-title'), vCount = dlg.querySelector('.v-count');
  const vPdf = dlg.querySelector('.v-pdf'), stage = dlg.querySelector('.v-stage');
  const ZOOM = [1, 1.5, 2, 3];
  let st = null, opener = null, z = 0, fitW = 0;
  function applyZoom() {
    dlg.classList.toggle('zoomed', z > 0);
    vImg.style.width = z > 0 ? Math.round(fitW * ZOOM[z]) + 'px' : '';
    dlg.querySelector('[data-vzout]').disabled = z === 0;
    dlg.querySelector('[data-vzin]').disabled = z === ZOOM.length - 1;
  }
  function measureFit() { const keep = z; z = 0; applyZoom(); fitW = vImg.getBoundingClientRect().width; z = keep; applyZoom(); }
  function show() {
    const m = DOCS[st.doc];
    vImg.onload = measureFit;
    vImg.src = `assets/docs/${st.doc}/${pad(st.page)}.webp`;
    vImg.alt = (m.alts && m.alts[st.page]) || `${m.name}, page ${st.page}`;
    vTitle.textContent = m.name;
    vCount.textContent = `Page ${st.page} of ${m.total}`;
    vPdf.hidden = !m.pdf; if (m.pdf) vPdf.href = m.pdf;
    dlg.querySelector('[data-vprev]').disabled = st.page <= 1;
    dlg.querySelector('[data-vnext]').disabled = st.page >= m.total;
    stage.scrollTo(0, 0);
  }
  const step = d => { const n = st.page + d; if (n >= 1 && n <= DOCS[st.doc].total) { st.page = n; show(); } };
  const zoom = d => { z = Math.max(0, Math.min(ZOOM.length - 1, z + d)); applyZoom(); };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-doc][data-page]');
    if (!b || e.ctrlKey || e.metaKey || e.shiftKey) return;   // modified clicks open the file itself
    e.preventDefault();
    opener = b; st = { doc: b.dataset.doc, page: +b.dataset.page }; z = 0;
    ev(b.dataset.doc === 'Rao_Ahmar_Hassan_CV' ? 'cv-view' : 'doc/' + b.dataset.doc, 'Opened: ' + DOCS[b.dataset.doc].name);
    show(); applyZoom();
    document.documentElement.classList.add('modal-open');
    dlg.showModal();
  });
  dlg.querySelector('[data-vprev]').addEventListener('click', () => step(-1));
  dlg.querySelector('[data-vnext]').addEventListener('click', () => step(1));
  dlg.querySelector('[data-vzin]').addEventListener('click', () => zoom(1));
  dlg.querySelector('[data-vzout]').addEventListener('click', () => zoom(-1));
  dlg.querySelector('[data-vclose]').addEventListener('click', () => dlg.close());
  dlg.addEventListener('keydown', e => {
    if (z > 0 && e.target === stage) return;   // zoomed: arrow keys pan the page image
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    if (e.key === '+' || e.key === '=') zoom(1);
    if (e.key === '-') zoom(-1);
  });
  dlg.addEventListener('click', e => { if (e.target === dlg || e.target === stage) dlg.close(); });
  dlg.addEventListener('close', () => { document.documentElement.classList.remove('modal-open'); if (opener) opener.focus(); });
  window.addEventListener('resize', () => { if (dlg.open) measureFit(); });

  /* ---------- scrollytelling: every line stays readable; only the pinned slide changes ---------- */
  document.querySelectorAll('.scrolly').forEach(sc => {
    const beats = [...sc.querySelectorAll('.beat')], frames = [...sc.querySelectorAll('.sc-frame a')], count = sc.querySelector('.sc-count');
    const show = b => {
      beats.forEach(x => x.classList.toggle('on', x === b));
      frames.forEach(f => {
        const on = +f.dataset.page === +b.dataset.slide;
        f.classList.toggle('on', on); f.tabIndex = on ? 0 : -1; f.setAttribute('aria-hidden', on ? 'false' : 'true');
      });
      count.textContent = `${b.dataset.k} of ${b.dataset.n}`;
    };
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) show(e.target); }),
      { rootMargin: matchMedia('(max-width: 900px)').matches ? '-58% 0px -30% 0px' : '-45% 0px -45% 0px' });
    beats.forEach(b => io.observe(b));
    show(beats[0]);
  });

  /* ---------- named events: downloads, email, LinkedIn, and reading a project to the end ---------- */
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]'); if (!a) return;
    const h = a.getAttribute('href');
    if (a.hasAttribute('download')) ev('download/' + h.split('/').pop(), 'Downloaded: ' + h.split('/').pop());
    else if (h.startsWith('mailto:')) ev('email', 'Clicked email');
    else if (h.includes('linkedin.com')) ev('linkedin', 'Clicked LinkedIn');
  });
  const ends = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const s = e.target.closest('.story'); if (!s || !s.classList.contains('on')) return;
    ev('read-to-end/' + s.id, 'Read to the end: ' + s.dataset.title); ends.unobserve(e.target);
  }), { threshold: 0.2 });
  document.querySelectorAll('.story .next').forEach(n => ends.observe(n));

  /* ---------- gentle reveal (version A) ---------- */
  const rv = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rv.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.rv').forEach(el => rv.observe(el));

  route();
})();
