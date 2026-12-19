/* ==========================================================================
   FERRAMENTAS CPP/SEDUR PARA WEBMAP QGIS2WEB (OPENLAYERS)
   1) Busca personalizada por Logradouro ou CEP (destaque em Amarelo Vivo)
   2) Captura de coordenadas por duplo clique (DD, GMS, UTM SIRGAS 2000, WKT)
   3) Medição livre de distâncias e áreas
   4) Controle de transparência independente (Base Maps e Layers)
   5) Desenho livre + Importação/Exportação KML e GeoJSON
   6) Blocos flutuantes e arrastáveis (mouse e toque)
   ========================================================================== */

(function () {
  function iniciarFerramentas() {
    if (typeof map === 'undefined' || typeof ol === 'undefined') {
      setTimeout(iniciarFerramentas, 350);
      return;
    }

    /* ----------------------------------------------------------------------
       1. ESTILOS VISUAIS (CSS INJETADO)
       ---------------------------------------------------------------------- */
    const styleEl = document.createElement('style');
    styleEl.innerHTML = `
      .olsedur-box {
        position: fixed;
        z-index: 1600;
        font-family: Arial, Helvetica, sans-serif;
        font-size: 12px;
        color: #111827;
        border-radius: 7px;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.32);
        box-sizing: border-box;
      }
      .olsedur-busca {
        top: 12px;
        left: 52px;
        width: 295px;
        max-width: calc(100vw - 115px);
        background: #f5f3ff;
        border: 2px solid #6d28d9;
        padding: 8px;
      }
      .olsedur-dock {
        bottom: 72px;
        left: 12px;
        width: 315px;
        max-width: calc(100vw - 24px);
        background: #ffffff;
        border: 2px solid #374151;
        padding: 8px;
      }
      .olsedur-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-weight: bold;
        font-size: 12px;
        margin: -8px -8px 8px -8px;
        padding: 6px 8px;
        border-radius: 5px 5px 0 0;
        cursor: grab;
        user-select: none;
        touch-action: none;
      }
      .olsedur-header:active {
        cursor: grabbing;
      }
      .olsedur-busca .olsedur-header {
        background: #ddd6fe;
        color: #2e1065;
        border-bottom: 1px solid #c4b5fd;
      }
      .olsedur-dock .olsedur-header {
        background: #e5e7eb;
        color: #111827;
        border-bottom: 1px solid #d1d5db;
      }
      .olsedur-toggle {
        background: #ffffff;
        color: #111827;
        border: 1px solid #9ca3af;
        border-radius: 4px;
        padding: 1px 7px;
        font-size: 11px;
        font-weight: bold;
        cursor: pointer;
      }
      .olsedur-toggle:hover { background: #f3f4f6; }
      .olsedur-collapsed .olsedur-body { display: none; }
      .olsedur-row { display: flex; gap: 5px; align-items: center; }
      .olsedur-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; margin-top: 6px; }
      .olsedur-grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 4px; margin-top: 6px; }
      .olsedur-input, .olsedur-select {
        width: 100%;
        padding: 6px 8px;
        font-size: 12px;
        color: #111827;
        background: #ffffff;
        border: 1px solid #8b5cf6;
        border-radius: 4px;
        outline: none;
        box-sizing: border-box;
      }
      .olsedur-select { border-color: #2563eb; margin-top: 4px; }
      .olsedur-btn {
        padding: 5px 7px;
        font-size: 11px;
        font-weight: bold;
        border-radius: 4px;
        border: 1px solid #9ca3af;
        background: #f3f4f6;
        color: #111827;
        cursor: pointer;
        text-decoration: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
      }
      .olsedur-btn:hover { filter: brightness(0.95); }
      .olsedur-btn-violet { background: #ede9fe; border-color: #7c3aed; color: #3b0764; }
      .olsedur-btn-green { background: #d1fae5; border-color: #059669; color: #064e3b; }
      .olsedur-btn-orange { background: #ffedd5; border-color: #ea580c; color: #7c2d12; }
      .olsedur-btn-yellow { background: #fef3c7; border-color: #d97706; color: #78350f; }
      .olsedur-btn-blue { background: #dbeafe; border-color: #2563eb; color: #1e3a8a; }
      .olsedur-btn-red { background: #fee2e2; border-color: #dc2626; color: #7f1d1d; }
      .olsedur-btn-active { box-shadow: inset 0 0 0 2px #111827; }

      .olsedur-tabs {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 4px;
        margin-bottom: 8px;
      }
      .olsedur-tab {
        padding: 5px 3px;
        font-size: 10.5px;
        font-weight: bold;
        border-radius: 4px;
        border: 1px solid #cbd5e1;
        background: #f8fafc;
        color: #1f2937;
        cursor: pointer;
        text-align: center;
      }
      .olsedur-tab[data-tab="coord"].active { background: #bbf7d0; border-color: #059669; color: #064e3b; }
      .olsedur-tab[data-tab="medir"].active { background: #fed7aa; border-color: #ea580c; color: #7c2d12; }
      .olsedur-tab[data-tab="opac"].active { background: #bfdbfe; border-color: #2563eb; color: #1e3a8a; }
      .olsedur-tab[data-tab="geo"].active { background: #ddd6fe; border-color: #7c3aed; color: #3b0764; }

      .olsedur-pane { display: none; padding: 6px; border-radius: 5px; }
      .olsedur-pane.active { display: block; }
      .olsedur-pane-coord { background: #ecfdf5; border: 1px solid #6ee7b7; }
      .olsedur-pane-medir { background: #fff7ed; border: 1px solid #fdba74; }
      .olsedur-pane-opac { background: #eff6ff; border: 1px solid #93c5fd; }
      .olsedur-pane-geo { background: #f5f3ff; border: 1px solid #c4b5fd; }

      .olsedur-results {
        margin-top: 6px;
        max-height: 200px;
        overflow-y: auto;
        border: 1px solid #c4b5fd;
        border-radius: 4px;
        background: #ffffff;
        display: none;
      }
      .olsedur-result-item {
        padding: 6px 8px;
        border-bottom: 1px solid #f3f4f6;
        cursor: pointer;
        line-height: 1.3;
      }
      .olsedur-result-item:hover { background: #ede9fe; }
      .olsedur-result-title { font-weight: bold; color: #1e1b4b; }
      .olsedur-result-meta { font-size: 11px; color: #4b5563; margin-top: 2px; }
      .olsedur-badge {
        display: inline-block;
        background: #ffedd5;
        color: #7c2d12;
        border: 1px solid #ea580c;
        border-radius: 3px;
        padding: 0 4px;
        font-weight: bold;
        font-size: 10px;
        margin-right: 4px;
      }
      .olsedur-status {
        margin-top: 6px;
        font-size: 11px;
        color: #1f2937;
        background: #ffffff;
        border-left: 3px solid #6d28d9;
        padding: 4px 6px;
        border-radius: 3px;
      }
      .olsedur-slider-group { margin-bottom: 8px; }
      .olsedur-slider-label {
        display: flex;
        justify-content: space-between;
        font-weight: bold;
        font-size: 11px;
        color: #1e3a8a;
        margin-bottom: 2px;
      }
      .olsedur-slider { width: 100%; cursor: pointer; accent-color: #2563eb; }

      .olsedur-popup {
        background: #ffffff;
        border: 2px solid #059669;
        border-radius: 6px;
        padding: 8px;
        min-width: 255px;
        max-width: 320px;
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35);
        font-family: Arial, Helvetica, sans-serif;
        font-size: 11.5px;
        color: #111827;
        position: relative;
      }
      .olsedur-popup-close {
        position: absolute;
        top: 5px;
        right: 6px;
        border: none;
        background: #fee2e2;
        color: #7f1d1d;
        font-weight: bold;
        border-radius: 3px;
        cursor: pointer;
        padding: 1px 6px;
      }
      .olsedur-coord-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 6px;
        padding: 4px 0;
        border-bottom: 1px solid #e5e7eb;
      }
      .olsedur-coord-val {
        font-family: Consolas, Monaco, monospace;
        font-size: 10.8px;
        word-break: break-all;
      }
      .olsedur-measure-tag {
        background: #fff7ed;
        color: #7c2d12;
        border: 1.5px solid #ea580c;
        border-radius: 4px;
        padding: 2px 6px;
        font-family: Arial, sans-serif;
        font-size: 11px;
        font-weight: bold;
        white-space: nowrap;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25);
      }
    `;
    document.head.appendChild(styleEl);

    /* ----------------------------------------------------------------------
       2. UTILITÁRIOS GERAIS, ARRASTE FLUTUANTE E CONVERSORES GEODÉSICOS
       ---------------------------------------------------------------------- */
    const mapProj = map.getView().getProjection();
    let maiorZIndex = 1605;

    function normalizar(str) {
      if (str === null || str === undefined) return '';
      return String(str).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    }

    function apenasDigitos(str) {
      return String(str || '').replace(/\D/g, '');
    }

    function escaparHtml(str) {
      return String(str || '')
        .replace(/&/g, '&amp;').replace(/</g, '&lt;')
        .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function copiarTexto(texto, btn) {
      function ok() {
        if (!btn) return;
        const orig = btn.innerHTML;
        btn.innerHTML = 'Copiado!';
        setTimeout(function () { btn.innerHTML = orig; }, 1200);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(texto).then(ok).catch(function () { fallbackCopy(texto, ok); });
      } else {
        fallbackCopy(texto, ok);
      }
    }

    function fallbackCopy(texto, cb) {
      const ta = document.createElement('textarea');
      ta.value = texto;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); if (cb) cb(); } catch (e) {}
      document.body.removeChild(ta);
    }

    function baixarArquivo(conteudo, nome, mime) {
      const blob = new Blob([conteudo], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = nome;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }

    function bloquearEventosMapa(el) {
      ['mousedown', 'dblclick', 'wheel', 'touchstart'].forEach(function (ev) {
        el.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true });
      });
    }

    function tornarArrastavel(painel, alca) {
      let arrastando = false;
      let offsetX = 0;
      let offsetY = 0;

      function trazerParaFrente() {
        maiorZIndex += 1;
        painel.style.zIndex = maiorZIndex;
      }

      painel.addEventListener('mousedown', trazerParaFrente);
      painel.addEventListener('touchstart', trazerParaFrente, { passive: true });

      function iniciar(e) {
        if (e.target.closest('.olsedur-toggle')) return;
        const ponto = e.touches ? e.touches[0] : e;
        const rect = painel.getBoundingClientRect();

        painel.style.left = rect.left + 'px';
        painel.style.top = rect.top + 'px';
        painel.style.bottom = 'auto';
        painel.style.right = 'auto';

        offsetX = ponto.clientX - rect.left;
        offsetY = ponto.clientY - rect.top;
        arrastando = true;
        trazerParaFrente();
        e.preventDefault();
      }

      function mover(e) {
        if (!arrastando) return;
        const ponto = e.touches ? e.touches[0] : e;
        const largura = painel.offsetWidth;
        const altura = painel.offsetHeight;

        let novoX = ponto.clientX - offsetX;
        let novoY = ponto.clientY - offsetY;

        const maxX = Math.max(0, window.innerWidth - largura);
        const maxY = Math.max(0, window.innerHeight - altura);
        novoX = Math.min(Math.max(0, novoX), maxX);
        novoY = Math.min(Math.max(0, novoY), maxY);

        painel.style.left = novoX + 'px';
        painel.style.top = novoY + 'px';
      }

      function finalizar() {
        arrastando = false;
      }

      alca.addEventListener('mousedown', iniciar);
      document.addEventListener('mousemove', mover);
      document.addEventListener('mouseup', finalizar);

      alca.addEventListener('touchstart', iniciar, { passive: false });
      document.addEventListener('touchmove', mover, { passive: false });
      document.addEventListener('touchend', finalizar);
    }

    function decimalParaGMS(valor, ehLat) {
      const h = ehLat ? (valor >= 0 ? 'N' : 'S') : (valor >= 0 ? 'E' : 'W');
      const abs = Math.abs(valor);
      const g = Math.floor(abs);
      const mF = (abs - g) * 60;
      const m = Math.floor(mF);
      const s = (mF - m) * 60;
      return g + '° ' + String(m).padStart(2, '0') + "' " + s.toFixed(2).replace('.', ',') + '" ' + h;
    }

    function latLonParaUTM(lat, lon) {
      const a = 6378137.0;
      const f = 1 / 298.257222101;
      const k0 = 0.9996;
      const e2 = 2 * f - f * f;
      const ep2 = e2 / (1 - e2);
      const fuso = Math.floor((lon + 180) / 6) + 1;
      const lon0 = (fuso - 1) * 6 - 180 + 3;
      const latRad = lat * Math.PI / 180;
      const lonRad = lon * Math.PI / 180;
      const lon0Rad = lon0 * Math.PI / 180;
      const sinL = Math.sin(latRad), cosL = Math.cos(latRad), tanL = Math.tan(latRad);
      const N = a / Math.sqrt(1 - e2 * sinL * sinL);
      const T = tanL * tanL;
      const C = ep2 * cosL * cosL;
      const A = cosL * (lonRad - lon0Rad);
      const M = a * (
        (1 - e2 / 4 - 3 * e2 * e2 / 64 - 5 * e2 * e2 * e2 / 256) * latRad -
        (3 * e2 / 8 + 3 * e2 * e2 / 32 + 45 * e2 * e2 * e2 / 1024) * Math.sin(2 * latRad) +
        (15 * e2 * e2 / 256 + 45 * e2 * e2 * e2 / 1024) * Math.sin(4 * latRad) -
        (35 * e2 * e2 * e2 / 3072) * Math.sin(6 * latRad)
      );
      const easting = k0 * N * (
        A + (1 - T + C) * Math.pow(A, 3) / 6 +
        (5 - 18 * T + T * T + 72 * C - 58 * ep2) * Math.pow(A, 5) / 120
      ) + 500000.0;
      let northing = k0 * (
        M + N * tanL * (
          A * A / 2 + (5 - T + 9 * C + 4 * C * C) * Math.pow(A, 4) / 24 +
          (61 - 58 * T + T * T + 600 * C - 330 * ep2) * Math.pow(A, 6) / 720
        )
      );
      const hemi = lat < 0 ? 'S' : 'N';
      if (lat < 0) northing += 10000000.0;
      const epsg = (hemi === 'S' && fuso >= 18 && fuso <= 25) ? 'EPSG:' + (31960 + fuso) : '';
      return { easting: easting, northing: northing, fuso: fuso + hemi, epsg: epsg };
    }

    function calcularComprimentoGeodesico(geom) {
      if (ol.sphere && typeof ol.sphere.getLength === 'function') {
        return ol.sphere.getLength(geom, { projection: mapProj });
      }
      return geom.getLength ? geom.getLength() : 0;
    }

    function calcularAreaGeodesica(geom) {
      if (ol.sphere && typeof ol.sphere.getArea === 'function') {
        return ol.sphere.getArea(geom, { projection: mapProj });
      }
      return geom.getArea ? geom.getArea() : 0;
    }

    function formatarDistancia(m) {
      if (m >= 1000) return (m / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 3 }) + ' km (' + m.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' m)';
      return m.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' m';
    }

    function formatarArea(m2) {
      const ha = m2 / 10000;
      return m2.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' m² (' + ha.toLocaleString('pt-BR', { maximumFractionDigits: 4 }) + ' ha)';
    }

    /* ----------------------------------------------------------------------
       3. CAMADAS INTERNAS DAS FERRAMENTAS
       ---------------------------------------------------------------------- */
    const srcDestaque = new ol.source.Vector();
    const lyrDestaque = new ol.layer.Vector({
      source: srcDestaque,
      zIndex: 920,
      style: [
        new ol.style.Style({
          stroke: new ol.style.Stroke({ color: 'rgba(17, 24, 39, 0.85)', width: 9 })
        }),
        new ol.style.Style({
          stroke: new ol.style.Stroke({ color: '#facc15', width: 6 }),
          fill: new ol.style.Fill({ color: 'rgba(250, 204, 21, 0.30)' }),
          image: new ol.style.Circle({
            radius: 8,
            fill: new ol.style.Fill({ color: '#facc15' }),
            stroke: new ol.style.Stroke({ color: '#111827', width: 2 })
          })
        })
      ]
    });
    lyrDestaque.set('isSedurTool', true);

    const srcCoord = new ol.source.Vector();
    const lyrCoord = new ol.layer.Vector({
      source: srcCoord,
      zIndex: 940,
      style: new ol.style.Style({
        image: new ol.style.Circle({
          radius: 8,
          fill: new ol.style.Fill({ color: '#ea580c' }),
          stroke: new ol.style.Stroke({ color: '#ffffff', width: 2.5 })
        })
      })
    });
    lyrCoord.set('isSedurTool', true);

    const srcMedir = new ol.source.Vector();
    const lyrMedir = new ol.layer.Vector({
      source: srcMedir,
      zIndex: 930,
      style: new ol.style.Style({
        fill: new ol.style.Fill({ color: 'rgba(234, 88, 12, 0.22)' }),
        stroke: new ol.style.Stroke({ color: '#ea580c', width: 3, lineDash: [8, 5] }),
        image: new ol.style.Circle({
          radius: 5,
          fill: new ol.style.Fill({ color: '#facc15' }),
          stroke: new ol.style.Stroke({ color: '#ea580c', width: 2 })
        })
      })
    });
    lyrMedir.set('isSedurTool', true);

    const srcUsuario = new ol.source.Vector();
    const lyrUsuario = new ol.layer.Vector({
      source: srcUsuario,
      zIndex: 910,
      style: new ol.style.Style({
        fill: new ol.style.Fill({ color: 'rgba(124, 58, 237, 0.28)' }),
        stroke: new ol.style.Stroke({ color: '#6d28d9', width: 3 }),
        image: new ol.style.Circle({
          radius: 7,
          fill: new ol.style.Fill({ color: '#7c3aed' }),
          stroke: new ol.style.Stroke({ color: '#ffffff', width: 2 })
        })
      })
    });
    lyrUsuario.set('isSedurTool', true);

    map.addLayer(lyrUsuario);
    map.addLayer(lyrDestaque);
    map.addLayer(lyrMedir);
    map.addLayer(lyrCoord);

    /* Overlay popup compartilhado (Busca e Coordenadas) */
    const popupEl = document.createElement('div');
    popupEl.className = 'olsedur-popup';
    popupEl.style.display = 'none';
    bloquearEventosMapa(popupEl);

    const popupOverlay = new ol.Overlay({
      element: popupEl,
      positioning: 'bottom-center',
      offset: [0, -12],
      stopEvent: true
    });
    map.addOverlay(popupOverlay);

    function fecharPopup() {
      popupEl.style.display = 'none';
      popupOverlay.setPosition(undefined);
    }

    function abrirPopup(coord, conteudoNode, corBorda) {
      popupEl.innerHTML = '';
      popupEl.style.borderColor = corBorda || '#059669';
      const btnClose = document.createElement('button');
      btnClose.type = 'button';
      btnClose.className = 'olsedur-popup-close';
      btnClose.textContent = '×';
      btnClose.addEventListener('click', fecharPopup);
      popupEl.appendChild(btnClose);
      popupEl.appendChild(conteudoNode);
      popupEl.style.display = 'block';
      popupOverlay.setPosition(coord);
    }

    /* ----------------------------------------------------------------------
       4. DESCOBERTA AUTOMÁTICA DE BASE MAPS, LAYERS E CAMADA DE LOGRADOUROS
       ---------------------------------------------------------------------- */
    function limparTitulo(str) {
      return String(str || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    }

    function listarCamadasDoMapa() {
      const baseMaps = [];
      const overlays = [];

      function percorrer(collection, herdadoBase) {
        collection.forEach(function (lyr) {
          if (!lyr || lyr.get('isSedurTool')) return;
          if (lyr instanceof ol.layer.Group) {
            const grpTitle = normalizar(limparTitulo(lyr.get('title')));
            const ehGrupoBase = herdadoBase || lyr.get('type') === 'base' || grpTitle.indexOf('base') !== -1;
            percorrer(lyr.getLayers(), ehGrupoBase);
            return;
          }
          const tituloRaw = lyr.get('popuplayertitle') || lyr.get('title') || '';
          const titulo = limparTitulo(tituloRaw);
          const tituloNorm = normalizar(titulo);
          const ehBase = herdadoBase ||
            lyr.get('type') === 'base' ||
            (lyr instanceof ol.layer.Tile && (
              /osm|google|esri|waze|opentopo|satellite|imagery|topo|traffic|labels|boundaries/.test(tituloNorm)
            ));

          if (ehBase) {
            baseMaps.push({ layer: lyr, title: titulo || 'Base Map' });
          } else {
            overlays.push({ layer: lyr, title: titulo || 'Camada' });
          }
        });
      }

      percorrer(map.getLayers(), false);
      return { baseMaps: baseMaps, overlays: overlays };
    }

    function extrairCampo(props, candidatos) {
      const keys = Object.keys(props || {});
      for (let c = 0; c < candidatos.length; c++) {
        const alvo = candidatos[c];
        for (let k = 0; k < keys.length; k++) {
          const kn = normalizar(keys[k]);
          if (kn === alvo || kn.indexOf(alvo) === 0) {
            const val = props[keys[k]];
            if (val !== null && val !== undefined && String(val).trim() !== '') {
              return String(val).trim();
            }
          }
        }
      }
      return '';
    }

    let indiceLogradouros = [];

    function construirIndiceLogradouros() {
      indiceLogradouros = [];
      const { overlays } = listarCamadasDoMapa();

      const candidatas = overlays.filter(function (o) {
        if (!(o.layer instanceof ol.layer.Vector)) return false;
        const t = normalizar(o.title);
        return t.indexOf('logradour') !== -1 || t.indexOf('enderec') !== -1 || t.indexOf('cep') !== -1;
      });

      const fontes = candidatas.length > 0
        ? candidatas
        : overlays.filter(function (o) { return o.layer instanceof ol.layer.Vector; });

      fontes.forEach(function (entry) {
        const src = entry.layer.getSource();
        if (!src || typeof src.getFeatures !== 'function') return;
        const feats = src.getFeatures();
        for (let i = 0; i < feats.length; i++) {
          const f = feats[i];
          const props = f.getProperties();
          const nome = extrairCampo(props, ['logradour', 'logradouro', 'nm_log', 'via', 'rua']);
          const cep = extrairCampo(props, ['cep']);
          const codlog = extrairCampo(props, ['codlog', 'cod_log']);
          const bairro = extrairCampo(props, ['bairro', 'nm_bairro']);
          const distrito = extrairCampo(props, ['distrito', 'nm_dist']);
          const parcelamento = extrairCampo(props, ['parcelame', 'loteamento']);

          if (!nome && !cep && !codlog) continue;

          indiceLogradouros.push({
            feature: f,
            layer: entry.layer,
            nome: nome,
            cep: cep,
            codlog: codlog,
            bairro: bairro,
            distrito: distrito,
            parcelamento: parcelamento,
            nomeNorm: normalizar(nome),
            cepDigits: apenasDigitos(cep),
            codlogNorm: normalizar(codlog)
          });
        }
      });
    }

    construirIndiceLogradouros();

    /* ----------------------------------------------------------------------
       5. PAINEL 1: BUSCA PERSONALIZADA POR LOGRADOURO OU CEP (FLUTUANTE)
       ---------------------------------------------------------------------- */
    const boxBusca = document.createElement('div');
    boxBusca.className = 'olsedur-box olsedur-busca';
    bloquearEventosMapa(boxBusca);
    boxBusca.innerHTML = `
      <div class="olsedur-header">
        <span>Buscar Logradouro ou CEP</span>
        <button type="button" class="olsedur-toggle" title="Recolher/Expandir">–</button>
      </div>
      <div class="olsedur-body">
        <div class="olsedur-row">
          <input type="text" class="olsedur-input" id="olsedur-busca-input" placeholder="Rua, CEP (42800-000) ou código...">
          <button type="button" class="olsedur-btn olsedur-btn-violet" id="olsedur-busca-limpar" title="Limpar">×</button>
        </div>
        <div class="olsedur-results" id="olsedur-busca-res"></div>
        <div class="olsedur-status" id="olsedur-busca-st" style="display:none;"></div>
      </div>
    `;
    document.body.appendChild(boxBusca);

    const buscaToggle = boxBusca.querySelector('.olsedur-toggle');
    const buscaInput = boxBusca.querySelector('#olsedur-busca-input');
    const buscaLimpar = boxBusca.querySelector('#olsedur-busca-limpar');
    const buscaRes = boxBusca.querySelector('#olsedur-busca-res');
    const buscaSt = boxBusca.querySelector('#olsedur-busca-st');

    buscaToggle.addEventListener('click', function () {
      boxBusca.classList.toggle('olsedur-collapsed');
      buscaToggle.textContent = boxBusca.classList.contains('olsedur-collapsed') ? '+' : '–';
    });

    tornarArrastavel(boxBusca, boxBusca.querySelector('.olsedur-header'));

    function focarLogradouro(item) {
      srcDestaque.clear();
      if (item.layer && !item.layer.getVisible()) {
        item.layer.setVisible(true);
      }
      const clone = item.feature.clone();
      srcDestaque.addFeature(clone);

      const geom = clone.getGeometry();
      if (geom) {
        const ext = geom.getExtent();
        map.getView().fit(ext, { maxZoom: 18, padding: [60, 60, 60, 60], duration: 450 });
        const centro = ol.extent.getCenter(ext);

        const div = document.createElement('div');
        div.innerHTML =
          '<div style="font-weight:bold;font-size:13px;color:#3b0764;margin-bottom:4px;padding-right:20px;">' + escaparHtml(item.nome || 'Logradouro sem nome') + '</div>' +
          '<div><b>CEP:</b> ' + escaparHtml(item.cep || 'Sem CEP cadastrado') + '</div>' +
          (item.codlog ? '<div><b>Cód. Logradouro:</b> ' + escaparHtml(item.codlog) + '</div>' : '') +
          (item.bairro ? '<div><b>Bairro:</b> ' + escaparHtml(item.bairro) + '</div>' : '') +
          (item.distrito ? '<div><b>Distrito:</b> ' + escaparHtml(item.distrito) + '</div>' : '') +
          (item.parcelamento ? '<div><b>Parcelamento:</b> ' + escaparHtml(item.parcelamento) + '</div>' : '');

        if (item.cep) {
          const btnCep = document.createElement('button');
          btnCep.type = 'button';
          btnCep.className = 'olsedur-btn olsedur-btn-orange';
          btnCep.style.marginTop = '6px';
          btnCep.textContent = 'Copiar CEP';
          btnCep.addEventListener('click', function () { copiarTexto(item.cep, btnCep); });
          div.appendChild(btnCep);
        }

        abrirPopup(centro, div, '#6d28d9');
      }
    }

    function executarBusca() {
      if (indiceLogradouros.length === 0) construirIndiceLogradouros();
      const bruto = buscaInput.value.trim();
      const norm = normalizar(bruto);
      const dig = apenasDigitos(bruto);

      buscaRes.innerHTML = '';
      if (norm.length < 2 && dig.length < 3) {
        buscaRes.style.display = 'none';
        buscaSt.style.display = 'none';
        return;
      }

      const ehCep = dig.length >= 3 && /^[0-9\-\.\s]+$/.test(bruto);
      const achados = [];

      for (let i = 0; i < indiceLogradouros.length; i++) {
        const it = indiceLogradouros[i];
        let score = 0;
        if (ehCep) {
          if (it.cepDigits === dig) score = 100;
          else if (it.cepDigits.indexOf(dig) === 0) score = 80;
          else if (it.cepDigits.indexOf(dig) !== -1) score = 60;
        } else {
          if (it.nomeNorm === norm) score = 100;
          else if (it.nomeNorm.indexOf(norm) === 0) score = 85;
          else if (it.nomeNorm.indexOf(norm) !== -1) score = 70;
          else if (dig.length >= 3 && it.cepDigits.indexOf(dig) !== -1) score = 65;
          else if (it.codlogNorm && it.codlogNorm.indexOf(norm) !== -1) score = 60;
        }
        if (score > 0) achados.push({ score: score, item: it });
      }

      achados.sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;
        return a.item.nome.localeCompare(b.item.nome);
      });

      const total = achados.length;
      if (total === 0) {
        buscaRes.style.display = 'none';
        buscaSt.textContent = 'Nenhum logradouro ou CEP encontrado.';
        buscaSt.style.display = 'block';
        return;
      }

      buscaSt.textContent = total > 30
        ? 'Mostrando 30 de ' + total + ' resultados. Refine a busca.'
        : total + ' resultado(s) encontrado(s).';
      buscaSt.style.display = 'block';

      const lim = Math.min(total, 30);
      for (let j = 0; j < lim; j++) {
        const it = achados[j].item;
        const row = document.createElement('div');
        row.className = 'olsedur-result-item';
        row.innerHTML =
          '<div class="olsedur-result-title">' + escaparHtml(it.nome || '(Sem nome)') + '</div>' +
          '<div class="olsedur-result-meta">' +
            (it.cep ? '<span class="olsedur-badge">' + escaparHtml(it.cep) + '</span>' : '') +
            escaparHtml([it.bairro, it.distrito].filter(Boolean).join(' • ') || 'Camaçari') +
          '</div>';
        row.addEventListener('click', function () {
          focarLogradouro(it);
          buscaRes.style.display = 'none';
        });
        buscaRes.appendChild(row);
      }
      buscaRes.style.display = 'block';
    }

    buscaInput.addEventListener('input', executarBusca);
    buscaInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        const first = buscaRes.querySelector('.olsedur-result-item');
        if (first) first.click();
      }
    });
    buscaLimpar.addEventListener('click', function () {
      buscaInput.value = '';
      buscaRes.innerHTML = '';
      buscaRes.style.display = 'none';
      buscaSt.style.display = 'none';
      srcDestaque.clear();
      fecharPopup();
    });

    /* ----------------------------------------------------------------------
       6. PAINEL 2: BARRA DE FERRAMENTAS SEDUR (FLUTUANTE COM 4 ABAS)
       ---------------------------------------------------------------------- */
    const boxDock = document.createElement('div');
    boxDock.className = 'olsedur-box olsedur-dock';
    bloquearEventosMapa(boxDock);
    boxDock.innerHTML = `
      <div class="olsedur-header">
        <span>Ferramentas Territoriais SEDUR</span>
        <button type="button" class="olsedur-toggle" title="Recolher/Expandir">–</button>
      </div>
      <div class="olsedur-body">
        <div class="olsedur-tabs">
          <button type="button" class="olsedur-tab active" data-tab="coord">Coords</button>
          <button type="button" class="olsedur-tab" data-tab="medir">Medir</button>
          <button type="button" class="olsedur-tab" data-tab="opac">Opacidade</button>
          <button type="button" class="olsedur-tab" data-tab="geo">Desenho/KML</button>
        </div>

        <!-- ABA 1: COORDENADAS POR DUPLO CLIQUE -->
        <div class="olsedur-pane olsedur-pane-coord active" id="olsedur-pane-coord">
          <div style="font-size:11px;color:#065f46;line-height:1.35;margin-bottom:6px;" id="olsedur-coord-help">
            <b>Ativo:</b> dê um <b>duplo clique</b> no mapa para capturar DD, GMS, UTM (SIRGAS 2000) e WKT.
          </div>
          <div class="olsedur-row">
            <button type="button" class="olsedur-btn olsedur-btn-green" id="olsedur-coord-toggle" style="flex:1;">Duplo clique: ON</button>
            <button type="button" class="olsedur-btn olsedur-btn-red" id="olsedur-coord-clear">Limpar pino</button>
          </div>
        </div>

        <!-- ABA 2: MEDIÇÃO LIVRE -->
        <div class="olsedur-pane olsedur-pane-medir" id="olsedur-pane-medir">
          <div style="font-size:11px;color:#7c2d12;margin-bottom:5px;">Clique nos vértices e finalize com duplo clique:</div>
          <div class="olsedur-grid-3">
            <button type="button" class="olsedur-btn olsedur-btn-orange" id="olsedur-medir-dist">Distância</button>
            <button type="button" class="olsedur-btn olsedur-btn-yellow" id="olsedur-medir-area">Área</button>
            <button type="button" class="olsedur-btn olsedur-btn-red" id="olsedur-medir-clear">Limpar</button>
          </div>
          <div class="olsedur-status" id="olsedur-medir-out" style="border-left-color:#ea580c;display:none;"></div>
        </div>

        <!-- ABA 3: TRANSPARÊNCIA INDEPENDENTE -->
        <div class="olsedur-pane olsedur-pane-opac" id="olsedur-pane-opac">
          <div class="olsedur-slider-group">
            <div class="olsedur-slider-label">
              <span>Base Maps</span>
              <span id="olsedur-val-base">100%</span>
            </div>
            <input type="range" min="0" max="100" value="100" class="olsedur-slider" id="olsedur-rng-base">
          </div>
          <div class="olsedur-slider-group" style="margin-bottom:4px;">
            <div class="olsedur-slider-label">
              <span>Camadas (Layers)</span>
              <span id="olsedur-val-layer">100%</span>
            </div>
            <input type="range" min="0" max="100" value="100" class="olsedur-slider" id="olsedur-rng-layer">
            <select class="olsedur-select" id="olsedur-sel-layer">
              <option value="__ALL__">Aplicar em todas as camadas</option>
            </select>
          </div>
        </div>

        <!-- ABA 4: DESENHO + IMPORTAR / EXPORTAR KML E GEOJSON -->
        <div class="olsedur-pane olsedur-pane-geo" id="olsedur-pane-geo">
          <div class="olsedur-grid-3" style="margin-top:0;">
            <button type="button" class="olsedur-btn olsedur-btn-violet" id="olsedur-draw-pt">Ponto</button>
            <button type="button" class="olsedur-btn olsedur-btn-violet" id="olsedur-draw-ln">Linha</button>
            <button type="button" class="olsedur-btn olsedur-btn-violet" id="olsedur-draw-pg">Polígono</button>
          </div>
          <input type="file" id="olsedur-file-in" accept=".kml,.geojson,.json" multiple style="display:none;">
          <button type="button" class="olsedur-btn olsedur-btn-blue" id="olsedur-btn-imp" style="width:100%;margin-top:6px;">
            Carregar KML ou GeoJSON
          </button>
          <div class="olsedur-grid-2">
            <button type="button" class="olsedur-btn olsedur-btn-green" id="olsedur-exp-gj">Exportar GeoJSON</button>
            <button type="button" class="olsedur-btn olsedur-btn-orange" id="olsedur-exp-kml">Exportar KML</button>
          </div>
          <div class="olsedur-grid-2">
            <button type="button" class="olsedur-btn" id="olsedur-geo-vis">Ocultar camada</button>
            <button type="button" class="olsedur-btn olsedur-btn-red" id="olsedur-geo-clear">Limpar desenhos</button>
          </div>
          <div class="olsedur-status" id="olsedur-geo-st" style="display:none;"></div>
        </div>
      </div>
    `;
    document.body.appendChild(boxDock);

    const dockToggle = boxDock.querySelector('.olsedur-toggle');
    dockToggle.addEventListener('click', function () {
      boxDock.classList.toggle('olsedur-collapsed');
      dockToggle.textContent = boxDock.classList.contains('olsedur-collapsed') ? '+' : '–';
    });

    tornarArrastavel(boxDock, boxDock.querySelector('.olsedur-header'));

    const tabs = boxDock.querySelectorAll('.olsedur-tab');
    const panes = boxDock.querySelectorAll('.olsedur-pane');
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        tabs.forEach(function (x) { x.classList.remove('active'); });
        panes.forEach(function (p) { p.classList.remove('active'); });
        t.classList.add('active');
        boxDock.querySelector('#olsedur-pane-' + t.getAttribute('data-tab')).classList.add('active');
        if (t.getAttribute('data-tab') === 'opac') atualizarListaCamadasOpacidade();
      });
    });

    /* ----------------------------------------------------------------------
       7. CONTROLE DE INTERAÇÕES ATIVAS (EVITA CONFLITO ENTRE DESENHO/MEDIÇÃO)
       ---------------------------------------------------------------------- */
    let interacaoAtiva = null;
    const botoesModo = [
      boxDock.querySelector('#olsedur-medir-dist'),
      boxDock.querySelector('#olsedur-medir-area'),
      boxDock.querySelector('#olsedur-draw-pt'),
      boxDock.querySelector('#olsedur-draw-ln'),
      boxDock.querySelector('#olsedur-draw-pg')
    ];

    function desativarInteracaoDesenho() {
      if (interacaoAtiva) {
        map.removeInteraction(interacaoAtiva);
        interacaoAtiva = null;
      }
      botoesModo.forEach(function (b) { b.classList.remove('olsedur-btn-active'); });
    }

    function definirDoubleClickZoom(ativo) {
      map.getInteractions().forEach(function (inter) {
        if (inter instanceof ol.interaction.DoubleClickZoom) {
          inter.setActive(ativo);
        }
      });
    }

    /* ----------------------------------------------------------------------
       8. LÓGICA DA CAPTURA DE COORDENADAS POR DUPLO CLIQUE
       ---------------------------------------------------------------------- */
    let coordAtiva = true;
    definirDoubleClickZoom(false);

    const btnCoordToggle = boxDock.querySelector('#olsedur-coord-toggle');
    const btnCoordClear = boxDock.querySelector('#olsedur-coord-clear');
    const coordHelp = boxDock.querySelector('#olsedur-coord-help');

    btnCoordToggle.addEventListener('click', function () {
      coordAtiva = !coordAtiva;
      if (coordAtiva) {
        definirDoubleClickZoom(false);
        btnCoordToggle.className = 'olsedur-btn olsedur-btn-green';
        btnCoordToggle.textContent = 'Duplo clique: ON';
        coordHelp.innerHTML = '<b>Ativo:</b> dê um <b>duplo clique</b> no mapa para capturar DD, GMS, UTM (SIRGAS 2000) e WKT.';
      } else {
        definirDoubleClickZoom(true);
        btnCoordToggle.className = 'olsedur-btn olsedur-btn-orange';
        btnCoordToggle.textContent = 'Duplo clique: OFF';
        coordHelp.innerHTML = '<b>Pausado:</b> o duplo clique voltou a dar zoom normal no mapa.';
      }
    });

    btnCoordClear.addEventListener('click', function () {
      srcCoord.clear();
      fecharPopup();
    });

    map.on('dblclick', function (evt) {
      if (!coordAtiva || interacaoAtiva) return;
      evt.preventDefault();

      srcCoord.clear();
      const feat = new ol.Feature(new ol.geom.Point(evt.coordinate));
      srcCoord.addFeature(feat);

      const lonLat = ol.proj.toLonLat(evt.coordinate, mapProj);
      const lon = lonLat[0];
      const lat = lonLat[1];

      const ddStr = lat.toFixed(6) + ', ' + lon.toFixed(6);
      const gmsStr = decimalParaGMS(lat, true) + ', ' + decimalParaGMS(lon, false);
      const utm = latLonParaUTM(lat, lon);
      const utmStr = 'E ' + utm.easting.toFixed(2).replace('.', ',') + ' m | N ' +
        utm.northing.toFixed(2).replace('.', ',') + ' m (' + utm.fuso + (utm.epsg ? ' - ' + utm.epsg : '') + ')';
      const wktStr = 'POINT (' + lon.toFixed(6) + ' ' + lat.toFixed(6) + ')';

      const tudo =
        'Graus Decimais (WGS 84): ' + ddStr + '\n' +
        'GMS: ' + gmsStr + '\n' +
        'UTM SIRGAS 2000: ' + utmStr + '\n' +
        'WKT: ' + wktStr;

      const wrap = document.createElement('div');
      wrap.innerHTML = '<div style="font-weight:bold;color:#064e3b;background:#d1fae5;padding:4px 6px;border-radius:4px;margin-bottom:6px;padding-right:22px;">Coordenadas Capturadas</div>';

      [
        { lbl: 'Graus Decimais (Lat, Lon)', val: ddStr },
        { lbl: 'GMS', val: gmsStr },
        { lbl: 'UTM SIRGAS 2000 (' + utm.fuso + ')', val: utmStr },
        { lbl: 'WKT (QGIS)', val: wktStr }
      ].forEach(function (it) {
        const r = document.createElement('div');
        r.className = 'olsedur-coord-row';
        const tx = document.createElement('div');
        tx.innerHTML = '<div style="font-weight:bold;font-size:10.5px;color:#374151;">' + escaparHtml(it.lbl) + '</div><div class="olsedur-coord-val">' + escaparHtml(it.val) + '</div>';
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'olsedur-btn olsedur-btn-green';
        b.textContent = 'Copiar';
        b.addEventListener('click', function () { copiarTexto(it.val, b); });
        r.appendChild(tx);
        r.appendChild(b);
        wrap.appendChild(r);
      });

      const bar = document.createElement('div');
      bar.className = 'olsedur-row';
      bar.style.marginTop = '7px';
      bar.style.flexWrap = 'wrap';

      const bAll = document.createElement('button');
      bAll.type = 'button';
      bAll.className = 'olsedur-btn olsedur-btn-orange';
      bAll.textContent = 'Copiar tudo';
      bAll.addEventListener('click', function () { copiarTexto(tudo, bAll); });

      const aMaps = document.createElement('a');
      aMaps.className = 'olsedur-btn olsedur-btn-violet';
      aMaps.href = 'https://www.google.com/maps?q=' + lat.toFixed(6) + ',' + lon.toFixed(6);
      aMaps.target = '_blank';
      aMaps.rel = 'noopener noreferrer';
      aMaps.textContent = 'Google Maps';

      const aSV = document.createElement('a');
      aSV.className = 'olsedur-btn olsedur-btn-violet';
      aSV.href = 'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=' + lat.toFixed(6) + ',' + lon.toFixed(6);
      aSV.target = '_blank';
      aSV.rel = 'noopener noreferrer';
      aSV.textContent = 'Street View';

      bar.appendChild(bAll);
      bar.appendChild(aMaps);
      bar.appendChild(aSV);
      wrap.appendChild(bar);

      abrirPopup(evt.coordinate, wrap, '#059669');
    });

    /* ----------------------------------------------------------------------
       9. LÓGICA DE MEDIÇÃO LIVRE DE DISTÂNCIAS E ÁREAS
       ---------------------------------------------------------------------- */
    const btnMedDist = boxDock.querySelector('#olsedur-medir-dist');
    const btnMedArea = boxDock.querySelector('#olsedur-medir-area');
    const btnMedClear = boxDock.querySelector('#olsedur-medir-clear');
    const medirOut = boxDock.querySelector('#olsedur-medir-out');
    const etiquetasMedicao = [];

    function iniciarMedicao(tipo, btn) {
      const jaAtivo = btn.classList.contains('olsedur-btn-active');
      desativarInteracaoDesenho();
      if (jaAtivo) return;

      btn.classList.add('olsedur-btn-active');
      interacaoAtiva = new ol.interaction.Draw({
        source: srcMedir,
        type: tipo
      });
      map.addInteraction(interacaoAtiva);

      let listenerGeom = null;

      interacaoAtiva.on('drawstart', function (evt) {
        const geom = evt.feature.getGeometry();
        listenerGeom = geom.on('change', function (e) {
          const g = e.target;
          if (tipo === 'Polygon') {
            const area = calcularAreaGeodesica(g);
            const perim = calcularComprimentoGeodesico(new ol.geom.LineString(g.getCoordinates()[0]));
            medirOut.innerHTML = '<b>Área:</b> ' + formatarArea(area) + '<br><b>Perímetro:</b> ' + formatarDistancia(perim);
          } else {
            const dist = calcularComprimentoGeodesico(g);
            medirOut.innerHTML = '<b>Distância:</b> ' + formatarDistancia(dist);
          }
          medirOut.style.display = 'block';
        });
      });

      interacaoAtiva.on('drawend', function (evt) {
        if (listenerGeom && ol.Observable && ol.Observable.unByKey) {
          ol.Observable.unByKey(listenerGeom);
        }
        const g = evt.feature.getGeometry();
        let textoTag = '';
        let posTag = null;

        if (tipo === 'Polygon') {
          const area = calcularAreaGeodesica(g);
          const perim = calcularComprimentoGeodesico(new ol.geom.LineString(g.getCoordinates()[0]));
          textoTag = formatarArea(area) + ' | Perím: ' + formatarDistancia(perim);
          posTag = g.getInteriorPoint ? g.getInteriorPoint().getCoordinates() : ol.extent.getCenter(g.getExtent());
        } else {
          const dist = calcularComprimentoGeodesico(g);
          textoTag = formatarDistancia(dist);
          posTag = g.getLastCoordinate();
        }

        const tagEl = document.createElement('div');
        tagEl.className = 'olsedur-measure-tag';
        tagEl.textContent = textoTag;
        const ov = new ol.Overlay({
          element: tagEl,
          position: posTag,
          positioning: 'bottom-center',
          offset: [0, -8]
        });
        map.addOverlay(ov);
        etiquetasMedicao.push(ov);

        medirOut.innerHTML = '<b>Medição concluída:</b> ' + textoTag;
        medirOut.style.display = 'block';
      });
    }

    btnMedDist.addEventListener('click', function () { iniciarMedicao('LineString', btnMedDist); });
    btnMedArea.addEventListener('click', function () { iniciarMedicao('Polygon', btnMedArea); });
    btnMedClear.addEventListener('click', function () {
      desativarInteracaoDesenho();
      srcMedir.clear();
      etiquetasMedicao.forEach(function (ov) { map.removeOverlay(ov); });
      etiquetasMedicao.length = 0;
      medirOut.style.display = 'none';
    });

    /* ----------------------------------------------------------------------
       10. CONTROLE DE TRANSPARÊNCIA INDEPENDENTE (BASE MAPS E LAYERS)
       ---------------------------------------------------------------------- */
    const rngBase = boxDock.querySelector('#olsedur-rng-base');
    const valBase = boxDock.querySelector('#olsedur-val-base');
    const rngLayer = boxDock.querySelector('#olsedur-rng-layer');
    const valLayer = boxDock.querySelector('#olsedur-val-layer');
    const selLayer = boxDock.querySelector('#olsedur-sel-layer');
    let listaOverlaysCache = [];

    function atualizarListaCamadasOpacidade() {
      const atual = selLayer.value;
      const { overlays } = listarCamadasDoMapa();
      listaOverlaysCache = overlays;
      selLayer.innerHTML = '<option value="__ALL__">Aplicar em todas as camadas (' + overlays.length + ')</option>';
      overlays.forEach(function (o, idx) {
        const opt = document.createElement('option');
        opt.value = String(idx);
        opt.textContent = o.title;
        selLayer.appendChild(opt);
      });
      if (atual && selLayer.querySelector('option[value="' + atual + '"]')) {
        selLayer.value = atual;
      }
    }

    atualizarListaCamadasOpacidade();

    rngBase.addEventListener('input', function () {
      const pct = Number(rngBase.value);
      valBase.textContent = pct + '%';
      const op = pct / 100;
      const { baseMaps } = listarCamadasDoMapa();
      baseMaps.forEach(function (b) { b.layer.setOpacity(op); });
    });

    selLayer.addEventListener('change', function () {
      if (selLayer.value === '__ALL__') return;
      const item = listaOverlaysCache[Number(selLayer.value)];
      if (item && item.layer) {
        const opAtual = Math.round((item.layer.getOpacity() || 1) * 100);
        rngLayer.value = opAtual;
        valLayer.textContent = opAtual + '%';
      }
    });

    rngLayer.addEventListener('input', function () {
      const pct = Number(rngLayer.value);
      valLayer.textContent = pct + '%';
      const op = pct / 100;
      if (selLayer.value === '__ALL__') {
        const { overlays } = listarCamadasDoMapa();
        overlays.forEach(function (o) { o.layer.setOpacity(op); });
      } else {
        const item = listaOverlaysCache[Number(selLayer.value)];
        if (item && item.layer) item.layer.setOpacity(op);
      }
    });

    /* ----------------------------------------------------------------------
       11. DESENHO LIVRE + IMPORTAÇÃO E EXPORTAÇÃO (KML E GEOJSON)
       ---------------------------------------------------------------------- */
    const btnDrawPt = boxDock.querySelector('#olsedur-draw-pt');
    const btnDrawLn = boxDock.querySelector('#olsedur-draw-ln');
    const btnDrawPg = boxDock.querySelector('#olsedur-draw-pg');
    const fileIn = boxDock.querySelector('#olsedur-file-in');
    const btnImp = boxDock.querySelector('#olsedur-btn-imp');
    const btnExpGj = boxDock.querySelector('#olsedur-exp-gj');
    const btnExpKml = boxDock.querySelector('#olsedur-exp-kml');
    const btnGeoVis = boxDock.querySelector('#olsedur-geo-vis');
    const btnGeoClear = boxDock.querySelector('#olsedur-geo-clear');
    const geoSt = boxDock.querySelector('#olsedur-geo-st');

    function setGeoStatus(msg) {
      geoSt.textContent = msg;
      geoSt.style.display = 'block';
    }

    function iniciarDesenho(tipo, btn) {
      const jaAtivo = btn.classList.contains('olsedur-btn-active');
      desativarInteracaoDesenho();
      if (jaAtivo) return;

      btn.classList.add('olsedur-btn-active');
      interacaoAtiva = new ol.interaction.Draw({
        source: srcUsuario,
        type: tipo
      });
      map.addInteraction(interacaoAtiva);

      interacaoAtiva.on('drawend', function (evt) {
        const nome = prompt('Nome opcional para a feição desenhada:', '') || 'Feição desenhada';
        evt.feature.set('name', nome);
        setGeoStatus('Feição "' + nome + '" adicionada.');
      });
    }

    btnDrawPt.addEventListener('click', function () { iniciarDesenho('Point', btnDrawPt); });
    btnDrawLn.addEventListener('click', function () { iniciarDesenho('LineString', btnDrawLn); });
    btnDrawPg.addEventListener('click', function () { iniciarDesenho('Polygon', btnDrawPg); });

    btnImp.addEventListener('click', function () { fileIn.click(); });

    const fmtGeoJSON = new ol.format.GeoJSON();
    const fmtKML = new ol.format.KML({ extractStyles: false });

    fileIn.addEventListener('change', function (e) {
      const arquivos = Array.from(e.target.files || []);
      if (!arquivos.length) return;

      let total = 0;
      let proc = 0;

      arquivos.forEach(function (arq) {
        const reader = new FileReader();
        reader.onload = function (ev) {
          try {
            const texto = ev.target.result;
            const nomeLower = arq.name.toLowerCase();
            const opts = { dataProjection: 'EPSG:4326', featureProjection: mapProj };
            const feats = nomeLower.endsWith('.kml')
              ? fmtKML.readFeatures(texto, opts)
              : fmtGeoJSON.readFeatures(texto, opts);

            if (feats && feats.length) {
              srcUsuario.addFeatures(feats);
              total += feats.length;
            }
          } catch (err) {
            console.error('Erro ao importar', arq.name, err);
            setGeoStatus('Erro ao ler ' + arq.name + '. Verifique o formato.');
          }
          proc++;
          if (proc === arquivos.length && total > 0) {
            const ext = srcUsuario.getExtent();
            if (ext && !ol.extent.isEmpty(ext)) {
              map.getView().fit(ext, { maxZoom: 18, padding: [50, 50, 50, 50], duration: 450 });
            }
            setGeoStatus(total + ' feição(ões) importada(s) com sucesso.');
          }
        };
        reader.readAsText(arq, 'UTF-8');
      });

      fileIn.value = '';
    });

    btnExpGj.addEventListener('click', function () {
      const feats = srcUsuario.getFeatures();
      if (!feats.length) {
        setGeoStatus('Desenhe ou importe feições antes de exportar.');
        return;
      }
      const str = fmtGeoJSON.writeFeatures(feats, {
        dataProjection: 'EPSG:4326',
        featureProjection: mapProj
      });
      baixarArquivo(str, 'logradouros_feicoes_sedur.geojson', 'application/geo+json;charset=utf-8');
      setGeoStatus('GeoJSON exportado (' + feats.length + ' feição(ões)).');
    });

    btnExpKml.addEventListener('click', function () {
      const feats = srcUsuario.getFeatures();
      if (!feats.length) {
        setGeoStatus('Desenhe ou importe feições antes de exportar.');
        return;
      }
      const str = fmtKML.writeFeatures(feats, {
        dataProjection: 'EPSG:4326',
        featureProjection: mapProj
      });
      baixarArquivo(str, 'logradouros_feicoes_sedur.kml', 'application/vnd.google-earth.kml+xml;charset=utf-8');
      setGeoStatus('KML exportado (' + feats.length + ' feição(ões)).');
    });

    btnGeoVis.addEventListener('click', function () {
      const vis = !lyrUsuario.getVisible();
      lyrUsuario.setVisible(vis);
      btnGeoVis.textContent = vis ? 'Ocultar camada' : 'Mostrar camada';
    });

    btnGeoClear.addEventListener('click', function () {
      if (!srcUsuario.getFeatures().length) return;
      if (confirm('Deseja remover todas as feições desenhadas e importadas?')) {
        desativarInteracaoDesenho();
        srcUsuario.clear();
        setGeoStatus('Camada do usuário limpa.');
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciarFerramentas);
  } else {
    iniciarFerramentas();
  }
})();