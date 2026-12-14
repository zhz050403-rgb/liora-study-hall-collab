/* Small interactive lesson models. Inputs are never evaluated as JS or HTML. */
(() => {
  'use strict';
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const tex=s=>window.katex?.renderToString(s,{throwOnError:false,displayMode:true})||esc(s);
  const num=x=>String(+x.toFixed(2));
  const green='#20675e', gold='#ac651e', ink='#163b59', grey='#84969c';
  const head=(n,t)=>`<div class="r-kicker">${n}<span></span>${esc(t)}</div>`;
  const tab=(s,key,labels)=>`<div class="r-options">${labels.map((label,i)=>`<button data-pick="${key}" data-val="${i}" aria-pressed="${(+s[key]||0)===i}">${esc(label)}</button>`).join('')}</div>`;
  const range=(s,k,text,min,max,initial,step=1)=>`<label class="r-range">${esc(text)}<input aria-label="${esc(text)}" type="range" data-sim="${k}" min="${min}" max="${max}" step="${step}" value="${esc(s[k]??initial)}"><output>${esc(s[k]??initial)}</output></label>`;
  const numbers=rows=>`<div class="r-numbers">${rows.map(([label,val])=>`<div><small>${esc(label)}</small><strong>${esc(val)}</strong></div>`).join('')}</div>`;
  const chain=parts=>`<ol class="r-chain">${parts.split('>').map(t=>`<li>${esc(t)}</li>`).join('')}</ol>`;
  const table=(labels,rows)=>`<div class="r-table"><table><thead><tr>${labels.map(x=>'<th>'+esc(x)+'</th>').join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`;
  const svg=(alt,body,h=232)=>`<svg class="r-plot" viewBox="0 0 440 ${h}" role="img" aria-label="${esc(alt)}">${body}</svg>`;
  const label=(x,y,t,c=ink,a='middle')=>`<text x="${x}" y="${y}" fill="${c}" font-size="14" text-anchor="${a}">${esc(t)}</text>`;
  const line=(x,y,u,v,c=ink,dash=false,w=2.5)=>`<path d="M${x} ${y}L${u} ${v}" fill="none" stroke="${c}" stroke-width="${w}" ${dash?'stroke-dasharray="5 5"':''}/>`;
  const point=(x,y,c,t,dx=10,dy=-9)=>`<circle cx="${x}" cy="${y}" r="5" fill="${c}" stroke="#fff" stroke-width="1.5"/>`+(t?label(x+dx,y+dy,t,c,'start'):'');
  const plot=(alt,xt,yt,body)=>svg(alt, [50,90,130,170].map(y=>line(40,y,399,y,'#e0e7e4',false,1)).join('')+
    line(40,15,40,206,grey,false,1.4)+line(40,206,412,206,grey,false,1.4)+label(20,19,yt)+label(419,224,xt)+body);
  const curve=(f,X,Y,a,b,c=green)=>`<path d="${Array.from({length:81},(_,i)=>{let x=a+(b-a)*i/80;return (i?'L':'M')+num(X(x))+' '+num(Y(f(x)));}).join('')}" stroke="${c}" stroke-width="3" fill="none"/>`;
  function mathScene(m,s) {
    const a=+(s.dx??1.2), b=2+a;
    if(m.graph==='tangent') {
      const X=x=>40+x*86,Y=y=>206-11*y;
      return plot('蓝色割线通过 A、B，缩小 h，割线逐渐接近金色虚线所示的切线','x','y',
        curve(x=>x*x,X,Y,0,4)+line(X(1),Y(0),X(4),Y(12),gold,true)+
        line(X(2-4/(4+a)),Y(0),X(4),Y(12+2*a),ink)+
        line(X(2),Y(4),X(b),Y(4),grey,true)+line(X(b),Y(4),X(b),Y(b*b),grey,true)+
        point(X(2),Y(4),gold,'A (2, 4)',-68,-12)+point(X(b),Y(b*b),ink,'B',-20,-10)+line(64,34,87,34,ink)+label(97,39,'割线 AB',ink,'start')+line(64,59,87,59,gold,true)+label(97,64,'切线',gold,'start')+label(300,28,'y = x²',green))+
        numbers([['水平变化 h',num(a)],['竖直变化 Δy',num(b*b-4)],['割线斜率',num(4+a)]]);
    }
    const curves={
      slope:[6,16,x=>2*x+1,'y = 2x + 1'],vertex:[6,6,x=>(x-3)**2-4,'y = (x − 3)² − 4',-5],
      peak:[8,11,x=>9-(x-4)**2,'P(x)',-8],normal:[3,10,x=>x*x+1,'y = x² + 1'],
      area:[3,7,x=>2*x,'y = 2x'],regression:[5,15,x=>3+2*x,'ŷ = 3 + 2x'],
      cross:[15,245,x=>15*x,'R, C'],exp:[4,18,x=>2**x,'y = 2ˣ'],
      density:[2,1.2,x=>0.5*x,'归一后 · f(x)'],normalDist:[80,1.2,x=>Math.exp(-0.5*((x-60)/5)**2),'相对密度',0,40]
    };
    if(curves[m.graph]){
      const [end,max,f,text,low=0,start=0]=curves[m.graph], X=x=>40+350*(x-start)/(end-start),Y=y=>206-177*(y-low)/(max-low);
      let marks='';
      if(low<0) marks+=line(X(start),Y(0),X(end),Y(0),grey,true,1.4);
      if(['area','density'].includes(m.graph))marks+=`<path d="M40 206 L390 206 L390 ${Y(f(end))}Z" fill="#bcded2"/>`;
      if(m.graph==='normal')marks+=line(X(0),Y(2.5),X(3),Y(1),gold)+point(X(1),Y(2),gold,'A');
      if(m.graph==='cross')marks+=curve(x=>60+x*9,X,Y,0,end,gold);
      const x=+(s.x??((end+start)/2));
      return plot(text,'x','y',marks+curve(f,X,Y,start,end)+label(57,23,text,green,'start')+
        line(X(x),Y(f(x)),X(x),206,grey,true,1.5)+point(X(x),Y(f(x)),ink)+label(X(x),224,num(x)))+
        numbers([['x',num(x)],[m.graph==='cross'?'收入 R':m.graph==='normalDist'?'标准分 z':'函数值',num(m.graph==='normalDist'?(x-60)/5:f(x))],
          ...(m.graph==='cross'?[['成本 C',num(60+9*x)]]:[])]);
    }
    if(['discrete','binomial','sequence','geometric','spread','median'].includes(m.graph)){
      const seq=['sequence','geometric'].includes(m.graph);
      const vals={discrete:[.2,.5,.3],binomial:[1,4,6,4,1].map(t=>t/16),sequence:[4,7,10,13,16,19,22],geometric:[12,6,3,1.5,.75],spread:[2,4,6],median:[2,3,4,5,46]}[m.graph];
      return bars(vals.map((v,i)=>String(i+(m.graph==='binomial'||m.graph==='discrete'?0:1))),vals,seq?'前几项':m.graph==='median'||m.graph==='spread'?'数据值':'概率分布');
    }
    return `<div class="r-prompt">${esc(m.hint)}</div>`;
  }
  function mathControls(m,s){
    if(m.graph==='tangent')return range(s,'dx','移动 B 点 · h',.01,2,1.2,.01);
    const end={slope:6,vertex:6,normal:3,area:3,cross:15,peak:8,exp:4,regression:5,density:2,normalDist:80}[m.graph];
    const start=m.graph==='normalDist'?40:0;
    return end?range(s,'x','移动取值点',start,end,(start+end)/2,.1):'';
  }
  function bars(labels,vals,title) {
    const step=360/vals.length;
    return svg(title,line(34,195,408,195,grey,false,1.2)+vals.map((val,i)=>{
      const h=140*val/Math.max(...vals,0.01),x=40+(i+.5)*step;
      return `<rect x="${x-step*.28}" y="${195-h}" width="${step*.56}" height="${h}" rx="3" fill="${[green,ink,gold,'#697598'][i%4]}"/>`+label(x,185-h,num(val))+label(x,217,labels[i]);
    }).join(''));
  }

  const ad=['adas','market','monetary','fiscal'];
  function economyControls(m,s) {
    const type=m.type;
    if(ad.includes(type)) return tab(s,'shift',{
      market:['原均衡','需求增加','供给减少','需求减少'],adas:['原均衡','需求扩张','成本上升','需求收缩'],
      fiscal:['原均衡','增加购买','成本上升','削减购买'],monetary:['原均衡','降息','成本上升','加息']
    }[type]);
    if(type==='ceiling')return tab(s,'limit',['最高限价','最低限价'])+range(s,'bound','限定价格 P',1,5,2);
    if(type==='choice')return tab(s,'stage',['看起点','推演一步','继续推演','完整路径'].slice(0,m.chain.split('>').length));
    const args={
      ppc:['自行车产量',0,5,2],elastic:['销量降幅 (%)',0,30,5],returns:['员工人数',1,6,3],
      gdp:['消费 C',10,100,60],cpi:['期初指数',80,130,100],jobs:['停止找工作人数',0,50,10],
      tariff:['单位关税',0,2,0,.1],fx:['每澳元兑换美元',.5,1,.75,.01],real:['物价涨幅 (%)',0,20,5],
      scale:['产出规模',1,6,3],shutdown:['市场价格',1,10,6],monopoly:['边际成本 MC',2,8,4]
    };
    return range(s,'n',...args[type])+(type==='gdp'?range(s,'i','投资 I',0,50,20)+range(s,'g','政府购买 G',0,60,30)+range(s,'nx','净出口 NX',-20,20,-10):'');
  }
  function economyScene(m,s) {
    const t=m.type, n=f=>+(s.n??f);
    if(t==='ceiling'){
      const floor=+s.limit===1, bound=+(s.bound??2);
      const p=floor?Math.max(3,bound):Math.min(3,bound);
      const supply=p*4,demand=24-supply,diff=demand-supply;
      const X=q=>40+q*14.5,Y=p=>206-p*30;
      const paths=line(X(0),Y(6),X(24),Y(0),green)+line(X(0),Y(0),X(24),Y(6),gold)+
        label(55,24,'D',green)+label(387,20,'S',gold)+
        line(40,Y(bound),390,Y(bound),ink,true,1.6)+label(24,Y(bound)+5,bound)+
        point(X(12),Y(3),ink,'E',-5,-14)+[...new Set([demand,supply])].map(q=>
          line(X(q),Y(p),X(q),206,grey,true,1.2)+point(X(q),Y(p),diff?(q===demand?green:gold):ink)+label(X(q),224,q)).join('');
      const data=[['需求量',demand],['供给量',supply],[diff>0?'短缺':diff<0?'过剩':'供需平衡',Math.abs(diff)]];
      return plot(data.flat().join(' '),'Q','P',paths)+numbers(data)+
        '<p class="r-caption">D = 24 − 4P　 S = 4P<br>'+(diff?'限价生效。成交量最多为 '+Math.min(demand,supply)+'。':'均衡价 3 仍可成交，数量为 12。')+'</p>';
    }
    if(ad.includes(t)||t==='tariff'){
      const macro=ad.includes(t)&&t!=='market',k=+s.shift||0;
      const d=k===1?2:k===3?-2:0,u=k===2?2:0;
      const X=x=>40+x*31,Y=y=>206-16*y;
      const price=5+(d+u)/2,qty=5+(d-u)/2;
      const demand=macro?'AD':'D',supply=macro?'SRAS':'S';
      const D=(a,c,dash=false)=>line(X(Math.max(0,a)),Y(Math.min(10,10+a)),X(10+a),Y(0),c,dash);
      const S=(a,c,dash=false)=>line(X(0),Y(a),X(10-a),Y(10),c,dash);
      let paths=D(0,d?grey:green,!!d)+S(0,u?grey:gold,!!u)+
        label(X(9.5),Y(1.5),demand+'₀',d?grey:green)+label(X(10),Y(10)-10,supply+'₀',u?grey:gold);
      const guide=(q,p)=>line(X(0),Y(p),X(q),Y(p),grey,true,1.3)+line(X(q),Y(0),X(q),Y(p),grey,true,1.3);
      paths+=guide(5,5)+point(X(5),Y(5),k?grey:ink,'E₀',k===3?5:-7,k===3?-18:27);
      if(d)paths+=D(d,green)+label(X(9.5+d),Y(1.5),demand+'₁',green);
      if(u)paths+=S(u,gold)+label(X(8),Y(10)-10,supply+'₁',gold);
      if(k)paths+=guide(qty,price)+point(X(qty),Y(price),ink,'E₁',-7,k===3?27:-17);
      let data=[[macro?'物价水平 P':'均衡价格 P',k?'5 → '+price:'5'],[macro?'实际产出 Y':'均衡数量 Q',k?'5 → '+qty:'5']];
      if(t==='tariff'){
        const p=2+n(0),q=10-p;
        paths+=line(X(0),Y(p),X(10),Y(p),ink,true)+point(X(q),Y(p),green)+point(X(p),Y(p),gold);
        paths+=line(X(0),Y(2),X(10),Y(2),grey,true,1.3);
        data=[['供给量',num(p)],['需求量',num(q)],['进口量（世界价 2）',num(q-p)]];
      }
      const legend=ad.includes(t)?'<p class="r-caption">'+(macro?'AD 总需求　 SRAS 短期总供给':'D 需求　 S 供给')+(k?'　虚线为原曲线与辅助线':'　E₀ 初始均衡')+'</p>':'';
      return plot(data.flat().join(' '),macro?'Y':'Q','P',paths)+numbers(data)+legend;
    }
    if(t==='choice')return chain(m.chain.split('>').slice(0,1+(+s.stage||0)).join('>'));
    if(t==='monopoly'){
      const c=n(4),q=(12-c)/2,p=12-q,X=a=>40+a*29,Y=a=>206-a*15;
      return plot('需求、边际收益与边际成本','Q','P',line(40,26,X(12),206,green)+line(40,26,X(6),206,gold)+
        line(40,Y(c),X(12),Y(c),ink)+label(X(11),Y(c)-10,'MC')+label(X(11),Y(2),'D',green)+label(X(4),Y(6),'MR',gold)+
        line(X(q),206,X(q),Y(p),grey,true)+point(X(q),Y(p),green)+point(X(q),Y(c),ink))+
        numbers([['垄断产量',q],['需求定价',p],['按 MC 定价的产量',12-c]]);
    }
    if(['ppc','returns','scale'].includes(t)){
      const vals={ppc:[30,28,24,18,10,0],returns:[0,6,15,22,27,30,31],scale:[0,18,28,33,40,55,78]}[t];
      const a=n(t==='ppc'?2:3);
      const X=i=>42+58*i,Y=v=>202-155*v/Math.max(...vals);
      return plot(t==='ppc'?'生产可能性边界':'总量与变化',t==='returns'?'L':'Q',t==='ppc'?'W':t==='returns'?'TP':'TC',
        vals.map((v,i)=>(i?line(X(i-1),Y(vals[i-1]),X(i),Y(v),green):'')+point(X(i),Y(v),i===a?gold:green,String(v),3,-10)).join(''))+
        numbers(t==='ppc'?[['小麦',vals[a]],['多一辆车的成本',a<5?vals[a]-vals[a+1]:'到达边界']]:
          t==='returns'?[['总产量',vals[a]],['边际产量',vals[a]-vals[a-1]]]:[['总成本',vals[a]],['平均成本',num(vals[a]/a)]]);
    }
    const C=n(60),I=+(s.i??20),G=+(s.g??30),NX=+(s.nx??-10);
    const [f,data]={
      gdp:['C + I + G + (X − M)',[['国内生产总值',C+I+G+NX]]],
      cpi:['(新指数 − 旧指数) ÷ 旧指数',[['新指数',n(100)+5],['涨幅',num(500/n(100))+'%']]],
      jobs:['失业人数 ÷ 劳动力人数',[['失业人数',50-n(10)],['劳动力',850-n(10)],['失业率',num(100*(50-n(10))/(850-n(10)))+'%']]],
      elastic:['销售额 = 单价 × 数量',[['原价 10 × 100',1000],['新价 11 × '+(100-n(5)),11*(100-n(5))]]],
      fx:['AUD = USD ÷ 汇率',[['标价','US$60'],['所需澳元','A$'+num(60/n(.75))]]],
      real:['1.10 ÷ (1 + 物价涨幅) − 1',[['名义增长','10%'],['实际增长',num((110/(100+n(5))-1)*100)+'%']]],
      shutdown:['最低 AVC = 4  ·  盈亏平衡价 = 8',[['价格',n(6)],['短期决策',n(6)<4?'停产':n(6)===4?'停产或生产':n(6)<8?'亏损生产':n(6)===8?'盈亏平衡':'获利生产']]]
    }[t];
    return '<div class="r-equation">'+esc(f)+'</div>'+numbers(data);
  }


  const form=(s,key,label,placeholder,cap=72)=>`<label class="r-field">${esc(label)}<input data-sim="${key}" value="${esc(s[key]??'')}" maxlength="${cap}" placeholder="${esc(placeholder)}"></label>`;
  function computerControls(m,s) {
    const t=m.type, tabs={
      charts:['柱形图','饼图',...(m.advanced?['散点图']:[])],sort:['源数据','整表降序','只排销量'],
      word:[['正文','标题样式'],['分页符','分节并取消链接'],['作者与年份','缺少年份']][m.document||0],
      slides:['左对齐','居中'],ref:['相对引用','固定税率'],logic:['AND','OR'],sumif:['文具','图书']
    };
    if(t==='validation')return '<div class="r-entry">'+form(s,'order','订单号 A4','如 A03',18)+
      form(s,'qty','数量 B4','1–50',8).replace('<input ','<input inputmode="decimal" ')+'</div>';
    return (tabs[t]?tab(s,'action',tabs[t]):'')+
      (['if','logic'].includes(t)?range(s,'score','分数',0,100,50):'')+(t==='logic'?range(s,'att','出勤率 %',60,100,79):'')+
      (t==='lookup'?form(s,'code','查找商品编号','如 P01',12)+range(s,'quantity','件数',1,10,2):'')+
      (t==='text'?form(s,'code','地区与编号','如 SYD-9208',20):'')+
      (t==='slides'?form(s,'name','标题','输入标题，预览排版'):t==='plan'?form(s,'name','本次交付','输入一项可展示的成果')+form(s,'criteria','怎样才算完成','让另一位同学也能验证'):'');
  }
  function computerScene(m,s) {
    const a=+s.action||0, t=m.type,x=+(s.score??50), y=+(s.att??79);
    const code=String(s.code||'').toUpperCase().trim();
    const fx=str=>`<div class="r-fx"><i>ƒx</i><code>${esc(str)}</code></div>`;
    if(t==='validation'){
      const raw=String(s.qty??'').trim(),id=String(s.order||'').trim().toUpperCase();
      const duplicate=id==='A01'||id==='A02',valid=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw)&&Number.isInteger(+raw)&&+raw>=1&&+raw<=50;
      const why=!raw?'请填写数量':!valid?'数量须为 1 到 50 的整数':!id?'请填写订单号':duplicate?'订单号重复，请复查 A 列':'两项检查均通过';
      return table(['行','A · 订单号','B · 数量'],[['2','A01',6],['3','A02',12],['4',id||'—',raw||'—']])+
        '<div role="status" class="r-result" data-pass="'+!!(id&&!duplicate&&valid)+'">'+why+'</div>'+
        fx('=AND(A4<>"",COUNTIF($A$2:$A$8,A4)>1)')+
        '<p class="r-caption">数量用数据验证限制。上面的条件格式公式只标记重复订单号，空号另查。</p>';
    }
    if(t==='charts'){
      const names=['羊','牛','马','猪'], vals=[46,28,16,10];
      const labels=m.advanced?['A','B','C','D']:names;
      let pie='',offset=0;
      vals.forEach((v,i)=>{
        const color=[green,ink,gold,'#697598'][i];
        pie+=`<circle cx="154" cy="113" r="46" fill="none" stroke="${color}" stroke-width="92" pathLength="100" stroke-dasharray="${v} ${100-v}" stroke-dashoffset="-${offset}" transform="rotate(-90 154 113)"/>`+
          label(275,65+i*32,labels[i]+'   '+v+'%',color,'start');
        offset+=v;
      });
      const costs=[16,20,8,5];
      return table(['类别',...labels],[['数量',...vals],...(m.advanced?[['成本',...costs]]:[])])+
        (a===0?bars(labels,vals,'各类数量'):a===1?svg('各类数量占比',pie):
        plot('成本与数量的关系','数量','成本',vals.map((v,i)=>point(40+v*7,206-costs[i]*8,green,labels[i])).join('')+label(40,223,'0')+label(320,223,'40')+label(20,48,'20')))+
        '<p class="r-caption">'+['看柱高比较数量。纵轴从零起，便于对照差距。','看各部分占整体的比例。先确认数值均为正且属于同一总体。','每个点对应同一类的两项观测。横轴是数量，纵轴是成本。'][a]+'</p>';
    }
    if(t==='sort')return table(['商品','销量','核对'],(a===1?[['笔',42],['书',30],['尺',12]]:[['笔',42],['尺',a?30:12],['书',a?12:30]]).map(([v,n])=>[v,n,{笔:42,书:30,尺:12}[v]===n?'相符':'配对有误']));
    if(t==='ref')return fx(a?'=A3*$B$2':'=A3*B3')+table(['行','A 单价','B 税率','C 税额'],[[2,80,'10%',8],[3,120,'空',a?12:0]])+'<p>第 3 行引用了 '+(a?'固定的 B2。':'空白的 B3。')+'</p>';
    if(t==='if'||t==='logic')return fx(t==='if'?'=IF(A2>=50,"Pass","Retry")':'=IF('+(a?'OR':'AND')+'(A2>=50,B2>=80%),"Pass","Retry")')+
      numbers([['A2 分数',x],...(t==='logic'?[['B2 出勤',y+'%']]:[]),['返回值',(t==='if'?x>=50:a?(x>=50||y>=80):(x>=50&&y>=80))?'Pass':'Retry']]);
    if(t==='sumif')return fx('=SUMIF(A2:A4,"'+(a?'图书':'文具')+'",B2:B4)')+table(['A 类别','B 金额'],[['文具',8],['图书',24],['文具',13]])+numbers([['符合笔数',a?1:2],['金额合计',a?24:21]]);
    if(t==='text'){
      const val=code||'SYD-9208',i=val.indexOf('-');
      return fx('=LEFT(A2,FIND("-",A2)-1)')+fx('=MID(A2,FIND("-",A2)+1,LEN(A2))')+
        (i>0&&i<val.length-1?numbers([['地区',val.slice(0,i)],['编号',val.slice(i+1)]]):'请在地区和编号间加入半角短横线。');
    }
    if(t==='lookup'){
      const price=({P01:25,P02:39,P03:18})[code],qty=+(s.quantity??2);
      return fx('=IF(A2="","",XLOOKUP(A2,Prices!$A$2:$A$4,Prices!$B$2:$B$4,"未找到"))')+table(['Prices · A','单价 B'],[['P01',25],['P02',39],['P03',18]])+
        numbers([['查找结果',price??(code?'未找到':'空白')],['订单金额',price?price*qty:'—']]);
    }
    if(t==='slides')return `<div class="r-slide ${a?'center':''}"><small>STUDENT PRESENTATION　 /　01</small><strong>${esc(s.name||'A day by the sea')}</strong><span>${a?'Centered title':'Left aligned'}</span></div>`;
    if(t==='word')return [
      `<div class="r-proof"><p class="${a?'emph':''}">1. Introduction</p><p>The purpose of this report …</p><hr>目录 · ${a?'1. Introduction　………　1':'未识别到标题'}</div>`,
      `<div class="r-pages"><div>Cover<hr>封面</div><div>${a?'Chapter 1':'Cover'}<hr>正文</div></div><p>${a?'两个节可分别设置页眉。':'页码换了，页眉仍然相同。'}</p>`,
      `<div class="r-proof">In-text citation<hr>(Chen, ${a?'n.d.':'2024'})<br><br>References<hr>Chen, L. (${a?'n.d.':'2024'}). <i>Sample report</i>.</div><p>${a?'先核对年份字段。示例中的 n.d. 代表无日期。':'同一条示例来源，两处年份一致。'}</p>`
    ][m.document||0];
    return `<div class="r-proof"><small>PROJECT BRIEF</small><h3>${esc(s.name||'待确定的交付物')}</h3><hr><b>验收方法</b><p>${esc(s.criteria||'让同伴按你写下的方法走一遍。')}</p></div>`;
  }
  function accountingScene(m,s){
    if(m.type!=='journal')return `<div class="r-book"><div>${m.type==='ledger'?'借方 · Dr':'项目一'}<strong>${esc(m.left)}</strong></div><div>${m.type==='ledger'?'贷方 · Cr':'项目二'}<strong>${esc(m.right)}</strong></div></div>`;
    const a=amount(s.dr),b=amount(s.cr);
    return numbers([['借方合计',Number.isFinite(a)?num(a):'—'],['贷方合计',Number.isFinite(b)?num(b):'—'],['借贷差额',Number.isFinite(a-b)?num(Math.abs(a-b)):'—']]);
  }
  function accountingControls(m,s) {
    if(m.type!=='journal')return form(s,'result',m.value==='1.5'?'流动比率（倍）':'计算结果','写下数值',24);
    const names=[...new Set([m.left,m.right,'Cash at Bank','Accounts Payable','Service Revenue','Office Supplies'])].sort();
    return [['debit','dr','借方 · Dr'],['credit','cr','贷方 · Cr']].map(([k,amt,t])=>`<div class="r-journal"><label>${t}<select data-sim="${k}"><option value="">选择账户</option>${names.map(v=>`<option ${s[k]===v?'selected':''}>${esc(v)}</option>`).join('')}</select></label>${form(s,amt,'金额','0.00',24)}</div>`).join('');
  }
  function amount(x){
    let v=String(x??'').trim().replace(/−/g,'-');
    if(/^[-+]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(v))v=v.replace(/,/g,'');
    const t='[+-]?(?:\\d+\\.?\\d*|\\.\\d+)';
    if(!new RegExp('^'+t+'(?:\\s*/\\s*'+t+')?$').test(v))return NaN;
    const [a,b=1]=v.split('/').map(Number);
    return a/b;
  }
  function validate(m,s){
    if(m.type==='journal'){
      const a=amount(s.dr),b=amount(s.cr);
      if(!s.debit||!s.credit||![a,b].every(Number.isFinite))return '选好两边的账户，再填入金额。';
      if(a!==b)return '借贷还没有平衡。先找出两笔金额的差额。';
      if(s.debit!==m.left||s.credit!==m.right)return '金额平衡了。再检查哪类账户增加，哪类减少。';
      return a===+m.value?'✓ 账户、方向、金额都相符。':'方向正确。请再核算本期应记多少。';
    }
    const value=amount(s.result);
    if(!Number.isFinite(value))return '请填数字或分数，如 1/2。';
    if(Math.abs(value-Number(m.value))<1e-7)return '✓ 结果正确。再核对推导依据。';
    if(typeof m.value==='number' && Math.abs(value-m.value)<.005)return '数值很接近，试试用精确分数表示。';
    return m.graph?'再看一下运算顺序和正负号。需要时展开提示。':'再核对本期的项目、方向和单位。';
  }


  const textFor=(m,s)=>m.texts?.[+s.group||0]||m.texts?.[0];
  function englishScene(m,s) {
    const passage=textFor(m,s), phrase=passage.phrase||m.phrase;
    const lines=passage.lines.map((str,i)=>{
      const at=str.toLowerCase().indexOf(phrase.toLowerCase());
      const html=at<0?esc(str):esc(str.slice(0,at))+'<mark>'+esc(str.slice(at,at+phrase.length))+'</mark>'+esc(str.slice(at+phrase.length));
      return `<p lang="en"><sup>${i+1}</sup> ${html}</p>`;
    }).join('');
    return `<div class="r-reading" tabindex="0" aria-label="原文节选"><h3>${esc(passage.title)}</h3>${lines}</div>
      <details class="r-tip"><summary>${esc(phrase)}　·　语境提示</summary>${esc(passage.note||m.note)}</details>`;
  }
  function scene(cid,m,s) {
    return ({economics:economyScene,mathematics:mathScene,computing:computerScene,accounting:accountingScene,english:englishScene,
      extracurricular:model=>`<div class="r-proof"><h3>${esc(model.ask)}</h3><p>${esc(model.demo)}</p></div>`})[cid](m,s);
  }
  function render(cid,m,s,entry,solution) {
    let visual='',lead='',actions='',hint='',ask=m.ask,answer='',placeholder='写下你的解释',prompt='',before='',after='',tools='';
    const text=entry.answer||'';
    switch(cid){
      case 'economics':
        visual=ad.includes(m.type)?'改变市场条件':'变量实验';
        before=economyControls(m,s);
        if(m.predict){
          const options=m.type==='market'?['价格 ↑ 数量 ↑','价格 ↑ 数量 ↓','价格 ↓ 数量 ↓']:['物价 ↑ 产出 ↑','物价 ↑ 产出 ↓','物价 ↓ 产出 ↓'];
          prompt=`<label class="r-field">先预测 · ${esc(m.predict.shock)}<select data-sim="prediction">
            <option value="">选择两个指标的变化方向</option>${options.map((t,i)=>`<option value="${i+1}" ${+s.prediction===i+1?'selected':''}>${t}</option>`).join('')}</select></label><div id="r-predict" role="status"></div>`;
        }
        actions='解释机制'; placeholder='先写变化的起点，再写传导过程与结果。';
        answer=chain(m.chain)+'<p>'+esc(m.answer)+'</p>';
        break;
      case 'mathematics':
        visual='观察与推导';actions='独立求解';
        before='<div class="r-formula">'+tex(m.formula)+'</div>';
        after=mathControls(m,s);
        tools=form(s,'result','最终结果','数字或分数',40);
        hint=`<details class="r-tip"><summary>给我一个提示</summary>${esc(m.hint)}</details>`;
        answer=tex(m.line1)+'<details class="r-tip"><summary>继续推导并验算</summary>'+tex(m.line2)+esc(m.check)+'</details>';
        placeholder='写下公式、代入过程和理由。';
        break;
      case 'computing':
        visual='操作预演';actions='交付检查';ask='按这三步检查自己的文件';
        before=computerControls(m,s);
        prompt=[m.step1,m.step2,m.step3].map((t,i)=>`<label class="r-tick"><input type="checkbox" data-sim="test${i}" ${s['test'+i]?'checked':''}>${esc(t)}</label>`).join('');
        placeholder='写下文件名、尝试的操作和实际结果。';
        answer=m.type==='validation'?'1 和 50 都有效。0、2.5、51 和空值需拦截或标记。A01 已在第 2 行，重复时应复核。':'用另一组输入或换一台设备复查。记录哪一步出现了偏差，再到「实操」对照原任务。';
        break;
      case 'accounting':
        visual=m.type==='journal'?'填写分录':m.type==='ledger'?'核对余额':'报表取数';actions='判断依据';
        before=m.type==='journal'?accountingControls(m,s):'';
        after=m.type!=='journal'?accountingControls(m,s):'';
        ask=m.type==='journal'?'哪些账户发生了变化？':'每一项为什么要这样处理？';
        placeholder='写下选择、计算依据和期间。';
        answer=(m.type==='journal'?table(['账户','借方','贷方'],[[m.left,m.value,''],[m.right,'',m.value]]):'')+esc(m.check);
        break;
      case 'english':
        visual='课程原文节选';actions='独立表达';
        if(m.texts.length>1)before=tab(s,'group',m.texts.map((p,i)=>'0'+(i+1)+' '+p.title.split(' · ')[1]));
        after='<button class="r-link" data-blind>收起原文，凭记忆写</button>';
        if(m.spoken){
          actions='口头表达';
          prompt='<button class="r-timer" data-speak>收起原文，开始 60 秒复述</button><small>仅计时，不录音。结束后记下你刚才的表达。</small>';
        }
        placeholder='Write in your own words …';
        answer='<p lang="en">'+esc(m.answer)+'</p>'+chain(m.chain);
        break;
      default:
        visual='案例线索';actions='分析记录';ask='对照上面的记录，你的结论是什么？';
        after=m.fields.map((t,i)=>form(s,'field'+i,t,'填写案例信息',120)).join('');
        answer='回到本模块的原文和条件，为你的结论逐项寻找依据，列出尚未解决的问题。';
    }
    if(solution?.en){
      const pair=window.LioraAnswers;
      if(cid==='mathematics')answer=pair.plain(solution.en,m.check,tex(m.line1)+tex(m.line2));
      else if(cid==='accounting')answer=pair.plain(solution.en,m.check,m.type==='journal'?table(['Account · 账户','Debit · 借方','Credit · 贷方'],[[m.left,m.value,''],[m.right,'',m.value]]):'');
      else if(cid==='english')answer=pair.plain(m.answer,solution.zh,chain(m.chain));
      else if(cid==='economics')answer=pair.plain(solution.en,m.answer,chain(m.chain));
      else answer=pair.plain(solution.en,solution.zh);
    }
    const validateButton='<button class="r-solid" data-validate>核对结果</button><div id="r-feedback" role="status"></div>';
    if(cid==='mathematics')tools+=validateButton;
    const show=entry.revealed;
    lead=cid==='extracurricular'?'':m.demo;
    return `${lead?'<p class="r-lead">'+esc(lead)+'</p>':''}<div class="r-studio">
      <section class="r-visual">${head('01',visual)}${before}<div id="r-scene">${scene(cid,m,s)}</div>${after}
      ${cid==='accounting'?validateButton:''}</section>
      <section class="r-write">${head('02',actions)}<h3>${esc(ask)}</h3>${prompt}${hint}
        <textarea data-field="answer" aria-label="我的回答" maxlength="3500" rows="${cid==='english'?7:3}" placeholder="${esc(placeholder)}">${esc(text)}</textarea>
        ${cid==='english'?'<small id="r-words"></small>':''}${tools}
        <div class="r-actions"><button class="r-link" data-reveal aria-expanded="${!!show}">${show?'收起':cid==='english'?'查看表达示例':cid==='computing'?'复核建议':cid==='mathematics'?'逐步对照':'查看思路'}　${show?'−':'＋'}</button>
        <button data-status="unsure" aria-pressed="${['unsure','stuck'].includes(entry.status)}">${['unsure','stuck'].includes(entry.status)?'已加入再练 ✓':'稍后再练'}</button></div>
        ${show?'<div class="r-answer">'+answer+'</div>':''}
      </section></div>`;
  }
  window.LioraLabs={render,scene,validate,tex};
})();
