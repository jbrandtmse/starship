#!/bin/zsh
# Who was here before the map was: what is in the store, over several visits. zsh test/chart-old.sh page.html port   (the port's own test browser, never anybody's real one)
P=$1; export SHOOT_PORT=$2; Z='const W=__sc,C=W.chart,Z=ms=>new Promise(r=>setTimeout(r,ms)),ok=(n,v,x)=>(v?"ok  ":"BAD ")+n+(v?"":": "+x);'
v() { node tools/shoot.mjs --timeout 60 --size 412x915 --phone 1 --page "$P?debug&save&hud&q=low" --out .cache/chart-old "$@" 2>&1 | grep "ok  \|BAD\|FAILED"; }
B='W.start?.();if(W.intro)W.intro.active=false;W.landed?.();await Z(1600);'
put() { echo "W.seen.clear();for(const i of $1)W.seen.add(i);W.store.set('seen',$1);W.store.set('chart',$2);return 'ok   '" ; }
v a="$Z$B$(put "['bridge','galley','holo2']" undefined)" > /dev/null
v b="$Z$B return ok('an old visitor finds theirs filled in',C.has('galley')&&C.has('holo2')&&C.fresh===0&&!C.has('brig'),[C.fresh,...C.kept.d])+' '+$(echo "(W.seen.clear(),W.store.set('seen',undefined),W.store.set('chart',undefined),'')")"
v c="$Z$B const c=W.store.get('chart');return ok('a new one gets an empty sheet',c&&!C.has('galley')&&!c.d.includes('galley'),JSON.stringify(c))+(W.seen.add('galley'),W.store.set('seen',[...W.seen]),'')"
v d="$Z$B return ok('and what they have not looked at is still to be drawn on the next visit',!C.has('galley')&&C.fresh>=1,[C.fresh,...C.kept.d])+(W.map(),await Z(300),W.store.set('seen',[...W.seen]),'')"
v e="$Z$B const r=ok('but only once',C.has('galley')&&C.fresh===0,[C.fresh,...C.kept.d]);W.store.set('chart',[7,'x']);return r"
v f="$Z$B W.map();const r=ok('a damaged record: there is still a map',document.querySelectorAll('#panel .rooms button').length>24,'');W.store.set('chart',{d:'x',s:{},m:'q',o:[['a']]});return r"
v g="$Z$B W.map();const r=ok('and another',document.querySelectorAll('#panel .rooms button').length>24,'');W.seen.clear();W.store.set('seen',undefined);W.store.set('chart',undefined);return r"
node tools/shoot.mjs --quit
