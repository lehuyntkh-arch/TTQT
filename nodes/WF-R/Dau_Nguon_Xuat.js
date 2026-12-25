// Một lần đọc Sheets cho các tab dùng chung với WF-C. Chỉ tính dấu của hồ sơ đủ điều kiện.
const tabs = ["Thong_Tin_Du_An", "Raw_Chi_Phi_CDT", "Nguon_Von", "Von_Theo_Nam", "Raw_Phap_Ly", "Raw_Hop_Dong", "Locked_Numbers", "Nghiem_Thu"];
const ranges = $input.first().json.valueRanges;
if (!Array.isArray(ranges) || ranges.length!==tabs.length) throw Error('Chưa đọc đủ nguồn xuất');
const ready = $('Kiem_Xuat').all().map(i=>i.json);
const states = new Map(ready.map(k=>[k.dossier_id,[5381,52711,0]]));
function feed(s,v) {
  const text = JSON.stringify(v);
  for (let i=0;i<text.length;i++) {
    const ch=text.charCodeAt(i);
    s[0]=(Math.imul(s[0],33)+ch)>>>0;
    s[1]=(Math.imul(s[1],65599)+ch)>>>0;
  }
  s[2]++;
}
for(const [i,range] of ranges.entries()) {
  const [header,...rows]=range.values || [];
  const col=header?.indexOf('dossier_id') ?? -1;
  if(col<0 || range.range.split('!')[0].replace(/'/g,'')!==tabs[i]) throw Error('Thiếu cột dossier_id hoặc sai tab '+tabs[i]);
  for(const s of states.values()) feed(s,[tabs[i],header]);
  for(const row of rows) {
    const s=states.get(String(row[col] ?? '').trim());
    if (s) feed(s,row);
  }
}
return ready.map(k=>({json:{...k,dau_findings:'v2:'+k.dau_findings+':'+states.get(k.dossier_id).join('-')}}));
