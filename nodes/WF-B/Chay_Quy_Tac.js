const did = String($('Form_Ma_Ho_So').first().json.dossier_id || '').trim();
const rows = function (n) {
  try { return $(n).all().map(function (i) { return i.json; }).filter(function (r) { return r && r.dossier_id !== undefined && String(r.dossier_id) === did; }); }
  catch (e) { return []; }
};
const num = function (v) { if (v === null || v === undefined || v === '') { return null; } const n = Number(String(v).split(',').join('')); return isNaN(n) ? null : Math.round(n); };
const z = function (v) { const n = num(v); return n === null ? 0 : n; };
const sumK0 = function (rs, k) { return rs.reduce(function (a, r) { const n = Number(String(r[k] === null || r[k] === undefined || r[k] === '' ? 0 : r[k]).split(',').join('')); return a + (isNaN(n) ? 0 : Math.round(n)); }, 0); };
const fmt = function (v) { let s = String(Math.abs(Math.round(v))); let o = ''; while (s.length > 3) { o = '.' + s.slice(-3) + o; s = s.slice(0, -3); } return (v < 0 ? '-' : '') + s + o; };
const da = {};
rows('Doc_Thong_Tin_Du_An').forEach(function (r) { if (r.key) { da[String(r.key)] = r.value; } });
const nv = rows('Doc_Nguon_Von');
const vn = rows('Doc_Von_Theo_Nam');
// Raw_Chi_Phi_CDT có thể có nhiều bảng chi phí (Mẫu 04 Excel lập chung, Mẫu 04 trong PDF tờ trình, bảng chi phí gói/giai đoạn đọc nhầm):
// chỉ dùng MỘT ref_id (người dùng chốt 06/12/2026). Chuyên viên chọn ở Findings (mỗi bảng một dòng R09 bang-chi-phi|<phiên>|<ref_id>: Chấp nhận = dùng bảng này);
// chưa chọn thì tự chọn: tổng lớn nhất; tổng xấp xỉ nhau (±1%) thì bảng nhiều dòng hơn, rồi tiền tố CP-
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
const chonCP = Object.create(null);
rows('Doc_Findings_Cu').forEach(function (r) { const id = String(r.finding_id || ''); if (id.indexOf(did + '|R09|bang-chi-phi|') === 0 && r.status === 'Chấp nhận') { chonCP[id.slice((did + '|R09|bang-chi-phi|').length)] = true; } });
const kqCP = chonBangCP(rows('Doc_Raw_Chi_Phi_CDT'), chonCP);
const bangCP = kqCP.bang;
const prefixCP = did + '|R09|bang-chi-phi|';
const idCP = new Set(bangCP.map(x => prefixCP + kqCP.phien + x.ref));
const lichSuCP = rows('Doc_Findings_Cu').filter(r => String(r.finding_id).startsWith(prefixCP) &&
  !idCP.has(r.finding_id) && ['Chấp nhận', 'Bỏ qua', 'Ý kiến riêng'].includes(r.status));
