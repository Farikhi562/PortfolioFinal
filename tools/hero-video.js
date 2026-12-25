/* tools/hero-video.js — render video loop abstrak hero (gradien + partikel, warna token palet)
   dari HTML canvas lewat Playwright (Chrome sistem), lalu encode ke MP4 (H.264) + WebM (VP9)
   lewat ffmpeg yang ikut terpasang bersama Playwright. TIDAK memakai video/footage dari internet.
   Jalankan: node tools/hero-video.js */
const fs = require("fs"), path = require("path"), os = require("os"), { execFileSync } = require("child_process");
const { chromium } = require("playwright");
const ROOT = path.join(__dirname, ".."), OUT = path.join(ROOT, "assets", "video");
fs.mkdirSync(OUT, { recursive: true });

const FPS = 20, DUR = 7, FRAMES = FPS * DUR;

function sceneHtml(w, h) {
  return `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#0E0E12;overflow:hidden}canvas{display:block}</style>
<canvas id="c" width="${w}" height="${h}"></canvas>
<script>
const c=document.getElementById('c'),x=c.getContext('2d'),W=${w},H=${h};
const COL=['#C6FF3D','#9B85FF','#FF5FA2'];
const BLOBS=[
  {cx:.28,cy:.38,r:.42,col:0,p:0},{cx:.74,cy:.26,r:.34,col:1,p:1.4},
  {cx:.62,cy:.78,r:.46,col:1,p:2.6},{cx:.18,cy:.82,r:.3,col:2,p:3.9},
  {cx:.9,cy:.66,r:.26,col:0,p:5.1}
];
function hex2rgb(h){h=h.replace('#','');return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)];}
const RGB=COL.map(hex2rgb);
// grain tetap (seeded) biar tidak berbeda tiap frame secara acak
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const rnd=mulberry32(7);
const GRAIN=[]; for(let i=0;i<2400;i++) GRAIN.push([rnd()*W,rnd()*H,rnd()*1.6+.3,rnd()*.05+.02]);
window.renderFrame=function(t){ // t = 0..1 (satu putaran loop penuh)
  const a=t*Math.PI*2;
  x.fillStyle='#0E0E12'; x.fillRect(0,0,W,H);
  x.globalCompositeOperation='lighter';
  BLOBS.forEach(b=>{
    const cx=(b.cx+Math.sin(a+b.p)*.05)*W, cy=(b.cy+Math.cos(a*1.3+b.p)*.05)*H, r=b.r*Math.max(W,H)*(1+.08*Math.sin(a*2+b.p));
    const g=x.createRadialGradient(cx,cy,0,cx,cy,r);
    const [R,G,Bc]=RGB[b.col];
    g.addColorStop(0,'rgba('+R+','+G+','+Bc+',.5)'); g.addColorStop(1,'rgba('+R+','+G+','+Bc+',0)');
    x.fillStyle=g; x.beginPath(); x.arc(cx,cy,r,0,Math.PI*2); x.fill();
  });
  x.globalCompositeOperation='source-over';
  x.fillStyle='rgba(255,255,255,1)';
  GRAIN.forEach(gp=>{ x.globalAlpha=gp[3]; x.beginPath(); x.arc(gp[0],gp[1],gp[2],0,Math.PI*2); x.fill(); });
  x.globalAlpha=1;
  const vg=x.createRadialGradient(W/2,H/2,Math.min(W,H)*.2,W/2,H/2,Math.max(W,H)*.75);
  vg.addColorStop(0,'rgba(14,14,18,0)'); vg.addColorStop(1,'rgba(14,14,18,.6)');
  x.fillStyle=vg; x.fillRect(0,0,W,H);
};
window.renderFrame(0);
</script>`;
}

async function renderSize(tag, w, h) {
  const dir = path.join(os.tmpdir(), "hero-frames-" + tag); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const b = await chromium.launch({ channel: "chrome" });
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.setContent(sceneHtml(w, h));
  for (let i = 0; i < FRAMES; i++) {
    const t = i / FRAMES;
    await p.evaluate((t) => window.renderFrame(t), t);
    await p.screenshot({ path: path.join(dir, "f" + String(i).padStart(4, "0") + ".png"), animations: "disabled", timeout: 10000 });
  }
  await b.close();
  return dir;
}

function ffmpeg(args) {
  const bin = require("ffmpeg-static");
  execFileSync(bin, args, { stdio: "inherit" });
}

(async () => {
  const only = process.argv[2];
  const sizes = [["1280x720", 1280, 720], ["720x1280", 720, 1280]].filter(s => !only || s[0] === only);
  for (const [tag, w, h] of sizes) {
    console.log("Render frame:", tag);
    const dir = await renderSize(tag, w, h);
    const mp4 = path.join(OUT, "hero-loop-" + tag + ".mp4"), webm = path.join(OUT, "hero-loop-" + tag + ".webm");
    const poster = path.join(OUT, "hero-loop-" + tag + ".jpg");
    ffmpeg(["-y", "-framerate", String(FPS), "-i", path.join(dir, "f%04d.png"), "-vf", "format=yuv420p", "-c:v", "libx264", "-preset", "veryslow", "-crf", "30", "-movflags", "+faststart", mp4]);
    ffmpeg(["-y", "-framerate", String(FPS), "-i", path.join(dir, "f%04d.png"), "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "36", "-row-mt", "1", webm]);
    ffmpeg(["-y", "-i", path.join(dir, "f0000.png"), "-q:v", "6", poster]);
    fs.rmSync(dir, { recursive: true, force: true });
    for (const f of [mp4, webm, poster]) console.log(" ", path.basename(f), (fs.statSync(f).size / 1024).toFixed(0) + " KB");
  }
})();
