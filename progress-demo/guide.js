/* 客戶指引：以台北 101 為中心，地點與座標取自 OpenStreetMap（2026-12-26） */
const HOME=[25.0338,121.5645];
const GT={zh:{t:'客戶指引',here:'台北 101',sub:'第一次來也找得到：交通、吃飯、停車一頁看完',who:['外地客戶','國外客戶','親子'],cat:['抵達','吃飯','咖啡','停車','逛街景點','住宿','服務','緊急'],ph:'搜尋地點，例如：停車、鼎泰豐',min:n=>`步行約 ${n} 分鐘`,go:'Google 地圖導航',rec:'推薦',none:'找不到，換個關鍵字試試',note:'步行時間依直線距離估算；營業時間以現場為準。'},
en:{t:'Visitor Guide',here:'Taipei 101',sub:'Getting here, food and parking on one page',who:['Domestic','Overseas','Family'],cat:['Getting here','Food','Coffee','Parking','Shopping & sights','Hotels','Services','Emergency'],ph:'Search places',min:n=>`About ${n} min walk`,go:'Directions in Google Maps',rec:'Pick',none:'Nothing found',note:'Walking time is estimated from straight-line distance. Check opening hours on site.'},
ja:{t:'ご来訪ガイド',here:'台北101',sub:'アクセス・食事・駐車場を1ページで',who:['国内','海外','親子'],cat:['アクセス','食事','カフェ','駐車場','買い物・観光','ホテル','サービス','緊急'],ph:'場所を検索',min:n=>`徒歩約${n}分`,go:'Google マップで開く',rec:'おすすめ',none:'見つかりません',note:'徒歩時間は直線距離からの目安です。営業時間は現地でご確認ください。'}};
/* 分類, 中文, 英文, 日文, 緯度, 經度, 推薦給（0外地 1國外 2親子）*/
const SPOT=[
[0,'捷運台北101／世貿站 4 號出口','MRT Taipei 101/WTC, Exit 4','MRT台北101／世貿駅 4番出口',25.03334,121.56442,[0,1,2]],
[0,'捷運台北101／世貿站 5 號出口（電梯）','MRT Taipei 101/WTC, Exit 5 (elevator)','MRT台北101／世貿駅 5番出口（エレベーター）',25.03313,121.56324,[2]],
[0,'捷運市政府站 2 號出口','MRT Taipei City Hall, Exit 2','MRT市政府駅 2番出口',25.0408,121.56514,[0]],
[0,'YouBike 信義廣場（台北101）','YouBike Xinyi Plaza (Taipei 101)','YouBike 信義広場（台北101）',25.03311,121.56593,[0]],
[1,'鼎泰豐','Din Tai Fung','鼎泰豊',25.03347,121.56452,[1,2]],
[1,'欣葉食藝軒','Shin Yeh','欣葉食藝軒',25.03364,121.56481,[1]],
[1,'溫州大餛飩','Wenzhou Big Wonton','温州大ワンタン',25.03409,121.56443,[0]],
[1,'大心','Bheart Noodles','大心',25.03372,121.56504,[0]],
[1,'大戶屋','Ootoya','大戸屋',25.03439,121.56601,[2]],
[1,'麥當勞','McDonald’s','マクドナルド',25.03504,121.56617,[2]],
[1,'藏壽司','Kura Sushi','くら寿司',25.03551,121.56604,[2]],
[2,'Simple Kaffa Sola 天空興波','Simple Kaffa Sola','Simple Kaffa Sola',25.03395,121.56455,[1]],
[2,'星巴克','Starbucks','スターバックス',25.03343,121.56506,[0,1]],
[2,'好丘','good cho’s','好丘',25.03139,121.56184,[2]],
[2,'春水堂','Chun Shui Tang','春水堂',25.037,121.56664,[1]],
[3,'信義廣場地下停車場','Xinyi Plaza Underground Parking','信義広場地下駐車場',25.03353,121.56655,[0,2]],
[3,'嘟嘟房 世貿一館站','Dodohome WTC Hall 1','Dodohome 世貿一館',25.03394,121.56241,[0]],
[3,'松壽廣場地下停車場','Songshou Plaza Underground Parking','松寿広場地下駐車場',25.03746,121.5661,[]],
[3,'府前廣場地下停車場','City Hall Plaza Underground Parking','府前広場地下駐車場',25.03756,121.56266,[]],
[4,'台北101 觀景台','Taipei 101 Observatory','台北101展望台',25.03352,121.56481,[1,2]],
[4,'台北101 購物中心','Taipei 101 Mall','台北101モール',25.034,121.56446,[1]],
[4,'微風南山','Breeze Nan Shan','ブリーズ南山',25.03438,121.56629,[1]],
[4,'新光三越 A9 館','Shin Kong Mitsukoshi A9','新光三越 A9館',25.03664,121.56667,[]],
[4,'四四南村','Forty-four South Village','四四南村',25.03131,121.56195,[0,2]],
[5,'台北君悅酒店','Grand Hyatt Taipei','グランドハイアット台北',25.0353,121.56263,[1]],
[5,'思泊客 SPARKLE','SPARKLE Hotel','SPARKLE Hotel',25.03254,121.56331,[0]],
[5,'Home Hotel 信義','Home Hotel','Home Hotel',25.03507,121.56789,[0,2]],
[6,'全家便利商店','FamilyMart','ファミリーマート',25.0344,121.56209,[0,1,2]],
[6,'7-ELEVEN','7-ELEVEN','セブン-イレブン',25.03171,121.56691,[0,1]],
[6,'兆豐銀行','Mega Bank','兆豊銀行',25.0346,121.56116,[1]],
[6,'臺灣銀行','Bank of Taiwan','台湾銀行',25.0346,121.56123,[1]],
[7,'臺北醫學大學附設醫院','Taipei Medical University Hospital','台北医学大学付属病院',25.02641,121.56306,[0,1,2]],
[7,'信義分局','Xinyi Police Precinct','信義警察署',25.03321,121.56768,[1]],
[7,'力康藥師藥局','Li Kang Pharmacy','力康薬局',25.02908,121.5619,[]]]
.map(([c,zh,en,ja,la,lo,w])=>({c,zh,en,ja,la,lo,w,min:Math.max(1,Math.round(Math.hypot((la-HOME[0])*110900,(lo-HOME[1])*100900)*1.3/75))}));
U.pin=-1;let MAP,MK=[];
const glist=()=>{const g=GT[U.lang],q=U.q.trim().toLowerCase();return SPOT.filter(s=>q?[s.zh,s.en,s.ja,GT.zh.cat[s.c],g.cat[s.c]].join(' ').toLowerCase().includes(q):s.c===U.cat).sort((a,b)=>b.w.includes(U.who)-a.w.includes(U.who)||a.min-b.min)};
const CC=['#17496f','#c0461f','#7a4a22','#35618e','#7b3f98','#17857a','#4a5a6a','#b3261e'];
V.guide=()=>{const g=GT[U.lang],l=glist();
return `<div class="fl"><h2 style="margin:0">${g.t}｜${g.here}</h2><span style="margin-left:auto"></span>${[['zh','中文'],['en','EN'],['ja','日本語']].map(([k,n])=>`<button class="btn ${k===U.lang?'p':''}" data-do="lang" data-a="${k}">${n}</button>`).join('')}</div><p class="hint" style="margin-top:-4px">${g.sub}</p>
<div class="tab">${g.who.map((x,i)=>`<button class="${i===U.who?'on':''}" data-do="who" data-a="${i}">${x}</button>`).join('')}<input type="search" class="tx" style="flex:1;min-width:170px" data-e="gq" value="${esc(U.q)}" placeholder="${g.ph}" aria-label="${g.ph}"></div><div class="tab">${g.cat.map((x,i)=>`<button class="${i===U.cat&&!U.q?'on':''}" data-do="cat" data-a="${i}">${x}</button>`).join('')}</div>
<div class="gd"><div class="gl">${l.map((s,i)=>`<button class="gi ${U.pin===i?'on':''}" data-do="pin" data-a="${i}"><i style="background:${CC[s.c]}">${i+1}</i><span><b>${esc(s[U.lang])}</b>${s.w.includes(U.who)?` <span class="s do">${g.rec}</span>`:''}<small>${g.min(s.min)}</small></span></button>`).join('')||`<p class="hint">${g.none}</p>`}</div><div id="map" role="region" aria-label="${g.here}"></div></div><p class="hint">${g.note}</p>`};
function drawMap(){MAP?.remove();MAP=null;MK=[];const el=$('#map');if(!el||!window.L)return;const g=GT[U.lang],l=glist();
MAP=L.map(el,{scrollWheelZoom:false,zoomAnimation:false,fadeAnimation:false,markerZoomAnimation:false}).setView(HOME,16);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(MAP);
const ic=(h,c,z)=>L.divIcon({className:'',html:`<div class="pin ${z||''}" style="background:${c}">${h}</div>`,iconSize:z==='home'?[56,28]:[28,28],iconAnchor:z==='home'?[28,14]:[14,14]});
L.marker(HOME,{icon:ic('★ 101','#1f2d3d','home'),zIndexOffset:500}).addTo(MAP);
l.forEach((s,i)=>{const m=L.marker([s.la,s.lo],{icon:ic(i+1,CC[s.c],U.pin===i?'big':''),title:s[U.lang],zIndexOffset:U.pin===i?900:0}).addTo(MAP);m.bindPopup(`<b>${esc(s[U.lang])}</b><br>${g.min(s.min)}<br><a target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&travelmode=walking&origin=25.0338,121.5645&destination=${s.la},${s.lo}">${g.go}</a>`);m.on('click',()=>{U.pin=i;document.querySelectorAll('.gi').forEach((b,j)=>b.classList.toggle('on',j===i))});MK.push(m)});
if(l.length)MAP.fitBounds([HOME,...l.map(s=>[s.la,s.lo])],{padding:[38,38],maxZoom:17});if(U.pin>=0&&MK[U.pin])MK[U.pin].openPopup()}
Object.assign(A,{lang(a){U.lang=a;U.q='';U.pin=-1},toguide(){location.hash='guide'}});
