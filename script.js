let C = {};

async function init() {
  try {
    const r = await fetch('src/config.json');
    C = await r.json();
    applyProfile();
    renderSkills();
    renderCerts();
    renderProjects();
    renderPricing();
    loadFeedbacks();
  } catch(e) { console.error(e) }
}

function applyProfile() {
  const p = C.profile;
  document.title = `${p.name} — ${p.title}`;
  document.getElementById('heroDesc').textContent = p.bio;
  document.getElementById('heroRole').textContent = p.subtitle;
  document.getElementById('heroBadge').textContent = `${p.title} · Disponível`;
  document.getElementById('statP').textContent = C.projects.length + '+';
  document.getElementById('statS').textContent = C.skills.length + '+';
  document.getElementById('statC').textContent = C.certifications.length + '+';
  document.getElementById('footerText').textContent = `© 2025 ${p.name} — ${p.title}`;
  if (p.linkedin) document.getElementById('socLI').href = p.linkedin;
  if (p.instagram) document.getElementById('socIG').href = p.instagram;
  if (p.email) { document.getElementById('socEmail').href = 'mailto:' + p.email; document.getElementById('navEmail').href = 'mailto:' + p.email; }
  if (p.photo) {
    const img = new Image();
    img.src = p.photo; img.alt = p.name;
    img.onload = () => { document.getElementById('photoWrap').innerHTML = ''; document.getElementById('photoWrap').appendChild(img); };
  }
}

function renderSkills() {
  const g = document.getElementById('skillsGrid');
  g.innerHTML = '';
  C.skills.forEach(s => {
    const w = document.createElement('div');
    w.className = 'sk-wrap';
    w.innerHTML = `<div class="sk-pill"><span class="sk-icon">✦</span><span class="sk-name">${s.name}</span></div><div class="sk-tooltip"><p>${s.desc}</p></div>`;
    g.appendChild(w);
  });
}

function renderCerts() {
  const g = document.getElementById('certsGrid');
  g.innerHTML = '';
  C.certifications.forEach((c, i) => {
    const el = document.createElement('div');
    el.className = 'cert-card';
    el.onclick = () => openCertDrawer(i);
    el.innerHTML = `<div class="cert-img">${c.img ? `<img src="${c.img}" alt="${c.title}">` : `<div class="cert-ph"><svg viewBox="0 0 40 40" fill="none"><rect x="4" y="8" width="32" height="24" rx="2" stroke="#1a1a18" stroke-width="1"/><path d="M12 20h16M12 25h8" stroke="#1a1a18" stroke-width="1" stroke-linecap="round"/></svg><span>imagem</span></div>`}<span class="cert-zoom-hint">Ampliar</span></div><div class="cert-body"><h3>${c.title}</h3><p>${c.platform}</p><span class="cert-tag">${c.year}</span></div>`;
    g.appendChild(el);
  });
}

let certIndex = 0;
let zScale = 1, zX = 0, zY = 0;
let dragging = false, dragSX = 0, dragSY = 0, dragOX = 0, dragOY = 0;
const Z_STEPS = [1, 1.5, 2, 3, 4];

function getCanvas() { return document.getElementById('certImgCanvas'); }

function applyZoom(animate) {
  const c = getCanvas();
  if (!c) return;
  if (animate) { c.classList.add('animating'); setTimeout(() => c.classList.remove('animating'), 200); }
  c.style.transform = `translate(${zX}px,${zY}px) scale(${zScale})`;
  const zi = Math.round(zScale * 100);
  const lvl = document.getElementById('zLevel');
  if (lvl) lvl.textContent = zi + '%';
  const btnOut = document.getElementById('zOut');
  const btnIn = document.getElementById('zIn');
  if (btnOut) btnOut.disabled = zScale <= Z_STEPS[0];
  if (btnIn) btnIn.disabled = zScale >= Z_STEPS[Z_STEPS.length - 1];
}

function zoomStep(dir) {
  const cur = Z_STEPS.findIndex(s => s >= zScale - .01);
  const next = dir > 0 ? Math.min(cur + 1, Z_STEPS.length - 1) : Math.max(cur - 1, 0);
  zScale = Z_STEPS[next];
  if (zScale === 1) { zX = 0; zY = 0; }
  clampPan();
  applyZoom(true);
}

function clampPan() {
  if (zScale <= 1) { zX = 0; zY = 0; return; }
  const el = document.getElementById('certDrawerImg');
  if (!el) return;
  const maxX = (el.clientWidth * (zScale - 1)) / 2;
  const maxY = (el.clientHeight * (zScale - 1)) / 2;
  zX = Math.max(-maxX, Math.min(maxX, zX));
  zY = Math.max(-maxY, Math.min(maxY, zY));
}

