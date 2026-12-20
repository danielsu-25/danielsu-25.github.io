/* Daniel Su portfolio: small, dependency-free behaviours */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    // storage is read inside try: sandboxed frames (like the preview) throw on the property access itself
    get: (s, k) => { try { return window[s].getItem(k); } catch (e) { return null; } },
    set: (s, k, v) => { try { window[s].setItem(k, v); } catch (e) {} }
  };

  /* theme: system by default, manual choice remembered */
  const themeBtn = document.getElementById('theme-toggle');
  themeBtn?.addEventListener('click', () => {
    // read what is actually on screen (a host page can force a scheme that differs from the device setting)
    const shown = getComputedStyle(document.body).backgroundColor.match(/\d+/);
    const current = root.dataset.mode || (shown && +shown[0] < 128 ? 'dark' : 'light');
    const next = current === 'dark' ? 'light' : 'dark';
    // fade between themes instead of switching instantly (View Transitions; instant where unsupported or with reduced motion)
    if (document.startViewTransition && !reduce) document.startViewTransition(() => { root.dataset.mode = next; });
    else root.dataset.mode = next;
    store.set('localStorage', 'theme', next);
  });

  /* mobile menu */
  const menuBtn = document.getElementById('menu-toggle');
  const nav = document.getElementById('site-nav');
  menuBtn?.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open);
  });
  nav?.addEventListener('click', e => {
    if (e.target.closest('a')) { nav.classList.remove('open'); menuBtn?.setAttribute('aria-expanded', 'false'); }
  });

  /* intro: the datum draws itself, then flies into the header.
     Opens on click, key, scroll or by itself; once per session. */
  const intro = document.getElementById('intro');
  const logo = document.getElementById('intro-logo');
  const target = document.querySelector('.site-header .brand svg');
  if (intro && logo && target) {
    const show = !store.get('sessionStorage', 'intro-seen') && !location.hash && !reduce;
    if (!show) intro.remove();
    else {
      intro.hidden = false;
      document.body.classList.add('locked');
      logo.querySelectorAll('.il').forEach(el => el.addEventListener('animationend', () => {
        el.style.animation = 'none'; el.style.strokeDasharray = 'none'; el.style.strokeDashoffset = '0';
      }));
      let done = false;
      const enter = () => {
        if (done) return;
        done = true;
        store.set('sessionStorage', 'intro-seen', '1');
        const a = logo.getBoundingClientRect(), t = target.getBoundingClientRect();
        logo.style.transform = `translate(${t.left - a.left}px,${t.top - a.top}px) scale(${t.width / a.width})`;
        intro.classList.add('out');
        setTimeout(() => { intro.remove(); document.body.classList.remove('locked'); }, 750);
      };
      intro.addEventListener('click', enter);
      addEventListener('keydown', enter, { once: true });
      addEventListener('wheel', enter, { once: true, passive: true });
      addEventListener('touchmove', enter, { once: true, passive: true });
      setTimeout(enter, 2600);
    }
  }

  /* drawings draw themselves once, when scrolled into view */
  document.querySelectorAll('.dwg').forEach(dwg => {
    const strokes = dwg.querySelectorAll('.d');
    // 0.15 s stagger, 1.35 s per stroke; the BusBot Design and Test views run about 25% faster (0.11 s, 1 s)
    // filled parts fade in once their outline is drawn
    const fast = dwg.matches('#stg-design,#stg-test'), st = fast ? 0.11 : 0.15, fill = fast ? 0.8 : 1.1;
    strokes.forEach((p, i) => {
      p.style.animationDelay = (i * st) + 's';
      if (p.matches('.pul,.belt')) p.style.transitionDelay = (i * st + fill) + 's';
    });
    dwg.querySelectorAll('.f').forEach(f => { f.style.transitionDelay = (strokes.length * st + (fast ? 0.45 : 0.6)) + 's'; });
    const io = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) { dwg.classList.add('go'); io.disconnect(); }
    }, { threshold: 0.25 });
    io.observe(dwg);
  });

  /* silent clips play only while on screen */
  const clipObserver = new IntersectionObserver(entries => {
    for (const e of entries) {
      const v = e.target;
      if (e.isIntersecting && !reduce) v.play().catch(() => {});
      else v.pause();
    }
  }, { threshold: 0.5 });
  document.querySelectorAll('video[data-autoplay]').forEach(v => {
    if (reduce) v.controls = true;
    clipObserver.observe(v);
  });

  /* copy email */
  document.querySelectorAll('[data-copy]').forEach(btn => btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.copy);
      const old = btn.textContent;
      btn.textContent = 'Copied';
      setTimeout(() => { btn.textContent = old; }, 1600);
    } catch (e) { /* clipboard blocked: the address stays visible */ }
  }));
})();


