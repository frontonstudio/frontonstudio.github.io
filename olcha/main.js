/* Olcha: zachowanie strony. Bez bibliotek. */
'use strict';

/* ---------- Ustawienia, które zmienia właściciel ---------- */
const USTAWIENIA = {
  // Adres, na który mają trafiać rezerwacje. Pusty = strona pokazowa, nic nie jest wysyłane.
  emailRezerwacji: '',
  telefon: '12 000 00 00',
  // 0 = niedziela, 1 = poniedziałek... null = nieczynne
  godziny: { 0: [13, 20], 1: null, 2: [13, 22], 3: [13, 22], 4: [13, 22], 5: [13, 23], 6: [13, 23] },
  nieczynne: ['12-24', '12-25', '12-26', '01-01'],
  dniDoPrzodu: 21,
  ostatniaRezerwacjaPrzedKoncem: 90 // minut
};

const $ = (s, w = document) => w.querySelector(s);
const $$ = (s, w = document) => [...w.querySelectorAll(s)];
const DNI = ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'];
const MIESIACE = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];

/* ---------- Czas w Krakowie, niezależnie od zegara gościa ---------- */
function terazWKrakowie() {
  const c = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Warsaw', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(new Date()).map(p => [p.type, p.value]));
  return { dzien: new Date(+c.year, c.month - 1, +c.day, 12), minuty: c.hour * 60 + +c.minute };
}
const dwa = n => String(n).padStart(2, '0');
const klucz = d => `${d.getFullYear()}-${dwa(d.getMonth() + 1)}-${dwa(d.getDate())}`;
const dodaj = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);

function wielkanoc(r) { // algorytm Meeusa
  const a = r % 19, b = Math.floor(r / 100), c = r % 100, d = Math.floor(b / 4), e = b % 4;
  const g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 19 * l) / 433);
  const mies = Math.floor((h + l - 7 * m + 90) / 25);
  return new Date(r, mies - 1, (h + l - 7 * m + 33 * mies + 19) % 32, 12);
}
function godzinyDnia(d) {
  if (USTAWIENIA.nieczynne.includes(klucz(d).slice(5))) return null;
  const w = wielkanoc(d.getFullYear());
  if (klucz(d) === klucz(w) || klucz(d) === klucz(dodaj(w, 1))) return null;
  return USTAWIENIA.godziny[d.getDay()];
}

/* ---------- Czy dziś otwarte ---------- */
{
  const { dzien, minuty } = terazWKrakowie();
  const g = godzinyDnia(dzien);
  let tekst;
  if (g && minuty < g[0] * 60) tekst = `Dziś otwieramy o ${g[0]}:00`;
  else if (g && minuty < g[1] * 60) tekst = `Teraz otwarte, do ${g[1]}:00`;
  else {
    let i = 1;
    while (!godzinyDnia(dodaj(dzien, i))) i++;
    const n = dodaj(dzien, i);
    const kiedy = i === 1 ? 'jutro' : `${n.getDate()} ${MIESIACE[n.getMonth()]}`;
    tekst = `${g ? 'Teraz zamknięte' : 'Dziś nieczynne'}. Otwieramy ${kiedy} o ${godzinyDnia(n)[0]}:00`;
  }
  $('[data-dzis]').textContent = tekst;
  $$('.otwarte tr').forEach(tr => tr.classList.toggle('teraz', !!g && tr.dataset.dni.split(',').includes(String(dzien.getDay()))));
}

/* ---------- Nagłówek i menu na telefonie ---------- */
{
  const gora = $('.gora'), ham = $('.hamburger'), nav = $('.nawigacja');
  const przewin = () => gora.classList.toggle('zjechana', scrollY > 40);
  addEventListener('scroll', przewin, { passive: true });
  przewin();
  const ustaw = otw => {
    gora.classList.toggle('otwarta', otw);
    ham.setAttribute('aria-expanded', otw);
    ham.textContent = otw ? 'Zamknij' : 'Więcej';
    $('main').inert = $('footer').inert = otw;
    document.body.style.overflow = otw ? 'hidden' : '';
  };
  ham.addEventListener('click', () => ustaw(ham.getAttribute('aria-expanded') !== 'true'));
  gora.addEventListener('click', e => { if (e.target.closest('a')) ustaw(false); });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && gora.classList.contains('otwarta')) { ustaw(false); ham.focus(); }
  });
  matchMedia('(min-width: 961px)').addEventListener('change', () => ustaw(false));

  const linki = $$('a', nav);
  const oko = new IntersectionObserver(wpisy => wpisy.forEach(w => {
    const a = linki.find(l => l.hash === '#' + w.target.id);
    if (w.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  }), { rootMargin: '-45% 0px -54%' });
  linki.forEach(a => oko.observe($(a.hash)));
}

