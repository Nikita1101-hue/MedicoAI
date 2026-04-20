/* ── SMART RISK ENGINE ────────────────────────────────────────── */

/**
 * Multi-factor cardiovascular risk scoring engine.
 * Score 0–100 → LOW / MODERATE / HIGH / CRITICAL
 *
 * Factors:
 *  1. Heart rate scoring (ACC/AHA guidelines)
 *  2. Systolic BP scoring (JNC 8 + ACC/AHA 2017)
 *  3. Age-progressive risk weight
 *  4. Comorbidity/lifestyle multipliers
 */
function computeRiskScore(hr, bp, age = 45, comorbidities = {}) {
  let hrScore = 0, bpScore = 0, ageScore = 0, comorbScore = 0;

  // ── Heart Rate component (0–30 pts) ──────────────────────────
  if (hr < 40)       hrScore = 28;
  else if (hr <= 60) hrScore = 5;        // bradycardia – low concern
  else if (hr <= 80) hrScore = 0;        // optimal
  else if (hr <= 100) hrScore = 8;       // borderline
  else if (hr <= 110) hrScore = 16;      // tachycardia
  else if (hr <= 130) hrScore = 24;      // significant
  else                hrScore = 30;      // severe

  // ── BP component (0–40 pts) ───────────────────────────────────
  if (bp < 90)        bpScore = 25;      // hypotension
  else if (bp <= 119) bpScore = 0;       // normal
  else if (bp <= 129) bpScore = 8;       // elevated
  else if (bp <= 139) bpScore = 16;      // Stage 1
  else if (bp <= 159) bpScore = 28;      // Stage 2
  else                bpScore = 40;      // crisis

  // ── Age component (0–15 pts) ─────────────────────────────────
  if (age >= 18 && age < 35) ageScore = 0;
  else if (age < 45) ageScore = 3;
  else if (age < 55) ageScore = 6;
  else if (age < 65) ageScore = 10;
  else               ageScore = 15;

  // ── Comorbidity component (0–15 pts) ─────────────────────────
  const weights = { diabetes: 5, smoking: 4, obesity: 3, family: 2, stress: 1, sedentary: 1 };
  for (const [key, weight] of Object.entries(weights)) {
    if (comorbidities[key]) comorbScore += weight;
  }
  comorbScore = Math.min(comorbScore, 15);

  const total = Math.min(Math.round(hrScore + bpScore + ageScore + comorbScore), 100);

  let level, color;
  if (total <= 15)      { level = 'LOW';      color = '#00d4aa'; }
  else if (total <= 35) { level = 'MODERATE'; color = '#ffd166'; }
  else if (total <= 60) { level = 'HIGH';     color = '#ff8c42'; }
  else                  { level = 'CRITICAL'; color = '#ff4d6a'; }

  return { total, level, color, hrScore, bpScore, ageScore, comorbScore };
}

/** Clinical notes generator */
function getClinicalNotes(hr, bp, score) {
  const notes = [];

  if (bp >= 180) notes.push({ text: 'Hypertensive crisis — seek emergency care immediately.', color: '#ff4d6a' });
  else if (bp >= 140) notes.push({ text: `Stage 2 hypertension (${bp} mmHg). Pharmacological treatment strongly recommended.`, color: '#ff8c42' });
  else if (bp >= 130) notes.push({ text: `Stage 1 hypertension (${bp} mmHg). Lifestyle modification advised.`, color: '#ffd166' });
  else if (bp >= 120) notes.push({ text: `Elevated BP (${bp} mmHg). Monitor and reduce sodium intake.`, color: '#ffd166' });
  else notes.push({ text: `Blood pressure is within normal range (${bp} mmHg).`, color: '#00d4aa' });

  if (hr > 130) notes.push({ text: `Severe tachycardia (${hr} bpm). Investigate underlying cause.`, color: '#ff4d6a' });
  else if (hr > 100) notes.push({ text: `Tachycardia detected (${hr} bpm). Stress, dehydration, or cardiac issue suspected.`, color: '#ff8c42' });
  else if (hr < 50) notes.push({ text: `Bradycardia (${hr} bpm). May indicate athletic conditioning or conduction disorder.`, color: '#ffd166' });
  else notes.push({ text: `Heart rate is within normal range (${hr} bpm).`, color: '#00d4aa' });

  if (score.total > 60) notes.push({ text: 'Composite score indicates critical cardiovascular risk. Immediate specialist referral required.', color: '#ff4d6a' });

  return notes;
}

