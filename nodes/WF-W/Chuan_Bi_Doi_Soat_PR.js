// Chuan_Bi_Doi_Soat_PR (WF-W_Giao_Dien B8):
// Chuẩn bị truy vấn GitHub API đối soát PR theo đúng repo, head (de-xuat/<id-lower>) và ID.
// Node HTTP lấy Authorization từ credential Header Auth của n8n.
const T = function (v) { return String(v === null || v === undefined ? '' : v).trim(); };
const body = ($('Webhook_Giao_Dien').first().json && $('Webhook_Giao_Dien').first().json.body) || {};
const id = T(body.de_xuat_id).toUpperCase();
const ds = $('DX_Doc_Doi_Soat').all().map(function (i) { return i.json || {}; }).filter(function (r) { return T(r.de_xuat_id); });
const cu = ds.find(function (r) { return T(r.de_xuat_id).toUpperCase() === id; });

if (!cu) return [{ json: { co_doi_soat: false, ok: 0, loi: 'Không tìm thấy đề xuất ' + id, ma: 404 } }];
const st = T(cu.trang_thai);
if (st !== 'da_duyet' && st !== 'da_mo_pr') {
  return [{
    json: {
      co_doi_soat: false,
      ok: 0,
      trang_thai_hien_tai: st,
      loi: 'Chỉ đối soát PR cho đề xuất đã duyệt (hiện tại: ' + st + ').',
      de_xuat: cu,
    },
  }];
}

const cfg = $('DX_Config_Doi_Soat').all().map(function (i) { return i.json || {}; });
const rowUrl = cfg.find(function (r) { return T(r.key) === 'GITHUB_DISPATCH_URL'; });
const dispatchUrl = cfg.some(function (r) { return r.error || r.err; }) ? '' : T(rowUrl && rowUrl.value);
const m = /^https:\/\/api\.github\.com\/repos\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)\/dispatches$/.exec(dispatchUrl);
if (!m) {
  return [{
    json: {
      co_doi_soat: false,
      ok: 1,
      da_xac_minh_pr: false,
      ly_do: 'chua_cau_hinh_github_dispatch',
      de_xuat: cu,
    },
  }];
}

const owner = m[1], repo = m[2];
const branch = 'de-xuat/' + id.toLowerCase();
const pullsUrl = 'https://api.github.com/repos/' + owner + '/' + repo + '/pulls?state=all&head=' + encodeURIComponent(owner + ':' + branch);

return [{
  json: {
    co_doi_soat: true,
    owner: owner,
    repo: repo,
    branch: branch,
    pulls_url: pullsUrl,
    de_xuat: cu,
  },
}];
