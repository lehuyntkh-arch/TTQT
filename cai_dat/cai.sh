#!/usr/bin/env bash
# Bộ cài TTQT cho Linux, macOS. Cài hoặc cập nhật bằng một lệnh:
#   curl -fsSL https://raw.githubusercontent.com/lehuyntkh-arch/TTQT/main/cai_dat/cai.sh | bash
# Trong thư mục đã cài: bash cai_dat/cai.sh [dat-lai | sao-luu | quen-mat-khau <tên>]
set -euo pipefail
KHO="lehuyntkh-arch/TTQT"; NHANH="${TTQT_NHANH:-main}"; LENH="${1:-}"
noi() { printf '\n%s\n' "$*"; }
dung() { printf '\nDỪNG: %s\n' "$*" >&2; exit 1; }
# chạy qua "curl | bash" thì bàn phím nằm ở /dev/tty
if [ "${TTQT_TU_DONG:-}" != 1 ] && ! [ -t 0 ]; then { exec 3</dev/tty; } 2>/dev/null || dung "Cần chạy trong cửa sổ dòng lệnh để trả lời câu hỏi."; else exec 3<&0; fi

case "$LENH" in ""|dat-lai|sao-luu|quen-mat-khau) ;; *) dung "Không có lệnh \"$LENH\". Dùng: dat-lai, sao-luu, quen-mat-khau <tên>.";; esac

# 1. Docker
if ! command -v docker >/dev/null 2>&1; then
  [ "$(uname -s)" = Linux ] || dung "Máy chưa có Docker. Cài Docker Desktop ở docker.com rồi chạy lại lệnh này."
  [ "${TTQT_TU_DONG:-}" = 1 ] || { printf 'Máy chưa có Docker. Cài bằng bộ cài chính thức của Docker (get.docker.com)? [C/k]: '; read -r tl <&3; case "$tl" in k|K) dung "Cần có Docker để tiếp tục.";; esac; }
  curl -fsSL https://get.docker.com | sudo sh
fi
D="docker"; if ! docker info >/dev/null 2>&1; then
  if command -v sudo >/dev/null 2>&1 && sudo docker info >/dev/null 2>&1; then D="sudo docker"; else dung "Docker chưa chạy. Mở Docker Desktop hoặc chạy: sudo systemctl start docker"; fi
fi
$D compose version >/dev/null 2>&1 || dung "Docker thiếu phần compose. Cập nhật Docker rồi chạy lại."

