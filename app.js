// Loud Paper demo: ink drums, countdown, stickers, marquee, schedule, filters, ticket printer, mailing list.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Ink drums: re-ink the page
  const drums = $$('[data-drum]');
  const setDrum = (name) => {
    document.documentElement.dataset.drum = name;
    drums.forEach((b) => { const on = b.dataset.drum === name; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; });
    try { localStorage.setItem('lp-drum', name); } catch (e) {}
  };
  setDrum(document.documentElement.dataset.drum || 'yellow');
  drums.forEach((b, i) => {
    b.addEventListener('click', () => setDrum(b.dataset.drum));
    b.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      const n = drums[(i + d + drums.length) % drums.length];
      setDrum(n.dataset.drum); n.focus();
    });
  });

  // Countdown
  const count = $('[data-count]');
  const target = new Date(count.dataset.count).getTime();
  const units = { d: $('[data-u="d"]', count), h: $('[data-u="h"]', count), m: $('[data-u="m"]', count), s: $('[data-u="s"]', count) };
  const tick = () => {
    let t = Math.max(0, Math.floor((target - Date.now()) / 1000));
    const d = Math.floor(t / 86400); t -= d * 86400;
    const h = Math.floor(t / 3600); t -= h * 3600;
    const m = Math.floor(t / 60); const s = t - m * 60;
    units.d.textContent = d; units.h.textContent = String(h).padStart(2, '0');
    units.m.textContent = String(m).padStart(2, '0'); units.s.textContent = String(s).padStart(2, '0');
  };
  tick(); setInterval(tick, 1000);

  // Stickers: drag with a pointer, nudge with arrow keys
  $$('.sticker').forEach((st) => {
    const box = st.parentElement;
    let sx = 0, sy = 0, ox = 0, oy = 0, moving = false;
    const place = (x, y) => {
      const r = box.getBoundingClientRect();
      st.style.setProperty('--x', Math.min(98, Math.max(2, (x / r.width) * 100)) + '%');
      st.style.setProperty('--y', Math.min(96, Math.max(4, (y / r.height) * 100)) + '%');
    };
    st.addEventListener('pointerdown', (e) => {
      const r = box.getBoundingClientRect(), s = st.getBoundingClientRect();
      moving = true; st.setPointerCapture(e.pointerId); st.classList.add('is-dragging');
      sx = e.clientX; sy = e.clientY; ox = s.left + s.width / 2 - r.left; oy = s.top + s.height / 2 - r.top;
    });
    st.addEventListener('pointermove', (e) => { if (moving) place(ox + e.clientX - sx, oy + e.clientY - sy); });
    const stop = () => { moving = false; st.classList.remove('is-dragging'); };
    st.addEventListener('pointerup', stop); st.addEventListener('pointercancel', stop);
    st.addEventListener('keydown', (e) => {
      const v = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key];
      if (!v) return;
      e.preventDefault();
      const r = box.getBoundingClientRect(), s = st.getBoundingClientRect();
      place(s.left + s.width / 2 - r.left + v[0], s.top + s.height / 2 - r.top + v[1]);
    });
  });

  // Marquee that can pause
  $$('[data-loop]').forEach((el) => {
    const btn = $('[data-loop-toggle]', el);
    const s = { seen: false, hover: false, focus: false, held: reduce };
    const sync = () => { el.classList.toggle('is-running', s.seen && !s.hover && !s.focus && !s.held); btn.textContent = s.held ? 'Play' : 'Pause'; };
    btn.addEventListener('click', () => { s.held = !s.held; sync(); });
    [['pointerenter', 'hover', true], ['pointerleave', 'hover', false], ['focusin', 'focus', true], ['focusout', 'focus', false]].forEach(([t, k, v]) => el.addEventListener(t, () => { s[k] = v; sync(); }));
    new IntersectionObserver(([e]) => { s.seen = e.isIntersecting; sync(); }).observe(el);
  });

  // Schedule tabs
  $$('[data-switch]').forEach((sw) => {
    const tabs = $$('[role="tab"]', sw);
    const pick = (t) => tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute('aria-controls')).hidden = !on; });
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => pick(t));
      t.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const n = tabs[(i + d + tabs.length) % tabs.length]; pick(n); n.focus(); });
    });
  });

  // Index filters
  const fbtns = $$('[data-filter]');
  const rows = $$('.index li');
  const empty = $('.index__empty');
  fbtns.forEach((b) => b.addEventListener('click', () => {
    fbtns.forEach((x) => x.setAttribute('aria-pressed', x === b));
    const f = b.dataset.filter; let shown = 0;
    rows.forEach((r) => { const on = f === 'all' || r.dataset.tags.split(' ').includes(f); r.hidden = !on; shown += on; });
    empty.hidden = shown > 0;
  }));

  // Ticket printer
  const form = $('[data-ticket]');
  const qtyOut = $('[data-qty]', form);
  let qty = 1;
  const price = () => Number($('input[name="day"]:checked', form).dataset.price) * qty;
  const bars = $('[data-bars]');
  const drawBars = (seed) => {
    let x = seed || 7; bars.textContent = '';
    for (let i = 0; i < 46; i++) { x = (x * 9301 + 49297) % 233280; const b = document.createElement('i'); b.style.width = (1 + (x % 4)) + 'px'; bars.appendChild(b); }
  };
  const update = () => {
    qtyOut.textContent = qty;
    $('[data-step="-1"]', form).disabled = qty <= 1;
    $('[data-step="1"]', form).disabled = qty >= 8;
    $('[data-total]', form).textContent = '£' + price();
    $('[data-tday]').textContent = $('input[name="day"]:checked', form).value;
    $('[data-tqty]').textContent = qty + (qty === 1 ? ' ticket' : ' tickets');
  };
  $$('[data-step]', form).forEach((b) => b.addEventListener('click', () => { qty = Math.min(8, Math.max(1, qty + Number(b.dataset.step))); update(); }));
  $$('input[name="day"]', form).forEach((i) => i.addEventListener('change', update));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('#tname'), help = $('[data-thelp]');
    const name = input.value.trim();
    if (!name) { input.setAttribute('aria-invalid', ''); input.setAttribute('aria-describedby', 'tname-help'); help.id = 'tname-help'; help.textContent = 'Add a name to print on the ticket.'; input.focus(); return; }
    input.removeAttribute('aria-invalid'); help.textContent = 'Printed. This is a demo, so nothing was booked.';
    let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 9973;
    $('[data-tname]').textContent = name;
    $('[data-tno]').textContent = 'No. ' + String(h).padStart(4, '0');
    drawBars(h);
    const t = $('.ticket'); t.classList.remove('is-printed'); void t.offsetWidth; t.classList.add('is-printed');
  });
  drawBars(); update();

  // Mailing list that posts nowhere yet
  $$('form[data-endpoint]').forEach((f) => {
    const input = $('input', f), help = $('[aria-live]', f);
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const ok = input.checkValidity();
      input.toggleAttribute('aria-invalid', !ok);
      if (!ok) { input.setAttribute('aria-describedby', help.id); help.textContent = 'That address looks incomplete. Write it as name@example.com.'; input.focus(); return; }
      help.textContent = 'Nothing was sent: this is a demo and the form is not connected.';
    });
  });
})();
