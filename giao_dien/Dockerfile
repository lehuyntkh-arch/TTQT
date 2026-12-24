# Image giao diện TTQT (multi-stage). Ngữ cảnh build là gốc kho.
# Stage 1: sinh web/sinh/ (mã node WF-B/WF-C không cần eval, PizZip, font cục bộ Be Vietnam Pro + Tinos)
FROM node:22-alpine AS dung-sinh
WORKDIR /kho/giao_dien
COPY giao_dien/package.json giao_dien/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY nodes/WF-B /kho/nodes/WF-B
COPY nodes/WF-C /kho/nodes/WF-C
COPY giao_dien/dung.js giao_dien/dem.js ./
RUN node dung.js

# Stage 2: biên dịch giao diện thương mại React 19 + TypeScript + Tailwind (giao_dien/nguon/)
FROM node:22-alpine AS dung-fe
WORKDIR /kho/giao_dien/nguon
COPY giao_dien/nguon/package.json giao_dien/nguon/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY giao_dien/nguon/ ./
RUN npm run build

# Stage 3: runtime gọn nhẹ (không mang theo node_modules build-time)
FROM node:22-alpine
WORKDIR /app
COPY giao_dien/web/may.js giao_dien/web/tho.js giao_dien/web/bieu_tuong.svg giao_dien/web/ung_dung.webmanifest web/
COPY --from=dung-fe /kho/giao_dien/web/index.html web/
COPY --from=dung-fe /kho/giao_dien/web/assets web/assets
COPY --from=dung-sinh /kho/giao_dien/web/sinh web/sinh
COPY giao_dien/may_chu may_chu
COPY giao_dien/mau mau
COPY giao_dien/package.json ./
COPY nodes/WF-C/Doc_Thong_Tin_Du_An.js nodes/WF-C/Chon_Mau.js nodes/WF-C/
COPY workflows/WF-W_Giao_Dien.json workflows/
RUN mkdir -p /du_lieu && chown node:node /du_lieu
USER node
ENV NODE_ENV=production TTQT_DU_LIEU=/du_lieu PORT=8080
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD ["node","-e","fetch('http://127.0.0.1:8080/suc-khoe').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "may_chu/may_chu.js"]