/** Recommendation generator */
function getRecommendation(level) {
  const recs = {
    LOW: 'Maintain current healthy habits. Continue regular physical activity, balanced diet, and annual cardiovascular screening.',
    MODERATE: 'Lifestyle modification recommended. Reduce salt intake, increase aerobic exercise to 150 min/week, and recheck vitals in 3 months.',
    HIGH: 'Clinical consultation required within 2 weeks. Initiate lifestyle changes immediately. Monitor BP daily. Pharmacotherapy evaluation advised.',
    CRITICAL: 'URGENT: Immediate medical evaluation required. Do not delay. Contact healthcare provider or emergency services now.'
  };
  return recs[level];
}

/* ── SINGLE PATIENT ANALYSIS ─────────────────────────────────── */
function analyzePatient() {
  const hr = parseInt(document.getElementById('heartRate').value) || 0;
  const bp = parseInt(document.getElementById('bp').value) || 0;
  const age = parseInt(document.getElementById('age').value) || 45;

  if (!hr || !bp) {
    alert('Please enter heart rate and blood pressure values.');
    return;
  }

  const comorbidities = {
    diabetes: document.getElementById('diabetes').checked,
    smoking:  document.getElementById('smoking').checked,
    obesity:  document.getElementById('obesity').checked,
    family:   document.getElementById('family').checked,
    stress:   document.getElementById('stress').checked,
    sedentary:document.getElementById('sedentary').checked,
  };

  const score = computeRiskScore(hr, bp, age, comorbidities);
  const notes = getClinicalNotes(hr, bp, score);
  const rec   = getRecommendation(score.level);

  // Show output
  document.getElementById('resultIdle').style.display = 'none';
  const out = document.getElementById('resultOutput');
  out.style.display = 'block';

  // Risk badge
  const badge = document.getElementById('riskBadge');
  badge.textContent = `⬤  ${score.level} RISK`;
  badge.className = `risk-badge-large risk-${score.level}`;

  // Animate score ring
  const arc = document.getElementById('scoreArc');
  const circumference = 326.7;
  const offset = circumference - (score.total / 100) * circumference;
  arc.style.stroke = score.color;
  arc.style.strokeDashoffset = circumference;
  document.getElementById('scoreNum').textContent = '0';
  document.getElementById('scoreNum').style.color = score.color;
  document.querySelector('.score-ring').style.setProperty('--ring-color', score.color);

  // Animate counter
  let current = 0;
  const interval = setInterval(() => {
    current = Math.min(current + 2, score.total);
    document.getElementById('scoreNum').textContent = current;
    arc.style.strokeDashoffset = circumference - (current / 100) * circumference;
    if (current >= score.total) clearInterval(interval);
  }, 20);

  // Breakdown bars
  const breakdownData = [
    { label: 'Heart Rate', val: score.hrScore, max: 30 },
    { label: 'Blood Pressure', val: score.bpScore, max: 40 },
    { label: 'Age Factor', val: score.ageScore, max: 15 },
    { label: 'Comorbidities', val: score.comorbScore, max: 15 },
  ];
  document.getElementById('scoreBreakdown').innerHTML = breakdownData.map(b => `
    <div class="breakdown-row">
      <span>${b.label}</span><span style="color:var(--text);font-family:'DM Mono',monospace">${b.val}/${b.max}</span>
    </div>
    <div class="breakdown-bar-wrap">
      <div class="breakdown-bar" style="width:${(b.val/b.max)*100}%;background:${score.color};"></div>
    </div>
  `).join('');

  // Clinical notes
  document.getElementById('clinicalNotes').innerHTML = notes.map(n => `
    <div class="clinical-note">
      <div class="note-dot" style="background:${n.color}"></div>
      <span>${n.text}</span>
    </div>
  `).join('');

  // Recommendation
  const recBlock = document.getElementById('recommendBlock');
  recBlock.style.borderLeftColor = score.color;
  recBlock.innerHTML = `<div class="rec-title">Clinical Recommendation</div><div class="rec-text">${rec}</div>`;

  out.classList.add('fade-up');
}

function syncSlider(inputId, sliderId, val) {
  document.getElementById(inputId).value = val;
  liveUpdate();
}
function liveUpdate() {
  const hrVal = parseInt(document.getElementById('heartRate').value);
  const bpVal = parseInt(document.getElementById('bp').value);
  if (!isNaN(hrVal)) document.getElementById('hrSlider').value = hrVal;
  if (!isNaN(bpVal)) document.getElementById('bpSlider').value = bpVal;
}

/* ── POPULATION ANALYSIS ─────────────────────────────────────── */
const PATIENTS = PATIENTS_RAW.map(p => {
  const s = computeRiskScore(p.hr, p.bp);
  return { ...p, score: s.total, level: s.level, color: s.color };
});

