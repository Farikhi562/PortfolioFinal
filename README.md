# Portfolio — Muhamad Fauzan Al Farikhi

HTML + CSS + JavaScript murni (tanpa framework, tanpa build step).

```
index.html   beranda (kerangka; isi dirender app.js)
base.css     token warna, huruf, navigasi, tombol, footer (dipakai semua halaman)
style.css    gaya beranda
pages.css    gaya halaman dalam (/projects, /achievements, /writing, /id)
app.js       render konten, maket 3D hero, potret 360, lightbox
content.js   SEMUA teks & daftar: edit di sini
assets/model frame maket 3D hero (25 sudut) + posisi label (points.json)
tools/model  skrip Blender untuk maket hero dan sampul project
```

## Desain (Desember 2026)
- Konsep: tiap project adalah bagian dari satu maket kota. Warna diambil dari maket (air, plester, aspal, penanda kuning) dan ditaruh sebagai token di `base.css`.
- Huruf: Plus Jakarta Sans (variable, self-hosted). Tema bawaan terang, tombol di navigasi untuk gelap.
- Sampul project: `assets/projects/3d-<id>.webp`, 1600x1000. Bikin baru: tambah fungsi scene di `tools/model/covers.py`, lalu `pip install bpy` dan `python covers.py 100 40 <nama>`.
- Sorotan prestasi: array `highlights`. Foto kegiatan: array `gallery` (`size: "big" | "tall" | "wide"` mengatur ukuran petak).

## Menjalankan di komputer
Jangan buka dengan klik dua kali (beberapa browser memblokir aset). Pakai server lokal:

```bash
cd site
python3 -m http.server 8000      # lalu buka http://localhost:8000
# atau: npx serve .
```

## Publish gratis
**GitHub Pages**
1. Buat repo baru (mis. `portfolio`), upload isi folder `site/` ke root repo.
2. Settings → Pages → Source: *Deploy from a branch* → Branch `main` / folder `/ (root)` → Save.
3. Situs aktif di `https://<username>.github.io/portfolio/` dalam ±1 menit.

**Netlify**
1. Buka app.netlify.com → *Add new site* → *Deploy manually*.
2. Seret folder `site/` ke area upload. Selesai — dapat URL `*.netlify.app` (bisa diganti namanya di Site settings).

## Mengedit
- Teks, prestasi, publikasi, galeri, skill: `content.js`. Terjemahan Indonesia: `tools/pages-data.js`.
- Project: array `projects`. `thumb` = sampul, `visual` = gambar tambahan, `cert` = sertifikat di halaman project.
- Sertifikat: array `certificates`. Isi `url` untuk tautan verifikasi; tanpa `url`, kartu membuka gambar dari `full`.
- Rekomendasi: kutipan jangan diedit.

## SEO & ikon
- `index.html` berisi title, meta description, canonical (`https://frikhii.my.id/` — ganti jika domain berbeda), Open Graph/Twitter, dan JSON-LD (Person + WebSite).
- Ikon: `favicon.ico`, `favicon.svg`, `assets/icons/*` (apple-touch, 192, 512), `site.webmanifest`. Gambar preview share: `assets/og-image.jpg` (1200×630).
- `robots.txt` dan `sitemap.xml` sudah ada; jika domain berubah, ganti URL di keduanya dan di `index.html`.
- Teks h1 statis + blok statis `#seo-static` (ringkasan konten + link sumber Gunadarma) dibuat otomatis: jalankan `node tools/seo-build.js` (dari folder `site/`) setiap selesai edit `content.js`.

## Halaman statis, bahasa Indonesia, dan SEO lanjutan
Selain SPA di `index.html`, ada halaman statis yang dibangun dari `content.js` + `tools/pages-data.js`:

| URL | Isi |
|---|---|
| `/projects/`, `/projects/<id>/` | hub + satu halaman per project (masalah, solusi, peran, status) |
| `/achievements/`, `/achievements/icbc-2026/`, `/achievements/gemastik-2026/` | tabel prestasi + sertifikat, halaman detail + link sumber Gunadarma |
| `/writing/`, `/writing/<slug>/` | 3 artikel + daftar pers |
| `/id/**` | versi Indonesia dari semuanya (`/id/` = beranda statis) |
| `404.html` | halaman 404 dwibahasa (noindex) |

Setiap halaman punya title/description sendiri, canonical, hreflang (en/id/x-default), Open Graph + kartu gambar sendiri (`assets/og/`), dan JSON-LD (BreadcrumbList + CreativeWork / BlogPosting / WebPage).

**Setelah mengedit `content.js` atau `tools/pages-data.js`, jalankan (dari folder `site/`):**
```bash
node tools/build-pages.js    # halaman statis + sitemap.xml
node tools/og-build.js       # kartu OG (butuh: npm i -D playwright && npx playwright install chromium)
node tools/seo-build.js      # blok SEO statis di index.html
```

**Validasi SEO otomatis** (tanpa dependensi, cukup Node ≥18):
```bash
npm run seo:check     # audit seluruh situs — exit code 1 kalau ada Critical/High
npm run build:check   # cek halaman hasil build masih sinkron dengan content.js
```
`tools/seo-check.js` memeriksa: title/description hilang & duplikat, canonical self-referencing, hreflang (ada, reciprocal, x-default, menunjuk URL yang benar-benar ada), H1, lompatan level heading, alt & dimensi gambar, link internal mati, og/twitter lengkap, JSON-LD valid + `@id` menunjuk URL ada, sitemap.xml (hanya URL indexable, canonical cocok, lastmod dari Git, hreflang reciprocal), dan robots.txt. Laporan dikelompokkan Critical / High / Medium / Low.
- Artikel & terjemahan: `tools/pages-data.js` (`ARTICLES`, `ID_PROJECTS`, `ACH_PAGES`). Isi artikel hanya memakai fakta yang sudah ada di `content.js`; tambahkan cerita/angka aslimu di sana.
- `_headers` (Netlify / Cloudflare Pages): cache aset 1 tahun + header keamanan dasar. GitHub Pages tidak membacanya.
- `tools/backlink-snippet.html`: potongan footer untuk subdomain project (backlink ke portfolio).
- Analytics: belum dipasang (butuh akun). Cloudflare Web Analytics / Plausible cukup dengan satu `<script>` di `index.html` dan `tools/build-pages.js` (fungsi `layout`).