// More projects: flip through sheets with tabs, arrows, keyboard and swipe
(() => {
  const flip = document.querySelector('.flip');
  if (!flip) return;
  const tabs = [...flip.querySelectorAll('.flip-tab')];
  const sheets = [...flip.querySelectorAll('.flip-sheet')];
  const count = flip.querySelector('.flip-count');
  const pad = n => String(n).padStart(2, '0');
  let cur = 0;
  flip.classList.add('js');
  const show = (i, focusTab) => {
    const n = sheets.length, next = (i + n) % n, back = i < cur;
    sheets.forEach((s, k) => { s.classList.toggle('on', k === next); s.classList.toggle('back', k === next && back); });
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === next); t.tabIndex = k === next ? 0 : -1; });
    count.textContent = `SHEET ${pad(next + 1)} OF ${pad(n)}`;
    if (focusTab) tabs[next].focus();
    cur = next;
  };
  tabs.forEach((t, k) => t.addEventListener('click', () => show(k)));
  flip.querySelectorAll('.flip-btn').forEach(b => b.addEventListener('click', () => show(cur + Number(b.dataset.dir))));
  flip.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); show(cur + 1, e.target.classList.contains('flip-tab')); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(cur - 1, e.target.classList.contains('flip-tab')); }
  });
  let x0 = null;
  const stage = flip.querySelector('.flip-stage');
  stage.addEventListener('pointerdown', e => { x0 = e.clientX; });
  stage.addEventListener('pointerup', e => {
    if (x0 === null) return;
    const dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) show(cur + (dx < 0 ? 1 : -1));
  });
  show(0);
})();

// Top bar: light the zone of the section in view.
// The active section is the last one whose top has passed 35% of the viewport;
// at the very bottom of the page the last section wins, so short final sections still light up.
(() => {
  const links = [...document.querySelectorAll('.site-header .nav a[href^="#"]')];
  const pairs = links.map(a => [a, document.getElementById(a.getAttribute('href').slice(1))]).filter(p => p[1]);
  if (!pairs.length) return;
  const update = () => {
    const line = innerHeight * 0.35;
    let cur = null;
    for (const [a, sec] of pairs) if (sec.getBoundingClientRect().top <= line) cur = a;
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) cur = pairs[pairs.length - 1][0];
    links.forEach(a => a === cur ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  };
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  addEventListener('load', update);
  update();
})();

// Sheet grid: start the grid at the frame edge, and drop Experience/Leadership row rules onto grid rows
(() => {
  const main = document.querySelector('main');
  const wrap = document.querySelector('.site-header .wrap');
  if (!main) return;
  const G = 40;
  const lists = [...document.querySelectorAll('#experience .timeline')];
  const fit = () => {
    const desk = matchMedia('(min-width:801px)').matches;
    const gx = desk && wrap ? wrap.getBoundingClientRect().left - main.getBoundingClientRect().left : 0;
    main.style.setProperty('--gx', Math.round(gx) + 'px');
    lists.forEach(ul => {
      ul.style.marginTop = ''; [...ul.children].forEach(li => li.style.paddingBottom = '');
      const top0 = () => main.getBoundingClientRect().top;
      const up = y => (G - (y % G)) % G;
      // the list's top rule
      const t = ul.getBoundingClientRect().top - top0();
      // margins collapse with the heading above, so add to whichever margin wins
      const prev = ul.previousElementSibling;
      const base = Math.max(parseFloat(getComputedStyle(ul).marginTop), prev ? parseFloat(getComputedStyle(prev).marginBottom) : 0);
      ul.style.marginTop = (base + up(Math.round(t))) + 'px';
      // each row's bottom rule (a 1px line in the row's last pixel)
      [...ul.children].forEach(li => {
        const b = Math.round(li.getBoundingClientRect().bottom - top0()) - 1;
        const pad = up(b);
        if (pad) li.style.paddingBottom = (parseFloat(getComputedStyle(li).paddingBottom) + pad) + 'px';
      });
    });
  };
  let raf = 0;
  const later = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fit); };
  fit();
  addEventListener('load', fit);
  addEventListener('resize', later);
  document.fonts && document.fonts.ready.then(fit);
  if ('ResizeObserver' in window) new ResizeObserver(later).observe(main);
})();

