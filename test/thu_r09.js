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
assert.equal(check(same).length,0);
function report(ref, rows=raw, decisions=findings) {
  return run('WF-C/Doc_Raw_Chi_Phi_CDT',{Doc_Raw_CP_Tho:rows,Doc_Findings_Tho:decisions,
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
assert.deepEqual(report('A',same,[]).map(r=>r.ref_id),['A','A','A','A']);
assert.ok(check(raw.slice().reverse(),findings).some(f=>f.status==='Chấp nhận'));
for (const i of [0,4]) {
  const changed=structuredClone(raw);
  changed[i].cdt_settlement_vnd+=100;
  changed[i+1].cdt_settlement_vnd-=100;
  assert.throws(()=>report('B',changed),/xác nhận lại/);
  const out=run('WF-B/Chay_Quy_Tac',{Doc_Raw_Chi_Phi_CDT:changed,Doc_Findings_Cu:findings});
  const history=out.filter(x=>x._dich==='lich_su');
  assert.equal(history.length,1);
  assert.equal(out[0]._dich,"lich_su");
  assert.ok(history[0].ghi_chu.includes(findings[0].finding_id));
  assert.match(history[0].ghi_chu,/Chấp nhận/);
  const current=check(changed,findings);
  assert.equal(current.length,2);
  assert.ok(current.every(f=>f.status==='Mới' && !findings.some(o=>o.finding_id===f.finding_id)));
  current.forEach(f=>f.status=f.evidence_refs==='B'?'Chấp nhận':'Bỏ qua');
  assert.deepEqual(report('B',changed,current),changed.slice(4));
  assert.ok(!run('WF-B/Chay_Quy_Tac',{Doc_Raw_Chi_Phi_CDT:changed,Doc_Findings_Cu:current}).some(x=>x._dich==='lich_su'));
}
const legacy=findings.map(f=>({...f,finding_id:did+'|R09|bang-chi-phi|'+f.evidence_refs}));
assert.throws(()=>report('B',raw,legacy),/xác nhận lại/);
assert.ok(check(raw,legacy).every(f=>f.status==='Mới'));
// Khi có lịch sử, không cho nhánh Findings đi thẳng đến xóa.
const wf=require('../workflows/WF-B_Quy_Tac_Doi_Chieu.json');
const node=name=>wf.nodes.find(n=>n.name===name);
const rules=node('Phan_Loai_Ghi').parameters.rules.values;
const expr=rules[0].conditions.conditions[0].leftValue.slice(3,-2);
const route=first=>new Function('$','$json','return '+expr)(()=>({first:()=>({json:{_dich:first}})}),{_dich:'finding'});
assert.equal(route('finding'),'finding');
assert.equal(route('lich_su'),'');
assert.equal(wf.connections.Phan_Loai_Ghi.main[rules.findIndex(r=>r.outputKey==='lich_su')][0].node,'Luu_Lich_Su_R09');
assert.equal(wf.connections.Luu_Lich_Su_R09.main[0][0].node,'Xoa_FD_Tinh');
assert.equal(node('Luu_Lich_Su_R09').onError,undefined);
assert.equal(node('Luu_Lich_Su_R09').retryOnFail,false);
console.log('R09 đạt kiểm tra phiên bản, lịch sử, nguồn trùng và xác nhận lại');
