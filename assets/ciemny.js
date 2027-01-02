// Fronton Studio: menu na telefonie, więcej projektów, formularz
(function(){
  'use strict';
  var $=function(s,w){return (w||document).querySelector(s)};
  var spokojnie=matchMedia('(prefers-reduced-motion:reduce)').matches;
  var menu=$('#nav'),toggle=$('.toggle'),tel=matchMedia('(max-width:860px)');
  function pokaz(o){
    toggle.hidden=!tel.matches;toggle.setAttribute('aria-expanded',String(o));
    toggle.setAttribute('aria-label',o?'Zamknij menu':'Otwórz menu');menu.hidden=tel.matches&&!o;
  }
  pokaz(false);
  tel.addEventListener('change',function(){pokaz(false)});
  toggle.addEventListener('click',function(){pokaz(menu.hidden)});
  document.addEventListener('click',function(e){if(!toggle.contains(e.target)&&tel.matches)pokaz(false)});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!menu.hidden&&tel.matches){pokaz(false);toggle.focus()}});
  var more=$('.more'),inne=$('#inne');
  if(more){
    inne.hidden=true;more.hidden=false;
    more.addEventListener('click',function(){
      inne.hidden=!inne.hidden;more.setAttribute('aria-expanded',String(!inne.hidden));
      $('span',more).textContent=inne.hidden?'Pokaż więcej':'Pokaż mniej';
      if(!inne.hidden){$('a',inne).focus({preventScroll:true});inne.scrollIntoView({block:'center'})}
    });
  }
  /* formularz: zapis w Formularzach Google, bez przeładowania strony */
  var f=$('#formularz');
  if(f){
    f.noValidate=true;
    var tresci={'f-firma':'Wpisz nazwę firmy lub lokalu.','f-mail':'Wpisz poprawny adres e-mail, żebym mógł odpisać.'};
    var sprawdz=function(i){
      var ok=i.checkValidity()&&i.value.trim()!=='';
      if(i.type==='email')ok=ok&&/^\S+@\S+\.\S{2,}$/.test(i.value.trim());
      i.setAttribute('aria-invalid',!ok);$('#'+i.id+'-blad').textContent=ok?'':tresci[i.id];return ok;
    };
    var wym=[$('#f-firma'),$('#f-mail')];
    wym.forEach(function(i){
      i.addEventListener('blur',function(){if(i.value)sprawdz(i)});
      i.addEventListener('input',function(){if(i.getAttribute('aria-invalid')==='true')sprawdz(i)});
    });
    f.addEventListener('submit',function(e){
      e.preventDefault();
      var zle=wym.filter(function(i){return !sprawdz(i)});
      if(zle.length){zle[0].focus();return}
      if(f.elements.www.value)return;
      var g=$('button[type=submit]',f),opis=g.textContent,b=$('#f-blad');
      g.disabled=true;g.textContent='Wysyłam';b.textContent='';
      var d=new URLSearchParams(new FormData(f));d.delete('www');
      var mail=$('#f-mail').value.trim();
      fetch(f.action,{method:'POST',mode:'no-cors',credentials:'omit',body:d}).then(function(){
        var w=$('#wynik');f.hidden=true;w.hidden=false;$('#wynik-mail').textContent=mail;w.focus({preventScroll:true});
        w.scrollIntoView({block:'center',behavior:spokojnie?'auto':'smooth'});
      }).catch(function(){
        g.disabled=false;g.textContent=opis;
        b.textContent='Nie udało się wysłać. Sprawdź połączenie z internetem i spróbuj jeszcze raz albo napisz na frontonstudio.strony@gmail.com.';
      });
    });
    $('#jeszcze').addEventListener('click',function(){
      f.reset();f.hidden=false;$('#wynik').hidden=true;var g=$('button[type=submit]',f);g.disabled=false;g.textContent='Zamów darmowy podgląd';$('#f-firma').focus();
    });
  }
})();
