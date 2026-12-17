(function () {
  const DEFAULT_VERSION = 'v1.0 • Appendix 4 (SI Antibiotic Guidelines)';
  const CSV_FILE = 'renal-dosing.csv';
  const CACHE_NAME = 'clinical-hub-cache';

  const root = document.getElementById('renalApp');
  if (!root) return;

  const $ = (id) => root.querySelector('#' + id);
  let RENAL_DATA = [];
  let names = [];
  let selected = '';
  let csvVersion = DEFAULT_VERSION;

  function text(node, str) {
    if (node) node.textContent = str;
  }

  function createEl(tag, klass, content) {
    const el = document.createElement(tag);
    if (klass) el.className = klass;
    if (content !== undefined) el.textContent = content;
    return el;
  }

  function updateOnlineStatus() {
    const netStatus = $('netStatus');
    const syncBtn = $('syncBtn');
    if (navigator.onLine) {
      text(netStatus, 'Online');
      netStatus.classList.remove('offline');
      syncBtn.disabled = false;
    } else {
      text(netStatus, 'Offline Mode');
      netStatus.classList.add('offline');
      syncBtn.disabled = true;
    }
  }
  window.addEventListener('online', updateOnlineStatus);
  window.addEventListener('offline', updateOnlineStatus);
  updateOnlineStatus();

  function updateVersionSubtitle() {
    const savedSync = localStorage.getItem('renal_last_synced');
    text(
      $('versionText'),
      savedSync ? `${csvVersion} • Synced ${savedSync}` : csvVersion
    );
  }

  function parseCSV(csvText) {
    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;

    for (let i = 0; i < csvText.length; i++) {
      const ch = csvText[i];
      const next = csvText[i + 1];

      if (inQuotes) {
        if (ch === '"' && next === '"') {
          field += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          field += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field);
        field = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
    if (field !== '' || row.length > 0) {
      row.push(field);
      rows.push(row);
    }
    return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
  }

  function buildDataset(csvText) {
    const rows = parseCSV(csvText);
    if (rows.length < 2) return [];

    let headerRowIndex = 0;
    if ((rows[0][0] || '').trim().toLowerCase() === 'version') {
      const vVal = (rows[0][1] || '').trim();
      if (vVal) csvVersion = vVal;
      headerRowIndex = 1;
    }

    if (rows.length <= headerRowIndex + 1) return [];

    const headers = rows[headerRowIndex].map((h) => h.trim().toLowerCase());
    const idx = (col) => headers.indexOf(col);
    const map = new Map();

    for (let i = headerRowIndex + 1; i < rows.length; i++) {
      const r = rows[i];
      const name = (r[idx('name')] || '').trim();
      if (!name) continue;

      if (!map.has(name)) {
        map.set(name, {
          name,
          bands: [],
          hd: null,
          pd: null,
          note: '',
          simple: null
        });
      }

      const drug = map.get(name);
      const bandLabel = (r[idx('band_label')] || '').trim();
      const rec = (r[idx('recommendation')] || '').trim();
      const minRaw = (r[idx('min_crcl')] || '').trim();
      const maxRaw = (r[idx('max_crcl')] || '').trim();
      const incRaw = (r[idx('inclusive_max')] || '').trim().toUpperCase();
      const hd = (r[idx('hd')] || '').trim();
      const pd = (r[idx('pd')] || '').trim();
      const note = (r[idx('note')] || '').trim();
      const simple = (r[idx('simple')] || '').trim();

      if (hd) drug.hd = hd;
      if (pd) drug.pd = pd;
      if (note) drug.note = note;
      if (simple) drug.simple = simple;

      if (bandLabel && rec) {
        const minVal = minRaw === '' ? 0 : Number(minRaw);
        const maxVal = maxRaw === '' ? null : Number(maxRaw);
        const incMax = incRaw === 'TRUE' || incRaw === '1' || incRaw === 'YES';
        drug.bands.push([bandLabel, rec, minVal, maxVal, incMax]);
      }
    }

    return Array.from(map.values());
  }

  function updateOptions() {
    const rawQ = $('lookup').value;
    $('clearSearch').hidden = rawQ.length === 0;

    const q = rawQ.trim().toLowerCase();
    const filtered = names.filter((d) => d.name.toLowerCase().includes(q));
    const sel = $('drug');
    const prior = selected;

    sel.replaceChildren();

    if (!filtered.length) {
      sel.appendChild(new Option('No matching medicines', ''));
      selected = '';
    } else {
      for (const d of filtered) {
        sel.appendChild(new Option(d.name, d.name));
      }
      selected = filtered.some((d) => d.name === prior) ? prior : filtered[0].name;
      sel.value = selected;
    }

    text($('count'), filtered.length + ' of ' + names.length + ' medicines');
    render();
  }

  function getRenalBand(drug, val) {
    return (
      drug.bands.find(
        (b) =>
          (b[0].startsWith('>') ? val > b[2] : val >= b[2]) &&
          (b[3] === null || (b[4] ? val <= b[3] : val < b[3]))
      ) || null
    );
  }

  function render() {
    const d = RENAL_DATA.find((x) => x.name === $('drug').value);

    if (!d) {
      text($('drugTitle'), 'No matching medicine');
      text($('recommendation'), 'Try a different search.');
      $('bands').replaceChildren();
      $('dialysisInfo').replaceChildren();
      $('notes').replaceChildren();
      return;
    }

    selected = d.name;
    text($('drugTitle'), d.name);

    const mode = $('modality').value;
    const isDialysis = mode !== 'crcl';

    $('crclWrap').hidden = isDialysis;
    text(
      $('modeBadge'),
      mode === 'hd' ? 'Haemodialysis' : mode === 'pd' ? 'Peritoneal dialysis' : 'CrCl-based'
    );

    let band = null;
    let rec = '';
    let label = '';

    if (isDialysis) {
      rec = d.simple && !d[mode] ? d.simple : d[mode] || d.simple || 'No dialysis guidance available';
      label = mode === 'hd' ? 'Intermittent haemodialysis' : 'Peritoneal dialysis';
    } else if (d.simple) {
      rec = d.simple;
      label = 'Any CrCl — see notes';
    } else {
      const raw = $('crcl').value.trim();
      const v = Number(raw);
      if (raw === '' || !Number.isFinite(v) || v < 0 || v > 300) {
        rec = 'Enter a valid CrCl between 0 and 300 mL/min.';
        label = 'CrCl required';
      } else {
        band = getRenalBand(d, v);
        rec = band ? band[1] : 'No unambiguous recommendation at this CrCl. Check the original guideline.';
        label = band ? 'CrCl ' + band[0] + ' mL/min' : 'Boundary or range not specified';
      }
    }

    text($('recommendation'), rec);
    text($('bandName'), label);

    const bandsContainer = $('bands');
    bandsContainer.replaceChildren();
    if (d.simple) {
      bandsContainer.appendChild(createEl('div', 'mini', d.simple));
    } else {
      for (const b of d.bands) {
        const row = createEl('div', 'band' + (band === b ? ' active' : ''));
        row.appendChild(createEl('strong', '', b[0] + ' mL/min'));
        row.appendChild(createEl('span', '', b[1]));
        bandsContainer.appendChild(row);
      }
    }

    const dialysisContainer = $('dialysisInfo');
    dialysisContainer.replaceChildren();
    const dialysisRows = [
      ['Intermittent haemodialysis', d.hd || d.simple || 'Not specified'],
      ['Peritoneal dialysis', d.pd || d.simple || 'Not specified']
    ];
    for (const [lab, val] of dialysisRows) {
      const p = createEl('p');
      p.appendChild(createEl('strong', '', lab + ': '));
      p.appendChild(document.createTextNode(val));
      dialysisContainer.appendChild(p);
    }

    const notesContainer = $('notes');
    notesContainer.replaceChildren();
    if (d.note) {
      const note = createEl('div', 'caution');
      note.appendChild(createEl('strong', '', 'Important: '));
      note.appendChild(document.createTextNode(d.note));
      notesContainer.appendChild(note);
    }
    if (!band && !d.simple && !isDialysis && $('crcl').value.trim() !== '' && rec.startsWith('No unambiguous')) {
      const boundaryNote = createEl(
        'div',
        'caution',
        'The original source contains an uncovered or conflicting numerical boundary. Seek pharmacy review.'
      );
      notesContainer.appendChild(boundaryNote);
    }
  }

  async function loadDatabase(forceNetwork = false) {
    const syncBtn = $('syncBtn');
    const syncMsg = $('syncMsg');

    if (forceNetwork) {
      if (!navigator.onLine) return;
      syncBtn.disabled = true;
      text(syncMsg, 'Syncing...');
    }

    try {
      const url = forceNetwork ? `${CSV_FILE}?t=${Date.now()}` : CSV_FILE;
      const res = await fetch(url, forceNetwork ? { cache: 'no-store' } : {});
      if (!res.ok) throw new Error('HTTP ' + res.status);

      const csvText = await res.text();
      RENAL_DATA = buildDataset(csvText);
      names = RENAL_DATA.slice().sort((a, b) => a.name.localeCompare(b.name));
      updateVersionSubtitle();
      updateOptions();

      if (forceNetwork) {
        if ('caches' in window) {
          const cache = await caches.open(CACHE_NAME);
          const filesToCache = [
            './renal-dosing.html',
            './renal-dosing.css',
            './renal-app.js',
            './renal-dosing.csv'
          ];
          await Promise.allSettled(
            filesToCache.map(async (f) => {
              const r = await fetch(f + '?t=' + Date.now(), { cache: 'no-store' });
              if (r.ok) await cache.put(f, r.clone());
            })
          );
        }

        const nowStr = new Date().toLocaleDateString(undefined, {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });
        localStorage.setItem('renal_last_synced', nowStr);
        updateVersionSubtitle();
        text(syncMsg, 'Updated ✓');
        setTimeout(() => text(syncMsg, ''), 3000);
      }
    } catch (e) {
      if (forceNetwork) {
        text(syncMsg, 'Sync error');
        setTimeout(() => text(syncMsg, ''), 3000);
      } else {
        text($('drugTitle'), 'Unable to load dosing data');
        text(
          $('recommendation'),
          'Could not load renal-dosing.csv. Ensure you are viewing via a web server or synced offline cache.'
        );
      }
    } finally {
      if (forceNetwork) syncBtn.disabled = false;
    }
  }

  $('lookup').addEventListener('input', updateOptions);
  $('clearSearch').addEventListener('click', () => {
    $('lookup').value = '';
    $('lookup').focus();
    updateOptions();
  });
  $('drug').addEventListener('change', () => {
    selected = $('drug').value;
    render();
  });
  $('modality').addEventListener('change', render);
  $('crcl').addEventListener('input', render);
  $('syncBtn').addEventListener('click', () => loadDatabase(true));

  loadDatabase(false);
})();
