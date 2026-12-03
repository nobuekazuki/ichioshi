/* ひいきの店 — トップページ（地図・一覧・詳細） */
(function () {
  "use strict";
  var D = window.ICHIOSHI;
  var G = D.GENRES, A = D.AREAS;
  var MAIN = Object.keys(A).filter(function (k) { return A[k].mainMap; })[0] || "esaka";

  /* 公開できる店舗：所在地が確認できたものだけ */
  var shops = D.shops.filter(function (s) { return s.address && typeof s.lat === "number" && typeof s.lng === "number"; });
  var byId = {}; shops.forEach(function (s) { byId[s.id] = s; });

  /* ---------- helpers ---------- */
  function esc(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(id) { return document.getElementById(id); }
  function flagOf(s) { return G[s.genre] ? G[s.genre].flag : ""; }
  function genreOf(s) { return G[s.genre] ? G[s.genre].label : ""; }
  function gmapUrl(s) { return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent((s.officialName || s.name) + " " + s.address); }
  function safeUrl(u) { return /^https?:\/\//i.test(u || "") ? u : ""; }
  function toast(msg) { var t = $("toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove("show"); }, 2600); }
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  var favs = store.get("ichioshi:favs", []);
  function isFav(id) { return favs.indexOf(id) >= 0; }
  function toggleFav(id) {
    if (isFav(id)) favs = favs.filter(function (x) { return x !== id; }); else favs.push(id);
    store.set("ichioshi:favs", favs);
    toast(isFav(id) ? "お気に入りに保存しました" : "お気に入りから外しました");
    renderLists(); buildAll(); if (current === id) renderDetail(byId[id]);
  }

  /* ---------- map ---------- */
  var map = L.map("map", { zoomControl: true, attributionControl: true, maxZoom: 19, minZoom: 11, tap: true });
  map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
  addBaseMap(map);

  var mainShops = shops.filter(function (s) { return s.area === MAIN; });
  var st = A[MAIN].station;
  function homeBounds() {
    var pts = mainShops.map(function (s) { return [s.lat, s.lng]; });
    if (st) pts.push([st.lat, st.lng]);
    return L.latLngBounds(pts);
  }
  function fitHome(anim) { map.fitBounds(homeBounds(), { padding: [56, 56], maxZoom: 17, animate: !!anim }); }
  fitHome(false);

  /* ---------- 吹き出し（常時表示・重なり回避）: 地図ごとに1つ ---------- */
  function LabelMap(map, opts) {
  var layer = document.createElement("div"); layer.className = "lbl-layer";
  var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.setAttribute("class", "lbl-lines");
  layer.appendChild(svg); map.getContainer().appendChild(layer);
  L.DomEvent.disableClickPropagation(layer);

  var labels = []; // {s, el, w, h}
  var sig = "";
  function buildLabels() { sig = ""; layout(); }
  // 表示する札の一覧。広域地図では近すぎる店をまとめる
  function items() {
    var list = opts.shops(), out = [];
    if (opts.station) out.push({ id: "__station", name: opts.station.name, lat: opts.station.lat, lng: opts.station.lng, station: true });
    if (!opts.cluster) return out.concat(list);
    var pts = list.map(function (s) { return { s: s, p: map.latLngToContainerPoint([s.lat, s.lng]) }; }), used = {};
    pts.forEach(function (a) {
      if (used[a.s.id]) return;
      var g = pts.filter(function (b) { return !used[b.s.id] && Math.hypot(a.p.x - b.p.x, a.p.y - b.p.y) < 60; });
      g.forEach(function (b) { used[b.s.id] = 1; });
      if (g.length === 1) { out.push(a.s); return; }
      var mem = g.map(function (b) { return b.s; }), areas = {};
      mem.forEach(function (m) { areas[m.area] = 1; });
      var ak = Object.keys(areas), nm = ak.length === 1 && A[ak[0]].mainMap ? A[ak[0]].name + " " + mem.length + "店" : mem.length + "店";
      out.push({ id: "__c_" + mem.map(function (m) { return m.id; }).join("_"), name: nm, cluster: mem,
        lat: mem.reduce(function (t, m) { return t + m.lat; }, 0) / mem.length, lng: mem.reduce(function (t, m) { return t + m.lng; }, 0) / mem.length });
    });
    return out;
  }
  function makeLabel(s) {
    var el = document.createElement(s.station ? "div" : "button");
    el.className = "lbl" + (s.station ? " station" : "") + (s.cluster ? " cluster" : "") + (s.id === current ? " sel" : "");
    if (s.station) el.textContent = s.name;
    else if (s.cluster) {
      el.type = "button";
      el.innerHTML = '<span class="f" aria-hidden="true">' + esc(s.cluster.map(flagOf).filter(Boolean).slice(0, 3).join("")) + "</span><span>" + esc(s.name) + "</span>";
      el.setAttribute("aria-label", s.name + "。タップで拡大");
      el.addEventListener("click", function (e) {
        e.stopPropagation();
        map.fitBounds(L.latLngBounds(s.cluster.map(function (m) { return [m.lat, m.lng]; })), { padding: [70, 70], maxZoom: 17 });
      });
    } else {
      el.type = "button";
      el.innerHTML = (flagOf(s) ? '<span class="f" aria-hidden="true">' + esc(flagOf(s)) + "</span>" : "") + "<span>" + esc(s.name) + "</span>";
      el.setAttribute("aria-label", (genreOf(s) ? genreOf(s) + " " : "") + s.name + " の詳細");
      el.addEventListener("click", function (e) { e.stopPropagation(); openShop(s.id); });
      el.addEventListener("mouseenter", function () { hl(s.id, true); });
      el.addEventListener("mouseleave", function () { hl(s.id, false); });
    }
    layer.appendChild(el);
    return { s: s, el: el, w: el.offsetWidth, h: el.offsetHeight };
  }

  // 候補位置：点からの方向 × 距離。先頭ほど優先（真上＝吹き出しらしい形）
    var DISTS = [16, 32, 52, 76, 104, 136];
  function anchorOf(p, r) { return { x: clamp(p.x, r.x + 4, r.x + r.w - 4), y: clamp(p.y, r.y, r.y + r.h) }; }
  function layout() {
    var its = items(), ns = its.map(function (s) { return s.id; }).join(",");
    if (ns !== sig) { labels.forEach(function (l) { l.el.remove(); }); labels = its.map(makeLabel); sig = ns; }
    if (!labels.length) { svg.innerHTML = ""; return; }
    var size = map.getSize(), pts = [];
    var all = labels; 
    all.forEach(function (l) {
      l.p = map.latLngToContainerPoint([l.s.lat, l.s.lng]); l.r = null;
      l.off = l.p.x < -2 || l.p.y < -2 || l.p.x > size.x + 2 || l.p.y > size.y + 2;
      l.el.style.display = l.off ? "none" : "";
    });
    var labelsSave = labels; labels = all.filter(function (l) { return !l.off; });
    labels.forEach(function (l) { pts.push(l.p); });
    // 選択中 → 店舗（北から）→ 駅 の順に配置し、2周目で互いを見ながら置き直す
    var order = labels.slice().sort(function (a, b) {
      var pa = a.s.id === current ? -2 : a.s.station ? 1 : 0, pb = b.s.id === current ? -2 : b.s.station ? 1 : 0;
      return pa - pb || a.p.y - b.p.y;
    });
    for (var pass = 0; pass < 3; pass++) order.forEach(function (l) { l.r = place(l, size, pts); });
    var lines = "", dots = "";
    labels.forEach(function (l) {
      l.el.style.transform = "translate(" + Math.round(l.r.x) + "px," + Math.round(l.r.y) + "px)";
      var c = anchorOf(l.p, l.r), ls = l.s.station ? ' style="stroke:#141414;stroke-width:1"' : "";
      lines += '<line x1="' + l.p.x.toFixed(1) + '" y1="' + l.p.y.toFixed(1) + '" x2="' + c.x.toFixed(1) + '" y2="' + c.y.toFixed(1) + '"' + ls + "/>";
      dots += l.s.station
        ? '<rect x="' + (l.p.x - 4).toFixed(1) + '" y="' + (l.p.y - 4).toFixed(1) + '" width="8" height="8" fill="#141414"/>'
        : '<circle cx="' + l.p.x.toFixed(1) + '" cy="' + l.p.y.toFixed(1) + '" r="5.5"' + (l.s.id === current ? ' class="sel"' : "") + "/>";
    });
    svg.innerHTML = lines + dots;
    labels = labelsSave;
  }
  function place(l, size, pts) {
    var best = l.r, bestCost = best ? cost(l, best, size, pts) : Infinity, n = 0;
    for (var di = 0; di < DISTS.length; di++) {
      var g = DISTS[di];
      // 横位置：中央・点から右へ・点から左へ・点の右側・点の左側
      var xs = [-l.w / 2, -14, -l.w + 14, g * 0.7, -l.w - g * 0.7];
      for (var v = 0; v < 3; v++) {
        var y = v === 0 ? l.p.y - l.h - g : v === 1 ? l.p.y + g : l.p.y - l.h / 2;
        for (var k = 0; k < xs.length; k++) {
          if (v === 2 && k < 3) continue; // 真横は左右のみ
          var r = { x: l.p.x + xs[k], y: y, w: l.w, h: l.h };
          var c = cost(l, r, size, pts) + (v * 3 + k) * 3;
          if (c < bestCost) { bestCost = c; best = r; }
          n++;
        }
      }
    }
    return best;
  }
  function cost(l, r, size, pts) {
    var a = anchorOf(l.p, r), c = Math.hypot(a.x - l.p.x, a.y - l.p.y) * 2.2;
    for (var i = 0; i < labels.length; i++) {
      var o = labels[i]; if (o === l) continue;
      if (o.r) {
        c += overlap(r, o.r, 4) * 60;
        var oa = anchorOf(o.p, o.r);
        if (segBox(o.p, oa, r)) c += 900;               // 自分の札が他の線をふさぐ
        if (segBox(l.p, a, o.r)) c += 900;              // 自分の線が他の札を横切る
        if (cross(l.p, a, o.p, oa)) c += 500;           // 線どうしの交差
      }
      if (inside(o.p, r, 8)) c += 4000;                 // 他の店の位置を隠す
      if (segNear(l.p, a, o.p, 9)) c += 2500;           // 線が他の店の点をかすめる
    }
    var vis = { x: 4, y: 4, w: size.x - 8, h: size.y - 26 }, out = r.w * r.h - overlap(r, vis, 0);
    if (out > 0) c += 600 + out * 60;
    if (r.x + r.w > size.x - 58 && r.y + r.h > size.y - 140) c += 800; // 右下のボタン付近
    c += overlap(r, { x: 0, y: 0, w: 62, h: 112 }, 0) * 30;            // 左上のズームボタン
    return c;
  }
  function cross(p1, p2, p3, p4) {
    function o(a, b, c) { return Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)); }
    return o(p1, p2, p3) !== o(p1, p2, p4) && o(p3, p4, p1) !== o(p3, p4, p2);
  }
  function segNear(p, q, o, d) {
    var vx = q.x - p.x, vy = q.y - p.y, L2 = vx * vx + vy * vy; if (!L2) return false;
    var t = clamp(((o.x - p.x) * vx + (o.y - p.y) * vy) / L2, 0, 1);
    return Math.hypot(p.x + vx * t - o.x, p.y + vy * t - o.y) < d;
  }
  function segBox(p, q, r) {
    var steps = 8; for (var i = 1; i < steps; i++) { var t = i / steps, x = p.x + (q.x - p.x) * t, y = p.y + (q.y - p.y) * t; if (x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h) return true; } return false;
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function overlap(a, b, pad) {
    var x = Math.min(a.x + a.w + pad, b.x + b.w + pad) - Math.max(a.x - pad, b.x - pad);
    var y = Math.min(a.y + a.h + pad, b.y + b.h + pad) - Math.max(a.y - pad, b.y - pad);
    return x > 0 && y > 0 ? x * y : 0;
  }
  function inside(p, r, pad) { return p.x > r.x - pad && p.x < r.x + r.w + pad && p.y > r.y - pad && p.y < r.y + r.h + pad; }

  var raf = 0;
  function schedule() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; layout(); }); }
  map.on("move resize viewreset zoomend", schedule);
  map.on("zoomstart", function () { layer.classList.add("hide"); });
  map.on("zoomend", function () { layer.classList.remove("hide"); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { buildLabels(); });
  return { build: buildLabels, layout: layout, each: function (f) { labels.forEach(f); } };
  }
  var LM = [];
  function buildAll() { LM.forEach(function (m) { m.build(); }); }
  function layoutAll() { LM.forEach(function (m) { m.layout(); }); }
  function eachLabel(f) { LM.forEach(function (m) { m.each(f); }); }

  /* ---------- 絞り込み ---------- */
  var filter = { q: "", genre: "all" };
  function match(s) {
    if (filter.genre === "fav" && !isFav(s.id)) return false;
    if (filter.genre !== "all" && filter.genre !== "fav" && s.genre !== filter.genre) return false;
    if (filter.q) {
      var hay = (s.name + " " + (s.officialName || "") + " " + (s.genreDetail || "") + " " + genreOf(s)).toLowerCase();
      var q = filter.q.toLowerCase().replace(/\s+/g, "");
      if (hay.replace(/\s+/g, "").indexOf(q) < 0) return false;
    }
    return true;
  }
  function visibleMain() { return mainShops.filter(match); }

  function renderChips() {
    var used = {}; shops.forEach(function (s) { if (s.genre) used[s.genre] = 1; });
    var html = chip("all", "すべて");
    Object.keys(G).forEach(function (k) { if (used[k]) html += chip(k, '<span aria-hidden="true">' + G[k].flag + "</span>" + esc(G[k].label)); });
    html += chip("fav", "♡ お気に入り");
    $("chips").innerHTML = html;
    function chip(k, label) { return '<button type="button" class="chip" data-g="' + k + '" aria-pressed="' + (filter.genre === k) + '">' + label + "</button>"; }
  }
  $("chips").addEventListener("click", function (e) {
    var b = e.target.closest(".chip"); if (!b) return;
    filter.genre = b.getAttribute("data-g"); renderChips(); renderLists(); buildAll();
  });
  var qt;
  $("q").addEventListener("input", function (e) { clearTimeout(qt); qt = setTimeout(function () { filter.q = e.target.value.trim(); renderLists(); buildAll(); }, 120); });

  function city(a) { var m = /^(?:東京都|北海道|(?:京都|大阪)府|.{2,3}県)(.+?市(?:.+?区)?|.+?[町村])/.exec(a || ""); return m ? m[1] : ""; }
  function card(s) {
    var f = flagOf(s);
    return '<li class="card" data-id="' + esc(s.id) + '">' +
      '<a class="card-main" href="#' + esc(s.id) + '" data-open="' + esc(s.id) + '">' +
      '<span class="flag' + (f ? "" : " none") + '" aria-hidden="true">' + (f ? esc(f) : "ひ") + "</span>" +
      '<span class="t"><span class="n">' + esc(s.name) + '</span><span class="s">' + esc(s.genreDetail || genreOf(s)) + "</span>" +
      (s.area !== MAIN ? '<span class="s">' + esc(city(s.address)) + "</span>" : "") +
      "</span></a>" +
      '<button type="button" class="fav" data-fav="' + esc(s.id) + '" aria-pressed="' + isFav(s.id) + '" aria-label="' + esc(s.name) + 'をお気に入りに' + (isFav(s.id) ? "保存済み" : "保存") + '"><svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg></button></li>';
  }
  function renderLists() {
    var m = mainShops.filter(match), o = shops.filter(function (s) { return s.area !== MAIN && match(s); });
    $("listMain").innerHTML = m.map(card).join("");
    $("listOther").innerHTML = o.map(card).join("");
    $("listMain").closest(".list-sec").hidden = !m.length;
    $("listOther").closest(".list-sec").hidden = !o.length;
    $("empty").hidden = !!(m.length || o.length);
  }
  document.addEventListener("click", function (e) {
    var f = e.target.closest("[data-fav]"); if (f) { e.preventDefault(); toggleFav(f.getAttribute("data-fav")); return; }
    var o = e.target.closest("[data-open]"); if (o) { e.preventDefault(); openShop(o.getAttribute("data-open")); }
  });
  document.addEventListener("mouseover", function (e) { var c = e.target.closest && e.target.closest(".card"); if (c) hl(c.getAttribute("data-id"), true); });
  document.addEventListener("mouseout", function (e) { var c = e.target.closest && e.target.closest(".card"); if (c) hl(c.getAttribute("data-id"), false); });
  function hl(id, on) {
    eachLabel(function (l) { if (l.s.id === id) l.el.classList.toggle("sel", on || id === current); });
    var c = document.querySelector('.card[data-id="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]'); if (c) c.classList.toggle("hl", on);
  }

  /* ---------- 詳細 ---------- */
  var current = null, mini = null, lastFocus = null;
  function openShop(id, fromHash) {
    var s = byId[id]; if (!s) return;
    current = id; lastFocus = document.activeElement;
    if (s.area === MAIN) {
      var target = L.latLng(s.lat, s.lng);
      if (!map.getBounds().pad(-0.15).contains(target)) map.panTo(target, { animate: true });
    }
    eachLabel(function (l) { l.el.classList.toggle("sel", l.s.id === id); }); layoutAll();
    renderDetail(s);
    var sh = $("sheet"); sh.hidden = false; document.body.style.overflow = "hidden";
    sh.querySelector(".sheet-panel").scrollTop = 0; sh.querySelector(".sheet-panel").focus({ preventScroll: true });
    if (!fromHash && location.hash !== "#" + id) history.pushState(null, "", "#" + id);
    document.title = s.name + "（" + (genreOf(s) || "飲食店") + "）｜ひいきの店";
  }
  function closeShop(fromHash) {
    var sh = $("sheet"); if (sh.hidden) return;
    sh.hidden = true; document.body.style.overflow = "";
    if (mini) { mini.remove(); mini = null; }
    current = null; eachLabel(function (l) { l.el.classList.remove("sel"); }); layoutAll();
    document.title = "ひいきの店 ｜ 江坂で通いたいお店";
    if (!fromHash && location.hash) history.pushState(null, "", location.pathname + location.search);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  $("sheet").addEventListener("click", function (e) { if (e.target.closest("[data-close]")) closeShop(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeShop(); });
  window.addEventListener("hashchange", route);
  window.addEventListener("popstate", route);
  function route() { if (route.busy) return; route.busy = true; setTimeout(function () { route.busy = false; }, 0); var id = decodeURIComponent(location.hash.slice(1)); if (byId[id]) openShop(id, true); else closeShop(true); }

  function row(label, val) { return val ? "<dt>" + label + "</dt><dd>" + val + "</dd>" : ""; }
  function link(u, text) { u = safeUrl(u); return u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(text || u.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")) + "</a>" : ""; }
  function renderDetail(s) {
    var f = flagOf(s), photos = (s.photos || []).filter(function (p) { return p && p.src; });
    var hero = photos.length
      ? '<div class="gallery" aria-label="料理写真">' + photos.map(function (p) { return '<figure><img src="' + esc(p.src) + '" alt="' + esc(p.alt || s.name + "の料理") + '" loading="lazy" decoding="async">' + (p.credit ? "<figcaption>" + esc(p.credit) + "</figcaption>" : "") + "</figure>"; }).join("") + "</div>"
      : '<div class="hero" aria-hidden="true"><div class="hero-in">' + (f ? '<span class="hf">' + esc(f) + "</span>" : "") + '<span class="hn">' + esc(s.name) + "</span></div></div>";
    var sns = (s.sns || []).map(function (x) { return link(x.url, x.label); }).filter(Boolean).join("　");
    var url = shareUrl(s), text = s.name + "（" + (genreOf(s) || "飲食店") + "）｜ひいきの店";
    var tel = s.tel ? '<a href="tel:' + esc(s.tel.replace(/[^\d+]/g, "")) + '">' + esc(s.tel) + "</a>" : "";
    var html = hero + '<div class="d-body">' +
      '<div class="d-genre">' + (f ? '<span aria-hidden="true">' + esc(f) + "</span>" : "") + "<span>" + esc(s.genreDetail || genreOf(s)) + "</span></div>" +
      '<h2 class="d-name" id="d-name">' + esc(s.name) + "</h2>" +
      (s.officialName && s.officialName !== s.name ? '<p class="d-official">' + esc(s.officialName) + "</p>" : "") +
      (s.recommend ? '<div class="d-rec"><h3>おすすめポイント</h3>' + esc(s.recommend) + "</div>" : "") +
      '<div class="actions">' +
      '<a class="act primary" href="' + esc(gmapUrl(s)) + '" target="_blank" rel="noopener"><svg viewBox="0 0 24 24"><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></svg>Googleマップ</a>' +
      (safeUrl(s.reserve) ? '<a class="act" href="' + esc(s.reserve) + '" target="_blank" rel="noopener">予約ページ</a>' : "") +
      '<button type="button" class="act" data-fav="' + esc(s.id) + '" aria-pressed="' + isFav(s.id) + '">' + (isFav(s.id) ? "♥ 保存済み" : "♡ お気に入り") + "</button>" +
      "</div>" +
      '<dl class="info">' +
      row("料理", esc(genreOf(s))) +
      row("所在地", esc(s.address)) +
      row("営業時間", esc(s.hours)) +
      row("定休日", esc(s.holiday)) +
      row("電話", tel) +
      row("予算の目安", esc(s.budget)) +
      row("公式サイト", link(s.website)) +
      row("公式SNS", sns) +
      "</dl>" +
      '<div class="minimap" id="minimap" role="img" aria-label="' + esc(s.name) + 'の位置"></div>' +
      '<p class="d-sec">このお店を共有</p><div class="share">' +
      '<button type="button" id="btnShare">共有・リンクをコピー</button>' +
      '<a href="https://social-plugins.line.me/lineit/share?url=' + encodeURIComponent(url) + '" target="_blank" rel="noopener">LINE</a>' +
      '<a href="https://x.com/intent/post?url=' + encodeURIComponent(url) + "&text=" + encodeURIComponent(text) + '" target="_blank" rel="noopener">X</a>' +
      '<a href="https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url) + '" target="_blank" rel="noopener">Facebook</a>' +
      "</div>" +
      '<p class="d-meta">' + (s.checked ? "情報確認日：" + esc(s.checked) + "。" : "") + "最新の営業情報は店舗にご確認ください。</p>" +
      "</div>";
    $("detail").innerHTML = html;
    $("btnShare").addEventListener("click", function () { share(url, text); });
    if (mini) { mini.remove(); mini = null; }
    var token = renderDetail.n = (renderDetail.n || 0) + 1;
    setTimeout(function () {
      if (token !== renderDetail.n || !$("minimap")) return;
      if (mini) { mini.remove(); mini = null; }
      mini = L.map("minimap", { zoomControl: false, attributionControl: true, dragging: !L.Browser.mobile, scrollWheelZoom: false, tap: false }).setView([s.lat, s.lng], 16);
      mini.attributionControl.setPrefix(false);
      addBaseMap(mini);
      L.marker([s.lat, s.lng], { icon: L.divIcon({ className: "", html: '<div class="pin"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }), keyboard: false }).addTo(mini);
    }, 30);
  }
  function shareUrl(s) {
    var base = (D.site.url && !/example\.com/.test(D.site.url)) ? D.site.url.replace(/\/$/, "") : location.origin + location.pathname.replace(/index\.html$/, "").replace(/\/$/, "");
    return base + "/shops/" + s.id + "/";
  }
  function share(url, text) {
    if (navigator.share) { navigator.share({ title: text, url: url }).catch(function () {}); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function () { toast("リンクをコピーしました"); }, function () { toast(url); });
    else toast(url);
  }

  /* ---------- 現在地（ボタンを押したときだけ） ---------- */
  var you = null;
  $("btnLocate").addEventListener("click", function () {
    var b = this;
    if (!navigator.geolocation) { toast("この端末では現在地を取得できません"); return; }
    b.classList.add("on");
    navigator.geolocation.getCurrentPosition(function (pos) {
      var ll = [pos.coords.latitude, pos.coords.longitude];
      if (you) you.remove();
      you = L.layerGroup([
        L.circle(ll, { radius: Math.min(pos.coords.accuracy, 400), color: "#2f6fde", weight: 1, fillOpacity: .08 }),
        L.marker(ll, { icon: L.divIcon({ className: "", html: '<div class="you"></div>', iconSize: [16, 16], iconAnchor: [8, 8] }), keyboard: false })
      ]).addTo(map);
      var b2 = homeBounds().extend(ll);
      if (homeBounds().pad(2).contains(ll)) map.fitBounds(b2, { padding: [48, 48], maxZoom: 17 });
      else { map.setView(ll, 15); toast("江坂から離れた場所にいます"); }
    }, function () { b.classList.remove("on"); toast("現在地を取得できませんでした"); }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
  });
  $("btnReset").addEventListener("click", function () { fitHome(true); });

  /* ---------- 大阪府の地図（掲載店すべて・近い店はまとめて表示） ---------- */
  var map2 = null;
  if (document.getElementById("mapWide")) {
    map2 = L.map("mapWide", { zoomControl: true, attributionControl: true, maxZoom: 19, minZoom: 8, scrollWheelZoom: false, tap: true });
    map2.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
    addBaseMap(map2);
    var fitWide = function (anim) { map2.fitBounds(L.latLngBounds(shops.map(function (s) { return [s.lat, s.lng]; })), { padding: [48, 48], maxZoom: 14, animate: !!anim }); };
    fitWide(false);
    var rw = document.getElementById("btnResetWide"); if (rw) rw.addEventListener("click", function () { fitWide(true); });
  }
  LM.push(LabelMap(map, { shops: visibleMain, station: st }));
  if (map2) LM.push(LabelMap(map2, { shops: function () { return shops.filter(match); }, cluster: true }));

  /* ---------- 起動 ---------- */
  renderChips(); renderLists(); buildAll(); route();
})();
