// Xac_Minh_PR_B8 (WF-W_Giao_Dien B8):
// Xác minh PR trả về từ GitHub API khớp ĐÚNG owner/repo, head.ref === de-xuat/<id-lower> và ID.
// Chỉ chuyển trạng thái da_duyet -> da_mo_pr khi xác minh PR tồn tại thực sự;
// lỗi đọc API hoặc chưa thấy PR -> bảo toàn nguyên trạng thái cũ (da_duyet).
const cb = $('Chuan_Bi_Doi_Soat_PR').first().json || {};
const cu = cb.de_xuat || {};
const T = function (v) { return String(v === null || v === undefined ? '' : v).trim(); };
const id = T(cu.de_xuat_id).toUpperCase();
const repo = T(cb.owner + '/' + cb.repo).toLowerCase();
const repoPrefix = 'https://github.com/' + repo + '/pull/';

const rawIn = $input.all().map(function (i) { return i.json || {}; });
const coLoi = rawIn.some(function (r) {
  return Boolean(r.error || r.err || (typeof r.statusCode === 'number' && r.statusCode >= 400));
});
if (coLoi) {
  return [{
    json: {
      can_cap_nhat: false,
      ok: 0,
      da_xac_minh_pr: false,
      ly_do: 'loi_doc_github_api',
      de_xuat: cu,
    },
  }];
}

// Đọc cả dạng fullResponse (body là mảng) và item trực tiếp.
const dsPr = rawIn.flatMap(function (r) {
  return Array.isArray(r.body) ? r.body : [r];
}).filter(function (r) { return r && typeof r.number === 'number'; });
const hopLe = dsPr.find(function (pr) {
  const headRef = T(pr.head && pr.head.ref);
  const url = T(pr.html_url);
  const title = T(pr.title).toUpperCase();
  const state = T(pr.state).toLowerCase();
  const dungRepo = Number.isSafeInteger(pr.number) && pr.number > 0 &&
    url.toLowerCase() === repoPrefix + pr.number &&
    T(pr.head && pr.head.repo && pr.head.repo.full_name).toLowerCase() === repo &&
    T(pr.base && pr.base.repo && pr.base.repo.full_name).toLowerCase() === repo;
  const dungHead = headRef === cb.branch;
  const dungId = Boolean(id) && title.startsWith('[' + id + ']');
  const hopLeTrangThai = state === 'open' || Boolean(pr.merged_at);
  return dungRepo && dungHead && dungId && hopLeTrangThai;
});

if (!hopLe) {
  return [{
    json: {
      can_cap_nhat: false,
      ok: 1,
      da_xac_minh_pr: false,
      ly_do: 'chua_tim_thay_pr_hop_le',
      de_xuat: cu,
    },
  }];
}

const prUrl = T(hopLe.html_url);
const prNum = Number(hopLe.number);
const ghiChuCu = T(cu.ghi_chu_quyet);
const ghiChuMoi = ghiChuCu.indexOf(prUrl) >= 0 ? ghiChuCu : [ghiChuCu, 'PR #' + prNum + ': ' + prUrl].filter(Boolean).join(' | ');
const capNhat = Object.assign({}, cu, {
  trang_thai: 'da_mo_pr',
  ghi_chu_quyet: ghiChuMoi,
});

return [{
  json: Object.assign({}, capNhat, {
    can_cap_nhat: T(cu.trang_thai) !== 'da_mo_pr' || ghiChuMoi !== ghiChuCu,
    ok: 1,
    da_xac_minh_pr: true,
    pr_number: prNum,
    pr_url: prUrl,
    de_xuat: capNhat,
  }),
}];
