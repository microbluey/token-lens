const dataView = document.getElementById('dataView');
const setupView = document.getElementById('setupView');
const keyNameInput = document.getElementById('keyNameInput');
const setupProviderSelect = document.getElementById('setupProviderSelect');
const apiKeyInput = document.getElementById('apiKeyInput');
const apiUrlInput = document.getElementById('apiUrlInput');
const saveBtn = document.getElementById('saveBtn');
const deleteBtn = document.getElementById('deleteBtn');
const cancelBtn = document.getElementById('cancelBtn');
const refreshBtn = document.getElementById('refreshBtn');
const settingsBtn = document.getElementById('settingsBtn');
const closeBtn = document.getElementById('closeBtn');
const detailsBtn = document.getElementById('detailsBtn');
const miniBtn = document.getElementById('miniBtn');
const miniIcon = document.getElementById('miniIcon');

const logConsole = document.getElementById('logConsole');

function logError(msg) {
  // logConsole.classList.remove('hidden');
  // const div = document.createElement('div');
  // div.style.color = '#f87171';
  // div.innerText = `[${new Date().toLocaleTimeString()}] ${msg}`;
  // logConsole.appendChild(div);
  // logConsole.scrollTop = logConsole.scrollHeight;
  // updateWindowSize('data');
}

function logInfo(msg) {
  // logConsole.classList.remove('hidden');
  // const div = document.createElement('div');
  // div.style.color = '#4ade80';
  // div.innerText = `[${new Date().toLocaleTimeString()}] ${msg}`;
  // logConsole.appendChild(div);
  // logConsole.scrollTop = logConsole.scrollHeight;
  // updateWindowSize('data');
}

logConsole.addEventListener('click', () => {
  logConsole.classList.add('hidden');
  updateWindowSize('data');
});

const providerDropdown = document.getElementById('providerDropdown');
const providerTrigger = document.getElementById('providerTrigger');
const providerName = document.getElementById('providerName');
const providerMenu = document.getElementById('providerMenu');
const providerOptions = document.getElementById('providerOptions');
const providerAddBtn = document.getElementById('providerAddBtn');

const remainingText = document.getElementById('remainingText');
const ringContainer = document.getElementById('ringContainer');
const ringBg = document.getElementById('ringBg');
const ringFill = document.getElementById('ringFill');
const ringSvg = document.getElementById('ringSvg');
const limitText = document.getElementById('limitText');
const statusDot = document.getElementById('statusDot');

const miniRemainingText = document.getElementById('miniRemainingText');
const miniUsedText = document.getElementById('miniUsedText');
const miniBgProgress = document.getElementById('miniBgProgress');

const extStats = document.getElementById('extStats');
const extLabel1 = document.getElementById('extLabel1');
const extLabel2 = document.getElementById('extLabel2');
const extLabel3 = document.getElementById('extLabel3');
const dailyUsage = document.getElementById('dailyUsage');
const monthlyUsage = document.getElementById('monthlyUsage');
const totalUsage = document.getElementById('totalUsage');

const setupDesc = document.getElementById('setupDesc');
const getKeyLink = document.getElementById('getKeyLink');

// Init providers in dropdown
Object.values(window.ApiProviders).forEach(p => {
  const opt = document.createElement('option');
  opt.value = p.id;
  opt.innerText = p.name;
  setupProviderSelect.appendChild(opt);
});

setupProviderSelect.addEventListener('change', () => {
  toggleUrlInput();
  updateWindowSize('setup');
});

let accounts = JSON.parse(localStorage.getItem('api_accounts') || '[]');
if (accounts.length === 0) {
  const oldOr = localStorage.getItem('openrouter_key');
  const oldNa = localStorage.getItem('newapi_key');
  const oldNaUrl = localStorage.getItem('newapi_url');
  if (oldOr) accounts.push({ id: 'legacy_or', name: 'OpenRouter', type: 'openrouter', key: oldOr });
  if (oldNa) accounts.push({ id: 'legacy_na', name: 'New-API', type: 'newapi', key: oldNa, url: oldNaUrl });
  if (accounts.length > 0) {
    localStorage.setItem('api_accounts', JSON.stringify(accounts));
    localStorage.removeItem('openrouter_key');
    localStorage.removeItem('newapi_key');
    localStorage.removeItem('newapi_url');
    localStorage.removeItem('active_provider');
  }
}

