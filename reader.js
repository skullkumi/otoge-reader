/* 音ゲースコア帳の読み取りスクリプト本体。
   CHUNITHM-NET / オンゲキNET にログインした自分のブラウザの中で動き、自分のベスト記録と、入っているチームのポイント(CHUNITHMだけ)を読み取ってスコア帳に渡す。
   ブックマークが window.OTOGE_CFG に設定を入れてから、このファイルを読み込む。 */
(function(){
var CFG=Object.assign({auto:0,skip:'',url:'',origin:'',db:1,since:'20260601'},window.OTOGE_CFG);
CFG.src=CFG.src||'https://raw.githubusercontent.com/zvuc/otoge-db/main/';CFG.jd=CFG.jd||'https://otoge-db.net/';
if(CFG.db===1)CFG.db=CFG.src;
/* 公式NETの画面から記録を読み取る部分。読み取り用ブックマークと、保存したHTMLの取り込みの両方で使う。
   行 = [idx,曲名,難易度,スコア,ランプ,クリア,フルチェイン,フルベル,プラチナスコア,☆,ジャンル,レベル,アーティスト]
   ブックマークは長いと途中で切れるので、短く書く。行末は必ず ; { } , のどれかにする(コピー時に改行を取り除くため)。 */
function NetParse(){
var q=(e,s)=>e.querySelector(s),tx=(e,s)=>(q(e,s)||{textContent:''}).textContent.trim(),num=t=>+String(t).replace(/\D/g,'')||0,has=(e,s)=>q(e,"img[src*='"+s+"']")?1:0,
dk=(e,r)=>((r.exec(e)||[])[1]||'')[0]||'',up=s=>s.toUpperCase(),val=e=>e?e.getAttribute('value'):'';
return{q,tx,val,
/* CHUNITHM-NET の楽曲別レコード */
chunithm(d,df){
var o=[];
d.querySelectorAll('.musiclist_box').forEach(m=>{
var h='.play_musicdata_highscore',s=num(tx(m,h+' .text_b')||tx(m,h+' span')||tx(m,h)),i=n=>has(m,'icon_'+n);if(!s||s>1010000)return;
o.push([val(q(m.closest('form')||m,'input[name=idx]')),tx(m,'.music_title'),df||up(dk(m.className,/bg_([a-z]+)/)),s,
i('alljusticecritical')||i('alljustice')&&s==1010000?3:i('alljustice')?2:i('fullcombo'),
i('catastrophy')?5:i('absolute')?4:i('brave')?3:i('hard')?2:i('clear'),i('fullchain')])});
return o},
/* オンゲキNET の楽曲別レコード。{ix,dup,r} の一覧を返す */
ongeki(d,df){
var g='',n={},o=[];
d.querySelectorAll('div').forEach(v=>{
var c=v.classList,i=x=>has(v,'music_icon_'+x);
if(c.contains('p_5')&&c.contains('f_20')){g=v.textContent.trim();return}
if(!c.contains('basic_btn')||!q(v,'.music_label'))return;
var t=tx(v,'.music_label'),e=v.querySelectorAll('.score_value')[2],s=e?num(e.textContent):0;n[t]=(n[t]||0)+1;if(!s||s>1010000)return;
var ab=i('ab.');
o.push({ix:val(q(v,'[name=idx]')||q(v.closest('form')||v,'[name=idx]')),r:['',t,df||up(dk(v.innerHTML,/([a-z]+)_score_value/)),s,
i('abplus')||i('abp.')||ab&&s==1010000?3:ab?2:i('fc.'),0,0,i('fb.'),num(tx(v,'.platinum_high_score_text_block').split('/')[0]),num(tx(v,'.platinum_high_score_star_block .f_b')),g,tx(v,'.score_level'),'']})});
o.forEach(z=>{z.dup=n[z.r[1]]>1});
return o},
/* CHUNITHM-NET のチームのメンバー画面。m = [名前,今月のポイント,リーダー]。名前とポイントの組が崩れているときは読まない。none = チームに入っていない */
team(d){
var o=[],bad=0,b='.member_block_point_base',n='.player_name_in';
d.querySelectorAll(b).forEach(e=>{
var m=e,r=/(\d[\d,]*)(?![\d,]*[月日位年人%])/g,t=e.textContent,a=[],i=0,x;
while(m&&!q(m,n))m=m.parentElement;
while(x=r.exec(t)){a.push([t.slice(i,x.index),num(x[1])]);i=r.lastIndex}
x=a.find(v=>/月間|今月|当月/.test(v[0]))||a.find(v=>!/累計|通算|先月/.test(v[0]));
if(!m||!x||m.querySelectorAll(b).length>1)bad++;
else o.push([tx(m,n),x[1],has(m,'leader')])});
return{m:bad?[]:o,none:!bad&&!o.length&&/加入申請|チーム参加|所属していません|加入していません/.test(d.body?d.body.textContent:'')?1:0}},
/* チームTOP。n = チーム名、e = エンブレムの色、r = 今月の順位 */
teamTop(d){
var t=d.body?d.body.textContent:'',r=/(?:順位|ランキング)\D{0,30}?(\d[\d,]*)\s*位/g,x,k=0;
while(x=r.exec(t))if(!/先月|前月/.test(t.slice(Math.max(0,x.index-12),r.lastIndex))){k=num(x[1]);break}
return{n:tx(d,'.team_name')||tx(d,'.player_team_name'),e:(/team_(?:emblem|bg)_(?:big_)?(normal|green|yellow|red|purple|silver|gold|rainbow)/.exec(d.body?d.body.innerHTML:'')||[])[1]||'',r:k}},
count:(d,g)=>d.querySelectorAll(g=='chunithm'?'.musiclist_box':'.basic_btn .music_label').length,
/* 一覧が無かった理由 */
why(d){
var t=d.body?d.body.textContent:'';
return/メンテナンス/.test(t)?'メンテナンス中のようです。':/ログイン|再度|SEGA ID|セッション/.test(t)?'ログインが切れているようです。':/利用権|コース/.test(t)?'NETの利用コースが必要なようです。':''},
/* 調査用。部品名と件数だけを数え、文章は含めない */
shape(d){
var c={};
d.querySelectorAll('[class]').forEach(e=>e.classList.forEach(n=>{c[n]=(c[n]||0)+1}));
return Object.keys(c).sort((a,b)=>c[b]-c[a]).slice(0,80).map(k=>k+':'+c[k]).join(' ')}}
}

/* 自分がログイン中の公式NETから、自分のベスト記録と、入っているチームのポイント(CHUNITHMだけ)を読み取り、スコア帳に渡す。渡す先は自分のスコア帳だけ。
   あわせて otoge-db(公開の楽曲データ)から、曲・定数・バージョンの最新情報と、ジャケットを受け取る。ジャケットは縮めて80曲ずつ1枚にまとめ、まだ渡していない曲だけを、記録の良い曲から順に渡す。記録を otoge-db に送ることはない。
   netparse.js とつなげた reader.js を公開の場所に置き、短いブックマークから毎回読み込む(build-reader.mjs)。設定画面からは、全部を1つにまとめたブックマークもコピーできる。書き方の決まりは netparse.js と同じ。
   CFG = {auto: 1=コピーしてスコア帳を開く 2=コピーだけ 0=ボタンを待つ, skip: 読まない難易度, url: スコア帳のURL, origin: スコア帳の枠のオリジン, db: 楽曲データの場所, since: この日以降に追加された曲は全項目を渡す, team: 0=チームのポイントを読まない, jk: 0=ジャケットを受け取らない, src: dbが無いときに曲の一覧を読む場所, jd: ジャケットの場所, frag: 1=記録をURLの#以降に付けて開く(スコア帳が自動で取り込む), ld: 短いブックマークから読み込んだとき1} */
(async()=>{
var C=CFG,P=NetParse(),q=P.q,tx=P.tx,D=document,O=location.origin,H=location.hostname,ch=/chunithm-net/.test(H),game=ch?'chunithm':'ongeki',old=q(D,'#otoge-note'),ta,s,jo=0,
wait=t=>new Promise(r=>setTimeout(r,t)),
el=(p,t,c,s)=>{var e=D.createElement(t);e.style.cssText=c;e.textContent=s||'';p.appendChild(e);return e};
if(!ch&&!/ongeki-net/.test(H))return alert('CHUNITHM-NETかオンゲキNETを開いて押してください');
if(old){if(old.run)return;old.remove()}
var w=el(D.body,'div','position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:16px;font:16px/1.6 sans-serif;text-align:left'),
b=el(w,'div','background:white;color:black;border-radius:12px;padding:20px;width:100%;max-width:420px;max-height:90vh;overflow:auto;box-sizing:border-box'),
say=t=>{b.textContent=t},para=t=>el(b,'p','margin:0 0 12px',t),
area=s=>{ta=el(b,'textarea','width:100%;height:72px;box-sizing:border-box;font:16px monospace');ta.readOnly=true;ta.full=s;ta.value=s.length>2e5?s.slice(0,40)+'…':s},
btn=(t,c,f)=>{var x=el(b,'button','display:block;width:100%;margin-top:10px;padding:14px;border:0;border-radius:8px;font:bold 16px sans-serif;color:black;background:'+c,t);x.type='button';x.onclick=()=>f(x)},
mark=()=>{try{if(jo)localStorage.setItem('otoge-jk-'+game,jo.st)}catch(e){}return 1},
write=t=>Promise.race([navigator.clipboard.writeText(t),wait(2500).then(()=>{throw 0})]),
put=async()=>{var l=ta.lite;try{await write(ta.full);return mark()}catch(e){if(l)try{await write(l);return 1}catch(e){}ta.value=l||ta.full;ta.focus();ta.setSelectionRange(0,ta.value.length);return D.execCommand('copy')&&(l?1:mark())}},
copy=async x=>{x.textContent=await put()?'コピーしました':'上の文字を長押しでコピーしてください'},
hand=s=>new Promise(r=>{
var o=window.opener,L=[o],i,k;if(!o)return r();
addEventListener('message',e=>{if(e.origin==C.origin&&e.data&&e.data.kind=='got')r(e.data.ok)});setTimeout(r,4000);
for(i=0;i<L.length&&i<20;i++){try{if(!i)L.push(o.top);for(k=0;k<L[i].length;k++)L.push(L[i][k])}catch(e){}}
L.forEach(x=>{try{x.postMessage({app:'otoge-note',kind:'hand',text:s},C.origin)}catch(e){}})}),
get=async(u,p)=>{for(var t=0;;t++){try{
var r=await fetch(u,p?{method:'POST',body:new URLSearchParams(p)}:{});if(!r.ok)throw Error('公式サイトが応答しません ('+r.status+')。');
return new DOMParser().parseFromString(await r.text(),'text/html')}catch(e){if(t)throw e;await wait(2500)}}},
base=O+(ch?/chuni-mobile/.test(location.pathname)||H=='new.chunithm-net.com'?'/chuni-mobile/html/mobile/':'/mobile/':'/ongeki-mobile/'),
info={app:w.id='otoge-note',kind:'debug',game,path:location.pathname,steps:[]},log=(n,x)=>info.steps.push(n+': '+x),rows=[],pl={},bad=[],stop='',h,d,i,k,z,T=0,jp=0,jend=0,
raw=(C.db||C.jk!==0)&&fetch((C.db||C.src)+game+'/data/music-ex.json').then(r=>r.json()).catch(()=>0),
db=C.db&&raw.then(a=>a.map(x=>{var o={};for(var k in x)if(x[k]&&(x.date_added>=C.since?!/url|link|intl|chara|enemy|copy/.test(k):/^(id|lev_[a-z]+(_i)?)$/.test(k)))o[k]=x[k];return o})).catch(()=>0),
pic=f=>new Promise(r=>{var m=new Image;m.crossOrigin='anonymous';m.onload=()=>r(m);m.onerror=()=>r();setTimeout(r,8000);m.src=C.jd+game+'/jacket/'+f}),
by={},seen=0,see=(a,k)=>{seen++;a.forEach(r=>{r=r.r||r;var t=r[ch?0:1];(by[t]=by[t]||{})[k]=r[3]})},
jac=async()=>{try{
var o=JSON.parse(localStorage.getItem('otoge-jk-'+game)||'{}'),had=new Set((o.i||'').split(' ')),out=[],E={M:'mas',U:'ult',L:'lnt',E:ch?'exp':'exc',A:'adv',B:'bas'},A,G,c,x,ids,u,n,v,left,
val=s=>{var t=by[ch?s.id:s.title]||{},m=(+s.lev_mas_i||parseFloat(s.lev_mas)||0)/1e3,k,p;for(k in t)p=t[k],m=Math.max(m,50+(+s['lev_'+E[k]+'_i']||parseFloat(s['lev_'+E[k]])||0)+(p>1e6?1+Math.min(p-1e6,9e3)/7500:(p-975e3)/25e3));return m},
sheet=async G=>{
ids=G.map(()=>'');n=0;c=D.createElement('canvas');c.width=800;c.height=Math.ceil(G.length/10)*80;x=c.getContext('2d');x.imageSmoothingQuality='high';
await Promise.all([1,2,3,4,5,6,7,8].map(async()=>{while(n<G.length&&!jend){var y=n++,m=await pic(G[y].image||G[y].image_url);if(m){x.drawImage(m,y%10*80,(y/10|0)*80,80,80);ids[y]=G[y].id}}}));
for(v=.6;(u=c.toDataURL('image/jpeg',v)).length>18e4&&v>.2;v-=.1){}
if(ids.join(''))out.push({i:ids.slice(),d:u.split(',')[1]})};
A=(await raw).filter(s=>(s.image||s.image_url)&&(s.lev_bas||s.lev_mas||s.lev_lnt));
var B=A.filter(s=>!had.has(s.id));left=Math.min(B.length,C.frag?120:navigator.maxTouchPoints>1&&!/Windows/.test(navigator.userAgent)?(window.opener?240:80):400);v=left;
while(left>0&&!jend){G=B.map(s=>[val(s),s]).sort((p,r)=>r[0]-p[0]).slice(0,Math.min(80,left)).map(p=>p[1]);left-=G.length;B=B.filter(s=>G.indexOf(s)<0);await sheet(G);ids.forEach(s=>{if(s)had.add(s)});while(left>0&&seen<Math.min(3,L.length)&&!jend)await wait(200)}
if(A.length&&had.size>A.length-20&&!jend){o.n=(o.n||0)%A.length;await sheet(A.slice(o.n,o.n+20));o.n+=20}
return out.length?{l:out,st:JSON.stringify({i:Array.from(had).join(' ').trim(),n:o.n})}:0
}catch(e){log('jacket',e.message);return 0}};
w.run=1;
try{
say('プレイヤー情報を読み取っています…');
try{if(ch){
h=await get(base+'home/playerData');k='';
h.querySelectorAll('.player_rating_num_block img').forEach(i=>{var s=i.getAttribute('src');k+=/comma/.test(s)?'.':(/_0?(\d+)\.png/.exec(s)||['',''])[1]});
pl={name:tx(h,'.player_name_in'),rating:parseFloat(k)||0}
}else{
h=await get(base+'home/playerDataDetail/');
pl={name:tx(h,'.name_block span'),rating:parseFloat(tx(h,".rating_new_block .rating_field [class^='rating_']"))||0}}
}catch(e){log('player',e.message)}
var L=[['Master','M',3],['Expert','E',2],ch?['Ultima','U']:['Lunatic','L',10],['Advanced','A',1],['Basic','B',0]].filter(x=>C.skip.indexOf(x[1])<0);
for(i=0;i<L.length&&!stop;i++){
var N=L[i][0];say('記録を読み取っています… '+N+' ('+(i+1)+'/'+L.length+')');await wait(1000);
try{
if(ch){k=(/(?:^|; )_t=([^;]*)/.exec(D.cookie)||[])[1];k=k?decodeURIComponent(k):P.val(q(await get(base+'record/musicGenre/'),'input[name=token]'));
d=await get(base+'record/musicGenre/send'+N,{genre:99,token:k})}
else d=await get(base+'record/musicGenre/search/?genre=99&diff='+L[i][2]);
var n=P.count(d,game),a=P[game](d,L[i][1]);log(N,n+'/'+a.length);
if(!n){info.shape=info.shape||P.shape(d);bad.push(N);if(!rows.length)stop=P.why(d)}
if(C.jk!==0){see(a,L[i][1]);if(a.length&&!jp)jp=jac()}
if(ch)rows=rows.concat(a);
else for(z of a){
if(z.dup&&z.ix){say('同名曲を確認しています…');await wait(1000);
try{z.r[12]=tx(await get(base+'record/musicDetail/?idx='+encodeURIComponent(z.ix)),'div.m_5.f_13.break').split('\n')[0].trim()}catch(e){log('detail',e.message)}}
rows.push(z.r)}
}catch(e){log(N,e.message);bad.push(N);if(!rows.length)stop=e.message}
}
if(!rows.length)throw Error(stop||'記録の一覧が見つかりません。');
if(ch&&C.team!==0){
say('チームのポイントを読み取っています…');await wait(1000);
try{
d=await get(base+'team/teamMember');T=P.team(d);
if(T.m.length){await wait(1000);try{Object.assign(T,P.teamTop(await get(base+'team/teamTop/')))}catch(e){log('team',e.message)}}
else T=T.none?0:{shape:P.shape(d)}
}catch(e){T=0;log('team',e.message)}}
say('最新の曲情報を受け取っています…');
if(jp){setTimeout(()=>{jend=1},7000);jo=await Promise.race([jp,wait(10000)])||0}
var sg=await Promise.race([db,wait(12000)])||0,pack=async J=>{var s=JSON.stringify({app:'otoge-note',kind:'scores',v:1,bm:3,ld:C.ld,game,at:Date.now(),player:pl,rows,team:T,songs:sg,jk:J}),k='',u,i;
if(window.CompressionStream){
u=new Uint8Array(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
for(i=0;i<u.length;i+=8192)k+=String.fromCharCode.apply(0,u.subarray(i,i+8192));s='OTOGE1:'+btoa(k)}return s};
s=await pack(jo?jo.l:0);k=jo&&!C.frag?await pack(0):0;
b.textContent='';w.run=0;
para((pl.name?pl.name+' さんの':'')+'記録 '+rows.length+' 件を読み取りました。');
if(bad.length)para('読み取れなかった難易度: '+bad.join('、')+'（未プレイなら問題ありません）');
var st=para('スコア帳に渡しています…'),go=()=>{location.href=C.url+(C.frag?'#d='+(s[0]=='{'?encodeURIComponent(s):s):'#receive')};area(s);ta.lite=k;
if(await hand(s)){mark();st.textContent='取り込みました。元のタブに戻ってください。';if(C.auto)window.close();return}
k=C.auto&&await put();
st.textContent=C.frag&&C.auto==1?'スコア帳を開いて取り込みます…':C.frag&&!C.auto?'下のボタンを押すと取り込みます。':k?'コピーしました。'+(C.auto==1?'スコア帳を開くので、貼り付けてください。':'スコア帳に戻って貼り付けてください。'):'下のボタンを押し、開いた画面に貼り付けてください。';
btn(C.frag?'スコア帳を開いて取り込む':'コピーしてスコア帳を開く','#ffe32e',async x=>{await copy(x);if(C.frag||x.textContent=='コピーしました')go()});
btn('コピーだけする','#e9e6df',copy);
btn('閉じる','none',()=>w.remove());
if((k||C.frag)&&C.auto==1)setTimeout(go,C.frag?400:1200);
}catch(e){
b.textContent='';w.run=0;jo=0;para('読み取りに失敗しました。'+e.message+'ログインし直しても直らないときは、下の調査用の情報を作者に送ってください。名前や点数は入っていません。');
info.error=e.message;area(JSON.stringify(info));
btn('コピー','#e9e6df',copy);btn('閉じる','none',()=>w.remove())}
})();
})();
