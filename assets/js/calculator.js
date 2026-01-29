/* ============================================
   WAVELENGTH CALCULATOR - MAIN JAVASCRIPT
   ============================================ */

// Physical Constants
const CONSTANTS = {
  c: 299792458,           // Speed of light (m/s)
  h: 6.62607015e-34,      // Planck constant (J·s)
  hEv: 4.135667696e-15,   // Planck constant (eV·s)
  soundAir: 343,          // Speed of sound in air at 20°C (m/s)
  soundWater: 1480,       // Speed of sound in water (m/s)
  soundSteel: 5960,       // Speed of sound in steel (m/s)
  electronMass: 9.1093837e-31,  // kg
  protonMass: 1.6726219e-27,    // kg
  neutronMass: 1.6749275e-27    // kg
};

// Unit conversions
const FREQ_UNITS = {
  'Hz': 1,
  'kHz': 1e3,
  'MHz': 1e6,
  'GHz': 1e9,
  'THz': 1e12
};

const LENGTH_UNITS = {
  'm': 1,
  'cm': 1e-2,
  'mm': 1e-3,
  'μm': 1e-6,
  'nm': 1e-9,
  'Å': 1e-10,
  'km': 1e3,
  'ft': 0.3048,
  'in': 0.0254
};

const ENERGY_UNITS = {
  'eV': 1,
  'keV': 1e3,
  'MeV': 1e6,
  'J': 6.242e18
};

// EM Spectrum ranges (wavelength in meters)
const EM_SPECTRUM = {
  gamma: { max: 1e-11, label: 'γ' },
  xray: { min: 1e-11, max: 1e-8, label: 'X-ray' },
  uv: { min: 1e-8, max: 4e-7, label: 'UV' },
  visible: { min: 4e-7, max: 7e-7, label: 'Visible' },
  ir: { min: 7e-7, max: 1e-3, label: 'IR' },
  micro: { min: 1e-3, max: 1, label: 'μWave' },
  radio: { min: 1, label: 'Radio' }
};

// Visible light colors
const VISIBLE_COLORS = [
  { min: 380, max: 450, name: 'Violet', color: '#8B00FF' },
  { min: 450, max: 485, name: 'Blue', color: '#0000FF' },
  { min: 485, max: 500, name: 'Cyan', color: '#00FFFF' },
  { min: 500, max: 565, name: 'Green', color: '#00FF00' },
  { min: 565, max: 590, name: 'Yellow', color: '#FFFF00' },
  { min: 590, max: 625, name: 'Orange', color: '#FFA500' },
  { min: 625, max: 780, name: 'Red', color: '#FF0000' }
];

// --- Thousands separator formatting for inputs ---
function stripCommas(str) {
  return str.toString().replace(/,/g, '');
}

function addCommas(str) {
  const parts = stripCommas(str).split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return parts.join('.');
}

function getInputValue(id) {
  const el = document.getElementById(id);
  if (!el) return 0;
  return parseFloat(stripCommas(el.value)) || 0;
}

function setupInputFormatting() {
  const ids = [
    'wave-speed', 'wave-freq', 'wave-wavelength',
    'particle-velocity', 'custom-mass',
    'photon-energy', 'energy-wavelength',
    'sound-freq', 'sound-temp', 'custom-sound-speed',
    'antenna-freq', 'velocity-factor',
    'wn-wavelength', 'wn-value'
  ];
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    // Format on blur
    el.addEventListener('blur', () => {
      const raw = stripCommas(el.value);
      if (raw === '' || isNaN(raw)) return;
      el.value = addCommas(raw);
    });
    // Allow only digits, decimal, minus, and commas while typing
    el.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.key.length > 1) return; // allow control keys
      if (!/[\d.\-,]/.test(e.key)) e.preventDefault();
    });
    // Format initial values
    const raw = stripCommas(el.value);
    if (raw !== '' && !isNaN(raw)) el.value = addCommas(raw);
  });
}

// Initialize
document.addEventListener('DOMContentLoaded', init);

function init() {
  setupTabs();
  setupCalculateButtons();
  setupInputFormatting();
  setupWaveSolveToggle();
  setupEnergySolveToggle();
  setupFAQ();
  setupMobileNav();
}

function setupTabs() {
  document.querySelectorAll('.calc-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const tabId = tab.dataset.tab;
      document.querySelectorAll('.calc-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      document.querySelectorAll('.calc-panel').forEach(p => p.classList.remove('active'));
      document.getElementById(`panel-${tabId}`).classList.add('active');
    });
  });
}

function setupCalculateButtons() {
  document.getElementById('calc-wave-btn')?.addEventListener('click', calculateWave);
  document.getElementById('calc-debroglie-btn')?.addEventListener('click', calculateDeBroglie);
  document.getElementById('calc-energy-btn')?.addEventListener('click', calculateEnergy);
  document.getElementById('calc-sound-btn')?.addEventListener('click', calculateSound);
  document.getElementById('calc-antenna-btn')?.addEventListener('click', calculateAntenna);
  document.getElementById('calc-wavenumber-btn')?.addEventListener('click', calculateWavenumber);
}

function setupWaveSolveToggle() {
  const radios = document.querySelectorAll('input[name="wave-solve"]');
  radios.forEach(r => r.addEventListener('change', updateWaveInputs));
  updateWaveInputs(); // set initial state
}

function updateWaveInputs() {
  const solveFor = document.querySelector('input[name="wave-solve"]:checked')?.value || 'wavelength';
  const speedGroup = document.getElementById('wave-speed-group');
  const freqGroup = document.getElementById('wave-freq-group');
  const wavGroup = document.getElementById('wave-wavelength-group');
  const formula = document.querySelector('#panel-wave .formula');
  const formulaDesc = document.querySelector('#panel-wave .formula-description');

  // Show the two inputs needed, hide the one being solved for
  if (solveFor === 'wavelength') {
    speedGroup.style.display = '';
    freqGroup.style.display = '';
    wavGroup.style.display = 'none';
    formula.textContent = 'λ = v / f';
    formulaDesc.textContent = 'Wavelength = Wave Speed ÷ Frequency';
  } else if (solveFor === 'frequency') {
    speedGroup.style.display = '';
    freqGroup.style.display = 'none';
    wavGroup.style.display = '';
    formula.textContent = 'f = v / λ';
    formulaDesc.textContent = 'Frequency = Wave Speed ÷ Wavelength';
  } else {
    speedGroup.style.display = 'none';
    freqGroup.style.display = '';
    wavGroup.style.display = '';
    formula.textContent = 'v = λ × f';
    formulaDesc.textContent = 'Wave Speed = Wavelength × Frequency';
  }
}

function setupEnergySolveToggle() {
  const radios = document.querySelectorAll('input[name="energy-solve"]');
  radios.forEach(r => r.addEventListener('change', updateEnergyInputs));
  updateEnergyInputs();
}

function updateEnergyInputs() {
  const solveFor = document.querySelector('input[name="energy-solve"]:checked')?.value || 'wavelength';
  const energyGroup = document.getElementById('energy-energy-group');
  const wavGroup = document.getElementById('energy-wavelength-group');
  const formula = document.querySelector('#panel-energy .formula');
  const formulaDesc = document.querySelector('#panel-energy .formula-description');

  if (solveFor === 'wavelength') {
    energyGroup.style.display = '';
    wavGroup.style.display = 'none';
    formula.textContent = 'λ = hc / E';
    formulaDesc.textContent = 'Wavelength = (Planck constant × Speed of light) ÷ Energy';
  } else {
    energyGroup.style.display = 'none';
    wavGroup.style.display = '';
    formula.textContent = 'E = hc / λ';
    formulaDesc.textContent = 'Energy = (Planck constant × Speed of light) ÷ Wavelength';
  }
}

