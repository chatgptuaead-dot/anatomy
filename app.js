let activeTab = 'skeleton';
let selectedId = null;
let activeSystem = null;
let activeTissue = null;

// ── Tab switching ──────────────────────────────────────────────
function switchTab(tab, el) {
  activeTab = tab;
  document.querySelectorAll('.main-tab').forEach(b => b.classList.remove('active'));
  el.classList.add('active');

  document.getElementById('skel-layer').style.display = tab === 'skeleton' ? '' : 'none';
  document.getElementById('org-layer').style.display  = tab === 'organs'   ? '' : 'none';
  document.getElementById('tis-layer').style.display  = tab === 'tissues'  ? '' : 'none';

  const legend = document.getElementById('legend');
  legend.style.display = tab === 'skeleton' ? 'flex' : 'none';

  buildSidebar(tab);

  const sidebar = document.getElementById('sidebar');
  sidebar.classList.toggle('open', tab === 'organs' || tab === 'tissues');

  closePanel();
  clearHighlights();
  activeSystem = null;
  activeTissue = null;
}

// ── Sidebar builder ────────────────────────────────────────────
function buildSidebar(tab) {
  const inner = document.getElementById('sidebar-inner');
  inner.innerHTML = '';

  if (tab === 'organs') {
    const head = document.createElement('div');
    head.className = 'sid-head';
    head.textContent = 'Systems';
    inner.appendChild(head);
    Object.keys(SYSTEMS).forEach(sys => {
      const btn = document.createElement('button');
      btn.className = 'sys-btn';
      btn.textContent = sys;
      btn.onclick = () => setSystem(sys, btn);
      inner.appendChild(btn);
    });
  }

  if (tab === 'tissues') {
    Object.entries(TIS_CATS).forEach(([cat, keys]) => {
      const catDiv = document.createElement('div');
      catDiv.className = 'tis-cat';
      catDiv.textContent = cat;
      inner.appendChild(catDiv);
      keys.forEach(key => {
        const t = TISSUES[key];
        const btn = document.createElement('button');
        btn.className = 'sys-btn';
        btn.textContent = t.name.replace(' Epithelium','').replace(' Connective Tissue','').replace(' Muscle','');
        btn.dataset.key = key;
        btn.onclick = () => setTissue(key, btn);
        inner.appendChild(btn);
      });
    });
  }
}

// ── Organ system filter ────────────────────────────────────────
function setSystem(sys, btn) {
  activeSystem = sys;
  document.querySelectorAll('.sys-btn').forEach(b => b.classList.remove('active-org'));
  btn.classList.add('active-org');

  const active = new Set(SYSTEMS[sys] || []);
  document.querySelectorAll('#org-layer .organ').forEach(el => {
    const id = el.dataset.id;
    el.classList.toggle('dim', !active.has(id));
    el.classList.remove('sel');
  });
  closePanel();
}

// ── Tissue selection ───────────────────────────────────────────
function setTissue(key, btn) {
  activeTissue = key;
  document.querySelectorAll('.sys-btn').forEach(b => b.classList.remove('active-tis'));
  btn.classList.add('active-tis');

  const t = TISSUES[key];
  clearTissueHighlights();

  // light up relevant tissue zones
  const zones = t.highlight || [];
  document.querySelectorAll('#tis-layer .tzone').forEach(el => {
    const z = el.dataset.tzone;
    if (zones.includes(z)) {
      el.setAttribute('fill-opacity', '0.40');
      el.setAttribute('stroke', '#a78bfa');
      el.setAttribute('stroke-width', '1.5');
    }
  });

  openTissuePanel(key);
}

function clearTissueHighlights() {
  document.querySelectorAll('#tis-layer .tzone').forEach(el => {
    el.setAttribute('fill-opacity', '0');
    el.removeAttribute('stroke');
    el.removeAttribute('stroke-width');
  });
}

// ── Clear all highlights ───────────────────────────────────────
function clearHighlights() {
  document.querySelectorAll('.bone,.organ').forEach(el => el.classList.remove('dim','sel'));
  clearTissueHighlights();
}

