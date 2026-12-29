// Đọc dấu hồ sơ từng file (TTQT_ma_ho_so + TTQT_loai_file: PL/BC/QD, tương thích ngược legacy và tiền tố namespace) rồi chia việc:
// - Mốc xuất theo schema thật:
//   + Xuat_Tu_Dong (nodes/WF-C1/Ket_Qua.js): trang_thai='xong' + luc_xong + file_phu_luc (và nhom 'B'|'C'). Không lấy mốc của lượt lỗi.
//   + Run_Log: WF-C1_Xuat_Phu_Luc (PL), WF-C2_Xuat_Bao_Cao (BC), WF-C3_Xuat_Quyet_Dinh (QD) chỉ khi trang_thai='xong'|'ok'.
//   + Với QĐ PDF (Q3B) và QĐ DOCX không dấu (legacy): BẮT BUỘC có mốc WF-C3 xác minh được.
// - Kiểm đúng cặp Q6A theo thẩm quyền (STC = nhóm C: BC Phòng + QĐ STC; UBND = nhóm A/B: BC Tổ thẩm tra + QĐ UBND):
//   + Xác định thẩm quyền từ Thong_Tin_Chung.tham_quyen / Xuat_Tu_Dong.nhom / Run_Log WF-C2/WF-C3.
//   + Xác định vai trò BC/QĐ từ thuộc tính ẩn (nếu có) hoặc nội dung word/document.xml (không suy từ tên file tùy ý).
//   + Lệch cặp hoặc thiếu thẩm quyền/vai trò xác minh được -> giữ bộ ở trạng thái chờ, không gọi HOC.
// - Chống bỏ đói: vòng xuất (TOI_DA_XUAT=3) độc lập với vòng học (TOI_DA_HOC=3); vòng học xếp ưu tiên bộ chưa thử trước, rồi theo thoi_diem thử cũ nhất (round-robin).
// - Chống gọi lặp: dang_hoc (trong hạn treo) / da_hoc chặn gọi lặp ở lượt quét sau; lưu ý hai lượt đọc cùng snapshot trước khi ghi dang_hoc cần khóa idempotent theo bo3_key ở B4.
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
const chuWord = function (xml) {
  let s = '';
  const re = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g;
  let m;
  while ((m = re.exec(String(xml || '')))) s += dx(m[1]) + ' ';
  return s.replace(/\s+/g, ' ').trim();
};

function docProp(xml, ten) {
  const re = new RegExp('<(?:\\w+:)?property\\b[^>]*\\sname="' + ten + '"[^>]*>[\\s\\S]*?<(?:\\w+:)?lpwstr>([\\s\\S]*?)<\\/(?:\\w+:)?lpwstr>', 'i');
  const m = String(xml || '').match(re);
  return m ? dx(m[1]).trim() : '';
}

function nhanCapTuWord(xml, laQD) {
  const txt = chuWord(xml).normalize('NFC');
  if (!txt) return '';
  if (!laQD) {
    // Báo cáo: phân biệt BC Tổ thẩm tra (nhóm A/B -> UBND) vs BC Phòng/Sở Tài chính (nhóm C -> STC)
    if (/tổ\s+thẩm\s+tra|kính\s+trình\s*:\s*ủy\s+ban\s+nhân\s+dân|báo\s+cáo\s+thẩm\s+tra[^.]{0,80}ủy\s+ban\s+nhân\s+dân/i.test(txt)) return 'UBND';
    if (/giám\s+đốc\s+sở\s+tài\s+chính|phòng\s+[^\n.]{0,60}sở\s+tài\s+chính|báo\s+cáo\s+thẩm\s+tra[^.]{0,80}sở\s+tài\s+chính/i.test(txt)) return 'STC';
    return '';
  }
  // Quyết định: phân biệt QĐ UBND (nhóm A/B) vs QĐ Sở Tài chính (nhóm C)
  if (/ủy\s+ban\s+nhân\s+dân|chủ\s+tịch\s+ủy\s+ban\s+nhân\s+dân|q[dđ]\s*[-–]\s*ubnd/i.test(txt)) return 'UBND';
  if (/giám\s+đốc\s+sở\s+tài\s+chính|sở\s+tài\s+chính|q[dđ]\s*[-–]\s*stc/i.test(txt)) return 'STC';
  return '';
}

function chuanCap(v) {
  const s = String(v || '').trim().toUpperCase();
  if (s === 'UBND' || s === 'B' || s === 'A' || s === 'AB' || s === 'BC_TO' || s === 'QD_UBND') return 'UBND';
  if (s === 'STC' || s === 'C' || s === 'BC_PHONG' || s === 'QD_STC') return 'STC';
  return '';
}