// ============================================
// TAB 1: WAVE BASICS (λ = v/f)
// ============================================
function calculateWave() {
  const solveFor = document.querySelector('input[name="wave-solve"]:checked')?.value || 'wavelength';
  const useLight = document.getElementById('use-light-speed')?.checked;
  
  let speed = useLight ? CONSTANTS.c : (getInputValue('wave-speed') || CONSTANTS.c);
  let freq = getInputValue('wave-freq');
  const freqUnit = document.getElementById('wave-freq-unit')?.value || 'Hz';
  let wavelength = getInputValue('wave-wavelength');
  const wavelengthUnit = document.getElementById('wave-wavelength-unit')?.value || 'm';
  
  // Convert to base units
  freq = freq * FREQ_UNITS[freqUnit];
  wavelength = wavelength * LENGTH_UNITS[wavelengthUnit];
  
  let result, resultLabel, resultUnit;
  
  if (solveFor === 'wavelength') {
    if (freq <= 0) { alert('Please enter a valid frequency'); return; }
    wavelength = speed / freq;
    result = wavelength;
    resultLabel = 'Wavelength (λ)';
  } else if (solveFor === 'frequency') {
    if (wavelength <= 0) { alert('Please enter a valid wavelength'); return; }
    freq = speed / wavelength;
    result = freq;
    resultLabel = 'Frequency (f)';
  } else {
    if (freq <= 0 || wavelength <= 0) { alert('Please enter valid frequency and wavelength'); return; }
    speed = freq * wavelength;
    result = speed;
    resultLabel = 'Wave Speed (v)';
  }
  
  displayWaveResults(solveFor, { wavelength, freq, speed }, useLight);
}

function displayWaveResults(solveFor, values, isLight) {
  const section = document.getElementById('wave-results');
  if (!section) return;

  const { wavelength, freq, speed } = values;

  // Primary result
  let primaryValue, primaryUnits;
  if (solveFor === 'wavelength') {
    primaryValue = formatWavelength(wavelength);
    primaryUnits = getWavelengthUnits(wavelength);
    document.getElementById('wave-result-label').textContent = 'Wavelength (λ)';
  } else if (solveFor === 'frequency') {
    primaryValue = formatFrequency(freq);
    primaryUnits = getFrequencyUnits(freq);
    document.getElementById('wave-result-label').textContent = 'Frequency (f)';
  } else {
    primaryValue = formatNumber(speed) + ' m/s';
    primaryUnits = [formatScientific(speed) + ' m/s'];
    document.getElementById('wave-result-label').textContent = 'Wave Speed (v)';
  }

  document.getElementById('wave-result-value').textContent = primaryValue;
  document.getElementById('wave-result-units').innerHTML = primaryUnits.map(u => `<span class="result-unit">${u}</span>`).join('');

  // Secondary results
  document.getElementById('wave-result-wavelength').textContent = formatWavelength(wavelength);
  document.getElementById('wave-result-freq').textContent = formatFrequency(freq);
  document.getElementById('wave-result-speed').textContent = formatNumber(speed) + ' m/s';

  // EM Spectrum classification (if light speed)
  const emClass = getEMClassification(wavelength);
  const colorInfo = getVisibleColor(wavelength);

  document.getElementById('wave-em-class').textContent = emClass;

  const colorSwatch = document.getElementById('wave-color-swatch');
  if (colorInfo && isLight) {
    colorSwatch.style.display = 'block';
    colorSwatch.style.background = colorInfo.color;
    colorSwatch.textContent = colorInfo.name + ' light';
  } else {
    colorSwatch.style.display = 'none';
  }

  // Update EM spectrum marker
  if (isLight) {
    updateEMSpectrum(wavelength);
  }

  // Draw wave
  drawWave(wavelength, freq);

  // Generate enhanced report
  const photonEnergy = isLight ? (CONSTANTS.hEv * speed / wavelength) : null;
  const period = 1 / freq;

  // Input summary
  const inputSummary = createInputSummaryTable([
    { label: 'Solving for', value: solveFor === 'wavelength' ? 'Wavelength' : solveFor === 'frequency' ? 'Frequency' : 'Wave Speed' },
    { label: 'Wave speed', value: isLight ? 'Speed of light (c)' : formatNumber(speed) + ' m/s' },
    { label: solveFor === 'wavelength' ? 'Input frequency' : solveFor === 'frequency' ? 'Input wavelength' : 'Input values',
      value: solveFor === 'wavelength' ? formatFrequency(freq) : solveFor === 'frequency' ? formatWavelength(wavelength) : formatFrequency(freq) + ' × ' + formatWavelength(wavelength) }
  ]);

  // Key results
  const keyResults = [
    { label: 'Wavelength (λ)', value: formatWavelength(wavelength), reference: getWavelengthUnits(wavelength).join(' | ') },
    { label: 'Frequency (f)', value: formatFrequency(freq), reference: formatScientific(freq) + ' Hz' },
    { label: 'Wave Speed (v)', value: formatNumber(speed) + ' m/s', reference: isLight ? 'Speed of light' : '' },
    { label: 'Period (T)', value: period > 1e-6 ? (period * 1e6).toFixed(3) + ' μs' : formatScientific(period) + ' s', reference: '1/f' }
  ];
  if (photonEnergy) {
    keyResults.push({ label: 'Photon Energy', value: photonEnergy.toFixed(4) + ' eV', reference: formatScientific(photonEnergy * 1.602e-19) + ' J' });
  }
  keyResults.push({ label: 'EM Classification', value: emClass, reference: colorInfo ? colorInfo.name + ' light' : '' });

  const highlightIdx = solveFor === 'wavelength' ? 0 : solveFor === 'frequency' ? 1 : 2;
  const keyResultsTable = createKeyResultsTable(keyResults, highlightIdx);

  // Visual bar
  const emPosition = getEMPositionPercent(wavelength);
  const visualBar = isLight ? createVisualBar(
    'Position on Electromagnetic Spectrum',
    emPosition,
    ['Gamma', 'X-ray', 'UV', 'Visible', 'IR', 'Microwave', 'Radio'],
    'gradient-em'
  ) : '';

  // Tips
  const tips = [
    { icon: 'lightbulb', title: 'Inverse Relationship', text: 'Wavelength and frequency are inversely proportional: higher frequency = shorter wavelength.' },
    { icon: 'zap', title: 'Quick Mental Math', text: 'For EM waves: λ(m) ≈ 300/f(MHz). Works great for radio frequencies.' }
  ];
  if (isLight && colorInfo) {
    tips.push({ icon: 'target', title: 'Visible Light', text: `Your wavelength falls in the ${colorInfo.name.toLowerCase()} region of visible light (400-700 nm).` });
  }
  if (photonEnergy && photonEnergy > 3.1) {
    tips.push({ icon: 'alert', title: 'High Energy', text: 'This photon energy can cause molecular damage (UV and beyond).' });
  }
  tips.push({ icon: 'book', title: 'Learn More', text: 'See our guide on electromagnetic spectrum wavelengths for practical applications.' });

  const tipsSection = createTipsSection(tips);

  // What this means
  let meaningContent = '';
  if (isLight) {
    if (emClass === 'Visible light') {
      meaningContent = `<p>Your calculated wavelength of <strong>${formatWavelength(wavelength)}</strong> is within the visible spectrum that human eyes can detect. This corresponds to <strong>${colorInfo ? colorInfo.name.toLowerCase() : ''} light</strong>.</p><p>At ${formatFrequency(freq)}, this electromagnetic radiation carries ${photonEnergy ? photonEnergy.toFixed(2) : '--'} eV per photon—enough energy for photochemistry but not ionization.</p>`;
    } else if (emClass === 'Radio waves') {
      meaningContent = `<p>Your wavelength of <strong>${formatWavelength(wavelength)}</strong> falls in the radio wave region. These are used for broadcasting, WiFi, and communication.</p><p>Radio photons carry very low energy (${photonEnergy ? formatScientific(photonEnergy) : '--'} eV) and pass harmlessly through most materials.</p>`;
    } else if (emClass === 'Gamma rays' || emClass === 'X-rays') {
      meaningContent = `<p>Your wavelength of <strong>${formatWavelength(wavelength)}</strong> is in the ${emClass.toLowerCase()} region—high-energy ionizing radiation.</p><p>These photons carry ${photonEnergy ? (photonEnergy > 1000 ? (photonEnergy/1000).toFixed(2) + ' keV' : photonEnergy.toFixed(2) + ' eV') : '--'} of energy, enough to ionize atoms and break chemical bonds. Used in medical imaging and cancer treatment.</p>`;
    } else {
      meaningContent = `<p>Your calculated wavelength is <strong>${formatWavelength(wavelength)}</strong>, classified as <strong>${emClass}</strong> on the electromagnetic spectrum.</p><p>Frequency: ${formatFrequency(freq)}. ${photonEnergy ? 'Photon energy: ' + photonEnergy.toFixed(4) + ' eV.' : ''}</p>`;
    }
  } else {
    meaningContent = `<p>Your wave has a wavelength of <strong>${formatWavelength(wavelength)}</strong> traveling at <strong>${formatNumber(speed)} m/s</strong>.</p><p>The frequency of ${formatFrequency(freq)} means ${freq.toFixed(0)} complete oscillations per second, with each cycle taking ${period > 1e-3 ? (period * 1000).toFixed(3) + ' ms' : formatScientific(period) + ' s'}.</p>`;
  }
  const meaningSection = createMeaningSection(meaningContent);

  // Formula display
  const formulaDisplay = createFormulaDisplay(
    'λ = v / f',
    `λ = ${formatNumber(speed)} m/s ÷ ${formatScientific(freq)} Hz`,
    formatWavelength(wavelength)
  );

  // Assemble report
  renderResultsReport('wave',
    inputSummary + '<hr class="results-divider">' +
    keyResultsTable +
    visualBar +
    '<hr class="results-divider">' +
    meaningSection +
    '<hr class="results-divider">' +
    tipsSection +
    '<hr class="results-divider">' +
    formulaDisplay
  );

  section.classList.add('visible');
}

