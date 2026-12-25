// Fronton Studio: menu na telefonie, szyld z nazwą firmy, formularz
(function(){
  'use strict';
  var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  var spokojnie=matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* menu na telefonie */
  var roz=$('.rozwin'),nav=$('#menu-strony');
  if(roz&&nav){
    var menu=function(o){nav.classList.toggle('otwarte',o);roz.setAttribute('aria-expanded',o);roz.textContent=o?'Zamknij':'Menu'};
    roz.addEventListener('click',function(){menu(!nav.classList.contains('otwarte'))});
    nav.addEventListener('click',function(e){if(e.target.closest('a'))menu(false)});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&nav.classList.contains('otwarte')){menu(false);roz.focus()}});
    document.addEventListener('click',function(e){if(!e.target.closest('.gora'))menu(false)});
  }

  /* jak daleko przewinąć zrzut strony po najechaniu */
  var kadry=$$('.pole .kadr');
  if(kadry.length&&window.ResizeObserver){
    var ro=new ResizeObserver(function(l){l.forEach(function(x){$('img',x.target).style.setProperty('--wys',Math.round(x.contentRect.height)+'px')})});
    kadry.forEach(function(k){ro.observe(k)});
  }

  /* szyld: nazwa firmy zawsze mieści się na tablicy */
  var pole=$('#nazwa'),zmienione=false;
  if(pole){
    var napis=$('.napis'),miara=$('.miara',napis),kwadrat=$('i',napis),wartosc=pole.value;
    var szer=function(st,fs){miara.style.fontStretch=st+'%';miara.style.fontSize=fs+'px';return miara.offsetWidth};
    var dopasuj=function(){
      var W=napis.clientWidth,t=pole.value||pole.placeholder,m=getComputedStyle(napis),max=Math.min(parseFloat(m.height)*.76,150),st=125,fs=max;
      miara.textContent=t;
      var cel=W-max*.62;
      if(szer(125,max)>cel){
        if(szer(62,max)<=cel){var a=62,b=125;while(b-a>.6){var s=(a+b)/2;if(szer(s,max)<=cel)a=s;else b=s}st=a}
        else{st=62;fs=max;for(var i=0;i<4;i++)fs=Math.floor(fs*cel/szer(62,fs)*10)/10}
      }
      pole.style.fontSize=fs+'px';pole.style.fontStretch=st+'%';
      var w=szer(st,fs);
      kwadrat.style.fontSize=fs+'px';kwadrat.style.transform='translate('+(w+fs*.12)+'px,'+(-.02*fs)+'px)';
    };
    /* szkice stron */
    var ekrany=$$('.ekran');
    var adres=function(t){
      var z={'ą':'a','ć':'c','ę':'e','ł':'l','ń':'n','ó':'o','ś':'s','ź':'z','ż':'z','&':'i'};
      return (t.toLowerCase().replace(/[ąćęłńóśźż&]/g,function(c){return z[c]}).normalize('NFD').replace(/[^a-z0-9]/g,'').slice(0,40)||'twojafirma')+'.pl';
    };
    var wpisz=function(){
      var t=pole.value.trim()||'Twoja nazwa',naj=Math.max.apply(null,t.split(/\s+/).map(function(x){return x.length}));
      ekrany.forEach(function(e){
        var n=$('.n',e);if(!n)return;
        n.textContent=t;n.style.setProperty('--k',Math.min(1,8.4/naj,Math.sqrt(17/Math.max(t.length,1))).toFixed(3));
      });
      $('#adres').textContent=adres(pole.value);
    };
    var wstaw=function(k){
      var t=document.getElementById('szkic-'+k);$('.telefon').setAttribute('data-s',k);
      ekrany.forEach(function(e){var s=$('.s',e);if(s)s.remove();e.appendChild(t.content.firstElementChild.cloneNode(true))});
      wpisz();
    };
    var licznik=0;
    var zmien=function(k){
      if(spokojnie){wstaw(k);return}
      var nr=++licznik;
      ekrany.forEach(function(e){e.classList.add('zamkniete')});
      setTimeout(function(){
        if(nr!==licznik)return;
        wstaw(k);
        var im=$$('.ekran img'),czek=Promise.all(im.map(function(i){return i.decode?i.decode().catch(function(){}):0}).concat(document.fonts?document.fonts.ready:0));
        Promise.race([czek,new Promise(function(r){setTimeout(r,900)})]).then(function(){
          if(nr===licznik)requestAnimationFrame(function(){ekrany.forEach(function(e){e.classList.remove('zamkniete')})});
        });
      },290);
    };
    pole.addEventListener('input',function(){zmienione=true;dopasuj();wpisz();przepisz()});
    pole.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();pole.blur()}});
    pole.addEventListener('mouseup',function(e){if(!zmienione){e.preventDefault();pole.select()}});
    $$('input[name=branza]').forEach(function(r){r.addEventListener('change',function(){zmien(r.value)})});
    var br=$('input[name=branza]:checked');
    dopasuj();
    ekrany.forEach(function(e){e.classList.add('zamkniete')});
    if(document.fonts&&document.fonts.ready)document.fonts.ready.then(dopasuj);
    zmien(br?br.value:'obiady');
    var sz=innerWidth;addEventListener('resize',function(){if(innerWidth!==sz){sz=innerWidth;dopasuj()}});
  }
  var firma=$('#f-firma'),wlasna=false;
  if(firma)firma.addEventListener('input',function(){wlasna=!!firma.value});
  function przepisz(){if(firma&&!wlasna)firma.value=pole.value.trim()}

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
      f.reset();wlasna=false;f.hidden=false;$('#wynik').hidden=true;var g=$('button[type=submit]',f);g.disabled=false;g.textContent='Zamów darmowy podgląd';$('#f-firma').focus();
    });
  }
})();
