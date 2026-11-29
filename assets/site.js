// Ahmar Hassan portfolio: routing, carousels, flow diagrams, page viewer. No dependencies.
(function () {
  document.documentElement.classList.add('js');
  const main = document.querySelector('main');
  const stories = [...document.querySelectorAll('.story')];
  const pad = n => String(n).padStart(2, '0');
  const pageSrc = (doc, p) => `assets/docs/${doc}/${pad(p)}.webp`;

  /* ---------- routing ---------- */
  function route() {
    const id = decodeURIComponent(location.hash.slice(1));
    let target = id ? document.getElementById(id) : null;
    const story = target && (target.classList.contains('story') ? target : target.closest('.story'));
    stories.forEach(s => s.classList.toggle('on', s === story));
    main.classList.toggle('case-open', !!story);
    if (story) {
      document.title = story.dataset.title + ' | Ahmar Hassan';
      requestAnimationFrame(() => {
        if (target === story) { window.scrollTo(0, 0); story.querySelector('h1').focus({ preventScroll: true }); }
        else target.scrollIntoView();
        story.querySelectorAll('.carousel,.flow').forEach(sync);
      });
    } else {
      document.title = document.body.dataset.title;
      if (target) requestAnimationFrame(() => target.scrollIntoView());
      else if (!id) window.scrollTo(0, 0);
    }
  }
  window.addEventListener('hashchange', route);

  /* ---------- carousels and flows share one scroller ---------- */
  function slides(box) { return [...box.querySelector('.track').children]; }
  function current(box) {
    const tr = box.querySelector('.track');
    const list = slides(box);
    const x = tr.scrollLeft + 4;
    let i = 0;
    list.forEach((s, k) => { if (s.offsetLeft - tr.offsetLeft <= x) i = k; });
    if (tr.scrollLeft + tr.clientWidth >= tr.scrollWidth - 4) i = list.length - 1;
    return i;
  }
  function go(box, i) {
    const tr = box.querySelector('.track');
    const list = slides(box);
    i = Math.max(0, Math.min(list.length - 1, i));
    tr.scrollTo({ left: list[i].offsetLeft - tr.offsetLeft, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  }
  function sync(box) {
    const list = slides(box);
    const i = current(box);
    const c = box.querySelector('.count'); if (c) c.textContent = `${i + 1} / ${list.length}`;
    const prev = box.querySelector('[data-prev]'), next = box.querySelector('[data-next]');
    if (prev) prev.disabled = i === 0;
    if (next) next.disabled = i === list.length - 1;
    box.querySelectorAll('.flowmap li').forEach((li, k) => {
      li.classList.toggle('on', k === i); li.classList.toggle('done', k < i);
      li.querySelector('button').setAttribute('aria-current', k === i ? 'step' : 'false');
    });
    const map = box.querySelector('.flowmap'), on = map && map.children[i];
    if (on && map.scrollWidth > map.clientWidth) map.scrollTo({ left: on.offsetLeft - map.offsetLeft - 24, behavior: 'smooth' });
  }
  document.querySelectorAll('.carousel,.flow').forEach(box => {
    const tr = box.querySelector('.track');
    let t; tr.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(() => sync(box), 60); }, { passive: true });
    box.querySelector('[data-prev]')?.addEventListener('click', () => go(box, current(box) - 1));
    box.querySelector('[data-next]')?.addEventListener('click', () => go(box, current(box) + 1));
    box.querySelectorAll('.flowmap button').forEach((b, k) => b.addEventListener('click', () => go(box, k)));
    tr.tabIndex = 0;
    tr.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(box, current(box) + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(box, current(box) - 1); }
    });
    sync(box);
  });
  window.addEventListener('resize', () => document.querySelectorAll('.carousel,.flow').forEach(sync));

  /* ---------- page viewer ---------- */
  const dlg = document.getElementById('viewer');
  const vImg = dlg.querySelector('img'), vTitle = dlg.querySelector('.vtitle'), vCount = dlg.querySelector('.vcount'), vPdf = dlg.querySelector('.vpdf');
  let state = null, opener = null;
  function show() {
    vImg.src = pageSrc(state.doc, state.page);
    vImg.alt = `${state.name}, page ${state.page}`;
    vTitle.textContent = state.name;
    vCount.textContent = `Page ${state.page} of ${state.total}`;
    vPdf.hidden = !state.pdf; if (state.pdf) vPdf.href = state.pdf;
    dlg.querySelector('[data-vprev]').disabled = state.page <= 1;
    dlg.querySelector('[data-vnext]').disabled = state.page >= state.total;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-doc][data-page]');
    if (!b) return;
    e.preventDefault();
    opener = b;
    state = { doc: b.dataset.doc, page: +b.dataset.page, total: +b.dataset.total, name: b.dataset.name, pdf: b.dataset.pdf };
    dlg.classList.remove('zoom');
    show(); dlg.showModal();
  });
  dlg.querySelector('[data-vprev]').addEventListener('click', () => { state.page--; show(); });
  dlg.querySelector('[data-vnext]').addEventListener('click', () => { state.page++; show(); });
  dlg.querySelector('[data-vclose]').addEventListener('click', () => dlg.close());
  vImg.addEventListener('click', () => dlg.classList.toggle('zoom'));
  dlg.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' && state.page < state.total) { state.page++; show(); }
    if (e.key === 'ArrowLeft' && state.page > 1) { state.page--; show(); }
  });
  dlg.addEventListener('click', e => { if (e.target === dlg || e.target.classList.contains('vimg')) dlg.close(); });
  dlg.addEventListener('close', () => { if (opener) opener.focus(); });

  /* ---------- scrollytelling ---------- */
  document.querySelectorAll('.scrolly').forEach(sc => {
    const beats = [...sc.querySelectorAll('.beat')], frames = [...sc.querySelectorAll('.sc-frame button')], count = sc.querySelector('.sc-count');
    const show = b => {
      beats.forEach(x => x.classList.toggle('on', x === b));
      const n = +b.dataset.slide;
      frames.forEach(f => f.classList.toggle('on', +f.dataset.page === n));
      if (count) count.textContent = `${b.dataset.k} / ${b.dataset.n}`;
    };
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) show(e.target); }), { rootMargin: matchMedia('(max-width:820px)').matches ? '-62% 0px -30% 0px' : '-45% 0px -45% 0px' });
    beats.forEach(b => io.observe(b));
    if (beats[0]) show(beats[0]);
  });

  /* ---------- gentle reveal ---------- */
  const rv = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rv.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.rv').forEach(el => rv.observe(el));

  route();
})();