function formatWavelength(meters) {
  if (meters >= 1000) return (meters / 1000).toFixed(2) + ' km';
  if (meters >= 1) return meters.toFixed(3) + ' m';
  if (meters >= 0.01) return (meters * 100).toFixed(2) + ' cm';
  if (meters >= 0.001) return (meters * 1000).toFixed(2) + ' mm';
  if (meters >= 1e-6) return (meters * 1e6).toFixed(2) + ' μm';
  if (meters >= 1e-9) return (meters * 1e9).toFixed(2) + ' nm';
  return (meters * 1e10).toFixed(2) + ' Å';
}

function getWavelengthUnits(meters) {
  const units = [];
  units.push(formatScientific(meters) + ' m');
  if (meters < 1e-6) units.push((meters * 1e9).toFixed(2) + ' nm');
  if (meters < 1e-9) units.push((meters * 1e10).toFixed(2) + ' Å');
  if (meters >= 1e-6 && meters < 1e-3) units.push((meters * 1e6).toFixed(2) + ' μm');
  return units.slice(0, 3);
}

function formatFrequency(hz) {
  if (hz >= 1e12) return (hz / 1e12).toFixed(3) + ' THz';
  if (hz >= 1e9) return (hz / 1e9).toFixed(3) + ' GHz';
  if (hz >= 1e6) return (hz / 1e6).toFixed(3) + ' MHz';
  if (hz >= 1e3) return (hz / 1e3).toFixed(3) + ' kHz';
  return hz.toFixed(2) + ' Hz';
}

function getFrequencyUnits(hz) {
  const units = [formatScientific(hz) + ' Hz'];
  if (hz >= 1e6) units.push((hz / 1e6).toFixed(3) + ' MHz');
  if (hz >= 1e9) units.push((hz / 1e9).toFixed(3) + ' GHz');
  return units.slice(0, 3);
}

function formatNumber(n) {
  if (n >= 1e6) return formatScientific(n);
  return n.toLocaleString(undefined, { maximumFractionDigits: 3 });
}

function formatScientific(n) {
  if (n === 0) return '0';
  const exp = Math.floor(Math.log10(Math.abs(n)));
  const mantissa = n / Math.pow(10, exp);
  return mantissa.toFixed(3) + ' × 10' + toSuperscript(exp);
}

function toSuperscript(n) {
  const superscripts = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  return String(n).split('').map(c => superscripts[c] || c).join('');
}

function getEMClassification(wavelength) {
  if (wavelength < 1e-11) return 'Gamma rays';
  if (wavelength < 1e-8) return 'X-rays';
  if (wavelength < 4e-7) return 'Ultraviolet';
  if (wavelength < 7e-7) return 'Visible light';
  if (wavelength < 1e-3) return 'Infrared';
  if (wavelength < 1) return 'Microwave';
  return 'Radio waves';
}

function getVisibleColor(wavelength) {
  const nm = wavelength * 1e9;
  for (const color of VISIBLE_COLORS) {
    if (nm >= color.min && nm < color.max) return color;
  }
  return null;
}

function updateEMSpectrum(wavelength) {
  const marker = document.getElementById('em-marker');
  const label = document.getElementById('em-marker-label');
  if (!marker) return;
  
  // Calculate position (log scale)
  const minLog = Math.log10(1e-12);
  const maxLog = Math.log10(1e4);
  const waveLog = Math.log10(wavelength);
  const percent = ((waveLog - minLog) / (maxLog - minLog)) * 100;
  
  marker.style.left = Math.max(0, Math.min(100, percent)) + '%';
  label.style.left = Math.max(0, Math.min(100, percent)) + '%';
  label.textContent = formatWavelength(wavelength);
}

function drawWave(wavelength, frequency) {
  const canvas = document.getElementById('wave-canvas');
  if (!canvas) return;
  
  const ctx = canvas.getContext('2d');
  const width = canvas.width = canvas.offsetWidth * 2;
  const height = canvas.height = 200;
  
  ctx.clearRect(0, 0, width, height);
  
  // Draw wave
  ctx.beginPath();
  ctx.strokeStyle = '#818cf8';
  ctx.lineWidth = 3;
  
  const cycles = 3;
  const amplitude = height * 0.35;
  const centerY = height / 2;
  
  for (let x = 0; x <= width; x++) {
    const y = centerY + amplitude * Math.sin((x / width) * cycles * 2 * Math.PI);
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  
  // Draw wavelength marker
  const waveWidth = width / cycles;
  ctx.beginPath();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 5]);
  ctx.moveTo(waveWidth * 0.5, centerY - amplitude - 20);
  ctx.lineTo(waveWidth * 0.5, centerY + amplitude + 20);
  ctx.moveTo(waveWidth * 1.5, centerY - amplitude - 20);
  ctx.lineTo(waveWidth * 1.5, centerY + amplitude + 20);
  ctx.stroke();
  
  // Arrow for wavelength
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(waveWidth * 0.5, centerY - amplitude - 10);
  ctx.lineTo(waveWidth * 1.5, centerY - amplitude - 10);
  ctx.stroke();
  
  ctx.fillStyle = '#f59e0b';
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('λ = ' + formatWavelength(wavelength), waveWidth, centerY - amplitude - 25);
}

// ============================================
// TAB 2: DE BROGLIE
// ============================================
function calculateDeBroglie() {
  const particle = document.querySelector('input[name="particle"]:checked')?.value || 'electron';
  let mass, velocity;
  
  if (particle === 'electron') mass = CONSTANTS.electronMass;
  else if (particle === 'proton') mass = CONSTANTS.protonMass;
  else if (particle === 'neutron') mass = CONSTANTS.neutronMass;
  else mass = (getInputValue('custom-mass') * 1e-31) || CONSTANTS.electronMass;

  velocity = getInputValue('particle-velocity');
  const velocityUnit = document.getElementById('velocity-unit')?.value || 'ms';
  
  if (velocityUnit === 'c') velocity = velocity * CONSTANTS.c;
  
  if (velocity <= 0) { alert('Please enter a valid velocity'); return; }
  
  const momentum = mass * velocity;
  const wavelength = CONSTANTS.h / momentum;
  
  displayDeBroglieResults({ wavelength, momentum, mass, velocity });
}

