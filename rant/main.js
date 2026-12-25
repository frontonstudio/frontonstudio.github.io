/* Rant: menu, pół na pół, koszyk. Bez bibliotek. */
'use strict';

/* ---------- Ustawienia, które zmienia właściciel ---------- */
const USTAWIENIA = {
  // Adres, na który mają trafiać zamówienia. Pusty = strona pokazowa, nic nie jest wysyłane.
  emailZamowien: '',
  godziny: { 0: [12, 21], 1: [12, 22], 2: [12, 22], 3: [12, 22], 4: [12, 22], 5: [12, 23], 6: [12, 23] },
  nieczynne: ['12-24', '12-25', '01-01'],
  dowoz: 9, dowozGratisOd: 120, minimumDowozu: 40,
  czasPrzygotowania: 30 // minut
};

const $ = (s, w = document) => w.querySelector(s);
const $$ = (s, w = document) => [...w.querySelectorAll(s)];
const el = (tag, wlasc = {}, ...dzieci) => { const x = Object.assign(document.createElement(tag), wlasc); x.append(...dzieci); return x; };
const zl = n => `${n}\u00a0zł`;
const spokojnie = matchMedia('(prefers-reduced-motion: reduce)');

const MENU = Object.fromEntries($$('.pizza').map(li => [li.dataset.id, { nazwa: li.dataset.nazwa, m: +li.dataset.m, d: +li.dataset.d }]));
const CM = { m: '32 cm', d: '42 cm' };

/* ---------- Czas w Krakowie ---------- */
const MIES = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
const dwa = n => String(n).padStart(2, '0');
const dodajDni = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
function teraz() {
  const c = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Warsaw', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(p => [p.type, p.value]));
  return { dzien: new Date(+c.year, c.month - 1, +c.day, 12), minuty: c.hour * 60 + +c.minute };
}
function wielkanoc(r) {
  const a = r % 19, b = Math.floor(r / 100), c = r % 100, d = Math.floor(b / 4), e = b % 4, g = Math.floor((8 * b + 13) / 25);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 19 * l) / 433);
  const mies = Math.floor((h + l - 7 * m + 90) / 25);
  return new Date(r, mies - 1, (h + l - 7 * m + 33 * mies + 19) % 32, 12);
}
function godzinyDnia(d) {
  if (USTAWIENIA.nieczynne.includes(`${dwa(d.getMonth() + 1)}-${dwa(d.getDate())}`) || +d === +wielkanoc(d.getFullYear())) return null;
  return USTAWIENIA.godziny[d.getDay()];
}
/* Najbliższy dzień, w którym można jeszcze zamówić, i jego godziny */
function terminy() {
  const t = teraz();
  for (let i = 0; i < 14; i++) {
    const d = dodajDni(t.dzien, i), g = godzinyDnia(d), lista = [];
    if (!g) continue;
    const od = i ? g[0] * 60 + 30 : Math.max(g[0] * 60 + 30, Math.ceil((t.minuty + USTAWIENIA.czasPrzygotowania) / 15) * 15);
    for (let m = od; m <= g[1] * 60; m += 15) lista.push(`${Math.floor(m / 60)}:${dwa(m % 60)}`);
    if (lista.length) return { dzien: i === 0 ? 'dziś' : i === 1 ? 'jutro' : `${d.getDate()} ${MIES[d.getMonth()]}`, lista, zaraz: i === 0 && t.minuty >= g[0] * 60 };
  }
}
{
  const { dzien, minuty } = teraz(), g = godzinyDnia(dzien);
  let i = 1;
  while (!godzinyDnia(dodajDni(dzien, i))) i++;
  const n = dodajDni(dzien, i);
  $('[data-dzis]').textContent = g && minuty < g[0] * 60 ? `Dziś otwieramy o ${g[0]}:00`
    : g && minuty < g[1] * 60 ? `Teraz otwarte, do ${g[1]}:00`
    : `${g ? 'Teraz zamknięte' : 'Dziś zamknięte'}. Otwieramy ${i === 1 ? 'jutro' : `${n.getDate()} ${MIES[n.getMonth()]}`} o ${godzinyDnia(n)[0]}:00`;
  if (g) $$('.otwarte tr').forEach(tr => tr.classList.toggle('teraz', tr.dataset.dni.split(',').includes(String(dzien.getDay()))));
}

/* ---------- Pizze obracają się przy przewijaniu ---------- */
if (!spokojnie.matches) {
  const krazki = $$('[data-obrot]');
  let czeka = false;
  addEventListener('scroll', () => {
    if (czeka) return;
    czeka = true;
    requestAnimationFrame(() => {
      krazki.forEach(k => { const r = k.parentElement.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) k.style.transform = `rotate(${(scrollY * k.dataset.obrot).toFixed(2)}deg)`; });
      czeka = false;
    });
  }, { passive: true });
}