function buildKPIs() {
  const counts = { LOW: 0, MODERATE: 0, HIGH: 0, CRITICAL: 0 };
  PATIENTS.forEach(p => counts[p.level]++);
  const total = PATIENTS.length;
  const avgBP = Math.round(PATIENTS.reduce((a,p) => a+p.bp, 0) / total);
  const avgHR = Math.round(PATIENTS.reduce((a,p) => a+p.hr, 0) / total);

  document.getElementById('kpiRow').innerHTML = `
    <div class="kpi-card">
      <div class="kpi-label">Total Patients</div>
      <div class="kpi-value kpi-accent">${total}</div>
      <div class="kpi-sub">in dataset</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Critical / High Risk</div>
      <div class="kpi-value kpi-red">${counts.CRITICAL + counts.HIGH}</div>
      <div class="kpi-sub">${Math.round((counts.CRITICAL+counts.HIGH)/total*100)}% of patients</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Avg Heart Rate</div>
      <div class="kpi-value kpi-orange">${avgHR}</div>
      <div class="kpi-sub">bpm population avg</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Avg Systolic BP</div>
      <div class="kpi-value kpi-yellow">${avgBP}</div>
      <div class="kpi-sub">mmHg population avg</div>
    </div>
  `;
}

/* ── CHARTS (vanilla canvas — no CDN dependency) ─────────────── */

function drawRiskDonut() {
  const canvas = document.getElementById('riskChart');
  const ctx = canvas.getContext('2d');
  const W = canvas.offsetWidth || 400;
  canvas.width = W; canvas.height = 260;

  const counts = { LOW: 0, MODERATE: 0, HIGH: 0, CRITICAL: 0 };
  PATIENTS.forEach(p => counts[p.level]++);
  const total = PATIENTS.length;

  const colors = { LOW:'#00d4aa', MODERATE:'#ffd166', HIGH:'#ff8c42', CRITICAL:'#ff4d6a' };
  const cx = W / 2, cy = 120, R = 90, r = 54;

  ctx.clearRect(0,0,W,260);
  let angle = -Math.PI / 2;

  Object.entries(counts).forEach(([level, count]) => {
    const slice = (count / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, R, angle, angle + slice);
    ctx.closePath();
    ctx.fillStyle = colors[level];
    ctx.fill();
    angle += slice;
  });

  // hole
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--surface').trim() || '#161b24';
  ctx.fill();

  // center text
  ctx.fillStyle = '#e8edf5';
  ctx.font = 'bold 28px DM Mono, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(total, cx, cy + 4);
  ctx.font = '11px Syne, sans-serif';
  ctx.fillStyle = '#5a6a80';
  ctx.fillText('patients', cx, cy + 20);

  // legend
  let ly = 230;
  Object.entries(counts).forEach(([level, count]) => {
    const x = W / 2 - 120 + Object.keys(counts).indexOf(level) * 62;
    ctx.fillStyle = colors[level];
    ctx.fillRect(x, ly, 10, 10);
    ctx.fillStyle = '#9aabbe';
    ctx.font = '10px Syne, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${level.slice(0,3)} ${count}`, x + 13, ly + 9);
  });
}

function drawScatter() {
  const canvas = document.getElementById('scatterChart');
  const ctx = canvas.getContext('2d');
  const W = canvas.offsetWidth || 400, H = 260;
  canvas.width = W; canvas.height = H;

  const PAD = { top: 20, right: 20, bottom: 40, left: 50 };
  const cW = W - PAD.left - PAD.right;
  const cH = H - PAD.top - PAD.bottom;

  const hrMin = 55, hrMax = 125, bpMin = 100, bpMax = 175;

  // grid
  ctx.strokeStyle = '#252d3d'; ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = PAD.top + (i / 4) * cH;
    ctx.beginPath(); ctx.moveTo(PAD.left, y); ctx.lineTo(PAD.left + cW, y); ctx.stroke();
  }

  // axes labels
  ctx.fillStyle = '#5a6a80'; ctx.font = '10px DM Mono, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('Heart Rate (bpm)', PAD.left + cW/2, H - 5);
  ctx.save(); ctx.translate(12, PAD.top + cH/2); ctx.rotate(-Math.PI/2);
  ctx.fillText('Systolic BP (mmHg)', 0, 0); ctx.restore();

  // threshold lines
  const hrThX = PAD.left + ((100 - hrMin) / (hrMax - hrMin)) * cW;
  const bpThY = PAD.top + ((bpMax - 140) / (bpMax - bpMin)) * cH;
  ctx.setLineDash([4,4]); ctx.strokeStyle = 'rgba(255,77,106,0.4)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(hrThX, PAD.top); ctx.lineTo(hrThX, PAD.top + cH); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(PAD.left, bpThY); ctx.lineTo(PAD.left + cW, bpThY); ctx.stroke();
  ctx.setLineDash([]);

  // dots
  PATIENTS.forEach(p => {
    const x = PAD.left + ((p.hr - hrMin) / (hrMax - hrMin)) * cW;
    const y = PAD.top  + ((bpMax - p.bp) / (bpMax - bpMin)) * cH;
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fillStyle = p.color + 'cc';
    ctx.fill();
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 1;
    ctx.stroke();
  });
}