function displayDeBroglieResults(values) {
  const section = document.getElementById('debroglie-results');
  if (!section) return;

  document.getElementById('debroglie-result-value').textContent = formatWavelength(values.wavelength);
  document.getElementById('debroglie-result-sci').textContent = formatScientific(values.wavelength) + ' m';
  document.getElementById('debroglie-momentum').textContent = formatScientific(values.momentum) + ' kg·m/s';

  // Determine particle name
  let particleName = 'Custom particle';
  if (Math.abs(values.mass - CONSTANTS.electronMass) < 1e-35) particleName = 'Electron';
  else if (Math.abs(values.mass - CONSTANTS.protonMass) < 1e-31) particleName = 'Proton';
  else if (Math.abs(values.mass - CONSTANTS.neutronMass) < 1e-31) particleName = 'Neutron';

  const velocityC = values.velocity / CONSTANTS.c;
  const kineticEnergy = 0.5 * values.mass * values.velocity * values.velocity;
  const kineticEnergyEv = kineticEnergy / 1.602e-19;

  // Input summary
  const inputSummary = createInputSummaryTable([
    { label: 'Particle type', value: particleName },
    { label: 'Particle mass', value: formatScientific(values.mass) + ' kg' },
    { label: 'Velocity', value: formatScientific(values.velocity) + ' m/s' },
    { label: 'Velocity (% of c)', value: (velocityC * 100).toFixed(4) + '%' }
  ]);

  // Key results
  const wavelengthNm = values.wavelength * 1e9;
  let scaleComparison = '';
  if (wavelengthNm < 0.01) scaleComparison = 'Smaller than atomic nuclei (~1 fm)';
  else if (wavelengthNm < 0.1) scaleComparison = 'Comparable to atomic nuclei';
  else if (wavelengthNm < 1) scaleComparison = 'Sub-atomic scale, useful for electron diffraction';
  else if (wavelengthNm < 10) scaleComparison = 'Comparable to atomic bonds (~0.1–0.3 nm)';
  else scaleComparison = 'Larger than typical atomic spacings';

  const keyResults = [
    { label: 'De Broglie Wavelength', value: formatWavelength(values.wavelength), reference: scaleComparison },
    { label: 'Scientific Notation', value: formatScientific(values.wavelength) + ' m', reference: '' },
    { label: 'Momentum (p)', value: formatScientific(values.momentum) + ' kg·m/s', reference: 'p = mv' },
    { label: 'Kinetic Energy', value: kineticEnergyEv > 1000 ? (kineticEnergyEv/1000).toFixed(2) + ' keV' : kineticEnergyEv.toFixed(4) + ' eV', reference: formatScientific(kineticEnergy) + ' J' }
  ];

  const keyResultsTable = createKeyResultsTable(keyResults, 0);

  // Visual bar (scale comparison)
  const logWave = Math.log10(values.wavelength);
  const barPosition = ((logWave + 15) / 20) * 100; // from 1e-15 to 1e5
  const visualBar = createVisualBar(
    'Wavelength Scale',
    Math.max(0, Math.min(100, barPosition)),
    ['Nucleus', 'Atom', 'Molecule', 'Bacteria', 'Human'],
    'gradient-sound'
  );

  // Tips
  const tips = [
    { icon: 'lightbulb', title: 'Wave-Particle Duality', text: 'Every moving particle has wave properties. The faster or heavier the particle, the shorter the wavelength.' },
    { icon: 'zap', title: 'Electron Microscopy', text: 'Electrons at 100 keV have wavelengths ~4 pm, enabling atomic resolution imaging.' }
  ];
  if (velocityC > 0.1) {
    tips.push({ icon: 'alert', title: 'Relativistic Effects', text: 'At >10% speed of light, relativistic corrections become significant. This calculator uses non-relativistic equations.' });
  }
  if (wavelengthNm < 1) {
    tips.push({ icon: 'target', title: 'Diffraction Possible', text: 'This wavelength is comparable to crystal lattice spacings—diffraction experiments are possible.' });
  }
  tips.push({ icon: 'book', title: 'Historical Note', text: 'Louis de Broglie proposed matter waves in 1924, earning the 1929 Nobel Prize in Physics.' });

  const tipsSection = createTipsSection(tips);

  // What this means
  let meaningContent = `<p>Your ${particleName.toLowerCase()} traveling at <strong>${(velocityC * 100).toFixed(4)}% of light speed</strong> has a de Broglie wavelength of <strong>${formatWavelength(values.wavelength)}</strong>.</p>`;

  if (wavelengthNm < 0.5) {
    meaningContent += `<p>This wavelength is smaller than typical atomic dimensions (~0.1 nm), making it suitable for electron diffraction studies to determine crystal structures.</p>`;
  } else if (wavelengthNm < 10) {
    meaningContent += `<p>This wavelength is comparable to atomic spacings, which is why matter waves at this scale exhibit quantum behavior like diffraction and interference.</p>`;
  } else {
    meaningContent += `<p>This wavelength is larger than atomic dimensions. For macroscopic objects, de Broglie wavelengths become negligibly small, which is why we don't observe quantum effects in everyday life.</p>`;
  }

  const meaningSection = createMeaningSection(meaningContent);

  // Formula display
  const formulaDisplay = createFormulaDisplay(
    'λ = h / (m × v) = h / p',
    `λ = ${formatScientific(CONSTANTS.h)} J·s ÷ (${formatScientific(values.mass)} kg × ${formatScientific(values.velocity)} m/s)`,
    formatWavelength(values.wavelength)
  );

  // Assemble report
  renderResultsReport('debroglie',
    inputSummary + '<hr class="results-divider">' +
    keyResultsTable +
    visualBar +
    '<hr class="results-divider">' +
    meaningSection +
    '<hr class="results-divider">' +
    tipsSection +
    '<hr class="results-divider">' +
    formulaDisplay
  );

  section.classList.add('visible');
}

// ============================================
// TAB 3: ENERGY ↔ WAVELENGTH
// ============================================
function calculateEnergy() {
  const solveFor = document.querySelector('input[name="energy-solve"]:checked')?.value || 'wavelength';
  
  if (solveFor === 'wavelength') {
    let energy = getInputValue('photon-energy');
    const energyUnit = document.getElementById('energy-unit')?.value || 'eV';
    if (energy <= 0) { alert('Please enter a valid energy'); return; }
    
    // Convert to eV
    energy = energy * (energyUnit === 'J' ? 6.242e18 : energyUnit === 'keV' ? 1e3 : energyUnit === 'MeV' ? 1e6 : 1);
    
    // E = hc/λ => λ = hc/E
    const wavelength = (CONSTANTS.hEv * CONSTANTS.c) / energy;
    const freq = CONSTANTS.c / wavelength;
    
    displayEnergyResults('wavelength', { wavelength, energy, freq });
  } else {
    let wavelength = getInputValue('energy-wavelength');
    const wavelengthUnit = document.getElementById('energy-wavelength-unit')?.value || 'nm';
    if (wavelength <= 0) { alert('Please enter a valid wavelength'); return; }
    
    wavelength = wavelength * LENGTH_UNITS[wavelengthUnit];
    const energy = (CONSTANTS.hEv * CONSTANTS.c) / wavelength;
    const freq = CONSTANTS.c / wavelength;
    
    displayEnergyResults('energy', { wavelength, energy, freq });
  }
}