/* ---------- Odsłanianie przy przewijaniu ---------- */
{
  const el = $$('.odslon, .os');
  const oko = new IntersectionObserver(wpisy => wpisy.forEach(w => {
    if (w.isIntersecting || w.boundingClientRect.top < 0) { w.target.classList.add('jest'); oko.unobserve(w.target); }
  }), { rootMargin: '0px 0px -12%' });
  el.forEach(e => oko.observe(e));
}

/* ---------- Powiększanie zdjęć ---------- */
const lupa = (() => {
  const okno = $('#lupa'), zdj = $('img', okno), opis = $('figcaption', okno);
  let lista = [], nr = 0;
  const pokaz = n => {
    nr = (n + lista.length) % lista.length;
    zdj.src = lista[nr].src;
    zdj.alt = opis.textContent = lista[nr].alt;
  };
  okno.addEventListener('click', e => {
    const krok = e.target.closest('[data-krok]');
    if (krok) pokaz(nr + +krok.dataset.krok);
    else if (!e.target.closest('.pasek') && e.target !== zdj || e.target.closest('[data-zamknij]')) okno.close();
  });
  okno.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') pokaz(nr + 1);
    if (e.key === 'ArrowLeft') pokaz(nr - 1);
  });
  okno.addEventListener('close', () => { document.body.style.overflow = ''; });
  return (l, n) => { lista = l; pokaz(n); document.body.style.overflow = 'hidden'; okno.showModal(); };
})();
{
  const kafle = $$('.kafel'), lista = kafle.map(k => ({ src: k.dataset.duze, alt: k.dataset.alt }));
  kafle.forEach((k, i) => k.addEventListener('click', () => lupa(lista, i)));
}

/* ---------- Menu ---------- */
{
  const zakladki = $$('.zakladki button'), dzialy = $$('.dzial'), filtry = $$('.filtry button');
  const pusto = $('.pusto'), podpis = $('.lewa .podpis'), obrazy = $$('.podglad img');
  $('.zakladki').hidden = $('.filtry').hidden = false;
  let aktywny = 0;

  const podglad = foto => {
    if (!foto) return;
    obrazy.forEach(o => o.classList.toggle('widac', o.dataset.foto === foto));
    podpis.textContent = $(`h4 [data-foto="${foto}"]`).firstChild.textContent;
  };
  const odswiez = () => {
    const bez = filtry.filter(f => f.getAttribute('aria-pressed') === 'true');
    let ile = 0;
    dzialy.forEach((d, i) => {
      d.hidden = i !== aktywny;
      $$('.danie', d).forEach(li => {
        const ma = li.dataset.alergeny.split(', ');
        li.hidden = bez.some(f => ma.includes(f.dataset.bez));
        if (i === aktywny && !li.hidden) ile++;
      });
    });
    pusto.hidden = ile > 0;
    pusto.textContent = ile ? '' : `W dziale „${zakladki[aktywny].textContent}” nie ma dań bez: ${bez.map(f => f.textContent).join(', ')}. Zajrzyj do innego działu.`;
    podglad($$('.danie:not([hidden]) h4 [data-foto]', dzialy[aktywny])[0]?.dataset.foto);
  };
  const wybierz = (i, fokus) => {
    aktywny = (i + zakladki.length) % zakladki.length;
    zakladki.forEach((z, n) => { z.setAttribute('aria-selected', n === aktywny); z.tabIndex = n === aktywny ? 0 : -1; });
    if (fokus) zakladki[aktywny].focus();
    odswiez();
  };
  dzialy.forEach((d, i) => { d.setAttribute('role', 'tabpanel'); d.setAttribute('aria-labelledby', zakladki[i].id); });
  zakladki.forEach((z, i) => {
    z.addEventListener('click', () => wybierz(i));
    z.addEventListener('keydown', e => {
      const krok = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (krok) { e.preventDefault(); wybierz(i + krok, true); }
      if (e.key === 'Home') { e.preventDefault(); wybierz(0, true); }
      if (e.key === 'End') { e.preventDefault(); wybierz(zakladki.length - 1, true); }
    });
  });
  filtry.forEach(f => f.addEventListener('click', () => { f.setAttribute('aria-pressed', f.getAttribute('aria-pressed') !== 'true'); odswiez(); }));

  $$('.danie').forEach(li => {
    const b = $('h4 [data-foto]', li);
    if (!b) return;
    li.addEventListener('pointerenter', () => podglad(b.dataset.foto));
    b.addEventListener('focus', () => podglad(b.dataset.foto));
    $$('[data-foto]', li).forEach(p => p.addEventListener('click', () => {
      const wszystkie = $$('.danie:not([hidden]) h4 [data-foto]', li.closest('.dzial'));
      lupa(wszystkie.map(x => ({ src: `m-${x.dataset.foto}-1000.webp`, alt: x.firstChild.textContent })), wszystkie.indexOf(b));
    }));
  });
  wybierz(0);
}