/* ---------- Koszyk: dane ---------- */
const PAMIEC = 'rant-zamowienie';
let koszyk = [];
try {
  const z = JSON.parse(sessionStorage.getItem(PAMIEC) || '[]');
  if (Array.isArray(z)) koszyk = z.filter(p => p && typeof p.k === 'string' && typeof p.nazwa === 'string' && p.cena > 0 && p.ile > 0 && Array.isArray(p.foto) && p.foto.every(f => MENU[f]));
} catch { /* brak pamięci: zaczynamy od zera */ }
const suma = () => koszyk.reduce((s, p) => s + p.cena * p.ile, 0);

const kom = $('.komunikat');
let zegar;
function powiedz(t) { kom.textContent = t; kom.classList.add('widac'); clearTimeout(zegar); zegar = setTimeout(() => kom.classList.remove('widac'), 2200); }

function doKoszyka(p) {
  const jest = koszyk.find(x => x.k === p.k);
  if (jest) jest.ile = Math.min(jest.ile + 1, 20); else koszyk.push({ ...p, ile: 1 });
  odswiez();
  powiedz(`Dodano: ${p.nazwa}`);
}

/* ---------- Menu ---------- */
let rozmiar = 'm';
{
  $('.opcje').hidden = false;
  $$('[name=rozmiar]').forEach(r => { r.checked = r.value === 'm'; r.addEventListener('change', () => { rozmiar = r.value; ceny(); }); });
  const wege = $('#wege');
  wege.checked = false;
  wege.addEventListener('change', () => {
    $('.lista').classList.toggle('bez', wege.checked);
    $$('.pizza').forEach(li => { li.hidden = wege.checked && li.dataset.wege !== '1'; });
  });
  $$('.pizza').forEach(li => $('.dodaj', li).addEventListener('click', () => {
    const id = li.dataset.id;
    doKoszyka({ k: `${id}-${rozmiar}`, nazwa: MENU[id].nazwa, opis: CM[rozmiar], cena: MENU[id][rozmiar], foto: [id] });
  }));
  $$('.dodaj-dod').forEach(b => b.addEventListener('click', () => {
    const { nazwa, cena } = b.closest('li').dataset;
    doKoszyka({ k: nazwa, nazwa, opis: '', cena: +cena, foto: [] });
  }));
}

/* ---------- Pół na pół ---------- */
const skl = $('.skladanie');
const polowki = () => [skl.elements.lewa.value, skl.elements.prawa.value];
const cenaPol = () => Math.max(...polowki().map(i => MENU[i][rozmiar]));
function opisPol() {
  const [l, p] = polowki();
  $('#pol-opis').textContent = l === p ? `Cała ${MENU[l].nazwa.toLowerCase()}, ${CM[rozmiar]}` : `${MENU[l].nazwa} i ${MENU[p].nazwa.toLowerCase()}, ${CM[rozmiar]}`;
  $('#pol-cena').textContent = zl(cenaPol());
}
function rysujPol(strona) {
  const o = $(strona === 'lewa' ? '.dwie .l' : '.dwie .p');
  o.classList.remove('nowa');
  o.src = `${skl.elements[strona].value}-900.webp`;
  void o.offsetWidth;
  o.classList.add('nowa');
}
skl.hidden = false;
skl.reset();
skl.addEventListener('change', e => { rysujPol(e.target.name); opisPol(); });
skl.addEventListener('submit', e => {
  e.preventDefault();
  const [l, p] = polowki();
  if (l === p) doKoszyka({ k: `${l}-${rozmiar}`, nazwa: MENU[l].nazwa, opis: CM[rozmiar], cena: MENU[l][rozmiar], foto: [l] });
  else doKoszyka({ k: `${[l, p].sort().join('+')}-${rozmiar}`, nazwa: `${MENU[l].nazwa} i ${MENU[p].nazwa.toLowerCase()}`, opis: `pół na pół, ${CM[rozmiar]}`, cena: cenaPol(), foto: [l, p] });
});
$('#losuj').addEventListener('click', () => {
  const ids = Object.keys(MENU), stare = polowki();
  let l, p;
  do { l = ids[Math.floor(Math.random() * ids.length)]; p = ids[Math.floor(Math.random() * ids.length)]; } while (l === p || (l === stare[0] && p === stare[1]));
  skl.elements.lewa.value = l; skl.elements.prawa.value = p;
  rysujPol('lewa'); rysujPol('prawa'); opisPol();
});
function ceny() {
  $$('.pizza').forEach(li => { $('.cena', li).textContent = zl(MENU[li.dataset.id][rozmiar]); });
  opisPol();
}

