(() => {
  const root = document.documentElement;
  const cfg = JSON.parse(document.body.dataset.motionSettings || '{}');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => reduced.matches || root.dataset.motion === 'off';

  /* Name and portrait drift. Runs only while the hero is on screen. */
  const hero = document.querySelector('.hero');
  if (hero) {
    const giant = hero.querySelector('.giant'), figure = hero.querySelector('.figure');
    let tx = 0, x = 0, raf = 0, visible = true;
    const draw = () => {
      raf = 0;
      if (still()) { giant.style.transform = figure.style.transform = ''; x = tx = 0; return; }
      if (!visible) return;
      x += (tx - x) * 0.08;
      const s = Math.min(1, scrollY / hero.offsetHeight);
      giant.style.transform = `translate3d(${(-x * cfg.nameShift - s * cfg.scrollShift).toFixed(2)}px,0,0)`;
      figure.style.transform = `translate3d(${(x * cfg.portraitShift).toFixed(2)}px,0,0)`;
      if (Math.abs(tx - x) > 0.002) kick();
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(draw); };
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
      hero.addEventListener('pointermove', ev => { tx = (ev.clientX / innerWidth - 0.5) * 2; kick(); });
      hero.addEventListener('pointerleave', () => { tx = 0; kick(); });
    }
    addEventListener('scroll', kick, { passive: true });
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) kick(); }).observe(hero);
    reduced.addEventListener('change', kick);
    root.addEventListener('motionchange', kick);
  }

  /* Project pictures settle in once, when first reached. */
  const pics = document.querySelectorAll('.frames');
  if (pics.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(list => list.forEach(en => {
      if (en.isIntersecting) { en.target.classList.remove('wait'); io.unobserve(en.target); }
    }), { rootMargin: '0px 0px -12% 0px' });
    pics.forEach(el => { if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('wait'); io.observe(el); } });
  }

  /* Motion switch */
  document.querySelectorAll('.motion').forEach(b => {
    const label = () => { b.textContent = root.dataset.motion === 'off' ? 'Turn motion on' : 'Turn motion off'; };
    if (reduced.matches) return;
    b.hidden = false; label();
    b.addEventListener('click', () => {
      const off = root.dataset.motion !== 'off';
      if (off) root.dataset.motion = 'off'; else delete root.dataset.motion;
      try { localStorage.setItem('motion', off ? 'off' : 'on'); } catch {}
      label(); root.dispatchEvent(new Event('motionchange'));
    });
  });

  /* Copy address: useful on computers with no mail app */
  document.querySelectorAll('.copy').forEach(b => {
    const status = b.parentElement.querySelector('.copy-status'), text = b.parentElement.querySelector('span');
    b.hidden = false;
    b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(b.dataset.copy); status.textContent = 'Address copied'; }
      catch { getSelection().selectAllChildren(text); status.textContent = 'Address selected. Press Ctrl+C to copy.'; }
    });
  });

  /* Video: explain a failed load, stop it when scrolled away */
  document.querySelectorAll('video').forEach(v => {
    const fail = () => { v.parentElement.querySelector('.video-error').hidden = false; };
    v.addEventListener('error', fail); v.querySelector('source').addEventListener('error', fail);
    new IntersectionObserver(([en]) => { if (!en.isIntersecting && !v.paused) v.pause(); }).observe(v);
  });
  document.querySelectorAll('img').forEach(i => i.addEventListener('error', () => i.classList.add('broken')));
})();
