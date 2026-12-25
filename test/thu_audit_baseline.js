// Ca hồi quy B3 chạy trong npm run kiem.
// Chỉ dữ liệu TEST tự dựng; không kết nối n8n, Sheets, Drive.
const fs = require('node:fs'), path = require('node:path');
const read = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const now = Date.parse('2026-12-24T08:00:00Z');
class FixedDate extends Date { static now() { return now; } }
const wrap = x => ({json:x});
function run(code, nodes, input = []) {
  return new Function('$', '$input', 'Date', code)(
    n => ({first: () => wrap((nodes[n] || [{}])[0]), all: () => (nodes[n] || []).map(wrap)}),
    {first: () => wrap(input[0]), all: () => input.map(wrap)}, FixedDate).map(x => x.json);
}
let fail = 0;
function check(ok, msg) { console.log((ok ? 'OK ' : 'FAIL ') + msg); if (!ok) fail++; }
const ghiKT = JSON.parse(read('workflows/WF-C1_Xuat_Phu_Luc.json')).nodes.find(n=>n.name==='Ghi_KT').parameters;
const traKT = id => run(read('nodes/WF-C1/Ket_KT.js'), {Ket_Qua:[{dossier_id:'TEST-A',file_id:id,file_phu_luc:'PhuLuc_TEST.xlsx [TEST-cu]',ghi_chu:'TEST'}]},[{tom_tat:'OK'}]);
check(ghiKT.operation==='update' && ghiKT.columns.matchingColumns.join()==='file_phu_luc' &&
  traKT('TEST-cu')[0].file_phu_luc==='PhuLuc_TEST.xlsx [TEST-cu]' && !traKT('TEST-moi').length && !traKT('').length,
  'WF-C1 kết quả AI chỉ cập nhật tệp đã rà, không thêm dòng sau dọn');
