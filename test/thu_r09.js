const assert = require('node:assert/strict');
const fs = require('node:fs');
const did = 'TEST-R09';
const raw = ['A','B'].flatMap((ref_id,i) =>
  ['Xây dựng','Thiết bị','Khác','Tổng'].map((name,j) => ({
    dossier_id:did, ref_id, name, code:['XD','TB','K','TONG'][j],
    cdt_settlement_vnd:[8000+i*20,1000-i*20,1000,10000][j]*1e6
  })));
function run(file, data) {
  data.Form_Ma_Ho_So = [{dossier_id:did}];
  return new Function('$','$input',fs.readFileSync(__dirname+'/../nodes/'+file+'.js','utf8'))(name=>{
    const all = () => (data[name]||[]).map(json=>({json}));
    return {all,first:()=>all()[0]};
  },{all:()=>[]}).map(i=>i.json);
}
const check = (rows,old=[]) => run('WF-B/Chay_Quy_Tac',{Doc_Raw_Chi_Phi_CDT:rows,Doc_Findings_Cu:old})
  .filter(f=>f.finding_id?.includes('|bang-chi-phi|'));
const findings = check(raw);
assert.equal(findings.length,2);
for (const f of findings) {
  assert.equal(f.severity,'Cao');
  for (const t of ['Xây dựng','Thiết bị','8.020.000.000','980.000.000']) assert.ok(f.message.includes(t));
}
const same = raw.map((r,i)=>({...r,cdt_settlement_vnd:raw[i%4].cdt_settlement_vnd})).reverse();
assert.ok(check(same).every(f=>!f.message.includes('Mâu thuẫn')));
function report(ref) {
  return run('WF-C/Doc_Raw_Chi_Phi_CDT',{Doc_Raw_CP_Tho:raw,Doc_Findings_Tho:findings,
    Doc_Locked_Numbers:ref?[{dossier_id:did,key:'cdt_total',source_refs:'Raw_Chi_Phi_CDT '+ref}]:[]});
}
assert.throws(()=>report('A'),/Mâu thuẫn/);
findings.forEach(f=>f.status='Chấp nhận');
assert.throws(()=>report('A'),/MỘT/);
findings.find(f=>f.evidence_refs==='A').status='Bỏ qua';
assert.throws(()=>report(),/thiếu nguồn/);
assert.throws(()=>report('A'),/Locked_Numbers/);
assert.deepEqual(report('B'),raw.slice(4));
const children = raw.concat(['A','B'].flatMap(ref_id=>[1,2].map(n=>({
  dossier_id:did,ref_id,parent_code:'XD',code:'01',name:'Hạng mục con',
  cdt_settlement_vnd:ref_id==='A'?n*100:150
}))));
assert.match(check(children)[0].message,/Hạng mục con/);
assert.equal(check(raw.slice(0,4)).length,0);
assert.equal(check(raw,findings).find(f=>f.evidence_refs==='B').status,'Chấp nhận');
console.log('R09 đạt kiểm tra lệch khoản mục và xác nhận nguồn');