/* ---------- Koszyk: okno ---------- */
const okno = $('#koszyk'), form = $('#zamowienie'), wynik = $('.wynik', okno);
function zamek(otw) { document.documentElement.style.overflow = otw ? 'hidden' : ''; }
$$('[data-koszyk]').forEach(b => b.addEventListener('click', () => {
  wynik.hidden = true;
  odswiez(); godziny();
  okno.showModal(); zamek(true); $('#kosz-tyt').focus();
}));
okno.addEventListener('click', e => { if (e.target === okno || e.target.closest('[data-zamknij]')) okno.close(); });
okno.addEventListener('close', () => zamek(false));

function godziny() {
  const t = terminy(), s = $('#godzina'), bylo = s.value;
  const opcje = t.lista.map(g => `${t.dzien}, ${g}`);
  if (t.zaraz) opcje.unshift(`jak najszybciej, około ${t.lista[0]}`);
  s.replaceChildren(...opcje.map(o => el('option', { value: o, textContent: o })));
  if (opcje.includes(bylo)) s.value = bylo;
}
const dowoz = () => form.elements.sposob.value === 'dowoz';
const kosztDowozu = () => dowoz() && suma() < USTAWIENIA.dowozGratisOd ? USTAWIENIA.dowoz : 0;

function odswiez() {
  try { sessionStorage.setItem(PAMIEC, JSON.stringify(koszyk)); } catch { /* trudno */ }
  $$('[data-suma]').forEach(s => { s.textContent = zl(suma()); });
  const sa = koszyk.length > 0;
  form.hidden = !sa || !wynik.hidden;
  $('.pusty', okno).hidden = sa || !wynik.hidden;
  $('.pozycje', okno).replaceChildren(...koszyk.map(p => {
    const mini = el('div', { className: 'mini' + (p.foto.length > 1 ? ' pol2' : '') }, ...p.foto.map(f => el('img', { src: `${f}-480.webp`, alt: '', width: 64, height: 64 })));
    const guz = (znak, opis, o) => {
      const b = el('button', { type: 'button', textContent: znak });
      b.setAttribute('aria-label', `${opis}: ${p.nazwa}`);
      b.addEventListener('click', () => {
        p.ile = Math.min(p.ile + o, 20);
        if (p.ile < 1) koszyk = koszyk.filter(x => x !== p);
        odswiez();
        const nowy = $$('.pozycje .ile button', okno).find(x => x.getAttribute('aria-label') === `${opis}: ${p.nazwa}` && x.dataset.k === p.k);
        (nowy || $('#kosz-tyt')).focus();
      });
      b.dataset.k = p.k;
      return b;
    };
    return el('li', {}, mini,
      el('div', {}, el('b', { textContent: p.nazwa }), p.opis ? `${p.opis}, ` : '', el('span', { className: 'cena', textContent: zl(p.cena * p.ile) })),
      el('div', { className: 'ile' }, guz('−', 'Mniej', -1), el('span', { textContent: p.ile }), guz('+', 'Więcej', 1)));
  }));
  $('#p-adres').hidden = !dowoz();
  const brak = USTAWIENIA.minimumDowozu - suma();
  $('#b-minimum').textContent = dowoz() && brak > 0 ? `Dowozimy od ${zl(USTAWIENIA.minimumDowozu)}. Brakuje ${zl(brak)}.` : '';
  const r = [];
  if (dowoz()) r.push(['Dania', zl(suma())], ['Dowóz', kosztDowozu() ? `${zl(kosztDowozu())}` : 'gratis']);
  $('.rachunek').replaceChildren(...r.flatMap(([a, b]) => [el('dt', { textContent: a }), el('dd', { textContent: b })]),
    el('dt', { className: 'razem', textContent: 'Razem' }), el('dd', { className: 'razem', textContent: zl(suma() + kosztDowozu()) }));
}
$$('[name=sposob]').forEach(r => r.addEventListener('change', odswiez));

