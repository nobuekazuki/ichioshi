// 一押しの店 — 公開用ビルド
// 使い方: node tools/build.mjs  →  dist/ に公開用ファイル一式を出力
//  - 店舗ごとの静的ページ（/shops/<id>/）を生成（検索エンジン・SNS共有用）
//  - トップページに構造化データと、JavaScriptなしでも読める店舗リンクを埋め込む
//  - sitemap.xml / robots.txt を生成
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "dist");
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, "data/shops.js"), "utf8"), ctx);
const D = ctx.window.ICHIOSHI;
const SITE = (D.site.url || "").replace(/\/$/, "");
const HAS_URL = SITE && !/example\.com/.test(SITE);
const G = D.GENRES, A = D.AREAS;

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const isUrl = (u) => /^https?:\/\//i.test(u || "");
const pub = D.shops.filter((s) => s.address && typeof s.lat === "number" && typeof s.lng === "number");
const errors = [];
const ids = new Set();
for (const s of D.shops) {
  if (!/^[a-z0-9-]+$/.test(s.id)) errors.push(`IDが不正: ${s.id}`);
  if (ids.has(s.id)) errors.push(`IDが重複: ${s.id}`);
  ids.add(s.id);
  if (s.genre && !G[s.genre]) errors.push(`ジャンル不明: ${s.id} (${s.genre})`);
  if (!A[s.area]) errors.push(`エリア不明: ${s.id} (${s.area})`);
}
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }

// ---- copy static files
fs.rmSync(OUT, { recursive: true, force: true });
const COPY = ["css", "js", "vendor", "data", "images", "legal.html", "admin.html"];
for (const f of COPY) if (fs.existsSync(path.join(ROOT, f))) fs.cpSync(path.join(ROOT, f), path.join(OUT, f), { recursive: true });

// ---- shop pages
const gmap = (s) => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(`${s.officialName || s.name} ${s.address}`);
const ld = (s) => ({
  "@context": "https://schema.org", "@type": "Restaurant",
  name: s.officialName || s.name, alternateName: s.officialName && s.officialName !== s.name ? s.name : undefined,
  servesCuisine: G[s.genre]?.label, telephone: s.tel || undefined,
  address: { "@type": "PostalAddress", addressCountry: "JP", streetAddress: s.address },
  geo: { "@type": "GeoCoordinates", latitude: s.lat, longitude: s.lng },
  url: isUrl(s.website) ? s.website : undefined,
  sameAs: (s.sns || []).map((x) => x.url).filter(isUrl),
  hasMap: gmap(s)
});
const row = (k, v) => (v ? `<dt>${k}</dt><dd>${v}</dd>` : "");
const link = (u, t) => (isUrl(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t || u.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""))}</a>` : "");

for (const s of pub) {
  const g = G[s.genre];
  const title = `${s.name}（${g ? g.label : "飲食店"}・${A[s.area].name === "その他の一押しの店" ? s.address.replace(/^(大阪府|兵庫県|京都府)/, "").replace(/[0-9０-９].*$/, "") : A[s.area].name}）｜一押しの店`;
  const desc = `${s.name}${s.officialName && s.officialName !== s.name ? `（${s.officialName}）` : ""}。${s.address}。${s.genreDetail || (g ? g.label : "")}。一押しの店が厳選して紹介します。`;
  const photos = (s.photos || []).filter((p) => p && p.src);
  const hero = photos.length
    ? `<div class="gallery">${photos.map((p) => `<figure><img src="../../${esc(p.src)}" alt="${esc(p.alt || s.name)}" loading="lazy">${p.credit ? `<figcaption>${esc(p.credit)}</figcaption>` : ""}</figure>`).join("")}</div>`
    : `<div class="hero" aria-hidden="true"><div class="hero-in">${g ? `<span class="hf">${g.flag}</span>` : ""}<span class="hn">${esc(s.name)}</span></div></div>`;
  const html = `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#123128">
