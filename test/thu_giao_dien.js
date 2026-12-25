// Bộ thử giao diện (giao_dien/), không cần mạng hay trình duyệt:
// A. bản nháp phụ lục: chạy đúng mã nodes/ trên hồ sơ mẫu, tổng trên sheet khớp Locked_Numbers, quyết R12 cả cặp thì tổng giữ nguyên
// B. máy chủ: cài lần đầu, mã mời, vai trò, khóa khi sai nhiều lần, hết phiên, chặn trang khác, chặn đè người khác, ghi có so giá trị cũ
// C. WF-W: Kiem_Khoa, So_Truoc_Ghi
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm'), http = require('http'), crypto = require('crypto');
const { GOC } = require('../scripts/chung');
const PizZip = require('pizzip'), doc = function (p) { return fs.readFileSync(path.join(GOC, p), 'utf8'); };
let loi = 0; const xem = function (ten, dung, them) { if (dung) console.log('OK   ' + ten); else { loi++; console.log('LỖI  ' + ten + (them === undefined ? '' : ': ' + JSON.stringify(them).slice(0, 300))); } };
const H = JSON.parse(doc('giao_dien/mau/ho_so_mau.json'));

async function banNhap() {
  const c = vm.createContext({ console: console, setTimeout: setTimeout, TextDecoder: TextDecoder, TextEncoder: TextEncoder, TTQT_VENDOR: { Buffer: Buffer, PizZip: PizZip } }); c.self = c;
  vm.runInContext(require('../giao_dien/dung.js').maNode(), c); vm.runInContext(doc('giao_dien/web/may.js'), c);
  const M = c.TTQT_MAY; M.dat(H);
  const o = function (k, ten, cot) { const s = k.sheets.find(function (x) { return /Thẩm tra chi tiết/.test(x.ten); }); const h = s.hang.find(function (x) { return x.o.some(function (e) { return e.t === ten; }); }); return h && (h.o.find(function (e) { return e.c === cot; }) || {}).n; };
  const demo = structuredClone(H);
  const dmRow = demo.ttda.find(r=>r.key==='danh_muc_vb_json');
  const dm = JSON.parse(dmRow.value);
  const goc = dm.ds.find(v=>v.ban_goc && v.loai==='hop_dong');
  goc.tep_pl = ['TEST_Drive_123456', 'https://example.org'];
  dm.ds.filter(v=>!v.ban_goc).forEach(v=>v.tep_pl=['TEST_khong_co_goc']);
  dmRow.value = JSON.stringify(dm);
  M.dat(demo);
  const preview = await M.tinh([]);
  const linked = preview.sheets.flatMap(s=>s.hang).filter(r=>r.o.some(e=>e.tep?.length));
  xem('PL01 chỉ gắn đúng nguồn vào dòng hợp đồng', linked.length===1 && linked[0].o.some(e=>e.t===goc.so) &&
    linked[0].o.find(e=>e.tep?.length).tep.join(',')==='TEST_Drive_123456', [preview.loi, linked.length]);
  const z = new PizZip(preview.buf);
  xem('Không nhúng ID hoặc liên kết Drive vào XLSX', !Object.values(z.files).some(f=>!f.dir && /TEST_Drive_123456|drive.google.com/.test(f.asText())));
  M.dat(H);
  const a = await M.tinh([]);
  xem('Bản nháp dựng được khi chưa quyết gì', !a.loi && a.sheets.length >= 6 && a.findings.length === H.findings.length, a.loi || a.findings.length);
  xem('Dòng tổng trên sheet khớp Locked_Numbers (đề nghị, thẩm tra, thanh toán)', o(a, 'Tổng cộng (làm tròn)', 5) === a.lock.cdt_total && o(a, 'Tổng cộng (làm tròn)', 6) === a.lock.verified_total && o(a, 'Tổng cộng (làm tròn)', 9) === a.lock.paid_total, a.lock);
  const r12 = a.findings.filter(function (f) { return f.rule_id === 'R12'; }).map(function (f) { return f.finding_id; });
  const b = await M.tinh([{ ids: r12, status: 'Chấp nhận', y: '' }]);
  xem('Chấp nhận cả cặp R12: xây dựng, thiết bị đổi, tổng thẩm tra giữ nguyên', r12.length === 2 && b.lock.verified_total === a.lock.verified_total && o(b, 'Chi phí thiết bị', 6) === 138056000, b.lock);
  const r = H.raw.find(function (x) { return /Giám sát/.test(x.name); }), f5 = a.findings.find(function (f) { return /\|R05\|5-/.test(f.finding_id); });
  const d = await M.tinh([{ ids: [f5.finding_id], status: 'Ý kiến riêng', y: 'Đã thanh toán đúng 157.412.000 đồng', so: { row_number: r.row_number, truong: 'paid_amount_vnd', gia_tri: 157412000 } }]);
  xem('Nhập số khác: phải thu hồi về 0', a.lock.no_phai_thu_total === 3410000 && d.lock.no_phai_thu_total === 0, d.lock);
  M.dat(Object.assign({}, H, { loi_mau: 'thử' })); const e = await M.tinh([]);
  xem('Thiếu file mẫu: vẫn trả phát hiện và tổng, có lời báo', !!e.loi && e.findings.length === H.findings.length && e.lock.cdt_total > 0, e.loi);
  const raw2 = H.raw.concat(H.raw.map(function (x, i) { return Object.assign({}, x, { ref_id: 'PL-BANG2', row_number: 500 + i, cdt_settlement_vnd: x.cdt_settlement_vnd ? Math.round(Number(x.cdt_settlement_vnd) * 0.5) : x.cdt_settlement_vnd, verified_settlement_vnd: x.verified_settlement_vnd ? Math.round(Number(x.verified_settlement_vnd) * 0.5) : x.verified_settlement_vnd }); }));
  M.dat(Object.assign({}, H, { raw: raw2, findings: [] }));
  const g1 = await M.tinh([]), bp = g1.findings.filter(function (f) { return /\|R09\|bang-chi-phi\|/.test(f.finding_id); });
  xem('Nhiều bảng chi phí chưa quyết: bản nháp tạm lấy bảng ĐANG DÙNG, vẫn giữ status Mới', !g1.loi && g1.sheets.length >= 6 && bp.length === 2 && bp.every(function (f) { return f.status === 'Mới'; }) && o(g1, 'Tổng cộng (làm tròn)', 5) === a.lock.cdt_total, g1.loi || bp.map(function (f) { return f.status; }));
  const g2 = await M.tinh(bp.map(function (f) { return { ids: [f.finding_id], dong: [f], status: 'Chấp nhận', y: '' }; }));
  xem('Nhiều bảng chi phí chọn cả hai: vẫn báo lỗi', !!g2.loi, g2.loi);
  const b1 = bp.find(function (f) { return !/PL-BANG2$/.test(f.finding_id); }), b2 = bp.find(function (f) { return /PL-BANG2$/.test(f.finding_id); });
  const g3 = await M.tinh([{ ids: [b1.finding_id], dong: [b1], status: 'Bỏ qua', y: '' }, { ids: [b2.finding_id], dong: [b2], status: 'Chấp nhận', y: '' }]);
  xem('Nhiều bảng chi phí chọn bảng thứ hai: bản nháp chuyển đúng theo bảng đã chọn', !g3.loi && g3.sheets.length >= 6 && g3.lock.cdt_total < a.lock.cdt_total && o(g3, 'Tổng cộng (làm tròn)', 5) === g3.lock.cdt_total, g3.loi || g3.lock);
}

