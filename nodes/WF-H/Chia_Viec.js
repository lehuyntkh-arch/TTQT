// Đọc dấu hồ sơ từng file (TTQT_ma_ho_so + TTQT_loai_file: PL/BC/QD, tương thích ngược legacy và tiền tố namespace) rồi chia việc:
// - Điểm dừng 1 (chỉ có PL mới sau mốc WF-C1, chưa đủ bộ 3): gọi WF-C2.
// - Điểm dừng 2 (có BC mới sau mốc WF-C2, chưa đủ bộ 3): gọi WF-C3 (cả nhóm C và A/B theo Q6A).
// - Mốc đủ bộ 3 hoàn chỉnh (PL + BC + QĐ cùng dossier_id, áp dụng đồng nhất cho nhóm C và A/B theo Q6A):
//   + QĐ .docx có TTQT_loai_file='QD' KHÔNG sinh can_xem và KHÔNG gọi WF-C3.
//   + QĐ .docx không dấu (legacy) hoặc QĐ .pdf ký số (Q3B, không bóc PDF) chỉ ghép khi cùng thư mục liên kết duy nhất 1 hồ sơ.
//   + Chuẩn hóa payload bàn giao B4 (dossier_id, file ID & modifiedTime 3 thành phần, loai_qd, bo3_key, ghi_de).
//   + Chống gọi lặp cùng bo3_key (đã da_hoc hoặc dang_hoc chưa quá hạn treo); lỗi (loi_hoc) hoặc chờ B4 (cho_hoc) tự thử lại.
const PizZip = require('pizzip');
const WF = 'WF-H_Theo_Doi_Hoan_Chinh';
const TOI_DA_XUAT = 3, TOI_DA_HOC = 3;
const goc = $('Chon_File').all().map(function (i) { return i.json || {}; });
const items = $input.all();

let cfg = {};
try { cfg = $('Lap_Tim_Thu_Muc').first().json || {}; } catch (e) { }
const choPhut = Number.isFinite(Number(cfg.cho_phut)) ? Math.max(0, Number(cfg.cho_phut)) : 10;
const ngayGiu = Number(cfg.ngay_giu) || 90;
const xuatId = String(cfg.xuat_folder_id || '').trim();
const hocTreoMs = (Number(cfg.hoc_treo_phut) || 60) * 60000;
const now = Date.now();
const tuNgay = now - ngayGiu * 86400000;
const mocYen = new Date(now - choPhut * 60000).toISOString();

