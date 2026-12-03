/* ひいきの店 — 背景地図
 * OpenFreeMap（OpenStreetMapのデータ。無料・APIキー不要・商用利用可）を MapLibre で描画し、
 * Leaflet の地図の下に敷く。地名は日本語表記を優先する。
 * WebGL が使えない端末では、国土地理院の標準地図に切り替える。
 */
(function () {
  "use strict";
  var STYLE = "https://tiles.openfreemap.org/styles/liberty";
  var ATTR_OFM = '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> ' +
    '<a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">© OpenMapTiles</a> ' +
    '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMapの協力者</a>';
  var ATTR_GSI = '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">地理院タイル</a>';

  function webgl() {
    try { var c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); }
    catch (e) { return false; }
  }

  // 地名・店名ラベルを日本語優先に
  function japanese(m) {
    var expr = ["coalesce", ["get", "name:ja"], ["get", "name"]];
    (m.getStyle().layers || []).forEach(function (ly) {
      if (ly.type !== "symbol" || !ly.layout || !ly.layout["text-field"]) return;
      if (JSON.stringify(ly.layout["text-field"]).indexOf("name") < 0) return;
      try { m.setLayoutProperty(ly.id, "text-field", expr); } catch (e) {}
    });
  }

  window.addBaseMap = function (map) {
    if (L.maplibreGL && window.maplibregl && webgl()) {
      var gl = L.maplibreGL({ style: STYLE, attribution: ATTR_OFM, interactive: false }).addTo(map);
      var m = gl.getMaplibreMap();
      if (m) {
        var done = false;
        var apply = function () {
          var st = m.getStyle && m.getStyle();
          if (done || !st || !st.layers || !st.layers.length) return;
          done = true; japanese(m);
        };
        m.on("styledata", apply); m.on("load", apply); apply();
      }
      return gl;
    }
    return L.tileLayer("https://cyberjapandata.gsi.go.jp/xyz/std/{z}/{x}/{y}.png", { attribution: ATTR_GSI, maxNativeZoom: 18, maxZoom: 19 }).addTo(map);
  };
})();