function resetZoom() { zScale = 1; zX = 0; zY = 0; applyZoom(true); }

function initZoomPan() {
  const el = document.getElementById('certDrawerImg');
  if (!el) return;

  el.addEventListener('wheel', e => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 1 : -1;
    const rect = el.getBoundingClientRect();
    const mx = e.clientX - rect.left - rect.width / 2;
    const my = e.clientY - rect.top - rect.height / 2;
    const prevScale = zScale;
    const cur = Z_STEPS.findIndex(s => s >= zScale - .01);
    const next = delta > 0 ? Math.min(cur + 1, Z_STEPS.length - 1) : Math.max(cur - 1, 0);
    zScale = Z_STEPS[next];
    if (zScale !== prevScale && zScale > 1) {
      zX += mx * (1 - zScale / prevScale);
      zY += my * (1 - zScale / prevScale);
    }
    if (zScale === 1) { zX = 0; zY = 0; }
    clampPan();
    applyZoom(true);
  }, { passive: false });

  el.addEventListener('mousedown', e => {
    if (zScale <= 1) return;
    dragging = true; el.classList.add('dragging');
    dragSX = e.clientX; dragSY = e.clientY; dragOX = zX; dragOY = zY;
  });
  window.addEventListener('mousemove', e => {
    if (!dragging) return;
    zX = dragOX + (e.clientX - dragSX);
    zY = dragOY + (e.clientY - dragSY);
    clampPan(); applyZoom(false);
  });
  window.addEventListener('mouseup', () => {
    if (!dragging) return;
    dragging = false;
    document.getElementById('certDrawerImg')?.classList.remove('dragging');
  });

  let lastTouchDist = null;
  el.addEventListener('touchstart', e => {
    if (e.touches.length === 2) {
      lastTouchDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    } else if (e.touches.length === 1 && zScale > 1) {
      dragging = true;
      dragSX = e.touches[0].clientX; dragSY = e.touches[0].clientY; dragOX = zX; dragOY = zY;
    }
  }, { passive: true });
  el.addEventListener('touchmove', e => {
    if (e.touches.length === 2 && lastTouchDist) {
      e.preventDefault();
      const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      const ratio = d / lastTouchDist;
      zScale = Math.max(Z_STEPS[0], Math.min(Z_STEPS[Z_STEPS.length - 1], zScale * ratio));
      lastTouchDist = d;
      if (zScale === 1) { zX = 0; zY = 0; }
      clampPan(); applyZoom(false);
    } else if (e.touches.length === 1 && dragging) {
      zX = dragOX + (e.touches[0].clientX - dragSX);
      zY = dragOY + (e.touches[0].clientY - dragSY);
      clampPan(); applyZoom(false);
    }
  }, { passive: false });
  el.addEventListener('touchend', () => { dragging = false; lastTouchDist = null; });

  el.addEventListener('dblclick', e => {
    if (zScale > 1) { resetZoom(); }
    else {
      const rect = el.getBoundingClientRect();
      const mx = e.clientX - rect.left - rect.width / 2;
      const my = e.clientY - rect.top - rect.height / 2;
      zScale = 2; zX = -mx * (zScale - 1); zY = -my * (zScale - 1);
      clampPan(); applyZoom(true);
    }
  });
}

function updateCertDrawer() {
  const c = C.certifications[certIndex];
  const total = C.certifications.length;
  document.getElementById('certCounter').textContent = `${certIndex + 1} / ${total}`;
  document.getElementById('certDrawerTitle').textContent = c.title;
  document.getElementById('certDrawerPlatform').textContent = c.platform;
  document.getElementById('certDrawerYear').textContent = c.year;
  document.getElementById('certPrev').disabled = certIndex === 0;
  document.getElementById('certNext').disabled = certIndex === total - 1;
  resetZoom();
  const img = document.getElementById('certDrawerImg');
  if (c.img) {
    img.innerHTML = `
      <div class="cert-img-canvas" id="certImgCanvas">
        <img src="${c.img}" alt="${c.title}">
      </div>
      <div class="cert-zoom-bar">
        <button class="z-btn" id="zOut" onclick="zoomStep(-1)" title="Diminuir">−</button>
        <span class="z-level" id="zLevel">100%</span>
        <button class="z-btn" id="zIn" onclick="zoomStep(1)" title="Ampliar">+</button>
      </div>`;
    applyZoom(false);
  } else {
    img.innerHTML = `<div class="cert-drawer-img-ph"><svg viewBox="0 0 64 64" fill="none"><rect x="6" y="12" width="52" height="40" rx="3" stroke="#1a1a18" stroke-width="1.2"/><path d="M18 32h28M18 40h16" stroke="#1a1a18" stroke-width="1.2" stroke-linecap="round"/><circle cx="32" cy="24" r="5" stroke="#1a1a18" stroke-width="1.2"/></svg><span>imagem não adicionada</span></div>`;
  }
}