// BusBot stages: each tab shows that stage's hero and replays its animation
(() => {
  const list = document.querySelector('.stages[role=tablist]');
  if (!list) return;
  const tabs = [...list.querySelectorAll('[role=tab]')];
  document.querySelector('#stg-design')?.parentElement.classList.add('tabbed');
  const show = (tab, focus) => {
    tabs.forEach(t => {
      const on = t === tab, p = document.getElementById(t.getAttribute('aria-controls'));
      t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
      if (!p) return;
      p.classList.toggle('on', on);
      p.classList.remove('go');
      if (on) { void p.offsetWidth; p.classList.add('go'); }
    });
    if (focus) tab.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => show(t));
    t.addEventListener('keydown', e => {
      const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (k) { e.preventDefault(); show(tabs[(i + k + tabs.length) % tabs.length], true); }
      if (e.key === 'Home') { e.preventDefault(); show(tabs[0], true); }
      if (e.key === 'End') { e.preventDefault(); show(tabs[tabs.length - 1], true); }
    });
  });
})();

// Analysis plots: the visitor picks the caster height
(() => {
  const nav = document.querySelector('.plot-nav');
  if (!nav) return;
  const btns = [...nav.querySelectorAll('.pn')];
  const imgs = [...nav.parentElement.querySelectorAll('.plot img')];
  let cur = 0;
  const go = i => {
    cur = (i + imgs.length) % imgs.length;
    imgs.forEach((im, k) => im.classList.toggle('on', k === cur));
    btns.forEach((b, k) => b.setAttribute('aria-pressed', k === cur));
    const full = nav.parentElement.querySelector('.plot-full'); if (full) full.href = imgs[cur].getAttribute('src');
  };
  btns.forEach((b, k) => b.addEventListener('click', () => go(k)));
  nav.querySelector('.pn-prev').addEventListener('click', () => go(cur - 1));
  nav.querySelector('.pn-next').addEventListener('click', () => go(cur + 1));
  nav.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
  });
})();

// Click any image to see it full size (his ask, Dec 20). Native <dialog>: Esc, click or the button closes it.
(() => {
  const imgs = [...document.querySelectorAll('main img')].filter(i => !i.closest('a, button'));
  if (!imgs.length || !window.HTMLDialogElement) return;
  const dlg = document.createElement('dialog');
  dlg.className = 'lightbox';
  dlg.innerHTML = '<button type="button" class="lb-close" aria-label="Close full-size image">×</button><img alt=""><p class="lb-cap mono"></p>';
  document.body.append(dlg);
  const big = dlg.querySelector('img'), cap = dlg.querySelector('.lb-cap');
  let from = null;
  const open = img => {
    from = img;
    big.src = img.currentSrc || img.src; big.alt = img.alt || '';
    cap.textContent = img.alt || ''; cap.hidden = !img.alt;
    dlg.showModal();
    zoom(img, false);
  };
  // origin-aware: grow out of the clicked image, shrink back into it on close
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const delta = img => {
    const a = img.getBoundingClientRect(), b = dlg.getBoundingClientRect();
    if (!a.width || !b.width) return null;
    return `translate(${a.left + a.width / 2 - (b.left + b.width / 2)}px, ${a.top + a.height / 2 - (b.top + b.height / 2)}px) scale(${a.width / b.width}, ${a.height / b.height})`;
  };
  const zoom = (img, closing) => {
    const t = !still && dlg.animate && delta(img);
    if (!t) { if (closing) dlg.close(); return; }
    const k = [{ transform: t, opacity: .4 }, { transform: 'none', opacity: 1 }];
    const anim = dlg.animate(closing ? k.reverse() : k, { duration: closing ? 260 : 340, easing: 'cubic-bezier(.2,.8,.2,1)' });
    if (closing) { const done = () => dlg.open && dlg.close(); anim.onfinish = done; setTimeout(done, 400); }
  };
  let closing = false;
  const shut = () => { if (closing || !dlg.open) return; closing = true; from ? zoom(from, true) : dlg.close(); };
  dlg.addEventListener('click', shut);
  dlg.addEventListener('cancel', e => { e.preventDefault(); shut(); });
  dlg.addEventListener('close', () => { closing = false; big.removeAttribute('src'); from?.focus({ preventScroll: true }); });
  imgs.forEach(img => {
    img.classList.add('zoomable');
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', 'View full size' + (img.alt ? ': ' + img.alt : ''));
    img.addEventListener('click', () => open(img));
    img.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(img); } });
  });
})();

