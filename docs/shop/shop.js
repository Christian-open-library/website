{
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const ic=n=>`<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const TYPE={tee:'T-shirts',crew:'Sweatshirts',poster:'Posters',framed:'Framed prints',canvas:'Giant canvases',mug:'Mugs'},ONE={tee:'T-shirt',crew:'Sweatshirt',poster:'Poster',framed:'Framed print',canvas:'Canvas',mug:'Mug'};
const LOOK={quote:'Quotes',cover:'Book covers',page:'Old pages',art:'Drawings'},ON={tee:' on T-shirts',crew:' on sweatshirts',poster:' on posters',framed:', framed',canvas:' on canvas',mug:' on mugs'};
const GOLD='hark-1885 grace-1894 david-1898 shepherd-1895 night-1911 key-1874 hymns-1902 saints-1887 sacredheart-1877 lampstand-1916 ruth-1899'.split(' ');
const SIZES={s:'12 x 16',m:'18 x 24',t:'12 x 18',u:'20 x 30',l:'24 x 36',b:'30 x 40',x:'40 x 60'};
// tall old covers go on tall paper, so nothing has to be cut off or added
const tall=id=>['poster','framed'].some(t=>STOCK[id+'-'+t]&&Object.keys(STOCK[id+'-'+t].v).some(k=>k.endsWith('|t')));
const SZ=(t,id)=>t=='canvas'?['l','b','x']:tall(id)?t=='framed'?['t','l']:['t','u','l']:['s','m','l'];
// what is really in the shop: STOCK has every size and color of every item with its price
const has_=(id,t)=>STOCK[id+'-'+t],part_=(id,t,n)=>[...new Set(Object.keys(has_(id,t).v).map(k=>k.split('|')[n]))],colorsOf=(id,t)=>part_(id,t,0),sizesOf=(id,t)=>part_(id,t,1);
const kindOf=(id,t)=>t=='tee'&&has_(id,t)?.fit=='boxy'?'boxy':t,FIRST={'badly-tee':'Blue Spruce'};
const base=(id,t)=>{const c=colorsOf(id,t),own=FIRST[id+'-'+t]||D[id][t];return c.includes(own)?own:c[0]};
const money=p=>'$'+(p%1?p.toFixed(2):p.toLocaleString('en-US'));
const sku=c=>has_(c.id,c.type).v[isCloth(c.type)?c.color+'|'+c.size:(c.type=='framed'?c.f:'')+'|'+c.s];

// ---- the goods, as one flat list ----
const D={};
for(const [id,words,by,year,trad,subj,from,link,poster,dark,light,tee,crew] of Q)D[id]={id,look:'quote',title:words,by,year,trad,subj:subj.split(' '),from,link,poster,dark,light,tee,crew,edge:'sml',white:'sml'};
for(const [id,title,by,year,trad,subj,ratio,edge,white,pub,scan,fam,held,look='cover',did] of B)D[id]={id,look,did,title,by,year,trad,subj:subj.split(' '),ratio,edge:FITS[id]||edge,white:FITS[id]||edge,soft:SOFT[id]||'',pub,link:A+scan,fam,held};
for(const [id,title,by,made,when,year,trad,subj,edge,soft,scan,fam,for_,src] of P)D[id]={id,look:'art',title,by,made,when,year,trad,subj:subj.split(' '),ratio:.75,edge,white:edge,soft,pub:made+for_,link:/^http/.test(scan)?scan:A+scan,fam,for_,src};
const item=(d,type)=>{const st=has_(d.id,type);if(!st)return null;const p=Object.values(st.v).map(v=>v[1]);return {key:d.id+'-'+type,d,type,price:Math.min(...p),top:Math.max(...p)}};
const quotes=Q.map(q=>D[q[0]]),books=B.map(b=>D[b[0]]),drawn=P.map(p=>D[p[0]]),turn=(a,n)=>a.slice(n).concat(a.slice(0,n));
// deal them out so neighbors differ in kind and design
const hands=[books.map(d=>item(d,'framed')),quotes.map(d=>item(d,'poster')),turn(quotes,8).map(d=>item(d,'tee')),turn(quotes,20).map(d=>item(d,'crew')),turn(quotes,14).map(d=>item(d,'framed')),turn(books,5).map(d=>item(d,'poster')),drawn.map(d=>item(d,'poster')),turn(quotes,30).map(d=>item(d,'canvas')),quotes.map(d=>item(d,'mug'))].map(h=>h.filter(Boolean));
const ALL=[];for(let i=0;hands.some(h=>h.length>i);i++)for(const h of hands)if(h[i])ALL.push(h[i]);
ALL.forEach((x,i)=>x.n=i);
const KEY=Object.fromEntries(ALL.map(x=>[x.key,x]));

// ---- colors ----
const lum=h=>[1,3,5].reduce((a,i,k)=>a+[.2126,.7152,.0722][k]*(parseInt(h.slice(i,i+2),16)/255)**2.2,0);
const contrast=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05)};
const inksOn=(d,cloth)=>{const dark=lum(cloth)<.3;return (dark?d.dark:d.light).map(c=>contrast(c,cloth)<2.5?dark?'#fff4d9':'#1b1b1c':c)};
// poster papers: the design's own, then plain ones
const papers=d=>[['As shown',[d.poster[0],d.poster[1],d.poster.slice(2)]]],papers_=d=>{const own=[d.poster[0],d.poster[1],d.poster.slice(2)],o=[['As shown',own]];for(const [n,c,f] of [['Cream','#f7f0df','white'],['Black','#1b1b1c','black'],['Navy','#202845','blue'],['Red','#a3231a','red']])if(!(f==own[1]))o.push([n,[c,f,inksOn(d,c)]]);return o};
const isCloth=t=>t=='tee'||t=='crew',choice=(id,t)=>{const c=colorsOf(id,t);return Object.entries(CLOTH[kindOf(id,t)]).filter(([n])=>c.includes(n))};
const families=x=>isCloth(x.type)?choice(x.d.id,x.type).map(c=>c[1][1]):x.d.poster?papers(x.d).map(p=>p[1][1]):[x.d.fam];
for(const x of ALL)x.fam=new Set(families(x));

// ---- pictures ----
$('defs').innerHTML=Object.entries(ART).map(([id,[,a,b]])=>[a,b].map((g,i)=>g.length?`<g id="a-${id}-${i+1}" transform="scale(.5)">${g.map(([eo,p])=>`<path${eo?' fill-rule="evenodd"':''} d="${p}"/>`).join('')}</g>`:'').join('')).join('');
const art=(id,inks,style='')=>`<svg class="a" viewBox="0 0 1200 ${ART[id][0]}" style="${style}" aria-hidden="true"><use href="#a-${id}-1" fill="${inks[0]}"/>${ART[id][2].length?`<use href="#a-${id}-2" fill="${inks[1]||inks[0]}"/>`:''}</svg>`;
const inch=v=>`calc(${v.toFixed(3)}*var(--in))`;
const place=(l,t,w,h)=>`--l:${inch(l)};--t:${inch(t)};--q:${inch(w)};--r:${inch(h)}`;
// words on a sheet of colored paper
const sheet=(w,h,e,f,c,k,draw)=>{const m=e=='white'?w*.09:0,W=w-2*m,H=h-2*m,aw=Math.min(W*.76,H*.78/k);
  return `<div class="pc ${f}" style="--w:${w};--h:${h}"><div class="pp" style="${m?'':`background:${c}`}">${m?`<div style="${place(m,m,W,H)};background:${c}"></div>`:''}${draw(place((w-aw)/2,(h-aw*k)/2,aw,aw*k))}</div></div>`};
// one print: size, frame, border, paper
const print=(id,{s='s',f='none',e='edge',p=0}={},lazy)=>{
  const d=D[id],[w,h]=SIZE[s];let bg='',in_;
  if(d.poster){const [,[c,,ink]]=papers(d)[p]||papers(d)[0];return sheet(w,h,e,f,c,ART[id][0]/1200,q=>art(id,ink,q))}
  else{const alt=esc(d.title+', '+(d.when||d.year)),src=`full/${id}-${tall(id)?23:34}.webp`;
    let q='--l:-1px;--t:-1px;--q:calc(100% + 2px);--r:calc(100% + 2px)';if(e=='white'){const [mw,mh]={s:[9.1,12.5],m:[13.6,18.7],l:[18.5,27.5]}[s],iw=Math.min(mw,mh*d.ratio),ih=iw/d.ratio;q=place((w-iw)/2,(h-ih)/2,iw,ih)}
    in_=`<img src="${src}" alt="${alt}" style="${q}"${lazy?' loading="lazy"':''} decoding="async">`}
  return `<div class="pc ${f}" style="--w:${w};--h:${h}"><div class="pp" style="${bg}">${in_}</div></div>`};
// the printer's own picture of the shirt in that color
const worn=(id,t,color,small)=>`wear/${id}-${t}-${color.replaceAll(' ','_')}${small?'-t':''}.webp`;
const shirt=(id,kind,color,near,small)=>{const t=kind=='crew'?'crew':'tee',z=small?680:1200;return `<div class="gv${near?' near':''}"><img src="${worn(id,t,color,small)}" width="${z}" height="${z}" alt="${esc(`${ONE[t]}, ${color}, printed with the words: ${D[id].title}`)}" decoding="async"></div>`};
const three=(d,o,lazy)=>`<div class="three" style="gap:${inch(3)}">${d.of.map(i=>print(i,{...o,s:'s'},lazy)).join('')}</div>`;
// the picture on a tile, in the color people filtered for when there is one
const shape=x=>x.type=='mug'?'mg':isCloth(x.type)?'fl'+(x.type=='crew'?' c':''):'pr';
const pic=(x,fams)=>{const {d,type}=x,say=esc(ONE[type]+(isCloth(type)?', '+(x.o?.color||base(d.id,type))+', printed with the words: ':': ')+d.title);
  if(isCloth(type)){const k=kindOf(d.id,type),own=x.o?.color||base(d.id,type),hit=fams?.size&&!fams.has(CLOTH[k][own][1])&&choice(d.id,type).find(c=>fams.has(c[1][1])),c=hit?hit[0]:own;
    return `<img src="${worn(d.id,type,c,1)}" width="680" height="680" alt="${esc(`${ONE[type]}, ${c}, printed with the words: ${d.title}`)}" loading="lazy" decoding="async">`}
  if(type=='mug')return `<img src="grid/${d.id}-mug.webp" width="900" height="900" alt="${say}" loading="lazy" decoding="async">`;
  let p=0;if(d.poster&&fams?.size){const i=papers(d).findIndex(q=>fams.has(q[1][1]));p=Math.max(i,0)}
  if(type=='canvas')return `<div style="display:contents;--in:calc(60cqw/24)">${print(d.id,{s:'l',f:'cv',p},1)}</div>`;
  if(type=='poster')return p?`<div style="display:contents;--in:calc(66cqw/12)">${print(d.id,{p},1)}</div>`:`<img src="grid/${d.id}.webp" width="600" height="${tall(d.id)?'900" class="tl':800}" alt="${say}" loading="lazy" decoding="async">`;
  const f=frameOf(x);return `<div style="display:contents;--in:calc(${tall(d.id)?64:69}cqw/13.24)">${p?print(d.id,{f,p},1):`<div class="pc ${f}" style="--w:12;--h:${tall(d.id)?18:16}"><div class="pp"><img src="grid/${d.id}.webp" alt="${say}" loading="lazy" decoding="async" style="--l:-1px;--t:-1px;--q:calc(100% + 2px);--r:calc(100% + 2px)"></div></div>`}</div>`};
const FR=['black','oak','black'],frameOf=x=>x.o?.f||FR[x.n%3];
const quoted=d=>d.look=='quote'&&!d.of?`“${d.title[0].toUpperCase()+d.title.slice(1)}”`:d.title;
const kindName=x=>x.type=='framed'?'Framed':kindOf(x.d.id,x.type)=='boxy'?'Boxy T-shirt':ONE[x.type],from_=x=>(x.top>x.price?'from ':'')+money(x.price);
const tile=(x,fams)=>{const q=x.d.look=='quote';
  return `<a class="it" href="#${x.key}" aria-label="${esc((q?quoted(x.d)+' '+x.d.by:x.d.title)+'. '+kindName(x)+(x.o?.color?', '+x.o.color:'')+', '+from_(x))}"><div class="stage ${shape(x)}">${pic(x,fams)}</div><b>${esc(q?x.d.by:x.d.title)}</b>${x.d.look=='art'?`<span>${esc(x.d.by)}</span>`:''}<span>${kindName(x)} <i>${from_(x)}</i></span></a>`};

// ---- search ----
const plain=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’'.]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const SAME={shirt:['tee'],shirts:['tee'],tshirt:['tee'],tshirts:['tee'],tee:['tee'],tees:['tee'],top:['tee','crew'],clothes:['tee','crew'],clothing:['tee','crew'],apparel:['tee','crew'],sweatshirt:['crew'],sweatshirts:['crew'],sweater:['crew'],sweaters:['crew'],crewneck:['crew'],hoodie:['crew'],hoodies:['crew'],jumper:['crew'],canvas:['canvas'],canvases:['canvas'],giant:['canvas'],huge:['canvas'],big:['canvas','poster'],poster:['poster'],posters:['poster'],print:['poster','framed'],prints:['poster','framed'],picture:['poster','framed'],pictures:['poster','framed'],art:['poster','framed'],wall:['poster','framed'],frame:['framed'],framed:['framed'],frames:['framed'],mug:['mug'],mugs:['mug'],cup:['mug'],cups:['mug'],coffee:['mug']};
const WORDS={tee:'t shirt',crew:'sweatshirt',poster:'poster print',framed:'framed print frame',canvas:'giant canvas wall art',mug:'coffee mug cup'};
const MORE={early:'church father fathers patristic ancient',catholic:'catholic saint monk medieval',reform:'reformed reformation reformer protestant',puritan:'puritan reformed',england:'anglican english',baptist:'baptist',scots:'scottish scotland presbyterian',kjv:'bible verse scripture kjv king james'};
const HUE={navy:'blue',grey:'black',ivory:'white',beige:'brown',orange:'yellow'};
const STOP=new Set('a an the of on in with for and or to by is'.split(' '));
for(const x of ALL){const d=x.d,kids=(d.of||[]).map(i=>D[i]);
  x.head=' '+plain([d.by,...kids.map(k=>k.by)].join(' '));x.name=' '+plain(d.title+' '+kids.map(k=>k.title).join(' '));
  x.rest=' '+plain([WORDS[x.type],{quote:'famous quote saying words',cover:'real old book cover',page:'real old book page picture engraving',art:'famous old art artwork drawing drawings sketch picture engraving engravings etching woodcut masterpiece artist'}[d.look],...d.subj.map(s=>SUBJ[s]),...d.trad.split(' ').filter(Boolean).map(t=>TRAD[t]+' '+MORE[t]),d.from||'',d.pub||'',d.year,d.look=='cover'?'book cover old vintage':'',[...x.fam].map(f=>FAMILY[f][0]).join(' '),isCloth(x.type)?choice(x.d.id,x.type).map(c=>c[0]).join(' ')+(kindOf(x.d.id,x.type)=='boxy'?' as colour boxy':' comfort colors'):'','gift'].join(' '))}
const near=(a,b)=>{if(Math.abs(a.length-b.length)>1)return false;let i=0,j=0,m=0;while(i<a.length&&j<b.length){if(a[i]==b[j]){i++;j++}else{if(++m>1)return false;if(a[i+1]==b[j]&&a[i]==b[j+1]){i+=2;j+=2}else if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++}}}return m+(a.length-i)+(b.length-j)<2};
const VOCAB=[...new Set(ALL.flatMap(x=>(x.head+x.name+x.rest).split(' ')).filter(w=>w.length>4))];
const read=q=>plain(q.replace(/t[- ]shirt/gi,'tshirt')).split(' ').filter(w=>w&&!STOP.has(w)).map(w=>{
  if(SAME[w])return {w,types:SAME[w]};
  const fam=HUE[w]||Object.keys(FAMILY).find(f=>f==w||FAMILY[f][0].toLowerCase().split(' ').includes(w));
  const known=ALL.some(x=>(x.head+x.name+x.rest).includes(' '+w));
  return {w,fam,alt:!known&&w.length>4?VOCAB.filter(v=>near(w,v)||v.length>w.length&&near(w,v.slice(0,w.length))):[]}});
const score=(x,ws)=>{let t=0;for(const {w,types,fam,alt} of ws){
  if(types){if(!types.includes(x.type)&&!x.name.includes(' '+w))return 0;t+=2;continue}
  let k=0;for(const v of [w,...(alt||[])]){const c=v==w?1:.6;k=Math.max(k,x.head.includes(' '+v)?c*9:x.name.includes(' '+v)?c*7:x.rest.includes(' '+v)?c*2:0)}
  if(fam&&x.fam.has(fam))k=Math.max(k,3);if(!k)return 0;t+=k}return t||1};

// ---- filters ----
const PRICES={a:['Under $50',p=>p<50],b:['$50 to $100',p=>p>=50&&p<=100],c:['Over $100',p=>p>100]};
const SORT={best:'Featured',low:'Price, low to high',high:'Price, high to low',name:'Writer, A to Z',old:'Oldest writer first'};
const slug=s=>plain(s).replace(/ /g,'-');
const who=d=>/\d:\d/.test(d.by)?'King James Bible':d.by;
const WRITER={};for(const x of ALL)for(const n of new Set((x.d.of||[x.d.id]).map(i=>who(D[i]))))if(n)(WRITER[slug(n)]??=[n,0])[1]++;
const WL=Object.keys(WRITER).sort((a,b)=>WRITER[b][1]-WRITER[a][1]||WRITER[a][0].localeCompare(WRITER[b][0]));
const test={look:(x,k)=>x.d.look==k,by:(x,k)=>x.d.of?x.d.of.some(i=>slug(who(D[i]))==k):slug(who(x.d))==k,trad:(x,k)=>x.d.trad.split(' ').includes(k),subj:(x,k)=>x.d.subj.includes(k),color:(x,k)=>x.fam.has(k),price:(x,k)=>PRICES[k][1](x.price)};
const GROUPS=[['look','What’s on it',Object.keys(LOOK),k=>LOOK[k]],['by','Writer or artist',WL,k=>WRITER[k][0]],['trad','Tradition',Object.keys(TRAD),k=>TRAD[k]],['subj','Subject',Object.keys(SUBJ),k=>SUBJ[k]],['color','Color',Object.keys(FAMILY),k=>FAMILY[k][0]],['price','Price',Object.keys(PRICES),k=>PRICES[k][0]]];
for(const g of GROUPS)g[2]=g[2].filter(k=>ALL.some(x=>test[g[0]](x,k)));
const nameOf=Object.fromEntries(GROUPS.map(([g,,,f])=>[g,f]));
const blank=()=>({type:'',q:'',sort:'best',look:new Set,by:new Set,trad:new Set,subj:new Set,color:new Set,price:new Set});
let F=blank(),allW=false,list=[],shown=0;
const pass=(x,skip)=>(skip=='type'||!F.type||x.type==F.type)&&GROUPS.every(([g])=>g==skip||!F[g].size||[...F[g]].some(k=>test[g](x,k)));
const found=()=>{if(!F.q)return ALL.map(x=>[x,1]);const ws=read(F.q);return ALL.map(x=>[x,score(x,ws)]).filter(p=>p[1])};
const active=()=>GROUPS.flatMap(([g])=>g=='look'?[]:[...F[g]].map(k=>[g,k]));

// the ways to narrow things down. Down the side on a computer, inside search on a phone
const side=()=>{
  const has=(g,k)=>g=='type'?ALL.some(x=>x.type==k&&pass(x,g)):ALL.some(x=>test[g](x,k)&&pass(x,g)),on=(g,k)=>g=='type'?F.type==k:F[g].has(k);
  const btn=(g,k,n)=>`<li><button data-g="${g}" data-k="${k}" aria-pressed="${on(g,k)}"${on(g,k)||has(g,k)?'':' disabled'}>${esc(n)}</button></li>`;
  const one=([g,h,ks,f])=>{let l=ks;if(g=='by'&&!allW)l=ks.filter((k,i)=>i<8||F.by.has(k));
    return `<div><h3>${h}</h3>${g=='color'?`<div class="cs">${ks.map(k=>`<button data-g="color" data-k="${k}" aria-pressed="${on(g,k)}" aria-label="${f(k)}" title="${f(k)}"${on(g,k)||has(g,k)?'':' disabled'}><i style="background:${FAMILY[k][1]}"></i></button>`).join('')}</div>`:`<ul>${l.map(k=>btn(g,k,f(k))).join('')}</ul>`}${g=='by'&&ks.length>8?`<button class="txt" data-w>${allW?'Show fewer':`All ${ks.length} writers`}</button>`:''}</div>`};
  const G=Object.fromEntries(GROUPS.map(g=>[g[0],g]));
  $('side').innerHTML=$('nar').innerHTML=one(['type','Get it as',Object.keys(TYPE).filter(t=>Object.keys(STOCK).some(k=>k.endsWith('-'+t))),k=>TYPE[k]])+['by','subj','trad','color','price'].map(k=>one(G[k])).join('')};
// the colors people asked for, by filter or by name in the search
const hues=()=>F.color.size?F.color:new Set(F.q?read(F.q).map(w=>w.fam).filter(Boolean):[]);

// ---- the feed: every part of the shop, one after another, with rows to swipe in between ----
// 'stand-tee:Graphite' is the same shirt shown in another color, 'key-1874-framed:oak' the same print in another frame
const get=s=>s.trim().split(/\s+/).map(k=>{const [a,b]=k.split(':');if(!b||!KEY[a])return KEY[a];const c=b.replace(/_/g,' '),n=a+'-'+slug(c);return KEY[n]??={...KEY[a],key:n,o:isCloth(KEY[a].type)?{color:c}:{f:c}}}).filter(Boolean);
const grid=(l,all)=>`<div class="grid${all==1?'':' trim'}">${l.map(x=>x=='own'?'':typeof x=='string'?x:tile(x)).join('')}</div>`;
const row=(h,l,f)=>l.length?`<div class="rowh"><h3>${h}</h3><div>${f?`<button class="txt" data-see="${f}">See all</button>`:''}<button class="arr" data-by="-1" aria-label="Back">${ic('back')}</button><button class="arr" data-by="1" aria-label="More">${ic('on')}</button></div></div><div class="row">${l.map(x=>typeof x=='string'?x:tile(x)).join('')}</div>`:'';
const PARTS=[['cover','Covers'],['page','Pages'],['art','Drawings'],['quote','Quotes'],['poster','Posters'],['framed','Framed']];
// a picture from edge to edge: name of the picture, where it goes, what it says
const shot=(n,to,say,cap='',cls='',h='',cost='')=>`<a class="scene ${cls}" href="#${to}" aria-label="${say}"><picture><source media="(min-width:640px)" srcset="s/${n}-b.webp"><img src="s/${n}-a.webp" alt="" loading="lazy" decoding="async"></picture>${h?`<h2>${h}</h2>`:''}${cap?`<span class="cap"><b>${cap}</b><span>${cost||from_(KEY[to])}</span></span>`:''}</a>`;
const part=(k,h,say,body,top='')=>`<section class="sec" id="p-${k}">${top||`<h2>${h}</h2>`}${say?`<p class="say">${say}</p>`:''}${body}</section>`;
// close-ups cut from the full-size scans
const close=(...ks)=>`<div class="row mc">${ks.map(i=>{const x=KEY[i+'-poster'];return `<a class="it" href="#${x.key}"><div class="stage mac"><img src="s/m-${i}.webp" width="1100" height="1100" alt="" loading="lazy" decoding="async"></div><b>${esc(x.d.title)}, ${x.d.when||x.d.year}</b><span>Poster <i>${from_(x)}</i></span></a>`}).join('')}</div>`;
const feed=()=>{
  const cv=!!KEY['read-canvas'],trio=(...a)=>shot('trio','stand-poster','Three posters two feet wide and three feet tall, pinned in a row over a green couch','24 x 36 inch posters',...a,money(STOCK['stand-poster'].v['|l'][1])+' each');
  const w=WL.filter(k=>quotes.some(d=>slug(who(d))==k&&ALL.some(x=>x.d==d))).map(k=>{const d=quotes.find(d=>slug(who(d))==k&&ALL.some(x=>x.d==d)),n=WRITER[k][0].split(' ');
    return `<button class="who" data-see="by:${k}" style="background:${d.poster[0]};color:${d.poster[2]}">${esc(/Bible/.test(WRITER[k][0])?WRITER[k][0]:n.at(-1))}</button>`});
  const all=(n,f)=>`<p class="all"><button class="btn alt" data-see="${f}">${n}</button></p>`,n_=(g,k)=>ALL.filter(x=>g=='type'?x.type==k:test[g](x,k)).length,gap='<div style="height:1.8rem"></div>',low=t=>money(Math.min(...ALL.filter(x=>x.type==t).map(x=>x.price)));
  $('feed').innerHTML=
  part('cover','Covers','Scanned from the real old books. No AI art.',grid(get('grace-1894-framed pilgrim-1908-poster hark-1885-poster key-1874-framed:oak hymns-1902-poster saints-1887-poster heroes-1900-poster sacredheart-1877-framed'),8)+close('grace-1894','hark-1885','hymns-1902','saints-1887')
    +grid(get('david-1898-poster star-1903-poster hymns-1902-framed:oak night-1911-poster shepherd-1895-poster lampstand-1916-poster ruth-1899-poster pilgrim-1898-poster'),8)+shot('three','hymns-1902-framed','Three framed covers in a row on a green wall','Framed covers')
    +row('Christmas',get('hark-1885-poster star-1903-poster hark-1885-framed:white carol-hark-poster dore-star-poster'),'subj:christmas')+row('Catholic books',get('key-1874-poster sacredheart-1877-framed:white saints-1887-poster key-1874-framed'),'trad:catholic')+row('Hymns and prayers',get('hymns-1902-poster grace-1894-poster hark-1885-framed:oak grace-1894-framed:oak hymns-1902-framed shepherd-1895-poster'),'subj:hymns')
    +close('david-1898','heroes-1900','key-1874')+all(`See all ${n_('look','cover')} covers`,'look:cover'))
  +part('page','Pages','Real pages from the real old books. No AI art.',grid(get('dore-lions-framed rhead-apollyon-poster dore-horse-poster commandment-framed:oak carol-hark-poster dore-star-poster dore-storm-poster rhead-gate-poster'),8)+close('dore-horse','rhead-apollyon','commandment','dore-lions')
    +row('Bible engravings by Gustave Doré',get('dore-emmaus-poster dore-lions-poster dore-star-poster dore-lions-framed:oak dore-storm-poster dore-horse-poster'),'by:'+slug('Gustave Doré'))+row('Pilgrim’s Progress',get('rhead-gate-poster pilgrim-1908-poster rhead-apollyon-poster pilgrim-1898-poster'),'subj:pilgrim')+all(`See all ${n_('look','page')} pages`,'look:page'),shot('lean','dore-lions-framed','Daniel in the lions’ den, a framed engraving standing on a wood floor','Daniel in the Lions’ Den, 1890','open','Pages'))
  +part('art','Drawings','Real prints and drawings by Dürer, Rembrandt, Michelangelo and Blake. No AI art.',grid(get('art-horsemen-poster art-hands-poster art-empyrean-poster art-knight-poster art-stars-poster art-sibyl-poster art-michael-poster art-hurled-poster'),8)+close('art-horsemen','art-anthony','art-knight','art-sibyl')
    +grid(get('art-luther-poster art-rprodigal-poster art-anthony-poster art-melencolia-poster art-torch-poster art-jerome-poster'),6)
    +row('Albrecht Dürer',get('art-melencolia-poster art-jerome-poster art-knight-poster art-michael-poster art-hands-poster art-horsemen-poster'),'by:'+slug('Albrecht Dürer'))+row('Dragons and demons',get('art-anthony-poster art-hurled-poster art-michael-poster rhead-apollyon-poster art-knight-poster'),'subj:beasts')+all(`See all ${n_('look','art')} drawings`,'look:art'),shot('prints','art-horsemen-poster','Three posters pinned in a row on a dark blue wall: St. Anthony and the demons, the four horsemen, and Michelangelo’s red chalk drawing','18 x 24 inch posters','open','Drawings',money(STOCK['art-horsemen-poster'].v['|m'][1])+' each'))
  +part('quote','Quotes','On posters and mugs. Each one links to the old book it came from.',grid(get('bald-poster stand-poster lion-poster read-poster read-mug snail-mug'),1),trio('open dk lc tall','Quotes'))
  +part('poster','Posters',`Paper posters from ${low('poster')}.${cv?` Canvas up to 40 x 60 inches, from ${low('canvas')}.`:''}`,row('Giant canvases',get('read-canvas stand-canvas bald-canvas'),'type:canvas')+(cv?gap:'')+grid(get('hark-1885-poster bald-poster dore-lions-poster stand-poster saints-1887-poster rhead-apollyon-poster grace-1894-poster lion-poster dore-horse-poster hymns-1902-poster read-poster pilgrim-1908-poster'))
    +grid(get('commandment-poster night-1911-poster dore-storm-poster key-1874-poster heroes-1900-poster dore-star-poster shepherd-1895-poster rhead-gate-poster star-1903-poster dore-emmaus-poster david-1898-poster carol-hark-poster'))+all(`See all ${n_('type','poster')} posters`,'type:poster'))
  +part('framed','Framed',`Wood frames in black, white or an oak color. From ${low('framed')}.`,grid(get('grace-1894-framed dore-lions-framed:oak hark-1885-framed:white commandment-framed key-1874-framed:black hymns-1902-framed:oak sacredheart-1877-framed dore-lions-framed:black hark-1885-framed:oak grace-1894-framed:white commandment-framed:oak key-1874-framed:oak'))+all(`See all ${n_('type','framed')} framed prints`,'type:framed'));
  $('cats').innerHTML=PARTS.map(([k,n])=>`<button data-p="${k}">${n}</button>`).join('')};
// ---- a list, when people search or narrow things down ----
const busy=()=>!!(F.q||F.type||F.look.size||active().length);
const more=n=>{const next=list.slice(shown,shown+n);$('grid').insertAdjacentHTML('beforeend',next.map(x=>tile(x,hues())).join(''));shown+=next.length};
const draw=(top)=>{
  const on=busy();$('feed').hidden=on;$('res').hidden=!on;$('hero').hidden=on;top_();side();
  try{sessionStorage.setItem('shop',JSON.stringify(save()))}catch{}
  if(!on){list=[];shown=0;trim();spy();return}
  list=found().filter(([x])=>pass(x));
  const by={best:(a,b)=>F.q?b[1]-a[1]||a[0].n-b[0].n:a[0].n-b[0].n,low:(a,b)=>a[0].price-b[0].price||a[0].n-b[0].n,high:(a,b)=>b[0].price-a[0].price||a[0].n-b[0].n,name:(a,b)=>(who(a[0].d)||'zz').split(' ').pop().localeCompare((who(b[0].d)||'zz').split(' ').pop())||a[0].n-b[0].n,old:(a,b)=>a[0].d.year-b[0].d.year||a[0].n-b[0].n}[F.sort];
  list=list.sort(by).map(p=>p[0]);
  const picks=[...(F.type?[['type',F.type]]:[]),...[...F.look].map(k=>['look',k]),...active()],nm=([g,k])=>g=='type'?TYPE[k]:nameOf[g](k);
  $('ti').innerHTML=`${F.q?`“${esc(F.q)}”`:picks.length==1?esc(nm(picks[0])):'Your picks'} <small>${list.length} ${list.length==1?'item':'items'}</small>`;
  $('chips').innerHTML=(F.q?`<button data-q>“${esc(F.q)}”${ic('x')}</button>`:'')+picks.map(p=>`<button data-g="${p[0]}" data-k="${p[1]}" aria-label="Remove ${esc(nm(p))}">${esc(nm(p))}${ic('x')}</button>`).join('')+'<button class="txt" data-all>Back to everything</button>';
  $('s1').value=F.sort;$('s1').hidden=list.length<2;
  $('grid').innerHTML='';shown=0;more(24);fillUp();
  $('none').hidden=!!list.length;$('nt').textContent=F.q?`We don’t have “${F.q}” yet. Try a writer, a book or a color.`:'Try taking one of those off.';
  spy();if(top)toShop()};
const barH=()=>$('bar').offsetHeight+($('top').classList.contains('away')?0:$('top').offsetHeight);
const toShop=()=>{scrollTo(0,0)};
// the header: clear at the very top, then solid, away while scrolling down, back on the way up
let lastY=0,hold=0;
const top_=()=>{const y=Math.max(scrollY,0),t=$('top').classList,h=$('hero').hidden?0:$('hero').offsetHeight,over=h>0&&y<3;t.toggle('over',over);t.toggle('sun',y<h-$('top').offsetHeight);
  if(over)t.remove('away');else if(hold&&!wide.matches)t.add('away');else if(Math.abs(y-lastY)>6)t.toggle('away',y>lastY&&!wide.matches);if(Math.abs(y-lastY)>6)lastY=y;if(t.contains('away'))$('menu').open=false};
const wide=matchMedia('(min-width:900px)');for(const t of['touchstart','wheel'])addEventListener(t,()=>{if(hold){hold=0;lastY=Math.max(scrollY,0)}},{passive:true});
// a mixed shelf ends on a full line, whatever the width
const trim=()=>{for(const g of document.querySelectorAll('.trim')){const n=getComputedStyle(g).gridTemplateColumns.split(' ').length,k=g.children,full=Math.max(k.length-k.length%n,n);[...k].forEach((e,i)=>e.hidden=i>=full)}for(const r of document.querySelectorAll('.rowh+.row'))for(const b of r.previousElementSibling.querySelectorAll('.arr'))b.hidden=r.scrollWidth<=r.clientWidth+2};
// the bar shows which part of the shop is on the screen
let now='';
const spy=()=>{top_();const l=[...document.querySelectorAll('.sec')],y=barH()+90;let k='';if(!busy())for(const s of l)if(s.getBoundingClientRect().top<=y)k=s.id.slice(2);if(!busy()&&!k)k=PARTS[0][0];if(k==now)return;now=k;
  for(const b of $('cats').children)b.toggleAttribute('aria-current',false),b.dataset.p==k&&b.setAttribute('aria-current','true');
  const b=$('cats').querySelector('[aria-current]'),c=$('cats');if(b)c.scrollTo({left:b.offsetLeft-c.offsetLeft-(c.clientWidth-b.offsetWidth)/2,behavior:calm.matches?'auto':'smooth'})};
const save=()=>({...F,...Object.fromEntries(GROUPS.map(([g])=>[g,[...F[g]]]))});
const load=s=>{if(!s)return;const b=blank();if(TYPE[s.type])b.type=s.type;if(SORT[s.sort])b.sort=s.sort;b.q=String(s.q||'').slice(0,80);for(const [g,,ks] of GROUPS)for(const k of s[g]||[])if(ks.includes(k))b[g].add(k);F=b;$('q').value=F.q};
const calm=matchMedia('(prefers-reduced-motion:reduce)');
const reset=()=>{F=blank();$('q').value=''};
const only=(g,k)=>{reset();if(g=='type')F.type=k;else F[g].add(k);draw(1)};
const jump=k=>{const was=busy();if(was){reset();draw()}const e=$('p-'+k);hold=1;top_();e.scrollIntoView({behavior:was||calm.matches?'auto':'smooth',block:'start'});clearTimeout(rest);rest=setTimeout(()=>{hold=0;lastY=scrollY},1100)};let rest=0;
$('goto').onclick=$('cats').onclick=e=>{const b=e.target.closest('button');if(b)jump(b.dataset.p)};
const narrow=e=>{const b=e.target.closest('button');if(!b)return;if('w' in b.dataset){allW=!allW;return side()}const {g,k}=b.dataset;if(!g)return;if(g=='type')F.type=F.type==k?'':k;else F[g][F[g].has(k)?'delete':'add'](k);if($('find').open)$('find').close();draw(1)};
$('side').onclick=$('nar').onclick=narrow;
$('feed').onclick=e=>{const s=e.target.closest('[data-see]'),a=e.target.closest('.arr');if(s)only(...s.dataset.see.split(':'));else if(a){const r=a.closest('.rowh').nextElementSibling;r.scrollBy({left:a.dataset.by*r.clientWidth*.8,behavior:'smooth'})}};
$('chips').onclick=e=>{const b=e.target.closest('button');if(!b)return;if('all' in b.dataset){reset();draw();toShop()}else{if('q' in b.dataset){F.q='';$('q').value=''}else if(b.dataset.g=='type')F.type='';else F[b.dataset.g].delete(b.dataset.k);draw(1)}};
$('na').onclick=()=>{reset();draw();toShop()};
$('s1').innerHTML=Object.entries(SORT).map(([k,n])=>`<option value="${k}">${n}</option>`).join('');$('s1').onchange=()=>{F.sort=$('s1').value;draw(1)};
const fillUp=()=>{while(shown<list.length&&$('more').getBoundingClientRect().top<innerHeight+1400)more(24)};
let tick=0;addEventListener('scroll',()=>{if(!tick)tick=requestAnimationFrame(()=>{tick=0;fillUp();spy()})},{passive:true});addEventListener('resize',()=>{fillUp();trim();spy()});
// the website's menu: Shop goes back to the top, and a tap anywhere else puts the menu away
const menu=$('menu');document.querySelectorAll('[data-shop]').forEach(a=>a.onclick=e=>{e.preventDefault();menu.open=false;reset();draw();scrollTo({top:0,behavior:calm.matches?'auto':'smooth'})});
addEventListener('click',e=>{if(menu.open&&!menu.contains(e.target)){e.preventDefault();e.stopPropagation();menu.open=false}},true);addEventListener('keydown',e=>{if(e.key=='Escape'&&menu.open){menu.open=false;menu.querySelector('summary').focus()}});

// ---- search, behind its icon ----
let at=-1;const sug=$('sug'),qi=$('q');
$('sb').onclick=()=>{qi.value=F.q;suggest();$('find').showModal();document.body.classList.add('lock');qi.focus();qi.select()};
document.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>$('find').close());
$('find').onclick=e=>{if(e.target==$('find')){const r=$('find').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('find').close()}};
$('find').addEventListener('close',()=>{if(!document.querySelector('dialog[open]'))document.body.classList.remove('lock');if(matchMedia('(hover:none)').matches)document.activeElement?.blur()});
const say=q=>{reset();F.q=q.trim();qi.value=F.q;$('find').close();draw(1);$('ti').focus({preventScroll:true})};
const opt=(html,data)=>`<div role="option" aria-selected="false" ${data}>${html}</div>`;
const suggest=()=>{const v=plain(qi.value);let h='';$('nar').hidden=!!v;
  if(!v)h=matchMedia('(min-width:900px)').matches?['Martin Luther','Augustine','Pilgrim’s Progress','Christmas','Mugs','Dürer'].map(t=>opt(ic('find')+`<span>${t}</span>`,`data-s="${t}"`)).join(''):'';
  else{const ws=read(qi.value),hit=[];
    for(const [g,,ks,f] of GROUPS)if(g=='by'||g=='trad'||g=='subj')for(const k of ks){const n=' '+plain(f(k));if(v.split(' ').every(w=>n.includes(' '+w)))hit.push([g,k,f(k),ALL.filter(x=>test[g](x,k)).length])}
    h=hit.slice(0,4).map(([g,k,n,c])=>opt(ic('find')+`<span>${esc(n)}</span><small>${c} items</small>`,`data-g="${g}" data-k="${k}"`)).join('');
    const top=ALL.map(x=>[x,score(x,ws)]).filter(p=>p[1]).sort((a,b)=>b[1]-a[1]||a[0].n-b[0].n),seen=new Set;
    for(const [x] of top){if(seen.has(x.d.id)&&seen.size<6&&!ws.some(w=>w.types))continue;seen.add(x.d.id);if(seen.size>6)break;h+=opt(`<span class="stage ${shape(x)}">${pic(x)}</span><span>${esc(quoted(x.d))}</span><small>${kindName(x)}</small>`,`data-i="${x.key}"`)}
    h+=top.length?opt(ic('find')+`<span>See all ${top.length} for “${esc(qi.value.trim())}”</span>`,'data-go'):opt(ic('find')+`<span>Nothing yet for “${esc(qi.value.trim())}”</span>`,'data-go')}
  sug.innerHTML=h;[...sug.children].forEach((r,i)=>r.id='s-'+i);at=-1;sug.hidden=!h;qi.setAttribute('aria-expanded',!!h);qi.removeAttribute('aria-activedescendant')};
const take=r=>{const d=r.dataset;if(d.i){$('find').close();from=null;go(d.i)}else if(d.g){$('find').close();only(d.g,d.k)}else say(d.s||qi.value)};
qi.oninput=suggest;sug.onclick=e=>{const r=e.target.closest('[role=option]');if(r)take(r)};
$('qf').onsubmit=e=>{e.preventDefault();const o=sug.children[at];if(o)take(o);else if(qi.value.trim())say(qi.value)};
qi.onkeydown=e=>{const o=[...sug.children];if(o.length&&(e.key=='ArrowDown'||e.key=='ArrowUp')){e.preventDefault();at=(at+(e.key=='ArrowDown'?1:-1)+o.length)%o.length;o.forEach((r,i)=>r.setAttribute('aria-selected',i==at));o[at].scrollIntoView({block:'nearest'});qi.setAttribute('aria-activedescendant','s-'+at)}};

// ---- one item ----
let cur=null,view='whole',guide=false,warn='';
const cost=c=>{const v=sku(c);return v?v[1]:Math.min(...Object.entries(has_(c.id,c.type).v).filter(([k])=>k.startsWith(c.color+'|')).map(e=>e[1][1]))};
const kind=c=>c.type=='tee'&&c.fit=='boxy'?'boxy':c.type;
const okSizes=c=>sizesOf(c.id,c.type);
const seg=(name,o,on,off=[])=>`<div class="seg" role="group" aria-label="${name}">${Object.entries(o).map(([k,v])=>`<button data-o="${name}" data-v="${k}" aria-pressed="${k==on}"${off.includes(k)?' disabled':''}>${v}</button>`).join('')}</div>`;
const dots=(name,o,on)=>`<div class="cs" role="group" aria-label="${name}">${o.map(([k,n,c])=>`<button data-o="${name}" data-v="${k}" aria-pressed="${k==on}" aria-label="${n}" title="${n}"><i style="background:${c}"></i></button>`).join('')}</div>`;
const WOOD=[['black','Black','#1d1c1a'],['oak','Oak color','#c1935f'],['white','White','#f7f6f3']];
// the raised part of a track slides from the old choice to the new one
const slide=(box,o,redo)=>{const at=()=>box.querySelector(`.seg [data-o="${o}"][aria-pressed=true]`),a=at()?.getBoundingClientRect();redo();const b=at(),r=b?.getBoundingClientRect();
  if(a&&r&&!calm.matches&&a.left!=r.left&&Math.abs(a.top-r.top)<4)b.animate([{transform:`translateX(${a.left-r.left}px)`,width:a.width+'px'},{transform:'none',width:r.width+'px'}],{duration:240,easing:'cubic-bezier(.22,.9,.25,1)',pseudoElement:'::before'})};
// the print you picked over a couch, at its true size. The room picture is 150 inches square and its foot is 4 inches under the floor line
const NEAR={s:[1.75,22],t:[1.7,20],m:[1.35,10],u:[1.2,5]};// stand closer to a small print: how much closer and how far up the wall to look, in inches
const wall=c=>{const d=D[c.id],h=SIZE[c.s][1],up=Math.max(38,64-h/2)+4,[z,dy]=NEAR[c.s]||[1,0];return `<div class="rm" style="--z:${z};--dy:${dy}"><img src="s/room.webp" alt=""><div style="bottom:${inch(up)}">${print(c.id,c)}</div></div>`};
const where=()=>{$('vw').hidden=cur.type=='mug';if(cur.type=='mug')return;const iv=$('iv'),cloth=isCloth(cur.type),on=iv.scrollLeft>iv.clientWidth/2;$('pg').classList.toggle('b',on);$('pg').parentNode.classList.toggle('on',on&&!cloth);$('vw').textContent=cloth?(view=='near'?'Whole shirt':'Up close'):on?'By itself':'See it on a wall'};
const look=(c,small)=>{const d=D[c.id],w=SIZE[c.s||'s'];if(c.type=='mug')return `<img class="mgp" src="grid/${c.id}-mug.webp" alt="${esc('A white mug printed with the words: '+d.title)}">`;
  if(isCloth(c.type))return shirt(c.id,kind(c),c.color,!small&&view=='near',small);
  if(small)return `<div style="display:contents;--in:calc(100cqw/${w[1]+5})">${print(c.id,c)}</div>`;
  return `<div style="display:contents;--in:calc(min(74cqw/${w[0]+1.3},84cqh/${w[1]+1.3}))">${print(c.id,c)}</div>`};
const paint=()=>{const cloth=isCloth(cur.type)||cur.type=='mug',c=cur,iv=$('iv'),k=isCloth(c.type)?kind(c):c.type,old=iv.querySelector('.gv');const put=(i,h)=>{const e=iv.children[i];if(e.innerHTML!=h){e.innerHTML=h;e.firstElementChild?.classList.add('new')}};
  if(iv.children.length!=(cloth?1:2)||iv.dataset.i!=c.id+c.type){iv.innerHTML=cloth?'<div class="pane"></div>':'<div class="pane"></div><div class="pane room"></div>';iv.dataset.i=c.id+c.type;iv.scrollLeft=0}
  // a new shirt color takes over once its picture is here. Anything else fades in
  if(cloth&&old&&iv.dataset.k==k+c.id){const i=old.querySelector('img'),n=new Image,go=()=>{if(cur.id==c.id&&cur.color==want){i.src=n.src;i.alt=`${ONE[c.type]}, ${want}, printed with the words: ${D[c.id].title}`}},want=c.color;n.src=worn(c.id,c.type,want);n.decode().then(go,go)}
  else{put(0,look(c));if(!cloth)put(1,wall(c))}
  iv.dataset.k=k+c.id;$('pg').hidden=cloth;where();$('ip').textContent=money(cost(c))};
// what each thing is made of, as Fourthwall lists it
const SPECS={
poster:[['Paper','Thick and matte, with no glare'],['Weight','189 gsm, about two and a half times printer paper'],['Thickness','0.26 mm (10 mil)'],['Ink','Water-based'],['Frame','Not included']],
framed:[['Paper','Thick and matte, 260 gsm'],['Frame','Real wood (ayous), three quarters of an inch thick'],['Front','Clear acrylic, not glass'],['Hanging','Hardware included'],['Ink','Water-based'],['Shipping','Frames can’t be sent to Australia']],
tee:[['Shirt','Comfort Colors 1717'],['Fabric','100% ring-spun cotton, 6.1 oz'],['Fit','Relaxed, with a slightly small neck'],['Shrinking','Pre-shrunk'],['Color','Dyed after it is sewn, so shades vary a little']],
boxy:[['Shirt','AS Colour 5082'],['Fabric','100% cotton, 7.1 oz'],['Fit','Boxy and oversized, with dropped shoulders'],['Shrinking','Pre-shrunk'],['Label','Tears off']],
crew:[['Sweatshirt','Comfort Colors 1566'],['Fabric','80% cotton, 20% polyester fleece, 9.5 oz'],['Face','100% cotton on the outside'],['Fit','Relaxed'],['Ribbing','Collar, cuffs and waist']],
mug:[['Mug','White glossy ceramic'],['Holds','11 ounces'],['Size','3.8 inches tall, 3.2 inches across'],['Care','Dishwasher and microwave safe']]};
const specs=c=>{const l=SPECS[isCloth(c.type)?kind(c):c.type];return l?`<table class="sp"><caption>Details</caption>${l.map(([a,b])=>`<tr><th scope="row">${a}</th><td>${b}</td></tr>`).join('')}</table>`:''};
const inlib=d=>{const l=LIB[d.id];return l?`<p class="inl"><b>In the library:</b> <a href="../browse.html?book=${l[0]}">${esc(l[1])}</a>${esc(l[2])}</p>`:''};
const form=()=>{const d=D[cur.id],c=cur,cloth=isCloth(c.type);let h='';
  if(d.held)h+=`<p class="real">${`<b>${d.look=='page'?'A real page from':'The real cover of'} a book printed in ${d.year},</b> scanned from the actual book at ${d.held}. No AI art.${d.did=='sticker'?' We cleaned off a library sticker.':''}`} You get a new print of it. <a href="${d.link}" target="_blank" rel="noopener">See ${d.look=='page'?'the old page':'the old book'}</a></p>`;
  if(d.src)h+=`<p class="real"><b>${d.made} by ${esc(d.by)}${d.for_}${d.for_?'':', '+d.when}.</b> Scanned from ${d.src}${d.for_?', '+d.when:''}. No AI art. You get a new print of it. <a href="${d.link}" target="_blank" rel="noopener">See the original</a></p>`;
  const ways=Object.keys(TYPE).filter(k=>has_(d.id,k));if(ways.length>1)h+=`<div class="op">${seg('type',Object.fromEntries(ways.map(k=>[k,k=='framed'?'Framed':ONE[k]])),c.type)}</div>`;
  if(cloth){const k=kind(c),[brand,feel,sizes,mm]=CLOTHES[k],own=sizesOf(c.id,c.type),al=sizes.split(' '),ss=al.filter(s=>own.includes(s)),m=mm.filter((_,i)=>own.includes(al[i]));
    h+=`<div class="op"><h3>Color <span>${c.color}</span></h3>${dots('color',choice(c.id,c.type).map(([n,v])=>[n,n,v[0]]),c.color)}</div>`;
    h+=`<div class="op"><h3>Size <button class="txt" data-guide aria-expanded="${guide}">${guide?'Hide the size guide':'Size guide'}</button></h3>${seg('size',Object.fromEntries(ss.map(s=>[s,s])),c.size)}${guide?`<table><tr><th>Size</th><th>Width</th><th>Length</th></tr>${ss.map((s,i)=>`<tr><td>${s}</td><td>${m[i][0]} in</td><td>${m[i][1]} in</td></tr>`).join('')}</table><p class="note">Measured lying flat. Yours can be off by up to 2 inches.</p>`:''}</div>`;
    h+=`<p class="note">${brand}. ${feel}</p>`}
  else if(c.type=='mug')h+='<p class="note">The words are on both sides.</p>';
  else{const canvas=c.type=='canvas',blur=k=>!d.edge.includes(k),said=l=>l.map(k=>SIZES[k]).join(' and '),off=canvas?[]:SZ(c.type,c.id).filter(k=>!okSizes(c).includes(k));
    if(!d.of)h+=`<div class="op"><h3>Size <span>inches</span></h3>${seg('s',Object.fromEntries(SZ(c.type,c.id).map(k=>[k,SIZES[k]])),c.s,off)}${GOLD.includes(d.id)?'<p class="note">The gold is printed in ink on matte paper. It won’t shine like foil.</p>':''}${canvas?'<p class="note">Cotton blend canvas on a wood frame an inch and a quarter deep. The words stay sharp at every size.</p>':''}${(d.soft||'').includes(c.s)?`<p class="note soft">At ${SIZES[c.s]} this one looks a little soft up close.</p>`:off.length?`<p class="note">${said(off)} would ${off.some(blur)?'look blurry':'cut into the picture'}, so we don’t sell it that big.</p>`:''}</div>`;
    if(d.poster&&papers(d).length>1){const P=papers(d);h+=`<div class="op"><h3>Color <span>${P[c.p]?.[0]||''}</span></h3>${dots('p',P.map(([n,v],i)=>[i,n,v[0]]),c.p)}</div>`}
    if(c.type=='framed'||d.of)h+=`<div class="op"><h3>Frame <span>${WOOD.find(w=>w[0]==c.f)?.[1]||''}</span></h3>${dots('f',WOOD,c.f)}</div>`}
  $('io').innerHTML=h;
  $('im').innerHTML=inlib(d)+(d.from?`<p>${/^What /.test(d.from)?'':/^At /.test(d.from)?'Said ':'From '}${/^(His|Her|The note|The King James|A letter|A sermon|At the)/.test(d.from)?d.from[0].toLowerCase()+d.from.slice(1):d.from}. <a href="${d.link}" target="_blank" rel="noopener">See the old book</a></p>`:'')+(d.of?`<p>${d.of.map(i=>`<a href="#${i}-framed">${esc(quoted(D[i]))}</a>${D[i].look=='quote'?', '+D[i].by:(D[i].look=='page'?', page from ':', cover from ')+D[i].year}`).join('<br>')}</p>`:'')+`<p>Shipping in the US is included.</p><p class="lib">The shop helps support the library.</p><p>${cloth||c.type=='mug'?'This picture is made on a computer, and yours is':'Yours is'} printed when you order it. Small differences from the picture are normal. If it arrives damaged or printed wrong, <a href="https://christian-open-library-shop.fourthwall.com/contact" target="_blank" rel="noopener">write to Fourthwall</a>, the seller, within 30 days with a photo. They will replace it or refund you.</p>`+specs(c)};
let big=false;$('feed').addEventListener('click',e=>{big=!!e.target.closest('.scene[href="#read-canvas"]')},true);
const start=(id,type,o={})=>{const d=D[id];view='whole';guide=false;warn='';
  cur={id,type,...(isCloth(type)?{fit:kindOf(id,type),color:base(id,type),size:''}:{s:type=='mug'?'11':type=='canvas'?(big?'x':'b'):SZ(type,id)[0],e:'edge',p:0,f:type=='poster'?'none':type=='canvas'?'cv':'black'}),...o};if(d.of){cur.f=o.f||'oak';cur.s='s'}big=false
  const hue=hues();if(hue.size&&!Object.keys(o).length){if(isCloth(type)){const own=CLOTH[cur.fit=='boxy'?'boxy':type][cur.color][1];if(!hue.has(own)){const hit=choice(id,type).find(c=>hue.has(c[1][1]));if(hit)cur.color=hit[0]}}else if(d.poster)cur.p=Math.max(papers(d).findIndex(q=>hue.has(q[1][1])),0)}
  $('it').textContent=quoted(d);$('it').className=d.title.length>90?'long':'';
  $('ib').innerHTML=d.of?'Framed, 12 x 16 inches each.':d.look=='quote'?`<button class="txt" data-by="${slug(who(d))}">${esc(d.by)}</button>`:`${d.by?`<button class="txt" data-by="${slug(who(d))}">${esc(d.by)}</button>, `:''}${d.by||d.pub?'':'Printed in '}${d.when||d.year}. ${esc(d.pub)}${d.pub?'.':''}`;
  $('iv').dataset.k='';form();paint();$('ia').textContent='Add to cart';
  const near=x=>(x.d.id==id?-9:0)+(d.by&&who(x.d)==who(d)?6:0)+x.d.subj.filter(s=>d.subj.includes(s)).length*2+x.d.trad.split(' ').filter(t=>t&&d.trad.includes(t)).length+(x.type==type?1.5:0)+(x.d.look==d.look?1:0)+(d.held&&x.d.pub==d.pub?1:0);
  const seen=new Set,rel=[];for(const x of [...ALL].sort((a,b)=>near(b)-near(a)||a.n-b.n)){if(seen.has(x.d.id)||x.d.id==id)continue;seen.add(x.d.id);rel.push(x);if(rel.length==10)break}
  $('ag').innerHTML=rel.map(x=>tile(x)).join('');$('ag').scrollLeft=0};
$('io').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if('guide' in b.dataset){guide=!guide;form();return $('io').querySelector('[data-guide]').focus({preventScroll:true})}
  const {o,v}=b.dataset;if(!o||b.disabled)return;warn='';
  if(o=='type'){if(v==cur.type)return;const flat=!isCloth(v)&&!isCloth(cur.type),keep=flat?{e:cur.e,p:cur.p,...(sizesOf(cur.id,v).includes(cur.s)?{s:cur.s}:{})}:{};hush=true;start(cur.id,v,keep);history.replaceState(null,'','#'+cur.id+'-'+v)}
  else cur[o]=o=='p'?+v:v;
  if(o=='size')$('ia').textContent='Add to cart';
  slide($('io'),o,form);paint();$('io').querySelector(`[data-o="${o}"][data-v="${CSS.escape(v)}"]`)?.focus({preventScroll:true})});
let hush=false;
const zoom=()=>{const iv=$('iv');if(cur.type=='mug')return;if(!isCloth(cur.type))return iv.scrollTo({left:iv.scrollLeft>iv.clientWidth/2?0:iv.clientWidth,behavior:calm.matches?'auto':'smooth'});view=view=='near'?'whole':'near';iv.querySelector('.gv').classList.toggle('near',view=='near');where()};
$('vw').onclick=zoom;$('iv').onclick=()=>isCloth(cur.type)&&zoom();$('iv').addEventListener('scroll',where,{passive:true});
$('ib').onclick=e=>{const b=e.target.closest('[data-by]');if(!b)return;const k=b.dataset.by;$('item').close();only('by',k)};

// ---- moving between the shop and an item ----
let depth=0;
const go=k=>{location.hash=k};
let from=null;
const morph=(a,b,fn)=>{if(!a||!document.startViewTransition||calm.matches||document.hidden)return fn();const root=document.documentElement;root.classList.add('vt');a.style.viewTransitionName='pic';
  const t=document.startViewTransition(()=>{a.style.viewTransitionName='';fn();const e=b();if(e)e.style.viewTransitionName='pic'});t.finished.catch(()=>{}).finally(()=>{root.classList.remove('vt');const e=b();if(e)e.style.viewTransitionName=''})};
const inView=e=>{const r=e?.getBoundingClientRect();return r&&r.width&&r.bottom>60&&r.top<innerHeight?e:null};
const route=()=>{const h=location.hash.slice(1),x=KEY[h];
  if(x){const open=()=>{start(x.d.id,x.type,x.type=='framed'?{f:frameOf(x)}:x.o||{});if(!$('item').open)$('item').showModal();$('it').focus({preventScroll:true});$('item').scrollTop=0;document.body.classList.add('lock')};morph($('item').open?null:from,()=>$('iv'),open)}
  else if($('item').open){$('item').close()}
};
document.addEventListener('click',e=>{const a=e.target.closest('a.it');from=a&&!a.closest('dialog')?a.querySelector('.stage'):a?null:from});
const leave=()=>{const e=from?.isConnected&&inView(from);e?morph($('iv'),()=>e,()=>$('item').close()):$('item').close()};
addEventListener('hashchange',()=>{depth++;route()});
$('item').addEventListener('close',()=>{document.body.classList.remove('lock');if(KEY[location.hash.slice(1)])history.replaceState(null,'','#shop')});
document.querySelectorAll('[data-x]').forEach((b,i)=>b.onclick=()=>{if(i==0&&depth>1&&KEY[location.hash.slice(1)]){depth-=2;history.back()}else{depth=0;leave()}});
for(const d of [$('cart')])d.addEventListener('click',e=>{if(e.target==d&&e.clientX<d.getBoundingClientRect().left)d.close()});

// ---- cart ----
const good=x=>x&&D[x.id]&&has_(x.id,x.type)&&(!isCloth(x.type)||x.size)&&sku(x)&&x.qty>0;
// The link carries the cart to Fourthwall's checkout
const OPEN=true,SHOP='https://christian-open-library-shop.fourthwall.com',ready=()=>cart.every(x=>sku(x)[0]),link=()=>SHOP+'/cart/checkout?products='+cart.map(x=>sku(x)[0]+':'+x.qty).join(',')+'&currency=USD';
let cart=[];try{cart=JSON.parse(localStorage.getItem('shop-cart')||'[]').filter(good)}catch{}
const spec=c=>{const d=D[c.id];return isCloth(c.type)?`${c.fit=='boxy'?'Boxy T-shirt':ONE[c.type]}, ${c.color}, ${c.size}`:c.type=='mug'?'Mug, 11 oz':`${ONE[c.type]}, ${SIZES[c.s]}${c.type=='framed'?', '+(c.f=='oak'?'oak color':c.f)+' frame':''}${(d.soft||'').includes(c.s)?', a little soft up close':''}`};
const show=()=>{{const n=cart.reduce((a,x)=>a+x.qty,0);$('n').textContent=n;$('n').hidden=!n;$('cartb').setAttribute('aria-label',n?`Cart, ${n} ${n==1?'item':'items'}`:'Cart')}try{localStorage.setItem('shop-cart',JSON.stringify(cart))}catch{}
  $('cl').innerHTML=cart.length?cart.map((x,i)=>`<li><div class="stage ${isCloth(x.type)?'fl':''}" style="align-self:start">${look(x,1)}</div><div><b>${esc(quoted(D[x.id]))}</b><span>${spec(x)}</span><div class="qt"><button data-m="${i}" aria-label="One less">&minus;</button><em>${x.qty}</em><button data-p="${i}" aria-label="One more">+</button></div></div><b>${money(cost(x)*x.qty)}</b></li>`).join(''):'<li style="display:block;border:0">Your cart is empty.</li>';
  $('ct').textContent=money(Math.round(cart.reduce((a,x)=>a+cost(x)*x.qty,0)*100)/100);$('co').disabled=!cart.length;$('co').style.opacity=cart.length?1:.45;$('cok').hidden=true};
const bag=()=>{show();$('cart').showModal();document.body.classList.add('lock')};
$('cartb').onclick=bag;$('cart').addEventListener('close',()=>{if(!$('item').open)document.body.classList.remove('lock')});
document.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>$('cart').close());
$('cl').onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+(b.dataset.m??b.dataset.p);cart[i].qty+=b.dataset.p?1:-1;if(cart[i].qty<1)cart.splice(i,1);show()};
$('ia').onclick=()=>{if(isCloth(cur.type)&&!cur.size){$('ia').textContent='Pick a size first';$('io').querySelector('[data-o=size]').closest('.op').scrollIntoView({block:'center',behavior:'smooth'});return}
  const x={...cur},same=cart.find(y=>JSON.stringify({...y,qty:0})==JSON.stringify({...x,qty:0}));if(same)same.qty++;else cart.push({...x,qty:1});depth=0;$('item').close();bag()};
$('co').onclick=()=>{if(OPEN&&ready())location.href=link();else $('cok').hidden=false};

// ---- start, putting back what was typed or picked when the page updates ----
const hot=window.claude?.hot,boot=d=>{let s=d?.f;if(!s)try{s=JSON.parse(sessionStorage.getItem('shop')||'null')}catch{}load(s);feed();draw();show();route()};
hot?.snapshot?.(()=>({f:save()}));
if(hot?.ready)hot.ready(boot);else boot(hot?.data);
}
