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