# 2. Mã nguồn: chạy trong kho thì dùng luôn, không thì tải về
TM=""; if [ -n "${BASH_SOURCE[0]:-}" ] && [ -f "$(dirname "${BASH_SOURCE[0]}")/docker-compose.yml" ]; then TM="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"; fi
[ -n "$TM" ] || TM="${TTQT_THU_MUC:-$HOME/ttqt}"
if [ -z "$LENH" ] || [ "$LENH" = dat-lai ]; then
  if [ "${TTQT_GIU_MA:-}" = 1 ]; then :
  elif [ -d "$TM/.git" ]; then noi "Lấy bản mới nhất…"; git -C "$TM" pull --ff-only || noi "Không lấy được bản mới (có sửa tay trong thư mục?). Dùng bản đang có."
  else
    noi "Tải TTQT về $TM…"; T="$(mktemp -d)"; curl -fsSL "https://codeload.github.com/$KHO/tar.gz/refs/heads/$NHANH" | tar xz -C "$T" || dung "Không tải được mã nguồn. Kiểm tra mạng."
    mkdir -p "$TM"; # dọn mã cũ, giữ .env và bản sao lưu
    for x in nodes workflows giao_dien docker; do rm -rf "${TM:?}/$x"; done; cp -R "$T"/*/. "$TM"/; rm -rf "$T"
  fi
fi
[ -f "$TM/cai_dat/docker-compose.yml" ] || dung "Không thấy bộ cài trong $TM."
cd "$TM/cai_dat"; C="$D compose"
bien() { sed -n "s/^$1=//p" .env | tail -1; }

sao_luu() {
  local f; f="sao_luu/ttqt_$(date +%Y%m%d-%H%M%S).tgz"; mkdir -p sao_luu; chmod 700 sao_luu; noi "Tạm dừng để sao lưu…"
  $C stop web n8n 2>/dev/null || $C stop web
  local rc=0; $D run --rm -v ttqt_du_lieu:/luu/du_lieu:ro -v ttqt_n8n_data:/luu/n8n:ro -v "$PWD/.env:/luu/env:ro" node:22-alpine tar czf - -C /luu . > "$f" || rc=1
  $C up -d; [ $rc = 0 ] || { rm -f "$f"; dung "Sao lưu không thành công."; }
  chmod 600 "$f"; noi "Đã lưu $PWD/$f. File có mật khẩu đã băm và khóa kết nối, cất nơi riêng."
}
case "$LENH" in
  sao-luu) [ -f .env ] || dung "Chưa cài."; sao_luu; exit 0;;
  quen-mat-khau) [ -n "${2:-}" ] || dung "Gõ kèm tên đăng nhập: bash cai_dat/cai.sh quen-mat-khau an"; $C stop web; $C run --rm --no-deps web node may_chu/cap_lai.js "$2" || true; $C up -d web; exit 0;;
esac

# 3. Hỏi và ghi .env
TT="-i"; [ "${TTQT_TU_DONG:-}" = 1 ] || TT="-it"
$D run --rm $TT --user "$(id -u):$(id -g)" -e TTQT_TU_DONG -e TTQT_TRON_BO -e TTQT_CONG -e TTQT_CONG_N8N -e TTQT_TEN_SO -e TTQT_TEN_PHONG -e TTQT_MAU -v "$TM:/ttqt" -w /ttqt node:22-alpine node cai_dat/cai.js $LENH <&3
HS="$(bien COMPOSE_PROFILES)"

# 4. Dựng và bật
CU_WEB=""; if $D image inspect ttqt-web:tai-cho >/dev/null 2>&1 && [ -n "$($C ps -q web 2>/dev/null)" ]; then
  CU_WEB=1; sao_luu; $D tag ttqt-web:tai-cho ttqt-web:truoc # giữ bản đang chạy để quay về
  ls -1t sao_luu/ttqt_*.tgz | tail -n +11 | while read -r x; do rm -f "$x"; done
fi
noi "Dựng giao diện (lần đầu mất vài phút)…"; $C build
if [[ "$HS" == *tron-bo* ]] && ! [ -f .da_nap ]; then
  CU=""; if [ "${TTQT_TU_DONG:-}" != 1 ]; then printf '\nCó bản sao n8n cũ (.tgz, xem HUONG_DAN.md mục 4) muốn chuyển sang? Gõ đường dẫn, hoặc Enter để cài n8n mới: '; read -r CU <&3; fi
  if [ -n "$CU" ]; then
    [ -f "$CU" ] || dung "Không thấy file $CU."; $C create n8n
    $D run --rm -i -v ttqt_n8n_data:/d node:22-alpine sh -c 'tar xzf - -C /d && chown -R 1000:1000 /d' < "$CU"
    noi "Nhập workflow kết nối giao diện…"; $C run --rm --no-deps -T n8n import:workflow --input=/nap/workflows/WF-W_Giao_Dien.json </dev/null
  else
    $C run --rm --no-deps -T --entrypoint node -v ./khoi_tao_n8n.js:/khoi_tao_n8n.js:ro n8n /khoi_tao_n8n.js
    noi "Nhập workflow vào n8n mới…"; $C run --rm --no-deps -T n8n import:credentials --input=/nap/credentials.json </dev/null
    $C run --rm --no-deps -T n8n import:workflow --separate --input=/nap/workflows </dev/null
    $C run --rm --no-deps -T n8n publish:workflow --id=XzhYzZdTaZnYRyQ9 </dev/null
  fi
  $C run --rm --no-deps -T n8n publish:workflow --id=WFWGiaoDienTTQT1 </dev/null; touch .da_nap
fi
# WF-W đi kèm phiên bản giao diện: bản trong kho đổi thì nhập đè và khởi động lại n8n. Workflow khác không tự đè (có thể đã sửa trên n8n)
if [[ "$HS" == *tron-bo* ]]; then
  WFW="$(cksum < nap/workflows/WF-W_Giao_Dien.json)"
  if [ -f .da_nap ] && [ "$(cat .da_nap)" != "$WFW" ] && [ -n "$CU_WEB" ]; then
    noi "Cập nhật WF-W trong n8n…"; $C stop n8n
    # n8n không cho nhập đè workflow đang publish mà lệnh vẫn báo xong (2.46.6): gỡ publish trước
    $C run --rm --no-deps -T n8n unpublish:workflow --id=WFWGiaoDienTTQT1 </dev/null
    $C run --rm --no-deps -T n8n import:workflow --input=/nap/workflows/WF-W_Giao_Dien.json </dev/null; $C run --rm --no-deps -T n8n publish:workflow --id=WFWGiaoDienTTQT1 </dev/null
  fi
  printf '%s' "$WFW" > .da_nap
fi
$C up -d --remove-orphans
song() { local i; for i in $(seq 60); do $C exec -T web node -e "fetch('http://127.0.0.1:8080/suc-khoe').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))" </dev/null >/dev/null 2>&1 && return 0; sleep 2; done; return 1; }
if ! song; then
  $C logs --tail 30 web || true
  if [ -n "$CU_WEB" ]; then $D tag ttqt-web:truoc ttqt-web:tai-cho; $C up -d --no-build web; song && dung "Bản mới không chạy được nên đã quay về bản cũ, trang vẫn dùng bình thường. Gửi đoạn nhật ký ở trên để được hỗ trợ."; fi
  dung "Trang chưa chạy được. Gửi đoạn nhật ký ở trên để được hỗ trợ."
fi

# 5. Kết quả
MIEN="$(bien TTQT_TEN_MIEN)"; if [ -n "$MIEN" ]; then DC="https://$MIEN"; else IP="$(hostname -I 2>/dev/null | awk '{print $1}')"; [ -n "$IP" ] || IP="$(ipconfig getifaddr en0 2>/dev/null || echo localhost)"; DC="http://$IP:$(bien TTQT_CONG)"; fi
noi "XONG. Mở trang: $DC"
echo "Mã cài đặt (tạo tài khoản quản trị, chỉ dùng lần đầu): $(bien TTQT_MA_CAI_DAT)"
if [[ "$HS" == *tron-bo* ]]; then M8="$(bien N8N_DIA_CHI)"; echo "n8n: ${M8:-http://${IP:-localhost}:$(bien TTQT_CONG_N8N)}"; echo "n8n mới cần đăng nhập Google, Gemini cho 4 credential: xem cai_dat/HUONG_DAN.md mục 3."; else echo "Bước tiếp: trong trang, mục Hệ thống, nối với n8n đang chạy."; fi
echo "Cập nhật về sau: chạy lại đúng lệnh cài. Sao lưu: bash $TM/cai_dat/cai.sh sao-luu"
