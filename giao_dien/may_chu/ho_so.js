// Nguồn hồ sơ: n8n (WF-W_Giao_Dien đọc, ghi TTQT_BoNho) hoặc hồ sơ mẫu (chế độ xem thử). Trình duyệt không gọi thẳng n8n.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { loi } = require('./tai_khoan');
const PHUT = 60000;

module.exports = function taoHoSo(kho, mt, thuMucApp) {
  const dangGhi = new Set();
  const nho = new Map();
  const giu = async function (k, han, lam, moi) { const c = nho.get(k); if (!moi && c && c.het > Date.now()) return c.v; const v = lam(); nho.set(k, { v: v, het: Date.now() + han }); try { return await v; } catch (e) { nho.delete(k); throw e; } };
  const cauHinh = function () {
    const c = kho.doc('cau_hinh', {});
    if (!c.khoa_n8n) { c.khoa_n8n = mt.TTQT_N8N_KHOA || crypto.randomBytes(32).toString('base64url'); kho.ghi('cau_hinh', c); }
    if (c.n8n === undefined) { c.n8n = String(mt.TTQT_N8N || '').replace(/\/+$/, ''); kho.ghi('cau_hinh', c); }
    return c;
  };
  const goi = async function (viec, than, cho) {
    const c = cauHinh(); if (!c.n8n) throw loi(409, 'Chưa kết nối n8n. Quản trị vào mục Hệ thống.');
    let r, t;
    try {
      r = await fetch(c.n8n + '/webhook/ttqt-giao-dien', { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(cho || 90000), headers: { 'content-type': 'application/json', 'x-ttqt-khoa': c.khoa_n8n }, body: JSON.stringify(Object.assign({ viec: viec }, than)) });
      t = await r.text();
    } catch (e) { throw loi(502, e.name === 'TimeoutError' ? 'n8n trả lời quá lâu. Thử lại sau một phút.' : 'Không gọi được n8n ở ' + c.n8n + '. Kiểm tra địa chỉ và n8n có đang chạy.'); }
    if (r.status === 404) throw loi(502, 'n8n chưa có WF-W_Giao_Dien hoặc chưa publish.');
    let j; try { j = JSON.parse(t); } catch (e) { throw loi(502, 'n8n báo lỗi (' + r.status + '). Mở mục Executions của WF-W_Giao_Dien để xem.'); }
    if (r.status === 401 || j.loi === 'sai_khoa') throw loi(502, 'n8n từ chối khóa kết nối. Tải lại WF-W ở mục Hệ thống rồi nhập vào n8n.');
    if (!r.ok || j.loi) throw loi(502, 'n8n: ' + String(j.loi || j.message || r.status).slice(0, 300));
    return j;
  };
  const MAU = path.join(thuMucApp, 'mau', 'ho_so_mau.json');
  const docMau = function () {
    const H = JSON.parse(fs.readFileSync(MAU, 'utf8'));
    H.index_manifest ??= [...new Set(H.raw.map(r => r.ref_id).filter(Boolean))].map(ref_id => ({
      ref_id, file_name: 'Mẫu 04 – Chi phí đầu tư.xlsx', doc_group: 'CHI_PHI'
    }));
    return H;
  };
  const laMau = function () { return !cauHinh().n8n; };
  const ttda = function (rs, k) { const r = rs.find(function (x) { return x.key === k; }); return r ? String(r.value || '') : ''; };
  const timO = function (p) { const a = path.join(thuMucApp, p); return fs.existsSync(a) ? a : path.join(thuMucApp, '..', p); }; // trong image nằm cạnh may_chu/, trong kho nằm ở gốc
  const NODE = timO('nodes');

  // Chọn file mẫu bằng đúng node Chon_Mau của WF-C (chế độ chỉ phụ lục), rồi lấy file qua n8n
  const chonMau = function (H) {
    const boc = function (a) { return a.map(function (j) { return { json: j }; }); };
    const N = { Form_Ma_Ho_So: boc([{ dossier_id: H.did, che_do: 'phu_luc' }]), Doc_Config: boc(H.config), Liet_Ke_Mau: boc(H.mau_bieu), Doc_TTDA_Tho: boc(H.ttda) };
    const $ = function (n) { if (!N[n]) throw new Error('thiếu node ' + n); return { all: function () { return N[n]; }, first: function () { return N[n][0] || { json: {} }; } }; };
    const chay = function (ten) { return new Function('$', '$input', fs.readFileSync(path.join(NODE, 'WF-C', ten + '.js'), 'utf8'))($, { all: function () { return []; } }); };
    N.Doc_Thong_Tin_Du_An = chay('Doc_Thong_Tin_Du_An');
    return chay('Chon_Mau').map(function (i) { return i.json; });
  };
  const COOLDOWN_MAC_DINH = 300, COOLDOWN_MAX = 600; // mặc định 5 phút, tối đa 10 phút
  const dinhDangGiay = function (giay) { const g = Math.max(0, Math.ceil(giay)); return String(Math.floor(g / 60)).padStart(2, '0') + ':' + String(g % 60).padStart(2, '0'); };
  const docDoTinh = function () { const a = kho.doc('do_tinh_lai', []); return Array.isArray(a) ? a.filter(function (n) { return Number.isFinite(n) && n > 0; }) : []; };
  const tinhUocLuong = function () {
    const a = docDoTinh();
    if (!a.length) return { uoc_tinh_giay: COOLDOWN_MAC_DINH, da_do_giay: null };
    const ganNhat = a[a.length - 1];
    const tb = a.reduce(function (t, x) { return t + x; }, 0) / a.length;
    return { uoc_tinh_giay: Math.min(COOLDOWN_MAX, Math.max(COOLDOWN_MAC_DINH, Math.ceil(tb * 1.25))), da_do_giay: ganNhat };
  };
  const layKhoaGhi = function (did) {
    const ds = kho.doc('khoa_ghi', {});
    const k = ds[did];
    if (!k) return null;
    const now = Date.now();
    if (!k.cho_den || k.cho_den <= now) { delete ds[did]; kho.ghi('khoa_ghi', ds); return null; }
    return { cho_den: k.cho_den, con_lai_giay: Math.ceil((k.cho_den - now) / 1000), uoc_tinh_giay: k.uoc_tinh_giay || COOLDOWN_MAC_DINH, da_do_giay: k.da_do_giay || null, ly_do: k.ly_do || 'dang_tinh' };
  };
  const datKhoaGhi = function (did, choIds, lyDo) {
    const ds = kho.doc('khoa_ghi', {});
    const now = Date.now();
    const cu = ds[did];
    if (cu && cu.cho_den > now) {
      if (Array.isArray(choIds) && choIds.length) { cu.cho_ids = Array.from(new Set((cu.cho_ids || []).concat(choIds))); kho.ghi('khoa_ghi', ds); }
      return layKhoaGhi(did);
    }
    const ul = tinhUocLuong();
    ds[did] = { bat_dau: now, cho_den: now + ul.uoc_tinh_giay * 1000, cho_ids: Array.isArray(choIds) ? choIds : [], uoc_tinh_giay: ul.uoc_tinh_giay, da_do_giay: ul.da_do_giay, ly_do: lyDo || 'dang_tinh' };
    kho.ghi('khoa_ghi', ds);
    return layKhoaGhi(did);
  };
  const kiemMoKhoaSom = function (did, findings) {
    const ds = kho.doc('khoa_ghi', {});
    const k = ds[did];
    if (!k || !Array.isArray(k.cho_ids) || !k.cho_ids.length) return;
    const co = new Set((findings || []).map(function (f) { return String(f.finding_id || ''); }));
    if (k.cho_ids.every(function (id) { return co.has(id); })) {
      const thucTe = Math.max(1, Math.round((Date.now() - (k.bat_dau || Date.now())) / 1000));
      if (thucTe <= 3600) { const a = docDoTinh(); a.push(thucTe); kho.ghi('do_tinh_lai', a.slice(-10)); }
      delete ds[did]; kho.ghi('khoa_ghi', ds);
    }
  };
  const loiKhoaGhi = function (kg) {
    const e = loi(429, 'Hệ thống đang tính lại phát hiện. Đã tạm khóa nút Ghi trong ' + dinhDangGiay(kg.con_lai_giay) + ' để tránh gửi lặp.');
    e.khoa_ghi = kg;
    return e;
  };
  const layHoSo = function (did, moi) {
    if (laMau()) { const H = docMau(); if (did !== H.did) throw loi(404, 'Không có hồ sơ này.'); const s = kho.doc('mau_da_ghi', {}); const co = {}; H.findings.forEach(function (f) { co[f.finding_id] = 1; Object.assign(f, s[f.finding_id] || {}); }); Object.keys(s).forEach(function (i) { if (!co[i] && s[i].finding_id) H.findings.push(s[i]); }); return Promise.resolve(H); }
    return giu('hs|' + did, 2 * PHUT, async function () {
      const H = await goi('doc', { dossier_id: did }); H.did = did;
      if (!Array.isArray(H.index_manifest)) H.index_manifest = [];
      if (!H.findings || !H.findings.length) throw loi(404, 'Hồ sơ chưa có phát hiện nào. Chạy WF-0 hoặc WF-B trước.');
      kiemMoKhoaSom(did, H.findings);
      H.mau = {};
      try { H.chon_mau = chonMau(H); for (const m of H.chon_mau) H.mau[m.file_id] = (await giu('mau|' + m.file_id, 60 * PHUT, function () { return goi('mau', { file_id: m.file_id }); })).b64; }
      catch (e) { H.chon_mau = []; H.loi_mau = e.message; }
      delete H.config; delete H.mau_bieu; H.luc_doc = Date.now();
      return H;
    }, moi).then(function (H) {
      const kg = layKhoaGhi(did);
      const daDo = docDoTinh();
      return Object.assign({}, H, { khoa_ghi: kg, do_tinh_lai_giay: daDo.length ? daDo[daDo.length - 1] : null });
    });
  };
  const dangSoan = function (did) { return kho.doc(kho.tenHS(did), { so: 0, quyet: {}, tach: {} }); };

  return {
    laMau: laMau, cauHinh: cauHinh, layHoSo: layHoSo, dangSoan: dangSoan,
    danhSach: async function (moi) {
      let ds;
      if (laMau()) { const H = await layHoSo(docMau().did); ds = [{ dossier_id: H.did, ten: ttda(H.ttda, 'ten_du_an'), chu_dau_tu: ttda(H.ttda, 'chu_dau_tu'), nhom: ttda(H.ttda, 'nhom_du_an'), findings: H.findings.map(function (f) { return { finding_id: f.finding_id, status: f.status, y: f.y_kien_cv ? 1 : 0, cao: f.severity === 'Cao' ? 1 : 0 }; }), so: { cdt_total: 5522360701, verified_total: 5536662701 }, xuat: null }]; }
      else ds = (await giu('ds', PHUT / 2, function () { return goi('ds', {}); }, moi)).ho_so;
      const pc = kho.doc('phan_cong', {});
      return ds.map(function (h) {
        const d = dangSoan(h.dossier_id), q = {}; Object.values(d.quyet).forEach(function (x) { x.ids.forEach(function (i) { q[i] = x; }); });
        let xong = 0, cao = 0; h.findings.forEach(function (f) { const x = q[f.finding_id]; if (x ? x.status !== 'Mới' : (f.y || (f.status && f.status !== 'Mới'))) xong++; else if (f.cao) cao++; });
        const cuoi = Object.values(d.quyet).sort(function (a, b) { return b.luc - a.luc; })[0];
        return { dossier_id: h.dossier_id, ten: h.ten, chu_dau_tu: h.chu_dau_tu, nhom: h.nhom, tong: h.findings.length, xong: xong, cao: cao, so: h.so || {}, phan_cong: pc[h.dossier_id] || null, cho_ghi: Object.keys(q).length, cuoi: cuoi ? { ai: cuoi.ai, luc: cuoi.luc } : null, xuat: h.xuat || null };
      });
    },
    quyet: function (u, did, o) { // một quyết định (hoặc bỏ quyết định) của nhóm phát hiện o.g
      const d = dangSoan(did), g = String(o.g || ''), cu = d.quyet[g];
      if (!g || g.length > (g.startsWith('R12|') ? 5000 : 300)) throw loi(400, 'Thiếu mã phát hiện.');
      if (o.luc_cu !== undefined && (cu ? cu.luc : 0) !== o.luc_cu) throw loi(409, (cu ? cu.ai : 'Người khác') + ' vừa sửa phát hiện này. Trang đã lấy bản mới, xem lại rồi chọn.');
      if (o.quyet === null) delete d.quyet[g];
      else {
        const q = o.quyet || {}, ids = (Array.isArray(q.ids) ? q.ids : []).map(String);
        if (!ids.length || ids.length > 200 || ids.some(function (i) { return i.indexOf(did + '|') !== 0; })) throw loi(400, 'Mã phát hiện không thuộc hồ sơ.');
        if (['Mới', 'Chấp nhận', 'Bỏ qua', 'Ý kiến riêng'].indexOf(q.status) < 0) throw loi(400, 'Cách xử lý không hợp lệ.');
        const y = String(q.y || '').slice(0, 5000);
        if (q.status === 'Ý kiến riêng' && !y.trim()) throw loi(400, 'Ý kiến riêng phải có nội dung.');
        // một phát hiện chỉ thuộc một quyết định: nhóm gộp cũ chứa dòng này thì bỏ dòng đó ra
        Object.keys(d.quyet).forEach(function (k) { if (k === g) return; const con = d.quyet[k].ids.filter(function (i) { return ids.indexOf(i) < 0; }); if (con.length === d.quyet[k].ids.length) return; if (con.length) d.quyet[k] = Object.assign({}, d.quyet[k], { ids: con }); else delete d.quyet[k]; });
        d.quyet[g] = { g: g, v: String(q.v || '').slice(0, 8), ids: ids, status: q.status, y: y, noi_dung: String(q.noi_dung || '').slice(0, 5000), so: q.so || null, nhap: q.nhap || null, dong: (Array.isArray(q.dong) ? q.dong : []).slice(0, 200), ai: u.ho_ten, ten: u.ten, luc: Date.now() };
      }
      if (o.tach && typeof o.tach === 'object') d.tach = o.tach;
      if (JSON.stringify(d).length > 4e6) throw loi(413, 'Dữ liệu quyết định quá lớn.');
      d.so++; kho.ghi(kho.tenHS(did), d);
      kho.nhatKy({ viec: 'quyet', did: did, g: g, ai: u.ho_ten, ten: u.ten, tieu_de: String(o.tieu_de || '').slice(0, 200), tu: cu ? cu.status : null, sang: d.quyet[g] ? d.quyet[g].status : 'Bỏ chọn', y: d.quyet[g] ? d.quyet[g].y : '' });
      return d;
    },
    phanCong: function (u, did, nguoi, han) { // quản trị giao cho bất kỳ ai được quyết; chuyên viên chỉ nhận hoặc trả hồ sơ của mình
      if (!did || String(did).length > 200) throw loi(400, 'Thiếu mã hồ sơ.');
      if (nguoi && nguoi.vai === 'chi_xem') throw loi(400, 'Người này chỉ có quyền xem.');
      if (han && !/^\d{4}-\d{2}-\d{2}$/.test(han)) throw loi(400, 'Hạn chưa đúng ngày.');
      const p = kho.doc('phan_cong', {}), cu = p[did];
      if (u.vai !== 'quan_tri' && ((nguoi && nguoi.ten !== u.ten) || (cu && cu.ten && cu.ten !== u.ten))) throw loi(403, 'Chỉ quản trị giao hoặc đổi người phụ trách khác.');
      if (nguoi || han) p[did] = { ten: nguoi ? nguoi.ten : '', ho_ten: nguoi ? nguoi.ho_ten : '', han: han || '' }; else delete p[did];
      kho.ghi('phan_cong', p); kho.nhatKy({ viec: 'phan_cong', did: did, ai: u.ho_ten, ten: u.ten, tieu_de: 'Phụ trách', sang: (nguoi ? nguoi.ho_ten : 'Chưa giao') + (han ? ', hạn ' + han.split('-').reverse().join('/') : '') });
      return p[did] || null;
    },
    ghiChu: function (u, did, id, noi) { // trao đổi giữa các chuyên viên về một phát hiện; không vào báo cáo, không gửi n8n
      const t = String(noi || '').trim(); if (!t || t.length > 1000) throw loi(400, 'Ghi chú từ 1 đến 1.000 ký tự.');
      if (String(id || '').indexOf(did + '|') !== 0 || String(id).length > 300) throw loi(400, 'Mã phát hiện không thuộc hồ sơ.');
      const d = dangSoan(did); d.ghi_chu = d.ghi_chu || {}; const a = d.ghi_chu[id] = d.ghi_chu[id] || []; if (a.length >= 100) throw loi(400, 'Phát hiện này đã có 100 ghi chú.');
      a.push({ ai: u.ho_ten, ten: u.ten, luc: Date.now(), noi: t }); d.so++; kho.ghi(kho.tenHS(did), d); return d;
    },
    tinhTrang: function () { return laMau() ? Promise.resolve(null) : goi('tinh_trang', {}, 30000); },
    ghi: async function (u, did) { // chép quyết định đang soạn vào Findings; so giá trị cũ để không đè người vừa sửa thẳng trên Sheets
      if (!laMau()) { const kgCu = layKhoaGhi(did); if (kgCu) throw loiKhoaGhi(kgCu); }
      if (dangGhi.has(did)) throw loi(409, 'Hồ sơ đang được ghi. Chờ hoàn tất rồi tải lại.');
      dangGhi.add(did);
      try {
        const d = dangSoan(did), so = d.so;
        const H = await layHoSo(did);
        if (so !== dangSoan(did).so) throw loi(409, 'Bản nháp vừa đổi. Tải lại để xác nhận.');
        const chup = Object.assign({}, d.quyet), co = {}; H.findings.forEach(function (f) { co[f.finding_id] = f; });
        const dong = [], choSau = [];
        Object.values(chup).forEach(function (q) { q.ids.forEach(function (id) { const f = co[id]; if (!f && !laMau()) { choSau.push(id); return; } dong.push({ finding_id: id, status: q.status, y_kien_cv: q.y || '', cu_status: String((f || {}).status || ''), cu_y: String((f || {}).y_kien_cv || ''), _dong: f ? null : q.dong.find(function (x) { return x.finding_id === id; }) }); }); });
        if (!dong.length) {
          if (choSau.length && !laMau()) {
            const e = loi(409, 'Các quyết định còn chờ (' + choSau.length + ' mục) không khớp mã phát hiện hiện tại trên bảng Findings — có thể hồ sơ chưa chạy lại đối chiếu WF-B hoặc mã đã đổi phiên bản. Hãy chạy lại WF-B hoặc bấm Tải lại hồ sơ rồi kiểm tra lại trước khi ghi.');
            e.khong_khop = choSau;
            throw e;
          }
          throw loi(400, choSau.length ? 'Các quyết định còn lại thuộc phát hiện hệ thống chưa tính lại xong. Chờ một phút rồi tải lại.' : 'Không có quyết định mới để ghi.');
        }
        const loiNhom = require('./kiem_nhom')(H.findings, dong);
        if (loiNhom) throw loi(409, loiNhom);
        const nguon = dong.filter(r => r.finding_id.includes('|R09|bang-chi-phi|'));
        if (nguon.length) {
          const refs = new Set((H.raw || []).map(r => r.ref_id));
          if (nguon.some(r => r.status === 'Chấp nhận' && !refs.has(r.finding_id.split('|').pop())))
            throw loi(409, 'Nguồn đã chọn không còn trong hồ sơ. Tải lại trước khi ghi.');
          const chonMoi = nguon.find(r => r.status === 'Chấp nhận');
          kho.nhatKy({
            viec: 'truoc_doi_nguon',
            did: did,
            ten: u.ten,
            ai: u.ho_ten,
            g: chonMoi ? chonMoi.finding_id : nguon[0].finding_id,
            tieu_de: 'Đổi nguồn bảng chi phí',
            sang: chonMoi ? 'Chọn nguồn ' + chonMoi.finding_id.split('|').pop() : 'Cập nhật nguồn chi phí',
            cu: H.findings.filter(f => String(f.finding_id).includes('|R09|bang-chi-phi|'))
              .map(f => ({ finding_id: f.finding_id, status: f.status, y_kien_cv: f.y_kien_cv, reviewer_note: f.reviewer_note }))
          });
        }
        let kq;
        if (laMau()) { const s = kho.doc('mau_da_ghi', {}); dong.forEach(function (r) { s[r.finding_id] = Object.assign({ dossier_id: did }, r._dong || {}, s[r.finding_id] || {}, { status: r.status, y_kien_cv: r.y_kien_cv, ai_da_ra: r.y_kien_cv, ai_noi_dung_bc: r.y_kien_cv }); }); kho.ghi('mau_da_ghi', s); kq = { da_ghi: dong.map(function (r) { return r.finding_id; }), xung_dot: [] }; }
        else kq = await goi('ghi', { dossier_id: did, nguoi: u.ho_ten, dong: dong.map(function (r) { const o = Object.assign({}, r); delete o._dong; return o; }) });
        const xong = {}; (kq.da_ghi || []).forEach(function (i) { xong[i] = 1; });
        const e = dangSoan(did); Object.keys(e.quyet).forEach(function (g) { if (e.quyet[g].ids.every(function (i) { return xong[i]; }) && chup[g] === e.quyet[g]) delete e.quyet[g]; });
        e.so++; kho.ghi(kho.tenHS(did), e); nho.delete('hs|' + did); nho.delete('ds');
        const khoaGhi = choSau.length && !laMau() ? datKhoaGhi(did, choSau, 'chua_tinh_xong') : null;
        kho.nhatKy({ viec: 'ghi', did: did, ai: u.ho_ten, ten: u.ten, so: (kq.da_ghi || []).length, xung_dot: (kq.xung_dot || []).length });
        return { da_ghi: (kq.da_ghi || []).length, xung_dot: kq.xung_dot || [], cho_sau: choSau.length, khoa_ghi: khoaGhi };
      } finally {
        dangGhi.delete(did);
      }
    },
    donNhapCu: async function (u, did) { // gỡ các quyết định nháp cũ trỏ tới finding_id không còn tồn tại trên bảng Findings hiện tại
      if (!did || String(did).length > 200) throw loi(400, 'Thiếu mã hồ sơ.');
      const H = await layHoSo(did, true);
      const co = new Set((H.findings || []).map(function (f) { return String(f.finding_id || ''); }));
      const d = dangSoan(did);
      let daXoa = 0;
      Object.keys(d.quyet || {}).forEach(function (g) {
        const q = d.quyet[g];
        const idsCu = Array.isArray(q.ids) ? q.ids : [];
        const idsMoi = idsCu.filter(function (id) { return co.has(String(id)); });
        const mat = idsCu.length - idsMoi.length;
        if (!mat) return;
        daXoa += mat;
        if (!idsMoi.length) delete d.quyet[g];
        else {
          q.ids = idsMoi;
          if (Array.isArray(q.dong)) q.dong = q.dong.filter(function (x) { return co.has(String((x || {}).finding_id || '')); });
        }
      });
      if (daXoa > 0) {
        d.so++;
        kho.ghi(kho.tenHS(did), d);
        nho.delete('ds');
        kho.nhatKy({ viec: 'don_nhap_cu', did: did, ai: u.ho_ten, ten: u.ten, so: daXoa });
      }
      return { da_xoa: daXoa, con_lai: Object.keys(d.quyet || {}).length };
    },
    dsDeXuat: async function (trangThai, moi) {
      const st = String(trangThai || '').trim();
      const duLieu = await giu('ds_de_xuat', PHUT, async function () {
        if (laMau()) {
          const ds = kho.doc('mau_de_xuat', []);
          const dem = { cho_duyet: 0, da_duyet: 0, da_tu_choi: 0, da_mo_pr: 0, da_ap_dung: 0 };
          ds.forEach(function (r) { const k = String(r.trang_thai || 'cho_duyet'); if (k in dem) dem[k]++; });
          return { de_xuat: ds, dem: dem };
        }
        const kq = await goi('ds_de_xuat', { trang_thai: '' }, 60000);
        const ds = Array.isArray(kq.de_xuat) ? kq.de_xuat : [];
        const dem = kq.dem || { cho_duyet: 0, da_duyet: 0, da_tu_choi: 0, da_mo_pr: 0, da_ap_dung: 0 };
        return { de_xuat: ds, dem: dem };
      }, Boolean(moi));
      const dsLoc = st ? duLieu.de_xuat.filter(function (r) { return String(r.trang_thai || '') === st; }) : duLieu.de_xuat;
      return { de_xuat: dsLoc, dem: duLieu.dem };
    },
    quyetDeXuat: async function (u, than) {
      const id = String((than && than.de_xuat_id) || '').trim();
      const qd = String((than && than.quyet_dinh) || '').trim();
      const sua = String((than && than.quy_tac_moi_sua) || '').trim().slice(0, 1000);
      const lyDo = String((than && than.ly_do) || '').trim().slice(0, 500);
      if (!id || id.length > 100) throw loi(400, 'Thiếu hoặc sai mã đề xuất.');
      if (qd !== 'duyet' && qd !== 'tu_choi') throw loi(400, 'Quyết định chỉ nhận duyet hoặc tu_choi.');
      const khoaKey = 'dx|' + id;
      if (dangGhi.has(khoaKey)) throw loi(409, 'Đề xuất này đang được quản trị khác xử lý. Tải lại sau ít giây.');
      dangGhi.add(khoaKey);
      try {
        let kq;
        if (laMau()) {
          const ds = kho.doc('mau_de_xuat', []);
          const idx = ds.findIndex(function (r) { return String(r.de_xuat_id) === id; });
          if (idx < 0) throw loi(404, 'Không tìm thấy đề xuất ' + id);
          const cu = ds[idx];
          if (String(cu.trang_thai || 'cho_duyet') !== 'cho_duyet') {
            throw loi(409, 'Đề xuất đã được quyết trước đó (' + cu.trang_thai + ' bởi ' + (cu.nguoi_quyet || 'quản trị') + ').');
          }
          const stMoi = qd === 'duyet' ? 'da_duyet' : 'da_tu_choi';
          const capNhat = Object.assign({}, cu, {
            trang_thai: stMoi,
            quy_tac_moi: (qd === 'duyet' && sua) ? sua : cu.quy_tac_moi,
            nguoi_quyet: u.ho_ten || u.ten,
            ghi_chu_quyet: lyDo,
          });
          ds[idx] = capNhat;
          kho.ghi('mau_de_xuat', ds);
          let tuChoiRow = null;
          if (qd === 'tu_choi') {
            let dvt = '';
            try { dvt = String((JSON.parse(cu.tom_tat_bang_chung || '{}') || {}).dau_van_tay || '').trim(); } catch (e) {}
            const tc = kho.doc('mau_tu_choi', []);
            tuChoiRow = {
              dau_van_tay: dvt,
              ma_quy_tac_cu: cu.ma_quy_tac_cu || '',
              tom_tat_mau: String(cu.quy_tac_moi || '').slice(0, 300),
              ly_do_tu_choi: lyDo,
              nguoi_tu_choi: u.ho_ten || u.ten,
              ngay_tu_choi: new Date().toISOString(),
            };
            tc.push(tuChoiRow);
            kho.ghi('mau_tu_choi', tc);
          }
          kq = { ok: 1, de_xuat: capNhat, tu_choi: tuChoiRow, san_sang_b8: qd === 'duyet' };
        } else {
          kq = await goi('quyet_de_xuat', {
            de_xuat_id: id,
            quyet_dinh: qd,
            quy_tac_moi_sua: sua,
            ly_do: lyDo,
            nguoi_quyet: u.ho_ten || u.ten,
          }, 60000);
          if (kq.xung_dot) {
            throw loi(409, 'Đề xuất đã được quyết trước đó (' + (kq.trang_thai_hien_tai || 'đã xử lý') + (kq.nguoi_quyet_cu ? ' bởi ' + kq.nguoi_quyet_cu : '') + ').');
          }
        }
        nho.delete('ds_de_xuat');
        kho.nhatKy({
          viec: 'quyet_de_xuat',
          ai: u.ho_ten,
          ten: u.ten,
          de_xuat_id: id,
          quyet_dinh: qd,
          trang_thai: qd === 'duyet' ? 'da_duyet' : 'da_tu_choi',
        });
        return kq;
      } finally {
        dangGhi.delete(khoaKey);
      }
    },
    xuLyPrDeXuat: async function (u, than) {
      const id = String((than && than.de_xuat_id) || '').trim();
      const hd = String((than && than.hanh_dong) || '').trim();
      if (!id || id.length > 100) throw loi(400, 'Thiếu hoặc sai mã đề xuất.');
      if (hd !== 'thu_lai' && hd !== 'doi_soat') throw loi(400, 'Hành động chỉ nhận thu_lai hoặc doi_soat.');
      const viec = hd === 'thu_lai' ? 'thu_lai_pr' : 'doi_soat_pr';
      const kq = await goi(viec, { de_xuat_id: id, nguoi_quyet: u.ho_ten || u.ten }, 60000);
      if (hd === 'doi_soat' && kq.da_xac_minh_pr) nho.delete('ds_de_xuat');
      kho.nhatKy({ viec: viec, ai: u.ho_ten, ten: u.ten, de_xuat_id: id, ok: Boolean(kq.ok) });
      return kq;
    },
    luuKetNoi: function (u, dc) {
      let g = ''; if (String(dc || '').trim()) { let x; try { x = new URL(String(dc).trim()); } catch (e) { throw loi(400, 'Địa chỉ n8n chưa đúng, ví dụ https://n8n.tenmien.vn'); } if (!/^https?:$/.test(x.protocol) || x.username) throw loi(400, 'Địa chỉ n8n phải bắt đầu bằng https:// hoặc http://'); g = x.origin + x.pathname.replace(/\/+$/, ''); }
      const c = cauHinh(); c.n8n = g; kho.ghi('cau_hinh', c); nho.clear(); kho.nhatKy({ viec: 'ket_noi', ai: u.ho_ten, ten: u.ten, sang: g || 'hồ sơ mẫu' });
    },
    thu: function () { return goi('thu', {}, 20000); },
    wfw: function () { // WF-W kèm bản băm của khóa (khóa gốc chỉ nằm ở máy chủ này)
      const s = fs.readFileSync(timO(path.join('workflows', 'WF-W_Giao_Dien.json')), 'utf8');
      return s.split('DIEN_KHI_CAI_SHA256_KHOA').join(crypto.createHash('sha256').update(cauHinh().khoa_n8n).digest('hex'));
    }
  };
};