function openCertDrawer(i) {
  certIndex = i;
  updateCertDrawer();
  document.getElementById('certOverlay').classList.add('open');
  document.body.style.overflow = 'hidden';
  setTimeout(initZoomPan, 50);
}

function navCert(dir) {
  const next = certIndex + dir;
  if (next < 0 || next >= C.certifications.length) return;
  certIndex = next;
  updateCertDrawer();
  setTimeout(initZoomPan, 50);
}

function closeCertDrawerDirect() {
  document.getElementById('certOverlay').classList.remove('open');
  document.body.style.overflow = '';
}

function closeCertDrawer(e) {
  if (e.target === document.getElementById('certOverlay')) closeCertDrawerDirect();
}

function renderProjects() {
  const g = document.getElementById('projGrid');
  g.innerHTML = '';
  C.projects.forEach((p, i) => {
    const el = document.createElement('div');
    el.className = 'proj-card';
    el.onclick = () => openModal(i);
    el.innerHTML = `<div class="proj-thumb">${p.img ? `<img src="${p.img}" alt="${p.title}">` : `<div class="proj-thumb-ph"><svg viewBox="0 0 40 40" fill="none"><rect x="4" y="4" width="32" height="32" rx="3" stroke="#1a1a18" stroke-width="1"/><path d="M4 26l9-9 6 6 5-5 12 12" stroke="#1a1a18" stroke-width="1" stroke-linejoin="round"/><circle cx="14" cy="14" r="3" stroke="#1a1a18" stroke-width="1"/></svg><span>imagem</span></div>`}<div class="proj-overlay"><span class="proj-overlay-text">Ver projeto</span></div></div><div class="proj-body"><div class="proj-cat">${p.category}</div><h3>${p.title}</h3><p>${p.desc}</p></div>`;
    g.appendChild(el);
  });
}

function renderPricing() {
  const g = document.getElementById('pricingGrid');
  g.innerHTML = '';
  C.pricing.forEach(p => {
    const el = document.createElement('div');
    el.className = 'price-card' + (p.highlight ? ' highlight' : '');
    el.innerHTML = `
      ${p.highlight ? `<span class="price-badge">Mais popular</span>` : ''}
      <div class="price-tag-label">${p.tag}</div>
      <div class="price-name">${p.name}</div>
      <div class="price-value">${p.price}</div>
      <div class="price-note">por projeto</div>
      <div class="price-divider"></div>
      <ul class="price-items">${p.items.map(it => `<li>${esc(it)}</li>`).join('')}</ul>
      <button class="price-cta" onclick="pricingCta('${esc(p.name)}')">${p.cta}</button>`;
    g.appendChild(el);
  });
}

function pricingCta(plan) {
  const email = C.profile.email || '';
  if (email) window.location.href = `mailto:${email}?subject=Orçamento — Plano do ${plan}?subject=Pedido de Orçamento - Designer Gráfico&body=Olá Paulo Vitor,%0A%0AVi seu portfólio e tenho interesse em contratar seus serviços.%0A%0ANome:%0AEmpresa ou negócio:%0A%0AQual serviço desejo:%0A-%0A-%0A%0AAguardo retorno.%0A%0AObrigado!`;
  else document.getElementById('feedback').scrollIntoView({ behavior: 'smooth' });
}

function ytId(url) {
  if (!url) return null;
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([^&?/\s]{11})/);
  return m ? m[1] : null;
}

