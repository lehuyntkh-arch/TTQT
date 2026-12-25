'use strict';
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const XLSX = require('xlsx'), Zip = require('pizzip');
const hoc = require('../scripts/hoc_ket_qua');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'thu-hoc-'));
const tep = f => path.join(dir, f);
const an = 'thu@example.invalid AIza' + 'abcxyz'.repeat(6) +
  ' Bearer matkhau token=daykin https://example.invalid/duongdan';
const cot = ['Loại','File hệ thống tạo','File chuyên viên chốt','Vị trí','Bản hệ thống',
  'Bản chuyên viên','Kiểu','Ghi chú','Nguồn sai','Bản gốc trước AI sửa'];
function tao(i) {
  const ma = 'TEST-' + i, wb = XLSX.utils.book_new();
  const them = (ten, a) => XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(a), ten);
  them('Thong_Tin', [['Mục','Giá trị'],['Mã hồ sơ',ma],['Tổng số ô/đoạn',20]]);
  const ds = [cot, ['PL','','','PL01!C'+i,'Tổng '+ma+' '+i+'.000', 'Tổng 200','sửa số','','wf_c','']];
  if (i < 3) ds.push(
    ['BC','','','P1',an,'Đổi','sửa chữ','','sw_kt_sua_lo',an],
    ['QD','','','P2','[ĐIỀN TAY]','Đã nhập','sửa chữ','','dien_cho_trong'],
    ['QD','','','','','','pdf_da_ky','','pdf_da_ky'],
    ['PL','','','PL02!B1','','Dòng mới','thêm (dòng)','','wf_c']);
  if (i !== 1) for (const r of ds.slice(1)) {
    r[0] = { PL: 'Phụ lục', BC: 'Báo cáo', QD: 'Quyết định' }[r[0]];
  }
  them('Doi_Chieu', i === 3 ? ds.map(r => r.slice(0,8)) : ds);
  them('Loi_Gap', [['a']]);
  them('Phat_Hien', [['b']]);
  if (i < 3) them('Truy_Vet', [['Phần','Khóa','Giá trị'],['META','ngay_xuat_ht','PL:20261205-0900'],
    ...['Đã sửa','Bỏ qua','Đã sửa'].map((ket_qua,j) =>
      ['AI_SUA','BC|P'+j+'|v1',JSON.stringify({ket_qua, token:'matjson', cu:an})])]);
  XLSX.writeFile(wb, tep('DoiChieu_'+i+'.xlsx'));
}
function cli(...args) {
  const out = tep('ketqua/bc.json');
  const stdout = execFileSync(process.execPath, [require.resolve('../scripts/hoc_ket_qua'),
    ...args, '--out', out], {encoding:'utf8'});
  const json = fs.readFileSync(out,'utf8');
  assert.doesNotMatch(stdout + json, /example\.invalid|abcxyz|matkhau|daykin|matjson|duongdan/);
  assert.ok(stdout.trimEnd().split('\n').length <= 40);
  return JSON.parse(json);
}
function word(t) {
  const z = new Zip();
  z.file('[Content_Types].xml','<Types/>');
  z.file('word/document.xml','<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>'+t+'</w:t></w:r></w:p></w:body></w:document>');
  return z.generate({type:'nodebuffer'});
}
try {
  [1,2,3].forEach(tao);
  const a = cli('--thu-muc',dir);
  assert.equal(a.ho_so.length,3);
  assert.equal(a.cum[0].so_ho_so,2);
  assert.equal(a.cum[0].kieu,'sửa số');
  assert.equal(a.cum[1].tang,'SW-KT');
  assert.equal(a.cum[2].kieu,'thêm (dòng)');
  assert.equal(a.tong.ty_le_khop_so,95);
  assert.deepEqual(a.tong.sua_so,{PL:3,BC:0,QD:0});
  assert.deepEqual(a.tong.sua_chu,{PL:0,BC:2,QD:0});
  assert.equal(a.tong.cho_trong,2);
  assert.equal(a.tong.pdf_da_ky,2);
  assert.equal(a.tong.sw_kt_sua_lo,2);
  assert.equal(a.ho_so[0].kpi.ty_le_sua_lo,50);
  assert.equal(a.ho_so[2].kpi.sw_kt_tong,null);
  assert.equal(a.ho_so[0].lan[0].ngay_xuat_ht,'PL:20261205-0900');
  const [mot] = hoc.docDot(dir);
  assert.equal(hoc.baoCao([mot,mot]).cum[0].so_ho_so,1);
  console.log('OK A: 3 file cũ/mới, KPI, cụm, che nhạy cảm');

  const wb50 = XLSX.utils.book_new();
  const diff = Array.from({length:50}, (_,i) => ['PL','','','Trang'+i+'!C3',1,2,'sửa số','']);
  XLSX.utils.book_append_sheet(wb50,XLSX.utils.aoa_to_sheet([cot.slice(0,8), ...diff]),'Doi_Chieu');
  XLSX.writeFile(wb50,tep('DoiChieu_TEST-NHIEU.xlsx'));
  assert.equal(cli('--thu-muc',dir).cum.length, a.cum.length + 50);

  const files = new Map(), args = ['--ma','TEST-X'];
  for (const v of ['ht','hc']) {
    const wb = XLSX.utils.book_new();
    const rows = Array.from({length:50}, (_,i) => ['Mục '+String.fromCharCode(0x4e00+i), v === 'ht' ? 100 : 200]);
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(rows),'PL01');
    const pl = tep(v+'.xlsx'), bc = tep(v+'.docx');
    files.set(pl,XLSX.write(wb,{type:'buffer', bookType:'xlsx'}));
    files.set(bc,word('Nội dung báo cáo '+an+' '+(v === 'ht' ? 'cũ' : 'mới')));
    args.push('--'+v+'-pl',pl,'--'+v+'-bc',bc);
  }
  for (const [p,b] of files) fs.writeFileSync(p,b);
  const b = cli(...args);
  for (const [p,buf] of files) assert.deepEqual(fs.readFileSync(p),buf);
  assert.equal(b.tong.sua_so.PL,50);
  assert.equal(b.tong.sua_chu.BC,1);
  assert.equal(b.tong.ty_le_khop_so,null);
  const nhieu = Array.from({length:50}, (_,i) => ({...mot, ma:'TEST-M'+i,
    dong:[{...mot.dong[0], vi_tri:'Trang'+i+'!C3'}]}));
  const c = hoc.baoCao(nhieu);
  assert.equal(c.cum.length,50);
  assert.ok(hoc.tomTat(c).split('\n').length <= 40);
  console.log('OK B: Excel, Word, nguyên vẹn đầu vào, 50 cụm ≤ 40 dòng');
} finally {
  fs.rmSync(dir,{recursive:true,force:true});
}