const gate = read('nodes/WF-R/Kiem_Xuat.js'), queue = read('nodes/WF-R/Quyet_Xuat.js');
const finding = d => ({finding_id:d+'|R09|x', dossier_id:d, status:'Chấp nhận', message:'TEST'});
const choXuat = (status, versions=['v1-ab-c','v1-ab-c']) => run(gate, {
  Lay_Gio_File:[{modifiedTime:new Date(now-360000).toISOString()}],
  Doc_Findings_Nhanh:status.map((s,i)=>({...finding('TEST-A'),status:s,
    finding_id:'TEST-A|R09|bang-chi-phi|'+versions[i]+'|'+i}))
}).length;
check(!choXuat(['Bỏ qua','Bỏ qua']) && !choXuat(['Chấp nhận','Chấp nhận']), 'R09 không xếp hàng khi chọn sai số nguồn');
check(choXuat(['Chấp nhận','Bỏ qua'])===1 && !choXuat(['Chấp nhận','Bỏ qua'],['v1-ab-c','v1-de-f']), 'R09 chỉ xếp hàng cùng phiên bản');
const passed = run(gate, {Lay_Gio_File:[{modifiedTime:new Date(now-360000).toISOString()}], Doc_Findings_Nhanh:[finding('TEST-A'),finding('TEST-B')]});
const tabs=['Thong_Tin_Du_An','Raw_Chi_Phi_CDT','Nguon_Von','Von_Theo_Nam','Raw_Phap_Ly','Raw_Hop_Dong','Locked_Numbers','Nghiem_Thu'];
function stamp(amount) {
  const valueRanges=tabs.map(t=>({range:t+'!A1:C99',values:[['dossier_id','value'],['TEST-A',t==='Raw_Chi_Phi_CDT'?amount:1],['TEST-B',2]]}));
  return run(read('nodes/WF-R/Dau_Nguon_Xuat.js'),{Kiem_Xuat:passed},[{valueRanges}]);
}
const candidates=stamp(1000);
const select=(list,history)=>run(queue,{Dau_Nguon_Xuat:list},history);
const old={dossier_id:'TEST-A',trang_thai:'xong',dau_findings:'old'};
check(select(candidates,[old])[0]?.dossier_id==='TEST-B','Hồ sơ cũ không cản hồ sơ mới');
check(!select(candidates.slice(0,1),[{...old,dau_findings:''}]).length,'Xuất tay thiếu dấu cũng chờ duyệt');
check(select(candidates,[{...old,ghi_chu:'XAC_NHAN_XUAT_LAI TEST-A'}])[0]?.dossier_id==='TEST-A','Đúng mã mới nhận xác nhận');
const history=candidates.map(x=>({...x,trang_thai:'xong'}));
check(!select(candidates,history).length,'Không xuất lại cùng dấu');
check(select(stamp(900),history)[0]?.dossier_id==='TEST-A' && stamp(900)[1].dau_findings===candidates[1].dau_findings,'Chỉ xuất lại hồ sơ đổi Raw');
check(candidates.some(x=>x.dossier_id==='TEST-B'), 'Hàng đợi không loại hồ sơ thứ hai trước khi xét lịch sử xuất');
const first = candidates.find(x=>x.dossier_id==='TEST-A');
if (first) {
  const fresh = run(queue,{Dau_Nguon_Xuat:candidates});
  check(fresh.length===1 && fresh[0].dossier_id==="TEST-A", "Mỗi lượt chỉ chọn một hồ sơ theo thứ tự");
  for (const trang_thai of ["loi","dang_xuat"]) {
    const next = run(queue,{Dau_Nguon_Xuat:candidates},[{...first,trang_thai,luc_goi:new Date(now).toISOString(),so_lan:1}]);
    check(next.length===1 && next[0].dossier_id==="TEST-B", "Bỏ qua hồ sơ " + trang_thai);
  }
  const picked = run(queue,{Dau_Nguon_Xuat:candidates},[{...first,trang_thai:'xong',so_lan:1}]);
  check(picked.some(x=>x.dossier_id==='TEST-B'), 'Hồ sơ đầu đã xuất không chặn hồ sơ đủ điều kiện phía sau');
}
const did='TEST-THU';
const dong=(code,name,amount,row_number)=>({dossier_id:did,ref_id:'CP-THU001',code,parent_code:'',name,cdt_settlement_vnd:amount,approved_budget_vnd:amount,tmdt_vnd:amount,verified_settlement_vnd:'',paid_amount_vnd:'',is_summary_group:'FALSE',row_number});
const raw=[dong('TONG','Tổng số',1050000000,2),dong('I','Chi phí xây dựng',1000000000,3),dong('II','Chi phí thiết bị',0,4),dong('III','Chi phí quản lý dự án',50000000,5)];
const pb={rows:{'|I|Chi phí xây dựng':{gt:1000000000,tt:1000000000},'|II|Chi phí thiết bị':{gt:120000000,tt:0},'|III|Chi phí quản lý dự án':{gt:50000000,tt:50000000}},canh_bao:[],cc:[{goi:'XL-THU',ten:'Thi công xây dựng và lắp đặt thiết bị',hop_dong:'HD-THU',xd:880000000,tb:120000000,dong_xd:['|I|Chi phí xây dựng'],dong_tb:['|II|Chi phí thiết bị']}]};
const data={Form_Ma_Ho_So:[{dossier_id:did}],Doc_Thong_Tin_Du_An:[{dossier_id:did,key:'phan_bo_json',value:JSON.stringify(pb)}],Doc_Raw_Chi_Phi_CDT:raw,Doc_Nguon_Von:[],Doc_Von_Theo_Nam:[],Doc_Findings_Cu:[{dossier_id:did,finding_id:did+'|R12|I-Chi phí xây dựng',rule_id:'R12',status:'Chấp nhận'},{dossier_id:did,finding_id:did+'|R12|II-Chi phí thiết bị',rule_id:'R12',status:'Mới'}]};
try {
  const out=run(read('nodes/WF-B/Chay_Quy_Tac.js'),data);
  check(!out.some(x=>x._dich==='raw'&&[3,4].includes(x.row_number)&&x.verified_settlement_vnd!==undefined),'R12 quyết lẻ không ghi số thẩm tra một phía');
  check(out.find(x=>x.key==='verified_total')?.value_vnd===1050000000,'R12 quyết lẻ không làm đổi tổng thẩm tra');
} catch(e) {
  check(/R12/.test(String(e.message)),'R12 bị chặn rõ lý do trước khi ghi');
}
console.log('Baseline: '+fail+' ca chưa đạt'); process.exitCode=fail?1:0;
