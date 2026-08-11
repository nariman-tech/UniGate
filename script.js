let DATA = null;
let activeCountryId = null;
let currentModalUni = null;
let currentModalCountry = null;

async function init() {
  const res = await fetch('data.json');
  DATA = await res.json();
  activeCountryId = DATA.countries[0].id;

  const totalUnis = DATA.countries.reduce((sum, c) => sum + c.universities.length + (c.directoryList ? c.directoryList.length : 0), 0);
  document.getElementById('stats-line').textContent =
    `${DATA.countries.length} countries · ${totalUnis} universities`;

  renderTabs();
  renderCountryPanel();
  renderGrid('');

  document.getElementById('search-input').addEventListener('input', (e) => {
    const q = e.target.value.trim();
    renderGrid(q);
    renderSearchDropdown(q);
  });
  document.getElementById('search-input').addEventListener('focus', (e) => {
    if (e.target.value.trim()) renderSearchDropdown(e.target.value.trim());
  });
  document.addEventListener('click', (e) => {
    const wrap = document.querySelector('.search-wrap');
    if (wrap && !wrap.contains(e.target)) hideSearchDropdown();
  });
  document.getElementById('modal-close').addEventListener('click', closeModal);
  document.getElementById('modal').addEventListener('click', (e) => {
    if (e.target.id === 'modal') closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeModal(); hideSearchDropdown(); }
  });
  document.getElementById('copy-checklist-btn').addEventListener('click', copyChecklist);
  document.getElementById('browse-link').addEventListener('click', scrollToBrowse);
  document.getElementById('hero-cta').addEventListener('click', scrollToBrowse);
  document.getElementById('brand-link').addEventListener('click', (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

function scrollToBrowse(e) {
  e.preventDefault();
  document.getElementById('browse').scrollIntoView({ behavior: 'smooth' });
}

/* ---------------- Live search dropdown ---------------- */

function renderSearchDropdown(query) {
  const dd = document.getElementById('search-dropdown');
  const q = query.toLowerCase();
  if (!q) { hideSearchDropdown(); return; }

  const matches = [];
  DATA.countries.forEach(c => {
    c.universities.forEach(uni => {
      if (uni.name.toLowerCase().includes(q) || uni.program.toLowerCase().includes(q)) {
        matches.push({ type: 'detailed', name: uni.name, meta: uni.program, uni, country: c });
      }
    });
    (c.directoryList || []).forEach(name => {
      if (name.toLowerCase().includes(q)) {
        matches.push({ type: 'directory', name, meta: 'Directory listing', country: c });
      }
    });
  });

  if (matches.length === 0) {
    dd.innerHTML = `<div class="sd-empty">No matches for "${escapeHtml(query)}"</div>`;
    dd.classList.remove('hidden');
    return;
  }

  const shown = matches.slice(0, 8);
  dd.innerHTML = shown.map(m => `
    <div class="sd-item" data-idx="${matches.indexOf(m)}">
      <span class="sd-item-name">${m.country.flag || ''} ${escapeHtml(m.name)}</span>
      <span class="sd-item-meta">${escapeHtml(m.meta.length > 28 ? m.meta.slice(0, 28) + '…' : m.meta)}</span>
    </div>
  `).join('') + (matches.length > 8 ? `<div class="sd-more">+${matches.length - 8} more — press Enter or keep typing to narrow down</div>` : '');

  dd.querySelectorAll('.sd-item').forEach(el => {
    el.addEventListener('click', () => {
      const m = matches[parseInt(el.dataset.idx, 10)];
      hideSearchDropdown();
      if (m.type === 'detailed') {
        openModal(m.uni, m.country);
      } else {
        openDirectoryModal(m.name, m.country);
      }
    });
  });

  dd.classList.remove('hidden');
}

function hideSearchDropdown() {
  document.getElementById('search-dropdown').classList.add('hidden');
}

/* ---------------- Tabs & general requirements ---------------- */

function renderTabs() {
  const nav = document.getElementById('country-tabs');
  nav.innerHTML = '';
  DATA.countries.forEach(c => {
    const btn = document.createElement('button');
    btn.className = `tab-btn ${c.id === activeCountryId ? 'active' : ''}`;
    btn.innerHTML = `${c.flag ? c.flag + ' ' : ''}${escapeHtml(c.name)}`;
    btn.addEventListener('click', () => {
      activeCountryId = c.id;
      renderTabs();
      renderCountryPanel();
      renderGrid(document.getElementById('search-input').value.trim());
    });
    nav.appendChild(btn);
  });
}

function renderCountryPanel() {
  const country = DATA.countries.find(c => c.id === activeCountryId);
  const box = document.getElementById('general-requirements');

  let html = `<p class="text-sm text-zinc-400 mb-4">${escapeHtml(country.intro)}`;
  if (country.portalUrl) {
    html += ` <a href="${country.portalUrl}" target="_blank" rel="noopener" class="text-emerald-400">${escapeHtml(country.portal || 'Main portal ↗')}</a>`;
  }
  if (country.directoryUrl) {
    html += ` · <a href="${country.directoryUrl}" target="_blank" rel="noopener" class="text-emerald-400">${escapeHtml(country.directoryLabel || 'Browse directory ↗')}</a>`;
  }
  html += `</p>`;

  if (country.generalRequirements || country.scholarshipsNote) {
    html += `<div class="gr-panel">`;
    if (country.generalRequirements) {
      const gr = country.generalRequirements;
      html += `
        <h4>General requirements to study in ${escapeHtml(country.name)}</h4>
        <p class="gr-sub">These apply broadly across universities — each program adds its own specifics.</p>
        <ol>${gr.steps.map(s => `<li><strong>${escapeHtml(s.title)}</strong><span>${escapeHtml(s.detail)}</span></li>`).join('')}</ol>
        ${gr.sourceUrl ? `<p class="mt-2"><a href="${gr.sourceUrl}" target="_blank" rel="noopener" class="text-emerald-400 text-xs">Source ↗</a></p>` : ''}
      `;
    }
    if (country.scholarshipsNote) {
      const sn = country.scholarshipsNote;
      html += `
        <h4 class="scholarships-heading">Scholarships & funding</h4>
        <p class="text-sm text-zinc-300">${escapeHtml(sn.text)}</p>
        ${sn.sourceUrl ? `<p class="mt-2"><a href="${sn.sourceUrl}" target="_blank" rel="noopener" class="text-emerald-400 text-xs">Source ↗</a></p>` : ''}
      `;
    }
    html += `</div>`;
  }

  box.innerHTML = html;
}

/* ---------------- Grid + search ---------------- */

function renderGrid(query) {
  const grid = document.getElementById('universities-grid');
  grid.innerHTML = '';
  const q = query.toLowerCase();
  let list = [];

  if (q) {
    DATA.countries.forEach(c => {
      c.universities.forEach(uni => {
        if (uni.name.toLowerCase().includes(q) || uni.program.toLowerCase().includes(q)) {
          list.push({ type: 'detailed', uni, country: c });
        }
      });
      (c.directoryList || []).forEach(name => {
        if (name.toLowerCase().includes(q)) {
          list.push({ type: 'directory', name, country: c });
        }
      });
    });
  } else {
    const country = DATA.countries.find(c => c.id === activeCountryId);
    list = country.universities.map(uni => ({ type: 'detailed', uni, country }))
      .concat((country.directoryList || []).map(name => ({ type: 'directory', name, country })));
  }

  if (list.length === 0) {
    grid.innerHTML = `<p class="text-zinc-500 text-sm">No matches — try a different search term.</p>`;
    return;
  }

  list.forEach(item => {
    const card = document.createElement('div');
    const countryLine = q ? `<span class="card-country" style="color:${item.country.flagColor}">${item.country.flag || ''} ${escapeHtml(item.country.name)}</span>` : '';

    if (item.type === 'detailed') {
      const uni = item.uni;
      card.className = 'folder-card';
      const badgeClass = uni.verified ? 'sourced' : 'example';
      const badgeLabel = uni.verified ? 'SOURCED' : 'EXAMPLE';
      const cityLine = uni.city ? `${escapeHtml(uni.city)} — ` : '';
      const qfLine = uni.quickFacts && (uni.quickFacts.tuition || uni.quickFacts.acceptanceRate)
        ? `<p class="card-qf">${[uni.quickFacts.tuition, uni.quickFacts.acceptanceRate && 'admit ' + uni.quickFacts.acceptanceRate].filter(Boolean).join(' · ')}</p>`
        : '';
      const progCount = uni.programmes && uni.programmes.list.length
        ? `<span class="stamp directory" style="margin-left:6px;">${uni.programmes.list.length} PROGRAMMES</span>` : '';
      card.innerHTML = `
        ${countryLine}
        <h3>${escapeHtml(uni.name)}</h3>
        <p class="program">${cityLine}${escapeHtml(uni.program)}${uni.degree ? ' · ' + escapeHtml(uni.degree) : ''}</p>
        ${qfLine}
        <span class="stamp ${badgeClass}">${badgeLabel}</span>${progCount}
      `;
      card.addEventListener('click', () => openModal(uni, item.country));
    } else {
      card.className = 'folder-card directory-card';
      card.innerHTML = `
        ${countryLine}
        <h3>${escapeHtml(item.name)}</h3>
        <p class="program">Top-ranked — check official site for programme-specific requirements</p>
        <span class="stamp directory">DIRECTORY</span>
      `;
      card.addEventListener('click', () => openDirectoryModal(item.name, item.country));
    }
    grid.appendChild(card);
  });
}

/* ---------------- Modal ---------------- */

function openModal(uni, country) {
  currentModalUni = uni;
  currentModalCountry = country;

  document.getElementById('modal-country').textContent = country.name.toUpperCase();
  document.getElementById('modal-name').textContent = uni.name;
  const cityLine = uni.city ? `${uni.city} — ` : '';
  document.getElementById('modal-program').textContent =
    `${cityLine}${uni.program}${uni.degree ? ' · ' + uni.degree : ''}`;

  let html = `<p class="always-verify">⚠ Requirements change year to year and often vary by specific programme — always confirm on the official site.</p>`;

  if (uni.quickFacts) {
    const qf = uni.quickFacts;
    const rows = [
      ['Tuition', qf.tuition],
      ['Estimated selectivity', qf.acceptanceRate],
      ['Application fee', qf.applicationFee],
      ['Country ranking', qf.countryRanking],
      ['World ranking', qf.worldRanking],
      ['Fields', qf.fields]
    ].filter(([, v]) => v);
    html += `
      <div class="modal-section quick-facts">
        <h4>Quick facts</h4>
        <div class="qf-grid">
          ${rows.map(([label, val]) => `<div class="qf-cell"><span>${escapeHtml(label)}</span><strong>${escapeHtml(val)}</strong></div>`).join('')}
        </div>
        ${qf.acceptanceRate ? `<p class="caveat-line">Selectivity is a third-party estimate, not an official statistic published by the university.</p>` : ''}
      </div>
    `;
    if (qf.scholarshipNote) {
      html += `
        <div class="modal-section funding-section">
          <h4>🎓 Funding (separate from admission)</h4>
          <p>${escapeHtml(qf.scholarshipNote)}</p>
          <p class="caveat-line">Scholarships require a separate application — being admitted does not guarantee funding.</p>
        </div>
      `;
    }
  }

  if (uni.programmes) {
    const pr = uni.programmes;
    html += `
      <div class="modal-section programmes-section">
        <h4>📚 Programmes</h4>
        ${pr.list.length
          ? `<ul class="programmes-list">${pr.list.map(p => `<li>${escapeHtml(p)}</li>`).join('')}</ul>`
          : `<p class="muted">Not available in our data — check the university's official programme catalog.</p>`}
        <p class="caveat-line">${escapeHtml(pr.note)}</p>
      </div>
    `;
  }

  html += `<div class="modal-section">`;
  if (uni.requirements) {
    html += `<h4>What you'll need</h4><ul>${uni.requirements.map(r => `<li>${escapeHtml(r)}</li>`).join('')}</ul>`;
  }
  if (uni.entryQualification) {
    html += `<h4 class="mt-5">Entry qualification</h4><p>${escapeHtml(uni.entryQualification)}</p>`;
  }
  if (uni.languageRequirement) {
    html += `<h4 class="mt-5">Language requirement</h4><p>${escapeHtml(uni.languageRequirement)}</p>`;
  }
  if (uni.otherRequirements && uni.otherRequirements.length) {
    html += `<h4 class="mt-5">Other requirements</h4><ul>${uni.otherRequirements.map(r => `<li>${escapeHtml(r)}</li>`).join('')}</ul>`;
  }
  html += `</div>`;

  if (uni.entranceExam && uni.entranceExam.required) {
    const ex = uni.entranceExam;
    html += `
      <div class="modal-section">
        <h4>Entrance exam</h4>
        <p><strong>${escapeHtml(ex.type || '')}</strong>${ex.location ? ' — ' + escapeHtml(ex.location) : ''}</p>
        <p>${escapeHtml(ex.description || '')}</p>
        ${ex.scoring ? `<p class="notes">${escapeHtml(ex.scoring)}</p>` : ''}
      </div>
    `;
  }

  if (uni.eligibleCountries) {
    const ec = uni.eligibleCountries;
    html += `
      <div class="modal-section">
        <h4>Eligible territories</h4>
        <p>${escapeHtml(ec.note || '')}</p>
        <details>
          <summary>Show the ${ec.list.length} listed territories</summary>
          <p class="country-list">${ec.list.map(escapeHtml).join(', ')}</p>
        </details>
      </div>
    `;
  }

  html += `
    <div class="modal-section">
      <h4>Deadline</h4>
      <div class="deadline-box">
        <strong>Typical deadline</strong>
        ${escapeHtml(uni.deadline || 'Not specified — check the official page.')}
      </div>
      <p class="caveat-line">Deadlines vary by programme — this is a typical range, not a guaranteed date.</p>
      ${uni.notes ? `<p class="notes mt-2">${escapeHtml(uni.notes)}</p>` : ''}
    </div>
  `;

  html += renderSourceBlock(uni);

  document.getElementById('modal-content').innerHTML = html;
  document.getElementById('modal').classList.remove('hidden');
  document.getElementById('copy-checklist-btn').parentElement.style.display = 'block';
  document.body.style.overflow = 'hidden';
}

function openDirectoryModal(name, country) {
  currentModalUni = null;
  currentModalCountry = null;

  document.getElementById('modal-country').textContent = country.name.toUpperCase();
  document.getElementById('modal-name').textContent = name;
  document.getElementById('modal-program').textContent = 'Top-ranked university — full profile not yet researched';

  const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(name + ' international admissions requirements')}`;

  const html = `
    <p class="always-verify">⚠ This is a directory listing — we haven't researched this university's specific admission requirements yet.</p>
    <div class="modal-section">
      <h4>What we know</h4>
      <p>${escapeHtml(name)} is one of ${escapeHtml(country.name)}'s top-ranked universities (QS / THE / ARWU 2026 rankings).</p>
      <p class="notes mt-2">The general requirements to study in ${escapeHtml(country.name)} shown on the country page above are a reasonable starting point — but always confirm exact documents, tests, and deadlines directly with this university.</p>
    </div>
    <div class="modal-section">
      <h4>Find their admissions page</h4>
      <p><a href="${searchUrl}" target="_blank" rel="noopener">Search for ${escapeHtml(name)}'s international admissions page ↗</a></p>
    </div>
  `;

  document.getElementById('modal-content').innerHTML = html;
  document.getElementById('modal').classList.remove('hidden');
  document.getElementById('copy-checklist-btn').parentElement.style.display = 'none';
  document.body.style.overflow = 'hidden';
}

function renderSourceBlock(uni) {
  const type = uni.sourceType || (uni.sourceUrl ? 'official' : 'none');
  const badges = {
    official: { cls: 'src-official', label: '🟢 Official' },
    secondary: { cls: 'src-secondary', label: '🔵 Secondary source' },
    none: { cls: 'src-none', label: '🔴 Needs verification' }
  };
  const b = badges[type];
  const linkLabel = type === 'official' ? 'Official university source ↗' : 'Secondary source ↗';

  return `
    <div class="modal-section">
      <h4>Source & verification</h4>
      <span class="src-badge ${b.cls}">${b.label}</span>
      ${uni.sourceUrl ? `<p class="mt-2"><a href="${uni.sourceUrl}" target="_blank" rel="noopener">${linkLabel}</a></p>` : `<p class="caveat-line mt-2">No direct source link on file — cross-check with the university's own admissions page before relying on this.</p>`}
      <p class="verify-line">Last verified: ${escapeHtml(uni.lastVerified || 'Not recorded')}</p>
    </div>
  `;
}

function closeModal() {
  document.getElementById('modal').classList.add('hidden');
  document.body.style.overflow = '';
}

function copyChecklist() {
  if (!currentModalUni) return;
  const uni = currentModalUni;
  const country = currentModalCountry;
  const lines = [];

  lines.push(`${uni.name} — ${country.name}`);
  lines.push(uni.program);
  lines.push('');

  if (uni.requirements) {
    lines.push('What you\'ll need:');
    uni.requirements.forEach(r => lines.push(`- ${r}`));
    lines.push('');
  }
  if (uni.entryQualification) lines.push(`Entry qualification: ${uni.entryQualification}`, '');
  if (uni.languageRequirement) lines.push(`Language requirement: ${uni.languageRequirement}`, '');
  if (uni.otherRequirements) {
    lines.push('Other requirements:');
    uni.otherRequirements.forEach(r => lines.push(`- ${r}`));
    lines.push('');
  }
  if (uni.entranceExam && uni.entranceExam.required) {
    lines.push(`Entrance exam: ${uni.entranceExam.type} — ${uni.entranceExam.description}`, '');
  }
  lines.push(`Deadline: ${uni.deadline || 'not specified'}`);
  if (uni.sourceUrl) lines.push(`Source: ${uni.sourceUrl}`);

  const text = lines.join('\n');
  const btn = document.getElementById('copy-checklist-btn');
  const original = btn.textContent;

  navigator.clipboard.writeText(text).then(() => {
    btn.textContent = '✅ Copied!';
    setTimeout(() => { btn.textContent = original; }, 2000);
  }).catch(() => {
    btn.textContent = '⚠️ Copy failed — select the text manually';
    setTimeout(() => { btn.textContent = original; }, 2500);
  });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

init();