let activeAccountId = localStorage.getItem('active_account_id');
if (!activeAccountId && accounts.length > 0) {
  activeAccountId = accounts[0].id;
  localStorage.setItem('active_account_id', activeAccountId);
}

let isEditing = false;
let refreshInterval;
let detailsVisible = false;
let isMiniMode = localStorage.getItem('mini_mode') === 'true';

// UI Dimensions
const PADDING = 12; 
const BASE_WIDTH = 260 + PADDING;
const BASE_HEIGHT = 220 + PADDING;
const BASE_HEIGHT_WITH_LOGS = 300 + PADDING;
const SETUP_HEIGHT_NORMAL = 230 + PADDING;
const SETUP_HEIGHT_URL = 270 + PADDING;
const DETAILS_EXTRA_HEIGHT = 65;

const MINI_WIDTH = 200 + PADDING;
const MINI_HEIGHT = 60 + PADDING;

// Ring dimensions
const NORMAL_R = 50;
const NORMAL_CIRCUMFERENCE = 2 * Math.PI * NORMAL_R; // 314.159

function updateWindowSize(view) {
  if (view === 'setup') {
    const provider = window.ApiProviders[setupProviderSelect.value];
    const h = (provider && provider.requiresUrl) ? SETUP_HEIGHT_URL : SETUP_HEIGHT_NORMAL;
    window.electronAPI.resizeWindow(BASE_WIDTH, h);
  } else {
    if (isMiniMode) {
      window.electronAPI.resizeWindow(MINI_WIDTH, MINI_HEIGHT);
    } else {
      let h = detailsVisible ? BASE_HEIGHT + DETAILS_EXTRA_HEIGHT : BASE_HEIGHT;
      window.electronAPI.resizeWindow(BASE_WIDTH, h);
    }
  }
}

function applyMiniModeState() {
  if (isMiniMode) {
    document.body.classList.add('mini-mode');
    detailsVisible = false; // Force close details in mini mode
    extStats.classList.remove('show');
    detailsBtn.classList.remove('active');
    detailsBtn.classList.add('hidden'); // Hide details btn in mini mode
    
    miniIcon.innerHTML = '<path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
    miniBtn.title = "Expand";
  } else {
    document.body.classList.remove('mini-mode');
    detailsBtn.classList.remove('hidden');
    
    miniIcon.innerHTML = '<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
    miniBtn.title = "Mini Mode";
  }
  
  // Re-render to update the progress bar/ring
  fetchUsage(true); 
}

miniBtn.addEventListener('click', () => {
  isMiniMode = !isMiniMode;
  localStorage.setItem('mini_mode', isMiniMode);
  applyMiniModeState();
  updateWindowSize('data');
});

function showView(view) {
  if (view === 'data') {
    dataView.classList.remove('hidden');
    setupView.classList.add('hidden');
    refreshBtn.classList.remove('hidden');
    if (!isMiniMode) detailsBtn.classList.remove('hidden');
    miniBtn.classList.remove('hidden');
  } else {
    dataView.classList.add('hidden');
    setupView.classList.remove('hidden');
    refreshBtn.classList.add('hidden');
    detailsBtn.classList.add('hidden');
    miniBtn.classList.add('hidden');
  }
  updateWindowSize(view);
}

function toggleDetails() {
  if (isMiniMode) return;
  detailsVisible = !detailsVisible;
  if (detailsVisible) {
    extStats.classList.add('show');
    detailsBtn.classList.add('active');
  } else {
    extStats.classList.remove('show');
    detailsBtn.classList.remove('active');
  }
  updateWindowSize('data');
}

detailsBtn.addEventListener('click', toggleDetails);

