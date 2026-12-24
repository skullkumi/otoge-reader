/* 音ゲースコア帳の読み取りスクリプト本体。
   CHUNITHM-NET / オンゲキNET にログインした自分のブラウザの中で動き、自分のベスト記録と、入っているチームのポイント(CHUNITHMだけ)を読み取ってスコア帳に渡す。
   ブックマークが window.OTOGE_CFG に設定を入れてから、このファイルを読み込む。 */
(function(){
var CFG=Object.assign({auto:0,skip:'',url:'',origin:'',db:1,since:'20260601'},window.OTOGE_CFG);
if(CFG.db===1)CFG.db='https://raw.githubusercontent.com/zvuc/otoge-db/main/';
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
   あわせて otoge-db(公開の楽曲データ)から、曲・定数・バージョンの最新情報を受け取る。記録を otoge-db に送ることはない。
   netparse.js とつなげた reader.js を公開の場所に置き、短いブックマークから毎回読み込む(build-reader.mjs)。設定画面からは、全部を1つにまとめたブックマークもコピーできる。書き方の決まりは netparse.js と同じ。
   CFG = {auto: 1=コピーしてスコア帳を開く 2=コピーだけ 0=ボタンを待つ, skip: 読まない難易度, url: スコア帳のURL, origin: スコア帳の枠のオリジン, db: 楽曲データの場所, since: この日以降に追加された曲は全項目を渡す, team: 0=チームのポイントを読まない, ld: 短いブックマークから読み込んだとき1} */
(async()=>{
var C=CFG,P=NetParse(),q=P.q,tx=P.tx,D=document,O=location.origin,H=location.hostname,ch=/chunithm-net/.test(H),game=ch?'chunithm':'ongeki',old=q(D,'#otoge-note'),ta,
wait=t=>new Promise(r=>setTimeout(r,t)),
el=(p,t,c,s)=>{var e=D.createElement(t);e.style.cssText=c;e.textContent=s||'';p.appendChild(e);return e};
if(!ch&&!/ongeki-net/.test(H))return alert('CHUNITHM-NETかオンゲキNETを開いて押してください');
if(old){if(old.run)return;old.remove()}
var w=el(D.body,'div','position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:16px;font:16px/1.6 sans-serif;text-align:left'),
b=el(w,'div','background:white;color:black;border-radius:12px;padding:20px;width:100%;max-width:420px;max-height:90vh;overflow:auto;box-sizing:border-box'),
say=t=>{b.textContent=t},para=t=>el(b,'p','margin:0 0 12px',t),
area=s=>{ta=el(b,'textarea','width:100%;height:72px;box-sizing:border-box;font:16px monospace');ta.readOnly=true;ta.value=s},
btn=(t,c,f)=>{var x=el(b,'button','display:block;width:100%;margin-top:10px;padding:14px;border:0;border-radius:8px;font:bold 16px sans-serif;color:black;background:'+c,t);x.type='button';x.onclick=()=>f(x)},
put=async()=>{try{await Promise.race([navigator.clipboard.writeText(ta.value),wait(2500).then(()=>{throw 0})]);return 1}catch(e){ta.focus();ta.setSelectionRange(0,ta.value.length);return D.execCommand('copy')}},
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
info={app:w.id='otoge-note',kind:'debug',game,path:location.pathname,steps:[]},log=(n,x)=>info.steps.push(n+': '+x),rows=[],pl={},bad=[],stop='',h,d,i,k,z,T=0,
db=C.db&&fetch(C.db+game+'/data/music-ex.json').then(r=>r.json()).then(a=>a.map(x=>{var o={};for(var k in x)if(x[k]&&(x.date_added>=C.since?!/url|link|intl|chara|enemy|copy/.test(k):/^(id|lev_[a-z]+(_i)?)$/.test(k)))o[k]=x[k];return o})).catch(()=>0);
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
var s=JSON.stringify({app:'otoge-note',kind:'scores',v:1,bm:3,ld:C.ld,game,at:Date.now(),player:pl,rows,team:T,songs:await Promise.race([db,wait(12000)])||0});
if(window.CompressionStream){
var u=new Uint8Array(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());k='';
for(i=0;i<u.length;i+=8192)k+=String.fromCharCode.apply(0,u.subarray(i,i+8192));s='OTOGE1:'+btoa(k)}
b.textContent='';w.run=0;
para((pl.name?pl.name+' さんの':'')+'記録 '+rows.length+' 件を読み取りました。');
if(bad.length)para('読み取れなかった難易度: '+bad.join('、')+'（未プレイなら問題ありません）');
var st=para('スコア帳に渡しています…'),go=()=>{location.href=C.url+'#receive'};area(s);
if(await hand(s)){st.textContent='取り込みました。元のタブに戻ってください。';if(C.auto)window.close();return}
k=C.auto&&await put();
st.textContent=k?'コピーしました。'+(C.auto==1?'スコア帳を開くので、貼り付けてください。':'スコア帳に戻って貼り付けてください。'):'下のボタンを押し、開いた画面に貼り付けてください。';
btn('コピーしてスコア帳を開く','#ffe32e',async x=>{await copy(x);if(x.textContent=='コピーしました')go()});
btn('コピーだけする','#e9e6df',copy);
btn('閉じる','none',()=>w.remove());
if(k&&C.auto==1)setTimeout(go,1200);
}catch(e){
b.textContent='';w.run=0;para('読み取りに失敗しました。'+e.message+'ログインし直しても直らないときは、下の調査用の情報を作者に送ってください。名前や点数は入っていません。');
info.error=e.message;area(JSON.stringify(info));
btn('コピー','#e9e6df',copy);btn('閉じる','none',()=>w.remove())}
})();
})();
