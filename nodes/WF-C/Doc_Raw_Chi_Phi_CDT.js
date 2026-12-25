// Node Code mang tên Doc_Raw_Chi_Phi_CDT để Soan_File đọc như cũ: lấy dòng của hồ sơ từ Doc_Raw_CP_Tho (Google Sheets) và chỉ giữ MỘT bảng chi phí (ref_id),
// đúng bảng WF-B đã dùng tính Locked_Numbers. Chuyên viên chọn bảng ở Findings (dòng R09 bang-chi-phi|<phiên>|<ref_id>: Chấp nhận = dùng). Người dùng chốt 06/12/2026.
const did = String($('Form_Ma_Ho_So').first().json.dossier_id || '').trim();
// <chon-bang> khối này giống hệt ở WF-C Doc_Raw_Chi_Phi_CDT (test/kiem_cau_truc.js so hai bản)
const chonBangCP = function (cpTat, chon) {
  const nSo = function (v) { if (v === null || v === undefined || v === '') { return 0; } const n = Number(String(v).split(',').join('')); return isNaN(n) ? 0 : Math.round(n); };
  const laTong = function (r) { const t = String(r.name || '').toLowerCase(); return r.code === 'TONG' || t.indexOf('tổng') === 0 || t.indexOf('tong') === 0; };
  const theoRef = Object.create(null);
  cpTat.forEach(function (r) { const k = String(r.ref_id || ''); (theoRef[k] = theoRef[k] || []).push(r); });
  const bang = Object.keys(theoRef).map(function (k) {
    const rs = theoRef[k];
    const tg = rs.filter(laTong);
    const goc = rs.filter(function (r) { return !String(r.parent_code || '').trim() && !laTong(r); });
    const tong = tg.length ? Math.max.apply(null, tg.map(function (r) { return Math.max(nSo(r.cdt_settlement_vnd), nSo(r.approved_budget_vnd), nSo(r.tmdt_vnd)); }))
      : Math.max(goc.reduce(function (a, r) { return a + nSo(r.cdt_settlement_vnd); }, 0), goc.reduce(function (a, r) { return a + nSo(r.approved_budget_vnd); }, 0));
    return { ref: k, rs: rs, tong: tong, so: rs.length, mo_ta: goc.slice(0, 4).map(function (r) { return String(r.code ? r.code + ' ' : '') + String(r.name || '').slice(0, 40); }).join('; ') };
  }).sort(function (a, b) {
    const gan = Math.abs(a.tong - b.tong) <= Math.max(a.tong, b.tong) * 0.01;
    if (!gan) { return b.tong - a.tong; }
    if (b.so !== a.so) { return b.so - a.so; }
    return (a.ref.indexOf('CP-') === 0 ? -1 : 0) - (b.ref.indexOf('CP-') === 0 ? -1 : 0);
  });
  // Đối chiếu cả dòng con và các mã lặp, không bù trừ giữa các khoản.
  const chuanTen = v => String(v || '').normalize('NFC').trim()
    .replace(/^(?:(?:I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII|XIII|XIV|XV)(?:[.):\-]+\s*|\s+)|[ivx]{1,4}[.):\-]+\s*|\d+(?:\.\d+)*(?:[.):\-]+\s*|\s+)|[-–—•]+\s*)+/u, '')
    .toLowerCase().replace(/\s+/g, ' ').trim();
  const lech = [];
  let riengKhong = 0;
  if (bang.length > 1) {
    const ten = new Map();
    const cot = bang.map(function (b) {
      const m = new Map();
      const cha = new Map();
      b.rs.forEach(r => {
        const ma = String(r.code || '').trim();
        if (ma && !String(r.parent_code || '').trim()) cha.set(ma, chuanTen(r.name) || ma);
      });
      b.rs.forEach(function (r) {
        if (laTong(r)) { return; }
        const ma = String(r.code || '').trim();
        const p = String(r.parent_code || '').trim();
        const k = JSON.stringify([cha.get(p) || p, chuanTen(r.name) || ma]);
        ten.set(k, String(r.name || ma).slice(0, 80));
        if (!m.has(k)) { m.set(k, []); }
        const v = String(r.cdt_settlement_vnd ?? '').trim().replace(/,/g, '');
        m.get(k).push(v && Number.isFinite(Number(v)) ? Math.round(Number(v)).toLocaleString('vi-VN') : 'chưa rõ');
      });
      return m;
    });
    ten.forEach(function (t, k) {
      const cacDong = cot.map(m => m.get(k) || []);
      const so = cacDong.map(ds => ds.sort().join(' + ') || 'thiếu dòng');
      if (new Set(so).size === 1) return;
      // Bỏ qua số lần xuất hiện thêm của dòng 0, vẫn bắt 0 đổi thành số khác.
      const khacKhong = cacDong.map(ds => ds.filter(v => v !== '0').join(' + '));
      if (new Set(khacKhong).size === 1) {
        riengKhong++;
      } else {
        lech.push(t + ': ' + so.join(' / '));
      }
    });
  }
  const canhBao = lech.length ? 'Mâu thuẫn số đề nghị quyết toán ở ' + lech.length + ' khoản mục: ' +
    lech.slice(0, 3).join('; ').slice(0, 240) + (lech.length > 3 ? '… ' : '. ') : '';
  const ghiChu = riengKhong ? 'Khác nhau ở ' + riengKhong + ' khoản mục có dòng 0 đồng ghi thêm. ' : '';
  // Dấu phiên bản dùng chung với Web Worker. Không phụ thuộc thứ tự dòng hay cách ghi dấu phẩy.
  let phien = '';
  let trungKhop = false;
  if (bang.length > 1) {
    const cotTien = ['cdt_settlement_vnd', 'approved_budget_vnd', 'tmdt_vnd', 'winning_bid_or_contract_vnd', 'verified_settlement_vnd', 'paid_amount_vnd'];
    // Chỉ tự gộp khi toàn bộ nội dung nghiệp vụ khớp, kể cả dòng lặp và thông tin ghép gói.
    const noiDung = r => JSON.stringify(Object.keys(r).sort()
      .filter(k => !['dossier_id', 'row_number', 'ref_id', 'file_id', '_dich'].includes(k))
      .map(k => [k, String(r[k] ?? '').trim()]));
    trungKhop = bang.every(x => x.ref) && new Set(bang.map(x => JSON.stringify(x.rs.map(noiDung).sort()))).size === 1;
    if (trungKhop) { bang.sort((x, y) => x.ref < y.ref ? -1 : 1); }
    const duLieu = cpTat.map(r => JSON.stringify([r.ref_id, r.parent_code, r.code, r.name]
      .map(v => String(v ?? '').trim()).concat(cotTien.map(k => {
        const v = String(r[k] ?? '').trim().replace(/,/g, '');
        return v && Number.isFinite(Number(v)) ? Math.round(Number(v)) : v;
      })))).sort().join('\n');
    let a = 2166136261, b = 5381;
    for (let i = 0; i < duLieu.length; i++) {
      const c = duLieu.charCodeAt(i);
      a = Math.imul(a ^ c, 16777619);
      b = Math.imul(b, 33) ^ c;
    }
    phien = 'v1-' + (a >>> 0).toString(36) + '-' + (b >>> 0).toString(36) + '|';
  }
  const daChon = trungKhop ? [] : bang.filter(x => chon[phien + x.ref] === true).map(x => x.ref);
  let loi = null;
  if (daChon.length === 1) { const t = bang.filter(function (x) { return x.ref === daChon[0]; }); bang.splice(bang.indexOf(t[0]), 1); bang.unshift(t[0]); }
  else if (daChon.length > 1) { loi = 'Chuyen vien chon ' + daChon.length + ' bang chi phi (' + daChon.join(', ') + '): chi duoc Chap nhan mot dong bang-chi-phi'; }
  const cp = bang.length ? bang[0].rs : [];
  // Dòng gốc (không có parent_code) có dòng con trỏ tới là dòng nhóm, kể cả khi lúc đọc file chưa gắn cờ is_summary_group (tránh cộng hai lần nhóm và dòng con)
  const laCha = {};
  cp.forEach(function (r) { const p = String(r.parent_code || '').trim(); if (p) { laCha[p] = true; } });
  cp.forEach(function (r) { if (!String(r.parent_code || '').trim() && laCha[String(r.code || '').trim()] && String(r.is_summary_group).toLowerCase() !== 'true') { r.is_summary_group = true; } });
  return { trungKhop: trungKhop, phien: phien, canhBao: canhBao, ghiChu: ghiChu, bang: bang, cp: cp, chon: daChon.length === 1 ? daChon[0] : null, loi: loi };
};
// </chon-bang>
const cpTat = $('Doc_Raw_CP_Tho').all().map(function (i) { return Object.assign({}, i.json || {}); }).filter(function (r) { return String(r.dossier_id === undefined ? '' : r.dossier_id).trim() === did; });
const chon = Object.create(null);
$('Doc_Findings_Tho').all().forEach(function (i) { const r = i.json || {}; const id = String(r.finding_id || ''); if (id.indexOf(did + '|R09|bang-chi-phi|') === 0 && r.status === 'Chấp nhận') { chon[id.slice((did + '|R09|bang-chi-phi|').length)] = true; } });
const kq = chonBangCP(cpTat, chon);
if (kq.bang.length > 1 && Object.keys(chon).some(k => !kq.bang.some(x => k === kq.phien + x.ref))) {
  throw new Error('WF-C dừng: R09 đã đổi số liệu hoặc thiếu dấu phiên bản. Chạy lại WF-B và xác nhận lại nguồn.');
}
if (kq.loi) { throw new Error('WF-C dừng: chỉ Chấp nhận MỘT dòng R09 bang-chi-phi trong Findings (các bảng khác chọn Bỏ qua), rồi chạy lại WF-B và WF-C. ' + kq.loi); }
if (kq.bang.length > 1 && !kq.trungKhop && !kq.chon) { throw new Error('WF-C dừng: ' + kq.canhBao + 'Raw_Chi_Phi_CDT có ' + kq.bang.length + ' bảng chi phí (' + kq.bang.map(function (x) { return x.ref; }).join(', ') + '); Chấp nhận một dòng R09 bang-chi-phi trong Findings để chọn bảng dùng cho báo cáo.'); }
// Locked_Numbers do WF-B tính với bảng nào (cdt_total.source_refs ghi ref_id): khác bảng đang chọn thì phải chạy lại WF-B
const lk = $('Doc_Locked_Numbers').all().map(function (i) { return i.json || {}; }).filter(function (r) { return String(r.dossier_id || '').trim() === did && r.key === 'cdt_total'; })[0];
const refLk = lk ? (String(lk.source_refs || '').match(/^Raw_Chi_Phi_CDT ([^ ]+)$/) || [])[1] : null;
if (kq.canhBao && !refLk) { throw new Error('WF-C dừng: thiếu nguồn cdt_total trong Locked_Numbers. Chạy lại WF-B.'); }
if (kq.bang.length > 1 && refLk && refLk !== kq.bang[0].ref) { throw new Error('WF-C dừng: Locked_Numbers tính theo bảng chi phí ' + refLk + ' nhưng Findings đang chọn bảng ' + kq.bang[0].ref + '. Chạy lại WF-B rồi chạy WF-C.'); }
// R12: chặn xuất cả khi dữ liệu đã lệch từ trước và không còn quyết định trong Findings.
const tt = $('Doc_Thong_Tin_Du_An').all().map(i=>i.json).find(r=>r.dossier_id===did && r.key==='phan_bo_json');
const groups = tt && tt.value ? JSON.parse(tt.value).cc || [] : [];
for (const g of groups) {
  const keys = [...(g.dong_xd || []), ...(g.dong_tb || [])];
  const match = keys.map(key=>kq.cp.filter(r=>[r.parent_code||'',r.code||'',String(r.name||'').slice(0,40)].join('|')===key));
  const entered = v=>v!==undefined && v!==null && String(v).trim()!=='';
  if (!match.flat().some(r=>entered(r.verified_settlement_vnd))) continue;
  const value = v=>Number(String(v ?? '').replace(/,/g,''));
  const delta = match.flat().reduce((t,r)=>t+(entered(r.verified_settlement_vnd) ? value(r.verified_settlement_vnd)-value(r.cdt_settlement_vnd) : 0),0);
  if (delta!==0 || match.some(rs=>rs.length!==1)) {
    const warning = 'R12: Cần đối soát gói ' + (g.goi||'') + ' trước khi xuất. Chênh lệch ' + delta + ' đồng.';
    if (typeof $.canhBaoNhap === 'function') $.canhBaoNhap(warning);
    else throw new Error(warning);
  }
}
return kq.cp.map(function (r) { return { json: r }; });