function drawHRChart() {
  const canvas = document.getElementById('hrChart');
  const ctx = canvas.getContext('2d');
  const W = canvas.offsetWidth || 800, H = 200;
  canvas.width = W; canvas.height = H;

  const PAD = { top: 15, right: 20, bottom: 30, left: 50 };
  const cW = W - PAD.left - PAD.right;
  const cH = H - PAD.top - PAD.bottom;

  const sorted = [...PATIENTS].sort((a,b) => a.id - b.id);
  const barW = Math.max(2, (cW / sorted.length) - 2);
  const maxVal = 140;

  // baseline
  ctx.strokeStyle = '#252d3d'; ctx.lineWidth = 1;
  const baseY = PAD.top + cH;
  ctx.beginPath(); ctx.moveTo(PAD.left, baseY); ctx.lineTo(PAD.left + cW, baseY); ctx.stroke();

  // threshold line at 100 bpm
  const thY = PAD.top + (1 - 100/maxVal) * cH;
  ctx.setLineDash([4,4]); ctx.strokeStyle = 'rgba(255,140,66,0.5)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(PAD.left, thY); ctx.lineTo(PAD.left + cW, thY); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ff8c42'; ctx.font = '9px DM Mono, monospace';
  ctx.textAlign = 'left'; ctx.fillText('100 bpm', PAD.left + 4, thY - 3);

  sorted.forEach((p, i) => {
    const x = PAD.left + (i / sorted.length) * cW;
    const barH = (p.hr / maxVal) * cH;
    const y = baseY - barH;

    // gradient bar
    const grad = ctx.createLinearGradient(0, y, 0, baseY);
    grad.addColorStop(0, p.color);
    grad.addColorStop(1, p.color + '22');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, barW, barH);
  });

  // y-axis labels
  ctx.fillStyle = '#5a6a80'; ctx.font = '9px DM Mono, monospace';
  ctx.textAlign = 'right';
  [0,50,100,130].forEach(v => {
    const y2 = PAD.top + (1 - v/maxVal) * cH;
    ctx.fillText(v, PAD.left - 5, y2 + 3);
  });
}

/* ── PATIENT TABLE ────────────────────────────────────────────── */
let currentFilter = 'ALL';
let sortKey = null, sortDir = 1;

function buildTable(data) {
  const tbody = document.getElementById('tableBody');
  const statusMap = {
    LOW: { label: 'Stable', dot: '#00d4aa' },
    MODERATE: { label: 'Monitor', dot: '#ffd166' },
    HIGH: { label: 'Review', dot: '#ff8c42' },
    CRITICAL: { label: 'Urgent', dot: '#ff4d6a' },
  };

  tbody.innerHTML = data.map(p => {
    const st = statusMap[p.level];
    return `
      <tr>
        <td class="pid">PT-${p.id}</td>
        <td>${p.hr} bpm</td>
        <td>${p.bp} mmHg</td>
        <td><span style="font-family:'DM Mono',monospace;color:${p.color}">${p.score}</span></td>
        <td><span class="risk-pill risk-${p.level}">${p.level}</span></td>
        <td>
          <span style="display:inline-flex;align-items:center;gap:5px;font-size:0.8rem;color:${st.dot}">
            <span style="width:7px;height:7px;border-radius:50%;background:${st.dot};display:inline-block"></span>
            ${st.label}
          </span>
        </td>
      </tr>
    `;
  }).join('');
}

function getFilteredData() {
  const search = document.getElementById('tableSearch').value.toLowerCase();
  return PATIENTS.filter(p => {
    const matchFilter = currentFilter === 'ALL' || p.level === currentFilter;
    const matchSearch = !search || `pt-${p.id}`.includes(search) || p.level.toLowerCase().includes(search);
    return matchFilter && matchSearch;
  });
}

function filterTable() { buildTable(getFilteredData()); }

function filterRisk(level, btn) {
  currentFilter = level;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  filterTable();
}

function sortTable(key) {
  if (sortKey === key) sortDir *= -1; else { sortKey = key; sortDir = 1; }
  const keyMap = { hr: 'hr', bp: 'bp', score: 'score' };
  const filtered = getFilteredData().sort((a,b) => (a[keyMap[key]] - b[keyMap[key]]) * sortDir);
  buildTable(filtered);
}

/* ── INIT ─────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  buildKPIs();
  buildTable(PATIENTS);

  // Lazy-render charts when section is visible
  const observer = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        drawRiskDonut();
        drawScatter();
        drawHRChart();
        observer.disconnect();
      }
    });
  }, { threshold: 0.2 });
  observer.observe(document.getElementById('dashboard'));

  // Re-render charts on resize
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      drawRiskDonut(); drawScatter(); drawHRChart();
    }, 200);
  });
});
