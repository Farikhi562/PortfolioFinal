/* case-segmentation.js — isi halaman case study Customer Segmentation (EN + ID).
   Dipanggil build-pages.js. Angka diambil dari tools/data/segmentation.json
   (diturunkan dari CSV hasil notebook; tanpa CustomerID). Gaya: /case.css. */
const D = require("./data/segmentation.json");

const COPY = {
  en: {
    kicker: "Data science · Case study", h1a: "Customer Segmentation.", h1b: "Who to keep, who to win back.",
    lede: "Grouping customers by how recently, how often, and how much they buy, so a shop can stop sending everyone the same promotion. Built with CRISP-DM, RFM analysis, and K-Means clustering.",
    status: "Completed", view: "View case study", see: "See results",
    shareK: "Cluster 1 at a glance", shareA: "of customers", shareB: "of total spend", shareNote: "A little over a third of customers account for most of the money.",
    kCust: "customers analyzed", kSeg: "customer segments", kSil: "Silhouette Score",
    toc: ["Problem", "Approach", "Results", "Segments", "Charts", "Impact"],
    s1: "The problem", h1s: "Customers shop differently. Promotions often don’t.",
    p1: "A shop can hold thousands of transactions and still not know which customers buy often, which spend the most, and which have quietly stopped coming back. Without that view, a discount goes to everyone: loyal buyers get a price cut they did not need, and lapsed buyers get nothing that speaks to them.",
    goals: [["Understand", "Describe customers from their transaction history."], ["Value", "Find the customers who spend the most."], ["Recency", "Spot customers who have not bought in a long time."], ["Action", "Give the owner a promotion strategy for each group."]],
    s2: "Approach", h2s: "CRISP-DM, from raw invoices to two segments",
    flow: [
      ["Business understanding", "Define the question: which types of customers does the shop have?"],
      ["Data understanding", "UCI Online Retail: 541,909 rows, 8 columns, December 2010 to December 2011."],
      ["Data preparation", "Remove duplicates, missing IDs, cancellations, and invalid prices."],
      ["Modeling", "Build RFM features, then test K-Means with K from 2 to 8."],
      ["Evaluation", "Compare Silhouette, Davies-Bouldin, and Calinski-Harabasz."],
      ["Deployment", "Export the model (.pkl) and segment reports (CSV) for reuse."]],
    prepH: "Preprocessing", prepNote: "Rows left after each cleaning step.",
    prep: [["Raw transactions", 541909], ["Duplicates removed", 536641], ["Missing customer ID removed", 401604], ["Cancellations removed", 392732], ["Zero or negative price removed", 392692]],
    prepEnd: "392,692 clean rows from 4,338 customers.",
    rfmH: "RFM features", rfm: [["R", "Recency", "Days since the last purchase"], ["F", "Frequency", "Number of unique invoices"], ["M", "Monetary", "Total spend (GBP)"]],
    pipeH: "Model pipeline", pipe: ["RFM table", "log(1 + x)", "StandardScaler", "K-Means", "3 metrics"],
    pipeNote: "The log transform keeps a few very large buyers from dominating the distance calculation.",
    s3: "Key results", h3s: "Two clusters led on all three metrics",
    p3: "K = 2 scored best against every K from 3 to 8, so the choice does not depend on a single metric.",
    big: [["4,338", "customers segmented"], ["2", "clusters in the final model"]],
    metrics: [["Silhouette Score", "Higher is better (−1 to 1)"], ["Davies-Bouldin Index", "Lower is better"], ["Calinski-Harabasz Index", "Higher is better"]],
    mini: "K = 2 to 8",
    silNote: "A Silhouette Score of about 0.43 means the separation is moderate: the two groups differ clearly on average, but customers near the boundary overlap.",
    s4: "Customer segments", h4s: "Two groups, two different conversations",
    seg: [
      { name: "Low-activity customers", text: "Typically one purchase, about three months ago, with a modest total spend.", actions: ["Retargeting promotions", "A discount on the next purchase", "Reactivation campaigns for dormant customers"], measure: "Repeat-purchase rate within 30 days" },
      { name: "Active, high-value customers", text: "Typically six purchases, the latest about two weeks ago, with a much higher total spend.", actions: ["Loyalty program", "Exclusive offers and early access", "Upsell and cross-sell"], measure: "Retention rate and average order value" }],
    cust: "customers", med: "Median", avg: "average", days: "days", rec: "Recency", freq: "Frequency", mon: "Monetary", act: "Recommended actions", meas: "Measure with",
    insH: "Where the business actually sits", ins: ["Customers", "Orders", "Spend"],
    insText: "Cluster 1 makes up 38.4% of customers, yet places 75.9% of orders and accounts for 85.1% of spend. Keeping this group is the first priority. Cluster 0 is the larger pool to grow: 51.8% of it has not bought in over 90 days, while 16.2% bought within the last 30.",
    s5: "Visualizations", h5s: "What the data looks like",
    scatterH: "Every customer, by recency and spend", scatterCap: "Each dot is a customer. Cluster 1 gathers toward the upper left (bought recently, spent more); Cluster 0 spreads lower and further right. The overlap in the middle is why the segments are a guide, not a hard rule. Frequency, the third feature, is not on this chart.",
    xl: "Recency (days since last purchase)", yl: "Spend, log scale",
    medH: "Typical customer in each cluster", medCap: "Medians: Cluster 1 bought 80 days more recently, six times as often, and spent about 5.7 times as much.",
    elbH: "Elbow check", elbCap: "Inertia falls fastest from K = 2 to 3, then flattens gradually. The elbow alone is not decisive, so the final choice rests on the three metrics above.",
    elbY: "Inertia", table: "Show the evaluation table", th: ["K", "Silhouette", "Davies-Bouldin", "Calinski-Harabasz", "Inertia"],
    s6: "Business impact", h6s: "From one promotion to a plan per segment",
    impact: [["Spend with intent", "Discounts can go to customers who need a reason to return, not to those already buying."], ["Protect revenue", "The group behind 85.1% of spend is identified and can be followed up first."], ["Repeatable", "The saved model and scaler can label new RFM data with the same rules."]],
    limH: "Read this before acting",
    lim: ["The data comes from a UK online gift retailer with many wholesale buyers. It stands in for a shop’s records here; an Indonesian UMKM should rerun it on its own data.",
      "Spend is concentrated: the top 1% of customers account for 31.8% of it.",
      "Two clusters give a broad split. They do not describe finer types such as new buyers or big one-time spenders.",
      "The campaign ideas have not been tested. Try them against a control group before scaling."],
    role: "My work", roleT: "Data cleaning, RFM feature engineering, clustering, evaluation, and segment reporting.",
    tools: "Tools", data: "Data: Chen, D. (2015). Online Retail. UCI Machine Learning Repository, CC BY 4.0.",
    next: "Next project", nextT: "Telusur Kali", nextD: "Turning river water tests into a priority list for field officers.", all: "All projects",
    scatterAlt: "Scatter plot of 4,338 customers by recency and spend, coloured by cluster"
  },
  id: {
    kicker: "Data science · Studi kasus", h1a: "Segmentasi Pelanggan.", h1b: "Siapa dijaga, siapa diajak kembali.",
    lede: "Mengelompokkan pelanggan dari seberapa baru, seberapa sering, dan seberapa besar mereka berbelanja, supaya toko tidak lagi mengirim promo yang sama ke semua orang. Dibangun dengan CRISP-DM, analisis RFM, dan K-Means clustering.",
    status: "Selesai", view: "Lihat studi kasus", see: "Lihat hasil",
    shareK: "Sekilas Cluster 1", shareA: "dari pelanggan", shareB: "dari total belanja", shareNote: "Sekitar sepertiga lebih pelanggan menghasilkan sebagian besar uangnya.",
    kCust: "pelanggan dianalisis", kSeg: "segmen pelanggan", kSil: "Silhouette Score",
    toc: ["Masalah", "Pendekatan", "Hasil", "Segmen", "Grafik", "Dampak"],
    s1: "Masalah", h1s: "Cara belanja pelanggan berbeda-beda. Promonya sering tidak.",
    p1: "Toko bisa punya ribuan transaksi tetapi tetap tidak tahu siapa yang sering membeli, siapa yang belanjanya paling besar, dan siapa yang diam-diam berhenti datang. Tanpa gambaran itu, diskon dibagikan ke semua orang: pelanggan setia mendapat potongan yang tidak mereka butuhkan, dan pelanggan yang lama hilang tidak disapa dengan cara yang tepat.",
    goals: [["Kenali", "Menggambarkan pelanggan dari riwayat transaksinya."], ["Nilai", "Menemukan pelanggan dengan belanja terbesar."], ["Recency", "Melihat pelanggan yang sudah lama tidak membeli."], ["Aksi", "Memberi pemilik toko strategi promo untuk tiap kelompok."]],
    s2: "Pendekatan", h2s: "CRISP-DM, dari faktur mentah ke dua segmen",
    flow: [
      ["Business understanding", "Menentukan pertanyaan: tipe pelanggan apa saja yang dimiliki toko?"],
      ["Data understanding", "UCI Online Retail: 541.909 baris, 8 kolom, Desember 2010 hingga Desember 2011."],
      ["Data preparation", "Menghapus duplikat, ID kosong, pembatalan, dan harga tidak valid."],
      ["Modeling", "Membentuk fitur RFM, lalu menguji K-Means dengan K 2 sampai 8."],
      ["Evaluation", "Membandingkan Silhouette, Davies-Bouldin, dan Calinski-Harabasz."],
      ["Deployment", "Menyimpan model (.pkl) dan laporan segmen (CSV) untuk dipakai ulang."]],
    prepH: "Preprocessing", prepNote: "Sisa baris setelah tiap langkah pembersihan.",
    prep: [["Transaksi mentah", 541909], ["Duplikat dihapus", 536641], ["ID pelanggan kosong dihapus", 401604], ["Pembatalan dihapus", 392732], ["Harga nol atau negatif dihapus", 392692]],
    prepEnd: "392.692 baris bersih dari 4.338 pelanggan.",
    rfmH: "Fitur RFM", rfm: [["R", "Recency", "Hari sejak pembelian terakhir"], ["F", "Frequency", "Jumlah faktur unik"], ["M", "Monetary", "Total belanja (GBP)"]],
    pipeH: "Alur model", pipe: ["Tabel RFM", "log(1 + x)", "StandardScaler", "K-Means", "3 metrik"],
    pipeNote: "Transformasi log mencegah segelintir pembeli sangat besar mendominasi perhitungan jarak.",
    s3: "Hasil utama", h3s: "Dua cluster unggul di ketiga metrik",
    p3: "K = 2 mendapat skor terbaik dibanding semua K dari 3 sampai 8, jadi pilihannya tidak bergantung pada satu metrik saja.",
    big: [["4.338", "pelanggan tersegmentasi"], ["2", "cluster pada model akhir"]],
    metrics: [["Silhouette Score", "Makin tinggi makin baik (−1 sampai 1)"], ["Davies-Bouldin Index", "Makin rendah makin baik"], ["Calinski-Harabasz Index", "Makin tinggi makin baik"]],
    mini: "K = 2 sampai 8",
    silNote: "Silhouette Score sekitar 0,43 berarti pemisahannya sedang: kedua kelompok jelas berbeda secara rata-rata, tetapi pelanggan di dekat batas saling tumpang tindih.",
    s4: "Segmen pelanggan", h4s: "Dua kelompok, dua cara bicara",
    seg: [
      { name: "Pelanggan aktivitas rendah", text: "Umumnya sekali membeli, sekitar tiga bulan lalu, dengan total belanja kecil.", actions: ["Promo retargeting", "Diskon untuk pembelian ulang", "Campaign aktivasi pelanggan pasif"], measure: "Tingkat pembelian ulang dalam 30 hari" },
      { name: "Pelanggan aktif dan bernilai tinggi", text: "Umumnya enam kali membeli, terakhir sekitar dua minggu lalu, dengan total belanja jauh lebih besar.", actions: ["Loyalty program", "Penawaran eksklusif dan early access", "Upsell dan cross-sell"], measure: "Tingkat retensi dan rata-rata nilai pesanan" }],
    cust: "pelanggan", med: "Median", avg: "rata-rata", days: "hari", rec: "Recency", freq: "Frequency", mon: "Monetary", act: "Rekomendasi aksi", meas: "Ukur dengan",
    insH: "Di mana bisnisnya berada", ins: ["Pelanggan", "Pesanan", "Belanja"],
    insText: "Cluster 1 hanya 38,4% dari pelanggan, tetapi membuat 75,9% pesanan dan 85,1% total belanja. Menjaga kelompok ini adalah prioritas pertama. Cluster 0 adalah kolam yang lebih besar untuk ditumbuhkan: 51,8% di antaranya tidak membeli lebih dari 90 hari, sementara 16,2% masih membeli dalam 30 hari terakhir.",
    s5: "Visualisasi", h5s: "Seperti apa datanya",
    scatterH: "Semua pelanggan, menurut recency dan belanja", scatterCap: "Tiap titik adalah satu pelanggan. Cluster 1 berkumpul di kiri atas (baru membeli, belanja lebih besar); Cluster 0 tersebar lebih rendah dan ke kanan. Tumpang tindih di tengah membuat segmen ini panduan, bukan aturan kaku. Frequency, fitur ketiga, tidak tampak di grafik ini.",
    xl: "Recency (hari sejak pembelian terakhir)", yl: "Belanja, skala log",
    medH: "Pelanggan tipikal tiap cluster", medCap: "Median: Cluster 1 membeli 80 hari lebih baru, enam kali lebih sering, dan belanjanya sekitar 5,7 kali lipat.",
    elbH: "Cek elbow", elbCap: "Inertia turun paling tajam dari K = 2 ke 3, lalu melandai perlahan. Elbow saja tidak tegas, jadi pilihan akhir bersandar pada tiga metrik di atas.",
    elbY: "Inertia", table: "Tampilkan tabel evaluasi", th: ["K", "Silhouette", "Davies-Bouldin", "Calinski-Harabasz", "Inertia"],
    s6: "Dampak bisnis", h6s: "Dari satu promo untuk semua ke rencana per segmen",
    impact: [["Promo lebih terarah", "Diskon bisa diberikan ke pelanggan yang butuh alasan untuk kembali, bukan ke yang sudah rutin membeli."], ["Jaga pendapatan", "Kelompok di balik 85,1% belanja sudah dikenali dan bisa ditindaklanjuti lebih dulu."], ["Bisa diulang", "Model dan scaler yang disimpan dapat melabeli data RFM baru dengan aturan yang sama."]],
    limH: "Baca sebelum bertindak",
    lim: ["Data berasal dari toko hadiah online di Inggris dengan banyak pembeli grosir. Di sini data itu mewakili catatan toko; UMKM Indonesia perlu menjalankannya ulang pada data sendiri.",
      "Belanja sangat terpusat: 1% pelanggan teratas menyumbang 31,8% totalnya.",
      "Dua cluster memberi pembagian besar. Tipe yang lebih halus, seperti pembeli baru atau pembeli besar sekali datang, belum terbedakan.",
      "Ide campaign belum diuji. Coba dulu dengan kelompok kontrol sebelum diperluas."],
    role: "Yang saya kerjakan", roleT: "Pembersihan data, pembentukan fitur RFM, clustering, evaluasi, dan pelaporan segmen.",
    tools: "Alat", data: "Data: Chen, D. (2015). Online Retail. UCI Machine Learning Repository, CC BY 4.0.",
    next: "Proyek berikutnya", nextT: "Telusur Kali", nextD: "Mengubah hasil uji air sungai menjadi daftar prioritas untuk petugas lapangan.", all: "Semua project",
    scatterAlt: "Diagram sebar 4.338 pelanggan menurut recency dan belanja, diwarnai per cluster"
  }
};