function updateProviderUI(acc) {
  // Not strictly needed now since UI labels are fetched from provider data
}

function renderDropdown() {
  providerOptions.innerHTML = '';
  const activeAcc = accounts.find(a => a.id === activeAccountId);
  providerName.innerText = activeAcc ? activeAcc.name : 'NO ACCOUNT';
  
  accounts.forEach(acc => {
    const opt = document.createElement('div');
    const isActive = acc.id === activeAccountId;
    opt.className = `provider-option ${isActive ? 'active' : ''}`;
    opt.innerHTML = `
      ${isActive ? '<svg viewBox="0 0 24 24" style="width:14px;height:14px;"><path d="M20 6L9 17l-5-5" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>' : '<div style="width:14px"></div>'}
      ${acc.name}
    `;
    opt.addEventListener('click', (e) => {
      e.stopPropagation();
      providerMenu.classList.add('hidden');
      activeAccountId = acc.id;
      localStorage.setItem('active_account_id', activeAccountId);
      providerName.innerText = acc.name;
      renderDropdown();
      showView('data');
      fetchUsage();
    });
    providerOptions.appendChild(opt);
  });
}

providerTrigger.addEventListener('click', (e) => {
  e.stopPropagation();
  providerMenu.classList.toggle('hidden');
});

document.addEventListener('click', (e) => {
  if (!providerDropdown.contains(e.target)) {
    providerMenu.classList.add('hidden');
  }
});

providerAddBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  providerMenu.classList.add('hidden');
  openSetup('add');
});

function toggleUrlInput() {
  const provider = window.ApiProviders[setupProviderSelect.value];
  if (!provider) return;

  if (provider.requiresUrl) {
    apiUrlInput.classList.remove('hidden');
    apiUrlInput.placeholder = provider.urlPlaceholder || 'Base URL';
    getKeyLink.style.display = 'none';
  } else {
    apiUrlInput.classList.add('hidden');
    if (provider.keyLink) {
      getKeyLink.href = provider.keyLink;
      getKeyLink.style.display = 'block';
    } else {
      getKeyLink.style.display = 'none';
    }
  }
}

function openSetup(mode) {
  isEditing = (mode === 'edit');
  if (isEditing) {
    const acc = accounts.find(a => a.id === activeAccountId);
    if (acc) {
      setupDesc.innerText = 'Edit Account';
      keyNameInput.value = acc.name;
      setupProviderSelect.value = acc.type;
      apiUrlInput.value = acc.url || '';
      apiKeyInput.value = acc.key;
    }
    deleteBtn.classList.remove('hidden');
    cancelBtn.classList.remove('hidden');
  } else {
    setupDesc.innerText = 'Add New Account';
    keyNameInput.value = '';
    setupProviderSelect.value = 'openrouter';
    apiUrlInput.value = '';
    apiKeyInput.value = '';
    deleteBtn.classList.add('hidden');
    cancelBtn.classList.toggle('hidden', accounts.length === 0);
  }
  toggleUrlInput();
  showView('setup');
}

