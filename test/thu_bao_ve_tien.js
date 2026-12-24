const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
function node(name, data, input) {
  const items = a => a.map(json => ({json}));
  const wrap = a => ({first:()=>items(a)[0],last:()=>items(a).at(-1),all:()=>items(a)});
  return new Function('$','$input',fs.readFileSync(path.join(__dirname,'../nodes',name+'.js'),'utf8'))(
    k=>wrap(data[k]||[]),wrap(input||[]))[0].json;
}
const did='TEST-A', a=did+'|R12|I', b=did+'|R12|II';
const job={dossier_id:did,finding_id:did+'|R09|I',y_kien_cv:'TEST',km:{I:{rn:3},II:{rn:4}},khoa_tt:['da_giai_ngan_vnd']};
function ai(values, extra={},tt=[]) {
  const text=JSON.stringify({ket_luan:'dung',cap_nhat_so:values.map((gia_tri_vnd,i)=>({id:i?'II':'I',truong:'tham_tra',gia_tri_vnd})),cap_nhat_thong_tin:tt});
  return node('WF-R/Doc_Tra_Loi',{Chon_File:[{...job,...extra}]},[{content:{parts:[{text}]}}]);
}
for(const v of [null,1.5,'1.5','1,23','1e3',-1,2**53,'',true,'1.200,000']) {
  const r=ai([v,10]);
  assert.deepEqual(r._raw,[],String(v)); assert.equal(r._ok,false);
}
for(const v of [0,42,'120.000','120,000','120 000']) assert.equal(ai([v])._raw[0].verified_settlement_vnd,typeof v==='number'?v:120000);
assert.equal(ai([],{},[{khoa:'da_giai_ngan_vnd',gia_tri:null}])._ok,false);
const dong=[a,b,did+'|R09|III'].map(finding_id=>({finding_id,cu_status:'Mới',status:'Chấp nhận'}));
function ghi(ds,conflict) {
  return node('WF-W/So_Truoc_Ghi',{Webhook_Giao_Dien:[{body:{dong:ds}}],Kiem_Khoa:[{dossier_id:did}],
    Ghi_Doc_Findings:dong.map(r=>({...r,dossier_id:did,status:r.finding_id===conflict?'Bỏ qua':'Mới'}))});
}
assert.deepEqual(ghi(dong,b).ghi.map(r=>r.finding_id),[dong[2].finding_id]);
assert.equal(ghi(dong.slice(0,1)).co_ghi,false);
assert.equal(ghi(dong).ghi.length,3);
console.log('Đạt kiểm tra số tiền, lỗi cùng nhóm và xung đột R12');
const group={finding_id:a,y_kien_cv:'XD 880 đồng, TB 120 đồng',r12:[['I','II']],km:{I:{rn:3,ten:'XD',gt:1000},II:{rn:4,ten:'TB',gt:0}}};
assert.match(ai([880],group).ai_ra_soat,/TB: 120 đồng/);
assert.deepEqual(ai([880],group)._raw,[]);
assert.equal(ai([880,120],group)._raw.length,2);
assert.equal(ai([880,120],{...group,y_kien_cv:'XD 880 đồng'})._raw.length,0);
assert.equal(ai([880,110],group)._raw.length,0);
const raw=[{code:'I',name:'XD',cdt_settlement_vnd:1000,verified_settlement_vnd:880},{code:'II',name:'TB',cdt_settlement_vnd:0}].map(r=>({...r,dossier_id:did,ref_id:'CP-TEST'}));
const context={Form_Ma_Ho_So:[{dossier_id:did}],Doc_Raw_CP_Tho:raw,Doc_Thong_Tin_Du_An:[{dossier_id:did,key:'phan_bo_json',value:JSON.stringify({cc:[{dong_xd:['|I|XD'],dong_tb:['|II|TB']}]})}]};
assert.throws(()=>node('WF-C/Doc_Raw_Chi_Phi_CDT',context),/R12.*-120/);
raw[1].verified_settlement_vnd=120;
assert.equal(node('WF-C/Doc_Raw_Chi_Phi_CDT',context).code,'I');