const dx = function (t) {
  return String(t)
    .replace(/&#x([0-9a-f]+);/gi, function (a, h) { return String.fromCodePoint(parseInt(h, 16)); })
    .replace(/&#(\d+);/g, function (a, d) { return String.fromCodePoint(+d); })
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
};
const chu = function (x) { let s = ''; const re = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g; let m; while ((m = re.exec(x))) s += dx(m[1]); return s; };

function docProp(xml, ten) {
  const re = new RegExp('<(?:\\w+:)?property\\b[^>]*\\sname="' + ten + '"[^>]*>[\\s\\S]*?<(?:\\w+:)?lpwstr>([\\s\\S]*?)<\\/(?:\\w+:)?lpwstr>', 'i');
  const m = String(xml || '').match(re);
  return m ? dx(m[1]).trim() : '';
}

function docDau(z, laPL) {
  const c = z.file('docProps/custom.xml');
  const cx = c ? c.asText() : '';
  const kq = { dau: docProp(cx, 'TTQT_ma_ho_so'), loai: docProp(cx, 'TTQT_loai_file').toUpperCase(), ma: '', tq: '' };
  if (!laPL) return kq;
  const ssF = z.file('xl/sharedStrings.xml'), ss = ssF ? (ssF.asText().match(/<si\b[\s\S]*?<\/si>/g) || []).map(chu) : [];
  z.file(/^xl\/worksheets\/[^/]+\.xml$/).forEach(function (f) {
    const x = f.asText(); if (x.indexOf('ma_ho_so') < 0 && !/<c\b[^>]*t="s"/.test(x)) return;
    (x.match(/<row\b[\s\S]*?<\/row>/g) || []).forEach(function (r) {
      const o = {};
      (r.match(/<c\b[^>]*?(?:\/>|>[\s\S]*?<\/c>)/g) || []).forEach(function (cell) {
        const ref = (cell.match(/\sr="([A-Z]+)\d+"/) || [])[1], t = (cell.match(/\st="([^"]+)"/) || [])[1], v = (cell.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
        if (!ref) return; o[ref] = t === 's' ? (ss[+v] || '') : t === 'inlineStr' ? chu(cell) : dx(v || '');
      });
      const k = String(o.B || '').trim();
      if (k === 'ma_ho_so' && !kq.ma) kq.ma = String(o.E || o.D || '').trim();
      if (k === 'tham_quyen' && !kq.tq) kq.tq = String(o.E || '').trim().toUpperCase();
    });
  });
  return kq;
}

// 1) Đọc lịch sử học (bo3_key) và mốc xuất gần nhất (PL/BC/QD) từ Run_Log & Xuat_Tu_Dong
const bo3TrangThai = {}, daHocHoSo = {}, mocXuat = {};
const capMoc = function (ma, loai, td) {
  if (!ma || !loai || !td) return;
  if (!mocXuat[ma]) mocXuat[ma] = { PL: '', BC: '', QD: '' };
  if (!mocXuat[ma][loai] || td > mocXuat[ma][loai]) mocXuat[ma][loai] = td;
};
let rlRows = [];
try { rlRows = $('Doc_Run_Log').all().map(function (i) { return i.json || {}; }); } catch (e) { }
rlRows.forEach(function (r) {
  const wf = String(r.workflow || ''), tt = String(r.trang_thai || '').trim(), td = String(r.thoi_diem || ''), did = String(r.dossier_id || '').trim();
  const gc = String(r.ghi_chu || '');
  if (wf === WF || wf === 'WF-Hoc_Tu_Dong') {
    const mBo3 = gc.match(/\bbo3\s+(\S+)/);
    if (mBo3) {
      const key = mBo3[1];
      bo3TrangThai[key] = { trang_thai: tt, thoi_diem: td };
      if (tt === 'da_hoc') {
        const hsMa = did || key.split('|')[0];
        if (hsMa) daHocHoSo[hsMa] = true;
      }
    }
  }
  if (did && td && (tt === 'xong' || tt === 'ok')) {
    if (wf === 'WF-C1_Xuat_Phu_Luc') capMoc(did, 'PL', td);
    else if (wf === 'WF-C2_Xuat_Bao_Cao') capMoc(did, 'BC', td);
    else if (wf === 'WF-C3_Xuat_Quyet_Dinh') capMoc(did, 'QD', td);
  }
});
let xtdRows = [];
try { xtdRows = $('Doc_Xuat_Tu_Dong').all().map(function (i) { return i.json || {}; }); } catch (e) { }
xtdRows.forEach(function (r) {
  const did = String(r.dossier_id || '').trim(), td = String(r.thoi_diem || r.ngay_xuat || '').trim();
  const loai = String(r.loai || r.che_do || '').toUpperCase();
  if (!did || !td) return;
  if (loai === 'PL' || loai === 'PHU_LUC') capMoc(did, 'PL', td);
  else if (loai === 'BC' || loai === 'BAO_CAO') capMoc(did, 'BC', td);
  else if (loai === 'QD' || loai === 'QUYET_DINH') capMoc(did, 'QD', td);
});

// 2) Đọc dấu từng file đã tải
const viec = [], hs = {}, thuTu = [], chaToMa = {}, docxKhongDau = [];
const themCha = function (ma, parents) {
  if (!hs[ma]) { hs[ma] = { PL: [], BC: [], QD: [], cha: {} }; thuTu.push(ma); }
  (parents || []).forEach(function (p) {
    if (!p) return;
    hs[ma].cha[p] = true;
    if (!chaToMa[p]) chaToMa[p] = {};
    chaToMa[p][ma] = true;
  });
};

for (let i = 0; i < items.length; i++) {
  const it = items[i], f = Object.assign({}, goc[i] || {}, it.json && it.json.id ? { id: it.json.id } : {});
  if (!f.khoa) continue;
  f.parents = Array.isArray(f.parents) ? f.parents.filter(Boolean) : [];
  const laXlsx = /\.xlsx$/i.test(String(f.name || '')) || f.loai === 'PL';
  let d = null, loi = '';
  if (!it.binary || !it.binary.data) loi = 'không tải được';
  else {
    try { d = docDau(new PizZip(await this.helpers.getBinaryDataBuffer(i, 'data')), laXlsx); }
    catch (e) { loi = 'không mở được (' + String(e.message || e).slice(0, 80) + ')'; }
  }
  const ma = d ? (d.dau || d.ma) : '';
  if (!ma) {
    if (!loi && !laXlsx && f.parents.length) {
      docxKhongDau.push(f);
    } else if (f.la_moi !== false) {
      viec.push({
        viec: 'ghi', dossier_id: '', khoa: [f.khoa], ten: f.name,
        ghi_chu: loi || 'không có dấu hồ sơ TTQT_ma_ho_so (file không lập từ bản WF-C1/WF-C2 xuất); chạy WF-C2/WF-C3 bằng form, dán link file',
      });
    }
    continue;
  }
  themCha(ma, f.parents);
  let loai = laXlsx ? 'PL' : 'BC';
  if (!laXlsx) {
    if (d.loai === 'QD') loai = 'QD';
    else if (d.loai === 'BC') loai = 'BC';
    else loai = 'BC'; // legacy .docx có TTQT_ma_ho_so nhưng chưa có TTQT_loai_file -> BC
  }
  f.loai_ttqt = loai;
  if (loai === 'QD') f.loai_qd = 'docx';
  hs[ma][loai].push(f);
}

const sapXep = function (a, b) { return String(a.modifiedTime || '').localeCompare(String(b.modifiedTime || '')); };

// 3) Ghép legacy QĐ .docx không dấu nếu cùng thư mục liên kết duy nhất 1 hồ sơ đã có BC và sửa sau mốc QĐ/BC
docxKhongDau.forEach(function (f) {
  const maLienKet = {};
  f.parents.forEach(function (p) {
    const tap = chaToMa[p];
    if (tap) Object.keys(tap).forEach(function (m) { maLienKet[m] = true; });
  });
  const dsMa = Object.keys(maLienKet);
  if (dsMa.length === 1) {
    const ma = dsMa[0], h = hs[ma], moc = mocXuat[ma] || {};
    const bcMoiNhat = h.BC.slice().sort(sapXep).pop();
    const sauMoc = (!moc.QD || String(f.modifiedTime || '') > moc.QD) && bcMoiNhat && String(f.modifiedTime || '') >= String(bcMoiNhat.modifiedTime || '');
    if (sauMoc) {
      f.loai_ttqt = 'QD';
      f.loai_qd = 'docx';
      h.QD.push(f);
      return;
    }
  }
  if (f.la_moi !== false) {
    viec.push({
      viec: 'ghi', dossier_id: '', khoa: [f.khoa], ten: f.name,
      ghi_chu: 'không có dấu hồ sơ TTQT_ma_ho_so (file không lập từ bản WF-C1/WF-C2 xuất); chạy WF-C2/WF-C3 bằng form, dán link file',
    });
  }
});

// 4) Ghép QĐ .pdf ký số theo Q3B (không bóc nội dung PDF): cùng thư mục liên kết duy nhất 1 hồ sơ có PL + BC, sau mốc WF-C3 & BC
let timAll = [];
try { timAll = $('Tim_File').all().map(function (i) { return i.json || {}; }); } catch (e) { }
const pdfHopLe = timAll.filter(function (x) {
  if (!x.id || x.trashed === true) return false;
  const ten = String(x.name || '');
  if (!/\.pdf$/i.test(ten) || /^~\$/.test(ten)) return false;
  const cha = Array.isArray(x.parents) ? x.parents.filter(Boolean) : [];
  if (!cha.length || (xuatId && cha.indexOf(xuatId) >= 0)) return false;
  const mt = String(x.modifiedTime || '');
  if (!mt || Date.parse(mt) < tuNgay || mt > mocYen) return false;
  return true;
});
const laTenQD = function (ten) {
  const s = String(ten || '').normalize('NFC');
  return /(?:^|[\s._\-\/(\[])(q[dđ]|quy[eế]t[\s._\-]*[dđ][iị]nh)(?:$|[\s._\-\/)\]\d])/i.test(s);
};

thuTu.forEach(function (ma) {
  const h = hs[ma];
  if (!h.PL.length || !h.BC.length) return;
  const bcMoiNhat = h.BC.slice().sort(sapXep).pop();
  const moc = mocXuat[ma] || {};
  const chaDuyNhat = Object.keys(h.cha).filter(function (p) { return chaToMa[p] && Object.keys(chaToMa[p]).length === 1; });
  if (!chaDuyNhat.length) return;
  const ungVien = pdfHopLe.filter(function (f) {
    const chungCha = (f.parents || []).some(function (p) { return chaDuyNhat.indexOf(p) >= 0; });
    if (!chungCha) return false;
    const mt = String(f.modifiedTime || '');
    if (moc.QD && mt <= moc.QD) return false;
    if (bcMoiNhat && mt < String(bcMoiNhat.modifiedTime || '')) return false;
    return true;
  }).sort(sapXep);
  if (!ungVien.length) return;
  const khopTen = ungVien.filter(function (f) { return laTenQD(f.name); });
  let chonPdf = null;
  if (khopTen.length) chonPdf = khopTen[khopTen.length - 1];
  else if (ungVien.length === 1) chonPdf = ungVien[0];
  // Có >= 2 file PDF không khớp tên QĐ -> mơ hồ, không tự ghép!
  if (chonPdf) {
    h.QD.push({
      id: chonPdf.id,
      name: chonPdf.name,
      modifiedTime: chonPdf.modifiedTime,
      parents: chonPdf.parents,
      khoa: chonPdf.id + '@' + chonPdf.modifiedTime,
      loai_ttqt: 'QD',
      loai_qd: 'pdf',
      la_moi: true,
    });
  }
});

// 5) Chia việc: phân biệt Điểm dừng 1 (PL -> C2), Điểm dừng 2 (BC -> C3), Mốc đủ bộ 3 (PL+BC+QD -> HOC)
let goiXuat = 0, goiHoc = 0;
thuTu.forEach(function (ma) {
  const h = hs[ma];
  const moc = mocXuat[ma] || {};
  const pl = h.PL.slice().sort(sapXep).pop() || null;
  const bc = h.BC.slice().sort(sapXep).pop() || null;
  const qd = h.QD.slice().sort(sapXep).pop() || null;

  const plHopLe = pl && (!moc.PL || String(pl.modifiedTime || '') > moc.PL);
  const bcHopLe = bc && (!moc.BC || String(bc.modifiedTime || '') > moc.BC);
  const qdHopLe = qd && (!moc.QD || String(qd.modifiedTime || '') > moc.QD);
  const coDu3 = !!(plHopLe && bcHopLe && qdHopLe);

  if (coDu3) {
    const bo3Key = ma + '|' + pl.id + '@' + pl.modifiedTime + '|' + bc.id + '@' + bc.modifiedTime + '|' + qd.id + '@' + qd.modifiedTime;
    const st = bo3TrangThai[bo3Key];
    const daKhoa = st && (st.trang_thai === 'da_hoc' || (st.trang_thai === 'dang_hoc' && (now - Date.parse(st.thoi_diem || 0)) < hocTreoMs));
    if (!daKhoa && goiHoc < TOI_DA_HOC) {
      goiHoc++;
      viec.push({
        viec: 'HOC',
        dossier_id: ma,
        pl_file_id: pl.id,
        pl_modified_time: String(pl.modifiedTime || ''),
        bc_file_id: bc.id,
        bc_modified_time: String(bc.modifiedTime || ''),
        qd_file_id: qd.id,
        qd_modified_time: String(qd.modifiedTime || ''),
        loai_qd: qd.loai_qd || 'docx',
        bo3_key: bo3Key,
        ghi_de: !!daHocHoSo[ma],
        khoa: [],
        ten: [pl.name, bc.name, qd.name].join(', '),
        ghi_chu: 'gọi WF-Hoc (đủ bộ 3, QĐ ' + (qd.loai_qd || 'docx') + (daHocHoSo[ma] ? ', ghi đè' : '') + ')',
      });
    }
    return;
  }

  // Chưa đủ bộ 3 -> xét 2 điểm dừng xuất quy ước (chỉ trên các file mới la_moi !== false)
  const bcMoi = h.BC.filter(function (f) { return f.la_moi !== false && (!moc.BC || String(f.modifiedTime || '') > moc.BC); }).sort(sapXep);
  const plMoi = h.PL.filter(function (f) { return f.la_moi !== false && (!moc.PL || String(f.modifiedTime || '') > moc.PL); }).sort(sapXep);
  if (!bcMoi.length && !plMoi.length) return;
  if (goiXuat >= TOI_DA_XUAT) return;
  goiXuat++;

  const khoaMoi = bcMoi.concat(plMoi).map(function (x) { return x.khoa; });
  const tenMoi = bcMoi.concat(plMoi).map(function (x) { return x.name; }).join(', ');
  if (bcMoi.length) {
    const bcChon = bcMoi[bcMoi.length - 1];
    const plChon = pl; // giữ phụ lục mới nhất cùng hồ sơ dù đã xử lý ở lượt trước
    viec.push({
      viec: 'C3',
      dossier_id: ma,
      bc_file_id: bcChon.id,
      pl_file_id: plChon ? plChon.id : '',
      khoa: khoaMoi,
      ten: tenMoi,
      ghi_chu: 'gọi WF-C3: báo cáo ' + bcChon.name + (plChon ? ', phụ lục ' + plChon.name : ', phụ lục WF-C3 tự tìm') + (bcMoi.length + plMoi.length > (plMoi.length ? 2 : 1) ? ' (bản cũ hơn cùng lượt bỏ qua)' : ''),
    });
  } else {
    const plChon = plMoi[plMoi.length - 1];
    viec.push({
      viec: 'C2',
      dossier_id: ma,
      file_id: plChon.id,
      khoa: khoaMoi,
      ten: tenMoi,
      ghi_chu: 'gọi WF-C2: phụ lục ' + plChon.name + (plMoi.length > 1 ? ' (bản cũ hơn cùng lượt bỏ qua)' : ''),
    });
  }
});

return viec.map(function (v) { return { json: v }; });