async function fetchUsage(skipFetch = false) {
  const acc = accounts.find(a => a.id === activeAccountId);
  if (!acc) return;
  
  const provider = window.ApiProviders[acc.type];
  if (!provider) return;
  
  if (!skipFetch) {
    statusDot.style.animation = 'pulse 0.5s infinite';
    statusDot.style.background = 'var(--color-warn)';
    statusDot.style.boxShadow = '0 0 8px var(--color-warn)';
  }
  
  try {
    let data;
    if (!skipFetch || !lastData[activeAccountId]) {
      data = await provider.fetchUsage(acc.key, acc.url, lastData[activeAccountId], logInfo);
      lastData[activeAccountId] = data;
    } else {
      data = lastData[activeAccountId];
    }
    
    if (!data.unlimited) {
      remainingText.innerHTML = `<span>$</span>${data.remaining.toFixed(2)}`;
      miniRemainingText.innerHTML = `<span>$</span>${data.remaining.toFixed(2)}`;
      
      const usedPercentage = data.limit > 0 ? Math.min((data.used / data.limit), 1) : 0;
      const remainingPercentage = Math.max(1 - usedPercentage, 0);
      
      const offset = NORMAL_CIRCUMFERENCE - (remainingPercentage * NORMAL_CIRCUMFERENCE);
      ringFill.style.strokeDashoffset = offset;
      
      // Update the background progress bar for mini mode (shrinks as usage increases)
      miniBgProgress.style.width = `${remainingPercentage * 100}%`;
      
      limitText.innerText = `$${data.used.toFixed(2)} / $${data.limit.toFixed(2)} Used`;
      miniUsedText.innerText = `$${data.used.toFixed(2)} Used`;
      
      updateRingColor(usedPercentage);
    } else {
      setUnlimitedRing(data.used);
    }

    extLabel1.innerText = data.stats[0].label;
    dailyUsage.innerText = data.stats[0].value;
    extLabel2.innerText = data.stats[1].label;
    monthlyUsage.innerText = data.stats[1].value;
    extLabel3.innerText = data.stats[2].label;
    totalUsage.innerText = data.stats[2].value;
    
    if (!skipFetch) setDotStatus('good');
  } catch (error) {
    logError(`${provider.name} Error: ${error.message}`);
    console.error(`${provider.name} fetch error:`, error);
    if (!skipFetch) handleError();
  }
}

// Caching latest data to re-render quickly when toggling mini mode
let lastData = {};

// (Cleaned up the old fetch functions, they are now inside providers.js)

function updateRingColor(usedPercentage) {
  if (usedPercentage > 0.9) {
    ringFill.style.stroke = 'var(--color-danger)';
    ringSvg.style.filter = 'drop-shadow(0 0 6px rgba(248, 113, 113, 0.4))';
    miniBgProgress.style.background = 'rgba(248, 113, 113, 0.3)';
    miniBgProgress.style.borderRightColor = 'rgba(248, 113, 113, 0.6)';
  } else if (usedPercentage > 0.75) {
    ringFill.style.stroke = 'var(--color-warn)';
    ringSvg.style.filter = 'drop-shadow(0 0 6px rgba(250, 204, 21, 0.4))';
    miniBgProgress.style.background = 'rgba(250, 204, 21, 0.3)';
    miniBgProgress.style.borderRightColor = 'rgba(250, 204, 21, 0.6)';
  } else {
    ringFill.style.stroke = 'var(--color-good)';
    ringSvg.style.filter = 'drop-shadow(0 0 6px rgba(74, 222, 128, 0.4))';
    miniBgProgress.style.background = 'rgba(74, 222, 128, 0.3)';
    miniBgProgress.style.borderRightColor = 'rgba(74, 222, 128, 0.6)';
  }
}

function setUnlimitedRing(usedAmount) {
  remainingText.innerHTML = `<span>$</span>∞`;
  miniRemainingText.innerHTML = `<span>$</span>∞`;
  
  limitText.innerText = `$${usedAmount.toFixed(2)} Used (Unlimited)`;
  miniUsedText.innerText = `$${usedAmount.toFixed(2)} Used`;
  
  ringFill.style.strokeDashoffset = 0;
  ringFill.style.stroke = 'var(--color-good)';
  ringSvg.style.filter = 'drop-shadow(0 0 6px rgba(74, 222, 128, 0.4))';
  miniBgProgress.style.width = '100%';
  miniBgProgress.style.background = 'rgba(74, 222, 128, 0.2)';
  miniBgProgress.style.borderRightColor = 'transparent';
}

function setDotStatus(status) {
  if (status === 'good') {
    statusDot.style.animation = 'pulse 2s infinite';
    statusDot.style.background = 'var(--color-good)';
    statusDot.style.boxShadow = '0 0 6px var(--color-good)';
  } else {
    statusDot.style.animation = 'none';
    statusDot.style.background = 'var(--color-danger)';
    statusDot.style.boxShadow = '0 0 6px var(--color-danger)';
  }
}