function displayEnergyResults(solveFor, values) {
  const section = document.getElementById('energy-results');
  if (!section) return;

  if (solveFor === 'wavelength') {
    document.getElementById('energy-result-label').textContent = 'Wavelength (λ)';
    document.getElementById('energy-result-value').textContent = formatWavelength(values.wavelength);
  } else {
    document.getElementById('energy-result-label').textContent = 'Photon Energy';
    document.getElementById('energy-result-value').textContent = values.energy.toFixed(4) + ' eV';
  }

  document.getElementById('energy-result-wavelength').textContent = formatWavelength(values.wavelength);
  document.getElementById('energy-result-energy').textContent = values.energy.toFixed(4) + ' eV';
  document.getElementById('energy-result-freq').textContent = formatFrequency(values.freq);

  const emClass = getEMClassification(values.wavelength);
  const colorInfo = getVisibleColor(values.wavelength);
  document.getElementById('energy-em-class').textContent = emClass;

  const energyJ = values.energy * 1.602e-19;
  const period = 1 / values.freq;

  // Input summary
  const inputSummary = createInputSummaryTable([
    { label: 'Conversion direction', value: solveFor === 'wavelength' ? 'Energy → Wavelength' : 'Wavelength → Energy' },
    { label: 'Input value', value: solveFor === 'wavelength' ? values.energy.toFixed(4) + ' eV' : formatWavelength(values.wavelength) }
  ]);

  // Key results
  let energyDisplay = values.energy.toFixed(4) + ' eV';
  if (values.energy > 1e6) energyDisplay = (values.energy / 1e6).toFixed(4) + ' MeV';
  else if (values.energy > 1e3) energyDisplay = (values.energy / 1e3).toFixed(4) + ' keV';

  const keyResults = [
    { label: 'Wavelength (λ)', value: formatWavelength(values.wavelength), reference: getWavelengthUnits(values.wavelength).join(' | ') },
    { label: 'Photon Energy', value: energyDisplay, reference: formatScientific(energyJ) + ' J' },
    { label: 'Frequency (f)', value: formatFrequency(values.freq), reference: formatScientific(values.freq) + ' Hz' },
    { label: 'Period (T)', value: formatScientific(period) + ' s', reference: '' },
    { label: 'EM Classification', value: emClass, reference: colorInfo ? colorInfo.name : '' }
  ];

  const highlightIdx = solveFor === 'wavelength' ? 0 : 1;
  const keyResultsTable = createKeyResultsTable(keyResults, highlightIdx);

  // Visual bar
  const emPosition = getEMPositionPercent(values.wavelength);
  const visualBar = createVisualBar(
    'Position on Electromagnetic Spectrum',
    emPosition,
    ['Gamma', 'X-ray', 'UV', 'Visible', 'IR', 'Microwave', 'Radio'],
    'gradient-em'
  );

  // Tips
  const tips = [
    { icon: 'lightbulb', title: 'Energy-Wavelength Inverse', text: 'Shorter wavelengths = higher energy. UV light has more energy per photon than red light.' },
    { icon: 'zap', title: 'Quick Conversion', text: 'E(eV) × λ(nm) ≈ 1240. Use this for instant mental calculations.' }
  ];

  if (values.energy > 10) {
    tips.push({ icon: 'alert', title: 'Ionizing Radiation', text: 'Photon energies above ~10 eV can ionize atoms—this is UV, X-ray, or gamma radiation.' });
  }
  if (colorInfo) {
    tips.push({ icon: 'target', title: 'Visible Light', text: `This photon appears as ${colorInfo.name.toLowerCase()} light to human eyes.` });
  }
  if (values.energy < 1.8 && values.energy > 0.001) {
    tips.push({ icon: 'book', title: 'Infrared Range', text: 'This energy corresponds to infrared radiation, used in thermal imaging and remote controls.' });
  }

  const tipsSection = createTipsSection(tips);

  // Energy context comparisons
  let energyContext = '';
  if (values.energy < 0.001) energyContext = 'Radio/microwave photons—very low energy, non-ionizing';
  else if (values.energy < 1.7) energyContext = 'Infrared photons—thermal radiation range';
  else if (values.energy < 3.3) energyContext = 'Visible light photons—detectable by human eyes';
  else if (values.energy < 12) energyContext = 'UV photons—can cause sunburn and vitamin D synthesis';
  else if (values.energy < 100000) energyContext = 'X-ray photons—used in medical imaging';
  else energyContext = 'Gamma ray photons—high-energy ionizing radiation';

  // What this means
  let meaningContent = `<p>A photon with <strong>${energyDisplay}</strong> of energy has a wavelength of <strong>${formatWavelength(values.wavelength)}</strong> and oscillates at <strong>${formatFrequency(values.freq)}</strong>.</p>`;
  meaningContent += `<p><strong>Energy context:</strong> ${energyContext}.</p>`;

  if (emClass === 'Visible light' && colorInfo) {
    meaningContent += `<p>This wavelength appears as <strong>${colorInfo.name.toLowerCase()} light</strong>. ${colorInfo.name === 'Blue' || colorInfo.name === 'Violet' ? 'Shorter wavelength colors carry more energy per photon.' : 'Longer wavelength colors carry less energy per photon.'}</p>`;
  }

  const meaningSection = createMeaningSection(meaningContent);

  // Formula display
  const formulaDisplay = createFormulaDisplay(
    'E = hc/λ = hf',
    solveFor === 'wavelength'
      ? `λ = hc/E = (${formatScientific(CONSTANTS.hEv)} eV·s × ${formatScientific(CONSTANTS.c)} m/s) ÷ ${values.energy.toFixed(4)} eV`
      : `E = hc/λ = (${formatScientific(CONSTANTS.hEv)} eV·s × ${formatScientific(CONSTANTS.c)} m/s) ÷ ${formatScientific(values.wavelength)} m`,
    solveFor === 'wavelength' ? formatWavelength(values.wavelength) : energyDisplay
  );

  // Assemble report
  renderResultsReport('energy',
    inputSummary + '<hr class="results-divider">' +
    keyResultsTable +
    visualBar +
    '<hr class="results-divider">' +
    meaningSection +
    '<hr class="results-divider">' +
    tipsSection +
    '<hr class="results-divider">' +
    formulaDisplay
  );

  section.classList.add('visible');
}

// ============================================
// TAB 4: SOUND WAVES
// ============================================
function calculateSound() {
  let freq = getInputValue('sound-freq') || 440;
  const medium = document.getElementById('sound-medium')?.value || 'air';
  const temp = getInputValue('sound-temp') || 20;

  let speed;
  if (medium === 'air') speed = 331.3 + 0.606 * temp;
  else if (medium === 'water') speed = CONSTANTS.soundWater;
  else if (medium === 'steel') speed = CONSTANTS.soundSteel;
  else speed = getInputValue('custom-sound-speed') || 343;
  
  const wavelength = speed / freq;
  
  displaySoundResults({ wavelength, freq, speed, medium });
}

function displaySoundResults(values) {
  const section = document.getElementById('sound-results');
  if (!section) return;

  document.getElementById('sound-result-value').textContent = formatSoundWavelength(values.wavelength);
  document.getElementById('sound-result-m').textContent = values.wavelength.toFixed(3) + ' m';
  document.getElementById('sound-result-cm').textContent = (values.wavelength * 100).toFixed(1) + ' cm';
  document.getElementById('sound-result-in').textContent = (values.wavelength / 0.0254).toFixed(1) + ' in';
  document.getElementById('sound-result-ft').textContent = (values.wavelength / 0.3048).toFixed(2) + ' ft';
  document.getElementById('sound-speed-used').textContent = values.speed.toFixed(1) + ' m/s';
  document.getElementById('sound-quarter-wave').textContent = (values.wavelength / 4 * 100).toFixed(1) + ' cm';

  // Musical note approximation
  const note = getMusicalNote(values.freq);
  document.getElementById('sound-note').textContent = note;

  const quarterWave = values.wavelength / 4;
  const halfWave = values.wavelength / 2;
  const period = 1 / values.freq;

  // Determine hearing range
  let hearingRange = '';
  if (values.freq < 20) hearingRange = 'Infrasound (below human hearing)';
  else if (values.freq < 200) hearingRange = 'Low bass (20-200 Hz)';
  else if (values.freq < 2000) hearingRange = 'Midrange (200 Hz - 2 kHz)';
  else if (values.freq < 20000) hearingRange = 'Treble/High frequency (2-20 kHz)';
  else hearingRange = 'Ultrasound (above human hearing)';

  // Medium name
  const mediumNames = { air: 'Air', water: 'Water', steel: 'Steel', custom: 'Custom medium' };
  const mediumName = mediumNames[values.medium] || 'Custom medium';

  // Input summary
  const inputSummary = createInputSummaryTable([
    { label: 'Frequency', value: values.freq.toFixed(2) + ' Hz' },
    { label: 'Medium', value: mediumName },
    { label: 'Speed of sound', value: values.speed.toFixed(1) + ' m/s' }
  ]);

  // Key results
  const keyResults = [
    { label: 'Wavelength', value: formatSoundWavelength(values.wavelength), reference: (values.wavelength / 0.3048).toFixed(2) + ' ft' },
    { label: 'Quarter wavelength (λ/4)', value: (quarterWave * 100).toFixed(1) + ' cm', reference: 'Acoustic treatment depth' },
    { label: 'Half wavelength (λ/2)', value: (halfWave * 100).toFixed(1) + ' cm', reference: 'Standing wave spacing' },
    { label: 'Period', value: (period * 1000).toFixed(3) + ' ms', reference: '1/f' },
    { label: 'Musical note', value: note, reference: hearingRange }
  ];

  const keyResultsTable = createKeyResultsTable(keyResults, 0);

  // Frequency position bar (20 Hz to 20 kHz log scale)
  const minLog = Math.log10(20);
  const maxLog = Math.log10(20000);
  const freqLog = Math.log10(Math.max(20, Math.min(20000, values.freq)));
  const freqPosition = ((freqLog - minLog) / (maxLog - minLog)) * 100;

  const visualBar = createVisualBar(
    'Position in Audible Range',
    freqPosition,
    ['20 Hz (Bass)', '200 Hz', '2 kHz', '20 kHz (Treble)'],
    'gradient-sound'
  );

  // Tips
  const tips = [
    { icon: 'lightbulb', title: 'Room Acoustics', text: 'Bass traps work best at ¼ wavelength depth. For 100 Hz bass: ~86 cm deep traps are ideal.' }
  ];

  if (values.freq < 200) {
    tips.push({ icon: 'target', title: 'Low Frequency Challenge', text: 'Bass wavelengths are large—difficult to absorb without thick treatment or corner placement.' });
  }
  if (values.freq >= 200 && values.freq < 4000) {
    tips.push({ icon: 'zap', title: 'Speech Range', text: 'Most speech intelligibility (250-4000 Hz) falls in this frequency range.' });
  }
  if (values.medium === 'water') {
    tips.push({ icon: 'alert', title: 'Underwater Sound', text: 'Sound travels 4× faster in water than air, so wavelengths are 4× longer at the same frequency.' });
  }
  tips.push({ icon: 'book', title: 'Temperature Matters', text: 'Sound speed in air increases ~0.6 m/s per °C. A 20°C difference changes wavelength by ~3.5%.' });

  const tipsSection = createTipsSection(tips);

  // Comparison table for room dimensions
  let roomContext = '';
  if (values.wavelength > 10) {
    roomContext = 'Wavelength exceeds typical room dimensions—bass frequencies wrap around obstacles.';
  } else if (values.wavelength > 3) {
    roomContext = 'Wavelength comparable to room dimensions—room modes and standing waves are significant.';
  } else if (values.wavelength > 0.3) {
    roomContext = 'Wavelength comparable to furniture size—some diffusion and reflection effects.';
  } else {
    roomContext = 'Short wavelength—sound behaves more like rays, easily absorbed and reflected.';
  }

  // What this means
  let meaningContent = `<p>A <strong>${values.freq.toFixed(0)} Hz</strong> sound wave in ${mediumName.toLowerCase()} has a wavelength of <strong>${formatSoundWavelength(values.wavelength)}</strong>.</p>`;
  meaningContent += `<p><strong>Hearing context:</strong> ${hearingRange}.</p>`;
  meaningContent += `<p><strong>Room acoustics:</strong> ${roomContext}</p>`;

  if (values.freq >= 20 && values.freq <= 20000) {
    meaningContent += `<p>For acoustic treatment: absorbers should be at least <strong>${(quarterWave * 100).toFixed(0)} cm</strong> thick to effectively absorb this frequency. Place bass traps in corners where pressure is highest.</p>`;
  }

  const meaningSection = createMeaningSection(meaningContent);

  // Formula display
  const formulaDisplay = createFormulaDisplay(
    'λ = v / f',
    `λ = ${values.speed.toFixed(1)} m/s ÷ ${values.freq.toFixed(2)} Hz`,
    formatSoundWavelength(values.wavelength)
  );

  // Assemble report
  renderResultsReport('sound',
    inputSummary + '<hr class="results-divider">' +
    keyResultsTable +
    visualBar +
    '<hr class="results-divider">' +
    meaningSection +
    '<hr class="results-divider">' +
    tipsSection +
    '<hr class="results-divider">' +
    formulaDisplay
  );

  section.classList.add('visible');
}