// ── SVG click delegation ───────────────────────────────────────
document.getElementById('body-svg').addEventListener('click', e => {
  const el = e.target.closest('[data-id]');
  if (!el) return;

  if (activeTab === 'skeleton' && el.classList.contains('bone')) {
    document.querySelectorAll('.bone.sel').forEach(b => b.classList.remove('sel'));
    document.querySelectorAll(`[data-id="${el.dataset.id}"]`).forEach(b => b.classList.add('sel'));
    openBonePanel(el.dataset.id);
  }

  if (activeTab === 'organs' && el.classList.contains('organ')) {
    document.querySelectorAll('.organ.sel').forEach(o => o.classList.remove('sel'));
    document.querySelectorAll(`[data-id="${el.dataset.id}"]`).forEach(o => o.classList.add('sel'));
    openOrganPanel(el.dataset.id);
  }
});

// ── Panel rendering ────────────────────────────────────────────
function openBonePanel(id) {
  const b = BONES[id];
  if (!b) return;
  const badgeCls = b.region === 'axial' ? 'axial' : 'append';
  const badgeLbl = b.region === 'axial' ? 'Axial' : 'Appendicular';

  document.getElementById('info-inner').innerHTML = `
    <div class="p-name">${b.name}</div>
    <span class="p-badge ${badgeCls}">${badgeLbl} · ${b.cls}</span>
    ${sec('Functions')}
    <ul style="margin:0 0 0 16px">${b.fns.map(f=>`<li class="p-body">${f}</li>`).join('')}</ul>
    ${sec('Anatomical Features')}
    ${tags(b.feats)}
    ${sec('Cell Types Present')}
    ${tags(b.cells)}
    ${sec('Tissues Present')}
    ${tags(b.tissues||[])}
    ${spotlightHTML(b.spotlight)}
    ${sec('Clinical Facts')}
    ${b.facts.map(f=>`<div class="fact">${f}</div>`).join('')}
  `;
  openPanel();
}

function openOrganPanel(id) {
  const o = ORGANS[id];
  if (!o) return;

  document.getElementById('info-inner').innerHTML = `
    <div class="p-name">${o.name}</div>
    <span class="p-badge org-b">${o.sys}</span>
    ${sec('Functions')}
    <ul style="margin:0 0 0 16px">${o.fns.map(f=>`<li class="p-body">${f}</li>`).join('')}</ul>
    ${sec('Key Cell Types')}
    ${tags(o.cells)}
    ${sec('Tissue Composition')}
    ${tags(o.tissues)}
    ${spotlightHTML(o.spotlight)}
    ${sec('Clinical Facts')}
    ${o.facts.map(f=>`<div class="fact">${f}</div>`).join('')}
  `;
  openPanel();
}

function openTissuePanel(key) {
  const t = TISSUES[key];
  if (!t) return;

  document.getElementById('info-inner').innerHTML = `
    <div class="p-name">${t.name}</div>
    <span class="p-badge tis-b">${t.cat} Tissue</span>
    ${sec('Structure')}
    <div class="p-body">${t.structure}</div>
    ${sec('Found In')}
    ${tags(t.locations)}
    ${spotlightHTML(t.spotlight)}
    ${sec('Associated Diseases')}
    ${t.diseases.map(f=>`<div class="fact">${f}</div>`).join('')}
  `;
  openPanel();
}

// ── Panel helpers ──────────────────────────────────────────────
function sec(label) {
  return `<div class="p-sec">${label}</div>`;
}
function tags(arr) {
  return `<div class="p-tags">${arr.map(t=>`<span class="p-tag">${t}</span>`).join('')}</div>`;
}
function spotlightHTML(s) {
  if (!s) return '';
  return `
    ${sec('Featured Cell')}
    <div class="spotlight-box">
      <div class="spot-name">${s.name}</div>
      <div class="spot-lin">${s.lin}</div>
      <div class="spot-row"><span class="spot-lbl">Appearance</span><span class="spot-val">${s.look}</span></div>
      <div class="spot-row"><span class="spot-lbl">Function</span><span class="spot-val">${s.fn}</span></div>
      <div class="spot-fact">${s.fact}</div>
    </div>
  `;
}

function openPanel() {
  document.getElementById('info-panel').classList.add('open');
}
function closePanel() {
  document.getElementById('info-panel').classList.remove('open');
  document.querySelectorAll('.bone.sel,.organ.sel').forEach(el => el.classList.remove('sel'));
  selectedId = null;
}

// ── Init ───────────────────────────────────────────────────────
buildSidebar('skeleton');
