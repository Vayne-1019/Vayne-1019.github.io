/* LINE 即時回覆：左邊是客人的手機，右邊是公司內部系統 */
const RULES=[
['專業問題',/(報告|數值|正常嗎|吃藥|治療|診斷|要不要緊|需要處理)/,null],
['改期取消',/(改約|改期|取消|延後)/,['沒問題，幫您改期。請問方便的新日期和時段是？我確認後馬上回覆您。','可以改的，請給我兩個方便的時段，我幫您對一下。']],
['預約',/(預約|星期|禮拜|週|上午|下午|時段|有空|幾點)/,['您好，這個時段可以幫您安排。請提供姓名和聯絡電話，我確認後馬上回覆您。','您好，可以預約喔！請給我姓名、電話和人數，我先幫您保留時段。']],
['費用',/(費用|多少錢|價格|收費|價錢|報價)/,['您好，費用會依項目不同。方便告訴我您想了解哪一項嗎？我把說明傳給您。','您好，請問是幾位要參加？我依人數把方案整理給您。']],
['地點交通',/(怎麼去|在哪|地址|停車|捷運|路線|交通)/,['您好，搭捷運到台北101／世貿站，4 號出口最近。開車可停信義廣場地下停車場。路線圖一起傳給您。','您好，捷運台北101／世貿站 4 號出口出來就到，需要路線圖嗎？']],
['合作',/(合作|學校|公文|活動|講座|團體)/,['您好，感謝來訊！流程是確認日期、發通知、當天進行。方便提供三個可行日期嗎？','您好，謝謝聯繫。請留下單位名稱和窗口電話，我請負責的同事和您聯絡。']],
['其他',/./,['您好，已收到您的訊息。方便再多說明一點嗎？我好幫您找對的同事。','您好，收到了，我確認後馬上回覆您。']]];
const classify=t=>RULES.find(r=>r[1].test(t)),ruleOf=k=>RULES.find(r=>r[0]===k)||RULES[6];
const lastIn=c=>[...c.m].reverse().find(m=>!m[0])||['','',''];
const hm=()=>new Date().toTimeString().slice(0,5);
const FLOW=['客人傳訊息','系統即時收到','自動分類','擬好草稿','人確認送出'];
Object.assign(U,{lt:'live',fl:4,dr:null,dv:0,px:'',busy:false,run:0});
const drOf=c=>{const d=ruleOf(c.tag)[2];return d?d[U.dv%d.length]:''};
const MAPIMG='<svg viewBox="0 0 200 110" width="190" role="img" aria-label="路線圖"><rect width="200" height="110" rx="8" fill="#eaf0e4"/><path d="M0 78H200M48 0V110M150 0V110" stroke="#fff" stroke-width="12"/><path d="M48 78H110V48" stroke="#c0461f" stroke-width="4" fill="none" stroke-dasharray="7 5"/><circle cx="48" cy="78" r="8" fill="#17496f"/><rect x="99" y="24" width="22" height="26" rx="3" fill="#c0461f"/><text x="60" y="98" font-size="11" fill="#17496f">捷運站</text><text x="126" y="40" font-size="11" fill="#932c1b">我們</text></svg>';
const bub=(m,me)=>`<div class="m ${me?'me':''}">${me?`<small>${m[2]}</small>`:''}<p>${m[3]==='img'?MAPIMG:esc(m[1])}</p>${me?'':`<small>${m[2]}</small>`}</div>`;
V.line=()=>{const w=D.line.filter(c=>!c.r).length,c=D.line[U.chat]||D.line[0];
const head=`<h2>LINE 即時回覆</h2><div class="tab">${[['live','即時回覆'],['dash','儀表板'],['rule','回覆指引']].map(([k,n])=>`<button class="${U.lt===k?'on':''}" data-do="lt" data-a="${k}">${n}</button>`).join('')}</div>`;
if(U.lt==='dash'){const tg={};D.line.forEach(c=>tg[c.tag]=(tg[c.tag]||0)+1);return head+`<div class="sum"><div>對話<b>${D.line.length}</b></div><div>待回覆<b>${w}</b></div><div>已回覆<b>${D.line.length-w}</b></div><div>本月剩餘則數<b>${D.quota}</b></div></div><div class="g2"><div class="card"><h3>客人都在問什麼</h3>${Object.entries(tg).sort((a,b)=>b[1]-a[1]).map(([k,n])=>`<div class="pr"><span>${k}</span><span>${n}</span></div>${bar(n,D.line.length)}`).join('')}</div><div class="card"><h3>等最久的先回</h3>${D.line.map((c,i)=>[c,i]).filter(([c])=>!c.r).slice(0,5).map(([c,i])=>`<p><button class="lk" data-do="openchat" data-a="${i}">${esc(c.n)}</button>　${tag(c.tag)}　${esc(lastIn(c)[1])}</p>`).join('')||'<p class="hint">都回完了</p>'}</div></div>`}
if(U.lt==='rule')return head+`<div class="card"><h3>回覆指引</h3><p class="hint">系統照這份擬稿</p><div class="w"><table><tr><th>分類</th><th>草稿範本</th></tr>${RULES.map(r=>`<tr><td>${tag(r[0])}</td><td>${r[2]?r[2][0]:'不擬稿，直接轉給專人'}</td></tr>`).join('')}</table></div></div>`;
const sent=c.r,pro=!ruleOf(c.tag)[2],step=U.busy?U.fl:sent?5:4,dr=U.dr??drOf(c);
return head+`<div class="lead"><div><b>客人傳 LINE 進來，系統馬上收到、分類、擬好回覆，確認後直接送回客人的 LINE。</b><span>在左邊手機打字試試，或看一次示範。</span></div><button class="btn p" data-do="play" ${U.busy?'disabled':''}>▶ 看示範</button></div>
<ol class="flow">${FLOW.map((x,i)=>`<li class="${i<step?'ok':''} ${i===step?'now':''}">${i===4&&pro?'轉給專人':x}</li>`).join('')}</ol>
<div class="live"><section class="phone" aria-label="客人的手機"><header>客人的 LINE<small>${esc(c.n)}</small></header><div class="ms" id="ph">${c.m.map(m=>bub(m,!m[0])).join('')}</div><form id="pf"><input id="px" class="tx" value="${esc(U.px)}" placeholder="用客人身分傳訊息" aria-label="用客人身分傳訊息" autocomplete="off" ${U.busy?'disabled':''}><button class="btn g" ${U.busy?'disabled':''}>傳送</button></form><div class="qk">${['星期六下午可以預約嗎？','請問怎麼去？可以停車嗎？','我想改約下週','這個報告正常嗎？'].map(x=>`<button data-do="quick" data-a="${x}" ${U.busy?'disabled':''}>${x}</button>`).join('')}</div></section>
<section class="desk" aria-label="公司內部系統"><header>公司內部系統<small><i class="dot"></i>已連線・待回覆 ${w}</small></header><div class="dk"><div class="cl">${D.line.map((x,i)=>`<button class="${i===U.chat?'on':''}" data-do="chat" data-a="${i}"><b>${esc(x.n)}</b> ${x.r?'<span class="s ok">已回覆</span>':'<span class="s do">待回覆</span>'}<p>${esc(x.m[x.m.length-1][1])}</p></button>`).join('')}</div>
<div class="rp"><h3>${esc(c.n)} ${U.busy&&U.fl<3?'':`<span class="s wt">${c.tag}</span>`}</h3><div class="ms sm" id="ms">${(U.busy&&U.fl<2?c.m.slice(0,-1):c.m).map(m=>bub(m,m[0])).join('')||'<p class="hint">—</p>'}</div>
${U.busy&&U.fl<4?`<div class="think">${U.fl<2?'等待新訊息…':U.fl<3?'判斷問題類型…':'照回覆指引擬稿…'}</div>`:sent?'<div class="done">✓ 已送到客人的 LINE</div>':pro?'<p><span class="s bad">專業問題</span> 系統不擬稿，由專人回覆。</p><button class="btn p" data-do="done">轉給專人</button>':`<label class="dl" for="dr">系統擬好的草稿，可以直接改</label><textarea class="tx" id="dr">${esc(dr)}</textarea><div class="fl"><button class="btn p g" data-do="send">確認送出</button><button class="btn" data-do="redraft">換個說法</button><button class="btn" data-do="img">附路線圖</button></div>`}</div></div></section></div>
<div class="card"><h3>實際怎麼串接</h3><ol class="pipe"><li><b>LINE 官方帳號</b>客人照平常傳訊息</li><li><b>Webhook 接收</b>先核對簽章，確認來自 LINE</li><li><b>雲端暫存</b>電腦關機也不漏訊息</li><li><b>內部系統</b>每 10 秒同步，自動分類、擬稿</li><li><b>LINE Messaging API</b>人確認後，送回客人的 LINE</li></ol><p class="hint">這一頁是展示版：用範本模擬收發，不會連到真的 LINE。正式版已串接 LINE 官方帳號。</p></div>`};
const redraw=()=>{if(location.hash==='#line'){const x=$('#ph')?.scrollHeight;show();for(const q of['#ph','#ms']){const m=$(q);if(m)m.scrollTop=m.scrollHeight}}save()};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function incoming(t,auto){if(U.busy||!t.trim())return;const id=++U.run;let c=D.line[U.chat];
c.m.push([0,t.trim().slice(0,200),hm()]);c.r=0;Object.assign(U,{busy:true,fl:1,px:'',dr:null,dv:0});redraw();
await wait(900);if(id!==U.run)return;U.fl=2;redraw();
await wait(900);if(id!==U.run)return;c.tag=classify(t)[0];U.fl=3;redraw();
await wait(1100);if(id!==U.run)return;U.fl=4;U.busy=false;redraw();
if(auto){await wait(2200);if(id===U.run&&!c.r)A.send(),redraw()}}
Object.assign(A,{
lt(a){U.lt=a},openchat(a){U.lt='live';A.chat(a)},
chat(a){U.run++;Object.assign(U,{chat:+a,busy:false,dr:null,dv:0,fl:4})},
quick(a){incoming(a);return 1},
play(){U.run++;U.busy=false;D.line=D.line.filter(c=>c.n!=='示範客人');D.line.unshift({n:'示範客人',r:1,tag:'其他',m:[]});U.chat=0;incoming('請問星期六下午可以預約嗎？',true);return 1},
redraft(){U.dv++;U.dr=null},
img(){const c=D.line[U.chat];c.m.push([1,'〔路線圖〕',hm(),'img']);toast('路線圖已傳給客人')},
send(){const c=D.line[U.chat],v=(U.dr??drOf(c)).trim();if(!v){toast('草稿是空的');return 1}U.run++;c.m.push([1,v,hm()]);c.r=1;D.quota--;U.dr=null;toast('已送到客人的 LINE（展示）')},
done(){D.line[U.chat].r=1;toast('已轉給專人')}});
document.addEventListener('submit',e=>{if(e.target.id==='pf'){e.preventDefault();incoming($('#px').value)}});
document.addEventListener('input',e=>{if(e.target.id==='px')U.px=e.target.value;if(e.target.id==='dr'){U.dr=e.target.value;U.run++}});