function formatSoundWavelength(m) {
  if (m >= 1) return m.toFixed(2) + ' m';
  return (m * 100).toFixed(1) + ' cm';
}

function getMusicalNote(freq) {
  const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const A4 = 440;
  const semitones = 12 * Math.log2(freq / A4);
  const noteIndex = Math.round(semitones) + 9; // A is index 9
  const octave = 4 + Math.floor((noteIndex + 3) / 12);
  const note = notes[((noteIndex % 12) + 12) % 12];
  return note + octave + ' (~' + freq.toFixed(0) + ' Hz)';
}

// ============================================
// TAB 5: ANTENNA/RF
// ============================================
function calculateAntenna() {
  let freq = getInputValue('antenna-freq') || 100;
  const freqUnit = document.getElementById('antenna-freq-unit')?.value || 'MHz';
  const antennaType = document.querySelector('input[name="antenna-type"]:checked')?.value || 'quarter';
  const velocityFactor = getInputValue('velocity-factor') || 1;
  
  freq = freq * FREQ_UNITS[freqUnit];
  
  const wavelength = CONSTANTS.c / freq;
  let antennaLength;
  
  if (antennaType === 'quarter') antennaLength = wavelength / 4;
  else if (antennaType === 'half') antennaLength = wavelength / 2;
  else antennaLength = wavelength;
  
  const adjustedLength = antennaLength * velocityFactor;
  
  displayAntennaResults({ wavelength, antennaLength, adjustedLength, freq, antennaType, velocityFactor });
}

function displayAntennaResults(values) {
  const section = document.getElementById('antenna-results');
  if (!section) return;

  const typeLabels = { quarter: '¼ Wave', half: '½ Wave Dipole', full: 'Full Wave' };
  const typeDesc = { quarter: 'Ground plane/vertical', half: 'Dipole', full: 'Loop/long wire' };

  document.getElementById('antenna-result-label').textContent = typeLabels[values.antennaType] + ' Antenna Length';
  document.getElementById('antenna-result-value').textContent = formatAntennaLength(values.adjustedLength);
  document.getElementById('antenna-wavelength').textContent = formatAntennaLength(values.wavelength);
  document.getElementById('antenna-physical').textContent = formatAntennaLength(values.antennaLength);
  document.getElementById('antenna-adjusted').textContent = formatAntennaLength(values.adjustedLength);
  document.getElementById('antenna-vf-note').textContent = values.velocityFactor < 1 ? `(VF=${values.velocityFactor})` : '(free space)';

  // Determine band
  const freqMHz = values.freq / 1e6;
  let bandName = '';
  if (freqMHz < 0.3) bandName = 'LF (Low Frequency)';
  else if (freqMHz < 3) bandName = 'MF (Medium Frequency)';
  else if (freqMHz < 30) bandName = 'HF (High Frequency)';
  else if (freqMHz < 300) bandName = 'VHF (Very High Frequency)';
  else if (freqMHz < 3000) bandName = 'UHF (Ultra High Frequency)';
  else bandName = 'SHF (Super High Frequency)';

  // Input summary
  const inputSummary = createInputSummaryTable([
    { label: 'Operating frequency', value: formatFrequency(values.freq) },
    { label: 'Antenna type', value: typeLabels[values.antennaType] + ' (' + typeDesc[values.antennaType] + ')' },
    { label: 'Velocity factor', value: values.velocityFactor.toFixed(2) + (values.velocityFactor === 1 ? ' (free space)' : values.velocityFactor === 0.95 ? ' (wire antenna)' : values.velocityFactor === 0.66 ? ' (coax)' : '') }
  ]);

  // Key results
  const keyResults = [
    { label: 'Adjusted Length', value: formatAntennaLength(values.adjustedLength), reference: 'With velocity factor applied' },
    { label: 'Theoretical Length', value: formatAntennaLength(values.antennaLength), reference: 'Without velocity factor' },
    { label: 'Full Wavelength (λ)', value: formatAntennaLength(values.wavelength), reference: '' },
    { label: 'Frequency Band', value: bandName, reference: formatFrequency(values.freq) }
  ];

  // Add all common antenna lengths
  keyResults.push({ label: '¼ Wave (adjusted)', value: formatAntennaLength(values.wavelength * values.velocityFactor / 4), reference: 'Vertical/ground plane' });
  keyResults.push({ label: '½ Wave (adjusted)', value: formatAntennaLength(values.wavelength * values.velocityFactor / 2), reference: 'Dipole' });
  keyResults.push({ label: '⅝ Wave (adjusted)', value: formatAntennaLength(values.wavelength * values.velocityFactor * 0.625), reference: 'Mobile antenna' });

  const keyResultsTable = createKeyResultsTable(keyResults, 0);

  // Frequency band bar
  const minLog = Math.log10(0.1e6);
  const maxLog = Math.log10(10e9);
  const freqLog = Math.log10(values.freq);
  const freqPosition = ((freqLog - minLog) / (maxLog - minLog)) * 100;

  const visualBar = createVisualBar(
    'Position in RF Spectrum',
    Math.max(0, Math.min(100, freqPosition)),
    ['LF', 'MF', 'HF', 'VHF', 'UHF', 'SHF'],
    'gradient-antenna'
  );

  // Tips
  const tips = [
    { icon: 'lightbulb', title: 'Velocity Factor', text: 'Wire antennas are ~5% shorter than theoretical (VF=0.95). Coax velocity factor varies by type (0.66–0.82).' },
    { icon: 'target', title: 'Fine Tuning', text: 'Cut slightly long, then trim. Use an antenna analyzer or SWR meter to optimize length.' }
  ];

  if (values.antennaType === 'quarter') {
    tips.push({ icon: 'zap', title: '¼ Wave Design', text: 'Quarter-wave antennas need a ground plane (radials, vehicle body, or counterpoise). Height above ground affects performance.' });
  } else if (values.antennaType === 'half') {
    tips.push({ icon: 'zap', title: 'Dipole Design', text: 'A dipole has two elements—each is half the total length shown. Feed in the center with coax.' });
  }

  if (freqMHz > 30) {
    tips.push({ icon: 'alert', title: 'Line-of-Sight', text: 'VHF and above propagate by line-of-sight. Antenna height is critical for range.' });
  } else if (freqMHz >= 3 && freqMHz <= 30) {
    tips.push({ icon: 'book', title: 'HF Propagation', text: 'HF signals can bounce off the ionosphere for long-distance communication, especially at night.' });
  }

  const tipsSection = createTipsSection(tips);

  // What this means
  let meaningContent = `<p>For <strong>${formatFrequency(values.freq)}</strong> (${bandName}), your <strong>${typeLabels[values.antennaType].toLowerCase()}</strong> antenna should be <strong>${formatAntennaLength(values.adjustedLength)}</strong> after applying the velocity factor.</p>`;

  meaningContent += `<p><strong>Construction tip:</strong> `;
  if (values.antennaType === 'half') {
    const elementLength = values.adjustedLength / 2;
    meaningContent += `Each dipole element should be ${formatAntennaLength(elementLength)}. Use a balun at the feed point for best performance.`;
  } else if (values.antennaType === 'quarter') {
    meaningContent += `Mount the vertical element with 4+ radials, each about the same length (${formatAntennaLength(values.adjustedLength)}), sloping slightly downward.`;
  } else {
    meaningContent += `Full wave antennas can be configured as loops, long wires, or folded dipoles.`;
  }
  meaningContent += `</p>`;

  meaningContent += `<p><strong>Range consideration:</strong> `;
  if (freqMHz > 30) {
    meaningContent += `VHF/UHF signals typically travel 10–50 miles depending on antenna height and terrain. Use highest practical mounting.`;
  } else {
    meaningContent += `HF signals can travel hundreds to thousands of miles via ionospheric skip, depending on conditions and time of day.`;
  }
  meaningContent += `</p>`;

  const meaningSection = createMeaningSection(meaningContent);

  // Formula display
  const divisor = values.antennaType === 'quarter' ? 4 : values.antennaType === 'half' ? 2 : 1;
  const formulaDisplay = createFormulaDisplay(
    `L = (c / f) × VF / ${divisor}`,
    `L = (${formatScientific(CONSTANTS.c)} m/s ÷ ${formatScientific(values.freq)} Hz) × ${values.velocityFactor} / ${divisor}`,
    formatAntennaLength(values.adjustedLength)
  );

  // Assemble report
  renderResultsReport('antenna',
    inputSummary + '<hr class="results-divider">' +
    keyResultsTable +
    visualBar +
    '<hr class="results-divider">' +
    meaningSection +
    '<hr class="results-divider">' +
    tipsSection +
    '<hr class="results-divider">' +
    formulaDisplay
  );

  section.classList.add('visible');
}

