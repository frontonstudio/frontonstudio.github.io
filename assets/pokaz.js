// Strony pokazowe: numery i adresy są wymyślone, więc przyciski nie dzwonią do nikogo,
// tylko wyjaśniają, co zrobiłyby na prawdziwej stronie.
(function(){
  var T={
    tel:['Tu zadzwoni klient','Firma jest wymyślona, więc numer nie działa. Na Twojej stronie ten przycisk od razu wybierze Twój numer.'],
    mapa:['Tu włączy się nawigacja','Adres jest wymyślony. Na Twojej stronie ten przycisk otworzy trasę do Twojej firmy w Mapach Google.'],
    mail:['Tu otworzy się e-mail','Adres jest wymyślony. Na Twojej stronie klient napisze prosto do Ciebie.']
  };
  var d;
  function okno(k){
    if(!d){
      d=document.createElement('dialog');d.className='fs-okno';d.setAttribute('aria-labelledby','fs-t');
      d.innerHTML='<div><h2 id="fs-t"></h2><p></p><p class="fs-guziki"><a href="/#kontakt">Zamów darmowy podgląd</a><button type="button">Wróć do strony</button></p></div>';
      document.body.appendChild(d);
      d.querySelector('button').addEventListener('click',function(){d.close()});
      d.addEventListener('click',function(e){if(e.target===d)d.close()});
    }
    d.querySelector('h2').textContent=T[k][0];d.querySelector('p').textContent=T[k][1];
    d.showModal();
  }
  document.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('[data-pokaz]');
    if(!a||!window.HTMLDialogElement)return;
    e.preventDefault();okno(a.getAttribute('data-pokaz'));
  });
})();