async function mayChu() {
  const goc = fs.mkdtempSync(path.join(os.tmpdir(), 'ttqt-')), tao = require('../giao_dien/may_chu/may_chu.js'); let gio = Date.now();
  // n8n giả: trả dữ liệu hồ sơ mẫu, ghi lại lệnh nhận được
  const nhan = []; let traGhi = null;
  const n8n = http.createServer(function (q, s) { let b = ''; q.on('data', function (d) { b += d; }); q.on('end', function () { const j = JSON.parse(b); nhan.push({ khoa: q.headers['x-ttqt-khoa'], j: j }); s.setHeader('content-type', 'application/json');
    const tl = { thu: { ok: 1 }, ds: { ho_so: [{ dossier_id: H.did, ten: 'A', findings: H.findings.map(function (f) { return { finding_id: f.finding_id, status: f.status, y: 0 }; }) }] }, doc: Object.assign({}, H, { config: [{ key: 'MAU_BC_PHONG', value: 'bc_1234567890' }, { key: 'MAU_QD_STC', value: 'qd_1234567890' }, { key: 'MAU_PL_STC', value: 'pl_1234567890' }], mau_bieu: [] }), mau: { b64: 'eA==' }, tinh_trang: { so_loi_mo: 2, ds_loi: [] }, ghi: traGhi || { da_ghi: (j.dong || []).map(function (r) { return r.finding_id; }), xung_dot: [] } }[j.viec]; s.end(JSON.stringify(tl)); }); });
  await new Promise(function (r) { n8n.listen(0, '127.0.0.1', r); });
  const m = tao({ TTQT_DU_LIEU: goc, TTQT_MA_CAI_DAT: 'aaaa-bbbb', TTQT_KIEM_BAN_MOI: '0' }, { gio: function () { return gio; } }); await new Promise(function (r) { m.may.listen(0, '127.0.0.1', r); });
  const G = 'http://127.0.0.1:' + m.may.address().port;
  const goi = async function (p, than, ck, dau) { const r = await fetch(G + p, { method: than === undefined ? 'GET' : 'POST', headers: Object.assign({ 'content-type': 'application/json', 'x-ttqt': '1', cookie: ck || '' }, dau), body: than === undefined ? undefined : JSON.stringify(than) }); const t = await r.text(); let j; try { j = JSON.parse(t); } catch (e) { j = t; } return { ma: r.status, j: j, ck: (r.headers.get('set-cookie') || '').split(';')[0], ckDay: r.headers.get('set-cookie') || '', csp: r.headers.get('content-security-policy') || '' }; };
  let r = await goi('/api/cai-dat', { ma: 'sai', ten: 'qt', ho_ten: 'Quản Trị', mat_khau: 'mot hai ba bon' }); xem('Cài lần đầu: sai mã thì từ chối', r.ma === 403);
  r = await goi('/api/cai-dat', { ma: 'aaaa-bbbb', ten: 'qt', ho_ten: 'Quản Trị', mat_khau: 'ngan' }); xem('Mật khẩu ngắn bị từ chối', r.ma === 400);
  r = await goi('/api/cai-dat', { ma: 'aaaa-bbbb', ten: 'qt', ho_ten: 'Quản Trị', mat_khau: 'mot hai ba bon' }); const qt = r.ck;
  xem('Tạo quản trị, cookie HttpOnly, SameSite=Strict', r.ma === 200 && /HttpOnly/.test(r.ckDay) && /SameSite=Strict/.test(r.ckDay), r);
  r = await goi('/api/cai-dat', { ma: 'aaaa-bbbb', ten: 'k2', ho_ten: 'Kẻ Lạ', mat_khau: 'mot hai ba bon' }); xem('Không cài lần hai', r.ma === 409);
  r = await goi('/api/quan-tri/them', { ten: 'cv', ho_ten: 'Chuyên Viên', vai: 'chuyen_vien' }, qt); const moi = r.j.ma_moi; xem('Tạo người, có mã mời', r.ma === 200 && !!moi, r.j);
  const moi2 = (await goi('/api/quan-tri/them', { ten: 'xem', ho_ten: 'Người Xem', vai: 'chi_xem' }, qt)).j.ma_moi;
  r = await goi('/api/dang-nhap', { ten: 'cv', mat_khau: '' }); xem('Chưa đặt mật khẩu thì không đăng nhập được', r.ma === 401);
  r = await goi('/api/kich-hoat', { ten: 'cv', ma_moi: moi, mat_khau: 'nam sau bay tam' }); const cv = r.ck; xem('Dùng mã mời đặt mật khẩu', r.ma === 200, r.j);
  r = await goi('/api/kich-hoat', { ten: 'cv', ma_moi: moi, mat_khau: 'nam sau bay tam' }); xem('Mã mời chỉ dùng một lần', r.ma === 403);
  const xm = (await goi('/api/kich-hoat', { ten: 'xem', ma_moi: moi2, mat_khau: 'chin muoi muoi mot' })).ck;
  const luu = fs.readFileSync(path.join(goc, 'nguoi_dung.json'), 'utf8') + fs.readFileSync(path.join(goc, 'phien.json'), 'utf8'); xem('File dữ liệu không chứa mật khẩu, mã phiên', !/mot hai|nam sau|chin muoi/.test(luu) && luu.indexOf(cv.slice(5)) < 0);
  xem('Hai người cùng mật khẩu vẫn khác bản băm (muối riêng)', new Set(JSON.parse(fs.readFileSync(path.join(goc, 'nguoi_dung.json'), 'utf8')).map(function (u) { return u.muoi; })).size === 3);
  xem('Chưa đăng nhập không đọc được hồ sơ', (await goi('/api/ho-so')).ma === 401);
  xem('Chuyên viên không vào được quản trị', (await goi('/api/quan-tri/nguoi-dung', undefined, cv)).ma === 403 && (await goi('/api/quan-tri/wf-w', undefined, cv)).ma === 403);
  xem('Trang khác gửi lệnh hộ bị chặn (Origin, tiêu đề riêng)', (await goi('/api/dang-xuat', {}, cv, { origin: 'https://xau.vn' })).ma === 403 && (await goi('/api/dang-xuat', {}, cv, { 'x-ttqt': '' })).ma === 403);
  r = await goi('/'); xem('CSP chặn mã ngoài', /script-src 'self'/.test(r.csp) && !/unsafe-eval/.test(r.csp));
  xem('Không đọc được file ngoài thư mục web', (await goi('/..%2fmay_chu%2fmay_chu.js')).ma === 404 && (await goi('/%2e%2e/may_chu/kho.js')).ma === 404);
  // nối n8n giả
  r = await goi('/api/quan-tri/ket-noi', { n8n: 'http://127.0.0.1:' + n8n.address().port }, qt); xem('Lưu kết nối, thử kết nối', r.ma === 200 && (await goi('/api/quan-tri/thu', {}, qt)).ma === 200);
  const wf = (await goi('/api/quan-tri/wf-w', undefined, qt)).j; xem('WF-W tải về có bản băm của đúng khóa gửi đi, không có khóa gốc', JSON.stringify(wf).indexOf(crypto.createHash('sha256').update(nhan[0].khoa).digest('hex')) > 0 && JSON.stringify(wf).indexOf(nhan[0].khoa) < 0);
  r = await goi('/api/ho-so/doc?id=' + H.did, undefined, xm); xem('Đọc hồ sơ, chọn mẫu bằng node Chon_Mau của WF-C', r.ma === 200 && r.j.ho_so.chon_mau.map(function (x) { return x.vai_tro; }).join() === 'BC_PHONG,PL' && !r.j.ho_so.config, r.j.loi || r.j.ho_so.loi_mau);
  const f0 = H.findings[0].finding_id, q = { ids: [f0], status: 'Chấp nhận', y: '' };
  xem('Người chỉ xem không quyết được', (await goi('/api/ho-so/quyet', { id: H.did, g: f0, quyet: q }, xm)).ma === 403);
  r = await goi('/api/ho-so/quyet', { id: H.did, g: f0, quyet: q, luc_cu: 0 }, cv); xem('Chuyên viên quyết, ghi tên', r.ma === 200 && r.j.quyet[f0].ai === 'Chuyên Viên', r.j);
  xem('Người khác quyết theo bản cũ bị chặn', (await goi('/api/ho-so/quyet', { id: H.did, g: f0, quyet: q, luc_cu: 0 }, qt)).ma === 409);
  xem('Mã phát hiện của hồ sơ khác, ý kiến riêng trống bị từ chối', (await goi('/api/ho-so/quyet', { id: H.did, g: 'x', quyet: { ids: ['KHAC|R1|a'], status: 'Bỏ qua' } }, cv)).ma === 400 && (await goi('/api/ho-so/quyet', { id: H.did, g: f0, quyet: { ids: [f0], status: 'Ý kiến riêng', y: ' ' } }, cv)).ma === 400);
  const nhom = [f0, H.findings[1].finding_id]; r = await goi('/api/ho-so/quyet', { id: H.did, g: 'nhom', quyet: { ids: nhom, status: 'Bỏ qua', y: '' } }, cv); xem('Một phát hiện chỉ thuộc một quyết định', Object.keys(r.j.quyet).join() === 'nhom', r.j.quyet);
  traGhi = { da_ghi: [f0], xung_dot: [{ finding_id: nhom[1], status: 'Chấp nhận', y: '' }] }; r = await goi('/api/ho-so/ghi', { id: H.did }, cv); const lg = nhan.filter(function (x) { return x.j.viec === 'ghi'; }).pop().j;
  xem('Ghi: gửi kèm giá trị cũ, dòng xung đột giữ lại', r.j.da_ghi === 1 && r.j.xung_dot.length === 1 && lg.dong[0].cu_status === 'Mới' && lg.nguoi === 'Chuyên Viên' && !!(await goi('/api/ho-so/soan?id=' + H.did, undefined, cv)).j.quyet.nhom, r.j);
  traGhi = null; r = await goi('/api/ho-so/ghi', { id: H.did }, cv); xem('Ghi xong thì không còn quyết định chờ', r.j.da_ghi === 2 && !Object.keys((await goi('/api/ho-so/soan?id=' + H.did, undefined, cv)).j.quyet).length, r.j);
  r = await goi('/api/nhat-ky?id=' + H.did, undefined, xm); xem('Nhật ký hồ sơ có người, việc', r.j.dong.some(function (d) { return d.viec === 'ghi' && d.ai === 'Chuyên Viên'; }));
  r = await goi('/api/ho-so/ghi-chu', { id: H.did, phat_hien: f0, noi: 'Đã hỏi chủ đầu tư' }, cv); xem('Ghi chú trao đổi: có tên người, người chỉ xem không gửi được', r.j.ghi_chu[f0][0].ai === 'Chuyên Viên' && (await goi('/api/ho-so/ghi-chu', { id: H.did, phat_hien: f0, noi: 'a' }, xm)).ma === 403 && (await goi('/api/ho-so/ghi-chu', { id: H.did, phat_hien: 'KHAC|1', noi: 'a' }, cv)).ma === 400);
  xem('Phân công: chuyên viên chỉ nhận cho mình, không giao cho người chỉ xem', (await goi('/api/ho-so/phan-cong', { id: H.did, ten: 'qt' }, cv)).ma === 403 && (await goi('/api/ho-so/phan-cong', { id: H.did, ten: 'xem' }, qt)).ma === 400 && (await goi('/api/ho-so/phan-cong', { id: H.did, ten: 'cv', han: '2026-12-31' }, cv)).ma === 200);
  xem('Hồ sơ đã có người phụ trách: chuyên viên khác không lấy được, quản trị đổi được', (await goi('/api/ho-so/phan-cong', { id: H.did, ten: 'qt' }, qt)).ma === 200 && (await goi('/api/ho-so/phan-cong', { id: H.did, ten: 'cv' }, cv)).ma === 403);
  r = await goi('/api/quan-tri/tinh-trang', undefined, qt); xem('Tình trạng hệ thống: phiên bản, bản lưu, lỗi vận hành', r.j.ban === require('../giao_dien/package.json').version && r.j.chup === new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10) && r.j.van_hanh && r.j.van_hanh.so_loi_mo === 2, r.j);
  const luuNgay = path.join(goc, 'sao_luu', r.j.chup); xem('Bản lưu hằng ngày có tài khoản, không có phiên', fs.existsSync(luuNgay) && !fs.existsSync(path.join(luuNgay, 'phien.json')) && m.kho.chup(r.j.chup) === false);
  for (let i = 1; i <= 16; i++) m.kho.chup('2027-01-' + String(i).padStart(2, '0')); xem('Giữ 14 bản lưu gần nhất', m.kho.dsChup().length === 14 && m.kho.dsChup()[0] === '2027-01-03', m.kho.dsChup());
  for (let i = 0; i < 5; i++) await goi('/api/dang-nhap', { ten: 'cv', mat_khau: 'sai sai sai ' + i });
  xem('Sai 5 lần thì khóa, kể cả nhập đúng', (await goi('/api/dang-nhap', { ten: 'cv', mat_khau: 'nam sau bay tam' })).ma === 429);
  gio += 16 * 60000; xem('Hết 15 phút đăng nhập lại được', (await goi('/api/dang-nhap', { ten: 'cv', mat_khau: 'nam sau bay tam' })).ma === 200);
  r = await goi('/api/quan-tri/sua', { ten: 'cv', khoa: true }, qt); xem('Khóa tài khoản thì phiên đang mở cũng đóng', (await goi('/api/ho-so', undefined, cv)).ma === 401);
  xem('Không tự bỏ quyền quản trị cuối cùng', (await goi('/api/quan-tri/sua', { ten: 'qt', vai: 'chi_xem' }, qt)).ma === 400);
  gio += 9 * 3600000; xem('Không dùng quá 8 giờ thì hết phiên', (await goi('/api/ho-so', undefined, qt)).ma === 401);
  // kiểm GET /api/thuong-hieu mặc định (chưa đăng nhập không lộ n8n_url)
  r = await goi('/api/thuong-hieu');
  xem('Thương hiệu mặc định: màu #0b4a58, ẩn n8n_url khi chưa đăng nhập', r.ma === 200 && r.j.mau === '#0b4a58' && r.j.n8n_url === '' && r.j.ban === require('../giao_dien/package.json').version, r.j);
  await new Promise(resolve => { m.may.close(resolve); m.may.closeAllConnections(); });
  // kiểm GET /api/thuong-hieu với biến môi trường tùy chỉnh & fallback màu sai
  const m2 = tao({ TTQT_DU_LIEU: goc, TTQT_MA_CAI_DAT: 'aaaa-bbbb', TTQT_KIEM_BAN_MOI: '0', TTQT_TEN_SO: 'Sở Tài chính', TTQT_TEN_PHONG: 'Phòng Đầu tư', TTQT_MAU: '#1e3a5f', N8N_DIA_CHI: 'https://n8n.example.vn/' }, { gio: function () { return gio; } });
  await new Promise(function (rs) { m2.may.listen(0, '127.0.0.1', rs); });
  const G2 = 'http://127.0.0.1:' + m2.may.address().port;
  const goi2 = async function (p, than, ck) { const res = await fetch(G2 + p, { method: than === undefined ? 'GET' : 'POST', headers: { 'content-type': 'application/json', 'x-ttqt': '1', cookie: ck || '' }, body: than === undefined ? undefined : JSON.stringify(than) }); return { ma: res.status, j: await res.json(), ck: (res.headers.get('set-cookie') || '').split(';')[0] }; };
  const th1 = await goi2('/api/thuong-hieu');
  const dn2 = await goi2('/api/dang-nhap', { ten: 'qt', mat_khau: 'mot hai ba bon' });
  const th2 = await goi2('/api/thuong-hieu', undefined, dn2.ck);
  xem('Thương hiệu tùy chỉnh: đọc TTQT_TEN_SO, TTQT_TEN_PHONG, TTQT_MAU, hiện n8n_url khi đã đăng nhập', th1.j.ten_so === 'Sở Tài chính' && th1.j.ten_phong === 'Phòng Đầu tư' && th1.j.mau === '#1e3a5f' && th1.j.n8n_url === '' && th2.j.n8n_url === 'https://n8n.example.vn', [th1.j, th2.j]);
  await new Promise(resolve => { m2.may.close(resolve); m2.may.closeAllConnections(); });
  const m3 = tao({ TTQT_DU_LIEU: goc, TTQT_MA_CAI_DAT: 'aaaa-bbbb', TTQT_KIEM_BAN_MOI: '0', TTQT_MAU: 'mau-khong-hop-le' }, { gio: function () { return gio; } });
  await new Promise(function (rs) { m3.may.listen(0, '127.0.0.1', rs); });
  const th3 = await (await fetch('http://127.0.0.1:' + m3.may.address().port + '/api/thuong-hieu')).json();
  xem('Thương hiệu màu không hợp lệ thì quay về #0b4a58', th3.mau === '#0b4a58', th3);
  await new Promise(resolve => { m3.may.close(resolve); m3.may.closeAllConnections(); });
  await new Promise(resolve => { n8n.close(resolve); n8n.closeAllConnections(); }); fs.rmSync(goc, { recursive: true, force: true });
}