function formatAntennaLength(m) {
  if (m >= 1) return m.toFixed(2) + ' m (' + (m / 0.3048).toFixed(1) + ' ft)';
  return (m * 100).toFixed(1) + ' cm (' + (m / 0.0254).toFixed(1) + ' in)';
}

// ============================================
// TAB 6: WAVENUMBER
// ============================================
function calculateWavenumber() {
  const convertFrom = document.querySelector('input[name="wavenumber-from"]:checked')?.value || 'wavelength';
  let result;
  
  if (convertFrom === 'wavelength') {
    let wavelength = getInputValue('wn-wavelength');
    const unit = document.getElementById('wn-wavelength-unit')?.value || 'nm';
    wavelength = wavelength * LENGTH_UNITS[unit];
    if (wavelength <= 0) { alert('Please enter a valid wavelength'); return; }
    
    const wavenumber = 1 / wavelength;
    const wavenumberCm = wavenumber / 100;
    const angularWn = 2 * Math.PI * wavenumber;
    
    result = { wavelength, wavenumber, wavenumberCm, angularWn };
  } else {
    let wavenumber = getInputValue('wn-value');
    const unit = document.getElementById('wn-unit')?.value || 'cm-1';
    if (unit === 'cm-1') wavenumber = wavenumber * 100;
    if (wavenumber <= 0) { alert('Please enter a valid wavenumber'); return; }
    
    const wavelength = 1 / wavenumber;
    const wavenumberCm = wavenumber / 100;
    const angularWn = 2 * Math.PI * wavenumber;
    
    result = { wavelength, wavenumber, wavenumberCm, angularWn };
  }
  
  displayWavenumberResults(result);
}

