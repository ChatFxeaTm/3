'use strict';
const one = (selector) => document.querySelector(selector);
const all = (selector) => Array.from(document.querySelectorAll(selector));
const views = {stage: 0, market: 0, desk: 0};
let lang = 'en';
const languageKey = 'huiying-triscale-language';
try {
  const preference = localStorage.getItem(languageKey) ?? localStorage.getItem('huiying-3x-v7-language');
  if (preference === 'zh') lang = 'zh';
} catch {}
const pick = (pair) => pair[lang === 'en' ? 0 : 1];
const copy = (id, pair) => { document.getElementById(id).textContent = pick(pair); };
const stages = [
  {tag:['M15 / M30 / H1','M15 / M30 / H1'], title:['Find a fresh swing.','寻找新鲜拐点。'], text:['Each timeframe checks local highs and lows against adjacent candles. A candidate stays eligible while newer candles have yet to touch its level.','每个周期都将局部高低点与相邻 K 线比较。后续 K 线尚未重新触及该价位时，这个候选拐点才有资格进入挂单流程。'], note:['A timeframe can qualify independently of the other two.','每个周期独立判断，无需三个周期同时确认。'], key:['Swing high','局部高点']},
  {tag:['ENTRY LOGIC','入场逻辑'], title:['Stage the breakout.','等待突破成交。'], text:['A fresh high can produce a buy stop; a fresh low can produce a sell stop. Before submitting, the EA checks the spread, the broker’s distance rules and whether the same pivot already has an active order.','新鲜高点可触发突破买入挂单，新鲜低点可触发突破卖出挂单。发单前会检查点差、券商最小距离，以及同一拐点是否已有活动订单。'], note:['A submitted pending order still needs a market trigger to fill.','挂单提交成功后，仍须等行情触发才会成交。'], key:['Buy-stop level','突破买单价位']},
  {tag:['POSITION MANAGEMENT','持仓管理'], title:['Follow the favourable move.','沿有利方向追踪。'], text:['After activation, the EA tracks the best price reached by each position. It requests improved server stops in steps and can use a local exit near its virtual protection level while the terminal is connected.','满足启动条件后，EA 逐笔记录持仓经历的最有利价格，分步申请上移或下移服务器止损。终端在线时，还可在接近虚拟保护价时发起本地平仓。'], note:['The example follows a long position. Sell positions use the opposite price direction.','图示采用买入方向；卖出持仓按相反方向计算。'], key:['Trailing threshold','追踪保护线']}
];
const markets = [
  {symbol:'XAUUSD',volume:'0.01',spread:'15',slip:'15',on:true,note:['Gold compatibility rule: with a spread input of 15 points or lower, the effective ceiling is at least 0.60 in quoted price. The terminal panel shows the effective ceiling for the broker’s quote precision.','黄金点差兼容规则：设置值为 15 点或更低时，实际点差上限至少相当于 0.60 个报价价格单位。终端面板按券商报价精度显示换算后的有效上限。']},
  {symbol:'BTCUSD',volume:'0.01',spread:'1,300',slip:'1,300',on:false,note:['Bitcoin uses broker quote points. Check the symbol name, contract size and minimum lot on your MT4 server. A manual symbol override is available.','比特币的点差和滑点单位是券商报价点。请核对 MT4 服务器上的品种名、合约大小和最小手数，也可手动指定品种名称。']},
  {symbol:'US Nasdaq 100',volume:'0.10',spread:'90',slip:'90',on:false,note:['Broker aliases include USTEC, NAS100 and US100. Confirm the exact index CFD in Market Watch. A manual symbol override is available.','常见券商品种别名包括 USTEC、NAS100 和 US100。请在市场报价中核对实际指数差价合约，也可手动指定品种名称。']}
];
const prices = [4.0,4.18,4.03,4.35,4.64,4.44,4.69,4.94,5.19,5.43,5.17,5.03,4.83,4.89,4.62,4.52,4.71,4.82,4.76,4.91,5.02,4.94,5.12,5.32,5.75,5.96,5.87,6.12,6.32,6.49,6.43,6.36];
const bars = prices.map((close,i) => {
  const open = i ? prices[i-1] : close-.09;
  return {open,close,high:Math.max(close,open)+(i===9?.22:i===10?.05:.07+(i%4)*.016), low:Math.min(open,close)-.05-(i%3)*.015};
});
function drawChart() {
  const canvas=one('#chart'), rect=canvas.getBoundingClientRect();
  if (rect.width < 5) return;
  const dpr=Math.min(2,window.devicePixelRatio||1);
  canvas.width=Math.round(rect.width*dpr); canvas.height=Math.round(rect.height*dpr);
  const ctx=canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(dpr,dpr);
  const w=rect.width,h=rect.height, L=7,R=w-10,T=20,B=h-19;
  const count=[19,24,32][views.stage], total=32, dx=(R-L)/total;
  const x=i=>L+(i+.5)*dx, y=v=>B-(v-3.82)/(6.72-3.82)*(B-T);
  ctx.lineWidth=1;ctx.strokeStyle='#a0b19d26';
  for(let i=0;i<5;i++){const yy=T+i*(B-T)/4;ctx.beginPath();ctx.moveTo(L,yy);ctx.lineTo(R,yy);ctx.stroke();}
  for(let i=0;i<9;i++){const xx=L+i*(R-L)/8;ctx.beginPath();ctx.moveTo(xx,T);ctx.lineTo(xx,B);ctx.stroke();}
  const pivot=bars[9].high, py=y(pivot);
  ctx.strokeStyle='#d6b675';ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo(x(9),py);ctx.lineTo(views.stage===0 ? x(17):R,py);ctx.stroke();ctx.setLineDash([]);
  for(let i=0;i<count;i++){
    const b=bars[i],up=b.close>=b.open,bw=Math.max(2,dx*.54);
    ctx.strokeStyle=ctx.fillStyle=up?'#c0cba5':'#899487';
    ctx.beginPath();ctx.moveTo(x(i),y(b.high));ctx.lineTo(x(i),y(b.low));ctx.stroke();
    ctx.fillRect(x(i)-bw/2,Math.min(y(b.close),y(b.open)),bw,Math.max(1.8,Math.abs(y(b.close)-y(b.open))));
  }
  const dot=(xx,yy)=>{ctx.fillStyle='#edc983';ctx.beginPath();ctx.arc(xx,yy,3.4,0,Math.PI*2);ctx.fill();};
  dot(x(9),py);
  if(views.stage===2){
    let best=0;ctx.beginPath();ctx.strokeStyle='#f0c777';ctx.lineWidth=2;
    for(let i=24;i<count;i++){
      best=Math.max(best,bars[i].high);
      const ty=y(best-.15);
      if(i===24)ctx.moveTo(x(i),ty);else {ctx.lineTo(x(i),y(Math.max(...bars.slice(24,i).map(b=>b.high))-.15));ctx.lineTo(x(i),ty);}
    }
    ctx.stroke();dot(x(count-1),y(best-.15));
  }
  ctx.fillStyle='#edd4a4';ctx.font='11px "DM Sans","Microsoft YaHei",sans-serif';
  const text=pick(views.stage===2 ? ['Entry trigger','入场触发位'] : stages[views.stage].key);
  ctx.fillText(text,Math.min(w-ctx.measureText(text).width-6,x(9)+7),py-7);
  canvas.setAttribute('aria-label',pick(['Illustrative gold candlestick diagram: '+stages[views.stage].key[0],'黄金 K 线示意图：'+stages[views.stage].key[1]]));
}
function updateView(group) {
  const i=views[group];
  all('button[data-group="'+group+'"]').forEach((b,n)=>{b.setAttribute('aria-selected',String(i===n));b.tabIndex=i===n?0:-1;});
  one('#'+group+'-view').setAttribute('aria-labelledby',group+'-tab-'+i);
  if(group==='stage'){
    const s=stages[i];copy('stage-tag',s.tag);copy('stage-title',s.title);copy('stage-desc',s.text);copy('stage-note',s.note);copy('chart-key',s.key);drawChart();
  }else if(group==='market'){
    const s=markets[i];copy('symbol',i===2?['US Nasdaq 100','美国纳斯达克 100']:[s.symbol,s.symbol]);copy('enabled',s.on?['Enabled by default','默认启用']:['Optional · off by default','可选 · 默认关闭']);
    copy('volume',[s.volume+' lots',s.volume+' 手']);copy('spread',[s.spread+' points',s.spread+' 点']);copy('slippage',[s.slip+' points',s.slip+' 点']);copy('market-note',s.note);
  }else{
    all('[data-sheet]').forEach(sheet => { sheet.hidden = Number(sheet.dataset.sheet) !== i; });
  }
}
function applyLanguage(){
  document.documentElement.lang=lang==='en'?'en':'zh-CN';
  document.title=pick(['Triscale — Huiying Quant','三衡 — 汇鹰.量化']);
  one('meta[name="description"]').content=pick(['Explore the three-timeframe pivot strategy, native MT4 dashboard, market specifications and trading risks of Triscale.','了解汇鹰.量化 · 三衡 的三周期拐点策略、MT4 原生面板、品种设置与交易风险。']);
  all('[data-en]').forEach(n=>n.textContent=n.dataset[lang]);
  all('[data-label-en]').forEach(n=>n.setAttribute('aria-label',n.getAttribute('data-label-'+lang)));
  for(const k of ['en','zh'])one('#'+k).setAttribute('aria-pressed',String(lang===k));
  Object.keys(views).forEach(updateView);
  updateFold();
}
for(const k of ['en','zh'])one('#'+k).addEventListener('click',()=>{lang=k;try{localStorage.setItem(languageKey,k);}catch{}applyLanguage();});
all('button[data-group]').forEach(button=>{
  const group=button.dataset.group;
  button.addEventListener('click',()=>{views[group]=Number(button.dataset.index);updateView(group);});
  button.addEventListener('keydown',event=>{
    const tabs=all('button[data-group="'+group+'"]'),i=tabs.indexOf(button);
    const n={ArrowLeft:(i-1+tabs.length)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1}[event.key];
    if(n===undefined)return;event.preventDefault();tabs[n].click();tabs[n].focus();
  });
});
const menu=one('#menu'), mast=one('.mast');
function setMenu(open){mast.classList.toggle('open',open);menu.setAttribute('aria-expanded',String(open));}
menu.addEventListener('click',()=>setMenu(!mast.classList.contains('open')));
all('#mainnav a').forEach(a=>a.addEventListener('click',()=>setMenu(false)));
document.addEventListener('click',e=>{if(!mast.contains(e.target))setMenu(false);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&mast.classList.contains('open')){setMenu(false);menu.focus();}});
matchMedia('(min-width:701px)').addEventListener('change',e=>{if(e.matches)setMenu(false);});
// One mark for each pending ticket visible in the original tester capture.
const dots = document.createDocumentFragment();
for (let ticket = 0; ticket < 81; ticket++) dots.append(document.createElement('i'));
one('#order-matrix').append(dots);