const doiCP = lichSuCP.length ? 'Số liệu đã đổi hoặc quyết định cũ chưa có dấu phiên bản. Hãy xác nhận lại nguồn. ' : '';
const cp = kqCP.cp;
const isTong = function (r) { const t = String(r.name || '').toLowerCase(); return r.code === 'TONG' || t.indexOf('tổng') === 0 || t.indexOf('tong') === 0; };
const isSum = function (r) { return String(r.is_summary_group).toLowerCase() === 'true'; };
const detail = cp.filter(function (r) { return !isSum(r) && !isTong(r); });
// Giá trúng thầu, đã thanh toán từng dòng do WF-0 phân bổ (Thong_Tin_Du_An.phan_bo_json); số chuyên viên đã nhập vào Raw được ưu tiên
let pb = { rows: {}, canh_bao: [] };
try { if (da.phan_bo_json) { pb = JSON.parse(da.phan_bo_json); pb.rows = pb.rows || {}; pb.canh_bao = pb.canh_bao || []; } } catch (e) { }
const khoaDong = function (r) { return String(r.parent_code || '') + '|' + String(r.code || '') + '|' + String(r.name || '').slice(0, 40); };
const coTTDong = Object.keys(pb.rows).some(function (k) { return pb.rows[k].tt !== undefined; });
detail.forEach(function (r) {
  const p = pb.rows[khoaDong(r)];
  if (p && num(r.winning_bid_or_contract_vnd) === null && p.gt !== undefined) { r.winning_bid_or_contract_vnd = p.gt; }
  if (coTTDong && num(r.paid_amount_vnd) === null) { r.paid_amount_vnd = p && p.tt !== undefined ? p.tt : 0; }
});
// Một hợp đồng thuộc nhiều dòng chi phí mà Mẫu 07 ghi số đã thanh toán của cả hợp đồng (WF-0 chia theo tỷ lệ, đánh dấu tt_goi; người dùng chốt 15/12/2026):
// thanh toán thừa (R05) và công nợ xét trên cả hợp đồng, không xét từng dòng
const goiTT = {};
detail.forEach(function (r) { const p = pb.rows[khoaDong(r)]; if (p && p.tt_goi) { (goiTT[p.tt_goi] = goiTT[p.tt_goi] || []).push(r); } });
Object.keys(goiTT).forEach(function (g) { if (goiTT[g].length < 2) { delete goiTT[g]; } });
const goiCua = function (r) { const p = pb.rows[khoaDong(r)]; return p && p.tt_goi && goiTT[p.tt_goi] ? p.tt_goi : null; };
// Từ 30/11/2026 bỏ cột gia_tri_thay_the: số liệu chuyên viên đưa ra ghi ở cột y_kien_cv, WF-R (AI) ghi thẳng vào Raw_Chi_Phi_CDT.
// Ở đây chỉ còn áp số đề xuất của R12 khi chuyên viên chọn Chấp nhận.
const cuFl = {};
rows('Doc_Findings_Cu').forEach(function (r) { if (r.finding_id) { cuFl[String(r.finding_id)] = r; } });
const khoaKM = function (r) { return String(r.code || '') + '-' + String(r.name || '').slice(0, 30); };
const capNhatRaw = [];
// R12: gói thi công gộp xây dựng và thiết bị (hai khoản mục riêng của TMĐT). WF-0 ghi pb.cc khi hợp đồng ghi tách cơ cấu giá, hoặc (người dùng chốt 08/12/2026)
// khi tính được phần thiết bị từ mục lớn "thiết bị" cuối bảng giá hợp đồng (g.nguon, g.luu_y nếu bảng giá bóc chưa đủ).
// Số đề xuất (người dùng chốt 10/12/2026, thay cách chia theo tỷ lệ ngày 30/11/2026): khoản mục thiết bị = phần thiết bị của giá hợp đồng (g.tb, WF-0 đã tách),
// không quá tổng giá trị CĐT đề nghị của gói; khoản mục xây dựng = phần còn lại (tổng gói không đổi). Áp dụng cả khi CĐT gộp hết vào chi phí xây dựng (thiết bị bằng 0).
const deXuatR12 = {}, nhomR12 = [];
const chiaTL = function (rs, tong) { let w = rs.map(function (r) { return z(r.cdt_settlement_vnd); }); let s = w.reduce(function (a, b) { return a + b; }, 0); if (s === 0) { w = rs.map(function (r) { return z(r.approved_budget_vnd); }); s = w.reduce(function (a, b) { return a + b; }, 0); } if (s === 0) { w = rs.map(function () { return 1; }); s = rs.length; } let con = tong; return rs.map(function (r, i) { const v = i === rs.length - 1 ? con : Math.round(tong * w[i] / s); con -= v; return v; }); };
(pb.cc || []).forEach(function (g) {
  const rx = detail.filter(function (r) { return (g.dong_xd || []).indexOf(khoaDong(r)) >= 0; }), rt = detail.filter(function (r) { return (g.dong_tb || []).indexOf(khoaDong(r)) >= 0; });
  if (!rx.length || !rt.length || !(Number(g.xd) + Number(g.tb) > 0)) { return; }
  const T = rx.concat(rt).reduce(function (a, r) { return a + z(r.cdt_settlement_vnd); }, 0);
  const tTB = Math.min(T, Math.max(0, Math.round(Number(g.tb))));
  const vx = chiaTL(rx, T - tTB), vt = chiaTL(rt, tTB);
  rx.forEach(function (r, i) { deXuatR12[khoaKM(r)] = vx[i]; }); rt.forEach(function (r, i) { deXuatR12[khoaKM(r)] = vt[i]; });
  nhomR12.push({ g: g, rows: rx.concat(rt), T: T });
});
const daApR12 = {}, goiR12 = new Map();
for (const {g, rows} of nhomR12) {
  const group = JSON.stringify([g.goi || '', g.hop_dong || '', rows.map(khoaDong).sort()]);
  for (const row of rows) {
    if (goiR12.has(khoaKM(row))) throw new Error('R12: Trùng khóa khoản mục, cần xác minh gói trước khi phân bổ.');
    goiR12.set(khoaKM(row), group);
  }
}
// Kiểm cả gói trước khi tạo lệnh ghi Raw, kể cả khi đã có số thẩm tra cũ.
nhomR12.forEach(function (n) {
  const doi = n.rows.filter(function (r) {
    const f = cuFl[did + '|R12|' + khoaKM(r)];
    return f && f.status === 'Chấp nhận';
  });
  if (!doi.length) return;
  let tong = 0;
  n.rows.forEach(function (r) {
    const dx = deXuatR12[khoaKM(r)], cu = num(r.verified_settlement_vnd);
    const hienTai = cu === null ? z(r.cdt_settlement_vnd) : cu;
    const ap = doi.includes(r);
    if (!ap && Math.abs(dx - hienTai) > 1000) {
      throw new Error('R12: Cần chấp nhận đủ các dòng thay đổi của gói ' + n.g.goi);
    }
    tong += ap ? dx : hienTai;
  });
  if (tong !== n.T || n.rows.some(function (r) { return !r.row_number; })) {
    throw new Error('R12: Tổng gói không khớp hoặc thiếu dòng Raw của gói ' + n.g.goi);
  }
  doi.forEach(function (r) {
    const kk = khoaKM(r), v = deXuatR12[kk];
    daApR12[kk] = true;
    if (num(r.verified_settlement_vnd) !== v) {
      capNhatRaw.push({ row_number: r.row_number, verified_settlement_vnd: v });
      r.verified_settlement_vnd = v;
    }
  });
});
// Gói R12 đã được chấp nhận phân bổ lại: số đã thanh toán (Mẫu 07 ghi một dòng cho cả hợp đồng) chia theo giá trị thẩm tra của các dòng
nhomR12.forEach(function (n) {
  if (!n.rows.some(function (r) { return daApR12[khoaKM(r)]; })) { return; }
  const P = n.rows.reduce(function (a, r) { return a + z(r.paid_amount_vnd); }, 0);
  const w = n.rows.map(function (r) { const v = num(r.verified_settlement_vnd); return v !== null ? v : z(r.cdt_settlement_vnd); });
  const s = w.reduce(function (a, b) { return a + b; }, 0); if (s <= 0) { return; }
  let con = P;
  n.rows.forEach(function (r, i) { const v = i === n.rows.length - 1 ? con : Math.round(P * w[i] / s); con -= v; if (num(r.paid_amount_vnd) !== v && r.row_number) { capNhatRaw.push({ row_number: r.row_number, paid_amount_vnd: v }); } r.paid_amount_vnd = v; });
});
// R04: chi phí thẩm tra, phê duyệt quyết toán tối đa theo Điều 20 NĐ 193/2026 (bảng tỷ lệ, nội suy, tối thiểu 500.000 đồng)
const BANG_PHI = [[5, 0.57], [10, 0.39], [50, 0.285], [100, 0.225], [500, 0.135], [1000, 0.09], [10000, 0.048]];
const tyLePhi = function (x) {
  const g = x / 1e9;
  if (g <= BANG_PHI[0][0]) { return BANG_PHI[0][1]; }
  if (g >= BANG_PHI[BANG_PHI.length - 1][0]) { return BANG_PHI[BANG_PHI.length - 1][1]; }
  for (let i = 1; i < BANG_PHI.length; i++) { if (g <= BANG_PHI[i][0]) { const gb = BANG_PHI[i - 1][0], nb = BANG_PHI[i - 1][1], ga = BANG_PHI[i][0], na = BANG_PHI[i][1]; return nb - (nb - na) * (g - gb) / (ga - gb); } }
  return BANG_PHI[BANG_PHI.length - 1][1];
};
const laDongPhi = function (r) { return /thẩm tra,? (và )?phê duyệt quyết toán|thẩm tra phê duyệt quyết toán|phí thẩm tra quyết toán/i.test(String(r.name || '')); };
const dongPhi = detail.filter(laDongPhi)[0] || null;
const tongDeNghi = (cp.filter(isTong)[0] && num(cp.filter(isTong)[0].cdt_settlement_vnd) !== null) ? num(cp.filter(isTong)[0].cdt_settlement_vnd) : sumK0(detail, 'cdt_settlement_vnd');
const tyLe = tyLePhi(tongDeNghi);
// Điều 20 khoản 1: điểm d (thiết bị >= 50% giá trị CĐT đề nghị: 70%), điểm đ (phần bồi thường, hỗ trợ, tái định cư: 50%), điểm e (đã kiểm toán độc lập/KTNN/thanh tra đầy đủ: 50%)
const tenNhomCP = {}; cp.forEach(function (r) { if (isSum(r) && !isTong(r)) { tenNhomCP[String(r.code)] = String(r.name || ''); } });
// Loại chi phí theo tên: nhóm "xây dựng và thiết bị", "xây lắp" là xây dựng, chỉ dòng có tên thiết bị mới tính là thiết bị (điểm d)
const loaiTen = function (t) { t = String(t || '').toLowerCase(); if (/bồi thường|tái định cư|giải phóng mặt bằng|gpmb/.test(t)) { return 'BT'; } if (/tư vấn|giám sát|quản lý dự án|thẩm tra|thẩm định|kiểm tra|kiểm định|bảo hiểm/.test(t)) { return 'KHAC'; } if (/xây dựng|xây lắp|thi công/.test(t)) { return 'XD'; } if (/thiết bị/.test(t)) { return 'TB'; } return ''; };
const loaiCP = function (r) { const g = loaiTen(tenNhomCP[String(r.parent_code)]), d = loaiTen(r.name); if (g === 'BT' || d === 'BT') { return 'BT'; } if (g === 'TB') { return d === 'KHAC' || d === 'XD' ? '' : 'TB'; } return d === 'TB' ? 'TB' : ''; };
const giaTriTB = detail.filter(function (r) { return loaiCP(r) === 'TB'; }).reduce(function (a, r) { return a + z(r.cdt_settlement_vnd); }, 0);
const giaTriBT = detail.filter(function (r) { return loaiCP(r) === 'BT'; }).reduce(function (a, r) { return a + z(r.cdt_settlement_vnd); }, 0);
const tyTrongTB = tongDeNghi > 0 ? giaTriTB / tongDeNghi : 0;
const heSoTB = tyTrongTB >= 0.5 ? 0.7 : 1;
const daKiemToan = String(da.co_kiem_toan || '').toLowerCase() === 'co';
const heSoKT = daKiemToan ? 0.5 : 1;
// Chi phí tối đa: làm tròn xuống đến nghìn đồng để không vượt mức tối đa; tối thiểu 500.000 đồng
const phiGoc = tongDeNghi * tyLe / 100;
const phiTruocTran = ((tongDeNghi - giaTriBT) * tyLe / 100 + giaTriBT * tyLe / 100 * 0.5) * heSoTB * heSoKT;
const phiTinh = Math.max(Math.floor(phiTruocTran / 1000) * 1000, 500000);
const tongRow = cp.filter(isTong)[0] || null;
const out = [];
const fl = [];
const add = function (rule, sev, key, msg, amt, refs) {
  // Ô Google Sheets tối đa 50.000 ký tự: nội dung dài cắt bớt để ghi Findings không lỗi
  msg = String(msg === null || msg === undefined ? '' : msg); if (msg.length > 45000) { msg = msg.slice(0, 45000) + ' …(cắt bớt)'; }
  fl.push({ finding_id: did + '|' + rule + '|' + key, dossier_id: did, package_id: rule === 'R12' ? goiR12.get(key) : 'CHUNG', rule_id: rule, severity: sev, message: msg, evidence_refs: refs || '', amount_vnd: amt === null || amt === undefined ? '' : amt, status: 'Mới' });
};
// Nhiều bảng chi phí: mỗi bảng một dòng Findings để chuyên viên chọn (▼ Chấp nhận đúng một dòng = dùng bảng đó, Bỏ qua = không dùng)
if (bangCP.length > 1 && !kqCP.trungKhop) {
  bangCP.forEach(function (x, i) { add('R09', kqCP.canhBao ? 'Cao' : 'Trung bình', 'bang-chi-phi|' + kqCP.phien + x.ref, doiCP + kqCP.canhBao + kqCP.ghiChu + 'Hồ sơ có ' + bangCP.length + ' bảng chi phí. Bảng ' + x.ref + ': ' + x.so + ' dòng, tổng ' + fmt(x.tong) + (x.mo_ta ? ', các dòng đầu: ' + x.mo_ta : '') + '. ' + (i === 0 ? (kqCP.chon ? 'ĐANG DÙNG (chuyên viên chọn).' : 'Tạm tính cho bản nháp, chưa xác nhận nguồn.') : 'Không dùng.'), null, x.ref); });
  if (kqCP.loi) { add('R09', 'Cao', 'chon-nhieu-bang-chi-phi', 'Chuyên viên chọn Chấp nhận ở nhiều hơn một dòng bảng chi phí; hệ thống tạm dùng bảng ' + bangCP[0].ref + '. Chỉ Chấp nhận một bảng, các bảng khác chọn Bỏ qua, rồi chạy lại WF-B.', null, ''); }
}
if (cp.length === 0) { add('R09', 'Cao', 'khong-co-chi-phi', 'Chưa có dữ liệu bảng chi phí trong Raw_Chi_Phi_CDT cho hồ sơ này.', null, ''); }
const sumK = function (rs, k) { return rs.reduce(function (a, r) { return a + z(r[k]); }, 0); };
const coVerified = detail.some(function (r) { return num(r.verified_settlement_vnd) !== null; });
// Dòng chuyên viên chưa nhập số thẩm tra = chấp nhận số chủ đầu tư đề nghị (giống WF-C)
const vf = function (r) { const v = num(r.verified_settlement_vnd); if (v !== null) { return v; } if (dongPhi && r === dongPhi) { return phiTinh; } return z(r.cdt_settlement_vnd); };
if (cp.length > 0 && !coVerified) { add('R09', 'Trung bình', 'chua-co-cot-tham-tra', 'Bảng chi phí chưa có cột giá trị thẩm tra; tạm lấy số chủ đầu tư đề nghị làm số thẩm tra. Chuyên viên cần nhập số thẩm tra.', null, ''); }
// Dự toán/TMĐT thường chỉ ghi ở dòng nhóm (Mẫu 04/QTDA): tổng hiệu lực = số của nhóm, nhóm không có số thì cộng dòng con
const nhomRows = cp.filter(function (r) { return isSum(r) && !isTong(r); });
const maNhom = {}; nhomRows.forEach(function (g) { maNhom[String(g.code)] = g; });
const sumHieuLuc = function (k) {
  let s = 0;
  nhomRows.forEach(function (g) { const con = detail.filter(function (r) { return String(r.parent_code) === String(g.code); }); s += num(g[k]) !== null && num(g[k]) !== 0 ? num(g[k]) : sumK(con, k); });
  detail.forEach(function (r) { if (!maNhom[String(r.parent_code)]) { s += z(r[k]); } });
  return s;
};
if (tongRow) {
  [['cdt_settlement_vnd', 'chủ đầu tư đề nghị'], ['verified_settlement_vnd', 'thẩm tra'], ['approved_budget_vnd', 'được duyệt']].forEach(function (p) {
    const t = num(tongRow[p[0]]);
    if (t === null) { return; }
    const s = p[0] === 'approved_budget_vnd' ? sumHieuLuc(p[0]) : (p[0] === 'verified_settlement_vnd' ? detail.reduce(function (a, r) { return a + vf(r); }, 0) : sumK(detail, p[0]));
    if (s !== t) { add('R_CHK', 'Cao', p[0], (p[0] === 'approved_budget_vnd' ? 'Tổng dự toán các khoản mục (theo dòng nhóm) = ' : 'Tổng các dòng chi tiết cột ' + p[1] + ' = ') + fmt(s) + ', dòng tổng của bảng = ' + fmt(t) + ', lệch ' + fmt(s - t) + '.' + (p[0] === 'approved_budget_vnd' ? ' Kiểm tra dự toán phát sinh/sử dụng dự phòng làm thay đổi cơ cấu tổng mức đầu tư đã được người quyết định đầu tư điều chỉnh chưa.' : ''), s - t, tongRow.ref_id); }
  });
} else if (cp.length > 0) { add('R_CHK', 'Trung bình', 'khong-co-dong-tong', 'Bảng chi phí không có dòng tổng để đối chiếu.', null, ''); }
// Kiểm tra chéo từng dòng nhóm khoản mục với tổng các dòng con (bắt lỗi đọc nhầm/lệch ngược dấu giữa các nhóm; người dùng chốt 23/12/2026)
nhomRows.forEach(function (g) {
  const con = detail.filter(function (r) { return String(r.parent_code) === String(g.code); });
  if (!con.length) return;
  const gtCdt = num(g.cdt_settlement_vnd);
  if (gtCdt !== null) {
    const sCdt = sumK(con, 'cdt_settlement_vnd');
    if (sCdt !== gtCdt) add('R_CHK', 'Cao', 'nhom-' + String(g.code || '') + '-cdt_settlement_vnd', 'Nhóm "' + g.name + '": tổng các dòng con cột chủ đầu tư đề nghị = ' + fmt(sCdt) + ', dòng nhóm = ' + fmt(gtCdt) + ', lệch ' + fmt(sCdt - gtCdt) + '.', sCdt - gtCdt, g.ref_id);
  }
  const gtDt = num(g.approved_budget_vnd);
  if (gtDt !== null && con.every(function (r) { return num(r.approved_budget_vnd) !== null; })) {
    const sDt = sumK(con, 'approved_budget_vnd');
    if (Math.abs(sDt - gtDt) > 1000) add('R_CHK', 'Cao', 'nhom-' + String(g.code || '') + '-approved_budget_vnd', 'Nhóm "' + g.name + '": tổng các dòng con cột được duyệt = ' + fmt(sDt) + ', dòng nhóm = ' + fmt(gtDt) + ', lệch ' + fmt(sDt - gtDt) + '.', sDt - gtDt, g.ref_id);
  }
});
detail.forEach(function (r) {
  const k = String(r.code || '') + '-' + String(r.name || '').slice(0, 30);
  const cdt = z(r.cdt_settlement_vnd), ver = vf(r), dt = num(r.approved_budget_vnd);
  if ((num(r.verified_settlement_vnd) !== null || r === dongPhi) && cdt !== ver) { add('R01', 'Trung bình', k, 'Khoản mục "' + r.name + '": chủ đầu tư đề nghị ' + fmt(cdt) + ', thẩm tra ' + fmt(ver) + ', ' + (ver < cdt ? 'giảm trừ ' + fmt(cdt - ver) : 'tăng ' + fmt(ver - cdt)) + '.', cdt - ver, r.ref_id); }
  if (dt !== null && ver > dt) { const g0 = maNhom[String(r.parent_code)]; const conG = g0 ? detail.filter(function (x) { return String(x.parent_code) === String(g0.code); }) : []; const trongNhom = g0 && num(g0.approved_budget_vnd) !== null && conG.reduce(function (a, x) { return a + vf(x); }, 0) <= num(g0.approved_budget_vnd); add('R02', trongNhom ? 'Thấp' : 'Cao', k, 'Khoản mục "' + r.name + '": giá trị thẩm tra ' + fmt(ver) + ' vượt giá trị được duyệt ' + fmt(dt) + ' là ' + fmt(ver - dt) + '.' + (trongNhom ? ' Tổng nhóm không vượt dự toán nhóm.' : ''), ver - dt, r.ref_id); }
  const tt = num(r.paid_amount_vnd);
  if (tt !== null && tt > ver && !goiCua(r)) { add('R05', 'Cao', k, 'Khoản mục "' + r.name + '": đã thanh toán ' + fmt(tt) + ' lớn hơn giá trị thẩm tra ' + fmt(ver) + ', thanh toán thừa ' + fmt(tt - ver) + '.', tt - ver, r.ref_id); }
});
Object.keys(goiTT).forEach(function (g) {
  const rs = goiTT[g]; if (!rs.some(function (r) { return num(r.paid_amount_vnd) !== null; })) { return; }
  const tt = sumK(rs, 'paid_amount_vnd'), ver = rs.reduce(function (a, r) { return a + vf(r); }, 0);
  if (tt > ver) { add('R05', 'Cao', 'goi-' + g, 'Gói ' + g + ' (một hợp đồng gồm các khoản mục: ' + rs.map(function (r) { return '"' + r.name + '" thẩm tra ' + fmt(vf(r)); }).join('; ') + '): đã thanh toán cả hợp đồng ' + fmt(tt) + ' lớn hơn tổng giá trị thẩm tra ' + fmt(ver) + ', thanh toán thừa ' + fmt(tt - ver) + '. Số đã thanh toán theo Mẫu số 07/QTDA ghi chung cho cả hợp đồng, hệ thống chia cho các khoản mục theo tỷ lệ giá trị đề nghị.', tt - ver, rs.map(function (r) { return r.ref_id; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; }).join(', ')); }
});
cp.filter(isSum).forEach(function (g) {
  const con = detail.filter(function (r) { return String(r.parent_code) === String(g.code); });
  const dt = num(g.approved_budget_vnd);
  if (dt === null || con.length === 0) { return; }
  const s = con.reduce(function (a, r) { return a + vf(r); }, 0);
  if (s > dt) { add('R03', 'Cao', String(g.code), 'Nhóm "' + g.name + '": tổng thẩm tra ' + fmt(s) + ' vượt giá trị được duyệt ' + fmt(dt) + ' là ' + fmt(s - dt) + '.', s - dt, g.ref_id); }
});
const kDong = function (r) { return String(r.code || '') + '-' + String(r.name || '').slice(0, 30); };
if (cp.length > 0) {
  const moTa = 'Giá trị đề nghị quyết toán ' + fmt(tongDeNghi) + ' đồng (' + (Math.round(tongDeNghi / 1e7) / 100) + ' tỷ) × tỷ lệ ' + (Math.round(tyLe * 100000) / 100000) + '% (nội suy bảng điểm c khoản 1 Điều 20 NĐ 193/2026/NĐ-CP), tính được ' + fmt(Math.round(phiGoc)) + ' đồng'
    + (giaTriBT > 0 ? '; phần bồi thường, hỗ trợ, tái định cư ' + fmt(giaTriBT) + ' đồng tính 50% (điểm đ)' : '')
    + (heSoTB < 1 ? '; chi phí thiết bị ' + fmt(giaTriTB) + ' đồng chiếm ' + (Math.round(tyTrongTB * 1000) / 10) + '% (≥ 50%) nên tính 70% (điểm d)' : '')
    + (heSoKT < 1 ? '; dự án đã được kiểm toán nên tính 50% (điểm e, cần xác nhận đã kiểm toán/thanh tra đầy đủ nội dung Điều 11)' : '')
    + '; làm tròn xuống đến nghìn đồng = ' + fmt(phiTinh) + ' đồng (tối thiểu 500.000 đồng; là chi phí tối đa).';
  if (!dongPhi) { add('R04', 'Cao', 'khong-co-dong-phi', 'Bảng chi phí không có dòng chi phí thẩm tra, phê duyệt quyết toán. ' + moTa, phiTinh, ''); }
  else if (num(dongPhi.verified_settlement_vnd) === null) { add('R04', z(dongPhi.cdt_settlement_vnd) === phiTinh ? 'Thấp' : 'Trung bình', kDong(dongPhi), 'Chi phí thẩm tra, phê duyệt quyết toán: chủ đầu tư đề nghị ' + fmt(z(dongPhi.cdt_settlement_vnd)) + ' đồng; tính lại: ' + moTa + ' Giá trị thẩm tra lấy theo số tính lại; phần chưa thanh toán là nợ phải trả Sở Tài chính.', phiTinh - z(dongPhi.cdt_settlement_vnd), dongPhi.ref_id); }
  else if (num(dongPhi.verified_settlement_vnd) !== phiTinh) { add('R04', 'Trung bình', kDong(dongPhi), 'Chi phí thẩm tra, phê duyệt quyết toán chuyên viên nhập ' + fmt(num(dongPhi.verified_settlement_vnd)) + ' đồng, khác số tính lại ' + fmt(phiTinh) + ' đồng. ' + moTa, num(dongPhi.verified_settlement_vnd) - phiTinh, dongPhi.ref_id); }
}
if (dongPhi && num(dongPhi.paid_amount_vnd) !== null && num(dongPhi.paid_amount_vnd) > vf(dongPhi)) { add('R04', 'Trung bình', 'phi-tra-vuot', 'Chủ đầu tư đã thanh toán chi phí thẩm tra, phê duyệt quyết toán ' + fmt(num(dongPhi.paid_amount_vnd)) + ' đồng, vượt mức được hưởng ' + fmt(vf(dongPhi)) + ' đồng là ' + fmt(num(dongPhi.paid_amount_vnd) - vf(dongPhi)) + ' đồng: cơ quan chủ trì thẩm tra chuyển trả chủ đầu tư số vượt để giảm trừ giá trị quyết toán (điểm a khoản 2 Điều 20 NĐ 193/2026/NĐ-CP).', num(dongPhi.paid_amount_vnd) - vf(dongPhi), dongPhi.ref_id); }
// R06 (người dùng chốt 02/12/2026; cột giá trúng thầu theo quy tắc ngày 12/12/2026 thay quy tắc ngày 02/12/2026: giá theo QĐ kết quả lựa chọn nhà thầu
// hoặc chỉ định thầu, không có QĐ thì giá hợp đồng đầu tiên). Giá trị đề nghị quyết toán khác giá trúng thầu thì:
// (i) bằng giá hợp đồng sau phụ lục cuối cùng: chấp nhận, giá trị thẩm tra = giá trị đề nghị (ghi vào Raw_Chi_Phi_CDT); WF-C thuyết minh do giá trúng thầu đã được điều chỉnh tại các phụ lục;
// (ii) khác giá hợp đồng sau phụ lục cuối cùng (hoặc không có phụ lục điều chỉnh giá): cảnh báo để chuyên viên rà soát, chốt trong Findings.
const ghiChuGT = [];
detail.forEach(function (r) {
  const gt = num(r.winning_bid_or_contract_vnd); if (gt === null || gt === 0) { return; }
  const ver = vf(r), cdt = z(r.cdt_settlement_vnd);
  // Giá trúng thầu nhỏ hơn 1/100 giá trị thẩm tra: gần như chắc là đọc sai đơn vị (nghìn đồng), không kết luận vượt hợp đồng
  if (ver >= gt * 100) { add('R09', 'Trung bình', 'don-vi-' + kDong(r), 'Khoản mục "' + r.name + '": giá trúng thầu/giá hợp đồng đọc được ' + fmt(gt) + ' đồng, quá nhỏ so với giá trị thẩm tra ' + fmt(ver) + ' đồng; nghi văn bản ghi đơn vị nghìn đồng, chuyên viên kiểm tra lại giá trúng thầu.', null, r.ref_id); return; }
  if (deXuatR12[kDong(r)] !== undefined && deXuatR12[kDong(r)] !== ver) { return; }
  if (dongPhi && r === dongPhi) { return; }
  const p = pb.rows[khoaDong(r)] || {};
  const hdc = num(p.hdc), plDs = Array.isArray(p.pl_ds) ? p.pl_ds.filter(Boolean) : [];
  const daNhap = num(r.verified_settlement_vnd) !== null;
  const vuot = function (tran) { if (daNhap && ver > tran) { add('R06', 'Trung bình', kDong(r), 'Khoản mục "' + r.name + '": giá trị thẩm tra ' + fmt(ver) + ' lớn hơn giá trúng thầu/giá hợp đồng ' + fmt(tran) + ' là ' + fmt(ver - tran) + '; kiểm tra phát sinh ngoài hợp đồng.', ver - tran, r.ref_id); } };
  if (cdt === gt) { vuot(gt); return; }
  if (hdc && hdc !== gt && cdt === hdc) {
    if (!daNhap) { if (r.row_number) { capNhatRaw.push({ row_number: r.row_number, verified_settlement_vnd: cdt }); } r.verified_settlement_vnd = cdt; }
    else { vuot(hdc); }
    ghiChuGT.push('R06 chap nhan: ' + r.name + ' de nghi ' + cdt + ' bang gia hop dong sau phu luc cuoi cung' + (plDs.length ? ' (' + plDs.join(', ') + ')' : '') + ', gia trung thau ' + gt + '; gia tri tham tra = gia tri de nghi');
    return;
  }
  if (daNhap) { vuot(hdc || gt); return; }
  add('R06', 'Trung bình', kDong(r), 'Khoản mục "' + r.name + '": giá trị đề nghị quyết toán ' + fmt(cdt) + ' khác giá trúng thầu (giá hợp đồng đầu tiên) ' + fmt(gt) + ', ' + (cdt > gt ? 'cao hơn ' : 'thấp hơn ') + fmt(Math.abs(cdt - gt)) + (hdc && hdc !== gt ? '; giá hợp đồng sau phụ lục cuối cùng' + (plDs.length ? ' (' + plDs.join(', ') + ')' : '') + ' là ' + fmt(hdc) + ', cũng khác giá trị đề nghị ' + fmt(Math.abs(cdt - hdc)) : '; hồ sơ không có bản gốc phụ lục hợp đồng điều chỉnh giá') + '. Chuyên viên rà soát và chốt giá trị thẩm tra.', cdt - gt, r.ref_id);
});
nhomR12.forEach(function (n) {
  const g = n.g;
  n.rows.forEach(function (r) {
    // Chênh từ 1.000 đồng trở xuống là do chủ đầu tư làm tròn nghìn đồng, không đề xuất (người dùng chốt 15/12/2026)
    const dx = deXuatR12[kDong(r)], ver = vf(r); if (dx === undefined || dx === ver || (ver !== null && Math.abs(dx - ver) <= 1000)) { return; }
    add('R12', 'Trung bình', kDong(r), 'Gói ' + (g.goi || '') + ' "' + g.ten + '" (hợp đồng ' + (g.hop_dong || '') + ') gộp xây dựng và thiết bị, hai khoản mục riêng trong tổng mức đầu tư. ' + (g.nguon ? 'Hợp đồng không ghi tách cơ cấu giá; phần thiết bị lấy theo ' + g.nguon + (g.luu_y ? ' (' + g.luu_y + ')' : '') + ': phần xây dựng ' : 'Hợp đồng ghi phần xây dựng ') + fmt(Number(g.xd)) + ' đồng, phần thiết bị ' + fmt(Number(g.tb)) + ' đồng. Thẩm tra tách phần thiết bị của giá hợp đồng sang khoản mục thiết bị, phần còn lại của ' + fmt(n.T) + ' đồng chủ đầu tư đề nghị cho gói là chi phí xây dựng: khoản mục "' + r.name + '" là ' + fmt(dx) + ' đồng; đang ghi ' + fmt(ver) + ' đồng (lệch ' + fmt(dx - ver) + ', tổng gói không đổi; số đã thanh toán của gói chuyển theo).', dx - ver, r.ref_id);
  });
});
// R14 (người dùng chốt 08/12/2026, thay quy tắc "cột dự toán theo Mẫu 04" cùng ngày): cột Tổng dự toán được duyệt (approved_budget_vnd) lấy theo hồ sơ,
// tức quyết định phê duyệt (điều chỉnh) dự toán mới nhất (pb.du_toan, pb.rows[].dt; WF-0 Dat_Du_Toan_Raw ghi vào Raw_Chi_Phi_CDT); số Mẫu 04/QTDA của chủ đầu tư
// giữ ở cột du_toan_mau04_vnd (dòng chưa có cột du_toan_nguon thì approved_budget_vnd vẫn là số Mẫu 04). Mẫu 04 khác quyết định thì cảnh báo Cao.
// Hồ sơ không có quyết định dự toán: cột dự toán đang theo Mẫu 04, cảnh báo R09. Lệch dưới 1.000 đồng coi là làm tròn.
(function () {
  const dj = pb.du_toan;
  if ((!dj || !dj.nhom) && cp.some(function (r) { return num(r.approved_budget_vnd) !== null && num(r.approved_budget_vnd) !== 0; })) { add('R09', 'Trung bình', 'du-toan-chua-co-qd', 'Dự toán: chưa đọc được quyết định phê duyệt (điều chỉnh) dự toán hoặc quyết định phê duyệt dự án có dự toán trong hồ sơ; cột Tổng dự toán được duyệt (Phụ lục 02, các quy tắc vượt dự toán R02, R03) đang lấy theo Mẫu 04/QTDA của chủ đầu tư.', null, (bangCP.length ? bangCP[0].ref : '')); }
  if (!dj || !dj.nhom || !cp.length) { return; }
  const m04 = function (r) { return String(r.du_toan_nguon === null || r.du_toan_nguon === undefined ? '' : r.du_toan_nguon).trim() !== '' ? num(r.du_toan_mau04_vnd) : num(r.approved_budget_vnd); };
  const catDT = function (name) {
    const n = String(name || '').normalize('NFC').toLowerCase(); if (!n) { return null; }
    if (/dự phòng/.test(n)) { return 'DP'; } if (/quản lý dự án|qlda/.test(n)) { return 'QLDA'; } if (/tư vấn/.test(n)) { return 'TV'; }
    if (/bồi thường|tái định cư|giải phóng mặt bằng|gpmb/.test(n)) { return 'BT'; } if (/xây dựng và thiết bị|xây lắp/.test(n)) { return 'XD'; } if (/thiết bị/.test(n)) { return 'TB'; } if (/xây dựng/.test(n)) { return 'XD'; } if (/khác/.test(n)) { return 'KHAC'; }
    return null;
  };
  const TEN = { BT: 'Bồi thường, hỗ trợ, tái định cư', XD: 'Xây dựng', TB: 'Thiết bị', QLDA: 'Quản lý dự án', TV: 'Tư vấn', KHAC: 'Chi phí khác', DP: 'Dự phòng' };
  // Mẫu 04 theo khoản mục: số ở dòng nhóm, nhóm không ghi số thì cộng dòng con; dòng không thuộc nhóm nào xếp theo tên
  const m = {}, s = {}; let coSo = false;
  const cong = function (cat, v) { if (!cat || v === null) { return; } m[cat] = (m[cat] || 0) + v; coSo = true; };
  nhomRows.forEach(function (g) { const con = detail.filter(function (r) { return String(r.parent_code) === String(g.code); }); const v = m04(g) !== null && m04(g) !== 0 ? m04(g) : (con.some(function (r) { return m04(r) !== null; }) ? con.reduce(function (a, r) { return a + (m04(r) || 0); }, 0) : null); cong(catDT(g.name), v); });
  detail.forEach(function (r) { if (!maNhom[String(r.parent_code)]) { cong(catDT(r.name), m04(r)); } });
  Object.keys(dj.nhom).forEach(function (c) { const v = num(dj.nhom[c]); if (v !== null) { s[c] = v; } });
  // Một bên tách thiết bị, bên kia gộp "xây dựng và thiết bị": so phần gộp
  let gop = false;
  if ((m.TB === undefined) !== (s.TB === undefined) && (m.XD !== undefined || s.XD !== undefined)) { gop = true; [m, s].forEach(function (o) { if (o.TB !== undefined) { o.XD = (o.XD || 0) + o.TB; delete o.TB; } }); }
  const lech = [];
  ['BT', 'XD', 'TB', 'QLDA', 'TV', 'KHAC', 'DP'].forEach(function (c) {
    const a = m[c] || 0, b = s[c] || 0; if (Math.abs(a - b) < 1000) { return; }
    lech.push((c === 'XD' && gop ? 'Xây dựng và thiết bị' : TEN[c]) + ': Mẫu 04 ' + fmt(a) + ', quyết định ' + fmt(b) + ' (chênh ' + (a - b > 0 ? '+' : '') + fmt(a - b) + ')');
  });
  const tM = tongRow && m04(tongRow) !== null ? m04(tongRow) : Object.keys(m).reduce(function (x, c) { return x + m[c]; }, 0);
  const tS = num(dj.tong);
  if (tS !== null && Math.abs(tS - tM) >= 1000) { lech.unshift('Tổng dự toán: Mẫu 04 ' + fmt(tM) + ', quyết định ' + fmt(tS) + ' (chênh ' + (tM - tS > 0 ? '+' : '') + fmt(tM - tS) + ')'); }
  // Dòng chi tiết: dự toán ghi ở Mẫu 04 khác dự toán chi tiết của hồ sơ dự toán (WF-0 ghép dòng)
  // Liệt kê tối đa 20 dòng chi tiết, còn lại ghi số dòng
  const lechCT = [];
  detail.forEach(function (r) { const p = pb.rows[khoaDong(r)]; const a = m04(r); if (!p || p.dt === undefined || a === null || a === 0 || Math.abs(a - num(p.dt)) < 1000) { return; } lechCT.push('dòng "' + String(r.name || '').slice(0, 80) + '": Mẫu 04 ' + fmt(a) + ', hồ sơ dự toán ' + fmt(num(p.dt))); });
  lechCT.slice(0, 20).forEach(function (x) { lech.push(x); }); if (lechCT.length > 20) { lech.push('và ' + (lechCT.length - 20) + ' dòng chi tiết khác'); }
  if (!coSo && tS !== null) { lech.push('Mẫu 04 không ghi cột Tổng dự toán'); }
  if (!lech.length) { return; }
  const trung34 = coSo && nhomRows.length > 0 && nhomRows.every(function (g) { return m04(g) === num(g.tmdt_vnd); }) && cp.some(function (r) { return num(r.tmdt_vnd) !== null && num(r.tmdt_vnd) !== 0; });
  add('R14', 'Cao', 'du-toan-mau04', 'Tổng dự toán được duyệt theo Mẫu 04/QTDA của chủ đầu tư KHÔNG KHỚP dự toán tại quyết định ' + (dj.nguon || '') + ' (đọc từ hồ sơ scan, quyết định phê duyệt/điều chỉnh dự toán mới nhất): ' + lech.join('; ') + '.' + (trung34 ? ' Cột 4 (Tổng dự toán) của Mẫu 04 ghi trùng hệt cột 3 (Tổng mức đầu tư): chủ đầu tư có thể chưa cập nhật dự toán điều chỉnh.' : '') + ' Hệ thống đã lấy Tổng dự toán được duyệt theo quyết định (cột approved_budget_vnd, dùng cho Phụ lục 02 và các quy tắc vượt dự toán R02, R03); số Mẫu 04 giữ ở cột du_toan_mau04_vnd. Đề nghị chủ đầu tư rà soát, lập lại Mẫu 04 theo quyết định dự toán mới nhất.', tS !== null ? tM - tS : null, (bangCP.length ? bangCP[0].ref : ''));
})();
(pb.canh_bao || []).filter(function (c) { return !/^Tong da thanh toan theo Mau 07/.test(c) && !/^DU TOAN: dong .* o bang chi phi cua CDT/.test(c); }).map(function (c) { return String(c).replace(/; Phu luc 02 them dong chi ghi cot 3$/, ''); }).forEach(function (c, i) { add('R09', /^VAN BAN KHAC DU AN/.test(c) ? 'Cao' : 'Thấp', 'phan-bo-' + (i + 1), 'Phân bổ giá trúng thầu/thanh toán: ' + c, null, ''); });
// Cảnh báo của danh mục văn bản (Phụ lục 01): dẫn chiếu mâu thuẫn, ngày/giá trị lệch giữa bản gốc và dẫn chiếu
(function () { let dm = {}; try { dm = JSON.parse(da.danh_muc_vb_json || '{}'); } catch (e) { } (dm.canh_bao || []).forEach(function (c, i) { if (/^GOI KHONG CO TRONG KHLCNT/.test(c)) { add('R09', 'Trung bình', 'goi-ngoai-khlcnt-' + String(c).replace(/^GOI KHONG CO TRONG KHLCNT:\s*/, '').split(' (theo ')[0].normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60), 'Danh mục văn bản: ' + c, null, ''); return; } add('R09', /^DAN CHIEU MAU THUAN/.test(c) ? 'Trung bình' : 'Thấp', 'danh-muc-' + (i + 1), 'Danh mục văn bản: ' + c, null, ''); });
  // Thiếu nhóm hồ sơ đầu vào (10 nhóm, người dùng chốt 05/12/2026); mức Thấp là ghi chú kỹ thuật
  (dm.thieu_nhom || []).forEach(function (f) { add('R09', f.muc || 'Trung bình', 'thieu-ho-so-' + f.ma, 'Hồ sơ đầu vào: ' + f.noi_dung, null, ''); }); })();