function docDau(z, laPL) {
  const c = z.file('docProps/custom.xml');
  const cx = c ? c.asText() : '';
  const kq = {
    dau: docProp(cx, 'TTQT_ma_ho_so'),
    loai: docProp(cx, 'TTQT_loai_file').toUpperCase(),
    cap_prop: chuanCap(docProp(cx, 'TTQT_tham_quyen') || docProp(cx, 'TTQT_vai_tro')),
    cap_doc: '',
    ma: '',
    tq: '',
  };
  if (!laPL) {
    const docF = z.file('word/document.xml');
    if (docF) {
      const xml = docF.asText();
      kq.cap_doc_bc = nhanCapTuWord(xml, false);
      kq.cap_doc_qd = nhanCapTuWord(xml, true);
    }
    return kq;
  }
  const ssF = z.file('xl/sharedStrings.xml'), ss = ssF ? (ssF.asText().match(/<si\b[\s\S]*?<\/si>/g) || []).map(chu) : [];
  z.file(/^xl\/worksheets\/[^/]+\.xml$/).forEach(function (f) {
    const x = f.asText(); if (x.indexOf('ma_ho_so') < 0 && x.indexOf('tham_quyen') < 0 && !/<c\b[^>]*t="s"/.test(x)) return;
    (x.match(/<row\b[\s\S]*?<\/row>/g) || []).forEach(function (r) {
      const o = {};
      (r.match(/<c\b[^>]*?(?:\/>|>[\s\S]*?<\/c>)/g) || []).forEach(function (cell) {
        const ref = (cell.match(/\sr="([A-Z]+)\d+"/) || [])[1], t = (cell.match(/\st="([^"]+)"/) || [])[1], v = (cell.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
        if (!ref) return; o[ref] = t === 's' ? (ss[+v] || '') : t === 'inlineStr' ? chu(cell) : dx(v || '');
      });
      const k = String(o.B || '').trim();
      if (k === 'ma_ho_so' && !kq.ma) kq.ma = String(o.E || o.D || '').trim();
      if (k === 'tham_quyen' && !kq.tq) kq.tq = chuanCap(o.E || o.D);
    });
  });
  return kq;
}

// 1) Đọc lịch sử học (bo3_key), mốc xuất thật (Xuat_Tu_Dong + Run_Log) và thẩm quyền hồ sơ
const bo3TrangThai = {}, daHocHoSo = {}, mocXuat = {}, thamQuyenHS = {};
const capMoc = function (ma, loai, td) {
  if (!ma || !loai || !td) return;
  if (!mocXuat[ma]) mocXuat[ma] = { PL: '', BC: '', QD: '' };
  if (!mocXuat[ma][loai] || td > mocXuat[ma][loai]) mocXuat[ma][loai] = td;
};
const capTQ = function (ma, cap) {
  const c = chuanCap(cap);
  if (ma && c && !thamQuyenHS[ma]) thamQuyenHS[ma] = c;
};

let rlRows = [];
try { rlRows = $('Doc_Run_Log').all().map(function (i) { return i.json || {}; }); } catch (e) { }
rlRows.forEach(function (r) {
  const wf = String(r.workflow || ''), tt = String(r.trang_thai || '').trim(), td = String(r.thoi_diem || '').trim(), did = String(r.dossier_id || '').trim();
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
    const mTQ = gc.match(/thẩm quyền\s+(UBND|STC)/i);
    if (mTQ) capTQ(did, mTQ[1]);
    if (wf === 'WF-C1_Xuat_Phu_Luc') capMoc(did, 'PL', td);
    else if (wf === 'WF-C2_Xuat_Bao_Cao') {
      capMoc(did, 'BC', td);
      if (/BaoCao_ToThamTra_/i.test(gc)) capTQ(did, 'UBND');
      else if (/BaoCao_Phong_/i.test(gc)) capTQ(did, 'STC');
    } else if (wf === 'WF-C3_Xuat_Quyet_Dinh') {
      capMoc(did, 'QD', td);
      if (/DuThao_QD_UBND_/i.test(gc)) capTQ(did, 'UBND');
      else if (/DuThao_QD_STC_/i.test(gc)) capTQ(did, 'STC');
    } else if (wf === 'WF-C_Soan_Bao_Cao') {
      if (/PhuLuc_[^\s|;]+\.xlsx/i.test(gc)) capMoc(did, 'PL', td);
      if (/BaoCao_[^\s|;]+\.docx/i.test(gc)) capMoc(did, 'BC', td);
      if (/DuThao_QD_[^\s|;]+\.docx/i.test(gc)) capMoc(did, 'QD', td);
    }
  }
});

