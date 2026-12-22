'use strict';
// Bàn làm việc một hồ sơ: danh sách phát hiện, thẻ quyết định, bản nháp phụ lục.
// Quyết định lưu ngay ở máy chủ giao diện (đang soạn); nút "Ghi vào hệ thống" mới chép vào Findings.
{
const N=s=>Number(String(s).replace(/\./g,'')),T0=v=>String(v??'').trim();
// ---- máy tính bản nháp: Web Worker, hồ sơ nạp một lần, kết quả nhớ theo bộ quyết định
let W=null,soViec=0;const cho={},nho=new Map();
const goi=(m)=>new Promise((r,l)=>{if(!W){W=new Worker('tho.js');W.onmessage=e=>{const p=cho[e.data.id];if(!p)return;delete cho[e.data.id];e.data.loi?p[1](Error(e.data.loi)):p[0](e.data.kq)};W.onerror=()=>{Object.values(cho).forEach(p=>p[1](Error('Không nạp được phần tính bản nháp. Tải lại trang.')));W=null}}const id=++soViec;cho[id]=[r,l];W.postMessage(Object.assign({id},m))});
const tinh=q=>{const k=JSON.stringify(q.map(x=>[x.ids,x.status,x.y,x.noi_dung,x.so]).sort());if(!nho.has(k)){const p=goi({quyet:q});nho.set(k,p);p.catch(()=>nho.delete(k));if(nho.size>90)nho.delete(nho.keys().next().value)}return nho.get(k)};

// ---- phát hiện: tên dễ hiểu, câu tóm tắt, phép tính. Quy tắc mới chưa có ở đây vẫn hiện nguyên văn
const so2=(m,i)=>N(m[i]);
const LOAI=[
 [/\|R05\|von-theo-nam/,'so','Hai mẫu của chủ đầu tư lệch số đã giải ngân',m=>{const k=m.match(/\(([\d.]+) đồng\)[\s\S]*?\(([\d.]+) đồng\)/);return k&&{c:'Tổng thanh toán từng hợp đồng khác số vốn đã giải ngân. Hệ thống không tự sửa, chỉ cảnh báo.',p:[['Theo Mẫu 07',so2(k,1)],['Theo Mẫu 03',-so2(k,2)],['Lệch',so2(k,1)-so2(k,2)]]}}],
 [/\|R05\|/,'so','Thanh toán vượt giá trị thẩm tra',m=>{const k=m.match(/"(.+?)": đã thanh toán ([\d.]+) lớn hơn giá trị thẩm tra ([\d.]+)/);return k&&{c:`Khoản "${k[1]}" đã trả nhiều hơn giá trị được thẩm tra.`,p:[['Đã thanh toán',so2(k,2)],['Giá trị thẩm tra',-so2(k,3)],['Trả thừa',so2(k,2)-so2(k,3)]]}}],
 [/\|R04\|/,'so','Phí thẩm tra, phê duyệt quyết toán tính lại',m=>{const a=m.match(/đề nghị ([\d.]+) đồng/),b=m.match(/nghìn đồng = ([\d.]+) đồng/),t=m.match(/tỷ lệ ([\d.,]+%)/);return a&&b&&{c:`Tính theo Điều 20 Nghị định 193/2026${t?', tỷ lệ '+t[1].replace('.',','):''}. Bản nháp đang dùng số tính lại.`,p:[['Số tính lại',so2(b,1)],['Chủ đầu tư đề nghị',-so2(a,1)],['Tăng',so2(b,1)-so2(a,1)]]}}],
 [/\|R12\|/,'so','Tách gói gộp xây dựng và thiết bị',m=>{const a=m.match(/phần còn lại của ([\d.]+) đồng/),b=m.match(/phần thiết bị ([\d.]+) đồng/);return a&&b&&{c:'Một hợp đồng gồm cả xây dựng và thiết bị, chủ đầu tư ghi hết vào xây dựng. Hợp đồng có ghi riêng phần thiết bị.',p:[['Cả gói, chủ đầu tư đề nghị',so2(a,1)],['Phần thiết bị theo hợp đồng',-so2(b,1)],['Còn lại là xây dựng',so2(a,1)-so2(b,1)]]}}],
 [/\|R01\|/,'so','Đề nghị và thẩm tra khác nhau',m=>{const k=m.match(/"(.+?)": chủ đầu tư đề nghị ([\d.]+), thẩm tra ([\d.]+)/);return k&&{c:`Khoản "${k[1]}". Chấp nhận thì báo cáo nêu chênh lệch này.`,p:[['Thẩm tra',so2(k,3)],['Chủ đầu tư đề nghị',-so2(k,2)],[so2(k,3)<so2(k,2)?'Giảm':'Tăng',so2(k,3)-so2(k,2)]]}}],
 [/\|R02\|/,'so','Vượt dự toán hoặc tổng mức đầu tư'],[/\|R03\|/,'so','Nhóm chi phí vượt dự toán'],[/\|R06\|/,'so','Khác giá trúng thầu'],[/\|R_CHK\|/,'so','Tổng không khớp các dòng chi tiết'],[/\|R13\|/,'so','Lệch khối lượng nghiệm thu'],[/\|R14\|/,'so','Dự toán Mẫu 04 khác quyết định'],[/\|R16\|/,'so','Khác báo cáo kiểm toán'],
 [/\|R11\|/,'chu','Lập hồ sơ quyết toán quá hạn',m=>{const k=m.match(/([\d.]+) tháng, quá hạn (\d+) tháng/);return k&&{c:'Tính từ ngày hoàn thành đến ngày nộp, theo Điều 21 Nghị định 193/2026.',p:[['Thực tế (tháng)',+k[1]],['Thời hạn (tháng)',-k[2]],['Quá hạn (tháng)',Math.round((k[1]-k[2])*10)/10]]}}],
 [/\|R15\|/,'chu','Chọn nghị định dẫn trong báo cáo',()=>({c:'Câu về thanh toán qua Kho bạc Nhà nước ở mục III.2.3 cần dẫn một nghị định.'})],
 [/mau-06/,'chu','Chưa đọc được Mẫu 06',()=>({c:'Hồ sơ có Mẫu 06 (vật tư, thiết bị tồn đọng) nhưng chưa đọc được giá trị. Xem bản giấy rồi ghi số vào báo cáo.'})],
 [/phan-bo/,'chu','Mẫu 07 ghi tên đơn vị vào cột công việc',m=>{const k=m.match(/ten don vi \((.+?)\)/),h=m.match(/thanh toan: (.+?) \(/);return k&&{c:`Dòng của ${k[1]} ghi nhầm cột. Tạm ghép với khoản "${h?h[1]:''}".`}}],
 [/goi-ngoai-khlcnt/,'hs','Gói thầu không có trong kế hoạch lựa chọn nhà thầu',()=>({c:'Có hợp đồng, có chi phí, nhưng không thấy tên gói trong kế hoạch đã duyệt.'}),m=>m.replace(/ \(theo Mẫu số 02\/QTDA\)/,'')],
 [/thieu-ho-so-khlcnt/,'hs','Thiếu file kế hoạch lựa chọn nhà thầu',()=>({c:'Các văn bản khác có nhắc tới, nhưng bộ hồ sơ không có file.'}),m=>(m.match(/^\S+ ngày \S+/)||[m])[0]],
 [/thieu-ho-so-nhom-2/,'hs','Thiếu quyết định chủ trương đầu tư',m=>({c:'Hồ sơ chỉ nhắc tới văn bản này, chưa có file.'})],[/thieu-ho-so/,'hs','Thiếu nhóm hồ sơ'],[/thieu-/,'hs','Thiếu thông tin hoặc mẫu biểu'],
 [/danh-muc/,'hs','Một văn bản, hai số hiệu',m=>{const k=m.match(/^(\S+) \(.*? va (\S+)/);return k&&{c:`Mẫu 02 ghi ${k[1]}, văn bản khác lại dẫn ${k[2]}. Cùng loại, cùng ngày.`}}]];
const NHOM=[['so','Về số tiền'],['hs','Về hồ sơ, văn bản'],['chu','Về nội dung báo cáo']];
let H,DID,soan,tach,quyet,KQ0,ds,mo,lich,tab,luot=0,cur,nen,BANG,vuaDong,RAW,giuNhip,xemXong;
const sach=m=>m.replace(/^(Danh mục văn bản|Hồ sơ đầu vào|Phân bổ giá trúng thầu\/thanh toán): (?:([A-ZĐ0-9 ]{8,}): )?/,'');
// trạng thái đang có trong Findings
const goc1=f=>{const y=T0(f.y_kien_cv),s=T0(f.status);return y?'yk':s==='Chấp nhận'?'cn':s==='Bỏ qua'?'bq':''};
const muc=fs=>{const o=[],m={},GF={};H.findings.forEach(f=>GF[f.finding_id]=f);
 const loaiCua=f=>LOAI.find(t=>t[0].test(f.finding_id))||[0,/^R(0[1-6]|1[2346]|_CHK)$/.test(f.rule_id)?'so':'chu',T0(f.message).split(/[:.(]/)[0].slice(0,70)||f.rule_id];
 // dòng cùng loại về hồ sơ gộp để quyết một lần, trừ khi có dòng đã quyết riêng trong Findings
 const le={};fs.forEach(f=>{const L=loaiCua(f);if(GF[f.finding_id]&&goc1(GF[f.finding_id]))le[L[2]]=1});
 fs.forEach(f=>{const id=f.finding_id,L=loaiCua(f),khoa=id.split('|').slice(2).join('|');
 // hai dòng R12 của một gói phải quyết cùng nhau: chọn lẻ làm lệch tổng thẩm tra
 const chung=f.rule_id==='R12'?'R12|'+T0(f.package_id||f.message.slice(0,40)):L[4]&&!tach[L[2]]&&!le[L[2]]?'=='+L[2]:id;if(m[chung]){m[chung].dong.push(f);m[chung].ids.push(id);return}
 m[chung]={g:chung,ids:[id],dong:[f],L,ten:L[2],nh:L[1],rule:f.rule_id,muc:f.severity,khoa};o.push(m[chung])});
 return NHOM.flatMap(n=>o.filter(x=>x.nh===n[0]))};
const moTa=x=>{const s=sach(T0(x.dong[0].message));return x.L[3]&&x.L[3](s)||{c:s,nguyen:1}};
const phu=x=>x.dong.length>1&&x.rule!=='R12'?x.dong.length+' mục':x.rule==='R12'?'2 khoản mục, quyết một lần':(moTa(x).c.match(/"(.+?)"/)||[])[1]||moTa(x).c;
// quyết định đã nằm trong Findings của nhóm x (khi mọi dòng cùng một cách)
const goc=x=>{const G=x.ids.map(i=>H.findings.find(f=>f.finding_id===i)).filter(Boolean);if(!G.length)return null;const v=goc1(G[0]),y=T0(G[0].y_kien_cv);if(!v||G.some(f=>goc1(f)!==v||T0(f.y_kien_cv)!==y))return null;
 return{g:x.g,v:v==='yk'&&x.rule==='R15'&&/193/.test(y)?'193':v,ids:x.ids,status:T0(G[0].status)||'Ý kiến riêng',y,cu:1,nhap:v==='yk'?Object.assign(macDinh(x),{y}):null}};
const cua=x=>{const q=quyet[x.g];return q?(q.status==='Mới'?null:q):goc(x)};
const Q=bo=>Object.values(quyet).filter(q=>q.g!==bo),dang=()=>ds[mo],conLai=()=>ds.filter(x=>!cua(x)).length,choGhi=()=>Object.values(quyet).length;
const lamMoi=x=>({g:x.g,v:'moi',ids:x.ids,status:'Mới',y:'',dong:x.dong.map(gonDong)});
const boCua=x=>goc(x)?[...Q(x.g),lamMoi(x)]:Q(x.g);
const gonDong=f=>{const o={};['finding_id','rule_id','severity','message','can_quyet','amount_vnd','evidence_refs','package_id'].forEach(k=>{if(f[k]!==undefined&&f[k]!=='')o[k]=f[k]});return o};

// ---- so hai bản phụ lục
const khoaH=h=>h.o.filter(e=>e.t&&e.c>1).map(e=>e.t).join('|')||h.o.map(e=>e.t+(e.n??'')).join('|');
function soSheet(a,b){const A=a.hang,B=b.hang,n=A.length,m=B.length,ka=A.map(khoaH),kb=B.map(khoaH),L=Array.from({length:n+1},()=>new Uint16Array(m+1));
 for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)L[i][j]=ka[i]===kb[j]?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
 const ra=[];let i=0,j=0,x=[],y=[];const cap=(p,q)=>{const d={};q.o.forEach(e=>{const f=p.o.find(z=>z.c===e.c)||{t:'',n:null};if(f.t!==e.t||f.n!==e.n)d[e.c]=f});return{h:q,d:Object.keys(d).length?d:null}};
 const xa=()=>{while(x.length&&y.length)ra.push(cap(x.shift(),y.shift()));x.forEach(h=>ra.push({h,bo:1}));y.forEach(h=>ra.push({h,moi:1}));x=[];y=[]};
 while(i<n||j<m){if(i<n&&j<m&&ka[i]===kb[j]){xa();ra.push(cap(A[i++],B[j++]))}else if(j<m&&(i>=n||L[i][j+1]>=L[i+1][j]))y.push(B[j++]);else x.push(A[i++])}xa();return ra}
const NOIBO=/nội bộ/,SO=t=>t!=='Thong_Tin_Chung'&&!NOIBO.test(t),GT=e=>!e?'':e.n!==null&&e.n!==undefined?(e.n===0?'0':F(e.n)):e.t,GTb=e=>e.n===0?'-':GT(e);
const soBang=(a,b)=>b.sheets.map(s=>{const p=a.sheets.find(z=>z.ten===s.ten),r=p?soSheet(p,s):s.hang.map(h=>({h}));return{ten:s.ten,s,r,n:r.reduce((t,x)=>t+(x.d?Object.keys(x.d).length:x.moi||x.bo?1:0),0)}});
const tieuDe=s=>s.hang.find(h=>h.o.some(e=>/^(STT|TT)$/i.test(e.t.trim())));
const cotTen=t=>/^(Gtrị sau Ttra|Giá trị thẩm tra)/.test(t)?'Giá trị thẩm tra':/^(CLTT|Chênh lệch)/.test(t)?'Chênh lệch':/^(Đã )?thanh toán/i.test(t)?'Đã thanh toán':/^(Gtrị QTCĐT|Giá trị quyết toán của CĐT)/.test(t)?'Chủ đầu tư đề nghị':/^Còn phải thanh toán/.test(t)?'Còn phải trả':t;
function dsDoi(b){const hd=tieuDe(b.s),nh=r=>{const e=r.h.o.find(z=>z.t&&z.c>1&&!/^[\d.,\s-]+$/.test(z.t))||r.h.o.find(z=>z.t);return e?e.t:''},ct=c=>cotTen(hd?.o.find(e=>e.c===c)?.t||''),o=[];
 b.r.forEach(r=>{if(r.d)Object.keys(r.d).forEach(c=>{const l=nh(r);o.push([l+(ct(+c)&&l!==ct(+c)?': '+ct(+c).toLowerCase():''),GT(r.d[c]),GT(r.h.o.find(e=>e.c===+c)),ct(+c)])});else if(r.moi||r.bo)o.push([r.moi?'Thêm đoạn':'Bỏ đoạn','',nh(r)])});return o}
const cat=(t,n=140)=>t.length>n?t.slice(0,n)+'…':t;
const dongDoi=d=>`<span>${E(cat(d[0]))}</span><span class="${d[2].length<20?'so':''}">${d[1]&&d[1].length<24?`<del>${E(d[1])}</del> `:''}<b>${E(cat(d[2]||'(trống)'))}</b></span>`;
function tacDong(a,b){const s0=[];const d=(b.lock.verified_total||0)-(a.lock.verified_total||0),tong=`Tổng thẩm tra ${d?(d>0?'tăng ':'giảm ')+F(Math.abs(d)):'giữ nguyên'}.`;
 if(a.loi||b.loi)return`<div class="mo">${b.loi&&!a.loi?'Chọn cách này thì bản nháp phụ lục chưa dựng được. ':''}${tong}</div>`;
 const B=soBang(a,b),s=B.filter(x=>SO(x.ten)&&x.n);
 if(s.length){const l=dsDoi(s.find(x=>/Thẩm tra chi tiết/.test(x.ten))||s[0]).filter(d=>d[3]!=='Chênh lệch'),con=s.reduce((t,x)=>t+x.n,0);
  return l.slice(0,2).map(x=>'<div>'+dongDoi(x)+'</div>').join('')+`<div class="mo">${con} ô đổi trong ${s.length} sheet. ${tong}</div>`}
 const c=B.find(x=>x.ten==='Thong_Tin_Chung'),n=c?c.r.filter(x=>x.d||x.moi||x.bo).length:0;return`<div class="mo">${n?'Số tiền giữ nguyên, câu chữ báo cáo có đổi.':'Phụ lục giữ nguyên.'}</div>`}

// ---- lựa chọn
const viet=s=>s?s[0].toUpperCase()+s.slice(1):s;
const LUA=x=>{const q=x.dong[0].can_quyet||'',a=(q.match(/▼ Chấp nhận:?\s*([\s\S]*?)(?=\s*(?:Bỏ qua:|Không đồng ý:|Ý kiến khác:|Số đã thanh toán khác:|Dùng Nghị định|Quyết định đọc sai|$))/)||[])[1]||'',b=(q.match(/Bỏ qua:\s*([\s\S]*?)(?=\s*(?:Ý kiến khác:|Số khác:|$))/)||[])[1]||'';
 const s=t=>viet(t.replace(/\s*\((?:chuyển theo|sẽ điền tay trên file xuất)\)/g,'').trim());
 if(x.rule==='R15')return[{v:'cn',ten:'Nghị định 254/2025',mo:'Giữ như mẫu báo cáo của Phòng.'},{v:'193',ten:'Nghị định 193/2026',mo:'Đổi câu dẫn trong báo cáo.'}];
 if(/^bang-chi-phi/.test(x.khoa))return[{v:'cn',ten:'Dùng bảng này',mo:'Phụ lục và tổng số tính theo bảng này. Chỉ chọn một bảng.'},{v:'bq',ten:'Không dùng',mo:'Bỏ bảng này khỏi báo cáo.'}];
 return[{v:'cn',ten:'Chấp nhận',mo:x.rule==='R04'?'Dùng số tính lại.':s(a)||'Đưa vào báo cáo.'},{v:'bq',ten:'Bỏ qua',mo:x.rule==='R04'?'Không nêu trong báo cáo, số vẫn là số tính lại.':s(b)||'Không nêu trong báo cáo.'},...(x.dong.length>1&&x.rule!=='R12'?[]:[{v:'yk',ten:'Ghi số hoặc ý kiến khác',mo:'Theo hồ sơ giấy bạn đã xem. Đây là kết luận cuối cùng.'}])]};
const lam=(x,v,t)=>({g:x.g,v,ids:x.ids,dong:x.dong.map(gonDong),...(v==='cn'?{status:'Chấp nhận',y:''}:v==='bq'?{status:'Bỏ qua',y:''}:v==='193'?{status:'Ý kiến riêng',y:'193'}:yk(t)),ai:TTQT.toi.ho_ten,luc:Date.now()});
function yk(t){const r=RAW.find(z=>z.row_number===+t.dong),n=t.so===''||t.so==null?null:N(String(t.so).replace(/\D/g,'')),l=t.loai==='paid_amount_vnd'?'Đã thanh toán':'Giá trị thẩm tra',co=n!==null&&r,cau=co?l+' khoản mục "'+r.name+'" là '+F(n)+' đồng.':'';
 return{status:'Ý kiến riêng',y:(cau+' '+T0(t.y)).trim(),noi_dung:T0(t.y)||cau,so:co?{row_number:r.row_number,truong:t.loai,gia_tri:n}:null,nhap:t}}
const macDinh=x=>{const r=RAW.find(z=>x.khoa===(z.code||'')+'-'+String(z.name).slice(0,30))||RAW[0]||{row_number:0};return{dong:String(r.row_number),loai:x.rule==='R05'?'paid_amount_vnd':'verified_settlement_vnd',so:'',y:''}};
const TT={cn:'Chấp nhận',bq:'Bỏ qua',yk:'Ý kiến riêng','193':'Nghị định 193'};
const tenTT=(x,q)=>x&&x.rule==='R15'&&q.v==='cn'?'Nghị định 254':TT[q.v]||q.status;

// ---- vẽ
const nutGhi=()=>{const n=choGhi();document.querySelectorAll('.nghi').forEach(b=>{b.disabled=!n||TTQT.toi.vai==='chi_xem';b.textContent=n?'Ghi vào hệ thống ('+n+')':'Đã ghi hết'})};
function veDS(){const n=conLai(),t=ds.length,c=$('c1'),y=c.scrollTop;c.innerHTML=`<div class="tien"><b>${n?'Còn '+n+' phát hiện':'Đã quyết hết'}</b><div class="thanh" role="progressbar" aria-label="Đã quyết" aria-valuemin="0" aria-valuemax="${t}" aria-valuenow="${t-n}"><i style="width:${(t-n)/t*100}%"></i></div></div>`+
 NHOM.map(g=>{const l=ds.filter(x=>x.nh===g[0]);return l.length?`<section class="nhom"><h3><span>${g[1]}</span><span>${l.filter(cua).length}/${l.length}</span></h3><ol>${l.map(x=>{const i=ds.indexOf(x),q=cua(x);return`<li><button data-i="${i}" aria-current="${i===mo&&!xemXong}"><span class="dau0 ${q?'x':''}"></span><span>${E(x.ten)}<small>${q?tenTT(x,q)+', ':x.moiSinh?'Mới phát sinh, ':''}${E(phu(x))}</small></span></button></li>`}).join('')}</ol></section>`:''}).join('')+`<div class="cuoi">${TTQT.toi.vai==='chi_xem'?'':'<button class="nghi chinhs"></button>'}<button id="nk2">Nhật ký quyết định</button><button id="inp">Phiếu tổng hợp để in</button><button id="lai2">Tải lại hồ sơ</button></div>`;c.scrollTop=y;nutGhi()}
const veDau=(x,q)=>q.cu?`<div class="dauson"><b>${tenTT(x,q)}</b>đã có trong Findings</div>`:`<div class="dauson ${vuaDong?'moi':''}"><b>${tenTT(x,q)}</b>${E(q.ai||'')}<br>${GIO(q.luc)}</div>`;
function veThe(){xemXong=false;const x=dang(),q=cua(x),m=moTa(x),kho=TTQT.toi.vai==='chi_xem',LC=LUA(x),con=conLai()-(q?0:1);
 if(q?.v==='yk'&&!LC.some(o=>o.v==='yk'))LC.push({v:'yk',ten:'Ý kiến riêng',mo:q.y});
 $('the').innerHTML=`<p class="mo" id="vt"></p><h2 tabindex="-1" id="h2">${E(x.ten)}</h2><p>${E(m.c)}</p>
 ${m.p?`<div class="tinh">${m.p.map((r,i)=>`<span class="${i===2?'kq':''}">${E(r[0])}</span><span class="so ${i===2?'kq':''}">${i===1?'− '+F(-r[1]):F(i===2?Math.abs(r[1]):r[1])}</span>`).join('')}</div>`:''}
 ${x.dong.length>1&&x.rule!=='R12'?`<ul class="con">${x.dong.map(f=>`<li>${E(viet(x.L[4](sach(f.message))))}</li>`).join('')}</ul>${kho?'':'<button class="link" id="tachra">Tách ra quyết riêng từng mục</button>'}`:''}
 <fieldset class="lc" id="lc" ${kho?'disabled':''}><legend>${kho?'Các cách xử lý (bạn chỉ có quyền xem)':'Xử lý thế nào?'}</legend>${LC.map(o=>`<label><input type="radio" name="lc" value="${o.v}" id="lc-${o.v}" ${q?.v===o.v?'checked':''}><span><strong>${E(o.ten)}</strong><p>${E(o.mo)}</p>${o.v==='yk'?'':`<div class="td" id="td-${o.v}"><div class="mo">Đang tính…</div></div>`}</span></label>`).join('')}</fieldset><div id="nhapv"></div>
 ${m.nguyen?'':`<details><summary>Xem nguyên văn hệ thống ghi</summary><p class="mo">${x.dong.map(f=>E(f.message)).join('<br><br>')}</p></details>`}
 <div id="dauv">${q?veDau(x,q):''}</div><div id="sinh"></div><div id="gc"></div>
 <p class="phim"><kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> chọn, <kbd>→</kbd> tiếp theo, <kbd>←</kbd> trước</p>
 <div class="di"><button class="nut" id="lui" ${mo?'':'disabled'}>Trước</button>${q&&!kho?'<button class="nut" id="boc">Bỏ chọn</button>':''}<button class="chinh" id="tiep">${con>0||!q?'Tiếp theo':'Xem kết quả'}</button></div>`;
 veVT();veGC();vuaDong=false;if(q?.v==='yk'&&x.rule!=='R15'&&LC.some(o=>o.v==='yk'))veNhap(q.nhap||macDinh(x),kho)}
const veVT=()=>{const x=dang();if($('vt')&&x)$('vt').innerHTML=NHOM.find(n=>n[0]===x.nh)[1]+', '+(mo+1)+' trong '+ds.length+(x.muc==='Cao'?', <b style="color:var(--son)">mức cao</b>':'')};
function veNhap(t,kho){$('nhapv').innerHTML=`<fieldset id="nhap" style="border:0;margin-left:0;margin-right:0" ${kho?'disabled':''}><label class="o r">Khoản mục<select id="n-dong">${RAW.map(r=>`<option value="${r.row_number}" ${String(r.row_number)===t.dong?'selected':''}>${E(r.name)}</option>`).join('')}</select></label><label class="o">Loại số<select id="n-loai"><option value="verified_settlement_vnd">Giá trị thẩm tra</option><option value="paid_amount_vnd" ${t.loai==='paid_amount_vnd'?'selected':''}>Đã thanh toán</option></select></label><label class="o">Số tiền (đồng)<input id="n-so" inputmode="numeric" autocomplete="off" placeholder="Để trống nếu chỉ ghi ý kiến" value="${t.so===''||t.so==null?'':F(N(String(t.so).replace(/\D/g,'')))}"></label><label class="o r">Căn cứ, đưa vào báo cáo<textarea id="n-y" rows="2" placeholder="Ví dụ: Theo giấy rút vốn ngày 12/3/2026">${E(t.y)}</textarea></label><p class="mo r" id="n-tt"></p><div class="td r" id="td-yk" style="border:0;padding:0;margin:0"></div></fieldset>`}
// ghi chú trao đổi giữa các chuyên viên, không vào báo cáo
const gcCua=x=>x.ids.flatMap(i=>((soan.ghi_chu||{})[i]||[])).sort((a,b)=>a.luc-b.luc);
function veGC(){const o=$('gc');if(!o)return;const x=dang(),l=gcCua(x),kho=TTQT.toi.vai==='chi_xem',go=$('gcn')?.value||'',mo1=o.querySelector('details')?.open;if(kho&&!l.length){o.innerHTML='';return}
 o.innerHTML=`<details class="gc" ${l.length||mo1?'open':''}><summary>${l.length?'Trao đổi ('+l.length+')':'Thêm ghi chú cho đồng nghiệp'}</summary><ul>${l.map(g=>`<li><b>${E(g.ai)}</b> <span class="mo">${GIO(g.luc)}</span><p>${E(g.noi)}</p></li>`).join('')}</ul>${kho?'':`<label class="o"><span class="an">Ghi chú</span><textarea id="gcn" rows="2" maxlength="1000" placeholder="Chỉ người trong hệ thống thấy, không vào báo cáo">${E(go)}</textarea></label><button class="nut" id="gcg">Gửi ghi chú</button>`}</details>`}
// phiếu tổng hợp để in, kẹp hồ sơ giấy
async function phieu(){let nk=[];try{nk=(await api('nhat-ky?id='+encodeURIComponent(DID))).dong}catch(e){}
 const ai={};nk.slice().reverse().forEach(o=>{if(o.viec==='quyet')ai[o.g]=o});const a=cur.lock,o=document.createElement('section');o.id='phieu';
 const dongP=x=>{const q=cua(x),m=moTa(x),n=q&&!q.cu?q:ai[x.g]||null;return`<td>${E(x.ten)}<p>${E(m.c)}</p>${m.p?`<p>${m.p.map((r,i)=>E(r[0])+' '+F(i===1?-r[1]:i===2?Math.abs(r[1]):r[1])).join('; ')}</p>`:''}${x.dong.length>1&&x.rule!=='R12'?'<p>'+x.dong.map(f=>E(viet(x.L[4](sach(f.message))))).join('; ')+'</p>':''}<td>${q?E(tenTT(x,q)):'Chưa quyết'}${q&&q.v==='yk'&&q.y?'<p>'+E(q.y)+'</p>':''}<td>${n?E(n.ai)+'<p>'+GIO(n.luc)+'</p>':q?'Quyết ở bảng Findings':''}`};
 o.innerHTML=`<div class="khongin"><button class="nut" data-p="dong">Đóng</button><button class="chinh" data-p="in">In hoặc lưu PDF</button></div><article><h1>Phiếu tổng hợp xử lý phát hiện</h1><p>Dự án: ${E($('duan').textContent)}</p><p>Mã hồ sơ: ${E(DID)}. Lập ${GIO(Date.now())}. Tài liệu làm việc nội bộ, không thay báo cáo thẩm tra.</p><table class="s"><tr>${[['cdt_total','Chủ đầu tư đề nghị'],['verified_total','Sau thẩm tra'],['no_phai_tra_total','Còn phải trả'],['no_phai_thu_total','Phải thu hồi']].map(([k,t])=>`<td>${t}<br><b>${F(a[k]||0)}</b>`).join('')}</tr></table><table class="d"><colgroup><col style="width:38px"><col><col style="width:128px"><col style="width:132px"></colgroup><thead><tr><th>TT<th>Phát hiện<th>Cách xử lý<th>Người, giờ</tr></thead><tbody>${ds.map((x,i)=>`<tr><td>${i+1}${dongP(x)}</tr>`).join('')}</tbody></table>${conLai()?`<p><b>Còn ${conLai()} phát hiện chưa quyết.</b></p>`:''}<div class="ky"><p>Chuyên viên thẩm tra</p><p>Người kiểm tra</p></div></article>`;
 document.body.append(o);o.onclick=e=>{if(e.target.dataset.p==='in')print();if(e.target.dataset.p==='dong')o.remove()};o.querySelector('[data-p=in]').focus()}
function veXong(){xemXong=true;const s=soBang(KQ0,cur).find(b=>/Thẩm tra chi tiết/.test(b.ten)),l=s?dsDoi(s).filter(z=>z[3]!=='Chênh lệch'):[],n=choGhi(),xem=TTQT.toi.vai==='chi_xem';
 $('the').innerHTML=`<h2 tabindex="-1" id="h2">Đã quyết hết ${ds.length} phát hiện</h2><p>So với số đang có trong hệ thống, sheet Thẩm tra chi tiết đổi ${l.length} số.</p><ul class="doi" style="margin-top:16px">${l.map(z=>'<li>'+dongDoi(z)+'</li>').join('')||'<li class="mo">Không số nào đổi.</li>'}</ul>
 <p>${n?'Ghi vào hệ thống thì các quyết định chép sang bảng Findings, n8n tính lại rồi tự xuất phụ lục chính thức.':H.xuat&&H.xuat.trang_thai==='xong'?'Phụ lục chính thức đã xuất: '+E(H.xuat.file.replace(/\s*\[[^\]]*\]/g,''))+'.':'Mọi quyết định đã ghi. n8n tự xuất phụ lục chính thức sau vài phút.'}</p>
 <div class="di"><button class="nut" id="xemlai">Xem lại từ đầu</button><button class="nut" id="inp2">Phiếu để in</button>${xem?'':'<button class="chinh nghi"></button>'}</div>`;nutGhi();veDS();$('vs').value='0'}
function veTong(){const a=nen.lock,b=cur.lock,d=(b.verified_total||0)-(b.cdt_total||0);$('tong').innerHTML=[['cdt_total','Chủ đầu tư đề nghị'],['verified_total','Sau thẩm tra'],['no_phai_tra_total','Còn phải trả'],['no_phai_thu_total','Phải thu hồi']].map(([k,t])=>{const u=a[k]||0,v=b[k]||0;return`<div class="${u!==v?'d':''}"><span>${t}</span><strong class="so">${F(v)}</strong>${u!==v?`<del class="so">${F(u)}</del>`:k==='verified_total'?`<span class="so">${d?(d>0?'tăng ':'giảm ')+F(Math.abs(d)):'bằng đề nghị'}</span>`:''}</div>`}).join('')}
const TAB=t=>t==='Thong_Tin_Chung'?'Đoạn văn báo cáo':NOIBO.test(t)?'Phát hiện (nội bộ)':t.replace(/^BC-/,'').replace('Phân bổ TS','Phân bổ tài sản').replace('CPCT','Chi phí công trình').replace(/^QĐ-(.*)$/,(a,b)=>b+' (kèm quyết định)');
function vePL(nhay){const T=$('tabs'),n=conLai();$('tpl').textContent=n?'Bản nháp phụ lục':'Phụ lục, bản xem trước';$('nhan').textContent=n?`Còn ${n} phát hiện chưa quyết. Số tạm giữ như hiện có, câu chữ mang [CẦN KIỂM TRA].`:'';$('tai').hidden=!!cur.loi;
 if(cur.loi){T.innerHTML='';$('dem3').hidden=true;$('tom').hidden=true;$('cuon').innerHTML=`<div class="hongpl"><b>Chưa dựng được bản nháp</b><p>${E(cur.loi)}</p></div>`;return}
 if(tab<0||!BANG[tab]){tab=BANG.findIndex(b=>/Thẩm tra chi tiết/.test(b.ten));if(tab<0)tab=0}
 const l=T.scrollLeft;T.innerHTML=BANG.map((b,i)=>`<button role="tab" data-i="${i}" id="tab-${i}" aria-selected="${i===tab}">${E(TAB(b.ten))}${b.n&&!NOIBO.test(b.ten)?`<i>${b.n}</i>`:''}</button>`).join('');T.scrollLeft=l;const e=$('tab-'+tab);if(e.offsetLeft-T.offsetLeft<T.scrollLeft||e.offsetLeft-T.offsetLeft+e.offsetWidth>T.scrollLeft+T.clientWidth)T.scrollLeft=e.offsetLeft-T.offsetLeft-20;
 const t=BANG.filter(b=>SO(b.ten)).reduce((a,b)=>a+b.n,0);$('dem3').hidden=!t;$('dem3').textContent=t;veTo();if(nhay){$('to').classList.remove('nhay');void $('to').offsetWidth;$('to').classList.add('nhay')}}
function veTo(){const b=BANG[tab],s=b.s,hd=tieuDe(s),chi=$('chi').checked,w=[],dg=dsDoi(b);for(let c=1;c<=s.max;c++)w.push(Math.round(Math.min(s.cols[c]??9,48)*7.4)+6);
 $('tom').hidden=NOIBO.test(b.ten);$('tom').innerHTML=dg.length?dg.slice(0,6).map(d=>'<li class="ct">'+dongDoi(d)+'</li>').join('')+`<li class="mo">${dg.length} chỗ đổi trong sheet này, tô vàng bên dưới</li>`:`<li class="mo">${$('vs').value==='1'?(cua(dang())?'Lựa chọn này không đổi sheet đang xem.':'Chọn một cách xử lý, chỗ đổi sẽ tô vàng ở đây.'):'Chưa có quyết định nào làm đổi sheet này.'}</li>`;
 if(innerWidth<900&&hd&&SO(b.ten)&&w[1]>170)w[1]=170;const lien={};ds.forEach((x,i)=>{if(!cua(x))x.ids.forEach(id=>{const k=id.split('|').slice(2).join('|').replace(/^[^-]*-/,'').trim();if(k.length>5)lien[k.toLowerCase().slice(0,28)]=i})});
 let bo=0;const D=[],day=()=>{if(bo){D.push(`<tr class="nho"><td colspan="${s.max}">${bo} dòng không đổi</td></tr>`);bo=0}};
 b.r.forEach(r=>{if(chi&&!r.d&&!r.moi&&!r.bo&&r.h!==hd){bo++;return}day();let t='',c=1;for(const e of r.h.o){if(e.c<c)continue;while(c<e.c){t+='<td></td>';c++}if(e.c>s.max)break;const cs=e.g?Math.min(e.g[1],s.max-e.c+1):1,cu=r.d&&r.d[e.c],v=E(GTb(e)),li=e.c===2&&SO(b.ten)?lien[e.t.toLowerCase().slice(0,28)]:undefined;
  t+=`<td class="${e.k?'k':''}${e.c===1?' a':''}${e.c===2&&cs===1&&hd&&SO(b.ten)&&e.k?' ten':''}${cu?' d':''}" colspan="${cs}" style="text-align:${e.h==='center'?'center':e.n!==null||e.h==='right'?'right':'left'};${e.b?'font-weight:700;':''}${e.i?'font-style:italic':''}">${cu&&GTb(cu).length<60?`<del>${E(GTb(cu))||'(trống)'}</del>`:''}${li!==undefined?`<button class="co" data-f="${li}" title="Còn phát hiện chưa quyết ở dòng này">${v}</button>`:v}</td>`;c=e.c+cs}
  D.push(`<tr class="${r.h===hd?'hd':r.moi?'moi':r.bo?'bo':''}">${t}</tr>`)});day();
 const W0=w.reduce((a,b)=>a+b,0),C=$('cuon'),z=Math.max(innerWidth<900?.88:.74,Math.min(1.05,(C.clientWidth-3)/W0));C.innerHTML=`<table style="width:${W0}px;zoom:${z}"><colgroup>${w.map(x=>`<col style="width:${x}px">`).join('')}</colgroup>${D.join('')}</table>`;
 const o=C.querySelector('td.d');if(o&&C.clientWidth){const a=o.getBoundingClientRect(),k=C.getBoundingClientRect(),q=C.querySelector('td.ten')?.getBoundingClientRect().width||0;if(innerWidth<900)C.scrollLeft+=a.left-k.left-q;else if(a.right>k.right)C.scrollLeft+=a.right-k.right+120}}

// ---- tính lại
const bao=e=>{$('nhan')&&($('nhan').textContent='Chưa tính được bản nháp: '+e.message)};
async function tinhLai(kieu){const l=++luot,x=dang();$('ban').classList.add('cu');const con=()=>l===luot&&$('ban');
 try{const a=await tinh(Q()),n=await tinh($('vs').value==='1'&&x?boCua(x):[]);if(!con())return;cur=a;nen=n;
 const moiDs=muc(a.findings),gs=new Set(moiDs.map(z=>z.g)),cu=new Set(ds.map(z=>z.g)),them=moiDs.filter(z=>!cu.has(z.g)),het=ds.filter(z=>!cua(z)&&!gs.has(z.g));
 them.forEach(z=>z.moiSinh=!KQ0.findings.some(f=>f.finding_id===z.ids[0]));
 if(them.length||het.length){ds=NHOM.flatMap(g=>{const t=ds.filter(z=>z.nh===g[0]&&!het.includes(z)),v=t.indexOf(x)+1||t.length;t.splice(v,0,...them.filter(z=>z.nh===g[0]));return t});mo=Math.max(0,ds.findIndex(z=>z.g===x.g))}
 if(kieu==='chon'&&(them.length||het.length)&&$('sinh'))$('sinh').innerHTML=`<p class="sinh">${them.length?'Lựa chọn này sinh thêm: '+[...new Set(them.map(z=>z.ten))].map(E).join(', ')+' ('+them.length+').':''} ${het.length?'Không còn: '+het.map(z=>E(z.ten)).join(', ')+'.':''}</p>`;
 BANG=soBang(nen,cur);veDS();veTong();veVT();if(kieu==='chon'&&BANG[tab]&&!BANG[tab].n){const i=BANG.findIndex(b=>b.n&&SO(b.ten));if(i>=0)tab=i}vePL(kieu==='chon');$('hoan').disabled=!lich.length;
 if(xemXong)return;const g0=await tinh(boCua(x));for(const v of ['cn','bq','193']){if(!$('td-'+v))continue;const k=await tinh([...Q(x.g),lam(x,v)]);if(!con())return;if($('td-'+v))$('td-'+v).innerHTML=tacDong(g0,k)}
 if($('td-yk')&&cua(x)?.v==='yk')$('td-yk').innerHTML=tacDong(g0,a)}
 catch(e){if(con())bao(e)}finally{if(con())$('ban').classList.remove('cu')}}

// ---- lưu quyết định lên máy chủ, từng nhóm một, theo thứ tự
let hang=Promise.resolve();
const nhan=d=>{soan=d;const v=JSON.stringify(quyet);quyet=trai(d.quyet);tach=d.tach||{};return JSON.stringify(quyet)!==v};
// máy chủ giữ nhóm gộp mà ở đây đã tách (hoặc ngược lại): trải ra từng dòng
const trai=q=>{const o={},gs=new Set(ds?ds.map(x=>x.g):[]);Object.values(q).forEach(z=>{if(gs.has(z.g)||z.ids.length===1||!ds||!z.ids.every(i=>gs.has(i)))o[z.g]=z;else z.ids.forEach(i=>o[i]=Object.assign({},z,{g:i,ids:[i]}))});return o};
function luu(g,q){const x=ds.find(z=>z.g===g),cu=soan.quyet[g];hang=hang.then(async()=>{try{const d=await api('ho-so/quyet',{id:DID,g,quyet:q,tach,luc_cu:(soan.quyet[g]||{}).luc||0,tieu_de:x?x.ten:''});soan=d;if(d.quyet[g]&&quyet[g]&&q&&quyet[g].y===q.y&&quyet[g].v===q.v){quyet[g]=d.quyet[g]}if($('n-tt'))$('n-tt').textContent='Đã lưu.'}
 catch(e){tin(e.message,8000);if(e.ma===409||e.ma===400)await dongBo(true)}});return hang}
async function dongBo(ep){if(!$('ban')||(!ep&&(document.hidden||document.activeElement?.closest?.('#nhap,#gc'))))return;try{const d=await api('ho-so/soan?id='+encodeURIComponent(DID));if(!$('ban')||(!ep&&d.so===soan.so))return;const cu=soan.quyet,ai=Object.values(d.quyet).filter(z=>z.ten!==TTQT.toi.ten&&(!cu[z.g]||cu[z.g].luc!==z.luc)).map(z=>z.ai);const gm=JSON.stringify(soan.ghi_chu)!==JSON.stringify(d.ghi_chu);if(nhan(d)){if(ai.length)tin([...new Set(ai)].join(', ')+' vừa quyết '+ai.length+' phát hiện.');ds=muc(cur.findings);mo=Math.min(mo,ds.length-1);if(!xemXong)veThe();tinhLai()}else if(gm&&!xemXong)veGC()}catch(e){/* lần sau thử lại */}}
const ghiLich=g=>{lich.push({g,q:quyet[g]||null,tach:JSON.stringify(tach),dong:dang().g});if(lich.length>50)lich.shift()};
const pane=n=>{[1,2,3].forEach(i=>$('c'+i).classList.toggle('mo1',i===n));[...$('day').children].forEach(b=>b.setAttribute('aria-pressed',+b.dataset.c===n));if(n===3&&BANG)vePL()};
function chon(v){if(TTQT.toi.vai==='chi_xem')return;const x=dang();if(!LUA(x).some(o=>o.v===v)||cua(x)?.v===v)return;ghiLich(x.g);vuaDong=v!=='yk';const q=lam(x,v,v==='yk'?macDinh(x):null);
 if(v==='yk'){xemNhap(q);$('n-so').focus();return}
 quyet[x.g]=q;luu(x.g,q);veThe();$('lc-'+v)?.focus({preventScroll:true});tinhLai('chon')}
// ý kiến riêng chưa có nội dung: chỉ mở ô nhập, chưa tính là đã quyết
function xemNhap(q){veNhap(q.nhap);$('dauv').innerHTML='';$('n-tt').textContent='Ghi số tiền hoặc căn cứ để lưu quyết định này.'}
function moDong(i){mo=i;$('vs').value='1';veThe();veDS();pane(2);$('c2').scrollTop=0;tinhLai();$('c1').querySelector('[aria-current=true]')?.scrollIntoView({block:'nearest'})}
function tiep(){let i=ds.findIndex((z,k)=>k>mo&&!cua(z));if(i<0)i=ds.findIndex(z=>!cua(z));if(i<0){veXong();pane(2);tinhLai();return}if(i===mo)i=(mo+1)%ds.length;moDong(i)}
let hen;function nhapDoi(){if(!$('n-dong'))return;const x=dang(),q=lam(x,'yk',{dong:$('n-dong').value,loai:$('n-loai').value,so:$('n-so').value,y:$('n-y').value});if(!q.y){xemThieu();return}quyet[x.g]=q;luu(x.g,q);$('dauv').innerHTML=veDau(x,q);tinhLai('chon')}
const xemThieu=()=>{$('n-tt').textContent='Ghi số tiền hoặc căn cứ để lưu quyết định này.'};
async function nhatKy(){const h=$('hop');h.innerHTML='<h2>Nhật ký quyết định</h2><div style="overflow:auto;max-height:62vh;margin-top:12px" id="nknd"><p class="mo">Đang lấy…</p></div><div class="di"><button class="chinh" data-dong>Đóng</button></div>';h.onclick=e=>{if(e.target.dataset.dong!==undefined)h.close()};h.showModal();
 try{const l=(await api('nhat-ky?id='+encodeURIComponent(DID))).dong;$('nknd').innerHTML=l.length?'<table><tr><th>Việc<th>Người, giờ</tr>'+l.map(o=>`<tr><td>${o.viec==='ghi'?'<b>Ghi '+o.so+' dòng vào hệ thống</b>'+(o.xung_dot?', '+o.xung_dot+' dòng bị trùng người sửa':''):E(o.tieu_de||o.g)+': <b>'+E(o.sang)+'</b>'+(o.y?'<br><span class="mo">'+E(o.y)+'</span>':'')}<td>${E(o.ai)}<br><span class="mo">${GIO(o.luc)}</span></tr>`).join('')+'</table>':'<p>Chưa có quyết định nào.</p>'}catch(e){$('nknd').textContent=e.message}}
function hoiGhi(){const n=choGhi(),c=conLai(),h=$('hop');if(!n)return;h.innerHTML=`<h2>Ghi ${n} quyết định vào hệ thống?</h2><p>Các quyết định chép sang bảng Findings rồi n8n tính lại.</p><p>${c?'Còn '+c+' phát hiện chưa quyết nên phụ lục chính thức chưa xuất.':'Không còn phát hiện nào chưa quyết, nên n8n sẽ tự xuất phụ lục chính thức sau vài phút.'}</p><p class="loi" role="alert" id="gl"></p><div class="di"><button class="nut" data-dong>Chưa ghi</button><button class="chinh" id="gdy">Ghi vào hệ thống</button></div>`;h.onclick=e=>{if(e.target.dataset.dong!==undefined)h.close()};h.showModal();
 $('gdy').onclick=async()=>{const b=$('gdy');b.disabled=true;b.textContent='Đang ghi…';try{await hang;const r=await api('ho-so/ghi',{id:DID});h.close();tin('Đã ghi '+r.da_ghi+' dòng.'+(r.xung_dot.length?' '+r.xung_dot.length+' dòng vừa có người sửa trên Sheets nên giữ lại, xem rồi ghi lần nữa.':'')+(r.cho_sau?' '+r.cho_sau+' dòng chờ hệ thống tính lại, ghi sau một phút.':''),9000);lich=[];TTQT.moBan(DID,true)}catch(e){b.disabled=false;b.textContent='Ghi vào hệ thống';$('gl').textContent=e.message}}}

// ---- mở hồ sơ
const KHUNG=()=>`<div id="ban"><header id="dau"><a class="lui" href="#/ho-so" aria-label="Về danh sách hồ sơ">‹</a><div class="ten"><b id="duan"></b><small id="ai"></small></div><button id="bds">Danh sách</button><button id="hoan" disabled>Hoàn tác</button>${TTQT.toi.vai==='chi_xem'?'':'<button class="ghi nghi"></button>'}</header>${TTQT.toi.mau?'<div class="mau"><span>Hồ sơ mẫu đã đổi tên, không ghi vào hệ thống thật.</span></div>':'<div></div>'}<main id="cot"><nav class="cot" id="c1" aria-label="Danh sách phát hiện"></nav><section class="cot" id="c2" aria-label="Quyết định"><div id="the"><h2>Đang dựng bản nháp phụ lục…</h2><p class="mo">Lấy dữ liệu hồ sơ và file mẫu.</p></div></section><section class="cot" id="c3" aria-label="Bản nháp phụ lục"><div class="pt" id="tong" aria-live="polite"></div><div class="pd"><h2 id="tpl">Bản nháp phụ lục</h2><select id="vs" aria-label="Tô vàng thay đổi do"><option value="1">Tô vàng: do phát hiện đang mở</option><option value="0">Tô vàng: do mọi quyết định chưa ghi</option></select></div><div id="tabs" role="tablist" aria-label="Các sheet của phụ lục"></div><div id="to"><ul class="doi" id="tom"></ul><div class="cuon" id="cuon" tabindex="0" aria-label="Nội dung sheet"></div><div class="pd" style="margin:12px 0 0"><label><input type="checkbox" id="chi">Chỉ hiện dòng đổi</label><button class="nut" id="tai">Tải bản nháp Excel</button></div></div><p class="nhapn" id="nhan"></p></section></main><nav id="day" aria-label="Chuyển phần"><button data-c="1">Danh sách</button><button data-c="2">Quyết định</button><button data-c="3">Phụ lục<i id="dem3" hidden></i></button></nav></div>`;
TTQT.moBan=async function(did,moi){
 if(TTQT.roi)TTQT.roi();$('trang').innerHTML=KHUNG();DID=did;pane(2);$('ai').textContent=TTQT.toi.ho_ten;$('duan').textContent=did;luot++;nho.clear();BANG=null;
 giuNhip=setInterval(()=>dongBo(),20000);TTQT.roi=()=>{clearInterval(giuNhip);luot++;$('phieu')?.remove()};gan();
 try{const r=await api('ho-so/doc?id='+encodeURIComponent(did)+(moi?'&moi=1':''));if(DID!==did||!$('ban'))return;H=r.ho_so;lich=[];tab=-1;xemXong=false;ds=null;
  const ten=(H.ttda.find(x=>x.key==='ten_du_an')||{}).value||did;$('duan').textContent=ten;$('duan').title=ten;document.title=ten;
  RAW=H.raw.filter(x=>x.code!=='TONG'&&!/^t[ổo]ng/i.test(T0(x.name))).map(x=>({row_number:x.row_number,code:x.code,name:x.name}));
  tach=r.soan.tach||{};soan=r.soan;await goi({ho_so:H});KQ0=await tinh([]);if(DID!==did||!$('ban'))return;
  ds=muc(KQ0.findings);quyet=trai(soan.quyet);cur=await tinh(Q());ds=muc(cur.findings);quyet=trai(soan.quyet);nen=cur;BANG=soBang(nen,cur);
  if(!ds.length){$('the').innerHTML='<h2>Hồ sơ không có phát hiện cần quyết</h2>';veTong();vePL();return}
  mo=ds.findIndex(x=>!cua(x));if(mo<0){mo=0;veXong();tinhLai()}else{const u=ds.findIndex(x=>x.nh==='so'&&!cua(x)&&x.rule==='R12');if(u>=0&&!Object.keys(quyet).length)mo=u;veThe();tinhLai()}
 }catch(e){if($('the')){$('the').innerHTML='<h2>Chưa mở được hồ sơ</h2><p>'+E(e.message)+'</p><div class="di"><button class="chinh" id="mlai">Thử lại</button></div>';$('mlai').onclick=()=>TTQT.moBan(did,true)}}};
function gan(){
 $('ban').addEventListener('click',e=>{if(e.target.classList.contains('nghi'))hoiGhi()});
 $('c1').onclick=e=>{const id=e.target.id;if(id==='nk2')nhatKy();if(id==='inp')phieu();if(id==='lai2')TTQT.moBan(DID,true);const b=e.target.closest('[data-i]');if(b)moDong(+b.dataset.i)};
 $('the').addEventListener('change',e=>{if(e.target.name==='lc')chon(e.target.value);else if(/^n-(dong|loai)$/.test(e.target.id))nhapDoi()});
 $('the').addEventListener('input',e=>{if(e.target.id==='n-so'){const s=e.target.value.replace(/\D/g,'').slice(0,15);e.target.value=s?F(s):''}if(/^n-(so|y)$/.test(e.target.id)){clearTimeout(hen);hen=setTimeout(nhapDoi,600)}});
 $('the').addEventListener('click',e=>{const id=e.target.id;if(id==='lui')moDong(mo-1);if(id==='tiep'){if(hen){clearTimeout(hen);hen=0;if($('nhap'))nhapDoi()}tiep()}if(id==='xemlai')moDong(0);if(id==='inp2')phieu();if(id==='gcg'){const x=dang(),t=$('gcn').value.trim();if(!t)return;const b=$('gcg');b.disabled=true;hang=hang.then(()=>api('ho-so/ghi-chu',{id:DID,phat_hien:x.ids[0],noi:t})).then(d=>{soan=d;$('gcn').value='';veGC()}).catch(e=>{b.disabled=false;tin(e.message)})}
  if(id==='boc'){const x=dang();ghiLich(x.g);if(goc(x)){quyet[x.g]=lamMoi(x);luu(x.g,quyet[x.g])}else{delete quyet[x.g];luu(x.g,null)}veThe();tinhLai()}
  if(id==='tachra'){const x=dang();ghiLich(x.g);tach=Object.assign({},tach,{[x.ten]:1});const q=quyet[x.g];delete quyet[x.g];const l=muc(x.dong);ds.splice(mo,1,...l);luu(x.g,null);if(q)l.forEach(z=>{quyet[z.g]=Object.assign({},q,{g:z.g,ids:z.ids,dong:z.dong.map(gonDong)});luu(z.g,quyet[z.g])});veThe();tinhLai()}});
 $('hoan').onclick=()=>{const s=lich.pop();if(!s)return;const t=JSON.parse(s.tach),doiTach=JSON.stringify(t)!==JSON.stringify(tach);tach=t;if(doiTach)Object.keys(quyet).forEach(g=>{if(quyet[g].ids.length===1&&!ds.some(x=>x.g===s.g)&&s.g.startsWith('==')){const x=ds.find(z=>z.g===g);if(x&&'=='+x.ten===s.g){delete quyet[g];luu(g,null)}}});if(s.q)quyet[s.g]=s.q;else delete quyet[s.g];luu(s.g,s.q);ds=muc(cur.findings);mo=Math.max(0,ds.findIndex(z=>z.g===s.dong));veThe();pane(2);tinhLai()};
 $('tabs').onclick=e=>{const b=e.target.closest('button');if(b){tab=+b.dataset.i;vePL()}};
 $('vs').onchange=()=>tinhLai();$('chi').onchange=()=>{if(BANG&&!cur.loi)veTo()};$('cuon').onclick=e=>{const f=e.target.dataset.f;if(f!==undefined)moDong(+f)};
 $('day').onclick=e=>{const b=e.target.closest('button');if(b)pane(+b.dataset.c)};$('bds').onclick=()=>pane($('c1').classList.contains('mo1')?2:1);
 $('tai').onclick=async()=>{const b=$('tai');b.disabled=true;try{const k=await goi({quyet:Q(),file:true});if(!k.file)throw Error(k.loi||'Chưa dựng được file.');taiVe(new Blob([k.file],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),'NHAP_PhuLuc_'+DID.replace(/[^\w.-]+/g,'_')+'.xlsx')}catch(e){tin(e.message)}b.disabled=false};
}
let rs;addEventListener('resize',()=>{clearTimeout(rs);rs=setTimeout(()=>{if($('ban')&&BANG&&BANG.length&&!cur.loi)veTo()},150)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)dongBo()});
addEventListener('keydown',e=>{if(!$('lc')||$('hop').open||e.ctrlKey||e.metaKey||e.altKey||/^(TEXTAREA|SELECT)$/.test(e.target.tagName)||e.target.id==='n-so')return;
 if(/^[123]$/.test(e.key)){const o=LUA(dang())[e.key-1];if(o){e.preventDefault();$('lc-'+o.v).checked=true;chon(o.v)}}else if(e.key==='ArrowRight'){e.preventDefault();tiep()}else if(e.key==='ArrowLeft'&&mo){e.preventDefault();moDong(mo-1)}});
}