module.exports = function caseSegmentation(lang, esc) {
  const t = COPY[lang], loc = lang === "id" ? "id-ID" : "en-US";
  const n = (v, d = 0) => v.toLocaleString(loc, { minimumFractionDigits: d, maximumFractionDigits: d });
  const pc = (v, d = 1) => n(v, d) + "%";
  const S = D.segments, total = D.total;
  const sum = f => S.reduce((a, s) => a + f(s), 0);
  const share = [s => s.n, s => s.orders, s => s.spend].map(f => S.map(s => f(s) / sum(f) * 100));

  const head = (no, id, k, h) => '<header class="cs-h" id="' + id + '" data-rv><p class="cs-eye"><b>' + no + "</b>" + esc(k) + "</p><h2>" + esc(h) + "</h2></header>";
  const legend = '<ul class="cs-legend nb"><li data-c="0">Cluster 0</li><li data-c="1">Cluster 1</li></ul>';

  /* ---- hero ---- */
  let out = '<article class="pg cs"><header class="ph cs-hero"><div class="cs-wrap cs-hero__grid"><div><p class="ph__k">' + esc(t.kicker) + "</p><h1>" + esc(t.h1a) + ' <span class="serif">' + esc(t.h1b) + "</span></h1>" +
    '<p class="ph__m"><span class="pill pill--completed"><i></i>' + esc(t.status) + "</span><span>CRISP-DM · RFM · K-Means</span></p>" +
    '<p class="ph__lede">' + esc(t.lede) + '</p><p class="cta"><a class="btn cs-solid" href="#problem">' + esc(t.view) + ' <b aria-hidden="true">↓</b></a><a class="btn" href="#results">' + esc(t.see) + "</a></p></div>" +
    '<figure class="cs-share"><figcaption>' + esc(t.shareK) + "</figcaption>" +
    [[share[0][1], 1, t.shareA], [share[2][1], 1, t.shareB]].map(x => '<div class="cs-share__r"><p><b>' + pc(x[0], x[1]) + "</b> " + esc(x[2]) + '</p><span class="cs-meter" aria-hidden="true"><i style="--w:' + x[0].toFixed(2) + '%"></i></span></div>').join("") +
    '<p class="cs-share__n">' + esc(t.shareNote) + "</p></figure></div>" +
    '<dl class="cs-wrap cs-kpis">' + [[n(total), t.kCust], [n(S.length), t.kSeg], [n(D.k[0].sil, 3), t.kSil]].map(x => "<div><dt>" + esc(x[1]) + "</dt><dd>" + x[0] + "</dd></div>").join("") + "</dl></header>\n";

  out += '<div class="pc">';
  const ids = ["problem", "approach", "results", "segments", "charts", "impact"];
  out += '<nav class="cs-toc" aria-label="' + (lang === "id" ? "Isi studi kasus" : "Case study sections") + '"><ol class="nb">' + t.toc.map((x, i) => '<li><a href="#' + ids[i] + '">' + esc(x) + "</a></li>").join("") + "</ol></nav>";

  /* ---- 01 problem ---- */
  out += '<section class="cs-sec">' + head("01", "problem", t.s1, t.h1s) + '<p class="cs-lead" data-rv>' + esc(t.p1) + '</p><ul class="cs-grid cs-grid--4 nb">' +
    t.goals.map(g => '<li class="cs-card" data-rv><h3>' + esc(g[0]) + "</h3><p>" + esc(g[1]) + "</p></li>").join("") + "</ul></section>";

  /* ---- 02 approach ---- */
  out += '<section class="cs-sec">' + head("02", "approach", t.s2, t.h2s) + '<ol class="cs-flow nb">' +
    t.flow.map((s, i) => '<li class="cs-card" data-rv><span class="cs-step" aria-hidden="true">' + (i + 1) + "</span><h3>" + esc(s[0]) + "</h3><p>" + esc(s[1]) + "</p></li>").join("") + "</ol>";
  out += '<div class="cs-grid cs-grid--2"><div class="cs-card" data-rv><h3>' + esc(t.prepH) + '</h3><p class="cs-mut">' + esc(t.prepNote) + '</p><ol class="cs-funnel nb">' +
    t.prep.map(r => "<li><p><span>" + esc(r[0]) + "</span><b>" + n(r[1]) + '</b></p><span class="cs-meter" aria-hidden="true"><i style="--w:' + (r[1] / t.prep[0][1] * 100).toFixed(1) + '%"></i></span></li>').join("") +
    '</ol><p class="cs-foot">' + esc(t.prepEnd) + "</p></div>" +
    '<div class="cs-card" data-rv><h3>' + esc(t.rfmH) + '</h3><ul class="cs-rfm nb">' + t.rfm.map(r => '<li><i aria-hidden="true">' + r[0] + "</i><div><b>" + r[1] + "</b><span>" + esc(r[2]) + "</span></div></li>").join("") +
    "</ul><h3>" + esc(t.pipeH) + '</h3><ol class="cs-pipe nb">' + t.pipe.map(x => "<li>" + esc(x) + "</li>").join("") + '</ol><p class="cs-mut">' + esc(t.pipeNote) + "</p></div></div></section>";

  /* ---- 03 results ---- */
  const bars = key => {
    const max = Math.max(...D.k.map(r => r[key]));
    return '<ol class="cs-mini nb" aria-hidden="true">' + D.k.map(r => "<li" + (r.k === 2 ? ' class="on"' : "") + '><i style="--h:' + (r[key] / max * 100).toFixed(1) + '%"></i><span>' + r.k + "</span></li>").join("") + "</ol>";
  };
  const vals = [n(D.k[0].sil, 6), n(D.k[0].dbi, 4), n(D.k[0].ch, 4)];
  out += '<section class="cs-sec">' + head("03", "results", t.s3, t.h3s) + '<p class="cs-lead" data-rv>' + esc(t.p3) + "</p>" +
    '<dl class="cs-big">' + t.big.map(x => '<div class="cs-card" data-rv><dt>' + esc(x[1]) + "</dt><dd>" + esc(x[0]) + "</dd></div>").join("") + "</dl>" +
    '<div class="cs-grid cs-grid--3">' + t.metrics.map((m, i) => '<div class="cs-card cs-metric" data-rv><h3>' + esc(m[0]) + '</h3><p class="cs-val">' + vals[i] + '</p><p class="cs-mut">' + esc(m[1]) + "</p>" + bars(["sil", "dbi", "ch"][i]) + '<p class="cs-axis">' + esc(t.mini) + "</p></div>").join("") + "</div>" +
    '<p class="cs-callout" data-rv>' + esc(t.silNote) + "</p></section>";

  /* ---- 04 segments ---- */
  out += '<section class="cs-sec">' + head("04", "segments", t.s4, t.h4s) + '<div class="cs-grid cs-grid--2">' + t.seg.map((g, c) => {
    const s = S[c];
    const stat = (label, med, mean) => "<div><dt>" + esc(label) + "</dt><dd>" + med + "<small>" + esc(t.avg) + " " + mean + "</small></dd></div>";
    return '<article class="cs-card cs-seg" data-c="' + c + '" data-rv><p class="cs-tag">Cluster ' + c + "</p><h3>" + esc(g.name) + "</h3>" +
      '<p class="cs-count"><b>' + n(s.n) + "</b> " + esc(t.cust) + " · " + pc(s.n / total * 100) + "</p><p>" + esc(g.text) + "</p>" +
      '<p class="cs-sub">' + esc(t.med) + '</p><dl class="cs-rows">' +
      stat(t.rec, n(s.med.r) + " " + esc(t.days), n(s.mean.r, 2)) + stat(t.freq, n(s.med.f) + "×", n(s.mean.f, 2)) + stat(t.mon, "£" + n(s.med.m, 2), "£" + n(s.mean.m, 2)) +
      '</dl><p class="cs-sub">' + esc(t.act) + '</p><ul class="cs-acts nb">' + g.actions.map(a => "<li>" + esc(a) + "</li>").join("") + '</ul><p class="cs-foot"><span>' + esc(t.meas) + "</span> " + esc(g.measure) + "</p></article>";
  }).join("") + "</div>";
  out += '<figure class="cs-card cs-ins" data-rv><figcaption><h3>' + esc(t.insH) + "</h3>" + legend + "</figcaption>" +
    t.ins.map((label, i) => '<div class="cs-split"><span>' + esc(label) + '</span><p><i data-c="0" style="flex-basis:' + share[i][0].toFixed(2) + '%">' + pc(share[i][0]) + '</i><i data-c="1" style="flex-basis:' + share[i][1].toFixed(2) + '%">' + pc(share[i][1]) + "</i></p></div>").join("") +
    '<p class="cs-ins__t">' + esc(t.insText) + "</p></figure></section>";

  /* ---- 05 charts ---- */
  const lx = r => (r / 380) * 1000, ly = m => 600 - (Math.log10(m) - 0.5) / 5 * 600;
  const dots = D.points.map((pts, c) => {
    const seen = new Set();
    pts.forEach(p => seen.add("M" + Math.round(lx(p[0])) + " " + Math.round(ly(p[1])) + "h0"));
    return '<path data-c="' + c + '" d="' + [...seen].join("") + '"/>';
  }).join("");
  const yt = [[10, "£10"], [100, "£100"], [1000, "£1k"], [10000, "£10k"], [100000, "£100k"]];
  const xt = [0, 90, 180, 270, 360];
  const grid = yt.map(y => '<line x1="0" x2="1000" y1="' + ly(y[0]).toFixed(1) + '" y2="' + ly(y[0]).toFixed(1) + '"/>').join("") + xt.slice(1).map(x => '<line y1="0" y2="600" x1="' + lx(x).toFixed(1) + '" x2="' + lx(x).toFixed(1) + '"/>').join("");

  out += '<section class="cs-sec">' + head("05", "charts", t.s5, t.h5s);
  out += '<figure class="cs-card cs-chart" data-rv><figcaption><h3>' + esc(t.scatterH) + "</h3>" + legend + "</figcaption>" +
    '<p class="cs-ylab">' + esc(t.yl) + '</p><div class="cs-plot"><div class="cs-y" aria-hidden="true">' + yt.map(y => '<span style="top:' + (ly(y[0]) / 6).toFixed(2) + '%">' + y[1] + "</span>").join("") + "</div>" +
    '<svg class="cs-scatter" viewBox="0 0 1000 600" preserveAspectRatio="none" role="img" aria-label="' + esc(t.scatterAlt) + '"><g class="cs-gridl">' + grid + "</g>" + dots + "</svg>" +
    '<div class="cs-x" aria-hidden="true">' + xt.map(x => '<span style="left:' + (lx(x) / 10).toFixed(2) + '%">' + x + "</span>").join("") + "</div></div>" +
    '<p class="cs-axis">' + esc(t.xl) + '</p><p class="cs-cap">' + esc(t.scatterCap) + "</p></figure>";

  const medRows = [[t.rec, "r", v => n(v) + " " + t.days], [t.freq, "f", v => n(v) + "×"], [t.mon, "m", v => "£" + n(v)]];
  out += '<div class="cs-grid cs-grid--2"><figure class="cs-card" data-rv><figcaption><h3>' + esc(t.medH) + "</h3>" + legend + "</figcaption>" +
    medRows.map(row => {
      const max = Math.max(...S.map(s => s.med[row[1]]));
      return '<div class="cs-cmp"><p>' + esc(row[0]) + "</p>" + S.map((s, c) => '<div><span class="cs-meter" aria-hidden="true"><i data-c="' + c + '" style="--w:' + (s.med[row[1]] / max * 100).toFixed(1) + '%"></i></span><b><span class="sr">Cluster ' + c + ": </span>" + esc(row[2](s.med[row[1]])) + "</b></div>").join("") + "</div>";
    }).join("") + '<p class="cs-cap">' + esc(t.medCap) + "</p></figure>";

  const top = 7000, ex = i => i / 6 * 1000, ey = v => 400 - v / top * 400;
  const line = D.k.map((r, i) => (i ? "L" : "M") + ex(i).toFixed(1) + " " + ey(r.inertia).toFixed(1)).join("");
  out += '<figure class="cs-card" data-rv><figcaption><h3>' + esc(t.elbH) + '</h3></figcaption><p class="cs-ylab">' + esc(t.elbY) + '</p><div class="cs-elb"><div class="cs-y" aria-hidden="true">' + [0, 2000, 4000, 6000].map(v => '<span style="top:' + (ey(v) / 4).toFixed(2) + '%">' + n(v) + "</span>").join("") + '</div><div class="cs-elb__p"><svg viewBox="0 0 1000 400" preserveAspectRatio="none" aria-hidden="true"><g class="cs-gridl">' + [0, 2000, 4000, 6000].map(v => '<line x1="0" x2="1000" y1="' + ey(v).toFixed(1) + '" y2="' + ey(v).toFixed(1) + '"/>').join("") + '</g><path class="cs-area" d="' + line + 'L1000 400L0 400Z"/><path class="cs-line" d="' + line + '"/></svg>' +
    D.k.map((r, i) => '<i class="cs-pt' + (i ? "" : " on") + '" style="left:' + (ex(i) / 10).toFixed(2) + "%;top:" + (ey(r.inertia) / 4).toFixed(2) + '%"></i>').join("") +
    '</div><div class="cs-x" aria-hidden="true">' + D.k.map((r, i) => '<span style="left:' + (ex(i) / 10).toFixed(2) + '%">' + r.k + "</span>").join("") + '</div></div><p class="cs-axis">K</p><p class="cs-cap">' + esc(t.elbCap) + "</p></figure></div>";
  out += '<details class="cs-data"><summary>' + esc(t.table) + '</summary><div class="tbl"><table><thead><tr>' + t.th.map(h => "<th>" + esc(h) + "</th>").join("") + "</tr></thead><tbody>" +
    D.k.map(r => "<tr><td>" + r.k + "</td><td>" + n(r.sil, 4) + "</td><td>" + n(r.dbi, 4) + "</td><td>" + n(r.ch, 2) + "</td><td>" + n(r.inertia, 1) + "</td></tr>").join("") + "</tbody></table></div></details></section>";

  /* ---- 06 impact ---- */
  out += '<section class="cs-sec">' + head("06", "impact", t.s6, t.h6s) + '<ul class="cs-grid cs-grid--3 nb">' +
    t.impact.map(x => '<li class="cs-card" data-rv><h3>' + esc(x[0]) + "</h3><p>" + esc(x[1]) + "</p></li>").join("") + "</ul>" +
    '<div class="cs-grid cs-grid--lim"><div class="cs-limits" data-rv><h3>' + esc(t.limH) + "</h3><ul>" + t.lim.map(x => "<li>" + esc(x) + "</li>").join("") + "</ul></div>" +
    '<div data-rv><h3>' + esc(t.role) + "</h3><p>" + esc(t.roleT) + "</p><h3>" + esc(t.tools) + '</h3><ul class="chips">' + ["Python", "pandas", "scikit-learn", "matplotlib", "seaborn", "joblib"].map(x => "<li>" + x + "</li>").join("") + "</ul>" +
    '<p class="cs-src"><a href="https://archive.ics.uci.edu/dataset/352/online+retail" target="_blank" rel="noopener">' + esc(t.data) + '</a></p><p class="cs-src"><a href="https://github.com/Farikhi562/retail-sales-rfm-analysis" target="_blank" rel="noopener">' + esc(lang === "id" ? "Repo terkait: dashboard penjualan dengan skor RFM berbasis aturan (tanpa K-Means)" : "Related repository: sales dashboard with rule-based RFM scoring (no K-Means)") + "</a></p></div></div></section>";

  /* ---- next ---- */
  const pre = lang === "id" ? "/id" : "";
  out += '<aside class="cs-next" data-rv><a class="cs-card" href="' + pre + '/projects/telusur-kali/"><span class="cs-mut">' + esc(t.next) + "</span><b>" + esc(t.nextT) + "</b><span>" + esc(t.nextD) + '</span><i aria-hidden="true">→</i></a><p><a href="' + pre + '/projects/">' + esc(t.all) + " →</a></p></aside>";

  /* muncul halus saat digulir; tanpa JS / reduced-motion semuanya langsung tampil */
  out += "</div></article><script>(function(){var r=document.querySelector('.cs');if(!r||!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;var o=new IntersectionObserver(function(e){e.forEach(function(x){if(x.isIntersecting){x.target.classList.add('in');o.unobserve(x.target)}})},{rootMargin:'0px 0px -8% 0px'});r.querySelectorAll('[data-rv]').forEach(function(n){o.observe(n)});r.classList.add('cs-anim')})()</script>";
  return out;
};