// Schema thật Xuat_Tu_Dong (nodes/WF-C1/Ket_Qua.js): dossier_id, trang_thai ('xong'|'loi'), luc_xong, file_phu_luc, nhom ('B'|'C')
let xtdRows = [];
try { xtdRows = $('Doc_Xuat_Tu_Dong').all().map(function (i) { return i.json || {}; }); } catch (e) { }
xtdRows.forEach(function (r) {
  const did = String(r.dossier_id || '').trim();
  const tt = String(r.trang_thai || '').trim();
  const lucXong = String(r.luc_xong || '').trim();
  const filePL = String(r.file_phu_luc || '').trim();
  if (!did || (tt !== 'xong' && tt !== 'ok')) return;
  if (lucXong && filePL) capMoc(did, 'PL', lucXong);
  if (r.nhom) capTQ(did, r.nhom);
});

// 2) Đọc dấu từng file đã tải
const viec = [], hs = {}, thuTu = [], chaToMa = {}, docxKhongDau = [];
const themCha = function (ma, parents) {
  if (!hs[ma]) { hs[ma] = { PL: [], BC: [], QD: [], cha: {}, tq: '' }; thuTu.push(ma); }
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
      f.cap_doc_qd = d ? d.cap_doc_qd : '';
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
  if (laXlsx && d.tq) { hs[ma].tq = d.tq; capTQ(ma, d.tq); }
  let loai = laXlsx ? 'PL' : 'BC';
  if (!laXlsx) {
    if (d.loai === 'QD') loai = 'QD';
    else if (d.loai === 'BC') loai = 'BC';
    else loai = 'BC'; // legacy .docx có TTQT_ma_ho_so nhưng chưa có TTQT_loai_file -> BC
  }
  f.loai_ttqt = loai;
  if (loai === 'BC') f.cap_vai = d.cap_prop || d.cap_doc_bc || '';
  if (loai === 'QD') { f.loai_qd = 'docx'; f.cap_vai = d.cap_prop || d.cap_doc_qd || ''; }
  hs[ma][loai].push(f);
}

const sapXep = function (a, b) { return String(a.modifiedTime || '').localeCompare(String(b.modifiedTime || '')); };

