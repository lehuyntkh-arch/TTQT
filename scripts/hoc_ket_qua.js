'use strict';
const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');
const loai = ['PL', 'BC', 'QD'];
const maLoai = new Map([['Phụ lục','PL'], ['Báo cáo','BC'], ['Quyết định','QD']]);
const cot = ['loai', 'file_he_thong', 'file_hoan_chinh', 'vi_tri', 'ban_he_thong',
  'ban_chuyen_vien', 'kieu', 'ghi_chu', 'nguon_sai', 'ban_goc_wfc'];

function che(x) {
  return String(x ?? '').replace(/[\x00-\x1f\x85\u2028\u2029]/g, ' ')
    .replace(/https?:\/\/[^\s"<>]+|www\.\S+|[\w.+%-]+@[\w.-]+|AIza[\w-]+/gi, '[ẩn]')
    .replace(/(?:bearer\s+|(?:[\w-]*token|api[_ -]?key)["']?(?:\s*[:=]\s*|\s+)["']?(?:bearer\s+)?)[^\s"',}]+/gi, '[ẩn]');
}
const gon = x => che(x).slice(0, 200);
function docTep(file) {
  const wb = XLSX.readFile(file);
  const bang = ten => wb.Sheets[ten] ? XLSX.utils.sheet_to_json(wb.Sheets[ten],
    { header: 1, defval: '', blankrows: false }).slice(1) : [];
  if (!wb.Sheets.Doi_Chieu) throw Error('Thiếu Doi_Chieu');
  const tt = Object.fromEntries(bang('Thong_Tin'));
  const vet = bang('Truy_Vet');
  const meta = Object.fromEntries(vet.filter(r => r[0] === 'META').map(r => r.slice(1)));
  const ma = meta.ma_ho_so || tt['Mã hồ sơ'] || path.basename(file).slice(9, -5);
  if (!ma) throw Error('Thiếu mã hồ sơ');
  const dong = bang('Doi_Chieu').map(r => Object.fromEntries(cot.map((k,i) => [k, r[i] ?? ''])));
  for (const r of dong) r.loai = maLoai.get(r.loai) || r.loai;
  return { ma: String(ma), dong, vet, meta: { ...tt, ...meta }, coVet: !!wb.Sheets.Truy_Vet };
}

function docDot(dir) {
  const files = fs.readdirSync(dir).filter(f => /^DoiChieu_.+\.xlsx$/i.test(f)).sort();
  if (!files.length) throw Error('Không có file đối chiếu');
  return files.map(f => docTep(path.join(dir, f)));
}

async function doiChieu(args) {
  const items = [];
  for (const l of loai) {
    const ht = args['ht-' + l.toLowerCase()], hc = args['hc-' + l.toLowerCase()];
    if (!!ht !== !!hc) throw Error('Thiếu cặp');
    if (!ht) continue;
    for (const [vai, file] of [['he_thong', ht], ['hoan_chinh', hc]]) {
      items.push({ json: { dossier_id: args.ma, loai: l, vai, ten: path.basename(file) },
        binary: { data: { buf: fs.readFileSync(file) } } });
    }
  }
  if (!items.length) throw Error('Thiếu file');
  // Sandbox n8n chỉ nạp mã node trong kho, không chạy mã từ tài liệu.
  const AF = Object.getPrototypeOf(async function () {}).constructor;
  const code = fs.readFileSync(path.join(__dirname, '../nodes/WF-LT/Doi_Chieu.js'), 'utf8');
  const helpers = { getBinaryDataBuffer: async i => items[i].binary.data.buf };
  const out = await new AF('$', '$input', 'require', code).call({ helpers },
    () => { throw Error('Không có node khác'); }, { all: () => items }, name => {
      if (!['pizzip', 'xlsx'].includes(name)) throw Error('Ngoài sandbox');
      return require(name);
    });
  const dong = out.map(o => o.json);
  const vet = dong.flatMap(r => (r._ai_sua || []).map(a =>
    ['AI_SUA', r.loai + '|' + a.ma + '|v' + a.vong, JSON.stringify(a)]));
  const tongSoO = dong.reduce((s, r) => s + (+r._tong_so_o_so || 0), 0);
  const meta = tongSoO > 0 ? { tong_so_o_so: tongSoO } : {};
  return { ma: args.ma, dong, vet, meta, coVet: dong.some(r => Array.isArray(r._ai_sua)) };
}

function mau(x, ma) {
  return che(x).replaceAll(ma, ' ').toLowerCase()
    .replace(/\[ẩn\]|[\w-]{18,}|\d+(?:[.,:/-]\d+)*/g, ' ')
    .replace(/[^\p{L}\p{M}]+/gu, ' ').trim();
}
function gom(map, ma, r) {
  const {loai, kieu, nguon_sai = '', vi_tri = ''} = r;
  const vt = String(vi_tri);
  const laXlsx = vt.includes('!');
  const muc = laXlsx ? vt.split('!')[0] : (/^P\d+/i.test(vt.trim()) ? 'Đoạn Word' : mau(vt, ma));
  const cotO = laXlsx ? (vt.split('!')[1].match(/^([A-Z]+)\d+/) || [])[1] || '' : '';
  const mA = mau(r.ban_he_thong, ma), mB = mau(r.ban_chuyen_vien, ma);
  const chu = (mA || mB) ? (mA + ' → ' + mB) : (cotO ? '(ô số cột ' + cotO + ')' : '(ô số)');
  const khoa = [loai, gon(muc), kieu, nguon_sai, chu].join('|');
  const lo = nguon_sai === 'sw_kt_sua_lo';
  const uu_tien = kieu === 'sửa số' ? 1 : lo ? 2 : kieu.endsWith('(dòng)') ? 3 : kieu === 'sửa chữ' ? 4 : 5;
  const tang = lo ? 'SW-KT' : uu_tien === 1 ? 'WF-0/SW-File, WF-B, WF-C' :
    uu_tien === 3 ? 'Mẫu biểu' : 'WF-C';
  if (!map.has(khoa)) map.set(khoa, { loai, muc: gon(muc), kieu, nguon_sai,
    mau: gon(chu), uu_tien, tang, ho_so: new Set(), so_lan: 0, vi_du: [] });
  const c = map.get(khoa);
  if (!c.ho_so.has(ma) && c.vi_du.length < 3) c.vi_du.push({ ma, vi_tri: gon(vi_tri),
    ban_he_thong: gon(r.ban_he_thong), ban_chuyen_vien: gon(r.ban_chuyen_vien),
    ban_goc_wfc: gon(r.ban_goc_wfc) });
  c.ho_so.add(ma);
  c.so_lan++;
}

function khoiTao() {
  const dem = () => ({ PL: 0, BC: 0, QD: 0 });
  return { sua_so: dem(), sua_chu: dem(), sw_kt_sua_lo: 0, sw_kt_tong: 0,
    cho_trong: 0, pdf_da_ky: 0, tong_so: 0 };
}
function tyLe(k) {
  const phanTram = (a,b) => b && a <= b ? +(100*a/b).toFixed(2) : null;
  const sai = Object.values(k.sua_so).reduce((a,b) => a+b, 0);
  k.ty_le_khop_so = k.tong_so >= sai ? phanTram(k.tong_so-sai, k.tong_so) : null;
  k.ty_le_sua_lo = phanTram(k.sw_kt_sua_lo, k.sw_kt_tong);
  return k;
}
function cong(k, key, n) {
  if (k[key] === null || n === null) k[key] = null;
  else k[key] += n;
}
function baoCao(dot) {
  const map = new Map(), nhom = new Map(), tong = khoiTao();
  for (const {ma, dong, vet, meta, coVet} of dot) {
    if (!nhom.has(ma)) nhom.set(ma, { ma, kpi: khoiTao(), lan: [] });
    const hs = nhom.get(ma), k = hs.kpi;
    const ngay = meta.ngay_xuat_ht || meta['Ngày xuất hệ thống (PL/BC/QD)'] ||
      [...new Set(dong.map(r => r.loai + ':' + (r.file_he_thong?.match(/\d{8}-\d{4}/)?.[0] || '?')))].join('; ');
    const lan = { ngay_xuat_ht: gon(ngay), canh_bao: [], truy_vet: vet.map(r => r.map(gon)) };
    hs.lan.push(lan);
    let daSua = coVet ? 0 : null;
    for (const [phan,, v] of vet) {
      if (phan !== 'AI_SUA') continue;
      try {
        if (/^đã sửa$/iu.test(String(JSON.parse(v).ket_qua).trim())) daSua++;
      } catch { daSua = null; lan.canh_bao.push('AI_SUA không hợp lệ'); break; }
    }
    cong(k, 'sw_kt_tong', daSua);
    for (const r of dong) {
      const {loai: l, kieu, nguon_sai: nguon} = r;
      if (kieu === 'không đổi') continue;
      if (['lỗi đọc','thiếu file','cắt bớt'].includes(kieu) || !loai.includes(l)) {
        lan.canh_bao.push(l + ' ' + kieu);
        continue;
      }
      if ([kieu, nguon].includes('pdf_da_ky')) { k.pdf_da_ky++; continue; }
      if ([kieu, nguon].includes('dien_cho_trong')) { k.cho_trong++; continue; }
      if (nguon === 'sw_kt_sua_lo') k.sw_kt_sua_lo++;
      if (kieu === 'sửa số') k.sua_so[l]++;
      if (kieu === 'sửa chữ') k.sua_chu[l]++;
      gom(map, ma, r);
    }
    // Dòng "không đổi" đại diện cả file, không thể đếm như một ô.
    const n = Number(meta.tong_so_o_so || meta.tong_so_o || meta.tong_so_o_doan ||
      meta['Tổng số ô/đoạn có số'] || meta['Tổng số ô/đoạn'] || meta['Tổng số ô số'] || meta['Tổng số ô']);
    cong(k, 'tong_so', Number.isSafeInteger(n) && n > 0 && !lan.canh_bao.length ? n : null);
  }
  const ho_so = [...nhom.values()];
  for (const {kpi: k} of ho_so) {
    for (const key of Object.keys(tong)) {
      if (typeof tong[key] === 'object' && tong[key]) {
        for (const l of loai) tong[key][l] += k[key][l];
      } else cong(tong, key, k[key]);
    }
    tyLe(k);
  }
  const cum = [...map.values()].map(c => ({ ...c, so_ho_so: c.ho_so.size, ho_so: [...c.ho_so] }))
    .sort((a,b) => Number(b.so_ho_so > 1) - Number(a.so_ho_so > 1) ||
      a.uu_tien-b.uu_tien || b.so_ho_so-a.so_ho_so || b.so_lan-a.so_lan);
  return JSON.parse(JSON.stringify({ tong: tyLe(tong), ho_so, cum },
    (_, v) => typeof v === 'string' ? che(v) : v));
}

function tomTat(bc, out) {
  const ds = o => loai.map(l => o[l]).join('/');
  const pt = n => n == null ? '?' : n + '%';
  const hang = (ma,k) => [ma, pt(k.ty_le_khop_so), ds(k.sua_so), ds(k.sua_chu),
    k.sw_kt_sua_lo + '/' + (k.sw_kt_tong ?? '?') + ' (' + pt(k.ty_le_sua_lo) + ')',
    k.cho_trong, k.pdf_da_ky].join(' | ');
  const lines = ['Hồ sơ | Khớp số | Số PL/BC/QD | Chữ PL/BC/QD | SW-KT lố/đã sửa | Điền trống | PDF ký',
    hang('Tổng', bc.tong), '? = thiếu mẫu số hợp lệ hoặc không có lượt sửa'];
  for (const h of bc.ho_so.slice(0,18)) lines.push(hang(gon(h.ma), h.kpi));
  if (bc.ho_so.length > 18) lines.push('Còn ' + (bc.ho_so.length-18) + ' hồ sơ');
  lines.push('Cảnh báo: ' + bc.ho_so.flatMap(h => h.lan.flatMap(l => l.canh_bao)).length,
    'Cụm ưu tiên (' + bc.cum.length + ' cụm, xếp mẫu lặp trước)');
  for (const c of bc.cum.slice(0,39-lines.length)) lines.push(
    [c.so_ho_so + ' hồ sơ', c.loai, c.muc, c.kieu, c.mau.slice(0,60), c.tang].join(' | '));
  lines.push(out ? 'JSON: ' + che(out) : 'Dùng --out để lưu JSON chi tiết');
  return lines.join('\n');
}

async function main(argv) {
  const args = Object.create(null);
  for (let i=0; i<argv.length; i+=2) {
    if (!/^--(thu-muc|ma|out|(ht|hc)-(pl|bc|qd))$/.test(argv[i]) || !argv[i+1] ||
        argv[i+1].startsWith('--') || argv[i].slice(2) in args) throw Error('Sai tham số');
    args[argv[i].slice(2)] = argv[i+1];
  }
  const dir = args['thu-muc'];
  if (dir ? Object.keys(args).some(k => !['thu-muc','out'].includes(k)) : !args.ma) throw Error('Sai chế độ');
  if (args.out && Object.keys(args).some(k => /^(ht|hc)-/.test(k) &&
    path.resolve(args[k]) === path.resolve(args.out))) throw Error('Trùng đầu vào');
  const bc = baoCao(dir ? docDot(dir) : [await doiChieu(args)]);
  if (args.out) {
    if (!/\.json$/i.test(args.out)) throw Error('Cần file JSON');
    fs.mkdirSync(path.dirname(args.out), { recursive: true });
    // Thay file qua rename để không ghi xuyên liên kết vào tài liệu gốc.
    const tmp = args.out + '.' + process.pid + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(bc, null, 2), { flag: 'wx', mode: 0o600 });
    fs.renameSync(tmp, args.out);
  }
  console.log(tomTat(bc, args.out));
}
module.exports = { che, docTep, docDot, doiChieu, baoCao, tomTat };
if (require.main === module) main(process.argv.slice(2)).catch(() => {
  console.error('Không thể đối chiếu. Kiểm tra --thu-muc có DoiChieu_*.xlsx hoặc --ma và cặp --ht-*/--hc-*, quyền đọc và --out <file.json>.');
  process.exitCode = 1;
});