function displayWavenumberResults(values) {
  const section = document.getElementById('wavenumber-results');
  if (!section) return;

  document.getElementById('wn-result-value').textContent = values.wavenumberCm.toFixed(2) + ' cm⁻¹';
  document.getElementById('wn-result-m').textContent = values.wavenumber.toFixed(2) + ' m⁻¹';
  document.getElementById('wn-result-angular').textContent = formatScientific(values.angularWn) + ' rad/m';
  document.getElementById('wn-result-wavelength').textContent = formatWavelength(values.wavelength);

  // Calculate energy and frequency
  const freq = CONSTANTS.c / values.wavelength;
  const energyEv = CONSTANTS.hEv * freq;

  // Determine spectroscopy region
  let spectroRegion = '';
  if (values.wavenumberCm < 400) spectroRegion = 'Far-infrared (FIR)';
  else if (values.wavenumberCm < 4000) spectroRegion = 'Mid-infrared (MIR) - fingerprint region';
  else if (values.wavenumberCm < 14000) spectroRegion = 'Near-infrared (NIR)';
  else if (values.wavenumberCm < 25000) spectroRegion = 'Visible light range';
  else if (values.wavenumberCm < 50000) spectroRegion = 'Ultraviolet (UV)';
  else spectroRegion = 'Far-UV / vacuum UV';

  // Input summary (detect which was the input)
  const inputSummary = createInputSummaryTable([
    { label: 'Input type', value: values.wavelength > 0 ? 'Wavelength conversion' : 'Wavenumber conversion' },
    { label: 'Input value', value: formatWavelength(values.wavelength) + ' / ' + values.wavenumberCm.toFixed(2) + ' cm⁻¹' }
  ]);

  // Key results
  const keyResults = [
    { label: 'Spectroscopic Wavenumber', value: values.wavenumberCm.toFixed(2) + ' cm⁻¹', reference: 'Standard for IR/Raman' },
    { label: 'Wavenumber (m⁻¹)', value: values.wavenumber.toFixed(2) + ' m⁻¹', reference: '' },
    { label: 'Angular Wavenumber', value: formatScientific(values.angularWn) + ' rad/m', reference: 'k = 2π/λ' },
    { label: 'Wavelength', value: formatWavelength(values.wavelength), reference: '' },
    { label: 'Frequency', value: formatFrequency(freq), reference: '' },
    { label: 'Photon Energy', value: energyEv.toFixed(4) + ' eV', reference: '' },
    { label: 'Spectroscopy Region', value: spectroRegion, reference: '' }
  ];

  const keyResultsTable = createKeyResultsTable(keyResults, 0);

  // Wavenumber position bar (IR spectroscopy range: 400-4000 cm⁻¹)
  let barPosition = 50;
  let barMarkers = ['400', '1000', '2000', '3000', '4000 cm⁻¹'];

  if (values.wavenumberCm >= 400 && values.wavenumberCm <= 4000) {
    barPosition = ((values.wavenumberCm - 400) / 3600) * 100;
  } else if (values.wavenumberCm < 400) {
    barPosition = 0;
  } else {
    barPosition = 100;
  }

  const visualBar = createVisualBar(
    'Position in IR Spectroscopy Range (400-4000 cm⁻¹)',
    barPosition,
    barMarkers,
    'gradient-sound'
  );

  // Common functional group peaks
  let functionalGroupHint = '';
  if (values.wavenumberCm >= 3200 && values.wavenumberCm <= 3600) {
    functionalGroupHint = 'O-H stretch (alcohols, carboxylic acids) or N-H stretch (amines)';
  } else if (values.wavenumberCm >= 2850 && values.wavenumberCm <= 3000) {
    functionalGroupHint = 'C-H stretch (alkanes, aldehydes)';
  } else if (values.wavenumberCm >= 2100 && values.wavenumberCm <= 2260) {
    functionalGroupHint = 'C≡C or C≡N stretch (alkynes, nitriles)';
  } else if (values.wavenumberCm >= 1650 && values.wavenumberCm <= 1750) {
    functionalGroupHint = 'C=O stretch (carbonyl: ketones, aldehydes, esters, acids)';
  } else if (values.wavenumberCm >= 1600 && values.wavenumberCm <= 1680) {
    functionalGroupHint = 'C=C stretch (alkenes, aromatics)';
  } else if (values.wavenumberCm >= 1000 && values.wavenumberCm <= 1300) {
    functionalGroupHint = 'C-O stretch (ethers, alcohols, esters) - fingerprint region';
  } else if (values.wavenumberCm >= 600 && values.wavenumberCm <= 900) {
    functionalGroupHint = 'C-H bending / C-X stretch (halides) - fingerprint region';
  }

  // Tips
  const tips = [
    { icon: 'lightbulb', title: 'Why Wavenumber?', text: 'Wavenumber is proportional to energy (unlike wavelength), making spectral comparisons more intuitive.' },
    { icon: 'zap', title: 'Quick Conversion', text: 'cm⁻¹ = 10,000 / μm. For 2.5 μm: 10,000/2.5 = 4000 cm⁻¹.' }
  ];

  if (functionalGroupHint) {
    tips.push({ icon: 'target', title: 'Functional Group Region', text: functionalGroupHint });
  }

  if (values.wavenumberCm >= 400 && values.wavenumberCm <= 1500) {
    tips.push({ icon: 'book', title: 'Fingerprint Region', text: 'The 400-1500 cm⁻¹ region is unique to each molecule—used for identification.' });
  }

  tips.push({ icon: 'alert', title: 'Resolution Note', text: 'FTIR typically has 4 cm⁻¹ resolution; peaks closer than this may not be distinguished.' });

  const tipsSection = createTipsSection(tips);

  // What this means
  let meaningContent = `<p>A wavenumber of <strong>${values.wavenumberCm.toFixed(2)} cm⁻¹</strong> corresponds to a wavelength of <strong>${formatWavelength(values.wavelength)}</strong> and photon energy of <strong>${energyEv.toFixed(4)} eV</strong>.</p>`;

  meaningContent += `<p><strong>Spectroscopy context:</strong> ${spectroRegion}.`;
  if (functionalGroupHint) {
    meaningContent += ` This wavenumber range often indicates: ${functionalGroupHint}.`;
  }
  meaningContent += `</p>`;

  meaningContent += `<p><strong>Angular wavenumber</strong> (${formatScientific(values.angularWn)} rad/m) is used in wave equations and quantum mechanics, where it represents the spatial frequency of the wave.</p>`;

  const meaningSection = createMeaningSection(meaningContent);

  // Formula display
  const formulaDisplay = createFormulaDisplay(
    'k = 1/λ (spectroscopic) or k = 2π/λ (angular)',
    `k = 1 ÷ ${formatScientific(values.wavelength)} m = ${values.wavenumber.toFixed(2)} m⁻¹ = ${values.wavenumberCm.toFixed(2)} cm⁻¹`,
    `Angular: k = 2π × ${values.wavenumber.toFixed(2)} = ${formatScientific(values.angularWn)} rad/m`
  );

  // Assemble report
  renderResultsReport('wavenumber',
    inputSummary + '<hr class="results-divider">' +
    keyResultsTable +
    visualBar +
    '<hr class="results-divider">' +
    meaningSection +
    '<hr class="results-divider">' +
    tipsSection +
    '<hr class="results-divider">' +
    formulaDisplay
  );

  section.classList.add('visible');
}

// ============================================
// ENHANCED RESULTS HELPERS
// ============================================

function renderResultsReport(tabName, sections) {
  // Remove existing report
  const existing = document.getElementById('results-report-container');
  if (existing) existing.remove();

  // Create report element
  const reportEl = document.createElement('div');
  reportEl.id = 'results-report-container';
  reportEl.innerHTML = `
    <div class="results-report">
      <div class="results-report-header">
        <h3 class="results-report-title">Detailed Results Report</h3>
        <div class="results-report-actions">
          <button class="print-btn" onclick="window.print()">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
            Print Results
          </button>
        </div>
      </div>
      <div class="results-report-body">
        ${sections}
      </div>
    </div>
  `;

  // Insert after calculator card
  const calculatorCard = document.querySelector('.calculator-card');
  if (calculatorCard) {
    calculatorCard.insertAdjacentElement('afterend', reportEl);
  }
}

function createInputSummaryTable(inputs) {
  const rows = inputs.map(i =>
    `<tr><td>${i.label}</td><td class="value-col">${i.value}</td></tr>`
  ).join('');
  return `
    <div class="results-section-title">Your Inputs</div>
    <table class="results-table">
      <thead><tr><th>Parameter</th><th>Value</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function createKeyResultsTable(results, highlightIndex = 0) {
  const rows = results.map((r, i) =>
    `<tr${i === highlightIndex ? ' class="highlight-row"' : ''}><td>${r.label}</td><td class="value-col">${r.value}</td>${r.reference ? `<td>${r.reference}</td>` : ''}</tr>`
  ).join('');
  const hasRef = results.some(r => r.reference);
  return `
    <div class="results-section-title">Key Results</div>
    <table class="results-table">
      <thead><tr><th>Metric</th><th>Your Value</th>${hasRef ? '<th>Reference</th>' : ''}</tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function createVisualBar(label, position, markers, gradientClass = 'gradient-em') {
  const markerHtml = markers.map(m => `<span>${m}</span>`).join('');
  return `
    <div class="result-bar-container">
      <div class="result-bar-label">${label}</div>
      <div class="result-bar">
        <div class="result-bar-fill ${gradientClass}" style="width: ${Math.max(5, Math.min(95, position))}%"></div>
      </div>
      <div class="result-bar-markers">${markerHtml}</div>
    </div>
  `;
}

function createTipsSection(tips) {
  const tipIcons = {
    'lightbulb': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.9V17h8v-2.1A7 7 0 0 0 12 2z"/></svg>',
    'check': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>',
    'alert': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
    'book': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    'zap': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
    'target': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>'
  };
  const tipsHtml = tips.map(t => `
    <div class="tip-item">
      <div class="tip-icon">${tipIcons[t.icon] || tipIcons['lightbulb']}</div>
      <div class="tip-content">
        <div class="tip-title">${t.title}</div>
        <div class="tip-text">${t.text}</div>
      </div>
    </div>
  `).join('');
  return `
    <div class="results-section-title">Helpful Tips</div>
    <div class="tips-grid">${tipsHtml}</div>
  `;
}

function createMeaningSection(content) {
  return `
    <div class="meaning-section">
      <div class="meaning-title">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
        What This Means
      </div>
      <div class="meaning-text">${content}</div>
    </div>
  `;
}

function createFormulaDisplay(formula, substitution, calculation) {
  return `
    <div class="formula-display">
      <div class="formula-display-title">Formula Used</div>
      <div class="formula-display-content">
        ${formula}<br>
        ${substitution}<br>
        = ${calculation}
      </div>
    </div>
  `;
}

function getEMPositionPercent(wavelength) {
  // Log scale from gamma rays (1e-12 m) to radio waves (1e4 m)
  const minLog = Math.log10(1e-12);
  const maxLog = Math.log10(1e4);
  const waveLog = Math.log10(wavelength);
  return ((waveLog - minLog) / (maxLog - minLog)) * 100;
}

// ============================================
// UTILITY
// ============================================
function setupFAQ() {
  document.querySelectorAll('.faq-question').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const wasOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item').forEach(i => i.classList.remove('open'));
      if (!wasOpen) item.classList.add('open');
    });
  });
}

function setupMobileNav() {
  const toggle = document.querySelector('.nav-toggle');
  const mobileNav = document.querySelector('.nav-mobile');
  if (toggle && mobileNav) {
    toggle.addEventListener('click', () => mobileNav.classList.toggle('active'));
    document.addEventListener('click', (e) => {
      if (!toggle.contains(e.target) && !mobileNav.contains(e.target)) {
        mobileNav.classList.remove('active');
      }
    });
  }
}