// 3) Ghép legacy QĐ .docx không dấu: BẮT BUỘC có mốc WF-C3 xác minh được, cùng thư mục duy nhất 1 hồ sơ đã có BC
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
    const sauMoc = !!(moc.QD && String(f.modifiedTime || '') > moc.QD && bcMoiNhat && String(f.modifiedTime || '') >= String(bcMoiNhat.modifiedTime || ''));
    if (sauMoc) {
      f.loai_ttqt = 'QD';
      f.loai_qd = 'docx';
      f.cap_vai = f.cap_doc_qd || '';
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

// 4) Ghép QĐ .pdf ký số theo Q3B (không bóc PDF): BẮT BUỘC có mốc WF-C3 xác minh được + cùng thư mục liên kết duy nhất 1 hồ sơ có PL + BC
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
const capTrongTenPdf = function (ten) {
  const s = String(ten || '').normalize('NFC');
  const coUB = /(?:^|[\s._\-\/(\[])ubnd(?:$|[\s._\-\/)\]\d])/i.test(s);
  const coSTC = /(?:^|[\s._\-\/(\[])stc(?:$|[\s._\-\/)\]\d])/i.test(s);
  if (coUB && !coSTC) return 'UBND';
  if (coSTC && !coUB) return 'STC';
  return '';
};

thuTu.forEach(function (ma) {
  const h = hs[ma];
  if (!h.PL.length || !h.BC.length) return;
  const moc = mocXuat[ma] || {};
  if (!moc.QD) return; // Bắt buộc có mốc WF-C3 xác minh được cho PDF QĐ (Q3B)
  const bcMoiNhat = h.BC.slice().sort(sapXep).pop();
  const chaDuyNhat = Object.keys(h.cha).filter(function (p) { return chaToMa[p] && Object.keys(chaToMa[p]).length === 1; });
  if (!chaDuyNhat.length) return;
  const ungVien = pdfHopLe.filter(function (f) {
    const chungCha = (f.parents || []).some(function (p) { return chaDuyNhat.indexOf(p) >= 0; });
    if (!chungCha) return false;
    const mt = String(f.modifiedTime || '');
    if (mt <= moc.QD) return false;
    if (bcMoiNhat && mt < String(bcMoiNhat.modifiedTime || '')) return false;
    return true;
  }).sort(sapXep);
  if (!ungVien.length) return;
  const khopTen = ungVien.filter(function (f) { return laTenQD(f.name); });
  let chonPdf = null;
  if (khopTen.length) chonPdf = khopTen[khopTen.length - 1];
  else if (ungVien.length === 1) chonPdf = ungVien[0];
  if (chonPdf) {
    h.QD.push({
      id: chonPdf.id,
      name: chonPdf.name,
      modifiedTime: chonPdf.modifiedTime,
      parents: chonPdf.parents,
      khoa: chonPdf.id + '@' + chonPdf.modifiedTime,
      loai_ttqt: 'QD',
      loai_qd: 'pdf',
      cap_vai: capTrongTenPdf(chonPdf.name),
      la_moi: true,
    });
  }
});

// 5) Chia việc tách bạch: vòng xuất (TOI_DA_XUAT=3) độc lập hoàn toàn với vòng học (TOI_DA_HOC=3, chống bỏ đói round-robin)
let goiXuat = 0;
const ungVienHoc = [];

thuTu.forEach(function (ma) {
  const h = hs[ma];
  const moc = mocXuat[ma] || {};
  const pl = h.PL.slice().sort(sapXep).pop() || null;
  const bc = h.BC.slice().sort(sapXep).pop() || null;
  const qd = h.QD.slice().sort(sapXep).pop() || null;

  const plHopLe = !!(pl && (!moc.PL || String(pl.modifiedTime || '') > moc.PL));
  const bcHopLe = !!(bc && (!moc.BC || String(bc.modifiedTime || '') > moc.BC));
  const qdHopLe = !!(qd && (!moc.QD || String(qd.modifiedTime || '') > moc.QD));
  const coDu3 = !!(plHopLe && bcHopLe && qdHopLe);

  if (coDu3) {
    // Kiểm đúng cặp Q6A: nhóm C (STC) = BC Phòng + QĐ STC; nhóm A/B (UBND) = BC Tổ thẩm tra + QĐ UBND
    const tq = h.tq || thamQuyenHS[ma] || '';
    const capBC = bc.cap_vai || '';
    const capQD = qd.cap_vai || '';
    // Nếu biết thẩm quyền: BC/QĐ có cap_vai khác tq -> lệch cặp (chặn, giữ ở trạng thái chờ);
    // Nếu không có thẩm quyền mà có 2 vai trò ngược nhau -> lệch cặp; nếu thiếu hoàn toàn thẩm quyền -> giữ chờ không suy từ tên tùy ý.
    const lechCap = !tq || (capBC && capBC !== tq) || (capQD && capQD !== tq);
    if (lechCap) return;

    const bo3Key = ma + '|' + pl.id + '@' + pl.modifiedTime + '|' + bc.id + '@' + bc.modifiedTime + '|' + qd.id + '@' + qd.modifiedTime;
    const st = bo3TrangThai[bo3Key];
    const daKhoa = st && (st.trang_thai === 'da_hoc' || (st.trang_thai === 'dang_hoc' && (now - Date.parse(st.thoi_diem || 0)) < hocTreoMs));
    if (!daKhoa) {
      ungVienHoc.push({
        lan_thu_cuoi: st ? String(st.thoi_diem || '') : '',
        viec: {
          viec: 'HOC',
          dossier_id: ma,
          tham_quyen: tq,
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
          ghi_chu: 'gọi WF-Hoc (đủ bộ 3 ' + tq + ', QĐ ' + (qd.loai_qd || 'docx') + (daHocHoSo[ma] ? ', ghi đè' : '') + ')',
        },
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
    const plChon = pl;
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

// Sắp xếp công bằng cho vòng học: bộ chưa từng thử (lan_thu_cuoi === '') lên đầu, rồi tới bộ thử lâu nhất trước (round-robin)
ungVienHoc.sort(function (a, b) {
  if (!a.lan_thu_cuoi && b.lan_thu_cuoi) return -1;
  if (a.lan_thu_cuoi && !b.lan_thu_cuoi) return 1;
  return a.lan_thu_cuoi.localeCompare(b.lan_thu_cuoi);
}).slice(0, TOI_DA_HOC).forEach(function (u) { viec.push(u.viec); });

return viec.map(function (v) { return { json: v }; });