/* ---------- Rezerwacja ---------- */
{
  const f = $('#formularz'), wynik = $('#wynik'), kal = $('.kalendarz'), sloty = $('.sloty'), najpierw = $('.najpierw');
  f.hidden = false;
  const { dzien: dzis, minuty: teraz } = terazWKrakowie();
  const poniedzialek = dodaj(dzis, -((dzis.getDay() + 6) % 7));
  const koniec = dodaj(dzis, USTAWIENIA.dniDoPrzodu);

  const godzinyDo = d => {
    const g = godzinyDnia(d), lista = [];
    if (!g) return lista;
    for (let m = g[0] * 60; m <= g[1] * 60 - USTAWIENIA.ostatniaRezerwacjaPrzedKoncem; m += 30)
      if (klucz(d) !== klucz(dzis) || m >= teraz + 60) lista.push(`${Math.floor(m / 60)}:${dwa(m % 60)}`);
    return lista;
  };
  const opisDnia = d => `${DNI[d.getDay()]}, ${d.getDate()} ${MIESIACE[d.getMonth()]}`;

  for (let i = 0; i < 28; i++) {
    const d = dodaj(poniedzialek, i), wolny = d >= dzis && d <= koniec && godzinyDo(d).length > 0;
    const l = document.createElement('label'), inp = document.createElement('input'), s = document.createElement('span');
    Object.assign(inp, { type: 'radio', name: 'dzien', value: klucz(d), disabled: !wolny });
    inp.setAttribute('aria-label', opisDnia(d) + (wolny ? '' : ', niedostępny'));
    s.textContent = d.getDate();
    if (i === 0 || d.getDate() === 1) {
      const m = document.createElement('small');
      m.textContent = MIESIACE[d.getMonth()].slice(0, 3);
      s.append(m);
    }
    l.append(inp, s);
    kal.append(l);
  }
  const zKlucza = k => { const [r, m, d] = k.split('-'); return new Date(+r, m - 1, +d, 12); };
  const rysujGodziny = (wybrana = f.godzina?.value) => {
    const lista = f.dzien.value ? godzinyDo(zKlucza(f.dzien.value)) : [];
    najpierw.hidden = lista.length > 0;
    sloty.replaceChildren(...lista.map(g => {
      const l = document.createElement('label'), inp = document.createElement('input'), s = document.createElement('span');
      Object.assign(inp, { type: 'radio', name: 'godzina', value: g, checked: g === wybrana });
      s.textContent = g;
      l.append(inp, s);
      return l;
    }));
  };

  const blad = (pole, tekst) => {
    $('#b-' + pole).textContent = tekst;
    const el = f.elements[pole];
    if (el instanceof Element) el.toggleAttribute('aria-invalid', !!tekst), tekst && el.setAttribute('aria-invalid', 'true');
    return !tekst;
  };
  const wartosc = n => (f.elements[n]?.value || '').trim();
  const reguly = {
    dzien: () => wartosc('dzien') ? '' : 'Wybierz dzień z kalendarza.',
    godzina: () => wartosc('godzina') ? '' : (wartosc('dzien') ? 'Wybierz godzinę.' : 'Wybierz dzień, a potem godzinę.'),
    imie: () => wartosc('imie').length >= 2 ? '' : 'Wpisz imię i nazwisko.',
    telefon: () => {
      const c = wartosc('telefon').replace(/[\s()-]/g, '').replace(/^(\+48|0048)/, '');
      return /^\d{9}$/.test(c) || /^\+\d{8,15}$/.test(c) ? '' : 'Wpisz numer z 9 cyframi, np. 600 100 200.';
    },
    email: () => !wartosc('email') || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(wartosc('email')) ? '' : 'Adres powinien wyglądać tak: anna@poczta.pl.'
  };

  /* Szkic zostaje w tej karcie przeglądarki, żeby odświeżenie nie kasowało wpisanych danych */
  const SZKIC = 'olcha-rezerwacja';
  const zapisz = () => { try { sessionStorage.setItem(SZKIC, JSON.stringify(Object.fromEntries(new FormData(f)))); } catch { /* brak pamięci: trudno */ } };
  try {
    const s = JSON.parse(sessionStorage.getItem(SZKIC) || '{}');
    for (const n of ['osoby', 'dzien', 'imie', 'telefon', 'email', 'uwagi']) {
      if (!s[n]) continue;
      if (n === 'osoby' || n === 'dzien') { const r = $(`[name="${n}"][value="${CSS.escape(s[n])}"]:not(:disabled)`, f); if (r) r.checked = true; }
      else f.elements[n].value = s[n];
    }
    if (f.dzien.value) rysujGodziny(s.godzina);
  } catch { /* uszkodzony szkic: pomijamy */ }

  f.addEventListener('change', e => {
    if (e.target.name === 'dzien') { rysujGodziny(); blad('dzien', ''); if ($('#b-godzina').textContent) blad('godzina', ''); }
    if (e.target.name === 'godzina') blad('godzina', '');
    zapisz();
  });
  f.addEventListener('input', e => { if (e.target.getAttribute('aria-invalid')) blad(e.target.name, reguly[e.target.name]()); zapisz(); });
  f.addEventListener('focusout', e => { const n = e.target.name; if (['telefon', 'email', 'imie'].includes(n) && e.target.value) blad(n, reguly[n]()); });

  f.addEventListener('submit', e => {
    e.preventDefault();
    const zle = Object.keys(reguly).filter(n => !blad(n, reguly[n]()));
    if (zle.length) {
      const n = zle[0], el = f.elements[n];
      const cel = el instanceof Element ? el : $(`[name="${n}"]:not(:disabled)`, f) || $('[name="dzien"]:not(:disabled)', f);
      cel.focus();
      return;
    }
    const os = +wartosc('osoby'), d = zKlucza(wartosc('dzien'));
    pokazWynik([
      ['Stolik', `${os} ${os === 1 ? 'osoba' : os < 5 ? 'osoby' : 'osób'}`],
      ['Termin', `${opisDnia(d)}, ${wartosc('godzina')}`],
      ['Nazwisko', wartosc('imie')],
      ['Telefon', wartosc('telefon')],
      ...(wartosc('email') ? [['E-mail', wartosc('email')]] : []),
      ...(wartosc('uwagi') ? [['Uwagi', wartosc('uwagi')]] : [])
    ]);
  });

  const el = (tag, wlasc = {}, ...dzieci) => { const x = Object.assign(document.createElement(tag), wlasc); x.append(...dzieci); return x; };
  function pokazWynik(pola) {
    const tresc = pola.map(p => p.join(': ')).join('\n'), adres = USTAWIENIA.emailRezerwacji;
    const tyt = el('h3', { tabIndex: -1, textContent: adres ? 'Jeszcze jeden krok' : 'Zgłoszenie wypełnione poprawnie' });
    const dl = el('dl', {}, ...pola.flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', { textContent: v })]));
    const info = el('p', { textContent: adres
      ? 'Wyślij zgłoszenie ze swojej poczty. Rezerwacja jest ważna, gdy oddzwonimy i ją potwierdzimy.'
      : 'To strona pokazowa, więc nic nie zostało wysłane i stolik nie jest zarezerwowany. W działającej restauracji zgłoszenie trafi do obsługi.' });
    const akcje = el('div', { className: 'akcje' });
    if (adres) akcje.append(el('a', { className: 'guzik guzik-ciemny', textContent: 'Wyślij e-mailem', href: `mailto:${adres}?subject=${encodeURIComponent('Rezerwacja stolika')}&body=${encodeURIComponent(tresc)}` }));
    const popraw = el('button', { type: 'button', className: 'guzik guzik-ciemny', textContent: 'Zmień dane' });
    popraw.addEventListener('click', () => { wynik.hidden = true; f.hidden = false; $('[name="osoby"]:checked', f).focus(); });
    akcje.append(popraw);
    wynik.replaceChildren(tyt, dl, info, akcje);
    f.hidden = true;
    wynik.hidden = false;
    tyt.focus({ preventScroll: true });
    wynik.scrollIntoView({ block: 'center' });
  }
}

/* ---------- Mapa Google po kliknięciu ---------- */
{
  const mapa = $('#mapa'), guzik = $('#pokaz-mape');
  guzik.addEventListener('click', () => {
    const ramka = document.createElement('iframe');
    ramka.title = 'Mapa Google: Rynek Podgórski w Krakowie';
    ramka.src = 'https://www.google.com/maps?q=Rynek+Podg%C3%B3rski,+Krak%C3%B3w&z=16&hl=pl&output=embed';
    ramka.referrerPolicy = 'no-referrer-when-downgrade';
    ramka.allowFullscreen = true;
    // Niektóre podglądy stron nie pozwalają osadzać map. Wtedy zostaje link do trasy.
    document.addEventListener('securitypolicyviolation', e => {
      if (!e.blockedURI.includes('google')) return;
      ramka.remove();
      guzik.remove();
      $('p', mapa).textContent = 'Ten podgląd nie pozwala osadzić mapy Google. Otwórz ją w nowej karcie.';
    }, { once: true });
    mapa.append(ramka);
    ramka.focus();
  });
}