function handleError() {
  remainingText.innerHTML = `<span></span>Err`;
  miniRemainingText.innerHTML = `<span></span>Err`;
  
  limitText.innerText = 'Connection Failed';
  miniUsedText.innerText = 'Error';
  miniBgProgress.style.width = '0%';
  
  dailyUsage.innerText = `--`;
  monthlyUsage.innerText = `--`;
  totalUsage.innerText = `--`;
  setDotStatus('danger');
}

saveBtn.addEventListener('click', () => {
  const name = keyNameInput.value.trim() || 'My Account';
  const type = setupProviderSelect.value;
  const url = apiUrlInput.value.trim();
  const key = apiKeyInput.value.trim();
  
  if (!key || (type === 'newapi' && !url)) return;
  
  let needsFetch = true;
  
  if (isEditing && activeAccountId) {
    const acc = accounts.find(a => a.id === activeAccountId);
    if (acc) {
      // Check if credentials actually changed
      if (acc.key === key && acc.url === url && acc.type === type) {
        needsFetch = false; // Just updated name or something else, no need to hammer API
      }
      acc.name = name;
      acc.type = type;
      acc.url = url;
      acc.key = key;
    }
  } else {
    const newId = 'acc_' + Date.now();
    accounts.push({ id: newId, name, type, url, key });
    activeAccountId = newId;
    localStorage.setItem('active_account_id', activeAccountId);
  }
  
  localStorage.setItem('api_accounts', JSON.stringify(accounts));
  renderDropdown();
  showView('data');
  
  if (needsFetch) {
    // If we have to fetch, clear cache so we don't accidentally show old 429 data
    delete lastData[activeAccountId];
    fetchUsage();
  } else {
    // We didn't change the key/url, just re-render with existing data
    fetchUsage(true);
  }
  
  startRefresh();
});

deleteBtn.addEventListener('click', () => {
  accounts = accounts.filter(a => a.id !== activeAccountId);
  localStorage.setItem('api_accounts', JSON.stringify(accounts));
  if (accounts.length > 0) {
    activeAccountId = accounts[0].id;
    localStorage.setItem('active_account_id', activeAccountId);
    renderDropdown();
    showView('data');
    fetchUsage();
    startRefresh();
  } else {
    activeAccountId = null;
    localStorage.removeItem('active_account_id');
    renderDropdown();
    openSetup('add');
    stopRefresh();
  }
});

cancelBtn.addEventListener('click', () => {
  if (accounts.length > 0) {
    renderDropdown();
    showView('data');
    startRefresh();
  }
});

settingsBtn.addEventListener('click', () => {
  if (setupView.classList.contains('hidden')) {
    if (isMiniMode) {
      isMiniMode = false;
      localStorage.setItem('mini_mode', isMiniMode);
      applyMiniModeState();
    }
    openSetup('edit');
    stopRefresh();
  } else {
    if (accounts.length > 0) {
      // Just go back to data view without fetching if we were just looking
      renderDropdown();
      showView('data');
      startRefresh();
    }
  }
});

refreshBtn.addEventListener('click', () => {
  const icon = refreshBtn.querySelector('svg');
  icon.style.transition = 'transform 0.5s ease';
  icon.style.transform = `rotate(360deg)`;
  setTimeout(() => {
    icon.style.transition = 'none';
    icon.style.transform = `rotate(0deg)`;
  }, 500);
  
  fetchUsage();
});

closeBtn.addEventListener('click', () => {
  window.electronAPI.hideApp();
});

getKeyLink.addEventListener('click', (e) => {
  e.preventDefault();
  window.electronAPI.openExternal(getKeyLink.href);
});

function startRefresh() {
  stopRefresh();
  refreshInterval = setInterval(fetchUsage, 60000); // 1 min auto refresh
}

function stopRefresh() {
  if (refreshInterval) clearInterval(refreshInterval);
}

// Init
renderDropdown();
applyMiniModeState();
if (accounts.length > 0 && activeAccountId) {
  showView('data');
  fetchUsage();
  startRefresh();
} else {
  openSetup('add');
}
