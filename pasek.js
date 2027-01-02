/* Mała plakietka na stronach pokazowych: wraca do Fronton Studio */
(() => {
  try { if (sessionStorage.getItem('fronton-pasek') === '0') return; } catch { /* bez pamięci też działa */ }
  const p = document.createElement('aside');
  p.setAttribute('aria-label', 'Fronton Studio');
  p.innerHTML = '<style>.fs-p{position:fixed;left:16px;bottom:16px;z-index:15;display:flex;align-items:stretch;background:#fff;color:#12151c;font:600 15px/1.3 system-ui,"Segoe UI",sans-serif;box-shadow:0 0 0 1px rgb(18 21 28/.16)}.fs-p a{display:flex;align-items:center;gap:10px;min-height:46px;padding:6px 4px 6px 12px;color:inherit;text-decoration:none}.fs-p a:hover span{text-decoration:underline}.fs-p svg{width:22px;height:22px;flex:none}.fs-p button{width:44px;border:0;padding:0;background:none;color:inherit;font:400 20px/1 system-ui;cursor:pointer}.fs-p :focus-visible{outline:3px solid #0a0a0a;outline-offset:-3px}@media(max-width:700px){.fs-p{position:static;justify-content:center;box-shadow:none;padding-bottom:var(--fs-dol,0)}.fs-p button{display:none}}@media print{.fs-p{display:none}}</style><a href="/#kontakt"><svg viewBox="0 0 800 800" aria-hidden="true"><rect width="800" height="800" fill="#0a0a0a"/><path transform="translate(169 185) scale(11)" fill="#f5f5f5" d="M11 1H42L38 11H7ZM6 14H33L29 24H2ZM1 27H15L11 38H0Z"/></svg><span>Chcę podobną stronę</span></a><button type="button" aria-label="Schowaj plakietkę">×</button>';
  p.className = 'fs-p';
  const dol = document.querySelector('nav.dol, .bar:last-of-type');
  if (dol && getComputedStyle(dol).position === 'fixed') p.style.setProperty('--fs-dol', dol.offsetHeight + 'px');
  p.querySelector('button').addEventListener('click', () => { p.remove(); try { sessionStorage.setItem('fronton-pasek', '0'); } catch { /* trudno */ } });
  document.body.append(p);
})();