const fold = one('#fold');
function updateFold() {
  const expanded = fold.getAttribute('aria-expanded') === 'true';
  one('#folio-body').hidden = !expanded;
  one('#folio').classList.toggle('folded', !expanded);
  fold.setAttribute('aria-label', pick(expanded
    ? ['Minimise preview', '收起交易台预览']
    : ['Restore preview', '展开交易台预览']));
  const image = one('#large');
  image.src = expanded ? './assets/terminal.png?v=triscale' : './assets/compact.png?v=triscale';
  image.alt = pick(expanded
    ? ['Original MT4 tester capture with 81 pending orders and zero open positions', 'MT4 测试原图，81 张挂单，0 笔持仓']
    : ['Original compact MT4 panel with the brand name and restore button', 'MT4 收起状态原图，显示品牌和还原按钮']);
}
fold.addEventListener('click', () => {
  fold.setAttribute('aria-expanded', String(fold.getAttribute('aria-expanded') !== 'true'));
  updateFold();
});
const dialog=one('#dialog');
one('#zoom').addEventListener('click',()=>{dialog.showModal();one('#dismiss').focus();});
one('#dismiss').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
dialog.addEventListener('close',()=>one('#zoom').focus());
if('ResizeObserver' in window)new ResizeObserver(drawChart).observe(one('#chart'));else window.addEventListener('resize',drawChart);
applyLanguage();
document.fonts.ready.then(drawChart);

