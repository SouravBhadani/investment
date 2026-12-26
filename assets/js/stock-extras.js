/* Stock decision centre: local decision plan, what-if calculator and personal ledger. */
(()=>{
 const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(Number(n)||0);
 const key=sym=>'investment-ledger:stock-extra:'+sym;
 const read=()=>{try{return JSON.parse(localStorage.getItem(key(new URLSearchParams(location.search).get('symbol')))||'{}')}catch{return {}}};
 const write=x=>localStorage.setItem(key(new URLSearchParams(location.search).get('symbol')),JSON.stringify(x));
 const el=id=>document.getElementById(id),val=id=>Number(el(id)?.value)||0;
 const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 window.initStockExtras=function(h){
  const symbol=h.symbol, saved=read(), chartSymbol='NSE:'+symbol;
  const chartUrl='https://www.tradingview.com/chart/?symbol='+encodeURIComponent(chartSymbol);
  const chartHost=el('stockChartFrame');
  // Use TradingView's supported Advanced Chart widget rather than the legacy
  // widgetembed URL, which can render its shell but reject valid NSE symbols.
  const widget=document.createElement('div');
  widget.className='tradingview-widget-container';
  widget.style.width='100%';
  widget.style.height='100%';
  const widgetMount=document.createElement('div');
  widgetMount.className='tradingview-widget-container__widget';
  widgetMount.style.width='100%';
  widgetMount.style.height='100%';
  const script=document.createElement('script');
  script.type='text/javascript';
  script.src='https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
  script.async=true;
  script.textContent=JSON.stringify({
   autosize:true,symbol:chartSymbol,interval:'D',timezone:'Asia/Kolkata',
   theme:'light',style:'1',locale:'en',allow_symbol_change:true,
   calendar:false,hide_side_toolbar:false,hide_top_toolbar:false,
   withdateranges:true,save_image:false,details:false,hotlist:false,
   support_host:'https://www.tradingview.com'
  });
  widget.append(widgetMount,script);
  chartHost.replaceChildren(widget);
  el('chartExternalLink').href=chartUrl;
  const fields=['decisionAction','targetAllocation','fairValue','buyBelow','exitConditions'];
  fields.forEach(id=>{if(saved[id]!==undefined)el(id).value=saved[id]});
  const updateDecision=()=>{
   const fair=val('fairValue'),ltp=Number(h.ltp)||0,upside=fair&&ltp?(fair/ltp-1)*100:null,target=val('targetAllocation');
   el('decisionSummary').textContent=upside===null?'Enter a fair value estimate to calculate the implied upside/downside.':'At the entered fair value, implied upside/downside from the current holding price is '+(upside>=0?'+':'')+upside.toFixed(2)+'%. Current holding value: '+money(h.currentValue)+'. Target allocation: '+(target?target.toFixed(2)+'%':'not set')+'. This is a scenario calculation, not a price forecast.';
  };
  fields.forEach(id=>el(id).addEventListener('input',updateDecision));
  el('saveDecision').onclick=()=>{const data=read();fields.forEach(id=>data[id]=el(id).value);write(data);el('saveDecision').textContent='Saved';setTimeout(()=>el('saveDecision').textContent='Save investment plan',1200)};
  const updateCalc=()=>{const q=val('whatIfQty'),p=val('whatIfPrice'),oldQty=Number(h.qty)||0,oldCost=Number(h.invested)||0,newQty=oldQty+q,total=oldCost+q*p,avg=newQty?total/newQty:0;el('whatIfResult').textContent=q>0&&p>0?'Additional investment: '+money(q*p)+' · New quantity: '+newQty.toLocaleString('en-IN')+' · New average cost: '+money(avg):'Enter quantity and price to calculate.'};
  ['whatIfQty','whatIfPrice'].forEach(id=>el(id).addEventListener('input',updateCalc));
  el('ledgerDate').value=new Date().toISOString().slice(0,10);
  const renderLedger=()=>{
   const entries=read().ledger||[];
   const totals=entries.reduce((a,x)=>{const amount=(Number(x.qty)||0)*(Number(x.price)||0);if(x.type==='Buy')a.buy+=amount+(Number(x.charges)||0);if(x.type==='Sell')a.sell+=amount-(Number(x.charges)||0);if(x.type==='Dividend')a.dividend+=amount-(Number(x.charges)||0);if(x.type==='Charges')a.charges+=Number(x.price)||0;return a},{buy:0,sell:0,dividend:0,charges:0});
   el('ledgerTotals').innerHTML=[['Recorded buys',totals.buy],['Recorded sells',totals.sell],['Dividends recorded',totals.dividend],['Charges recorded',totals.charges]].map(([label,n])=>'<div class="ledger-total">'+label+'<b>'+money(n)+'</b></div>').join('');
   el('transactionList').innerHTML=entries.length?entries.slice().reverse().map((x,i)=>'<article class="ledger-entry"><div><b>'+safe(x.type)+' · '+safe(x.date)+'</b><small>'+safe(x.qty||0)+' units · '+money(x.price)+' · '+safe(x.note||'No note')+'</small></div><button type="button" data-delete-ledger="'+(entries.length-1-i)+'">Delete</button></article>').join(''):'<div class="empty">No manual transactions or dividends recorded yet.</div>';
   el('transactionList').querySelectorAll('[data-delete-ledger]').forEach(btn=>btn.onclick=()=>{const data=read();data.ledger.splice(Number(btn.dataset.deleteLedger),1);write(data);renderLedger()});
  };
  el('addLedgerEntry').onclick=()=>{
   const type=el('ledgerType').value,date=el('ledgerDate').value,qty=val('ledgerQty'),price=val('ledgerPrice'),charges=val('ledgerCharges');
   if(!date||price<=0||(type!=='Charges'&&qty<=0)){alert('Enter a valid date, amount and quantity where applicable.');return}
   const data=read();data.ledger=data.ledger||[];data.ledger.push({type,date,qty,price,charges,note:el('ledgerNote').value.trim()});write(data);
   ['ledgerQty','ledgerPrice','ledgerNote'].forEach(id=>el(id).value='');renderLedger();
  };
  const drawdown=null;
  el('stockRiskSnapshot').innerHTML=[['Unrealized return',Number(h.returnPct||0).toFixed(2)+'%'],['Position value',money(h.currentValue)],['52-week high drawdown','Unavailable until high-price field is loaded'],['Purchase lots',String((h.lots||[]).length)]].map(([a,b])=>'<div class="metric"><small>'+a+'</small><strong>'+b+'</strong></div>').join('');
  const news='https://www.google.com/search?q='+encodeURIComponent(symbol+' NSE company news results announcements');
  const links=[['Screener · Financials','https://www.screener.in/company/'+encodeURIComponent(symbol)+'/'],['NSE · Company information','https://www.nseindia.com/get-quotes/equity?symbol='+encodeURIComponent(symbol)],['BSE · Company search','https://www.bseindia.com/'],['Company news search',news],['TradingView · Chart','https://www.tradingview.com/chart/?symbol='+encodeURIComponent(chartSymbol)]];
  el('stockSourceLinks').innerHTML=links.map(([label,url])=>'<a href="'+url+'" target="_blank" rel="noopener noreferrer">'+label+' ↗</a>').join('');
  updateDecision();updateCalc();renderLedger();
 };
})();