// Gliding selection pill (his ask, Dec 20): BusBot stage tabs, Analysis plot buttons and the top-bar zone underline.
// The leading edge moves first and the trailing edge catches up.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const make = (box, sel, cls, vertical) => {
    if (!box) return;
    const g = document.createElement('span');
    g.className = 'glide ' + cls; g.setAttribute('aria-hidden', 'true');
    box.prepend(g); box.classList.add('has-glide');
    let last = null;
    const place = (anim) => {
      const t = box.querySelector(sel);
      if (!t || !t.offsetWidth) { g.style.opacity = 0; return; }
      const L = t.offsetLeft, R = box.clientWidth - (t.offsetLeft + t.offsetWidth);
      const fast = '.26s cubic-bezier(.4,0,.2,1)', slow = '.26s cubic-bezier(.4,0,.2,1) .09s';
      if (!anim || still || last === null) g.style.transition = 'none';
      else if (L > last) g.style.transition = `right ${fast}, left ${slow}, top .2s, height .2s`;
      else g.style.transition = `left ${fast}, right ${slow}, top .2s, height .2s`;
      g.style.left = L + 'px'; g.style.right = R + 'px'; g.style.opacity = 1;
      if (vertical) { g.style.top = t.offsetTop + 'px'; g.style.height = t.offsetHeight + 'px'; }
      last = L;
    };
    place(false);
    new MutationObserver(() => place(true)).observe(box, { subtree: true, attributes: true, attributeFilter: ['aria-selected', 'aria-pressed', 'aria-current'] });
    addEventListener('resize', () => place(false));
    addEventListener('load', () => place(false));
    document.fonts && document.fonts.ready.then(() => place(false));
  };
  make(document.querySelector('.stages[role=tablist]'), '[aria-selected="true"]', 'glide-pill', true);
  make(document.querySelector('.plot-nav'), '.pn[aria-pressed="true"]', 'glide-pill', true);
  make(document.querySelector('.site-header .nav'), 'a[aria-current]', 'glide-line', false);
})();

// Magnetic hero buttons: lean toward the cursor, the label a little further. Fine pointers only.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const btns = [...document.querySelectorAll('.hero .cta .btn')];
  btns.forEach(b => { if (!b.querySelector('.mag')) b.innerHTML = '<span class="mag">' + b.innerHTML + '</span>'; });
  const R = 90;
  let raf = 0, px = 0, py = 0;
  const tick = () => {
    raf = 0;
    btns.forEach(b => {
      const r = b.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const dx = px - cx, dy = py - cy, reach = Math.max(r.width, r.height) / 2 + R;
      const k = Math.hypot(dx, dy) < reach ? 1 : 0;
      b.style.setProperty('--mx', (dx * .18 * k).toFixed(1) + 'px'); b.style.setProperty('--my', (dy * .28 * k).toFixed(1) + 'px');
    });
  };
  addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; if (!raf) raf = requestAnimationFrame(tick); }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { px = py = -9999; tick(); });
})();
