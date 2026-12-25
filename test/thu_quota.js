// Không gọi Gemini. Chạy Code node với dữ liệu giả và kiểm tra đường vào khóa trả phí.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'../workflows');
let checked=0, gates=0;
for (const file of fs.readdirSync(root).filter(f=>f.endsWith('.json'))) {
  const w=require(path.join(root,file));
  const node=name=>w.nodes.find(n=>n.name===name);
  for (const n of w.nodes) {
    if (/^Kiem_Free/.test(n.name)) {
      const code=new Function('$','$input','$runIndex',n.parameters.jsCode);
      const item={json:{dossier_id:'TEST-A'},binary:{data:'TEST'}};
      const input=error=>{
        const response={json:{error}};
        const out=code(()=>({item,first:()=>item,last:()=>item}),{item:response,first:()=>response},1);
        return (Array.isArray(out)?out[0]:out).json;
      };
      assert.equal(input('429 retry in 180s')._cho_giay,180);
      assert.equal(input('429 RequestsPerDay')._free_kq,'cho');
      assert.throws(()=>input('403 permission denied'),/kiểm tra khóa/);
      checked++;
    }
    if(!Object.values(n.credentials||{}).some(v=>v.name==='Gemini_TTQT')) continue;
    const before=Object.keys(w.connections).filter(s=>w.connections[s].main.flat().some(e=>e.node===n.name));
    assert.equal(before.length,1);
    assert.ok(!n.retryOnFail);
    assert.match(before[0],/^Free_Loi_Duyet_/);
    const suffix=before[0].slice('Free_Loi_Duyet_'.length);
    const code=new Function('$','$input','$execution','$runIndex','$itemIndex',node('Lay_Lai_'+suffix).parameters.jsCode);
    const task='100:'+suffix+':0:0';
    for(const [json,expected] of [[{},false],[{paid:true,tac_vu:'wrong'},false],[{paid:true,tac_vu:task},true]]) {
      const result=code(()=>({item:{json:{_cho_giay:70},binary:{data:'TEST'}}}),{item:{json}},{id:'100'},0,0);
      assert.equal(result.json._da_duyet,expected);
      assert.equal(result.binary.data,'TEST');
    }
    gates++;
  }
}
assert.equal(checked,11);assert.equal(gates,11);
console.log('Đạt 11 nhánh chờ và 11 cổng kiểm soát trả phí theo hồ sơ');
const r=require('../workflows/WF-R_Ra_Soat_Y_Kien.json');
for(const suffix of ['Doc','Text']){
  const js=r.nodes.find(n=>n.name==='Xac_Minh_Sau_Cho_'+suffix).parameters.jsCode;
  const job={dossier_id:'TEST-1',finding_id:'F1',y_kien_cv:'giữ'};
  const before={json:job},after={json:{...job}},wait={json:{},binary:{data:'TEST'}};
  const run=()=>new Function('$','$input',js)(k=>({all:()=>[k.includes('Sau_Cho')?after:before],last:()=>k.startsWith('Cho_Free')?wait:before}),{all:()=>[before]});
  assert.equal(run()[0].binary.data,'TEST');
  after.json.y_kien_cv='đã thay đổi';
  assert.throws(run,/dữ liệu thay đổi/);
}
