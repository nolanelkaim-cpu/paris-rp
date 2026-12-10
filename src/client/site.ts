/** Interactions des pages publiques. Le site reste lisible et navigable sans JavaScript. */
document.documentElement.classList.add('js');

// Menu mobile
const toggle = document.querySelector<HTMLButtonElement>('.menu-toggle');
const menu = document.getElementById('menu');
const setMenu = (open: boolean) => {
  toggle?.setAttribute('aria-expanded', String(open));
  menu?.classList.toggle('open', open);
};
toggle?.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
menu?.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menu?.classList.contains('open')) { setMenu(false); toggle?.focus(); }
});

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// En-tête : transparent sur le décor d'accueil, flouté dès que la page défile
const header = document.querySelector<HTMLElement>('.site-header');
if (header && !header.classList.contains('is-solid')) {
  const update = () => header.classList.toggle('is-scrolled', window.scrollY > 24);
  update();
  window.addEventListener('scroll', update, { passive: true });
}

// Parallaxe du décor d'accueil : léger, désactivé si le mouvement réduit est demandé
const stage = document.querySelector<HTMLElement>('[data-stage]');
if (stage && !reduceMotion) {
  const layers = Array.from(stage.querySelectorAll<HTMLElement>('[data-depth]'));
  let mx = 0, my = 0, frame = 0;
  const paint = () => {
    frame = 0;
    const scroll = Math.min(window.scrollY, window.innerHeight);
    for (const layer of layers) {
      const depth = Number(layer.dataset.depth);
      layer.style.transform = `translate3d(${(-mx * depth).toFixed(1)}px, ${(-my * depth * 0.5 + scroll * depth * 0.012).toFixed(1)}px, 0)`;
    }
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(paint); };
  window.addEventListener('scroll', schedule, { passive: true });
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    window.addEventListener('pointermove', (e) => { mx = e.clientX / window.innerWidth - 0.5; my = e.clientY / window.innerHeight - 0.5; schedule(); }, { passive: true });
  }
  schedule();
}

// Sélection des métiers : un seul panneau déployé à la fois
document.querySelectorAll<HTMLElement>('[data-factions]').forEach((list) => {
  const panels = Array.from(list.querySelectorAll<HTMLElement>('.faction'));
  const activate = (panel: HTMLElement) => {
    panels.forEach((p) => {
      const on = p === panel;
      p.dataset.active = String(on);
      p.querySelector('.faction-tab')?.setAttribute('aria-expanded', String(on));
    });
  };
  panels.forEach((panel) => {
    const tab = panel.querySelector<HTMLElement>('.faction-tab');
    tab?.addEventListener('click', () => activate(panel));
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) panel.addEventListener('mouseenter', () => activate(panel));
  });
  list.addEventListener('filtered', () => {
    const current = panels.find((p) => p.dataset.active === 'true' && !p.hidden);
    const first = panels.find((p) => !p.hidden);
    if (!current && first) activate(first);
  });
});

// Apparition progressive
const revealed = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('seen');
      observer.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -5% 0px' });
  revealed.forEach((el) => observer.observe(el));
} else revealed.forEach((el) => el.classList.add('seen'));

// Filtres et recherche (métiers, galerie et actualités)
const filterables = new Set<HTMLElement>();
document.querySelectorAll<HTMLElement>('.filters, [data-search-input]').forEach((el) => { const section = el.closest('section'); if (section) filterables.add(section); });
filterables.forEach((section) => {
  const search = section.querySelector<HTMLInputElement>('[data-search-input]');
  let filter = '';
  const apply = () => {
    const query = (search?.value ?? '').trim().toLowerCase();
    let visible = 0;
    section.querySelectorAll<HTMLElement>('[data-category]').forEach((item) => {
      item.hidden = !((!filter || item.dataset.category === filter) && (!query || (item.dataset.search ?? '').includes(query)));
      if (!item.hidden) { visible++; item.classList.add('seen'); }
    });
    const empty = section.querySelector<HTMLElement>('[data-empty]');
    if (empty) empty.hidden = visible > 0;
    section.querySelectorAll('[data-factions]').forEach((el) => el.dispatchEvent(new Event('filtered')));
  };
  section.querySelectorAll<HTMLElement>('.filters').forEach((group) => group.addEventListener('click', (e) => {
    const button = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-filter]');
    if (!button) return;
    filter = button.dataset.filter ?? '';
    group.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
    apply();
  }));
  search?.addEventListener('input', apply);
});