function wfW() {
  const khoa = 'abc', bam = crypto.createHash('sha256').update(khoa).digest('hex'), ch = function (ten, map, inp, doi) { const mk = function (a) { return { all: function () { return a.map(function (j) { return { json: j }; }); }, first: function () { return { json: a[0] || {} }; } }; }; let s = doc('nodes/WF-W/' + ten + '.js'); if (doi) s = s.replace('DIEN_KHI_CAI_SHA256_KHOA', bam); return new Function('$', '$input', s)(function (n) { return mk(map[n]); }, mk(inp || [])); };
  const vao = function (b, dau, doi) { return ch('Kiem_Khoa', { Webhook_Giao_Dien: [{ body: b }] }, [{ bam: dau }], doi)[0].json; };
  xem('WF-W: đúng khóa thì qua, sai khóa hoặc chưa điền khóa thì chặn', vao({ viec: 'thu' }, bam, true).nhanh === 0 && vao({ viec: 'thu' }, 'x', true).loi === 'sai_khoa' && vao({ viec: 'thu' }, bam, false).loi === 'sai_khoa' && vao({ viec: 'thu' }, 'DIEN_KHI_CAI_SHA256_KHOA', false).loi === 'sai_khoa');
  xem('WF-W: lệnh lạ, thiếu mã hồ sơ, mã file lạ bị chặn', vao({ viec: 'xoa' }, bam, true).nhanh === 5 && vao({ viec: 'doc' }, bam, true).nhanh === 5 && vao({ viec: 'mau', file_id: '../a' }, bam, true).nhanh === 5);
  const co = [{ dossier_id: 'A', finding_id: 'A|1', status: 'Mới' }, { dossier_id: 'A', finding_id: 'A|2', status: 'Bỏ qua' }, { dossier_id: 'B', finding_id: 'B|1', status: 'Mới' }];
  const k = ch('So_Truoc_Ghi', { Kiem_Khoa: [{ dossier_id: 'A' }], Ghi_Doc_Findings: co, Webhook_Giao_Dien: [{ body: { nguoi: 'An', dong: [{ finding_id: 'A|1', status: 'Chấp nhận', cu_status: 'Mới' }, { finding_id: 'A|2', status: 'Chấp nhận', cu_status: 'Mới' }, { finding_id: 'B|1', status: 'Chấp nhận', cu_status: 'Mới' }, { finding_id: 'A|1', status: 'Đã duyệt', cu_status: 'Mới' }] } }] })[0].json;
  xem('WF-W: chỉ ghi dòng của hồ sơ chưa ai sửa, status hợp lệ', k.ghi.length === 1 && k.xung_dot.length === 1 && k.bo.length === 2, k);
}
function wfWDS() {
  const T = { DS_Findings: [{ dossier_id: 'A', finding_id: 'A|1', severity: 'Cao', status: 'Mới' }], DS_TTDA: [{ dossier_id: 'A', key: 'ten_du_an', value: 'Dự án A' }], DS_Locked: [{ dossier_id: 'A', key: 'cdt_total', value_vnd: '100' }, { dossier_id: 'A', key: 'verified_total', value_vnd: '' }], DS_Xuat: [], TT_Loi: [{ khoa: '_x', trang_thai: 'moi' }, { khoa: 'a', trang_thai: 'da_sua' }, { khoa: 'b', trang_thai: 'moi', lan_cuoi: '2026-12-01', thong_diep: 'cũ' }, { khoa: 'c', trang_thai: 'moi', lan_cuoi: '2026-12-20', thong_diep: 'mới' }] };
  const ch = function (t) { return new Function('$', doc('nodes/WF-W/' + t + '.js'))(function (n) { return { all: function () { return T[n].map(function (j) { return { json: j }; }); } }; })[0].json; };
  const a = ch('Gop_Danh_Sach').ho_so[0], b = ch('Gop_Tinh_Trang'); xem('WF-W: danh sách có tổng tiền, bỏ ô trống; lỗi mở mới nhất trước', a.ten === 'Dự án A' && a.so.cdt_total === 100 && !('verified_total' in a.so) && a.findings[0].cao === 1 && b.so_loi_mo === 2 && b.ds_loi[0].thong_diep === 'mới', [a, b]);
}
(async function () { await banNhap(); await mayChu(); wfW(); wfWDS(); console.log(loi ? 'Thử giao diện: ' + loi + ' LỖI' : 'Thử giao diện: không lỗi'); process.exit(loi ? 1 : 0); })().catch(function (e) { console.log('LỖI  ' + e.stack); process.exit(1); });
