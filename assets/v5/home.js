(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  document.documentElement.classList.add('anim');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* header theme + reading progress */
  const head = $('#site-head');
  const bar = $('#progress-bar');
  const papers = $$('[data-tone="paper"]');
  let ticking = false;
  function onScroll() {
    const y = window.scrollY || 0;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.width = `${max > 0 ? Math.min(100, y / max * 100) : 0}%`;
    if (head) {
      head.classList.toggle('is-scrolled', y > 18);
      if (papers.length) {
        const probe = head.offsetHeight * 0.5 + 2;
        let paper = false;
        for (const s of papers) {
          const r = s.getBoundingClientRect();
          if (r.top <= probe && r.bottom >= probe) { paper = true; break; }
        }
        head.classList.toggle('is-paper', paper);
      }
    }
    ticking = false;
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', () => { onScroll(); }, { passive: true });
  onScroll();

  /* menu */
  const menu = $('#menu'), btn = $('#menu-btn'), close = $('#menu-close');
  function setMenu(open) {
    if (!menu || !btn) return;
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    document.body.classList.toggle('menu-open', open);
    if (open) { const first = menu.querySelector('a'); if (first) first.focus(); }
    else btn.focus();
  }
  if (btn) btn.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
  if (close) close.addEventListener('click', () => setMenu(false));
  if (menu) $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && menu && menu.classList.contains('is-open')) setMenu(false); });

  /* reveal on scroll */
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window && reveals.length) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
    reveals.forEach(el => io.observe(el));
  } else {
    reveals.forEach(el => el.classList.add('in'));
  }

  /* ---------- live desk stream (hero) ---------- */
  const hero = $('#hero'), rigBody = $('#rig-body'), stream = $('#stream');
  const tickets = stream ? $$('.ticket', stream) : [];
  let streamVisible = true, raf = null, lastTick = 0, shift = 0, scrollTravel = 0;
  let slot = 154;

  function drawStream(now) {
    if (!rigBody || !tickets.length) return;
    if (now) {
      const dt = Math.min(0.05, Math.max(0, (now - lastTick) / 1000));
      shift += dt * 10.5;
      lastTick = now;
    }
    drawStreamWithScroll(scrollTravel);
  }
  function tickLoop(now) {
    raf = null;
    if (!streamVisible || reduce) return;
    drawStream(now);
    raf = requestAnimationFrame(tickLoop);
  }
  function applyHeroScroll() {
    if (!hero || !rigBody) return;
    const desktop = window.innerWidth > 980;
    let p = 0;
    if (desktop && hero.offsetHeight > window.innerHeight) {
      p = Math.min(1, Math.max(0, (window.scrollY - hero.offsetTop) / (hero.offsetHeight - window.innerHeight)));
    }
    // scroll adds travel through the authority line; the stream still breathes on its own
    const nextTravel = p * slot * 2.45;
    if (Math.abs(nextTravel - scrollTravel) > 0.4 || reduce) {
      scrollTravel = nextTravel;
      drawStreamWithScroll(scrollTravel);
    }
  }
  function drawStreamWithScroll(extra) {
    if (!rigBody || !tickets.length) return;
    const total = tickets.length * slot;
    const lineY = rigBody.clientHeight * 0.43;
    tickets.forEach((el, i) => {
      const y = ((i * slot - (shift + extra)) % total + total) % total;
      const top = y - slot;
      el.style.transform = `translate3d(0, ${top.toFixed(2)}px, 0)`;
      el.classList.toggle('is-through', (top + el.offsetHeight / 2) < lineY);
    });
  }
  function startStream() {
    if (reduce || !rigBody || !tickets.length) return;
    if (!raf) { lastTick = performance.now(); raf = requestAnimationFrame(tickLoop); }
  }
  if (tickets.length) {
    if (reduce) {
      const ly = rigBody.clientHeight * 0.43;
      tickets.forEach((el, i) => {
        const top = i * slot - slot;
        el.style.transform = `translate3d(0, ${top}px, 0)`;
        el.classList.toggle('is-through', (top + el.offsetHeight / 2) < ly);
      });
    } else {
      drawStream();
      startStream();
      if ('IntersectionObserver' in window && rigBody) {
        const sio = new IntersectionObserver(en => {
          streamVisible = en[0].isIntersecting;
          if (streamVisible) startStream();
        }, { threshold: 0.02 });
        sio.observe(rigBody);
      }
      let rt = false;
      addEventListener('scroll', () => { if (!rt) { rt = true; requestAnimationFrame(() => { rt = false; applyHeroScroll(); }); } }, { passive: true });
      addEventListener('resize', () => { slot = 154; applyHeroScroll(); }, { passive: true });
      applyHeroScroll();
    }
  }

  /* ---------- desk tabs ---------- */
  const tabs = $$('.job'), panels = $$('.panel');
  function activateJob(id, focus) {
    tabs.forEach(t => {
      const active = t.dataset.job === id;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', active ? 'true' : 'false');
      t.tabIndex = active ? 0 : -1;
      if (active && focus) t.focus();
    });
    panels.forEach(p => {
      const active = p.dataset.panel === id;
      p.hidden = !active;
      if (active) {
        p.style.animation = 'none';
        void p.offsetWidth;
        p.style.animation = '';
      }
    });
  }
  tabs.forEach((t, idx) => {
    t.addEventListener('click', () => activateJob(t.dataset.job));
    t.addEventListener('keydown', e => {
      if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      let n = idx;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') n = (idx + 1) % tabs.length;
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') n = (idx - 1 + tabs.length) % tabs.length;
      if (e.key === 'Home') n = 0;
      if (e.key === 'End') n = tabs.length - 1;
      activateJob(tabs[n].dataset.job, true);
    });
  });

  /* invoice */
  const range = $('#days-range'), daysOut = $('#days-out'), dayGrid = $('#day-grid');
  const flagLabel = $('#flag-label'), flagAmount = $('#flag-amount'), daysFact = $('#days-fact');
  const draftText = $('#inv-draft-text'), invBtn = $('#inv-approve'), invNote = $('#inv-note');
  const invState = $('#panel-invoice .case-state');
  if (dayGrid) {
    for (let i = 1; i <= 12; i++) {
      const d = document.createElement('div');
      d.className = 'day';
      d.textContent = 'D' + String(i).padStart(2, '0');
      dayGrid.appendChild(d);
    }
  }
  function money(n) { return '£' + n.toLocaleString('en-GB'); }
  function resetInvoiceButton() {
    if (!invBtn) return;
    invBtn.disabled = false;
    invBtn.classList.remove('is-done');
    invBtn.querySelector('span').textContent = (+range.value === 12) ? 'Approve for payment' : 'Approve the draft';
    invNote.textContent = 'Nothing is sent until you approve.';
    if (invState) invState.innerHTML = '<i></i> Check complete';
  }
  function renderInvoice() {
    if (!range) return;
    const signed = Math.max(0, Math.min(12, +range.value));
    const flag = (12 - signed) * 300;
    if (daysOut) daysOut.textContent = signed;
    if (flagLabel) flagLabel.textContent = flag ? 'To query' : 'Nothing to query';
    if (flagAmount) {
      flagAmount.textContent = money(flag);
      flagAmount.classList.remove('pulse');
      void flagAmount.offsetWidth;
      flagAmount.classList.add('pulse');
    }
    if (daysFact) daysFact.textContent = `${signed} of 12`;
    range.setAttribute('aria-valuetext', `${signed} of 12 days signed, ${money(flag)} ${flag ? 'to query' : 'ready for payment'}`);
    if (draftText) draftText.textContent = flag
      ? `Invoice NG-2041: 12 days billed, ${signed} signed. We will pay ${money(signed * 300)} and query ${money(flag)}.`
      : 'Invoice NG-2041: 12 days billed, 12 signed. Queue the full payment of £3,600.';
    range.style.setProperty('--pct', `${(signed / 12) * 100}%`);
    if (dayGrid) Array.from(dayGrid.children).forEach((d, i) => {
      d.classList.toggle('is-signed', i < signed);
      d.classList.toggle('is-missing', i >= signed);
    });
    if (invBtn) resetInvoiceButton();
  }
  if (range) {
    range.addEventListener('input', renderInvoice);
    renderInvoice();
    if (invBtn) invBtn.addEventListener('click', () => {
      if (invBtn.disabled) return;
      const signed = +range.value;
      const flag = (12 - signed) * 300;
      invBtn.disabled = true; invBtn.classList.add('is-done');
      invBtn.querySelector('span').textContent = flag ? 'Query approved · sent' : 'Payment queued';
      invNote.textContent = flag
        ? `Query sent to Alder Contracting and logged. ${money(signed * 300)} is cleared for payment; ${money(flag)} stays on hold.`
        : '£3,600 queued. The payment still needs your release.';
      if (invState) invState.innerHTML = '<i></i> Approved by you';
    });
  }

  /* rent */
  const rentBtn = $('#rent-chase');
  if (rentBtn) rentBtn.addEventListener('click', () => {
    if (rentBtn.disabled) return;
    rentBtn.disabled = true; rentBtn.classList.add('is-done');
    rentBtn.querySelector('span').textContent = 'Chase queued · logged';
    const em = $('#panel-rent .ledger-row.is-flag em'); if (em) em.textContent = 'Chase queued';
    const st = $('#panel-rent .case-state'); if (st) st.innerHTML = '<i></i> Chase queued';
    const note = $('#panel-rent .verdict-note'); if (note) note.textContent = 'Logged against Flat 4 · Alder Court. A reply comes to you.';
  });

  /* reference */
  const refBtn = $('#ref-file');
  if (refBtn) refBtn.addEventListener('click', () => {
    if (refBtn.disabled) return;
    refBtn.disabled = true; refBtn.classList.add('is-done');
    refBtn.querySelector('span').textContent = 'Evidence pack filed';
    const st = $('#panel-ref .case-state'); if (st) st.innerHTML = '<i></i> File complete';
    const note = $('#panel-ref .verdict-note'); if (note) note.textContent = 'Complete. The reference is on file at £12. Your team makes the hire.';
  });

  /* compliance */
  const propGrid = $('#prop-grid');
  if (propGrid) {
    for (let i = 1; i <= 12; i++) {
      const d = document.createElement('div');
      d.className = 'prop-tile';
      d.innerHTML = `<span>P-${String(i).padStart(2, '0')}</span>`;
      if (i === 12) { d.classList.add('is-miss'); d.innerHTML = '<span>Unit 12</span><em>EPC</em>'; }
      propGrid.appendChild(d);
    }
  }
  const compBtn = $('#comp-request');
  if (compBtn) compBtn.addEventListener('click', () => {
    if (compBtn.disabled) return;
    compBtn.disabled = true; compBtn.classList.add('is-done');
    compBtn.querySelector('span').textContent = 'Landlord request queued';
    const st = $('#panel-comp .case-state'); if (st) st.innerHTML = '<i></i> Request queued';
    const note = $('#panel-comp .verdict-note'); if (note) note.textContent = 'EPC requested for Unit 12. The other 11 packs are ready.';
  });

  /* morning brief */
  const briefGrid = $('#brief-grid');
  if (briefGrid) {
    for (let i = 1; i <= 12; i++) {
      const d = document.createElement('div');
      d.className = 'brief-cell ' + (i <= 9 ? 'closed' : i <= 11 ? 'wait' : 'fail');
      d.textContent = i === 12 ? '!' : String(i).padStart(2, '0');
      briefGrid.appendChild(d);
    }
  }
  const briefBtn = $('#brief-ack');
  if (briefBtn) briefBtn.addEventListener('click', () => {
    if (briefBtn.disabled) return;
    briefBtn.disabled = true; briefBtn.classList.add('is-done');
    briefBtn.querySelector('span').textContent = 'Failure acknowledged · logged';
    const st = $('#panel-brief .case-state'); if (st) st.innerHTML = '<i></i> Acknowledged';
    const note = $('#brief-note'); if (note) note.textContent = 'Logged at 06:08. The retry chain and the named owner stay on the item.';
  });

  /* ---------- authority board ---------- */
  const modes = {
    advise: {
      label: 'Advise', desc: 'It reads, checks and drafts. You decide what happens next.',
      gates: { read: 'auto', draft: 'auto', send: 'you', pay: 'you', rules: 'you' }
    },
    approve: {
      label: 'Approve', desc: 'It runs the job and stops at the decision. One approval from you releases it.',
      gates: { read: 'auto', draft: 'auto', send: 'you', pay: 'you', rules: 'you' }
    },
    act: {
      label: 'Act within rules', desc: 'It sends the routine within your written rules. Money, contracts and exceptions still stop.',
      gates: { read: 'auto', draft: 'auto', send: 'rules', pay: 'you', rules: 'you' }
    }
  };
  const words = { auto: 'Auto', rules: 'Rules', you: 'You' };
  const picker = $$('.mode-picker button'), board = $('#authority-board'), modeDesc = $('#mode-desc'), boardTag = $('#board-tag');
  function setMode(modeName) {
    const m = modes[modeName]; if (!m) return;
    picker.forEach(b => { const on = b.dataset.mode === modeName; b.classList.toggle('is-active', on); b.setAttribute('aria-checked', on ? 'true' : 'false'); });
    if (board) {
      board.dataset.mode = modeName;
      $$('.gate', board).forEach(g => {
        const state = m.gates[g.dataset.gate];
        g.dataset.state = state;
        const em = $('em', g); if (em) em.textContent = words[state];
      });
      $$('.gate', board).forEach(g => {
        const state = m.gates[g.dataset.gate];
        g.setAttribute('aria-label', `${$('span', g).textContent}: ${state === 'auto' ? 'automatic' : state === 'rules' ? 'within your written rules' : 'you decide'}`);
      });
    }
    if (modeDesc) modeDesc.textContent = m.desc;
    if (boardTag) boardTag.textContent = m.label;
  }
  picker.forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
  // initial board state markup matches approve; ensure JS labels too
  setMode('approve');

  /* parallax-free hero scroll travel on first paint */
  if (tickets.length && !reduce) applyHeroScroll();
})();