// Bộ mẫu biểu báo cáo quyết toán theo Điều 4 Thông tư 73/2026/TT-BTC (người dùng chốt 14/12/2026): WF-0 ghi mau_qtda_co (vd "01, 02, 03"; "khong" khi không có mẫu nào).
// Dự án hoàn thành, dừng thực hiện có khối lượng (khoản 1): Mẫu 01–07. Hồ sơ có Mẫu 08 (dự án quy hoạch, chuẩn bị đầu tư, dừng thực hiện chưa có khối lượng, khoản 2): Mẫu 03, 07, 08.
(function () {
  const TEN = { '01': 'Báo cáo tổng hợp quyết toán vốn đầu tư dự án', '02': 'Danh mục văn bản', '03': 'Bảng đối chiếu số liệu', '04': 'Chi tiết chi phí đầu tư đề nghị quyết toán', '05': 'Chi tiết giá trị tài sản hình thành', '06': 'Chi tiết giá trị vật tư, vật liệu, thiết bị tồn đọng', '07': 'Tình hình công nợ của dự án', '08': 'Báo cáo quyết toán vốn đầu tư dự án quy hoạch, chuẩn bị đầu tư, dừng thực hiện chưa có khối lượng' };
  const sMau = String(da.mau_qtda_co === undefined || da.mau_qtda_co === null ? '' : da.mau_qtda_co).trim();
  if (!sMau) { add('R09', 'Thấp', 'chua-xac-dinh-bo-mau', 'Thong_Tin_Du_An chua co khoa mau_qtda_co (du lieu WF-0 cu): chua kiem tra du bo mau bieu theo Dieu 4 TT 73/2026/TT-BTC; chay lai WF-0.', null, ''); return; }
  const co = sMau === 'khong' ? [] : sMau.split(/[,;\s]+/).filter(function (k) { return /^\d{2}$/.test(k); });
  const la08 = co.indexOf('08') >= 0;
  const can = la08 ? ['03', '07', '08'] : ['01', '02', '03', '04', '05', '06', '07'];
  can.filter(function (k) { return co.indexOf(k) < 0; }).forEach(function (k) {
    add('R09', 'Trung bình', 'thieu-mau-' + k, 'Hồ sơ chưa có Mẫu số ' + k + '/QTDA (' + TEN[k] + ') theo khoản ' + (la08 ? 2 : 1) + ' Điều 4 Thông tư số 73/2026/TT-BTC. Chuyên viên kiểm tra hồ sơ giấy; thiếu thì đề nghị chủ đầu tư bổ sung (Chấp nhận = đưa vào báo cáo, Bỏ qua = hồ sơ giấy đã có).', null, '');
  });
  if (la08) {
    const lan = ['01', '04', '05', '06'].filter(function (k) { return co.indexOf(k) >= 0; });
    add('R09', 'Cao', 'mau-08', 'Hồ sơ lập theo Mẫu số 08/QTDA (Thông tư số 73/2026/TT-BTC): dự án quy hoạch, dự án chuẩn bị đầu tư hoặc dự án dừng thực hiện chưa có khối lượng thi công xây dựng, lắp đặt thiết bị được nghiệm thu (khoản 2 Điều 7 Nghị định số 193/2026/NĐ-CP), thẩm tra theo nội dung tại Điều 18 Nghị định số 193/2026/NĐ-CP. WF-C chưa có mẫu báo cáo riêng cho loại dự án này: chuyên viên lập hoặc rà soát toàn bộ báo cáo, dự thảo quyết định bằng tay.' + (lan.length ? ' Hồ sơ đồng thời có ' + lan.map(function (k) { return 'Mẫu số ' + k + '/QTDA'; }).join(', ') + ' (bộ mẫu của dự án hoàn thành): kiểm tra chủ đầu tư dùng đúng bộ mẫu.' : ''), null, '');
  }
  // Mẫu 06/QTDA: có giá trị vật tư, thiết bị tồn đọng thì chuyên viên quyết cách xử lý; có mẫu mà chưa đọc được số thì báo để xem tay
  const vt = num(da.vat_tu_ton_dong_vnd);
  let j6 = {}; try { j6 = JSON.parse(da.vat_tu_ton_dong_json || '{}'); } catch (e) { }
  if (co.indexOf('06') >= 0 && vt !== null && vt > 0) {
    const ds6 = (Array.isArray(j6.ds) ? j6.ds : []).slice(0, 8).map(function (r) { return String(r.ten || '').slice(0, 60) + (num(r.gia_tri_con_lai_vnd) !== null ? ' ' + fmt(num(r.gia_tri_con_lai_vnd)) : '') + (r.don_vi ? ' (' + String(r.don_vi).slice(0, 40) + ')' : ''); });
    add('R09', 'Trung bình', 'vat-tu-ton-dong', 'Mẫu số 06/QTDA: chủ đầu tư kê khai vật tư, vật liệu, thiết bị tồn đọng, giá trị còn lại ' + fmt(vt) + ' đồng (giao đơn vị tiếp nhận ' + fmt(num(j6.giao_tiep_nhan_vnd) || 0) + ' đồng; xử lý theo quy định ' + fmt(num(j6.xu_ly_vnd) || 0) + ' đồng)' + (ds6.length ? ': ' + ds6.join('; ') + ((j6.ds || []).length > 8 ? '; …' : '') : '') + '. Chuyên viên kiểm tra số lượng, giá trị còn lại, đơn vị tiếp nhận hoặc phương án xử lý trước khi ghi vào mục vật tư, thiết bị tồn đọng của báo cáo và dự thảo quyết định (Chấp nhận = dùng số này).' + ((j6.canh_bao || []).length ? ' Lưu ý: ' + j6.canh_bao.join('; ') + '.' : ''), vt, '');
  } else if (co.indexOf('06') >= 0 && vt === null) {
    add('R09', 'Trung bình', 'mau-06-chua-doc', 'Hồ sơ có Mẫu số 06/QTDA nhưng hệ thống chưa đọc được giá trị vật tư, vật liệu, thiết bị tồn đọng' + ((j6.canh_bao || []).length ? ' (' + j6.canh_bao.join('; ') + ')' : '') + '. Chuyên viên xem Mẫu 06 trong hồ sơ, ghi số vào mục vật tư, thiết bị tồn đọng của báo cáo; hoặc xóa dữ liệu file chứa Mẫu 06 (WF-X, chi_ref_id) rồi chạy lại WF-0 để đọc lại.', null, '');
  }
})();
const tCDT = tongRow && num(tongRow.cdt_settlement_vnd) !== null ? num(tongRow.cdt_settlement_vnd) : sumK(detail, 'cdt_settlement_vnd');
const tTT = detail.reduce(function (a, r) { return a + vf(r); }, 0);
const tDT = tongRow && num(tongRow.approved_budget_vnd) !== null ? num(tongRow.approved_budget_vnd) : sumK(detail, 'approved_budget_vnd');
let tPaid = tongRow && num(tongRow.paid_amount_vnd) !== null ? num(tongRow.paid_amount_vnd) : sumK(detail, 'paid_amount_vnd');
let nguonPaid = 'Raw_Chi_Phi_CDT';
// Bảng chi phí Mẫu 04/QTDA không có cột đã thanh toán: lấy số đã giải ngân lũy kế theo Mẫu 03/QTDA (WF-0 ghi vào Thong_Tin_Du_An)
if (coTTDong) { tPaid = sumK(detail, 'paid_amount_vnd'); nguonPaid = 'Mau 07/QTDA theo tung dong'; }
else if (tPaid === 0 && num(da.da_giai_ngan_vnd) !== null) { tPaid = num(da.da_giai_ngan_vnd); nguonPaid = 'Mau 03/QTDA (da_giai_ngan_vnd)'; }
if (tDT > 0 && tTT > tDT) { add('R02', 'Cao', 'TONG', 'Tổng giá trị thẩm tra ' + fmt(tTT) + ' vượt tổng mức đầu tư được duyệt ' + fmt(tDT) + ' là ' + fmt(tTT - tDT) + '.', tTT - tDT, ''); }
const tVon = nv.reduce(function (a, r) { return a + z(r.amount_vnd); }, 0);
if (nv.length === 0) { add('R09', 'Trung bình', 'thieu-nguon-von', 'Chưa có dữ liệu nguồn vốn (tab Nguon_Von).', null, ''); }
else if (tVon < tTT) { add('R05', 'Cao', 'nguon-von', 'Tổng nguồn vốn ' + fmt(tVon) + ' nhỏ hơn giá trị quyết toán đề nghị ' + fmt(tTT) + ', thiếu ' + fmt(tTT - tVon) + '.', tTT - tVon, ''); }
if (vn.length === 0) { add('R09', 'Trung bình', 'thieu-von-theo-nam', 'Chưa có dữ liệu vốn bố trí/thanh toán theo năm (tab Von_Theo_Nam).', null, ''); }
else {
  const tn = vn.reduce(function (a, r) { return a + z(r.von_thanh_toan_vnd); }, 0);
  if (tPaid > 0 && tn !== tPaid) {
    if (coTTDong) { add('R05', 'Trung bình', 'von-theo-nam', 'Số đã thanh toán cộng từng hợp đồng theo Mẫu số 07/QTDA (' + fmt(tPaid) + ' đồng) khác số vốn đã giải ngân theo Mẫu số 03/QTDA (' + fmt(tn) + ' đồng), lệch ' + fmt(tn - tPaid) + ' đồng. Hệ thống không tự điều chỉnh công nợ: chuyên viên đối chiếu, đề nghị chủ đầu tư cập nhật Mẫu số 07/QTDA (Thông tư 73/2026/TT-BTC) rồi chạy lại.', tn - tPaid, ''); }
    else { add('R05', 'Trung bình', 'von-theo-nam', 'Tổng vốn thanh toán các năm ' + fmt(tn) + ' khác số đã thanh toán trong bảng chi phí ' + fmt(tPaid) + ', lệch ' + fmt(tn - tPaid) + '.', tn - tPaid, ''); }
  }
}
['ten_du_an', 'chu_dau_tu', 'nhom_du_an', 'qd_phe_duyet_du_an', 'dia_diem', 'thoi_gian_thuc_hien'].forEach(function (k) {
  if (da[k] === undefined || da[k] === '') { add('R09', 'Thấp', 'thieu-' + k, 'Thiếu thông tin dự án: ' + k + ' (tab Thong_Tin_Du_An).', null, ''); }
});
const thang = function (a, b) {
  const x = String(a || '').split('-'), y = String(b || '').split('-');
  if (x.length < 3 || y.length < 3) { return null; }
  return (Number(y[0]) - Number(x[0])) * 12 + (Number(y[1]) - Number(x[1])) + (Number(y[2]) - Number(x[2])) / 30;
};
const nhom = String(da.nhom_du_an || '').toUpperCase().replace('NHÓM', '').trim();
const gh = { QG: 9, A: 9, B: 6, C: 4 };
const m = thang(da.ngay_hoan_thanh, da.ngay_nop_ho_so);
if (m !== null && gh[nhom] !== undefined) {
  if (m > gh[nhom]) { add('R11', 'Trung bình', 'lap-ho-so', 'Thời hạn lập hồ sơ quyết toán ' + (Math.round(m * 10) / 10) + ' tháng, quá hạn ' + gh[nhom] + ' tháng theo Điều 21 Nghị định 193/2026/NĐ-CP (cần đối chiếu văn bản chính thức).', null, ''); }
} else {
  const thieuR11 = [];
  if (!String(da.ngay_hoan_thanh || '').trim()) { thieuR11.push('ngày hoàn thành (ngay_hoan_thanh: cần biên bản nghiệm thu hoàn thành công trình đưa vào sử dụng)'); }
  if (!String(da.ngay_nop_ho_so || '').trim()) { thieuR11.push('ngày nộp hồ sơ (ngay_nop_ho_so: theo tờ trình đề nghị quyết toán)'); }
  if (gh[nhom] === undefined) { thieuR11.push('nhóm dự án (nhom_du_an: A, B hoặc C)'); }
  add('R11', da.ngay_hoan_thanh ? 'Thấp' : 'Trung bình', 'thieu-ngay', 'Chưa kiểm tra được thời hạn lập hồ sơ quyết toán theo Điều 21 Nghị định 193/2026/NĐ-CP: thiếu ' + thieuR11.join('; ') + '. Đề nghị chủ đầu tư bổ sung hoặc chuyên viên nhập vào Thong_Tin_Du_An.', null, '');
}
// R16 (người dùng chốt 16/12/2026): báo cáo kiểm toán độc lập là nguồn độc lập, báo thực tế theo báo cáo kiểm toán, không lấy theo chủ đầu tư.
// WF-0 ghép từng dòng kết quả kiểm toán vào dòng chi phí (pb.rows[].kt) và kiểm báo cáo có tự khớp không (pb.kt.mau_thuan).
// Kết quả thẩm tra khác kết quả kiểm toán (lệch > 1.000 đồng) thì nêu rõ "báo cáo kiểm toán chưa phù hợp"; chuyên viên nhận xét thêm trong báo cáo.
if (pb.kt && typeof pb.kt === 'object') (function () {
  const K = pb.kt, nhanKT = 'Báo cáo kiểm toán' + (K.so ? ' số ' + K.so : '') + (K.ngay ? ' ngày ' + String(K.ngay).split('-').reverse().join('/') : '') + (K.don_vi ? ' của ' + K.don_vi : '');
  const lechKT = function (a, b) { return a !== null && b !== null && Math.abs(a - b) > 1000; };
  const ktCua = function (r) { const p = pb.rows[khoaDong(r)]; return p && p.kt !== undefined ? { kt: num(p.kt), ten: p.kt_ten || '' } : null; };
  const conCua = function (g) { return detail.filter(function (r) { return String(r.parent_code) === String(g.code); }); };
  const ttCua = function (r) { if (isTong(r)) { return tTT; } if (isSum(r)) { const c = conCua(r); return c.length ? c.reduce(function (a, x) { return a + vf(x); }, 0) : vf(r); } return vf(r); };
  const cdtCua = function (r) { if (isTong(r)) { return tCDT; } if (isSum(r) && num(r.cdt_settlement_vnd) === null) { return sumK(conCua(r), 'cdt_settlement_vnd'); } return z(r.cdt_settlement_vnd); };
  const tenDong = function (r) { return (isTong(r) ? 'tổng cộng' : 'dòng ' + (r.code ? r.code + ' ' : '') + '"' + String(r.name || '').slice(0, 80) + '"'); };
  const soSanh = function (r, a) {
    const tt = ttCua(r), cd = cdtCua(r), kk = isTong(r) ? 'TONG' : khoaKM(r);
    const dongBC = a.ten && !isTong(r) && String(a.ten).slice(0, 40) !== String(r.name || '').slice(0, 40) ? ' (báo cáo kiểm toán ghi dòng "' + String(a.ten).slice(0, 80) + '")' : '';
    if (a.kt === null) {
      if (tt > 1000) { add('R16', 'Trung bình', 'kiem-toan|' + kk, 'Báo cáo kiểm toán chưa phù hợp: ' + nhanKT + ' không ghi kết quả kiểm toán ở ' + tenDong(r) + dongBC + ', trong khi kết quả thẩm tra là ' + fmt(tt) + ' đồng (chủ đầu tư đề nghị ' + fmt(cd) + ' đồng).', tt, K.ref || ''); }
      return;
    }
    const cdtKhac = lechKT(cd, a.kt) ? ' Giá trị chủ đầu tư đề nghị quyết toán trong hồ sơ nộp Sở ' + fmt(cd) + ' đồng, chênh ' + fmt(cd - a.kt) + ' đồng so với kết quả kiểm toán (hồ sơ chủ đầu tư chưa lập theo số kiểm toán).' : ' Giá trị chủ đầu tư đề nghị quyết toán ' + fmt(cd) + ' đồng (theo số kiểm toán).';
    if (lechKT(tt, a.kt)) { add('R16', 'Cao', 'kiem-toan|' + kk, 'Báo cáo kiểm toán chưa phù hợp: ' + tenDong(r) + dongBC + ', kết quả kiểm toán ' + fmt(a.kt) + ' đồng, kết quả thẩm tra ' + fmt(tt) + ' đồng, chênh lệch (thẩm tra - kiểm toán) ' + fmt(tt - a.kt) + ' đồng (' + nhanKT + ').' + (dongPhi && r === dongPhi && num(r.verified_settlement_vnd) === null ? ' Giá trị thẩm tra là chi phí thẩm tra, phê duyệt quyết toán tính lại theo Điều 20 Nghị định số 193/2026/NĐ-CP.' : '') + cdtKhac, tt - a.kt, K.ref || ''); }
    else if (lechKT(cd, a.kt)) { add('R16', 'Trung bình', 'kiem-toan|' + kk, 'Hồ sơ chủ đầu tư nộp Sở chưa theo số kiểm toán: ' + tenDong(r) + dongBC + ', kết quả kiểm toán ' + fmt(a.kt) + ' đồng, chủ đầu tư đề nghị ' + fmt(cd) + ' đồng; kết quả thẩm tra ' + fmt(tt) + ' đồng bằng kết quả kiểm toán (' + nhanKT + ').', cd - a.kt, K.ref || ''); }
  };
  // dòng con và dòng không thuộc nhóm; dòng nhóm chỉ so khi không dòng con nào có số kiểm toán (báo cáo kiểm toán chỉ ghi theo khoản mục)
  const coKTCon = function (g) { return conCua(g).some(function (x) { return ktCua(x); }); };
  cp.forEach(function (r) {
    if (isTong(r)) { return; }
    const a = ktCua(r);
    if (isSum(r)) {
      if (coKTCon(r)) { return; }
      if (a) { soSanh(r, a); }
      else if (cdtCua(r) > 0 || ttCua(r) > 0) { add('R16', 'Trung bình', 'kiem-toan-thieu|' + khoaKM(r), nhanKT + ' không có dòng tương ứng với ' + tenDong(r) + ' (chủ đầu tư đề nghị ' + fmt(cdtCua(r)) + ' đồng, thẩm tra ' + fmt(ttCua(r)) + ' đồng): chuyên viên đối chiếu báo cáo kiểm toán.', null, K.ref || ''); }
      return;
    }
    if (a) { soSanh(r, a); return; }
    // dòng con chưa có số kiểm toán: chỉ báo khi báo cáo kiểm toán ghi chi tiết đến dòng con của nhóm này (dòng con khác đã ghép)
    const g = maNhom[String(r.parent_code)];
    const nhomCoKT = g ? coKTCon(g) : !!K.co_chi_tiet;
    if (nhomCoKT && (z(r.cdt_settlement_vnd) > 0 || vf(r) > 0)) {
      add('R16', 'Trung bình', 'kiem-toan-thieu|' + khoaKM(r), nhanKT + ' không có dòng tương ứng với ' + tenDong(r) + ' (chủ đầu tư đề nghị ' + fmt(z(r.cdt_settlement_vnd)) + ' đồng, thẩm tra ' + fmt(vf(r)) + ' đồng): chuyên viên đối chiếu báo cáo kiểm toán.', null, K.ref || '');
    }
  });
  // tổng: dòng tổng của bảng chi phí đã ghép số kiểm toán; không có thì tổng giá trị kiểm toán của báo cáo
  const aT = tongRow ? ktCua(tongRow) : null;
  const tKT = aT && aT.kt !== null ? aT.kt : num(K.tong_kt);
  if (tKT !== null) { soSanh(tongRow || { code: 'TONG', name: 'Tổng cộng' }, { kt: tKT, ten: '' }); }
  (K.chua_ghep || []).forEach(function (x) {
    add('R16', 'Trung bình', 'kiem-toan-chua-ghep|' + String(x.ma || '') + '-' + String(x.ten || '').slice(0, 30), nhanKT + ': dòng ' + (x.ma ? x.ma + ' ' : '') + '"' + String(x.ten || '').slice(0, 80) + '" (kết quả kiểm toán ' + (num(x.kt) === null ? 'không ghi' : fmt(num(x.kt)) + ' đồng') + ') không có dòng chi phí tương ứng trong hồ sơ chủ đầu tư nộp Sở: chuyên viên đối chiếu, ghi số kiểm toán vào Phụ lục 02 cột 8 trên file xuất.', num(x.kt), K.ref || '');
  });
  (K.mau_thuan || []).forEach(function (s, i) {
    add('R16', 'Trung bình', 'kiem-toan-mau-thuan-' + (i + 1), 'Báo cáo kiểm toán chưa phù hợp, số liệu trong báo cáo không tự khớp (' + nhanKT + '): ' + s, null, K.ref || '');
  });
})();
// R15 (người dùng chốt 12/12/2026, G4): mẫu báo cáo 12/2026 mục III.2.3 ghi "thanh toán qua Kho bạc Nhà nước theo quy định tại Nghị định số 254/2025/NĐ-CP";
// chuyên viên chọn giữ Nghị định 254/2025 (▼ Chấp nhận) hay dùng Nghị định 193/2026 (ghi 193 vào y_kien_cv). Dòng R15 không gửi AI rà soát (WF-R bỏ qua), WF-C đọc lựa chọn.
add('R15', 'Thấp', 'nghi-dinh-thanh-toan', 'Nhận xét mục III.2.3 báo cáo thẩm tra (mẫu 12/2026) ghi: vốn đầu tư thanh toán qua Kho bạc Nhà nước theo quy định tại Nghị định số 254/2025/NĐ-CP ngày 26/9/2025 của Chính phủ. Chọn nghị định đưa vào báo cáo: Nghị định số 254/2025/NĐ-CP hoặc Nghị định số 193/2026/NĐ-CP ngày 01/6/2026 của Chính phủ.', null, '');
// Ghi chú kỹ thuật (không cần chuyên viên quyết): lệch ngày/giá trị giữa bản gốc và dẫn chiếu, ghi chú ghép giá gói thầu, thanh toán,
// tổng nhóm không vượt dự toán, chưa nhập số thẩm tra. Chuyển sang Run_Log; Findings chỉ giữ dòng cần quyết.
const laKyThuat = function (f) {
  const id = String(f.finding_id), m = String(f.message || '');
  if (/\|danh-muc-\d+$/.test(id)) { return !/DAN CHIEU MAU THUAN/.test(m); }
  if (/\|thieu-ho-so-/.test(id)) { return f.severity === 'Thấp'; }
  if (/\|phan-bo-\d+$/.test(id)) { return !/VAN BAN KHAC DU AN|Mau 07: dong \d+ ghi ten don vi|DON VI NGHIN DONG|NGAY HOAN THANH KHONG DUNG DUOC|chua doc duoc co cau gia hop dong/.test(m); }
  if (/\|chua-co-cot-tham-tra$/.test(id)) { return true; }
  if (/\|chua-xac-dinh-bo-mau$/.test(id)) { return true; }
  if (f.rule_id === 'R02' && f.severity === 'Thấp') { return true; }
  return false;
};
const kyThuat = fl.filter(laKyThuat);
const khoaR04 = {}; fl.forEach(function (f) { if (f.rule_id === 'R04') { khoaR04[String(f.finding_id).split('|').slice(2).join('|')] = true; } });
// R01 của dòng chi phí thẩm tra, phê duyệt quyết toán trùng với R04 (WF-C cũng chỉ dùng R04): không đưa vào Findings
const canQuyet = fl.filter(function (f) { return !laKyThuat(f) && !(f.rule_id === 'R01' && khoaR04[String(f.finding_id).split('|').slice(2).join('|')]); });
// Câu hỏi cho chuyên viên: ▼ chọn ở cột status (Chấp nhận = đưa vào báo cáo như kết luận; Bỏ qua = không nêu); ý kiến khác ghi ở y_kien_cv (status tự thành Ý kiến riêng)
const CHON = '▼ Chấp nhận: đưa vào báo cáo. Bỏ qua: không nêu. Ý kiến khác: ghi vào y_kien_cv.';
const hoi = function (f) {
  const r = f.rule_id, m = String(f.message || ''), id = String(f.finding_id);
  if (/\|bang-chi-phi\|/.test(id)) { return '▼ Chấp nhận: dùng bảng chi phí này (chỉ Chấp nhận một bảng; chạy lại WF-B sau khi đổi). Bỏ qua: không dùng bảng này.'; }
  if (r === 'R16' && /Báo cáo kiểm toán chưa phù hợp|chưa theo số kiểm toán/.test(m)) { return '▼ Chấp nhận: báo cáo thẩm tra nêu báo cáo kiểm toán chưa phù hợp ở nội dung này (chuyên viên nhận xét thêm trong báo cáo). Bỏ qua: không nêu. Ý kiến khác: ghi vào y_kien_cv.'; }
  if (r === 'R16') { return '▼ Chấp nhận: báo cáo thẩm tra nêu nội dung này, đề nghị chủ đầu tư, đơn vị kiểm toán giải trình. Bỏ qua: đã đối chiếu, không nêu. Ý kiến khác: ghi vào y_kien_cv.'; }
  if (r === 'R15') { return '▼ Chấp nhận: giữ Nghị định số 254/2025/NĐ-CP như mẫu. Dùng Nghị định số 193/2026/NĐ-CP: ghi 193 vào y_kien_cv (dòng này không gửi AI rà soát).'; }
  if (r === 'R04') { return '▼ Chấp nhận chi phí thẩm tra, phê duyệt quyết toán tính lại ' + fmt(phiTinh) + ' đồng? Không đồng ý: ghi số chốt và căn cứ vào y_kien_cv.'; }
  if (r === 'R05' && /đã thanh toán/.test(m)) { return '▼ Chấp nhận: số đã thanh toán đúng, phần vượt thành khoản phải thu. Số đã thanh toán khác: ghi số đúng và căn cứ vào y_kien_cv.'; }
  if (r === 'R12') { return '▼ Chấp nhận: khoản mục thiết bị = phần thiết bị của giá hợp đồng, khoản mục xây dựng = phần còn lại của gói; số đã thanh toán của gói chia theo giá trị thẩm tra (chuyển theo). Bỏ qua: giữ phân bổ của chủ đầu tư. Số khác: ghi vào y_kien_cv.'; }
  if (r === 'R06' && /khác giá trúng thầu \(giá hợp đồng đầu tiên\)/.test(m)) { return '▼ Chấp nhận: giá trị thẩm tra bằng giá trị đề nghị quyết toán; báo cáo nêu chênh lệch so với giá trúng thầu và kiến nghị chủ đầu tư giải trình. Bỏ qua: không nêu. Số thẩm tra khác hoặc nguyên nhân chênh lệch: ghi vào y_kien_cv.'; }
  if (/\|du-toan-chua-co-qd$/.test(id)) { return '▼ Chấp nhận: kiến nghị chủ đầu tư bổ sung quyết định phê duyệt (điều chỉnh) dự toán; dự toán tạm theo Mẫu 04. Bỏ qua: số Mẫu 04 đúng (đã đối chiếu quyết định trên hồ sơ giấy). Số dự toán khác: ghi vào y_kien_cv.'; }
  if (r === 'R14') { return '▼ Chấp nhận: kiến nghị chủ đầu tư lập lại Mẫu 04 theo quyết định dự toán (WF-C ghi ở sheet Phát hiện của phụ lục, chưa tự đưa vào thân báo cáo). Bỏ qua: không nêu. Quyết định đọc sai (số dự toán đúng khác): ghi số đúng và căn cứ vào y_kien_cv.'; }
  if (r === 'R01' || r === 'R06' || r === 'R02') { return CHON + ' (ví dụ số thẩm tra khác và căn cứ).'; }
  if (r === 'R11' && /thieu-ngay$/.test(id)) { return '▼ Chấp nhận: kiến nghị chủ đầu tư bổ sung hồ sơ để xác định thời hạn. Bỏ qua: không nêu.'; }
  if (r === 'R11') { return '▼ Chấp nhận: nêu việc lập hồ sơ quyết toán quá thời hạn trong báo cáo. Bỏ qua: không nêu (ví dụ ngày hoàn thành chưa đúng).'; }
  if (/GOI KHONG CO TRONG KHLCNT/.test(m)) { return '▼ Chấp nhận: kiến nghị chủ đầu tư giải trình, bổ sung QĐ phê duyệt (điều chỉnh) kế hoạch lựa chọn nhà thầu có gói thầu này. Bỏ qua: gói đã có trong KHLCNT (tên ghi khác).'; }
  if (/THIEU HO SO NHOM/.test(m)) { return '▼ Chấp nhận: kiến nghị chủ đầu tư bổ sung hồ sơ còn thiếu. Bỏ qua: hồ sơ đã có (bản giấy hoặc không bắt buộc với dự án này).'; }
  if (/DAN CHIEU MAU THUAN/.test(m)) { return '▼ Chấp nhận: kiến nghị chủ đầu tư ghi thống nhất số hiệu văn bản.'; }
  if (/VAN BAN KHAC DU AN/.test(m)) { return '▼ Chấp nhận: kiến nghị chủ đầu tư nộp lại đúng văn bản. Bỏ qua: văn bản thực ra thuộc dự án.'; }
  if (/chua doc duoc co cau gia hop dong/.test(m)) { return '▼ Chấp nhận: nêu trong báo cáo, đề nghị chủ đầu tư phân bổ giá trị quyết toán gói thầu vào khoản mục xây dựng, thiết bị theo bảng giá hợp đồng. Đã có số theo bảng giá hợp đồng: ghi giá trị từng khoản mục vào y_kien_cv.'; }
  if (/Mau 07: dong \d+ ghi ten don vi/.test(m)) { return '▼ Chấp nhận: kiến nghị chủ đầu tư lập lại Mẫu số 07/QTDA. Bỏ qua: không nêu.'; }
  if (/DON VI NGHIN DONG|don-vi-/.test(m + id)) { return '▼ Chấp nhận: giá đã quy đổi từ nghìn đồng là đúng. Bỏ qua: không nêu; sửa giá trên file xuất.'; }
  if (/NGAY HOAN THANH/.test(m)) { return '▼ Chấp nhận: ghi nhận ngày nghiệm thu không dùng được. Ngày hoàn thành đúng sửa trên file xuất.'; }
  if (/\|thieu-/.test(id)) { return '▼ Chấp nhận: nêu thiếu thông tin/hồ sơ trong báo cáo. Bỏ qua: không nêu (sẽ điền tay trên file xuất).'; }
  return CHON;
};
// Giữ quyết định đã đặt khi chạy lại (status, ý kiến chuyên viên và kết quả AI rà soát). Bỏ cột reviewer_note, gia_tri_thay_the và status Hết hiệu lực từ 30/11/2026.
const moi = {};
const COT_AI = ['y_kien_cv', 'ai_ra_soat', 'ai_noi_dung_bc', 'ai_luc', 'ai_da_ra'];
// status chỉ có: Mới (hệ thống), Chấp nhận / Bỏ qua (chuyên viên chọn), Ý kiến riêng (hệ thống đặt khi có y_kien_cv)
const QUYET = { 'Chấp nhận': 1, 'Bỏ qua': 1, 'Ý kiến riêng': 1 };
const datStatus = function (f) { if (String(f.y_kien_cv || '').trim()) { f.status = 'Ý kiến riêng'; } else if (f.status === 'Ý kiến riêng') { f.status = 'Mới'; } };
canQuyet.forEach(function (f) {
  moi[f.finding_id] = true;
  f.can_quyet = hoi(f);
  const o = cuFl[f.finding_id];
  if (o && QUYET[o.status]) { f.status = o.status; }
  // Ý kiến chuyên viên gửi AI rà soát (WF-R) và kết quả rà soát: giữ nguyên qua các lần chạy
  COT_AI.forEach(function (k) { f[k] = o && o[k] !== undefined && o[k] !== null ? o[k] : ''; });
  datStatus(f);
});
Object.keys(cuFl).forEach(function (id) {
  if (moi[id]) { return; }
  if (id.startsWith(prefixCP)) { return; } // Đã chuyển quyết định hết hiệu lực vào Run_Log.
  const o = cuFl[id];
  // Phát hiện không còn: chỉ giữ dòng có ý kiến chuyên viên (WF-C đưa đoạn AI soạn vào báo cáo) hoặc R12 đã áp dụng
  const apR12 = daApR12[id.split('|').slice(2).join('|')] && o.rule_id === 'R12';
  if (!String(o.y_kien_cv || '').trim() && !apR12) { return; }
  const cotAI = {}; COT_AI.forEach(function (k) { cotAI[k] = o[k] === undefined || o[k] === null ? '' : o[k]; });
  canQuyet.push(Object.assign(cotAI, { finding_id: id, dossier_id: did, package_id: (apR12 && goiR12.get(id.split('|').slice(2).join('|'))) || o.package_id || 'CHUNG', rule_id: o.rule_id || '', severity: o.severity || '', message: o.message || '', evidence_refs: o.evidence_refs || '', amount_vnd: o.amount_vnd === undefined ? '' : o.amount_vnd, status: apR12 ? o.status : 'Ý kiến riêng', can_quyet: apR12 ? 'Đã áp dụng: giá trị thẩm tra khoản mục thiết bị theo phần thiết bị của giá hợp đồng, xây dựng là phần còn lại; số đã thanh toán chuyển theo (ghi vào Raw_Chi_Phi_CDT).' : 'Phát hiện không còn sau khi áp ý kiến chuyên viên (số liệu đã đổi); giữ lại để đưa nội dung ai_noi_dung_bc vào báo cáo.' }));
});
// Thứ tự hiển thị: mức Cao trước
const BAC = { 'Cao': 0, 'Trung bình': 1, 'Thấp': 2 };
canQuyet.sort(function (a, b) { return (BAC[a.severity] === undefined ? 3 : BAC[a.severity]) - (BAC[b.severity] === undefined ? 3 : BAC[b.severity]); });
canQuyet.forEach(function (f) { out.push({ json: Object.assign({ _dich: 'finding' }, f) }); });
capNhatRaw.forEach(function (u) { out.push({ json: Object.assign({ _dich: 'raw' }, u) }); });
// Ghi chú kỹ thuật vào Run_Log (một dòng, ô tối đa 45.000 ký tự)
(function () {
  // Ghi trước khi thay Findings. Giữ mã phiên bản, nguồn, quyết định và ý kiến.
  if (lichSuCP.length) {
    const cu = lichSuCP.map(r => [r.finding_id, r.evidence_refs, r.status, r.y_kien_cv || '', r.message || '']);
    const noiDung = JSON.stringify(cu);
    // Phan_Loai_Ghi kiểm tra item đầu tiên để chỉ cho thay Findings sau khi ghi lịch sử thành công.
    for (let i = Math.floor((noiDung.length - 1) / 44000) * 44000; i >= 0; i -= 44000) {
      out.unshift({ json: { _dich: 'lich_su', thoi_diem: new Date().toISOString(), workflow: 'WF-B_Quy_Tac_Doi_Chieu',
        node: 'Chay_Quy_Tac', dossier_id: did, trang_thai: 'lịch sử R09',
        token_vao: 0, token_ra: 0, ghi_chu: 'R09 ' + (1 + i / 44000) + '/' + Math.ceil(noiDung.length / 44000) + ' ' + noiDung.slice(i, i + 44000) } });
    }
  }
  let g = 'Findings can quyet: ' + canQuyet.length + ' dong; ghi chu ky thuat: ' + kyThuat.length + (capNhatRaw.length ? '; da ghi ' + capNhatRaw.length + ' so thay the vao Raw_Chi_Phi_CDT' : '') + '. ' + kyThuat.map(function (f) { return '[' + f.rule_id + '] ' + String(f.message || ''); }).concat(ghiChuGT).join(' | ');
  if (g.length > 45000) { g = g.slice(0, 45000) + '...[cat bot ' + (g.length - 45000) + ' ky tu]'; }
  out.push({ json: { _dich: 'log', thoi_diem: new Date().toISOString(), workflow: 'WF-B_Quy_Tac_Doi_Chieu', node: 'Chay_Quy_Tac', dossier_id: did, trang_thai: 'xong', token_vao: 0, token_ra: 0, ghi_chu: g } });
})();
const lk = function (key, val, ref) { out.push({ json: { _dich: 'lock', dossier_id: did, key: key, value_vnd: val, source_refs: ref } }); };
lk('tmdt_total', tDT, 'Raw_Chi_Phi_CDT');
lk('cdt_total', tCDT, 'Raw_Chi_Phi_CDT ' + (bangCP.length ? bangCP[0].ref : ''));
lk('verified_total', tTT, coVerified ? 'Raw_Chi_Phi_CDT' : 'tam lay so CDT');
lk('giam_tru_total', tCDT - tTT, 'tinh bang code');
lk('paid_total', tPaid, nguonPaid);
lk('nguon_von_total', tVon, 'Nguon_Von');
// Công nợ theo từng dòng (cột 10 Phụ lục 02 = giá trị thẩm tra - thanh toán): phải trả cộng phần dương, phải thu cộng phần âm
let noTra = 0, noThu = 0;
if (coTTDong) {
  const congNo = function (c) { if (c > 0) { noTra += c; } else { noThu -= c; } };
  detail.forEach(function (r) { if (!goiCua(r)) { congNo(vf(r) - z(r.paid_amount_vnd)); } });
  Object.keys(goiTT).forEach(function (g) { congNo(goiTT[g].reduce(function (a, r) { return a + vf(r) - z(r.paid_amount_vnd); }, 0)); });
}
else { const c = tTT - tPaid; noTra = Math.max(c, 0); noThu = Math.max(-c, 0); }
lk('no_phai_tra_total', noTra, coTTDong ? 'tung dong Mau 07' : 'tong');
lk('no_phai_thu_total', noThu, coTTDong ? 'tung dong Mau 07' : 'tong');
lk('phi_tham_tra_vnd', phiTinh, 'Dieu 20 ND 193/2026');
// Tổng giá trị kiểm toán (báo cáo kiểm toán độc lập mới nhất, WF-0 pb.kt): WF-C dùng cho mục II
if (pb.kt && (num(pb.kt.tong_kt) !== null)) { lk('kiem_toan_total', num(pb.kt.tong_kt), 'Bao cao kiem toan ' + String(pb.kt.so || pb.kt.ref || '')); }
return out;