/* ---------- Sprawdzenie i podsumowanie ---------- */
const wart = n => form.elements[n].value.trim();
const REGULY = {
  adres: () => !dowoz() || /\d/.test(wart('adres')) && wart('adres').length > 4 ? '' : 'Wpisz ulicę i numer, np. Długa 5/2.',
  imie: () => wart('imie').length > 1 ? '' : 'Wpisz imię, żebyśmy wiedzieli, kogo wołać.',
  telefon: () => { const c = wart('telefon').replace(/[\s()-]/g, '').replace(/^(\+48|0048)/, ''); return /^\d{9}$/.test(c) || /^\+\d{8,15}$/.test(c) ? '' : 'Wpisz numer z 9 cyframi, np. 600 100 200.'; }
};
function sprawdz(n) {
  const t = REGULY[n]();
  $('#b-' + n).textContent = t;
  if (t) form.elements[n].setAttribute('aria-invalid', 'true'); else form.elements[n].removeAttribute('aria-invalid');
  return !t;
}
form.addEventListener('input', e => { if (e.target.getAttribute('aria-invalid')) sprawdz(e.target.name); });
form.addEventListener('submit', e => {
  e.preventDefault();
  const zle = Object.keys(REGULY).filter(n => !sprawdz(n));
  if ($('#b-minimum').textContent) { form.elements.sposob[1].focus(); return; }
  if (zle.length) { form.elements[zle[0]].focus(); return; }
  const linie = koszyk.map(p => `${p.ile} × ${p.nazwa}${p.opis ? ` (${p.opis})` : ''}, ${zl(p.cena * p.ile)}`);
  const dane = [dowoz() ? `Dowóz: ${wart('adres')}` : 'Odbiór w lokalu', `Kiedy: ${wart('godzina')}`, `${wart('imie')}, ${wart('telefon')}`, ...(wart('uwagi') ? [`Uwagi: ${wart('uwagi')}`] : []), `Razem: ${zl(suma() + kosztDowozu())}`];
  const adres = USTAWIENIA.emailZamowien;
  const tyt = el('h3', { tabIndex: -1, textContent: adres ? 'Jeszcze jeden krok' : 'Zamówienie wypełnione poprawnie' });
  const wroc = el('button', { type: 'button', className: 'guzik guzik-nieb', textContent: 'Wróć do zamówienia' });
  wroc.addEventListener('click', () => { wynik.hidden = true; odswiez(); $('#kosz-tyt').focus(); });
  wynik.replaceChildren(tyt, el('ul', {}, ...linie.map(l => el('li', { textContent: l }))), el('ul', {}, ...dane.map(l => el('li', { textContent: l }))),
    el('p', { textContent: adres ? 'Wyślij zamówienie ze swojej poczty. Przyjmujemy je, gdy oddzwonimy.' : 'To strona pokazowa, więc nic nie zostało wysłane i nikt nie piecze tej pizzy. W\u00a0działającej pizzerii zamówienie trafi do kuchni.' }));
  if (adres) wynik.append(el('a', { className: 'guzik guzik-czer', textContent: 'Wyślij e-mailem', href: `mailto:${adres}?subject=${encodeURIComponent('Zamówienie')}&body=${encodeURIComponent([...linie, '', ...dane].join('\n'))}` }), ' ');
  wynik.append(wroc);
  wynik.hidden = false;
  odswiez();
  $('.kosz-tresc').scrollTop = 0;
  tyt.focus();
});

/* ---------- Galeria ---------- */
{
  const tasma = $('.tasma'), lupa = $('#lupa'), zdj = $('img', lupa), opis = $('p', lupa), kadry = $$('.kadr');
  let nr = 0;
  $('.strzalki').hidden = false;
  $$('.strzalki button').forEach(b => b.addEventListener('click', () => tasma.scrollBy({ left: b.dataset.w * innerWidth * .6, behavior: spokojnie.matches ? 'auto' : 'smooth' })));
  const pokaz = n => { nr = (n + kadry.length) % kadry.length; zdj.src = kadry[nr].dataset.duze; zdj.alt = opis.textContent = kadry[nr].dataset.alt; };
  kadry.forEach((k, i) => k.addEventListener('click', () => { pokaz(i); lupa.showModal(); zamek(true); }));
  lupa.addEventListener('click', e => { const k = e.target.closest('[data-krok]'); if (k) pokaz(nr + +k.dataset.krok); else if (e.target.closest('[data-zamknij]') || e.target.matches('.scena')) lupa.close(); });
  lupa.addEventListener('keydown', e => { if (e.key === 'ArrowRight') pokaz(nr + 1); if (e.key === 'ArrowLeft') pokaz(nr - 1); });
  lupa.addEventListener('close', () => zamek(false));
}

/* ---------- Mapa Google po kliknięciu ---------- */
$('#pokaz-mape').addEventListener('click', () => {
  const mapa = $('#mapa');
  const ramka = el('iframe', { title: 'Mapa Google: Plac Axentowicza w Krakowie', src: 'https://www.google.com/maps?q=Plac+Axentowicza,+Krak%C3%B3w&z=16&hl=pl&output=embed', referrerPolicy: 'no-referrer-when-downgrade', allowFullscreen: true });
  document.addEventListener('securitypolicyviolation', e => {
    if (!e.blockedURI.includes('google')) return;
    ramka.remove(); $('#pokaz-mape').remove();
    $('p', mapa).textContent = 'Ten podgląd nie pozwala osadzić mapy Google. Otwórz ją przyciskiem poniżej.';
  }, { once: true });
  mapa.append(ramka); ramka.focus();
});

ceny();
odswiez();