${HAS_URL ? `<link rel="canonical" href="${SITE}/shops/${s.id}/">\n<meta property="og:url" content="${SITE}/shops/${s.id}/">` : ""}
<meta property="og:type" content="article">
<meta property="og:site_name" content="一押しの店">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
${photos.length && HAS_URL ? `<meta property="og:image" content="${SITE}/${esc(photos[0].src)}">` : ""}
<meta name="twitter:card" content="${photos.length ? "summary_large_image" : "summary"}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@500;600&display=swap">
<link rel="stylesheet" href="../../vendor/leaflet/leaflet.css">
<link rel="stylesheet" href="../../vendor/maplibre/maplibre-gl.css">
<link rel="stylesheet" href="../../css/style.css">
<script type="application/ld+json">${JSON.stringify(ld(s)).replace(/</g, "\\u003c")}</script>
</head>
<body>
<header class="top"><a class="brand" href="../../"><span class="mark" aria-hidden="true">一</span><span class="brand-name">一押しの店</span></a><span class="area-name">${esc(A[s.area].mainMap ? A[s.area].name : "")}</span></header>
${hero}
<main class="page">
  <p class="crumb"><a href="../../">トップ</a> ／ ${esc(A[s.area].name)}</p>
  <p class="d-genre">${g ? `<span aria-hidden="true">${g.flag}</span>` : ""}<span>${esc(s.genreDetail || (g ? g.label : ""))}</span></p>
  <h1>${esc(s.name)}</h1>
  ${s.officialName && s.officialName !== s.name ? `<p class="d-official">${esc(s.officialName)}</p>` : ""}
  ${s.recommend ? `<div class="d-rec"><h3>おすすめポイント</h3>${esc(s.recommend)}</div>` : ""}
  <div class="actions">
    <a class="act primary" href="${esc(gmap(s))}" target="_blank" rel="noopener">Googleマップで開く</a>
    ${isUrl(s.reserve) ? `<a class="act" href="${esc(s.reserve)}" target="_blank" rel="noopener">予約ページ</a>` : ""}
    ${A[s.area].mainMap ? `<a class="act" href="../../#${s.id}">${esc(A[s.area].name)}の地図で見る</a>` : ""}
  </div>
  <dl class="info">
    ${row("料理", esc(g ? g.label : ""))}${row("所在地", esc(s.address))}${row("営業時間", esc(s.hours))}${row("定休日", esc(s.holiday))}
    ${row("電話", s.tel ? `<a href="tel:${esc(s.tel.replace(/[^\d+]/g, ""))}">${esc(s.tel)}</a>` : "")}${row("予算の目安", esc(s.budget))}
    ${row("公式サイト", link(s.website))}${row("公式SNS", (s.sns || []).map((x) => link(x.url, x.label)).filter(Boolean).join("　"))}
  </dl>
  <div class="minimap" id="mm" data-lat="${s.lat}" data-lng="${s.lng}" role="img" aria-label="${esc(s.name)}の位置"></div>
  <p class="d-meta">${s.checked ? `情報確認日：${esc(s.checked)}。` : ""}最新の営業情報は店舗にご確認ください。当サイトは店舗の公式サイトではありません。</p>
</main>
<footer class="foot"><p class="foot-brand">一押しの店</p>
<nav class="foot-nav"><a href="../../">トップ</a><a href="../../legal.html#privacy">プライバシーポリシー</a><a href="../../legal.html#disclaimer">免責事項</a><a href="../../legal.html#contact">お問い合わせ</a></nav>
<p class="foot-map">地図：<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMapの協力者</a></p></footer>
<script src="../../vendor/leaflet/leaflet.js"></script>
<script src="../../vendor/maplibre/maplibre-gl.js"></script>
<script src="../../vendor/maplibre/leaflet-maplibre-gl.js"></script>
<script src="../../js/basemap.js"></script>
<script>{const e=document.getElementById("mm"),ll=[+e.dataset.lat,+e.dataset.lng],m=L.map(e,{scrollWheelZoom:false,dragging:!L.Browser.mobile}).setView(ll,16);m.attributionControl.setPrefix(false);addBaseMap(m);L.marker(ll,{icon:L.divIcon({className:"",html:'<div class="pin"></div>',iconSize:[18,18],iconAnchor:[9,9]})}).addTo(m);}</script>
</body>
</html>
`;
  const dir = path.join(OUT, "shops", s.id);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), html);
}

// ---- index.html
let index = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const itemList = {
  "@context": "https://schema.org", "@type": "ItemList", name: "一押しの店",
  itemListElement: pub.map((s, i) => ({ "@type": "ListItem", position: i + 1, name: s.name, url: HAS_URL ? `${SITE}/shops/${s.id}/` : `shops/${s.id}/` }))
};
index = index.replace("<!--JSONLD-->", `<script type="application/ld+json">${JSON.stringify(itemList).replace(/</g, "\\u003c")}</script>`);
index = index.replace("<!--NOSCRIPT-->", `<noscript><ul class="cards">${pub.map((s) => `<li class="card"><a class="card-main" href="shops/${s.id}/"><span class="t"><span class="n">${esc(s.name)}</span><span class="s">${esc(s.address)}</span></span></a></li>`).join("")}</ul></noscript>`);
if (HAS_URL) index = index.replace('<link rel="canonical" href="/">', `<link rel="canonical" href="${SITE}/">\n<meta property="og:url" content="${SITE}/">`);
fs.writeFileSync(path.join(OUT, "index.html"), index);

// ---- sitemap / robots
const today = new Date().toISOString().slice(0, 10);
const base = HAS_URL ? SITE : "";
const urls = [`${base}/`, ...pub.map((s) => `${base}/shops/${s.id}/`), `${base}/legal.html`];
fs.writeFileSync(path.join(OUT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${esc(u)}</loc><lastmod>${today}</lastmod></url>`).join("\n")}\n</urlset>\n`);
fs.writeFileSync(path.join(OUT, "robots.txt"), `User-agent: *\nDisallow: /admin.html\n${HAS_URL ? `Sitemap: ${SITE}/sitemap.xml\n` : ""}`);
fs.writeFileSync(path.join(OUT, "_headers"), `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: geolocation=(self), camera=(), microphone=()\n/admin.html\n  X-Robots-Tag: noindex\n/vendor/*\n  Cache-Control: public, max-age=31536000, immutable\n`);

const hidden = D.shops.filter((s) => !pub.includes(s));
console.log(`公開 ${pub.length} 店舗 / 非公開（位置未確認） ${hidden.length} 店舗${hidden.length ? "：" + hidden.map((s) => s.name).join("、") : ""}`);
if (!HAS_URL) console.log("※ data/shops.js の site.url を公開URLに変えると、正規URL・サイトマップが完全な形になります。");
console.log("出力先: dist/");