// Visionneuse d'images
const shots = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-lightbox]'));
if (shots.length && typeof HTMLDialogElement === 'function') {
  const dialog = document.createElement('dialog');
  dialog.className = 'lightbox';
  dialog.setAttribute('aria-label', 'Image agrandie');
  dialog.innerHTML = `<img alt=""><div class="lightbox-bar"><p aria-live="polite"></p><div class="flex gap-2">
    <button type="button" class="btn btn-ghost btn-sm" data-step="-1">Précédente</button>
    <button type="button" class="btn btn-ghost btn-sm" data-step="1">Suivante</button>
    <button type="button" class="btn btn-primary btn-sm" data-close>Fermer</button></div></div>`;
  document.body.append(dialog);
  const img = dialog.querySelector('img')!;
  const caption = dialog.querySelector('p')!;
  let list = shots;
  let index = 0;
  const show = (i: number) => {
    index = (i + list.length) % list.length;
    const shot = list[index]!;
    img.src = shot.href;
    img.alt = shot.dataset.caption ?? '';
    caption.textContent = `${shot.dataset.caption}${shot.dataset.description ? ` : ${shot.dataset.description}` : ''} (${index + 1} sur ${list.length})`;
  };
  shots.forEach((shot) => shot.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    list = shots.filter((s) => !s.closest('li')?.hidden);
    show(list.indexOf(shot));
    dialog.showModal();
    document.body.style.overflow = 'hidden';
  }));
  dialog.addEventListener('close', () => { document.body.style.overflow = ''; });
  dialog.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    if (target === dialog || target.closest('[data-close]')) return dialog.close();
    const step = target.closest<HTMLElement>('[data-step]')?.dataset.step;
    if (step) show(index + Number(step));
  });
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(index - 1);
    if (e.key === 'ArrowRight') show(index + 1);
  });
}

// Statistiques en direct : actualisées chaque minute tant que la page est visible
const liveStats = document.querySelectorAll<HTMLElement>('[data-stat]');
if (liveStats.length) {
  const numbers = new Intl.NumberFormat('fr-FR');
  const read = (stats: any): Record<string, number | undefined> => ({
    'discord-members': stats.discord?.members,
    'discord-online': stats.discord?.online,
    'roblox-members': stats.roblox?.members,
    'tiktok-followers': stats.tiktok?.followers,
    'youtube-subscribers': stats.youtube?.subscribers,
  });
  const refresh = async () => {
    if (document.hidden) return;
    try {
      const response = await fetch('/api/stats', { headers: { accept: 'application/json' } });
      if (!response.ok) return;
      const values = read(await response.json());
      liveStats.forEach((el) => { const v = values[el.dataset.stat ?? '']; if (typeof v === 'number') el.textContent = numbers.format(v); });
    } catch { /* on garde les chiffres affichés */ }
  };
  setInterval(refresh, 60_000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
}

document.addEventListener('click', (event) => {
  const target = event.target as HTMLElement;
  const open = target.closest<HTMLElement>('[data-member]');
  if (open) {
    const dialog = document.getElementById(`member-${open.dataset.member}`) as HTMLDialogElement | null;
    if (dialog && typeof dialog.showModal === 'function') dialog.showModal();
    return;
  }
  if (target instanceof HTMLDialogElement && target.classList.contains('member-dialog')) target.close();
});

// Formulaire de candidature : compteur de caractères et protection contre le double envoi.
document.querySelectorAll<HTMLElement>('[data-count-for]').forEach((counter) => {
  const area = document.getElementById(counter.dataset.countFor ?? '') as HTMLTextAreaElement | null;
  const min = Number(counter.dataset.min ?? 0);
  if (!area) return;
  const update = () => {
    const n = area.value.trim().length;
    counter.textContent = n >= min ? `${n} caractères — c’est bon` : `${n} / ${min} caractères minimum`;
    counter.dataset.ok = String(n >= min);
  };
  area.addEventListener('input', update);
  update();
});
document.querySelector<HTMLFormElement>('.form-apply')?.addEventListener('submit', (event) => {
  const button = (event.currentTarget as HTMLFormElement).querySelector<HTMLButtonElement>('[data-submit]');
  if (button && event.currentTarget instanceof HTMLFormElement && event.currentTarget.checkValidity()) { button.disabled = true; button.textContent = 'Envoi en cours…'; }
});

// Équipe : recherche instantanée par pseudo ou rôle.
const teamSearch = document.querySelector<HTMLInputElement>('[data-team-search]');
teamSearch?.addEventListener('input', () => {
  const query = teamSearch.value.trim().toLowerCase();
  let shown = 0;
  document.querySelectorAll<HTMLElement>('.team-group').forEach((group) => {
    let visible = 0;
    group.querySelectorAll<HTMLElement>('.member').forEach((member) => {
      const match = !query || (member.querySelector('.member-open')?.textContent ?? '').toLowerCase().includes(query);
      member.hidden = !match;
      if (match) visible += 1;
    });
    group.hidden = visible === 0;
    shown += visible;
  });
  const empty = document.querySelector<HTMLElement>('[data-team-empty]');
  if (empty) empty.hidden = shown > 0;
});