function openModal(i) {
  const p = C.projects[i];
  document.getElementById('mCat').textContent = p.category;
  document.getElementById('mTitle').textContent = p.title;
  document.getElementById('mDesc').textContent = p.desc;
  const med = document.getElementById('mMedia');
  const id = ytId(p.youtube);
  if (id) {
    med.innerHTML = `<iframe src="https://www.youtube.com/embed/${id}?rel=0&modestbranding=1" allow="accelerometer;autoplay;clipboard-write;encrypted-media;gyroscope;picture-in-picture" allowfullscreen></iframe>`;
  } else if (p.img) {
    med.innerHTML = `<img src="${p.img}" alt="${p.title}" style="width:100%;height:100%;object-fit:cover">`;
  } else {
    med.innerHTML = `<div class="modal-media-ph"><svg viewBox="0 0 40 40" fill="none"><rect x="4" y="4" width="32" height="32" rx="3" stroke="#1a1a18" stroke-width="1"/><path d="M4 26l9-9 6 6 5-5 12 12" stroke="#1a1a18" stroke-width="1" stroke-linejoin="round"/></svg><span>sem mídia</span></div>`;
  }
  const act = document.getElementById('mAct');
  act.innerHTML = '';
  if (p.behance) { const b = document.createElement('a'); b.className='modal-btn primary'; b.href=p.behance; b.target='_blank'; b.rel='noopener'; b.textContent='↗ Ver no Behance'; act.appendChild(b); }
  if (p.youtube && !p.behance) { const b = document.createElement('a'); b.className='modal-btn'; b.href=p.youtube; b.target='_blank'; b.rel='noopener'; b.textContent='▶ Ver no YouTube'; act.appendChild(b); }
  if (!p.behance && !p.youtube) { const s = document.createElement('span'); s.className='modal-btn'; s.style.opacity='.35'; s.style.cursor='default'; s.textContent='Em breve'; act.appendChild(s); }
  document.getElementById('mo').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal() { document.getElementById('mo').classList.remove('open'); document.body.style.overflow = ''; document.getElementById('mMedia').innerHTML = ''; }
function closeM(e) { if (e.target === document.getElementById('mo')) closeModal(); }
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    closeModal();
    closeCertDrawerDirect();
  }
  if (e.key === 'ArrowLeft' && document.getElementById('certOverlay').classList.contains('open')) navCert(-1);
  if (e.key === 'ArrowRight' && document.getElementById('certOverlay').classList.contains('open')) navCert(1);
});

async function loadFeedbacks() {
  const fb = C.firebase;
  if (!fb?.databaseURL || fb.databaseURL.includes('SEU-PROJETO')) {
    renderFb([
      { name: 'Ana Lima', role: 'Empreendedora', stars: 5, msg: 'Criou a identidade da minha marca do zero. Ficou perfeito, exatamente o que eu imaginava.' },
      { name: 'Carlos M.', role: 'Dono de Academia', stars: 5, msg: 'Os posts ficaram incríveis. Recebi vários elogios dos seguidores sobre o visual das redes.' },
    ]);
    return;
  }
  try {
    const r = await fetch(`${fb.databaseURL}/feedbacks.json`);
    const data = await r.json();
    if (!data) { renderFb([]); return; }
    renderFb(Object.values(data).sort((a, b) => (b.ts || 0) - (a.ts || 0)));
  } catch { renderFb([]); }
}

function renderFb(list) {
  const g = document.getElementById('fbGrid');
  if (!list.length) { g.innerHTML = '<div class="fb-empty">Ainda sem feedbacks. Seja o primeiro!</div>'; return; }
  g.innerHTML = '';
  list.forEach(f => {
    const init = f.name.split(' ').slice(0,2).map(w=>w[0]).join('').toUpperCase();
    const stars = '★'.repeat(f.stars||5)+'☆'.repeat(5-(f.stars||5));
    const el = document.createElement('div');
    el.className = 'fb-card';
    el.innerHTML = `<div class="fb-stars">${[...stars].map(s=>`<span>${s}</span>`).join('')}</div><p class="fb-text">${esc(f.msg)}</p><div class="fb-author"><div class="fb-av">${init}</div><div><div class="fb-name">${esc(f.name)}</div><div class="fb-role">${esc(f.role||'')}</div></div></div>`;
    g.appendChild(el);
  });
}

function esc(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;') }

async function submitFb() {
  const name = document.getElementById('fbName').value.trim();
  const role = document.getElementById('fbRole').value.trim();
  const msg = document.getElementById('fbMsg').value.trim();
  const rt = document.querySelector('input[name="rt"]:checked');
  const msgEl = document.getElementById('formMsg');
  const btn = document.getElementById('submitBtn');
  msgEl.className = 'form-msg'; msgEl.style.display = 'none';
  if (!name || !msg || !rt) { msgEl.className='form-msg err'; msgEl.textContent='Preencha nome, avaliação e mensagem.'; return; }
  const fb = C.firebase;
  if (!fb?.databaseURL || fb.databaseURL.includes('SEU-PROJETO')) { msgEl.className='form-msg err'; msgEl.textContent='Configure o Firebase no src/config.json primeiro.'; return; }
  btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
  try {
    const r = await fetch(`${fb.databaseURL}/feedbacks.json`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ name, role, msg, stars: parseInt(rt.value), ts: Date.now() }) });
    if (!r.ok) throw new Error();
    msgEl.className='form-msg ok'; msgEl.textContent='✓ Obrigado pelo feedback!';
    document.getElementById('fbName').value=''; document.getElementById('fbRole').value=''; document.getElementById('fbMsg').value='';
    document.querySelectorAll('input[name="rt"]').forEach(e=>e.checked=false);
    await loadFeedbacks();
  } catch { msgEl.className='form-msg err'; msgEl.textContent='Erro ao enviar. Verifique o Firebase.'; }
  finally { btn.disabled=false; btn.textContent='Enviar feedback'; }
}

init();