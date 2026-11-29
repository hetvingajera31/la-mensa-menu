const DISH_PLACEHOLDER_IMG = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80';

function isDishImageEmpty(url) {
  const u = (url || '').trim();
  if (!u) return true;
  return u.indexOf('photo-1546069901-ba9599a7e63c') !== -1;
}

function resolveDishImage(item) {
  const cat = (adminState.categories || []).find(c => c.id === item.categoryId);
  const categoryImg = cat && cat.defaultImage ? cat.defaultImage.trim() : '';
  if (cat && cat.forceImage && categoryImg) return categoryImg;
  if (!isDishImageEmpty(item.image)) return item.image;
  return categoryImg || DISH_PLACEHOLDER_IMG;
}

// Admin Application State (Synchronized with Firebase Cloud)
const adminState = {
  settings: {},
  categories: [],
  items: [],
  activeTab: 'dishes',
  searchQuery: '',
  categoryFilter: 'all',
  menuFilter: 'all',
  activeMenuId: 'menu-regular',
  stockFilter: 'all',
  dietFilter: 'all',
  quickFilters: [
    { id: 'all', name: 'All Dishes', desc: 'Shows the complete menu and clears any filter.', alwaysShown: true },
    { id: 'veg', name: '100% Veg', desc: 'Shows vegetarian dishes.' },
    { id: 'jain', name: 'Jain Available', desc: 'Shows dishes that can be prepared Jain style.' },
    { id: 'special', name: "Chef's Specials", desc: 'Shows the chef-recommended dishes.' },
    { id: 'bestseller', name: 'Bestsellers', desc: 'Shows the most popular dishes.' },
    { id: 'beverages', name: 'Mocktails & Beverages', desc: 'Shows drinks and refreshers.' },
    { id: 'desserts', name: 'Desserts', desc: 'Shows sweet dishes and ice creams.' }
  ],
  customDishOptions: ['Tangy'],
  frontPageCards: [
    { id: 'contact', title: 'Contact Card', badge: 'CONTACT', shown: true, url: '#visit', image: '' },
    { id: 'maps', title: 'Google Maps', badge: 'MAPS', shown: true, url: 'https://goo.gl/maps/BPHVUQhLn2WfJgUg7', image: '' },
    { id: 'menu', title: 'Menu', badge: 'MENU', shown: true, url: '/menu', image: '' },
    { id: 'instagram', title: 'Instagram', badge: 'INSTAGRAM', shown: true, url: 'https://www.instagram.com/lamensa_multicuisine', image: '' },
    { id: 'mail', title: 'Mail', badge: 'EMAIL', shown: true, url: 'mailto:lamensasurat@gmail.com', image: '' },
    { id: 'review', title: 'Review Us', badge: 'REVIEW', shown: true, url: 'https://g.page/r/review', image: '' },
    { id: 'whatsapp', title: 'WhatsApp', badge: 'WHATSAPP', shown: true, url: 'https://wa.me/919875281816', image: '' },
    { id: 'call', title: 'Call', badge: 'CALL', shown: true, url: 'tel:+919875281816', image: '' }
  ],
  draftChangesCount: 0,
  hasDraftChanges: false
};

const DRAFT_STORAGE_KEY = 'lamensa_admin_draft_data';
let firebaseAdminRtdb = null;
const DEFAULT_ADMIN_PASS = 'lamensagroup';

// 1. Mark Changes in Draft (Conserves Firebase Cloud Write Quota!)
function markDraftChanged(actionDescription) {
  adminState.draftChangesCount = (adminState.draftChangesCount || 0) + 1;
  adminState.hasDraftChanges = true;

  const draftPayload = {
    settings: adminState.settings,
    categories: adminState.categories,
    items: adminState.items,
    quickFilters: adminState.quickFilters,
    customDishOptions: adminState.customDishOptions,
    frontPageCards: adminState.frontPageCards,
    draftChangesCount: adminState.draftChangesCount,
    savedAt: new Date().toISOString()
  };

  try {
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draftPayload));
  } catch (e) {
    console.warn('Draft save error:', e);
  }

  updateDraftNavigationUI();

  if (actionDescription) {
    showAdminToast(`${actionDescription} saved to Draft! Click "Save & Changes" in navbar to apply.`, 'info');
  }
}

// 2. Update Navbar Button & Cloud Status Badge UI
function updateDraftNavigationUI() {
  const btn = document.getElementById('navSavePublishBtn');
  const badge = document.getElementById('draftChangesBadge');
  const cloudBadge = document.getElementById('cloudStatusBadge');

  const count = adminState.draftChangesCount || 0;

  if (adminState.hasDraftChanges && count > 0) {
    if (badge) {
      badge.textContent = count;
      badge.classList.remove('hidden');
    }
    if (btn) {
      btn.classList.add('ring-2', 'ring-amber-300', 'shadow-lg');
    }
    if (cloudBadge) {
      cloudBadge.className = 'px-2.5 sm:px-3 py-1.5 rounded-full bg-amber-950/80 text-amber-300 border border-amber-500/40 text-[10px] sm:text-[11px] font-bold flex items-center gap-1.5 sm:gap-2 shadow-sm';
      cloudBadge.innerHTML = `<span class="w-1.5 sm:w-2 h-1.5 sm:h-2 rounded-full bg-amber-400 animate-ping"></span><span class="hidden sm:inline">${count} Draft Pending</span><span class="sm:hidden">${count} Draft</span>`;
    }
  } else {
    if (badge) {
      badge.classList.add('hidden');
    }
    if (btn) {
      btn.classList.remove('ring-2', 'ring-amber-300', 'shadow-lg');
    }
    if (cloudBadge) {
      cloudBadge.className = 'px-2.5 sm:px-3 py-1.5 rounded-full bg-emerald-950/80 text-emerald-400 border border-emerald-500/30 text-[10px] sm:text-[11px] font-bold flex items-center gap-1.5 sm:gap-2 shadow-sm';
      cloudBadge.innerHTML = `<span class="w-1.5 sm:w-2 h-1.5 sm:h-2 rounded-full bg-emerald-400 animate-pulse"></span><span class="hidden sm:inline">Cloud Synced (Live)</span><span class="sm:hidden">Live</span>`;
    }
  }
}

// 3. Publish All Draft Changes to Firebase Cloud in ONE Single Request
async function publishDraftToFirebase() {
  const btn = document.getElementById('navSavePublishBtn');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner animate-spin text-xs"></i> <span>Saving...</span>';
  }

  try {
    const pushed = await pushStateToFirebase();
    if (pushed) {
      adminState.hasDraftChanges = false;
      adminState.draftChangesCount = 0;
      localStorage.removeItem(DRAFT_STORAGE_KEY);
      updateDraftNavigationUI();
      showAdminToast('All draft changes published to live menu!', 'success');
    } else {
      showAdminToast('Could not sync to cloud. Your draft is still saved locally.', 'warning');
    }
  } catch (err) {
    showAdminToast('Sync error: ' + err.message, 'warning');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = `
        <i class="fa-solid fa-floppy-disk text-xs"></i>
        <span class="hidden xs:inline sm:inline">Save & Changes</span>
        <span class="xs:hidden sm:hidden">Save</span>
        <span id="draftChangesBadge" class="hidden px-1.5 py-0.2 rounded-full bg-[#0d2d24] text-[#ffdaa9] text-[10px] font-extrabold">0</span>
      `;
      updateDraftNavigationUI();
    }
  }
}

// Warn if navigating away with unsaved draft
window.addEventListener('beforeunload', (e) => {
  if (adminState.hasDraftChanges && adminState.draftChangesCount > 0) {
    e.preventDefault();
    e.returnValue = '';
  }
});

let isAdminAuthed = false;
let adminDataLoadPromise = null;

// Clear any stored admin session so refresh/reload always requires the password screen
try {
  sessionStorage.removeItem('lamensa_admin_auth');
} catch (e) {}

// ==================== 2FA / TOTP AUTHENTICATION ENGINE (RFC 6238) ====================

function base32Decode(base32) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const cleaned = (base32 || '').replace(/=+$/, '').toUpperCase().replace(/[\s-]/g, '');
  let bits = '';
  for (let i = 0; i < cleaned.length; i++) {
    const val = alphabet.indexOf(cleaned[i]);
    if (val === -1) throw new Error('Invalid Base32 character: ' + cleaned[i]);
    bits += val.toString(2).padStart(5, '0');
  }
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.substring(i, i + 8), 2));
  }
  return new Uint8Array(bytes);
}

function generateBase32Secret(length = 16) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const bytes = new Uint8Array(length);
  if (window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  let secret = '';
  for (let i = 0; i < length; i++) {
    secret += alphabet[bytes[i] % alphabet.length];
  }
  return secret;
}

function generateEmergencyRecoveryCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(8);
  if (window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 8; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  let p1 = '', p2 = '';
  for (let i = 0; i < 4; i++) p1 += chars[bytes[i] % chars.length];
  for (let i = 4; i < 8; i++) p2 += chars[bytes[i] % chars.length];
  return `LM-${p1}-${p2}`;
}

async function generateBrowserTOTP(secretBase32, timeSec = Math.floor(Date.now() / 1000), timeStep = 30) {
  const counter = Math.floor(timeSec / timeStep);
  const counterBuffer = new ArrayBuffer(8);
  const view = new DataView(counterBuffer);
  view.setUint32(0, Math.floor(counter / 0x100000000), false);
  view.setUint32(4, counter >>> 0, false);

  const keyBytes = base32Decode(secretBase32);
  const cryptoKey = await window.crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign']
  );

  const signature = await window.crypto.subtle.sign('HMAC', cryptoKey, counterBuffer);
  const hmac = new Uint8Array(signature);
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  const otp = binary % 1000000;
  return otp.toString().padStart(6, '0');
}

async function verifyBrowserTOTP(token, secretBase32) {
  if (!token || !secretBase32) return false;
  const cleanToken = token.toString().trim().replace(/[\s-]/g, '');
  if (cleanToken.length !== 6) return false;
  const now = Math.floor(Date.now() / 1000);
  // Check drift window of [-60s, -30s, 0s, +30s, +60s]
  for (const offset of [0, -1, 1, -2, 2]) {
    try {
      const code = await generateBrowserTOTP(secretBase32, now + offset * 30);
      if (code === cleanToken) return true;
    } catch (e) {
      console.warn('TOTP verification step error:', e);
    }
  }
  return false;
}

// Switch between Password, 2FA Authenticator, and Recovery Code steps
function switchAuthStep(step) {
  const stepPassword = document.getElementById('adminAuthStepPassword');
  const step2FA = document.getElementById('adminAuthStep2FA');
  const stepBackup = document.getElementById('adminAuthStepBackup');

  if (stepPassword) stepPassword.classList.add('hidden');
  if (step2FA) step2FA.classList.add('hidden');
  if (stepBackup) stepBackup.classList.add('hidden');

  if (step === '2fa') {
    if (step2FA) step2FA.classList.remove('hidden');
    const err2fa = document.getElementById('admin2FAError');
    if (err2fa) err2fa.classList.add('hidden');
    const input2fa = document.getElementById('admin2FACodeInput');
    if (input2fa) {
      input2fa.value = '';
      setTimeout(() => input2fa.focus(), 150);
    }
  } else if (step === 'backup') {
    if (stepBackup) stepBackup.classList.remove('hidden');
    const errBackup = document.getElementById('adminBackupError');
    if (errBackup) errBackup.classList.add('hidden');
    const inputBackup = document.getElementById('adminBackupCodeInput');
    if (inputBackup) {
      inputBackup.value = '';
      setTimeout(() => inputBackup.focus(), 150);
    }
  } else {
    if (stepPassword) stepPassword.classList.remove('hidden');
    const errPass = document.getElementById('adminLoginError');
    if (errPass) errPass.classList.add('hidden');
    const passInput = document.getElementById('adminPasswordInput');
    if (passInput) setTimeout(() => passInput.focus(), 150);
  }
}

// Check Admin Authentication on Load (Always requires password on page reload / refresh)
function checkAdminAuth() {
  const lockScreen = document.getElementById('adminLockScreen');
  if (!lockScreen) return;
  
  if (isAdminAuthed) {
    lockScreen.classList.add('hidden');
  } else {
    lockScreen.classList.remove('hidden');
    switchAuthStep('password');
    const passInput = document.getElementById('adminPasswordInput');
    const errEl = document.getElementById('adminLoginError');
    if (errEl) errEl.classList.add('hidden');
    if (passInput) {
      passInput.value = '';
      setTimeout(() => passInput.focus(), 150);
    }
  }
}

// Handle Admin Unlock Submit (Step 1: Password)
async function handleAdminLogin(e) {
  if (e) e.preventDefault();
  const passInput = document.getElementById('adminPasswordInput');
  const errEl = document.getElementById('adminLoginError');
  const entered = (passInput ? passInput.value : '').trim();

  // Wait if data load is currently in flight
  if (adminDataLoadPromise) {
    try {
      await adminDataLoadPromise;
    } catch (ignore) {}
  }

  const customPass = adminState.settings && adminState.settings.adminPassword;
  if (entered === DEFAULT_ADMIN_PASS || (customPass && entered === customPass)) {
    if (errEl) errEl.classList.add('hidden');

    // Check if Two-Factor Authentication is enabled
    const has2FA = Boolean(adminState.settings && adminState.settings.twoFactorEnabled && adminState.settings.twoFactorSecret);
    if (has2FA) {
      switchAuthStep('2fa');
      return;
    }

    isAdminAuthed = true;
    const lockScreen = document.getElementById('adminLockScreen');
    if (lockScreen) lockScreen.classList.add('hidden');
    showAdminToast('Dashboard Unlocked. Welcome!', 'success');
  } else {
    if (errEl) {
      errEl.textContent = 'Incorrect password. Please try again.';
      errEl.classList.remove('hidden');
    }
    if (passInput) {
      passInput.classList.add('border-rose-500');
      setTimeout(() => passInput.classList.remove('border-rose-500'), 1500);
      passInput.focus();
    }
  }
}

// Handle Admin 2FA Code Submit (Step 2: 6-Digit TOTP Code)
async function handleAdmin2FASubmit(e) {
  if (e) e.preventDefault();
  const codeInput = document.getElementById('admin2FACodeInput');
  const errEl = document.getElementById('admin2FAError');
  const entered = (codeInput ? codeInput.value : '').trim().replace(/[\s-]/g, '');

  if (!entered || entered.length !== 6) {
    if (errEl) {
      errEl.textContent = 'Please enter all 6 digits.';
      errEl.classList.remove('hidden');
    }
    if (codeInput) codeInput.focus();
    return;
  }

  const secret = adminState.settings && adminState.settings.twoFactorSecret;
  if (!secret) {
    isAdminAuthed = true;
    const lockScreen = document.getElementById('adminLockScreen');
    if (lockScreen) lockScreen.classList.add('hidden');
    showAdminToast('Dashboard Unlocked.', 'info');
    return;
  }

  const isValid = await verifyBrowserTOTP(entered, secret);
  if (isValid) {
    isAdminAuthed = true;
    if (errEl) errEl.classList.add('hidden');
    const lockScreen = document.getElementById('adminLockScreen');
    if (lockScreen) lockScreen.classList.add('hidden');
    if (codeInput) codeInput.value = '';
    showAdminToast('2FA Verified! Dashboard Unlocked.', 'success');
  } else {
    if (errEl) {
      errEl.textContent = 'Invalid 6-digit code. Please check Google Authenticator.';
      errEl.classList.remove('hidden');
    }
    if (codeInput) {
      codeInput.classList.add('border-rose-500');
      setTimeout(() => codeInput.classList.remove('border-rose-500'), 1500);
      codeInput.focus();
    }
  }
}

// Handle Admin Recovery Code Submit (Step 3: Emergency Recovery)
function handleAdminBackupCodeSubmit(e) {
  if (e) e.preventDefault();
  const backupInput = document.getElementById('adminBackupCodeInput');
  const errEl = document.getElementById('adminBackupError');
  const entered = (backupInput ? backupInput.value : '').toUpperCase().replace(/[\s-]/g, '');
  const saved = (adminState.settings && adminState.settings.twoFactorRecoveryCode || '').toUpperCase().replace(/[\s-]/g, '');

  if (!entered) {
    if (errEl) {
      errEl.textContent = 'Please enter your emergency recovery code.';
      errEl.classList.remove('hidden');
    }
    if (backupInput) backupInput.focus();
    return;
  }

  if (saved && entered === saved) {
    isAdminAuthed = true;
    if (errEl) errEl.classList.add('hidden');
    const lockScreen = document.getElementById('adminLockScreen');
    if (lockScreen) lockScreen.classList.add('hidden');
    if (backupInput) backupInput.value = '';
    showAdminToast('Emergency Recovery Code accepted! Dashboard Unlocked.', 'success');
  } else {
    if (errEl) {
      errEl.textContent = 'Invalid recovery code. Please check and try again.';
      errEl.classList.remove('hidden');
    }
    if (backupInput) {
      backupInput.classList.add('border-rose-500');
      setTimeout(() => backupInput.classList.remove('border-rose-500'), 1500);
      backupInput.focus();
    }
  }
}

// Initialize Admin on DOM Ready
document.addEventListener('DOMContentLoaded', () => {
  checkAdminAuth();
  adminDataLoadPromise = fetchAdminData();
  setupEventListeners();
  initFirebaseLiveListener();
});

// 1. Fetch Full Dataset from Firebase Cloud Priority 1
async function fetchAdminData() {
  const cfg = window.FIREBASE_CONFIG;
  let loaded = false;

  if (cfg && cfg.databaseURL) {
    try {
      const fbRes = await fetch(`${cfg.databaseURL}/menu.json?t=${Date.now()}`);
      const cloudData = await fbRes.json();
      if (cloudData && cloudData.items && cloudData.items.length) {
        adminState.settings = cloudData.settings || {};
        adminState.categories = cloudData.categories || [];
        adminState.items = cloudData.items || [];
        if (cloudData.quickFilters && cloudData.quickFilters.length) adminState.quickFilters = cloudData.quickFilters;
        if (cloudData.customDishOptions) adminState.customDishOptions = cloudData.customDishOptions;
        if (cloudData.frontPageCards && cloudData.frontPageCards.length) adminState.frontPageCards = cloudData.frontPageCards;
        loaded = true;
        console.log('⚡ Loaded directly from Firebase Cloud:', adminState.items.length, 'items');
      }
    } catch (e) {
      console.warn('Firebase direct load error:', e);
    }
  }

  // Fallback to Express backend if needed
  if (!loaded) {
    try {
      const res = await fetch('/api/data?t=' + Date.now());
      const data = await res.json();
      if (data && data.success && data.data) {
        adminState.settings = data.data.settings || {};
        adminState.categories = data.data.categories || [];
        adminState.items = data.data.items || [];
      }
    } catch (apiErr) {
      console.warn('Local API load error:', apiErr);
    }
  }

  // Check if an uncommitted local draft exists in localStorage (preserves work on refresh!)
  try {
    const draftRaw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (draftRaw) {
      const draftObj = JSON.parse(draftRaw);
      if (draftObj && draftObj.items && draftObj.items.length) {
        if (adminState.items && adminState.items.length > draftObj.items.length) {
          console.log('Stale local draft ignored because cloud database has more/newer items (' + adminState.items.length + ' vs ' + draftObj.items.length + ')');
          localStorage.removeItem(DRAFT_STORAGE_KEY);
        } else {
          adminState.settings = draftObj.settings || adminState.settings;
          adminState.categories = draftObj.categories || adminState.categories;
          adminState.items = draftObj.items || adminState.items;
          if (draftObj.quickFilters) adminState.quickFilters = draftObj.quickFilters;
          if (draftObj.customDishOptions) adminState.customDishOptions = draftObj.customDishOptions;
          if (draftObj.frontPageCards) adminState.frontPageCards = draftObj.frontPageCards;
          adminState.draftChangesCount = draftObj.draftChangesCount || 1;
          adminState.hasDraftChanges = true;
          console.log('Restored unsaved local draft with', adminState.draftChangesCount, 'changes');
        }
      }
    }
  } catch (draftErr) {
    console.warn('Draft restoration warning:', draftErr);
  }

  // Ensure menus list is loaded from server if missing
  if (!adminState.settings || !adminState.settings.menus || !adminState.settings.menus.length) {
    try {
      const mRes = await fetch('/api/menus?t=' + Date.now());
      const mData = await mRes.json();
      if (mData && mData.success && mData.menus) {
        if (!adminState.settings) adminState.settings = {};
        adminState.settings.menus = mData.menus;
        if (mData.activeMenuId && !adminState.settings.activeMenuId) {
          adminState.settings.activeMenuId = mData.activeMenuId;
        }
      }
    } catch (e) {
      console.warn('Failed to load /api/menus:', e);
    }
  }

  updateMetrics();
  renderDishesTable();
  renderCategoriesGrid();
  populateCategoryDropdowns();
  populateProfileForm();
  populateFrontPageForm();
  updateDraftNavigationUI();
  updateActiveMenuSwitcherUI();
}

// ================= DYNAMIC MULTI-MENU CONTROLLER =================
function getAvailableMenus() {
  if (adminState.settings && Array.isArray(adminState.settings.menus) && adminState.settings.menus.length > 0) {
    return adminState.settings.menus;
  }
  return [
    { id: 'menu-regular', name: 'Regular Menu', badge: 'Regular' },
    { id: 'menu-special', name: 'Special Menu', badge: 'Special' }
  ];
}

function getActiveMenuId() {
  return (adminState.settings && adminState.settings.activeMenuId) || adminState.activeMenuId || 'menu-regular';
}

function updateActiveMenuSwitcherUI() {
  const activeId = getActiveMenuId();
  adminState.activeMenuId = activeId;
  const menus = getAvailableMenus();

  const activeMenu = menus.find(m => m.id === activeId) || menus[0] || { id: 'menu-regular', name: 'Regular Menu' };

  const badge = document.getElementById('activeMenuDisplayBadge');
  const countBadge = document.getElementById('activeMenuDishCount');
  const container = document.getElementById('dynamicMenuButtonsContainer');

  const liveCount = (adminState.items || []).filter(i => {
    const mIds = i.menuIds || ['menu-regular'];
    return mIds.includes(activeId);
  }).length;

  if (badge) {
    badge.textContent = activeMenu.name;
  }
  if (countBadge) {
    countBadge.textContent = `${liveCount} dishes live`;
  }

  // Render Pill Buttons inside container
  if (container) {
    container.innerHTML = menus.map(m => {
      const isCur = m.id === activeId;
      if (isCur) {
        return `
          <button
            type="button"
            onclick="switchActiveMenu('${m.id}')"
            class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer bg-[#dfb15b] text-[#09221b] shadow-sm transform scale-100"
            title="${m.name} is currently LIVE"
          >
            <i class="fa-solid fa-check text-[10px]"></i>
            <span>${m.name}</span>
          </button>
        `;
      } else {
        return `
          <button
            type="button"
            onclick="switchActiveMenu('${m.id}')"
            class="px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer text-stone-300 hover:text-white hover:bg-white/10"
            title="Click to make ${m.name} LIVE"
          >
            <span class="w-1.5 h-1.5 rounded-full bg-stone-400"></span>
            <span>${m.name}</span>
          </button>
        `;
      }
    }).join('');
  }

  // Also update dish filter dropdown #dishMenuFilter
  const filterSel = document.getElementById('dishMenuFilter');
  if (filterSel) {
    const prevVal = filterSel.value || adminState.menuFilter || 'all';
    filterSel.innerHTML = `
      <option value="all">🌐 All Menus (${adminState.items ? adminState.items.length : 0})</option>
      ${menus.map(m => {
        const c = (adminState.items || []).filter(i => (i.menuIds || ['menu-regular']).includes(m.id)).length;
        return `<option value="${m.id}">${m.name} (${c} items)</option>`;
      }).join('')}
    `;
    if (Array.from(filterSel.options).some(o => o.value === prevVal)) {
      filterSel.value = prevVal;
    } else {
      filterSel.value = 'all';
      adminState.menuFilter = 'all';
    }
  }
}

async function switchActiveMenu(menuId) {
  if (!adminState.settings) adminState.settings = {};
  adminState.settings.activeMenuId = menuId;
  adminState.activeMenuId = menuId;
  updateActiveMenuSwitcherUI();

  const menus = getAvailableMenus();
  const targetMenu = menus.find(m => m.id === menuId);
  const targetName = targetMenu ? targetMenu.name : menuId;

  // 1. Instant local BroadcastChannel (0ms sync to all open customer tabs in the browser!)
  try {
    if ('BroadcastChannel' in window) {
      const ch = new BroadcastChannel('lamensa_menu_sync');
      ch.postMessage({ type: 'MENU_SWITCHED', activeMenuId: menuId });
      setTimeout(() => ch.close(), 1000);
    }
    localStorage.setItem('lamensa_active_menu_id', menuId);
    localStorage.setItem('lamensa_menu_switch_time', Date.now());
  } catch (e) {}

  // 2. Instant direct write to Firebase RTDB (updates all mobile devices & customers in real time!)
  const cfg = window.FIREBASE_CONFIG;
  if (cfg && cfg.databaseURL) {
    try {
      fetch(`${cfg.databaseURL}/menu/settings/activeMenuId.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(menuId)
      }).catch(err => console.warn('Direct RTDB switch error:', err));

      if (window.firebase && firebase.database) {
        firebase.database().ref('menu/settings/activeMenuId').set(menuId).catch(() => {});
      }
    } catch (e) {}
  }

  showAdminToast(`✓ Live customer menu switched to: ${targetName}`, 'success');

  // 3. Server API sync
  try {
    await fetch('/api/menu/switch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ menuId })
    });
  } catch (e) {
    console.error('Menu switch error:', e);
  }
}

// ================= DYNAMIC DISH MODAL MENU CHECKBOXES =================
function populateDishModalMenuCheckboxes(selectedMenuIds = []) {
  const container = document.getElementById('dishModalMenuCheckboxesContainer');
  if (!container) return;

  const menus = getAvailableMenus();
  const curActive = getActiveMenuId();

  if (!selectedMenuIds || selectedMenuIds.length === 0) {
    selectedMenuIds = [curActive];
  }

  container.innerHTML = menus.map(m => {
    const isChecked = selectedMenuIds.includes(m.id);
    return `
      <label class="flex items-center gap-2 p-2.5 bg-white rounded-xl border ${isChecked ? 'border-[#dfb15b] bg-amber-50/40' : 'border-stone-200'} cursor-pointer hover:bg-amber-50/50 transition">
        <input
          type="checkbox"
          class="dish-menu-checkbox w-4 h-4 rounded accent-[#0d2d24] cursor-pointer"
          data-menu-id="${m.id}"
          ${isChecked ? 'checked' : ''}
          onchange="this.closest('label').classList.toggle('border-[#dfb15b]', this.checked); this.closest('label').classList.toggle('bg-amber-50/40', this.checked);"
        />
        <div class="flex-1 min-w-0">
          <div class="font-bold text-stone-800 text-xs truncate">${m.name}</div>
          ${m.badge ? `<span class="text-[10px] text-amber-700 bg-amber-100 px-1.5 py-0.2 rounded font-semibold">${m.badge}</span>` : ''}
        </div>
      </label>
    `;
  }).join('');
}

// ================= CREATE MENU MODAL CONTROLLER =================
function openCreateMenuModal() {
  const modal = document.getElementById('createMenuModal');
  if (!modal) return;

  const form = document.getElementById('createMenuForm');
  if (form) form.reset();

  // Populate copy from dropdown
  const copySel = document.getElementById('newMenuCopyFromSelect');
  if (copySel) {
    const menus = getAvailableMenus();
    copySel.innerHTML = `
      <option value="">Start Empty (0 Dishes)</option>
      ${menus.map(m => `
        <option value="${m.id}">Copy all dishes from ${m.name}</option>
      `).join('')}
    `;
  }

  modal.classList.remove('hidden');
  const nameInput = document.getElementById('newMenuNameInput');
  if (nameInput) setTimeout(() => nameInput.focus(), 50);
}

function closeCreateMenuModal() {
  const modal = document.getElementById('createMenuModal');
  if (modal) modal.classList.add('hidden');
}

async function submitCreateNewMenu(event) {
  event.preventDefault();
  const nameInput = document.getElementById('newMenuNameInput');
  const badgeInput = document.getElementById('newMenuBadgeInput');
  const descInput = document.getElementById('newMenuDescInput');
  const copySel = document.getElementById('newMenuCopyFromSelect');
  const submitBtn = document.getElementById('createMenuSubmitBtn');

  const name = nameInput ? nameInput.value.trim() : '';
  const badge = badgeInput ? badgeInput.value.trim() : '';
  const description = descInput ? descInput.value.trim() : '';
  const copyFromMenuId = copySel ? copySel.value : '';

  if (!name) {
    alert('Please enter a menu name.');
    return;
  }

  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fa-solid fa-spinner animate-spin text-xs"></i> Creating...';
  }

  try {
    const res = await fetch('/api/menus', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, badge, description, copyFromMenuId })
    });
    const data = await res.json();
    if (data.success) {
      if (!adminState.settings) adminState.settings = {};
      adminState.settings.menus = data.menus;
      closeCreateMenuModal();
      showAdminToast(`✓ Menu "${name}" created successfully!`, 'success');
      await fetchAdminData();
      publishDraftToFirebase();
    } else {
      alert('Error creating menu: ' + data.message);
    }
  } catch (err) {
    console.error('Create menu error:', err);
    alert('Failed to create menu.');
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<i class="fa-solid fa-check text-xs"></i> <span>Create Menu</span>';
    }
  }
}

// ================= MANAGE MENUS MODAL CONTROLLER =================
function openManageMenusModal() {
  const modal = document.getElementById('manageMenusModal');
  if (!modal) return;

  renderManageMenusList();
  modal.classList.remove('hidden');
}

function closeManageMenusModal() {
  const modal = document.getElementById('manageMenusModal');
  if (modal) modal.classList.add('hidden');
}

function renderManageMenusList() {
  const container = document.getElementById('manageMenusListContainer');
  if (!container) return;

  const menus = getAvailableMenus();
  const activeId = getActiveMenuId();

  container.innerHTML = menus.map(m => {
    const isLive = m.id === activeId;
    const isDefault = m.id === 'menu-regular';
    const dishCount = (adminState.items || []).filter(i => (i.menuIds || ['menu-regular']).includes(m.id)).length;

    return `
      <div class="p-3.5 rounded-2xl border ${isLive ? 'border-[#dfb15b] bg-amber-50/50' : 'border-stone-200 bg-white'} flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
        <div class="flex items-center gap-3">
          <div class="w-9 h-9 rounded-xl ${isLive ? 'bg-[#dfb15b] text-[#09221b]' : 'bg-stone-100 text-stone-600'} flex items-center justify-center font-bold text-sm shrink-0">
            <i class="fa-solid ${isLive ? 'fa-bell-concierge' : 'fa-book-open'}"></i>
          </div>
          <div>
            <div class="flex items-center gap-2">
              <span class="font-bold text-sm text-[#0d2d24]">${m.name}</span>
              ${m.badge ? `<span class="text-[10px] bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full font-bold">${m.badge}</span>` : ''}
              ${isLive ? `<span class="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold flex items-center gap-1"><span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span> LIVE</span>` : ''}
            </div>
            <div class="text-xs text-stone-500 mt-0.5 flex items-center gap-3">
              <span><i class="fa-solid fa-utensils text-[10px]"></i> <strong>${dishCount}</strong> dishes</span>
              ${m.description ? `<span>• ${m.description}</span>` : ''}
            </div>
          </div>
        </div>

        <div class="flex items-center gap-2 w-full sm:w-auto justify-end">
          ${!isLive ? `
            <button
              type="button"
              onclick="switchActiveMenu('${m.id}'); renderManageMenusList();"
              class="px-3 py-1.5 rounded-xl bg-[#0d2d24] hover:bg-[#153f33] text-[#ffdaa9] font-bold text-xs flex items-center gap-1 shadow-xs transition cursor-pointer"
            >
              <i class="fa-solid fa-check text-[10px]"></i>
              <span>Make Live</span>
            </button>
          ` : `
            <span class="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-200">
              Active on QR
            </span>
          `}

          ${!isDefault ? `
            <button
              type="button"
              onclick="deleteCustomMenu('${m.id}', '${m.name.replace(/'/g, "\\'")}')"
              class="p-2 rounded-xl text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition cursor-pointer"
              title="Delete Menu"
            >
              <i class="fa-solid fa-trash-can text-xs"></i>
            </button>
          ` : `
            <span class="text-[11px] text-stone-400 italic px-2 py-1" title="Primary regular menu cannot be deleted">
              Primary
            </span>
          `}
        </div>
      </div>
    `;
  }).join('');
}

async function deleteCustomMenu(menuId, menuName) {
  if (!confirm(`Are you sure you want to delete the menu "${menuName}"?\nDishes assigned to this menu will remain safe in other menus.`)) {
    return;
  }

  try {
    const res = await fetch(`/api/menus/${menuId}`, {
      method: 'DELETE'
    });
    const data = await res.json();
    if (data.success) {
      if (!adminState.settings) adminState.settings = {};
      adminState.settings.menus = data.menus;
      if (data.activeMenuId) adminState.settings.activeMenuId = data.activeMenuId;
      showAdminToast(`✓ Menu "${menuName}" deleted`, 'info');
      await fetchAdminData();
      publishDraftToFirebase();
      renderManageMenusList();
    } else {
      alert('Error deleting menu: ' + data.message);
    }
  } catch (err) {
    console.error('Delete menu error:', err);
    alert('Failed to delete menu.');
  }
}

// ================= CLONE MENU MODAL CONTROLLER =================
function openCloneMenuModal() {
  const m = document.getElementById('cloneMenuModal');
  if (!m) return;

  const menus = getAvailableMenus();
  const fromSel = document.getElementById('cloneFromMenuSelect');
  const toSel = document.getElementById('cloneToMenuSelect');

  if (fromSel && toSel) {
    const optionsHtml = menus.map(x => `<option value="${x.id}">${x.name}</option>`).join('');
    fromSel.innerHTML = optionsHtml;
    toSel.innerHTML = optionsHtml;

    if (menus.length > 1) {
      toSel.selectedIndex = 1;
    }
  }

  m.classList.remove('hidden');
}

function closeCloneMenuModal() {
  const m = document.getElementById('cloneMenuModal');
  if (m) m.classList.add('hidden');
}

async function executeCloneMenu() {
  const fromSel = document.getElementById('cloneFromMenuSelect');
  const toSel = document.getElementById('cloneToMenuSelect');
  if (!fromSel || !toSel) return;

  const fromMenuId = fromSel.value;
  const toMenuId = toSel.value;

  if (fromMenuId === toMenuId) {
    alert('Source aur Destination alag-alag menu hone chahiye.');
    return;
  }

  const btn = document.getElementById('startCloneBtn');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner animate-spin text-xs"></i> Cloning Dishes...';
  }

  try {
    const res = await fetch('/api/menu/clone', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fromMenuId, toMenuId, mode: 'duplicate' })
    });
    const data = await res.json();
    if (data.success) {
      closeCloneMenuModal();
      showAdminToast(`✓ ${data.clonedCount} dishes successfully cloned!`, 'success');
      await fetchAdminData();
      publishDraftToFirebase();
    } else {
      alert('Error cloning dishes: ' + data.message);
    }
  } catch (err) {
    console.error('Clone error:', err);
    alert('Failed to clone menu.');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-copy text-xs"></i> Copy All Dishes Now';
    }
  }
}

// Live Firebase RTDB connection listener
function initFirebaseLiveListener() {
  const cfg = window.FIREBASE_CONFIG;
  if (window.firebase && cfg && cfg.apiKey) {
    try {
      if (!firebase.apps.length) firebase.initializeApp(cfg);
      if (cfg.databaseURL && firebase.database) {
        firebaseAdminRtdb = firebase.database().ref('menu');
        firebaseAdminRtdb.on('value', (snap) => {
          // If admin has uncommitted draft changes, do NOT overwrite their screen!
          if (adminState.hasDraftChanges) return;

          const cloudData = snap.val();
          if (cloudData && cloudData.items && cloudData.items.length) {
            adminState.settings = cloudData.settings || adminState.settings;
            adminState.categories = cloudData.categories || adminState.categories;
            adminState.items = cloudData.items || adminState.items;
            if (cloudData.quickFilters) adminState.quickFilters = cloudData.quickFilters;
            if (cloudData.customDishOptions) adminState.customDishOptions = cloudData.customDishOptions;
            if (cloudData.frontPageCards) adminState.frontPageCards = cloudData.frontPageCards;
            
            updateMetrics();
            renderDishesTable();
            renderCategoriesGrid();
            populateCategoryDropdowns();
          }
        });
      }
    } catch (err) {
      console.warn('Firebase live listener init warning:', err);
    }
  }
}

// Push State to Firebase Cloud
async function pushStateToFirebase() {
  const payload = {
    settings: adminState.settings,
    categories: adminState.categories,
    items: adminState.items,
    quickFilters: adminState.quickFilters,
    customDishOptions: adminState.customDishOptions,
    frontPageCards: adminState.frontPageCards,
    updatedAt: new Date().toISOString()
  };

  const cfg = window.FIREBASE_CONFIG;
  let pushed = false;

  // 1. Direct REST PUT to Firebase RTDB
  if (cfg && cfg.databaseURL) {
    try {
      const restRes = await fetch(`${cfg.databaseURL}/menu.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (restRes.ok) pushed = true;
    } catch (e) {
      console.warn('REST push error:', e);
    }
  }

  // 2. Firebase SDK fallback
  if (firebaseAdminRtdb) {
    try {
      await firebaseAdminRtdb.set(payload);
      pushed = true;
    } catch (e) {}
  }

  // 3. Background server sync
  fetch('/api/settings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      settings: adminState.settings,
      quickFilters: adminState.quickFilters,
      customDishOptions: adminState.customDishOptions,
      categories: adminState.categories,
      items: adminState.items
    })
  }).catch(() => {});

  return pushed;
}

// 2. Update Top 4 Metric Cards
function updateMetrics() {
  const total = adminState.items.length;
  const inStock = adminState.items.filter(i => i.isAvailable !== false).length;
  const soldOut = total - inStock;
  const chefSpecials = adminState.items.filter(i => i.isChefSpecial).length;
  const totalCats = adminState.categories.length;

  document.getElementById('adminStatTotalDishes').textContent = total;
  document.getElementById('adminStatTotalCats').textContent = `${totalCats} Categories`;
  document.getElementById('adminStatInStock').textContent = inStock;
  document.getElementById('adminStatSoldOut').textContent = soldOut;
  document.getElementById('adminStatChefSpecials').textContent = chefSpecials;

  document.getElementById('tabDishesCount').textContent = total;
  document.getElementById('tabCatsCount').textContent = totalCats;
}

// 3. Tab Switching
function switchAdminTab(tabId) {
  adminState.activeTab = tabId;

  // Update tab buttons
  document.querySelectorAll('.admin-tab-btn').forEach(btn => btn.classList.remove('active'));
  const activeBtn = document.getElementById(`adminTabBtn-${tabId}`);
  if (activeBtn) activeBtn.classList.add('active');

  // Update panes
  document.querySelectorAll('.admin-pane').forEach(pane => pane.classList.add('hidden'));
  const activePane = document.getElementById(`adminPane-${tabId}`);
  if (activePane) activePane.classList.remove('hidden');

  // Trigger relevant renders
  if (tabId === 'dishes') renderDishesTable();
  if (tabId === 'categories') renderCategoriesGrid();
  if (tabId === 'profile') populateProfileForm();
  if (tabId === 'frontpage') populateFrontPageForm();
}

// 4. TAB 1: MANAGE DISHES (Screenshot 5)
function renderDishesTable() {
  const tbody = document.getElementById('dishesTableBody');
  const emptyState = document.getElementById('dishesEmptyState');
  if (!tbody) return;

  const currency = adminState.settings.currencySymbol || '₹';

  // Filter items
  let filtered = adminState.items.filter(item => {
    // Search query
    if (adminState.searchQuery) {
      const q = adminState.searchQuery.toLowerCase();
      const matchName = item.name.toLowerCase().includes(q);
      const matchDesc = (item.description || '').toLowerCase().includes(q);
      if (!matchName && !matchDesc) return false;
    }

    // Category filter
    if (adminState.categoryFilter !== 'all' && item.categoryId !== adminState.categoryFilter) {
      return false;
    }

    // Menu filter
    if (adminState.menuFilter && adminState.menuFilter !== 'all') {
      const mIds = item.menuIds || ['menu-regular'];
      if (!mIds.includes(adminState.menuFilter)) return false;
    }

    // Stock filter
    const isAvail = item.isAvailable !== false;
    if (adminState.stockFilter === 'instock' && !isAvail) return false;
    if (adminState.stockFilter === 'soldout' && isAvail) return false;

    // Dietary filter
    if (adminState.dietFilter === 'jain' && !item.isJain) return false;
    if (adminState.dietFilter === 'special' && !item.isChefSpecial) return false;
    if (adminState.dietFilter === 'bestseller' && !item.isBestseller) return false;

    return true;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = '';
    emptyState.classList.remove('hidden');
    return;
  }
  emptyState.classList.add('hidden');

  tbody.innerHTML = filtered.map(item => {
    const isAvailable = item.isAvailable !== false;
    const catObj = adminState.categories.find(c => c.id === item.categoryId);
    const catName = catObj ? catObj.name : 'General';

    return `
      <tr class="hover:bg-[#fbfaf6] transition">
        <!-- Row Selection Checkbox -->
        <td class="py-3.5 pl-4 pr-1 w-8">
          <input
            type="checkbox"
            class="dish-row-cb w-4 h-4 rounded accent-[#0d2d24] cursor-pointer"
            data-dish-id="${item.id}"
            onchange="updateFloatingBulkBar()"
          />
        </td>
        <!-- Dish Name & Info -->
        <td class="py-3.5 px-3 sm:px-4">
          <div class="flex items-start gap-3">
            <span class="veg-indicator mt-0.5" title="Pure Veg"></span>
            <div>
              <div class="font-bold text-sm text-[#0d2d24] leading-snug">
                ${item.name}
              </div>
              <div class="text-[11px] text-stone-500 mt-0.5 line-clamp-1 max-w-sm">
                ${item.description || 'Artisanal recipe prepared fresh.'}
              </div>
            </div>
          </div>
        </td>

        <!-- Category -->
        <td class="py-3.5 px-4 whitespace-nowrap">
          <span class="px-2.5 py-1 rounded-full bg-[#f7f5ef] border border-[#e6e2d6] text-[11px] font-semibold text-stone-700">
            ${catName}
          </span>
        </td>

        <!-- Price -->
        <td class="py-3.5 px-4 whitespace-nowrap">
          <div class="font-extrabold text-[#0d2d24] text-sm">
            ${currency}${item.price}
          </div>
        </td>

        <!-- Tags / Badges -->
        <td class="py-3.5 px-4">
          <div class="flex items-center gap-1.5 flex-wrap max-w-xs">
            ${(() => {
              const mIds = item.menuIds || ['menu-regular'];
              const allMenus = getAvailableMenus();
              if (allMenus.length > 1 && mIds.length >= allMenus.length) {
                return '<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-900 border border-purple-300">All Menus</span>';
              }
              return mIds.map(id => {
                const found = allMenus.find(m => m.id === id);
                const label = found ? (found.badge || found.name) : id;
                return `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-300">${label}</span>`;
              }).join('');
            })()}
            ${item.isChefSpecial ? `
              <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#ffdaa9] text-[#0d2d24] border border-[#dfb15b]">
                ⭐ Chef's Special
              </span>
            ` : ''}
            ${item.isJain ? `
              <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-300">
                🟡 Jain Option
              </span>
            ` : ''}
            ${item.isBestseller ? `
              <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-300">
                Popular
              </span>
            ` : ''}
            ${item.isSpicy || item.spiceLevel >= 2 ? `
              <span class="text-[10px] font-bold text-rose-600">🌶️ Spicy</span>
            ` : ''}
            ${(item.customOptions && Array.isArray(item.customOptions)) ? item.customOptions.map(opt => `
              <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-800 border border-purple-200">
                🏷️ ${opt}
              </span>
            `).join('') : ''}
          </div>
        </td>

        <!-- Stock Status Toggle Button -->
        <td class="py-3.5 px-4 whitespace-nowrap">
          <button onclick="toggleItemStock('${item.id}')" title="Click to toggle availability" class="px-3.5 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-1.5 ${isAvailable ? 'bg-emerald-50 text-emerald-700 border border-emerald-300 hover:bg-emerald-100 shadow-xs' : 'bg-rose-50 text-rose-700 border border-rose-300 hover:bg-rose-100 shadow-xs'}">
            <span class="w-2 h-2 rounded-full ${isAvailable ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}"></span>
            <span>${isAvailable ? 'In Stock' : 'Sold Out'}</span>
          </button>
        </td>

        <!-- Actions -->
        <td class="py-3.5 px-4 text-right whitespace-nowrap">
          <div class="flex items-center justify-end gap-1.5">
            <button onclick="openEditDishModal('${item.id}')" title="Edit Dish" class="w-8 h-8 rounded-xl bg-[#f7f5ef] hover:bg-[#ffdaa9] text-stone-700 hover:text-[#0d2d24] flex items-center justify-center transition border border-[#e6e2d6]">
              <i class="fa-solid fa-pen-to-square text-xs"></i>
            </button>
            <button onclick="deleteDish('${item.id}', '${item.name.replace(/'/g, "\\'")}')" title="Delete Dish" class="w-8 h-8 rounded-xl bg-[#f7f5ef] hover:bg-rose-100 text-stone-700 hover:text-rose-600 flex items-center justify-center transition border border-[#e6e2d6]">
              <i class="fa-solid fa-trash text-xs"></i>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

// Toggle Stock Instant Action (Saved to Draft)
function toggleItemStock(itemId) {
  const item = adminState.items.find(i => i.id === itemId);
  if (!item) return;

  item.isAvailable = item.isAvailable === false ? true : false;
  
  updateMetrics();
  renderDishesTable();
  renderCategoriesGrid();

  markDraftChanged(`"${item.name}" marked as ${item.isAvailable ? 'In Stock' : 'Sold Out'}`);
}

// Render Core and Dynamic Custom Dish Options inside Add/Edit Dish Modal
function renderDishModalOptions(item) {
  const container = document.getElementById('dishModalOptionsContainer');
  if (!container) return;

  const isAvailable = item ? (item.isAvailable !== false) : true;
  const isJain = item ? Boolean(item.isJain) : false;
  const isSpecial = item ? Boolean(item.isChefSpecial) : false;
  const isBestseller = item ? Boolean(item.isBestseller) : false;
  const customOpts = (item && Array.isArray(item.customOptions)) ? item.customOptions : [];

  let html = `
    <label class="flex items-center gap-2 p-2 rounded-xl bg-[#faf9f5] border border-[#e6e2d6] cursor-pointer hover:border-[#dfb15b] transition">
      <input type="checkbox" id="dishFormIsAvailable" ${isAvailable ? 'checked' : ''} class="rounded text-[#0d2d24]" />
      <span class="font-bold text-emerald-800 text-xs">In Stock</span>
    </label>
    <label class="flex items-center gap-2 p-2 rounded-xl bg-[#faf9f5] border border-[#e6e2d6] cursor-pointer hover:border-[#dfb15b] transition">
      <input type="checkbox" id="dishFormIsJain" ${isJain ? 'checked' : ''} class="rounded text-[#0d2d24]" />
      <span class="font-semibold text-amber-900 text-xs">Jain Available</span>
    </label>
    <label class="flex items-center gap-2 p-2 rounded-xl bg-[#faf9f5] border border-[#e6e2d6] cursor-pointer hover:border-[#dfb15b] transition">
      <input type="checkbox" id="dishFormIsSpecial" ${isSpecial ? 'checked' : ''} class="rounded text-[#0d2d24]" />
      <span class="font-semibold text-[#0d2d24] text-xs">Chef's Special</span>
    </label>
    <label class="flex items-center gap-2 p-2 rounded-xl bg-[#faf9f5] border border-[#e6e2d6] cursor-pointer hover:border-[#dfb15b] transition">
      <input type="checkbox" id="dishFormIsBestseller" ${isBestseller ? 'checked' : ''} class="rounded text-[#0d2d24]" />
      <span class="font-semibold text-emerald-800 text-xs">Popular</span>
    </label>
  `;

  // Dynamically append options from adminState.customDishOptions
  if (adminState.customDishOptions && Array.isArray(adminState.customDishOptions)) {
    adminState.customDishOptions.forEach(opt => {
      const isChecked = customOpts.includes(opt);
      html += `
        <label class="flex items-center gap-2 p-2 rounded-xl bg-[#faf9f5] border border-[#e6e2d6] cursor-pointer hover:border-[#dfb15b] transition">
          <input type="checkbox" data-custom-opt="${opt}" class="dish-custom-opt-cb rounded text-[#0d2d24]" ${isChecked ? 'checked' : ''} />
          <span class="font-semibold text-[#0d2d24] text-xs truncate" title="${opt}">${opt}</span>
        </label>
      `;
    });
  }

  container.innerHTML = html;
}

function populateDishPairingDropdown(currentDishId, selectedPairId) {
  const sel = document.getElementById('dishFormPairingDish');
  if (!sel) return;
  let html = '<option value="">-- Auto Smart Pairing (Recommended) --</option>';

  const candidates = adminState.items
    .filter(i => i.id !== currentDishId)
    .sort((a, b) => {
      const catA = (adminState.categories.find(c => c.id === a.categoryId)?.name || '').localeCompare(
        adminState.categories.find(c => c.id === b.categoryId)?.name || ''
      );
      if (catA !== 0) return catA;
      return a.name.localeCompare(b.name);
    });

  candidates.forEach(dish => {
    const catName = adminState.categories.find(c => c.id === dish.categoryId)?.name || 'Dish';
    const isSelected = selectedPairId && dish.id === selectedPairId;
    html += `<option value="${dish.id}" ${isSelected ? 'selected' : ''}>[${catName}] ${dish.name} (₹${dish.price})</option>`;
  });

  sel.innerHTML = html;
  sel.value = selectedPairId || '';
}

// Open Add Dish Modal
function openAddDishModal() {
  document.getElementById('dishModalTitle').textContent = 'Add New Dish';
  document.getElementById('dishFormId').value = '';
  document.getElementById('dishForm').reset();
  renderDishModalOptions(null);
  populateDishPairingDropdown('', '');
  document.getElementById('dishImageUploadStatus').textContent = '';

  populateDishModalMenuCheckboxes([getActiveMenuId()]);

  document.getElementById('dishModal').classList.remove('hidden');
}

// Open Edit Dish Modal
function openEditDishModal(itemId) {
  const item = adminState.items.find(i => i.id === itemId);
  if (!item) return;

  document.getElementById('dishModalTitle').textContent = 'Edit Dish Details';
  document.getElementById('dishFormId').value = item.id;
  document.getElementById('dishFormName').value = item.name;
  document.getElementById('dishFormCategory').value = item.categoryId;
  document.getElementById('dishFormPrice').value = item.price;
  document.getElementById('dishFormImage').value = item.image || '';
  document.getElementById('dishFormDesc').value = item.description || '';

  populateDishModalMenuCheckboxes(item.menuIds || ['menu-regular']);

  renderDishModalOptions(item);
  populateDishPairingDropdown(item.id, item.pairingDishId);
  document.getElementById('dishImageUploadStatus').textContent = '';
  
  document.getElementById('dishModal').classList.remove('hidden');
}

function closeDishModal() {
  document.getElementById('dishModal').classList.add('hidden');
}

// ================= CATEGORY BULK BADGES & OPTIONS EDITOR =================
function openBulkBadgesModal(presetCategoryId) {
  const modal = document.getElementById('bulkBadgesModal');
  const catSel = document.getElementById('bulkBadgeCategorySelect');
  if (!modal || !catSel) return;

  // 1. Populate category options
  let catOptions = `<option value="">-- Choose Category --</option>`;
  catOptions += `<option value="ALL">★ All Categories (${adminState.items.length} dishes)</option>`;
  adminState.categories.forEach(c => {
    const count = adminState.items.filter(i => i.categoryId === c.id).length;
    catOptions += `<option value="${c.id}">${c.name} (${count} dishes)</option>`;
  });
  catSel.innerHTML = catOptions;

  if (presetCategoryId && (presetCategoryId === 'ALL' || adminState.categories.some(c => c.id === presetCategoryId))) {
    catSel.value = presetCategoryId;
  } else if (adminState.categoryFilter && adminState.categoryFilter !== 'all') {
    catSel.value = adminState.categoryFilter;
  } else if (adminState.categories.length) {
    catSel.value = adminState.categories[0].id;
  }

  // 2. Render dishes for the selected category
  renderBulkBadgeDishList();

  // 3. Reset standard badge checkboxes
  const jainCb = document.getElementById('bulkBadgeJain');
  const specCb = document.getElementById('bulkBadgeSpecial');
  const bestCb = document.getElementById('bulkBadgeBestseller');
  if (jainCb) jainCb.checked = false;
  if (specCb) specCb.checked = false;
  if (bestCb) bestCb.checked = false;

  // 4. Render custom options checkboxes
  const customContainer = document.getElementById('bulkBadgeCustomOptionsContainer');
  if (customContainer) {
    if (!adminState.customDishOptions || adminState.customDishOptions.length === 0) {
      customContainer.innerHTML = '<span class="text-[11px] text-stone-400 italic">No custom badges created yet. You can add them in Restaurant Profile tab.</span>';
    } else {
      customContainer.innerHTML = adminState.customDishOptions.map(tag => `
        <label class="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-[#dcd7c9] hover:border-[#dfb15b] cursor-pointer transition shadow-2xs text-xs font-semibold text-[#0d2d24]">
          <input type="checkbox" data-custom-opt="${tag}" class="bulk-badge-custom-cb rounded text-[#0d2d24]" />
          <span>${tag}</span>
        </label>
      `).join('');
    }
  }

  modal.classList.remove('hidden');
}

function closeBulkBadgesModal() {
  const modal = document.getElementById('bulkBadgesModal');
  if (modal) modal.classList.add('hidden');
}

function onBulkBadgeCategoryChange() {
  renderBulkBadgeDishList();
}

function renderBulkBadgeDishList() {
  const catSel = document.getElementById('bulkBadgeCategorySelect');
  const container = document.getElementById('bulkBadgeDishListContainer');
  const allCountEl = document.getElementById('bulkBadgeAllDishesCount');
  if (!catSel || !container) return;

  const catId = catSel.value;
  const dishes = adminState.items.filter(i => catId === 'ALL' || i.categoryId === catId);
  const currency = (adminState.settings && adminState.settings.currencySymbol) || '₹';

  if (allCountEl) allCountEl.textContent = dishes.length;

  if (dishes.length === 0) {
    container.innerHTML = `
      <div class="py-8 text-center text-xs text-stone-400 italic">
        No dishes found in this category.
      </div>
    `;
    updateBulkBadgeSelectionUI();
    return;
  }

  container.innerHTML = dishes.map(dish => {
    return `
      <label class="bulk-dish-row flex items-center justify-between p-2.5 rounded-xl hover:bg-amber-50/70 border border-transparent hover:border-[#dfb15b]/30 cursor-pointer transition text-xs" data-dish-id="${dish.id}" data-dish-name="${dish.name.toLowerCase()}">
        <div class="flex items-center gap-2.5 min-w-0 pr-2">
          <input
            type="checkbox"
            value="${dish.id}"
            class="bulk-dish-item-cb rounded text-[#0d2d24] w-4 h-4 cursor-pointer shrink-0"
            checked
            onchange="updateBulkBadgeSelectionUI()"
          />
          <div class="min-w-0">
            <span class="font-bold text-[#0d2d24] truncate block">${dish.name}</span>
            <span class="text-[11px] text-stone-500 font-semibold">${currency}${dish.price}</span>
          </div>
        </div>

        <!-- Current Badges Preview on this dish -->
        <div class="flex items-center gap-1 shrink-0 flex-wrap justify-end">
          ${dish.isJain ? '<span class="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-50 text-amber-900 border border-amber-300">🟡 Jain</span>' : ''}
          ${dish.isChefSpecial ? '<span class="text-[9px] font-bold px-1.5 py-0.2 rounded bg-[#ffdaa9] text-[#0d2d24] border border-[#dfb15b]">⭐ Chef</span>' : ''}
          ${dish.isBestseller ? '<span class="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-800 border border-emerald-300">🔥 Popular</span>' : ''}
          ${(dish.customOptions && Array.isArray(dish.customOptions)) ? dish.customOptions.map(o => `<span class="text-[9px] font-bold px-1.5 py-0.2 rounded bg-purple-50 text-purple-800 border border-purple-200">🏷️ ${o}</span>`).join('') : ''}
        </div>
      </label>
    `;
  }).join('');

  // Clear search input if any
  const searchInput = document.getElementById('bulkDishSearchInput');
  if (searchInput) searchInput.value = '';

  updateBulkBadgeSelectionUI();
}

function toggleSelectAllBulkDishes(selectAll) {
  const checkboxes = document.querySelectorAll('.bulk-dish-item-cb');
  checkboxes.forEach(cb => {
    const row = cb.closest('.bulk-dish-row');
    if (!row || !row.classList.contains('hidden')) {
      cb.checked = selectAll;
    }
  });
  updateBulkBadgeSelectionUI();
}

function updateBulkBadgeSelectionUI() {
  const allCheckboxes = document.querySelectorAll('.bulk-dish-item-cb');
  const checkedBoxes = document.querySelectorAll('.bulk-dish-item-cb:checked');
  const count = checkedBoxes.length;
  const total = allCheckboxes.length;

  const countLabel = document.getElementById('bulkBadgeDishCountLabel');
  if (countLabel) {
    countLabel.textContent = `${count} of ${total} dishes selected`;
    countLabel.className = count > 0 ? 'text-[11px] font-bold text-emerald-800' : 'text-[11px] font-bold text-stone-400';
  }

  const applyBtnCount = document.getElementById('bulkApplyBtnCount');
  if (applyBtnCount) applyBtnCount.textContent = count;

  const removeBtnCount = document.getElementById('bulkRemoveBtnCount');
  if (removeBtnCount) removeBtnCount.textContent = count;
}

function filterBulkDishListItems() {
  const query = (document.getElementById('bulkDishSearchInput')?.value || '').trim().toLowerCase();
  const rows = document.querySelectorAll('.bulk-dish-row');
  rows.forEach(row => {
    const name = row.dataset.dishName || '';
    if (!query || name.includes(query)) {
      row.classList.remove('hidden');
    } else {
      row.classList.add('hidden');
    }
  });
}

function executeBulkBadges(mode) {
  const checkedBoxes = Array.from(document.querySelectorAll('.bulk-dish-item-cb:checked'));
  const selectedDishIds = checkedBoxes.map(cb => cb.value);

  if (selectedDishIds.length === 0) {
    showAdminToast('Please select at least one dish using the checkboxes', 'warning');
    return;
  }

  const isJainSelected = Boolean(document.getElementById('bulkBadgeJain')?.checked);
  const isSpecialSelected = Boolean(document.getElementById('bulkBadgeSpecial')?.checked);
  const isBestsellerSelected = Boolean(document.getElementById('bulkBadgeBestseller')?.checked);

  const selectedCustomTags = Array.from(
    document.querySelectorAll('.bulk-badge-custom-cb:checked')
  ).map(cb => cb.dataset.customOpt);

  if (!isJainSelected && !isSpecialSelected && !isBestsellerSelected && selectedCustomTags.length === 0) {
    showAdminToast('Please select at least one badge to apply or remove', 'warning');
    return;
  }

  const targetItems = adminState.items.filter(i => selectedDishIds.includes(i.id));

  let updatedCount = 0;
  const badgeNames = [];
  if (isJainSelected) badgeNames.push('Jain Available');
  if (isSpecialSelected) badgeNames.push("Chef's Special");
  if (isBestsellerSelected) badgeNames.push('Popular');
  if (selectedCustomTags.length) badgeNames.push(...selectedCustomTags);

  targetItems.forEach(item => {
    let changed = false;

    if (mode === 'add') {
      if (isJainSelected && !item.isJain) { item.isJain = true; changed = true; }
      if (isSpecialSelected && !item.isChefSpecial) { item.isChefSpecial = true; changed = true; }
      if (isBestsellerSelected && !item.isBestseller) { item.isBestseller = true; changed = true; }
      if (selectedCustomTags.length) {
        if (!Array.isArray(item.customOptions)) item.customOptions = [];
        selectedCustomTags.forEach(tag => {
          if (!item.customOptions.includes(tag)) {
            item.customOptions.push(tag);
            changed = true;
          }
        });
      }
    } else if (mode === 'remove') {
      if (isJainSelected && item.isJain) { item.isJain = false; changed = true; }
      if (isSpecialSelected && item.isChefSpecial) { item.isChefSpecial = false; changed = true; }
      if (isBestsellerSelected && item.isBestseller) { item.isBestseller = false; changed = true; }
      if (selectedCustomTags.length && Array.isArray(item.customOptions)) {
        const prevLen = item.customOptions.length;
        item.customOptions = item.customOptions.filter(t => !selectedCustomTags.includes(t));
        if (item.customOptions.length !== prevLen) changed = true;
      }
    }

    if (changed) updatedCount++;
  });

  closeBulkBadgesModal();
  updateMetrics();
  renderDishesTable();
  renderCategoriesGrid();

  const actionText = mode === 'add' ? 'Applied' : 'Removed';
  const desc = `${actionText} badges [${badgeNames.join(', ')}] on ${updatedCount} selected dishes`;
  markDraftChanged(desc);
  showAdminToast(`${actionText} badges on ${updatedCount} selected dishes!`, 'success');
}

async function saveDish(e) {
  e.preventDefault();
  const id = document.getElementById('dishFormId').value;
  const selectedCustomOptions = Array.from(document.querySelectorAll('.dish-custom-opt-cb:checked')).map(cb => cb.dataset.customOpt);

  const isAvailEl = document.getElementById('dishFormIsAvailable');
  const isJainEl = document.getElementById('dishFormIsJain');
  const isSpecialEl = document.getElementById('dishFormIsSpecial');
  const isBestsellerEl = document.getElementById('dishFormIsBestseller');
  const pairingDishSel = document.getElementById('dishFormPairingDish');

  const checkedBoxes = Array.from(document.querySelectorAll('.dish-menu-checkbox:checked'));
  let menuIds = checkedBoxes.map(cb => cb.dataset.menuId).filter(Boolean);
  if (menuIds.length === 0) {
    menuIds = [getActiveMenuId()];
  }

  const payload = {
    id: id || ('item-' + Date.now()),
    name: document.getElementById('dishFormName').value.trim(),
    categoryId: document.getElementById('dishFormCategory').value,
    price: Number(document.getElementById('dishFormPrice').value),
    originalPrice: null,
    portion: '',
    prepTime: '',
    image: document.getElementById('dishFormImage').value.trim() || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80',
    description: document.getElementById('dishFormDesc').value.trim(),
    isVeg: true,
    isAvailable: isAvailEl ? isAvailEl.checked : true,
    isJain: isJainEl ? isJainEl.checked : false,
    isChefSpecial: isSpecialEl ? isSpecialEl.checked : false,
    isBestseller: isBestsellerEl ? isBestsellerEl.checked : false,
    pairingDishId: pairingDishSel && pairingDishSel.value ? pairingDishSel.value : undefined,
    customOptions: selectedCustomOptions,
    menuIds: menuIds
  };

  if (id) {
    const idx = adminState.items.findIndex(i => i.id === id);
    if (idx !== -1) adminState.items[idx] = { ...adminState.items[idx], ...payload };
  } else {
    adminState.items.unshift(payload);
  }

  closeDishModal();
  updateMetrics();
  renderDishesTable();
  renderCategoriesGrid();
  markDraftChanged(id ? `Dish "${payload.name}" updated` : `New dish "${payload.name}" added`);
}

async function deleteDish(itemId, name) {
  if (!confirm(`Are you sure you want to delete "${name}"?`)) return;

  adminState.items = adminState.items.filter(i => i.id !== itemId);
  updateMetrics();
  renderDishesTable();
  renderCategoriesGrid();
  markDraftChanged(`Dish "${name}" deleted`);
}

// 5. TAB 2: CATEGORIES MANAGEMENT (Screenshot 1)
function renderCategoriesGrid() {
  const container = document.getElementById('categoriesGridContainer');
  if (!container) return;

  container.innerHTML = adminState.categories.map((cat, index) => {
    const totalInCat = adminState.items.filter(i => i.categoryId === cat.id).length;
    const inSpecialCount = adminState.items.filter(i => i.categoryId === cat.id && (i.menuIds || ['menu-regular']).includes('menu-special')).length;
    const inRegularCount = adminState.items.filter(i => i.categoryId === cat.id && (i.menuIds || ['menu-regular']).includes('menu-regular')).length;
    const soldOutInCat = adminState.items.filter(i => i.categoryId === cat.id && i.isAvailable === false).length;
    const isCatShown = cat.isShown !== false && !cat.isHidden;

    return `
      <div class="bg-white rounded-2xl p-4 border ${isCatShown ? 'border-[#e6e2d6]' : 'border-stone-300 bg-stone-50/70 opacity-80'} shadow-xs flex flex-col justify-between gap-3.5 hover:border-[#dfb15b] transition">
        
        <!-- Row 1: Full-Width Category Header (Image + Prominent Name + Subtitle + Count Badges) -->
        <div class="flex items-start justify-between gap-3 w-full">
          <div class="flex items-center gap-3 min-w-0 flex-1">
            ${cat.defaultImage ? `
            <img src="${cat.defaultImage}" alt="${cat.name}" class="w-10 h-10 rounded-xl object-cover border border-[#e6e2d6] shrink-0 shadow-xs" />
            ` : `
            <div class="w-10 h-10 rounded-xl ${isCatShown ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-stone-100 text-stone-500 border-stone-200'} font-bold text-sm flex items-center justify-center border shrink-0 shadow-xs">
              ${index + 1}
            </div>
            `}
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2 flex-wrap">
                <h4 class="font-serif font-bold text-base sm:text-lg ${isCatShown ? 'text-[#0d2d24]' : 'text-stone-500 line-through decoration-stone-400'}">
                  ${cat.name}
                </h4>
                ${!isCatShown ? `<span class="text-amber-800 font-bold px-1.5 py-0.5 rounded bg-amber-100 border border-amber-300 text-[10px]">Hidden</span>` : ''}
              </div>
              ${cat.subtitle ? `<p class="text-xs text-stone-500 line-clamp-1 mt-0.5">${cat.subtitle}</p>` : ''}
              <div class="text-[11px] text-stone-500 mt-1 flex items-center flex-wrap gap-1.5">
                <span class="px-2 py-0.5 rounded-full font-bold bg-[#faf9f5] text-[#0d2d24] border border-[#dcd7c9]">${totalInCat} dishes</span>
                <span class="px-2 py-0.5 rounded-full font-bold ${inSpecialCount > 0 ? 'bg-purple-50 text-purple-800 border border-purple-200' : 'bg-stone-100 text-stone-400 border border-stone-200'}">${inSpecialCount} in Special</span>
                <span class="px-2 py-0.5 rounded-full font-bold ${inRegularCount > 0 ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-stone-100 text-stone-400 border border-stone-200'}">${inRegularCount} in Regular</span>
                ${soldOutInCat > 0 ? `<span class="px-2 py-0.5 rounded-full font-bold bg-rose-50 text-rose-700 border border-rose-200">${soldOutInCat} Sold Out</span>` : ''}
                ${cat.defaultImage ? `<span class="text-[#0d2d24] font-medium text-[10px]"><i class="fa-solid fa-image mr-1"></i>Image set</span>` : ''}
              </div>
            </div>
          </div>
        </div>

        <!-- Row 2: Action Controls Toolbar (Full Width, Never Compresses Category Name) -->
        <div class="flex items-center justify-between gap-2 w-full pt-3 border-t border-[#f0eee6] flex-wrap">
          
          <!-- Move Order Box [ Number Input ] [ Move Button ] [ ↑ ] [ ↓ ] -->
          <div class="flex items-center gap-1 bg-[#f7f5ef] border border-[#e6e2d6] rounded-xl p-1 text-xs">
            <span class="text-[10px] text-stone-400 font-bold px-1">#</span>
            <input
              type="number"
              id="catPosInput-${cat.id}"
              value="${index + 1}"
              min="1"
              max="${adminState.categories.length}"
              class="w-9 h-7 text-center font-bold text-xs text-[#0d2d24] bg-white border border-[#dcd7c9] rounded-lg outline-none focus:border-[#dfb15b]"
              onkeydown="if(event.key==='Enter'){event.preventDefault(); handleCategoryMoveInput('${cat.id}');}"
            />
            <button
              onclick="handleCategoryMoveInput('${cat.id}')"
              title="Move category to this position"
              class="px-2 py-1 rounded-lg bg-[#0d2d24] hover:bg-[#153f33] text-[#ffdaa9] font-bold text-[10px] transition shadow-xs cursor-pointer"
            >
              Move
            </button>
            <button onclick="moveCategory('${cat.id}', -1)" title="Move up" class="p-1 hover:text-[#0d2d24] text-stone-500 cursor-pointer">
              <i class="fa-solid fa-arrow-up text-[10px]"></i>
            </button>
            <button onclick="moveCategory('${cat.id}', 1)" title="Move down" class="p-1 hover:text-[#0d2d24] text-stone-500 cursor-pointer">
              <i class="fa-solid fa-arrow-down text-[10px]"></i>
            </button>
          </div>

          <!-- Actions Group (Bulk Stock, Shown/Hidden, Badges, Image, Edit, Delete) -->
          <div class="flex items-center gap-1.5 flex-wrap">
            <!-- Bulk Stock Action Dropdown -->
            <div class="relative inline-block" id="bulkStockDropdownWrap-${cat.id}">
              <button
                type="button"
                onclick="toggleBulkStockDropdown(event, '${cat.id}')"
                title="Bulk stock action for all ${totalInCat} dishes in ${cat.name}"
                class="px-2.5 py-1.5 rounded-full text-[11px] font-bold transition flex items-center gap-1.5 shadow-xs cursor-pointer ${soldOutInCat === 0 ? 'bg-emerald-50 text-emerald-700 border border-emerald-300 hover:bg-emerald-100' : (soldOutInCat === totalInCat ? 'bg-rose-50 text-rose-700 border border-rose-300 hover:bg-rose-100' : 'bg-amber-50 text-amber-800 border border-amber-300 hover:bg-amber-100')}"
              >
                <i class="fa-solid fa-boxes-stacked text-[10px]"></i>
                <span>${soldOutInCat === 0 ? 'All In Stock' : (soldOutInCat === totalInCat ? 'All Sold Out' : `${totalInCat - soldOutInCat}/${totalInCat} In Stock`)}</span>
                <i class="fa-solid fa-chevron-down text-[8px] opacity-70"></i>
              </button>
              
              <div id="bulkStockMenu-${cat.id}" class="bulk-stock-menu hidden absolute right-0 mt-1 w-44 bg-white rounded-2xl shadow-xl border border-[#e6e2d6] py-1.5 z-30 text-xs font-bold divide-y divide-[#f5f2e9]">
                <button
                  type="button"
                  onclick="setCategoryBulkStock('${cat.id}', true); hideAllBulkStockDropdowns();"
                  class="w-full text-left px-3.5 py-2 hover:bg-emerald-50 text-emerald-700 flex items-center gap-2 transition cursor-pointer"
                >
                  <i class="fa-solid fa-circle-check text-emerald-600 text-xs"></i>
                  <span>All In Stock</span>
                </button>
                <button
                  type="button"
                  onclick="setCategoryBulkStock('${cat.id}', false); hideAllBulkStockDropdowns();"
                  class="w-full text-left px-3.5 py-2 hover:bg-rose-50 text-rose-600 flex items-center gap-2 transition cursor-pointer"
                >
                  <i class="fa-solid fa-circle-xmark text-rose-600 text-xs"></i>
                  <span>All Sold Out</span>
                </button>
              </div>
            </div>

            <!-- Shown / Unshown Interactive Toggle Button -->
            <button
              onclick="toggleCategoryVisibility('${cat.id}')"
              title="Click to ${isCatShown ? 'hide category from' : 'show category in'} digital menu"
              class="px-2.5 py-1.5 rounded-full text-[11px] font-bold transition flex items-center gap-1.5 shadow-xs cursor-pointer ${isCatShown ? 'bg-emerald-50 text-emerald-700 border border-emerald-300 hover:bg-emerald-100' : 'bg-stone-100 text-stone-600 border border-stone-300 hover:bg-stone-200'}"
            >
              <i class="fa-solid ${isCatShown ? 'fa-eye text-emerald-600' : 'fa-eye-slash text-stone-400'} text-[10px]"></i>
              <span>${isCatShown ? 'Shown' : 'Unshown'}</span>
            </button>

            <button onclick="openBulkBadgesModal('${cat.id}')" title="Bulk edit dish badges for ${cat.name}" class="w-8 h-8 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 flex items-center justify-center transition shadow-xs cursor-pointer">
              <i class="fa-solid fa-tags text-xs"></i>
            </button>
            <button onclick="openBulkCategoryImageModal('${cat.id}')" title="Set same image on all dishes in this category" class="w-8 h-8 rounded-xl bg-[#f7f5ef] hover:bg-[#ffdaa9] text-stone-700 hover:text-[#0d2d24] flex items-center justify-center transition border border-[#e6e2d6] cursor-pointer">
              <i class="fa-solid fa-images text-xs"></i>
            </button>

            <!-- Edit Button -->
            <button onclick="openEditCategoryModal('${cat.id}')" title="Edit Category" class="w-8 h-8 rounded-xl bg-[#f7f5ef] hover:bg-[#ffdaa9] text-stone-700 hover:text-[#0d2d24] flex items-center justify-center transition border border-[#e6e2d6] cursor-pointer">
              <i class="fa-solid fa-pen-to-square text-xs"></i>
            </button>

            <!-- Delete Button -->
            <button onclick="deleteCategory('${cat.id}', '${cat.name.replace(/'/g, "\\'")}', ${totalInCat})" title="Delete Category" class="w-8 h-8 rounded-xl bg-[#f7f5ef] hover:bg-rose-100 text-stone-700 hover:text-rose-600 flex items-center justify-center transition border border-[#e6e2d6] cursor-pointer">
              <i class="fa-solid fa-trash text-xs"></i>
            </button>
          </div>

        </div>

      </div>
    `;
  }).join('');
}

// Toggle Category Visibility (Shown vs Unshown in Customer Menu)
function toggleCategoryVisibility(catId) {
  const cat = adminState.categories.find(c => c.id === catId);
  if (!cat) return;

  const currentlyShown = cat.isShown !== false && !cat.isHidden;
  const newShown = !currentlyShown;
  cat.isShown = newShown;
  cat.isHidden = !newShown;

  renderCategoriesGrid();
  markDraftChanged(`"${cat.name}" marked as ${newShown ? 'Shown' : 'Unshown'}`);
}

// Bulk Toggle Stock for All Dishes in a Specific Category
function setCategoryBulkStock(categoryId, isAvailable) {
  const cat = adminState.categories.find(c => c.id === categoryId);
  const catName = cat ? cat.name : 'Category';
  
  const dishesInCat = adminState.items.filter(i => i.categoryId === categoryId);
  if (dishesInCat.length === 0) {
    showAdminToast(`No dishes found in "${catName}"`, 'info');
    return;
  }

  let updatedCount = 0;
  dishesInCat.forEach(item => {
    item.isAvailable = Boolean(isAvailable);
    updatedCount++;
  });

  updateMetrics();
  renderDishesTable();
  renderCategoriesGrid();
  updateBulkStockBarUI();

  const statusLabel = isAvailable ? 'In Stock' : 'Sold Out';
  markDraftChanged(`All ${updatedCount} dishes in "${catName}" set to ${statusLabel}`);
  showAdminToast(`All ${updatedCount} dishes in "${catName}" are now ${statusLabel}!`, 'success');
}

// Bulk Toggle for Current Filtered Category in Dishes Tab
function applyBulkStockToCurrentCategory(isAvailable) {
  const catFilter = adminState.categoryFilter;
  const statusLabel = isAvailable ? 'In Stock' : 'Sold Out';

  if (catFilter && catFilter !== 'all') {
    setCategoryBulkStock(catFilter, isAvailable);
  } else {
    const totalDishes = adminState.items.length;
    const confirmed = window.confirm(`Are you sure you want to set ALL ${totalDishes} dishes in the entire menu to "${statusLabel}"?`);
    if (!confirmed) return;

    adminState.items.forEach(item => {
      item.isAvailable = Boolean(isAvailable);
    });

    updateMetrics();
    renderDishesTable();
    renderCategoriesGrid();
    updateBulkStockBarUI();

    markDraftChanged(`All ${totalDishes} dishes set to ${statusLabel}`);
    showAdminToast(`All ${totalDishes} dishes in the menu are now ${statusLabel}!`, 'success');
  }
}

// Dynamic button text for current selected category in Dishes tab
function updateBulkStockBarUI() {
  const catFilter = adminState.categoryFilter;
  const inBtn = document.getElementById('bulkInStockBtnText');
  const outBtn = document.getElementById('bulkSoldOutBtnText');
  if (!inBtn || !outBtn) return;

  if (catFilter && catFilter !== 'all') {
    const cat = adminState.categories.find(c => c.id === catFilter);
    const shortName = cat ? cat.name : 'Category';
    inBtn.textContent = `In Stock (${shortName})`;
    outBtn.textContent = `Sold Out (${shortName})`;
  } else {
    inBtn.textContent = 'All In Stock';
    outBtn.textContent = 'All Sold Out';
  }
}

function openBulkCategoryImageModal(categoryId) {
  populateCategoryDropdowns();
  const modal = document.getElementById('bulkCategoryImageModal');
  const sel = document.getElementById('bulkCatImageCategory');
  const statusEl = document.getElementById('bulkCatImageStatus');
  const fileInput = document.getElementById('bulkCatImageFile');
  if (sel) sel.value = categoryId || '';
  if (statusEl) statusEl.textContent = '';
  if (fileInput) fileInput.value = '';
  syncBulkCatImageFromCategory();
  if (modal) modal.classList.remove('hidden');
}

function syncBulkCatImageFromCategory() {
  const sel = document.getElementById('bulkCatImageCategory');
  const urlInput = document.getElementById('bulkCatImageUrl');
  const categoryId = sel ? sel.value : '';
  const cat = adminState.categories.find(c => c.id === categoryId);
  if (urlInput) urlInput.value = cat && cat.defaultImage ? cat.defaultImage : '';
  const emptyRadio = document.querySelector('input[name="bulkCatImageMode"][value="empty"]');
  const replaceRadio = document.querySelector('input[name="bulkCatImageMode"][value="replace"]');
  if (cat && cat.forceImage) {
    if (replaceRadio) replaceRadio.checked = true;
  } else if (emptyRadio) {
    emptyRadio.checked = true;
  }
  previewBulkCategoryImage();
}

function closeBulkCategoryImageModal() {
  const modal = document.getElementById('bulkCategoryImageModal');
  if (modal) modal.classList.add('hidden');
}

function previewBulkCategoryImage() {
  const urlInput = document.getElementById('bulkCatImageUrl');
  const wrap = document.getElementById('bulkCatImagePreviewWrap');
  const img = document.getElementById('bulkCatImagePreview');
  const url = urlInput ? urlInput.value.trim() : '';
  if (url && wrap && img) {
    img.src = url;
    wrap.classList.remove('hidden');
  } else if (wrap) {
    wrap.classList.add('hidden');
  }
}

async function uploadBulkCategoryImage(e) {
  const file = e.target.files[0];
  if (!file) return;

  const statusEl = document.getElementById('bulkCatImageStatus');
  const urlInput = document.getElementById('bulkCatImageUrl');
  const key = window.IMGBB_API_KEY || '1c4e7f2fb1d5bcd0570a5894a27546db';

  if (statusEl) statusEl.innerHTML = '<i class="fa-solid fa-spinner animate-spin"></i> Uploading to ImgBB...';

  try {
    const formData = new FormData();
    formData.append('image', file);
    const res = await fetch(`https://api.imgbb.com/1/upload?key=${key}`, {
      method: 'POST',
      body: formData
    });
    const data = await res.json();
    if (data.success) {
      const url = data.data.display_url || data.data.url;
      if (urlInput) urlInput.value = url;
      previewBulkCategoryImage();
      if (statusEl) statusEl.innerHTML = '<span class="text-emerald-600 font-bold">✓ Uploaded. Click Save Category Image.</span>';
      showAdminToast('Image uploaded. Save it to the category.', 'success');
    } else {
      throw new Error(data.error ? data.error.message : 'Upload failed');
    }
  } catch (err) {
    if (statusEl) statusEl.innerHTML = '<span class="text-rose-600">Failed: ' + err.message + '</span>';
  }
}

function applyBulkCategoryImage() {
  const categoryId = (document.getElementById('bulkCatImageCategory') || {}).value || '';
  const imageUrl = ((document.getElementById('bulkCatImageUrl') || {}).value || '').trim();
  const modeEl = document.querySelector('input[name="bulkCatImageMode"]:checked');
  const replaceAll = modeEl && modeEl.value === 'replace';

  if (!categoryId) {
    showAdminToast('Please select a category.', 'warning');
    return;
  }
  if (!imageUrl) {
    showAdminToast('Please upload an image or paste an image URL.', 'warning');
    return;
  }

  const cat = adminState.categories.find(c => c.id === categoryId);
  if (!cat) {
    showAdminToast('Category not found.', 'warning');
    return;
  }

  const catName = cat.name;
  const dishesInCat = adminState.items.filter(i => i.categoryId === categoryId);

  if (replaceAll && dishesInCat.length > 0) {
    const confirmed = window.confirm(`Replace photos on all ${dishesInCat.length} dishes in "${catName}"? Unique dish photos will be overwritten.`);
    if (!confirmed) return;
    dishesInCat.forEach(item => {
      item.image = imageUrl;
    });
  }

  cat.defaultImage = imageUrl;
  cat.forceImage = Boolean(replaceAll);

  renderDishesTable();
  renderCategoriesGrid();
  closeBulkCategoryImageModal();

  if (replaceAll) {
    markDraftChanged(`Category image saved and applied to all dishes in "${catName}"`);
    showAdminToast(`Category image saved. All ${dishesInCat.length} dishes in "${catName}" now use it. Save draft to publish.`, 'success');
  } else {
    markDraftChanged(`Category default image saved for "${catName}"`);
    showAdminToast(`Category image saved for "${catName}". Dishes without their own photo will use it. Save draft to publish.`, 'success');
  }
}

// Category Card Dropdown Handlers
function toggleBulkStockDropdown(event, catId) {
  if (event) event.stopPropagation();
  const menu = document.getElementById(`bulkStockMenu-${catId}`);
  if (!menu) return;
  const wasHidden = menu.classList.contains('hidden');
  hideAllBulkStockDropdowns();
  if (wasHidden) {
    menu.classList.remove('hidden');
  }
}

function hideAllBulkStockDropdowns() {
  document.querySelectorAll('.bulk-stock-menu').forEach(m => m.classList.add('hidden'));
}

document.addEventListener('click', () => {
  hideAllBulkStockDropdowns();
});

// Handle Move Category Input from card
function handleCategoryMoveInput(catId) {
  const inputEl = document.getElementById(`catPosInput-${catId}`);
  if (!inputEl) return;
  const targetPos = parseInt(inputEl.value, 10);
  if (isNaN(targetPos)) return;
  moveCategoryToPosition(catId, targetPos);
}

// Move Category to specific 1-based index (e.g. typing 5 moves it to 5th position)
function moveCategoryToPosition(catId, targetPos) {
  const curIdx = adminState.categories.findIndex(c => c.id === catId);
  if (curIdx === -1) return;

  let targetIdx = targetPos - 1;
  if (targetIdx < 0) targetIdx = 0;
  if (targetIdx >= adminState.categories.length) targetIdx = adminState.categories.length - 1;

  if (curIdx === targetIdx) return;

  const [movedCat] = adminState.categories.splice(curIdx, 1);
  adminState.categories.splice(targetIdx, 0, movedCat);

  renderCategoriesGrid();
  populateCategoryDropdowns();
  markDraftChanged(`"${movedCat.name}" moved to position ${targetIdx + 1}`);
}

// Move Category Order (Up/Down step)
function moveCategory(catId, delta) {
  const idx = adminState.categories.findIndex(c => c.id === catId);
  if (idx === -1) return;

  const targetIdx = idx + delta;
  if (targetIdx < 0 || targetIdx >= adminState.categories.length) return;

  // Swap
  const temp = adminState.categories[idx];
  adminState.categories[idx] = adminState.categories[targetIdx];
  adminState.categories[targetIdx] = temp;

  renderCategoriesGrid();
  populateCategoryDropdowns();
  markDraftChanged(`"${temp.name}" position updated`);
}

function openAddCategoryModal() {
  document.getElementById('categoryModalTitle').textContent = 'Add Category';
  document.getElementById('catFormId').value = '';
  document.getElementById('categoryForm').reset();
  document.getElementById('categoryModal').classList.remove('hidden');
}

function openEditCategoryModal(catId) {
  const cat = adminState.categories.find(c => c.id === catId);
  if (!cat) return;

  document.getElementById('categoryModalTitle').textContent = 'Edit Category';
  document.getElementById('catFormId').value = cat.id;
  document.getElementById('catFormName').value = cat.name;
  document.getElementById('catFormIcon').value = cat.icon || '';
  document.getElementById('catFormDesc').value = cat.subtitle || cat.description || '';
  document.getElementById('categoryModal').classList.remove('hidden');
}

function closeCategoryModal() {
  document.getElementById('categoryModal').classList.add('hidden');
}

async function saveCategory(e) {
  e.preventDefault();
  const id = document.getElementById('catFormId').value;
  const payload = {
    name: document.getElementById('catFormName').value.trim(),
    icon: document.getElementById('catFormIcon').value.trim() || '🍽️',
    description: document.getElementById('catFormDesc').value.trim(),
    subtitle: document.getElementById('catFormDesc').value.trim()
  };

  if (id) {
    const cat = adminState.categories.find(c => c.id === id);
    if (cat) {
      const oldName = cat.name;
      Object.assign(cat, payload);

      // Keep search bar quick filters in sync
      if (Array.isArray(adminState.quickFilters)) {
        adminState.quickFilters.forEach(qf => {
          if (qf.categoryId === id || qf.id === id || (qf.name && qf.name.toLowerCase() === oldName.toLowerCase())) {
            qf.name = payload.name;
            qf.desc = `Shows all ${payload.name} dishes.`;
            qf.categoryId = id;
          }
        });
        renderQuickFiltersList();
      }
    }
  } else {
    adminState.categories.push({
      id: 'cat-' + Date.now(),
      isShown: true,
      isHidden: false,
      ...payload
    });
  }

  closeCategoryModal();
  updateMetrics();
  renderCategoriesGrid();
  populateCategoryDropdowns();
  markDraftChanged(id ? `Category "${payload.name}" updated` : `New category "${payload.name}" added`);
}

async function deleteCategory(catId, name, itemCount) {
  if (itemCount > 0) {
    alert(`Cannot delete category "${name}" because it contains ${itemCount} dishes. Please reassign or delete dishes first.`);
    return;
  }
  if (!confirm(`Delete category "${name}"?`)) return;

  adminState.categories = adminState.categories.filter(c => c.id !== catId);

  // Remove linked search bar quick filter if any
  if (Array.isArray(adminState.quickFilters)) {
    adminState.quickFilters = adminState.quickFilters.filter(qf =>
      qf.categoryId !== catId && qf.id !== catId && (qf.name && qf.name.toLowerCase() !== name.toLowerCase())
    );
    renderQuickFiltersList();
  }

  updateMetrics();
  renderCategoriesGrid();
  populateCategoryDropdowns();
  markDraftChanged(`Category "${name}" deleted`);
}

// 6. TAB 3: RESTAURANT PROFILE & WHATSAPP (Screenshot 2)
function populateProfileForm() {
  const s = adminState.settings;
  if (document.getElementById('profLogoUrl')) document.getElementById('profLogoUrl').value = s.logoUrl || '';
  updateAdminLogoUI(s.logoUrl);

  if (document.getElementById('profRestName')) document.getElementById('profRestName').value = s.restaurantName || 'LA MENSA';
  if (document.getElementById('profSubtitle')) document.getElementById('profSubtitle').value = s.subtitle || 'MULTI CUISINE';
  if (document.getElementById('profTagline')) document.getElementById('profTagline').value = s.tagline || 'There is no sincerer love than the love of food.';
  if (document.getElementById('profWhatsApp')) document.getElementById('profWhatsApp').value = s.whatsappNumber || '+91 7567267890';
  if (document.getElementById('profPhone')) document.getElementById('profPhone').value = s.phone || '+91 7567267890';
  if (document.getElementById('profAddress')) document.getElementById('profAddress').value = s.address || 'Ramkatha Road, Beside Gunjan Park, Near SRK Sports Complex, Katargam, Surat, Gujarat';
  if (document.getElementById('profTimings')) document.getElementById('profTimings').value = s.timings || '11:00 AM - 11:00 PM (All Days)';
  if (document.getElementById('profGst')) document.getElementById('profGst').value = s.gstPercentage || 5;
  if (document.getElementById('profWifiName')) document.getElementById('profWifiName').value = s.wifiName || 'LaMensa_Guest';
  if (document.getElementById('profWifiPass')) document.getElementById('profWifiPass').value = s.wifiPassword || 'goodfoodbettervibes';
  if (document.getElementById('profAnnouncement')) document.getElementById('profAnnouncement').value = s.announcement || '✨ Welcome to La Mensa! Freshly prepared artisanal multi-cuisine delicacies. No artificial food colors or MSG.';

  renderQuickFiltersList();
  populateQuickFilterCategories();
  renderCustomTags();
  updateTwoFactorUIStatus();

  // Smart Food Pairing toggle UI
  const isPairingEnabled = adminState.settings.enableSmartPairings !== false;
  const togglePairing = document.getElementById('toggleSmartPairingInput');
  if (togglePairing) togglePairing.checked = isPairingEnabled;
  updateSmartPairingBadgeUI(isPairingEnabled);

  // Foodie Dining Assistant Bot toggle UI
  const isBotEnabled = adminState.settings.enableFoodieBot !== false;
  const toggleBot = document.getElementById('toggleFoodieBotInput');
  if (toggleBot) toggleBot.checked = isBotEnabled;
  updateFoodieBotBadgeUI(isBotEnabled);
}

function onToggleSmartPairingChange(isChecked) {
  adminState.settings = adminState.settings || {};
  adminState.settings.enableSmartPairings = isChecked;
  updateSmartPairingBadgeUI(isChecked);
  markDraftChanged(`Food Pairing feature ${isChecked ? 'enabled' : 'disabled'}`);
  showAdminToast(`Food Pairing ${isChecked ? 'enabled on menu' : 'hidden from menu'}`, 'info');
}

function updateSmartPairingBadgeUI(isEnabled) {
  const badge = document.getElementById('smartPairingStatusBadge');
  if (!badge) return;
  if (isEnabled) {
    badge.textContent = 'Enabled';
    badge.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300';
  } else {
    badge.textContent = 'Disabled';
    badge.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-stone-200 text-stone-700';
  }
}

function onToggleFoodieBotChange(isChecked) {
  adminState.settings = adminState.settings || {};
  adminState.settings.enableFoodieBot = isChecked;
  updateFoodieBotBadgeUI(isChecked);
  markDraftChanged(`Foodie Assistant Bot ${isChecked ? 'enabled' : 'disabled'}`);
  showAdminToast(`Foodie Assistant Bot ${isChecked ? 'enabled on menu' : 'hidden from menu'}`, 'info');
}

function updateFoodieBotBadgeUI(isEnabled) {
  const badge = document.getElementById('foodieBotStatusBadge');
  if (!badge) return;
  if (isEnabled) {
    badge.textContent = 'Enabled';
    badge.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300';
  } else {
    badge.textContent = 'Disabled';
    badge.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-stone-200 text-stone-700';
  }
}

function renderQuickFiltersList() {
  const container = document.getElementById('quickFiltersListContainer');
  if (!container) return;

  document.getElementById('quickFilterCountBadge').textContent = `${adminState.quickFilters.length} visible`;

  container.innerHTML = adminState.quickFilters.map((f, idx) => `
    <div class="bg-white p-3 rounded-xl border border-[#e6e2d6] flex items-center justify-between gap-3 text-xs shadow-xs">
      <div>
        <div class="flex items-center gap-1.5 flex-wrap">
          <span class="font-bold text-[#0d2d24] text-xs">${f.name}</span>
          ${f.categoryId ? '<span class="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-50 text-amber-800 border border-amber-200">Category</span>' : ''}
        </div>
        <p class="text-[11px] text-stone-500">${f.desc || ''}</p>
      </div>

      <div class="flex items-center gap-1.5 shrink-0">
        <button type="button" onclick="moveQuickFilter(${idx}, -1)" title="Move up" class="p-1 rounded text-stone-400 hover:text-stone-700 cursor-pointer">
          <i class="fa-solid fa-angle-left"></i>
        </button>
        <button type="button" onclick="moveQuickFilter(${idx}, 1)" title="Move down" class="p-1 rounded text-stone-400 hover:text-stone-700 cursor-pointer">
          <i class="fa-solid fa-angle-right"></i>
        </button>
        ${f.alwaysShown ? `
          <span class="text-[10px] font-bold text-emerald-700 px-2 py-0.5 rounded bg-emerald-50">Always shown</span>
        ` : `
          <button type="button" onclick="removeQuickFilter(${idx})" class="text-[11px] font-bold text-rose-600 hover:text-rose-700 px-2 py-0.5 rounded bg-rose-50 border border-rose-200 cursor-pointer">
            Remove
          </button>
        `}
      </div>
    </div>
  `).join('');
}

function moveQuickFilter(idx, delta) {
  const target = idx + delta;
  if (target < 0 || target >= adminState.quickFilters.length) return;
  const temp = adminState.quickFilters[idx];
  adminState.quickFilters[idx] = adminState.quickFilters[target];
  adminState.quickFilters[target] = temp;
  renderQuickFiltersList();
  markDraftChanged(`Search quick filter "${temp.name}" position updated`);
}

function removeQuickFilter(idx) {
  const removed = adminState.quickFilters[idx];
  adminState.quickFilters.splice(idx, 1);
  renderQuickFiltersList();
  populateQuickFilterCategories();
  markDraftChanged(`Search quick filter "${removed ? removed.name : ''}" removed`);
}

function onQuickFilterCategorySelectChange() {
  const sel = document.getElementById('addQuickFilterCategorySelect');
  const input = document.getElementById('addQuickFilterTextInput');
  if (!sel || !input) return;
  if (sel.value) {
    const cat = adminState.categories.find(c => c.id === sel.value);
    if (cat) {
      input.value = cat.name;
    }
  }
}

function populateQuickFilterCategories() {
  const sel = document.getElementById('addQuickFilterCategorySelect');
  if (!sel) return;
  const existingNames = new Set((adminState.quickFilters || []).map(f => f.name.toLowerCase()));
  let html = '<option value="">-- Or Pick From Category --</option>';
  adminState.categories.forEach(c => {
    const isAdded = existingNames.has(c.name.toLowerCase());
    html += `<option value="${c.id}" ${isAdded ? 'disabled' : ''}>${c.name}${isAdded ? ' (Already Added)' : ''}</option>`;
  });
  sel.innerHTML = html;
}

function addQuickFilter() {
  const input = document.getElementById('addQuickFilterTextInput');
  const sel = document.getElementById('addQuickFilterCategorySelect');
  let name = input ? input.value.trim() : '';
  let categoryId = null;

  if (!name && sel && sel.value) {
    const cat = adminState.categories.find(c => c.id === sel.value);
    if (cat) {
      name = cat.name;
      categoryId = cat.id;
    }
  } else if (name && sel && sel.value) {
    const cat = adminState.categories.find(c => c.id === sel.value);
    if (cat && cat.name.toLowerCase() === name.toLowerCase()) {
      categoryId = cat.id;
    }
  }

  if (!name) {
    showAdminToast('Please type a filter name or choose a category', 'warning');
    return;
  }

  // Check if name matches any category in adminState.categories
  if (!categoryId) {
    const matchedCat = adminState.categories.find(c => c.name.toLowerCase() === name.toLowerCase());
    if (matchedCat) categoryId = matchedCat.id;
  }

  // Duplicate check
  if (adminState.quickFilters.some(f => f.name.toLowerCase() === name.toLowerCase())) {
    showAdminToast(`Filter "${name}" is already in search bar`, 'info');
    return;
  }

  const newFilter = {
    id: categoryId || ('qf-' + Date.now()),
    name: name,
    desc: categoryId ? `Shows dishes in ${name}` : `Filter by ${name}`,
    categoryId: categoryId,
    alwaysShown: false
  };

  adminState.quickFilters.push(newFilter);
  if (input) input.value = '';
  if (sel) sel.value = '';

  renderQuickFiltersList();
  populateQuickFilterCategories();
  markDraftChanged(`Search quick filter "${name}" added`);
  showAdminToast(`Filter "${name}" added to search bar!`, 'success');
}

function renderCustomTags() {
  const container = document.getElementById('customDishTagsContainer');
  if (!container) return;
  document.getElementById('customTagsCountBadge').textContent = `${adminState.customDishOptions.length}/12`;

  container.innerHTML = adminState.customDishOptions.map(tag => `
    <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#dcd7c9] text-xs font-semibold text-stone-700 shadow-xs">
      <span>${tag}</span>
      <button type="button" onclick="removeCustomTag('${tag}')" class="text-stone-400 hover:text-rose-600 font-bold ml-0.5">×</button>
    </span>
  `).join('');
}

function addCustomTag() {
  const input = document.getElementById('newCustomTagInput');
  const val = input.value.trim();
  if (!val) return;
  if (adminState.customDishOptions.includes(val)) return;
  adminState.customDishOptions.push(val);
  input.value = '';
  renderCustomTags();
  markDraftChanged(`Custom option "${val}" added`);
}

function removeCustomTag(tag) {
  adminState.customDishOptions = adminState.customDishOptions.filter(t => t !== tag);
  renderCustomTags();
  markDraftChanged(`Custom option "${tag}" removed`);
}

function saveProfileSettings(e) {
  e.preventDefault();

  if (document.getElementById('profLogoUrl')) {
    adminState.settings.logoUrl = document.getElementById('profLogoUrl').value.trim();
    updateAdminLogoUI(adminState.settings.logoUrl);
  }

  adminState.settings.restaurantName = document.getElementById('profRestName').value.trim();
  adminState.settings.subtitle = document.getElementById('profSubtitle').value.trim();
  adminState.settings.tagline = document.getElementById('profTagline').value.trim();
  adminState.settings.whatsappNumber = document.getElementById('profWhatsApp').value.trim();
  adminState.settings.phone = document.getElementById('profPhone').value.trim();
  adminState.settings.address = document.getElementById('profAddress').value.trim();
  adminState.settings.timings = document.getElementById('profTimings').value.trim();
  adminState.settings.gstPercentage = Number(document.getElementById('profGst').value) || 5;
  adminState.settings.wifiName = document.getElementById('profWifiName').value.trim();
  adminState.settings.wifiPassword = document.getElementById('profWifiPass').value.trim();
  adminState.settings.announcement = document.getElementById('profAnnouncement').value.trim();

  const togglePairing = document.getElementById('toggleSmartPairingInput');
  if (togglePairing) {
    adminState.settings.enableSmartPairings = togglePairing.checked;
  }

  const toggleBot = document.getElementById('toggleFoodieBotInput');
  if (toggleBot) {
    adminState.settings.enableFoodieBot = toggleBot.checked;
  }

  const newPass = document.getElementById('profPassword') ? document.getElementById('profPassword').value.trim() : '';
  if (newPass && newPass.length >= 6) {
    adminState.settings.adminPassword = newPass;
  }

  markDraftChanged('Restaurant profile & logo updated');
}

// ==================== 2FA SETTINGS & MODALS HANDLERS ====================

const TWO_FACTOR_MASTER_PASS = 'Lamensa3214';
let pendingTwoFactorSecurityAction = null;
let pendingTwoFactorSecret = null;

// Gatekeeper: Prompt for Master Security Password (Lamensa3214) before allowing access to QR code or 2FA settings
function requestTwoFactorSecurityAccess(action) {
  pendingTwoFactorSecurityAction = action;
  const modal = document.getElementById('twoFactorAuthPromptModal');
  const input = document.getElementById('twoFactorMasterPassInput');
  const errEl = document.getElementById('twoFactorMasterPassError');
  const actionDesc = document.getElementById('twoFactorSecurityActionDesc');

  if (actionDesc) {
    if (action === 'setup') {
      actionDesc.textContent = 'Enter master security password to view Authenticator QR Code & setup.';
    } else if (action === 'disable') {
      actionDesc.textContent = 'Enter master security password to disable Two-Factor Authentication.';
    } else if (action === 'recovery') {
      actionDesc.textContent = 'Enter master security password to view Emergency Recovery Code.';
    }
  }

  if (errEl) errEl.classList.add('hidden');
  if (input) {
    input.value = '';
    input.classList.remove('border-rose-500');
  }

  if (modal) modal.classList.remove('hidden');
  if (input) setTimeout(() => input.focus(), 150);
}

function closeTwoFactorAuthPromptModal() {
  const modal = document.getElementById('twoFactorAuthPromptModal');
  if (modal) modal.classList.add('hidden');
  pendingTwoFactorSecurityAction = null;
}

function handleTwoFactorSecurityUnlock(e) {
  if (e) e.preventDefault();
  const input = document.getElementById('twoFactorMasterPassInput');
  const errEl = document.getElementById('twoFactorMasterPassError');
  const entered = (input ? input.value : '').trim();

  if (entered !== TWO_FACTOR_MASTER_PASS) {
    if (errEl) {
      errEl.textContent = 'Incorrect security password. Access denied.';
      errEl.classList.remove('hidden');
    }
    if (input) {
      input.classList.add('border-rose-500');
      setTimeout(() => input.classList.remove('border-rose-500'), 1500);
      input.focus();
    }
    return;
  }

  // Password verified! Proceed with requested action
  const action = pendingTwoFactorSecurityAction;
  closeTwoFactorAuthPromptModal();

  if (action === 'setup') {
    proceedToOpenTwoFactorSetupModal();
  } else if (action === 'disable') {
    proceedToDisableTwoFactorAuth();
  } else if (action === 'recovery') {
    proceedToShowRecoveryCodeModal();
  }
}

// User-facing entry points that trigger the password gate
function openTwoFactorSetupModal() {
  requestTwoFactorSecurityAccess('setup');
}

function disableTwoFactorAuth() {
  requestTwoFactorSecurityAccess('disable');
}

function showRecoveryCodeModal() {
  requestTwoFactorSecurityAccess('recovery');
}

// Unlocked actions (run ONLY after verifying Lamensa3214)
function renderTwoFactorModalSecretAndQR() {
  if (!pendingTwoFactorSecret) {
    pendingTwoFactorSecret = generateBase32Secret(16);
  }

  // Format secret with spacing for readability (e.g. ABCD EFGH IJKL MNOP)
  const formatted = pendingTwoFactorSecret.match(/.{1,4}/g)?.join(' ') || pendingTwoFactorSecret;
  const secretEl = document.getElementById('twoFactorSecretText');
  if (secretEl) secretEl.textContent = formatted;

  // Build standard otpauth URI with unique timestamp to prevent QR image caching
  const otpAuthUri = `otpauth://totp/LA%20MENSA%20Admin:admin?secret=${pendingTwoFactorSecret}&issuer=LA%20MENSA%20Admin&algorithm=SHA1&digits=6&period=30`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(otpAuthUri)}&t=${Date.now()}`;
  const qrImg = document.getElementById('twoFactorQrImage');
  if (qrImg) qrImg.src = qrUrl;

  const codeInput = document.getElementById('twoFactorVerifyCodeInput');
  if (codeInput) {
    codeInput.value = '';
    codeInput.classList.remove('border-rose-500');
  }

  const errEl = document.getElementById('twoFactorVerifyError');
  if (errEl) errEl.classList.add('hidden');
}

function regenerateTwoFactorSecret() {
  pendingTwoFactorSecret = generateBase32Secret(16);
  renderTwoFactorModalSecretAndQR();
  showAdminToast('New 2FA Secret Key & QR Code generated!', 'info');
}

function proceedToOpenTwoFactorSetupModal() {
  // Always generate a brand new 16-char secret so reconfiguring issues a completely fresh key
  pendingTwoFactorSecret = generateBase32Secret(16);
  renderTwoFactorModalSecretAndQR();

  const modal = document.getElementById('twoFactorSetupModal');
  if (modal) modal.classList.remove('hidden');

  const codeInput = document.getElementById('twoFactorVerifyCodeInput');
  if (codeInput) setTimeout(() => codeInput.focus(), 150);
}

function closeTwoFactorSetupModal() {
  const modal = document.getElementById('twoFactorSetupModal');
  if (modal) modal.classList.add('hidden');
  // Clear sensitive QR and secret from DOM when closed
  const qrImg = document.getElementById('twoFactorQrImage');
  if (qrImg) qrImg.src = '';
  const secretEl = document.getElementById('twoFactorSecretText');
  if (secretEl) secretEl.textContent = '••••••••••••••••';
}

function copyTwoFactorSecret() {
  if (!pendingTwoFactorSecret) return;
  navigator.clipboard.writeText(pendingTwoFactorSecret).then(() => {
    const btnText = document.getElementById('copySecretBtnText');
    if (btnText) {
      btnText.textContent = 'Copied!';
      setTimeout(() => { btnText.textContent = 'Copy Key'; }, 1500);
    }
    showAdminToast('Secret Key copied to clipboard', 'info');
  }).catch(() => {
    showAdminToast('Could not copy automatically. Please select text manually.', 'warning');
  });
}

async function verifyAndEnableTwoFactor() {
  const codeInput = document.getElementById('twoFactorVerifyCodeInput');
  const errEl = document.getElementById('twoFactorVerifyError');
  const code = (codeInput ? codeInput.value : '').trim().replace(/[\s-]/g, '');

  if (!code || code.length !== 6) {
    if (errEl) {
      errEl.textContent = 'Please enter a 6-digit code from your authenticator app.';
      errEl.classList.remove('hidden');
    }
    if (codeInput) codeInput.focus();
    return;
  }

  const isValid = await verifyBrowserTOTP(code, pendingTwoFactorSecret);
  if (!isValid) {
    if (errEl) {
      errEl.textContent = 'Invalid verification code. Please check Google Authenticator and try again.';
      errEl.classList.remove('hidden');
    }
    if (codeInput) {
      codeInput.classList.add('border-rose-500');
      setTimeout(() => codeInput.classList.remove('border-rose-500'), 1500);
      codeInput.focus();
    }
    return;
  }

  // Activate 2FA in settings
  adminState.settings = adminState.settings || {};
  adminState.settings.twoFactorEnabled = true;
  adminState.settings.twoFactorSecret = pendingTwoFactorSecret;
  if (!adminState.settings.twoFactorRecoveryCode) {
    adminState.settings.twoFactorRecoveryCode = generateEmergencyRecoveryCode();
  }

  closeTwoFactorSetupModal();
  updateTwoFactorUIStatus();

  // Auto-sync settings to Firebase so 2FA status is saved immediately
  try {
    await pushStateToFirebase();
    adminState.hasDraftChanges = false;
    adminState.draftChangesCount = 0;
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    updateDraftNavigationUI();
  } catch (syncErr) {
    console.warn('Sync fallback to draft:', syncErr);
    markDraftChanged('Two-Factor Authentication activated');
  }

  proceedToShowRecoveryCodeModal();
  showAdminToast('Two-Factor Authentication activated successfully!', 'success');
}

async function proceedToDisableTwoFactorAuth() {
  const confirmed = confirm('Are you sure you want to disable Two-Factor Authentication? Your admin dashboard will only require a password to log in.');
  if (!confirmed) return;

  adminState.settings = adminState.settings || {};
  adminState.settings.twoFactorEnabled = false;
  updateTwoFactorUIStatus();

  try {
    await pushStateToFirebase();
    adminState.hasDraftChanges = false;
    adminState.draftChangesCount = 0;
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    updateDraftNavigationUI();
  } catch (syncErr) {
    markDraftChanged('Two-Factor Authentication disabled');
  }

  showAdminToast('Two-Factor Authentication disabled.', 'info');
}

function proceedToShowRecoveryCodeModal() {
  const recoveryCode = (adminState.settings && adminState.settings.twoFactorRecoveryCode) || generateEmergencyRecoveryCode();
  if (adminState.settings) adminState.settings.twoFactorRecoveryCode = recoveryCode;

  const displayEl = document.getElementById('recoveryCodeDisplay');
  if (displayEl) displayEl.textContent = recoveryCode;

  const modal = document.getElementById('recoveryCodeModal');
  if (modal) modal.classList.remove('hidden');
}

function closeRecoveryCodeModal() {
  const modal = document.getElementById('recoveryCodeModal');
  if (modal) modal.classList.add('hidden');
  const displayEl = document.getElementById('recoveryCodeDisplay');
  if (displayEl) displayEl.textContent = 'LM-••••-••••';
}

function copyRecoveryCode() {
  const displayEl = document.getElementById('recoveryCodeDisplay');
  const code = displayEl ? displayEl.textContent.trim() : '';
  if (!code) return;

  navigator.clipboard.writeText(code).then(() => {
    const btnText = document.getElementById('copyRecoveryBtnText');
    if (btnText) {
      btnText.textContent = 'Copied!';
      setTimeout(() => { btnText.textContent = 'Copy Recovery Code'; }, 1500);
    }
    showAdminToast('Emergency Recovery Code copied!', 'info');
  }).catch(() => {
    showAdminToast('Could not copy automatically. Please select text manually.', 'warning');
  });
}

function updateTwoFactorUIStatus() {
  const isEnabled = Boolean(adminState.settings && adminState.settings.twoFactorEnabled && adminState.settings.twoFactorSecret);
  const badge = document.getElementById('twoFactorStatusBadge');
  const setupBtnText = document.getElementById('btnSetup2FAText');
  const disableBtn = document.getElementById('btnDisable2FA');
  const recoveryBtn = document.getElementById('btnViewRecoveryCode');

  if (badge) {
    if (isEnabled) {
      badge.textContent = 'Active / Protected';
      badge.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300';
    } else {
      badge.textContent = 'Disabled';
      badge.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-stone-200 text-stone-700';
    }
  }

  if (setupBtnText) {
    setupBtnText.textContent = isEnabled ? 'Reconfigure Authenticator' : 'Setup Google Authenticator';
  }

  if (disableBtn) {
    if (isEnabled) {
      disableBtn.classList.remove('hidden');
    } else {
      disableBtn.classList.add('hidden');
    }
  }

  if (recoveryBtn) {
    if (isEnabled) {
      recoveryBtn.classList.remove('hidden');
    } else {
      recoveryBtn.classList.add('hidden');
    }
  }
}

// 7. TAB 4: MANAGE FRONT PAGE (Screenshot 4)
function populateFrontPageForm() {
  const s = adminState.settings;
  if (document.getElementById('fpProfileImg')) document.getElementById('fpProfileImg').value = s.profileImgUrl || '';
  if (document.getElementById('fpBgImg')) document.getElementById('fpBgImg').value = s.bgImgUrl || '';
  if (document.getElementById('fpMapsUrl')) document.getElementById('fpMapsUrl').value = s.mapsUrl || 'https://goo.gl/maps/BPHVUQhLn2WfJgUg7';
  if (document.getElementById('fpInstagramUrl')) document.getElementById('fpInstagramUrl').value = s.instagramUrl || 'https://www.instagram.com/lamensa_multicuisine';
  if (document.getElementById('fpEmail')) document.getElementById('fpEmail').value = s.email || 'lamensasurat@gmail.com';
  if (document.getElementById('fpReviewUrl')) document.getElementById('fpReviewUrl').value = s.reviewUrl || 'https://g.page/r/review';

  renderFrontPageTilesList();
}

function renderFrontPageTilesList() {
  const container = document.getElementById('frontPageTilesListContainer');
  if (!container) return;

  container.innerHTML = adminState.frontPageCards.map((c, idx) => {
    const isShown = c.shown !== false;

    return `
      <div class="bg-white p-3.5 rounded-2xl border ${isShown ? 'border-[#e6e2d6]' : 'border-stone-300 bg-stone-50/70 opacity-80'} space-y-2.5 text-xs">
        
        <!-- Header: Title, Badge, Shown/Unshown Button & Reorder -->
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            ${c.image ? `<img src="${c.image}" class="w-7 h-7 rounded-lg object-cover border border-[#e6e2d6] shrink-0" />` : ''}
            <span class="font-bold ${isShown ? 'text-[#0d2d24]' : 'text-stone-500 line-through'} text-sm truncate">${c.title}</span>
            <span class="text-[9px] font-extrabold px-2 py-0.5 rounded bg-stone-100 text-stone-600 border border-stone-200 uppercase shrink-0">${c.badge}</span>
          </div>
          
          <div class="flex items-center gap-1.5 shrink-0">
            <!-- Shown / Unshown Toggle Button -->
            <button
              type="button"
              onclick="toggleFrontCardShown(${idx})"
              title="Click to ${isShown ? 'hide card from' : 'show card on'} front page"
              class="px-2.5 py-1 rounded-full text-[10px] font-bold transition flex items-center gap-1 shadow-xs cursor-pointer ${isShown ? 'bg-emerald-50 text-emerald-700 border border-emerald-300 hover:bg-emerald-100' : 'bg-stone-100 text-stone-600 border border-stone-300 hover:bg-stone-200'}"
            >
              <i class="fa-solid ${isShown ? 'fa-eye text-emerald-600' : 'fa-eye-slash text-stone-400'} text-[9px]"></i>
              <span>${isShown ? 'Shown' : 'Unshown'}</span>
            </button>

            <!-- Reorder buttons -->
            <button type="button" onclick="moveFrontCard(${idx}, -1)" title="Move up" class="p-1 rounded text-stone-400 hover:text-stone-700"><i class="fa-solid fa-arrow-up text-[10px]"></i></button>
            <button type="button" onclick="moveFrontCard(${idx}, 1)" title="Move down" class="p-1 rounded text-stone-400 hover:text-stone-700"><i class="fa-solid fa-arrow-down text-[10px]"></i></button>
            
            ${c.badge === 'CUSTOM' ? `
              <button type="button" onclick="deleteCustomFrontCard(${idx})" title="Delete card" class="p-1 text-stone-400 hover:text-rose-600"><i class="fa-solid fa-trash text-[10px]"></i></button>
            ` : ''}
          </div>
        </div>

        <!-- Inputs Row: URL and Image -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-[#f7f5ef]">
          <div>
            <label class="block text-[10px] font-bold text-stone-500 uppercase mb-0.5">Destination URL</label>
            <input
              type="text"
              value="${c.url || ''}"
              onchange="updateFrontCardUrl(${idx}, this.value)"
              placeholder="Card URL (https://...)"
              class="w-full px-3 py-1.5 rounded-xl bg-[#f7f5ef] border border-[#e6e2d6] text-xs font-mono outline-none focus:border-[#dfb15b]"
            />
          </div>

          <div>
            <label class="block text-[10px] font-bold text-stone-500 uppercase mb-0.5">Card Tile Image</label>
            <div class="flex items-center gap-1.5">
              <input
                type="text"
                value="${c.image || ''}"
                onchange="updateFrontCardImage(${idx}, this.value)"
                placeholder="Image URL (optional)"
                class="flex-1 px-3 py-1.5 rounded-xl bg-[#f7f5ef] border border-[#e6e2d6] text-xs outline-none focus:border-[#dfb15b]"
                id="fpCardImgInput-${idx}"
              />
              <label class="px-2.5 py-1.5 rounded-xl bg-[#0d2d24] hover:bg-[#153f33] text-[#ffdaa9] font-bold text-[10px] flex items-center gap-1 cursor-pointer shrink-0 transition shadow-xs">
                <i class="fa-solid fa-cloud-arrow-up text-[10px]"></i>
                <span>Upload</span>
                <input type="file" accept="image/*" class="hidden" onchange="uploadFrontCardImg(${idx}, event)" />
              </label>
            </div>
          </div>
        </div>

      </div>
    `;
  }).join('');
}

function toggleFrontCardShown(idx) {
  const card = adminState.frontPageCards[idx];
  if (!card) return;

  card.shown = card.shown === false ? true : false;
  renderFrontPageTilesList();
  markDraftChanged(`Front Card "${card.title}" set to ${card.shown ? 'Shown' : 'Unshown'}`);
}

function updateFrontCardImage(idx, val) {
  const card = adminState.frontPageCards[idx];
  if (!card) return;
  card.image = val.trim();
  renderFrontPageTilesList();
  markDraftChanged(`Tile image for "${card.title}" updated`);
}

async function uploadFrontCardImg(idx, e) {
  const file = e.target.files[0];
  if (!file) return;

  const card = adminState.frontPageCards[idx];
  const key = window.IMGBB_API_KEY || '1c4e7f2fb1d5bcd0570a5894a27546db';
  showAdminToast(`Uploading image for "${card.title}"...`, 'info');

  try {
    const formData = new FormData();
    formData.append('image', file);

    const res = await fetch(`https://api.imgbb.com/1/upload?key=${key}`, {
      method: 'POST',
      body: formData
    });
    const data = await res.json();
    if (data.success) {
      const url = data.data.display_url || data.data.url;
      card.image = url;
      renderFrontPageTilesList();
      markDraftChanged(`Image for "${card.title}" uploaded`);
      showAdminToast(`Tile image for "${card.title}" uploaded successfully!`, 'success');
    } else {
      throw new Error(data.error ? data.error.message : 'Upload failed');
    }
  } catch (err) {
    showAdminToast('Upload error: ' + err.message, 'warning');
  }
}

function moveFrontCard(idx, delta) {
  const target = idx + delta;
  if (target < 0 || target >= adminState.frontPageCards.length) return;
  const temp = adminState.frontPageCards[idx];
  adminState.frontPageCards[idx] = adminState.frontPageCards[target];
  adminState.frontPageCards[target] = temp;
  renderFrontPageTilesList();
  markDraftChanged('Front cards reordered');
}

function updateFrontCardUrl(idx, val) {
  adminState.frontPageCards[idx].url = val.trim();
  markDraftChanged(`URL for "${adminState.frontPageCards[idx].title}" updated`);
}

function deleteCustomFrontCard(idx) {
  const name = adminState.frontPageCards[idx].title;
  adminState.frontPageCards.splice(idx, 1);
  renderFrontPageTilesList();
  markDraftChanged(`Custom card "${name}" removed`);
}

function addCustomFrontCard() {
  const title = document.getElementById('newFpCardTitle').value.trim();
  const url = document.getElementById('newFpCardUrl').value.trim();
  if (!title || !url) return;

  adminState.frontPageCards.push({
    id: 'card-' + Date.now(),
    title,
    badge: 'CUSTOM',
    shown: true,
    url,
    image: ''
  });

  document.getElementById('newFpCardTitle').value = '';
  document.getElementById('newFpCardUrl').value = '';
  renderFrontPageTilesList();
  markDraftChanged(`Custom card "${title}" added`);
}

function saveFrontPageSettings(e) {
  e.preventDefault();
  adminState.settings.profileImgUrl = document.getElementById('fpProfileImg').value.trim();
  adminState.settings.bgImgUrl = document.getElementById('fpBgImg').value.trim();
  adminState.settings.mapsUrl = document.getElementById('fpMapsUrl').value.trim();
  adminState.settings.instagramUrl = document.getElementById('fpInstagramUrl').value.trim();
  adminState.settings.email = document.getElementById('fpEmail').value.trim();
  adminState.settings.reviewUrl = document.getElementById('fpReviewUrl').value.trim();

  markDraftChanged('Front page settings updated');
}

// 8. TAB 5: BACKUP & FACTORY RESET (Screenshot 3)
function exportBackupJson() {
  const fullBackup = {
    settings: adminState.settings,
    categories: adminState.categories,
    items: adminState.items,
    quickFilters: adminState.quickFilters,
    customDishOptions: adminState.customDishOptions,
    frontPageCards: adminState.frontPageCards,
    exportedAt: new Date().toISOString()
  };

  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(fullBackup, null, 2));
  const link = document.createElement('a');
  link.setAttribute("href", dataStr);
  link.setAttribute("download", `la-mensa-menu-backup-${new Date().toISOString().split('T')[0]}.json`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  showAdminToast('Backup JSON exported successfully!', 'success');
}

async function confirmFactoryReset() {
  const pass = prompt('Are you sure you want to reset the catalog? Type "RESET" to confirm:');
  if (pass !== 'RESET') return;

  try {
    const res = await fetch('/api/data');
    const local = await res.json();
    if (local && local.data) {
      adminState.settings = local.data.settings;
      adminState.categories = local.data.categories;
      adminState.items = local.data.items;
      await pushStateToFirebase();
      updateMetrics();
      renderDishesTable();
      renderCategoriesGrid();
      showAdminToast('Menu catalog restored to factory defaults!', 'success');
    }
  } catch (err) {
    showAdminToast('Reset failed: ' + err.message, 'error');
  }
}

// 9. Helpers & Listeners
function populateCategoryDropdowns() {
  const filterSel = document.getElementById('dishCategoryFilter');
  const modalSel = document.getElementById('dishFormCategory');
  const bulkSel = document.getElementById('bulkCatImageCategory');

  if (filterSel) {
    const curr = filterSel.value;
    filterSel.innerHTML = '<option value="all">All Categories</option>' + adminState.categories.map(c => `
      <option value="${c.id}">${c.name}</option>
    `).join('');
    filterSel.value = curr || 'all';
  }

  if (modalSel) {
    modalSel.innerHTML = adminState.categories.map(c => `
      <option value="${c.id}">${c.name}</option>
    `).join('');
  }

  if (bulkSel) {
    const currBulk = bulkSel.value;
    bulkSel.innerHTML = '<option value="">Select category</option>' + adminState.categories.map(c => `
      <option value="${c.id}">${c.name}</option>
    `).join('');
    if (currBulk && adminState.categories.some(c => c.id === currBulk)) {
      bulkSel.value = currBulk;
    }
  }

  updateBulkStockBarUI();
  populateQuickFilterCategories();
}

function setupEventListeners() {
  // Dish search
  const search = document.getElementById('dishSearchInput');
  if (search) {
    search.addEventListener('input', (e) => {
      adminState.searchQuery = e.target.value;
      renderDishesTable();
    });
  }

  // Dish menu filter
  const menuFilter = document.getElementById('dishMenuFilter');
  if (menuFilter) {
    menuFilter.addEventListener('change', (e) => {
      adminState.menuFilter = e.target.value;
      renderDishesTable();
    });
  }

  // Dish category filter
  const catFilter = document.getElementById('dishCategoryFilter');
  if (catFilter) {
    catFilter.addEventListener('change', (e) => {
      adminState.categoryFilter = e.target.value;
      renderDishesTable();
      updateBulkStockBarUI();
    });
  }

  // Dish stock filter
  const stockFilter = document.getElementById('dishStockFilter');
  if (stockFilter) {
    stockFilter.addEventListener('change', (e) => {
      adminState.stockFilter = e.target.value;
      renderDishesTable();
    });
  }

  // Dish diet filter
  const dietFilter = document.getElementById('dishDietFilter');
  if (dietFilter) {
    dietFilter.addEventListener('change', (e) => {
      adminState.dietFilter = e.target.value;
      renderDishesTable();
    });
  }

  // 2FA Auto-submit when 6 digits entered
  const input2fa = document.getElementById('admin2FACodeInput');
  if (input2fa) {
    input2fa.addEventListener('input', (e) => {
      const val = e.target.value.replace(/\D/g, '');
      e.target.value = val;
      if (val.length === 6) {
        handleAdmin2FASubmit();
      }
    });
  }

  const verifyInput = document.getElementById('twoFactorVerifyCodeInput');
  if (verifyInput) {
    verifyInput.addEventListener('input', (e) => {
      const val = e.target.value.replace(/\D/g, '');
      e.target.value = val;
      if (val.length === 6) {
        verifyAndEnableTwoFactor();
      }
    });
  }
}

// Image Uploader (ImgBB)
async function handleImageUpload(e) {
  const file = e.target.files[0];
  if (!file) return;

  const statusEl = document.getElementById('dishImageUploadStatus');
  const imgInput = document.getElementById('dishFormImage');
  const key = window.IMGBB_API_KEY || '1c4e7f2fb1d5bcd0570a5894a27546db';

  statusEl.innerHTML = '<i class="fa-solid fa-spinner animate-spin"></i> Uploading to ImgBB...';

  try {
    const formData = new FormData();
    formData.append('image', file);

    const res = await fetch(`https://api.imgbb.com/1/upload?key=${key}`, {
      method: 'POST',
      body: formData
    });
    const data = await res.json();
    if (data.success) {
      const url = data.data.display_url || data.data.url;
      imgInput.value = url;
      statusEl.innerHTML = '<span class="text-emerald-600 font-bold">✓ Uploaded successfully!</span>';
      showAdminToast('Dish photo uploaded to ImgBB!', 'success');
    } else {
      throw new Error(data.error ? data.error.message : 'Upload failed');
    }
  } catch (err) {
    statusEl.innerHTML = '<span class="text-rose-600">Failed: ' + err.message + '</span>';
  }
}

// Lock Admin Session (Brings back the lock screen on this page)
function lockAdminSession() {
  isAdminAuthed = false;
  try {
    sessionStorage.removeItem('lamensa_admin_auth');
  } catch (e) {}
  const lockScreen = document.getElementById('adminLockScreen');
  if (lockScreen) {
    lockScreen.classList.remove('hidden');
    switchAuthStep('password');
    const passInput = document.getElementById('adminPasswordInput');
    const errEl = document.getElementById('adminLoginError');
    if (errEl) errEl.classList.add('hidden');
    if (passInput) {
      passInput.value = '';
      setTimeout(() => passInput.focus(), 150);
    }
  }
  showAdminToast('Admin screen locked.', 'info');
}

// Ensure reload or closing tab always locks admin session
window.addEventListener('beforeunload', () => {
  isAdminAuthed = false;
  try {
    sessionStorage.removeItem('lamensa_admin_auth');
  } catch (e) {}
});

// Logo Management UI Handlers
function updateAdminLogoUI(url) {
  const adminLogoEl = document.getElementById('adminHeaderLogoContainer');
  const previewEl = document.getElementById('profLogoPreview');
  if (url) {
    if (adminLogoEl) adminLogoEl.innerHTML = `<img src="${url}" alt="Logo" class="w-full h-full object-cover" />`;
    if (previewEl) previewEl.innerHTML = `<img src="${url}" alt="Logo" class="w-full h-full object-cover" />`;
  } else {
    if (adminLogoEl) adminLogoEl.innerHTML = `
      <div class="w-full h-full rounded-t-[13px] rounded-b-sm border border-[#dfb15b]/30 flex flex-col items-center justify-center bg-gradient-to-b from-[#10352a] to-[#09221b] overflow-hidden">
        <i class="fa-solid fa-utensils text-[#dfb15b] text-[10px]"></i>
        <span class="text-[5px] font-serif font-bold text-[#ffdaa9] leading-tight">LM</span>
      </div>
    `;
    if (previewEl) previewEl.innerHTML = `
      <div class="w-full h-full rounded-t-[20px] rounded-b-lg border border-[#dfb15b]/35 flex flex-col items-center justify-center bg-gradient-to-b from-[#10352a] to-[#09221b] overflow-hidden p-0.5 text-center">
        <i class="fa-solid fa-utensils text-[#dfb15b] text-sm mb-0.5"></i>
        <span class="text-[6px] font-serif font-bold tracking-widest text-[#ffdaa9] uppercase leading-none">LA MENSA</span>
      </div>
    `;
  }
}

async function uploadLogoToImgBB(e) {
  const file = e.target.files[0];
  if (!file) return;

  const statusEl = document.getElementById('profLogoUploadStatus');
  const urlInput = document.getElementById('profLogoUrl');
  const key = window.IMGBB_API_KEY || '1c4e7f2fb1d5bcd0570a5894a27546db';

  if (statusEl) statusEl.innerHTML = '<i class="fa-solid fa-spinner animate-spin"></i> Uploading logo to ImgBB...';

  try {
    const formData = new FormData();
    formData.append('image', file);

    const res = await fetch(`https://api.imgbb.com/1/upload?key=${key}`, {
      method: 'POST',
      body: formData
    });
    const data = await res.json();
    if (data.success) {
      const url = data.data.display_url || data.data.url;
      if (urlInput) urlInput.value = url;
      updateAdminLogoUI(url);
      if (statusEl) statusEl.innerHTML = '<span class="text-emerald-600 font-bold">✓ Logo uploaded successfully! Click "Update Draft & Save" below.</span>';
      showAdminToast('Restaurant logo uploaded!', 'success');
    } else {
      throw new Error(data.error ? data.error.message : 'Upload failed');
    }
  } catch (err) {
    if (statusEl) statusEl.innerHTML = '<span class="text-rose-600">Upload failed: ' + err.message + '</span>';
  }
}

// Toast System
function showAdminToast(message, type = 'info') {
  const container = document.getElementById('adminToastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  const bg = type === 'success' ? 'bg-[#0d2d24] text-[#ffdaa9] border-[#dfb15b]/40' :
             type === 'warning' ? 'bg-amber-950 text-amber-200 border-amber-500/40' :
             'bg-[#09221b] text-white border-white/20';

  const icon = type === 'success' ? 'fa-circle-check text-emerald-400' :
               type === 'warning' ? 'fa-triangle-exclamation text-amber-400' : 'fa-circle-info text-[#dfb15b]';

  toast.className = `${bg} px-4 py-3 rounded-2xl text-xs font-semibold shadow-2xl border flex items-center gap-2.5 animate-admin-toast pointer-events-auto max-w-sm`;
  toast.innerHTML = `<i class="fa-solid ${icon} text-sm"></i> <span>${message}</span>`;

  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(-10px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 2500);
}

// ================= PRINT MENU CONTROLLER =================
function openPrintMenuModal() {
  const modal = document.getElementById('printMenuModal');
  if (!modal) return;

  const menus = getAvailableMenus();
  const activeId = getActiveMenuId();

  // Populate menu select
  const menuSel = document.getElementById('adminPrintMenuSelect');
  if (menuSel) {
    menuSel.innerHTML = `
      <option value="active">🌟 Live Active Menu</option>
      <option value="all">📁 All Menus (Sabhi)</option>
      ${menus.map(m => `<option value="${m.id}">${m.name}</option>`).join('')}
    `;
  }

  // Populate category select
  const catSel = document.getElementById('adminPrintCategorySelect');
  if (catSel) {
    catSel.innerHTML = `
      <option value="all">All Categories (${adminState.categories.length})</option>
      ${adminState.categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}
    `;
  }

  renderAdminPrintPreview();
  modal.classList.remove('hidden');
}

function closePrintMenuModal() {
  const modal = document.getElementById('printMenuModal');
  if (modal) modal.classList.add('hidden');
}

function renderAdminPrintPreview() {
  const container = document.getElementById('adminPrintPreviewContainer');
  if (!container) return;

  const menuVal = (document.getElementById('adminPrintMenuSelect') || {}).value || 'active';
  const catVal = (document.getElementById('adminPrintCategorySelect') || {}).value || 'all';
  const stockVal = (document.getElementById('adminPrintStockSelect') || {}).value || 'instock';

  const s = adminState.settings || {};
  const activeId = getActiveMenuId();
  const currency = s.currencySymbol || '₹';

  let filteredItems = (adminState.items || []).filter(item => {
    if (menuVal === 'all') return true;
    const targetMenu = menuVal === 'active' ? activeId : menuVal;
    const mIds = (item.menuIds && Array.isArray(item.menuIds) && item.menuIds.length > 0)
      ? item.menuIds
      : ['menu-regular', 'menu-special'];
    return mIds.includes(targetMenu);
  });

  if (stockVal === 'instock') {
    filteredItems = filteredItems.filter(i => i.isAvailable !== false && i.isAvailable !== 'false' && i.inStock !== false);
  } else if (stockVal === 'soldout') {
    filteredItems = filteredItems.filter(i => i.isAvailable === false || i.isAvailable === 'false' || i.inStock === false);
  }

  if (catVal !== 'all') {
    filteredItems = filteredItems.filter(i => i.categoryId === catVal);
  }

  const catsToRender = adminState.categories.filter(c => {
    if (catVal !== 'all' && c.id !== catVal) return false;
    return filteredItems.some(i => i.categoryId === c.id);
  });

  const menus = getAvailableMenus();
  let menuLabel = 'RATE CARD';
  if (menuVal === 'active') {
    const f = menus.find(m => m.id === activeId);
    menuLabel = (f ? f.name : 'Regular Menu').toUpperCase();
  } else if (menuVal === 'all') {
    menuLabel = 'ALL MENUS';
  } else {
    const f = menus.find(m => m.id === menuVal);
    menuLabel = (f ? f.name : menuVal).toUpperCase();
  }

  let html = `
    <div class="p-4 bg-white border border-stone-200 rounded-xl shadow-xs">
      <div class="text-center pb-3 mb-4 border-b border-stone-300">
        <h2 class="font-serif font-black text-xl text-[#0d2d24] uppercase tracking-wider">${s.restaurantName || 'LA MENSA'}</h2>
        <p class="font-serif italic text-xs text-stone-600">${s.tagline || 'Multi Cuisine Restaurant'}</p>
        <div class="mt-2 text-[10px] text-stone-500 flex justify-between font-bold border-t border-stone-200 pt-1">
          <span>MENU: ${menuLabel}</span>
          <span>ITEMS: ${filteredItems.length} (${stockVal === 'instock' ? 'In Stock' : stockVal === 'soldout' ? 'Sold Out' : 'All'})</span>
          <span>ORDER: ${s.whatsappNumber || '+91 98765 43210'}</span>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
  `;

  catsToRender.forEach(cat => {
    const items = filteredItems.filter(i => i.categoryId === cat.id);
    if (items.length === 0) return;

    html += `
      <div class="mb-2">
        <div class="font-serif font-black text-xs text-[#0d2d24] border-b border-stone-800 pb-0.5 mb-1.5 uppercase flex justify-between">
          <span>${cat.name}</span>
          <span class="text-[9px] text-stone-500 font-sans">(${items.length})</span>
        </div>
        <div class="space-y-1">
          ${items.map(it => `
            <div class="flex items-baseline justify-between text-[11px] gap-2 ${it.isAvailable === false ? 'opacity-70' : ''}">
              <span class="font-semibold text-stone-800 truncate">
                ${it.name}
                ${it.isAvailable === false ? '<span class="text-[9px] text-rose-700 bg-rose-50 border border-rose-300 px-1 rounded font-bold">Sold Out</span>' : ''}
                ${it.isJain ? '<span class="text-[9px] text-amber-700 bg-amber-100 px-1 rounded font-bold">Jain</span>' : ''}
              </span>
              <span class="flex-1 border-b border-dotted border-stone-300 min-w-[20px] mb-1"></span>
              <span class="font-black text-emerald-900 font-mono">${currency}${it.price}</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  });

  html += `
      </div>
      <div class="mt-4 pt-2 border-t border-stone-300 text-center text-[10px] text-stone-500 italic">
        "Thank You for Dining with Us • Have a Wonderful Meal"
      </div>
    </div>
  `;

  container.innerHTML = html;
}

function triggerAdminPrint() {
  const menuVal = (document.getElementById('adminPrintMenuSelect') || {}).value || 'active';
  const catVal = (document.getElementById('adminPrintCategorySelect') || {}).value || 'all';
  const stockVal = (document.getElementById('adminPrintStockSelect') || {}).value || 'instock';
  
  const printUrl = `/print-menu.html?menu=${encodeURIComponent(menuVal)}&cat=${encodeURIComponent(catVal)}&stock=${encodeURIComponent(stockVal)}`;
  const win = window.open(printUrl, '_blank');
  if (win) {
    win.focus();
    win.addEventListener('load', () => {
      setTimeout(() => win.print(), 600);
    });
  }
}

// ================= BULK MENU & CATEGORY ASSIGNMENT CONTROLLER =================
let currentBulkMenuMode = 'categories';

function openBulkMenuAssignModal() {
  const modal = document.getElementById('bulkMenuAssignModal');
  if (!modal) return;

  const menus = getAvailableMenus();
  const activeId = getActiveMenuId();

  // Populate target menu select
  const menuSel = document.getElementById('bulkMenuTargetSelect');
  if (menuSel) {
    menuSel.innerHTML = menus.map(m => `
      <option value="${m.id}" ${m.id === activeId ? 'selected' : ''}>${m.name}</option>
    `).join('');
  }

  // Populate category filter in dishes mode
  const catFilter = document.getElementById('bulkMenuDishCategoryFilter');
  if (catFilter) {
    catFilter.innerHTML = '<option value="all">All Categories</option>' + (adminState.categories || []).map(c => `
      <option value="${c.id}">${c.name}</option>
    `).join('');
  }

  switchBulkMenuMode('categories');
  modal.classList.remove('hidden');
}

function closeBulkMenuAssignModal() {
  const modal = document.getElementById('bulkMenuAssignModal');
  if (modal) modal.classList.add('hidden');
}

function switchBulkMenuMode(mode) {
  currentBulkMenuMode = mode;
  const catPane = document.getElementById('bulkMenuMode-categories');
  const dishPane = document.getElementById('bulkMenuMode-dishes');
  const catBtn = document.getElementById('bulkMenuTabBtn-categories');
  const dishBtn = document.getElementById('bulkMenuTabBtn-dishes');

  if (mode === 'categories') {
    if (catPane) catPane.classList.remove('hidden');
    if (dishPane) dishPane.classList.add('hidden');
    if (catBtn) catBtn.className = 'px-3 py-1 rounded-lg text-xs font-bold transition bg-white text-[#0d2d24] shadow-xs cursor-pointer';
    if (dishBtn) dishBtn.className = 'px-3 py-1 rounded-lg text-xs font-semibold transition text-stone-600 hover:text-stone-900 cursor-pointer';
    renderBulkMenuCategoryList();
  } else {
    if (catPane) catPane.classList.add('hidden');
    if (dishPane) dishPane.classList.remove('hidden');
    if (catBtn) catBtn.className = 'px-3 py-1 rounded-lg text-xs font-semibold transition text-stone-600 hover:text-stone-900 cursor-pointer';
    if (dishBtn) dishBtn.className = 'px-3 py-1 rounded-lg text-xs font-bold transition bg-white text-[#0d2d24] shadow-xs cursor-pointer';
    renderBulkMenuDishList();
  }
}

function onBulkMenuTargetChange() {
  if (currentBulkMenuMode === 'categories') {
    renderBulkMenuCategoryList();
  } else {
    renderBulkMenuDishList();
  }
}

// Render Categories List with in-menu counts
function renderBulkMenuCategoryList() {
  const container = document.getElementById('bulkMenuCategoryListContainer');
  if (!container) return;

  const targetMenuId = (document.getElementById('bulkMenuTargetSelect') || {}).value || getActiveMenuId();
  const menus = getAvailableMenus();
  const targetMenu = menus.find(m => m.id === targetMenuId) || { name: 'Target Menu' };

  container.innerHTML = (adminState.categories || []).map(cat => {
    const catItems = (adminState.items || []).filter(i => i.categoryId === cat.id);
    const inMenuCount = catItems.filter(i => (i.menuIds || ['menu-regular']).includes(targetMenuId)).length;
    const isFull = catItems.length > 0 && inMenuCount === catItems.length;
    const isPartial = inMenuCount > 0 && inMenuCount < catItems.length;

    const badgeColor = isFull ? 'bg-emerald-100 text-emerald-800 border-emerald-300' :
                       isPartial ? 'bg-amber-100 text-amber-900 border-amber-300' :
                       'bg-stone-100 text-stone-600 border-stone-200';

    return `
      <label class="flex items-center gap-3 p-3 bg-white hover:bg-purple-50/40 rounded-2xl border border-stone-200 transition cursor-pointer">
        <input
          type="checkbox"
          class="bulk-menu-cat-cb w-4 h-4 rounded accent-purple-700 cursor-pointer"
          data-cat-id="${cat.id}"
          onchange="updateBulkMenuCatCountLabel()"
        />
        <div class="flex-1 min-w-0">
          <div class="font-bold text-stone-900 text-xs truncate">
            ${cat.icon || '📁'} ${cat.name}
          </div>
          <div class="flex items-center gap-1.5 mt-0.5">
            <span class="text-[10px] font-bold px-1.5 py-0.2 rounded-full border ${badgeColor}">
              ${inMenuCount}/${catItems.length} in ${targetMenu.badge || targetMenu.name}
            </span>
          </div>
        </div>
      </label>
    `;
  }).join('');

  updateBulkMenuCatCountLabel();
}

function updateBulkMenuCatCountLabel() {
  const checked = document.querySelectorAll('.bulk-menu-cat-cb:checked').length;
  const label = document.getElementById('bulkMenuCatSelectedCountLabel');
  if (label) label.textContent = `(${checked} selected)`;
}

function toggleSelectAllBulkMenuCategories(checked) {
  document.querySelectorAll('.bulk-menu-cat-cb').forEach(cb => cb.checked = checked);
  updateBulkMenuCatCountLabel();
}

// Execute Bulk Category Add/Remove
async function executeBulkCategoryMenuAction(action) {
  const targetMenuId = (document.getElementById('bulkMenuTargetSelect') || {}).value;
  if (!targetMenuId) return;

  const menus = getAvailableMenus();
  const targetMenu = menus.find(m => m.id === targetMenuId) || { name: 'Target Menu' };

  const checkedBoxes = Array.from(document.querySelectorAll('.bulk-menu-cat-cb:checked'));
  if (checkedBoxes.length === 0) {
    alert('Please select at least one category.');
    return;
  }

  const selectedCatIds = checkedBoxes.map(cb => cb.dataset.catId);
  let affectedDishesCount = 0;

  (adminState.items || []).forEach(dish => {
    if (selectedCatIds.includes(dish.categoryId)) {
      if (!dish.menuIds || !Array.isArray(dish.menuIds)) {
        dish.menuIds = ['menu-regular'];
      }
      if (action === 'add') {
        if (!dish.menuIds.includes(targetMenuId)) {
          dish.menuIds.push(targetMenuId);
          affectedDishesCount++;
        }
      } else if (action === 'remove') {
        if (dish.menuIds.includes(targetMenuId)) {
          dish.menuIds = dish.menuIds.filter(id => id !== targetMenuId);
          if (dish.menuIds.length === 0) dish.menuIds = ['menu-regular'];
          affectedDishesCount++;
        }
      }
    }
  });

  renderBulkMenuCategoryList();
  renderDishesTable();
  updateActiveMenuSwitcherUI();
  showAdminToast(`✓ ${affectedDishesCount} dishes in ${selectedCatIds.length} categories ${action === 'add' ? 'added to' : 'removed from'} ${targetMenu.name}!`, 'success');

  await pushStateToFirebase();
  publishDraftToFirebase();
}

// Render Dishes List for Dishes Tab
function renderBulkMenuDishList() {
  const container = document.getElementById('bulkMenuDishListContainer');
  if (!container) return;

  const targetMenuId = (document.getElementById('bulkMenuTargetSelect') || {}).value || getActiveMenuId();
  const catFilter = (document.getElementById('bulkMenuDishCategoryFilter') || {}).value || 'all';
  const currency = adminState.settings.currencySymbol || '₹';

  let filtered = adminState.items || [];
  if (catFilter !== 'all') {
    filtered = filtered.filter(i => i.categoryId === catFilter);
  }

  const searchInput = (document.getElementById('bulkMenuDishSearchInput') || {}).value || '';
  if (searchInput.trim()) {
    const q = searchInput.trim().toLowerCase();
    filtered = filtered.filter(i => i.name.toLowerCase().includes(q));
  }

  container.innerHTML = filtered.map(dish => {
    const inTarget = (dish.menuIds || ['menu-regular']).includes(targetMenuId);
    const catObj = (adminState.categories || []).find(c => c.id === dish.categoryId);

    return `
      <label class="flex items-center gap-2.5 p-2 hover:bg-purple-50/50 rounded-xl cursor-pointer transition">
        <input
          type="checkbox"
          class="bulk-menu-dish-cb w-4 h-4 rounded accent-purple-700 cursor-pointer"
          data-dish-id="${dish.id}"
          onchange="updateBulkMenuDishCountLabel()"
        />
        <div class="flex-1 min-w-0 flex items-center justify-between gap-2">
          <div class="truncate">
            <span class="font-bold text-stone-900 text-xs">${dish.name}</span>
            <span class="text-[10px] text-stone-500 ml-1 font-medium">(${catObj ? catObj.name : ''})</span>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <span class="text-xs font-bold text-emerald-800">${currency}${dish.price}</span>
            <span class="text-[10px] font-bold px-1.5 py-0.2 rounded-full border ${inTarget ? 'bg-emerald-50 text-emerald-800 border-emerald-300' : 'bg-stone-100 text-stone-500 border-stone-200'}">
              ${inTarget ? 'In Menu' : 'Not In Menu'}
            </span>
          </div>
        </div>
      </label>
    `;
  }).join('');

  updateBulkMenuDishCountLabel();
}

function filterBulkMenuDishListItems() {
  renderBulkMenuDishList();
}

function updateBulkMenuDishCountLabel() {
  const checked = document.querySelectorAll('.bulk-menu-dish-cb:checked').length;
  const label = document.getElementById('bulkMenuDishSelectedCountLabel');
  if (label) label.textContent = `${checked} dishes selected`;
}

function toggleSelectAllBulkMenuDishes(checked) {
  document.querySelectorAll('.bulk-menu-dish-cb').forEach(cb => cb.checked = checked);
  updateBulkMenuDishCountLabel();
}

// Execute Bulk Dishes Add/Remove
async function executeBulkDishesMenuAction(action) {
  const targetMenuId = (document.getElementById('bulkMenuTargetSelect') || {}).value;
  if (!targetMenuId) return;

  const menus = getAvailableMenus();
  const targetMenu = menus.find(m => m.id === targetMenuId) || { name: 'Target Menu' };

  const checkedBoxes = Array.from(document.querySelectorAll('.bulk-menu-dish-cb:checked'));
  if (checkedBoxes.length === 0) {
    alert('Please select at least one dish.');
    return;
  }

  const selectedDishIds = checkedBoxes.map(cb => cb.dataset.dishId);
  let count = 0;

  (adminState.items || []).forEach(dish => {
    if (selectedDishIds.includes(dish.id)) {
      if (!dish.menuIds || !Array.isArray(dish.menuIds)) {
        dish.menuIds = ['menu-regular'];
      }
      if (action === 'add') {
        if (!dish.menuIds.includes(targetMenuId)) {
          dish.menuIds.push(targetMenuId);
          count++;
        }
      } else if (action === 'remove') {
        if (dish.menuIds.includes(targetMenuId)) {
          dish.menuIds = dish.menuIds.filter(id => id !== targetMenuId);
          if (dish.menuIds.length === 0) dish.menuIds = ['menu-regular'];
          count++;
        }
      }
    }
  });

  renderBulkMenuDishList();
  renderDishesTable();
  updateActiveMenuSwitcherUI();
  showAdminToast(`✓ ${selectedDishIds.length} dishes ${action === 'add' ? 'added to' : 'removed from'} ${targetMenu.name}!`, 'success');

  await pushStateToFirebase();
  publishDraftToFirebase();
}

// ================= TABLE ROW SELECTION & FLOATING ACTION BAR =================
function toggleSelectAllTableDishes(checked) {
  document.querySelectorAll('.dish-row-cb').forEach(cb => cb.checked = checked);
  updateFloatingBulkBar();
}

function updateFloatingBulkBar() {
  const checked = document.querySelectorAll('.dish-row-cb:checked');
  const bar = document.getElementById('floatingBulkMenuBar');
  const countEl = document.getElementById('floatingSelectedCount');
  const menuSel = document.getElementById('floatingTargetMenuSelect');

  if (checked.length > 0) {
    if (bar) bar.classList.remove('hidden');
    if (countEl) countEl.textContent = checked.length;

    // Populate target menu select if needed
    if (menuSel && menuSel.children.length === 0) {
      const menus = getAvailableMenus();
      const activeId = getActiveMenuId();
      menuSel.innerHTML = menus.map(m => `
        <option value="${m.id}" ${m.id === activeId ? 'selected' : ''}>${m.name}</option>
      `).join('');
    }
  } else {
    if (bar) bar.classList.add('hidden');
    const selectAllCb = document.getElementById('selectAllDishesTableCb');
    if (selectAllCb) selectAllCb.checked = false;
  }
}

function deselectAllTableDishes() {
  document.querySelectorAll('.dish-row-cb').forEach(cb => cb.checked = false);
  const selectAllCb = document.getElementById('selectAllDishesTableCb');
  if (selectAllCb) selectAllCb.checked = false;
  const bar = document.getElementById('floatingBulkMenuBar');
  if (bar) bar.classList.add('hidden');
}

async function executeFloatingBulkMenuAction(action) {
  const menuSel = document.getElementById('floatingTargetMenuSelect');
  const targetMenuId = menuSel ? menuSel.value : getActiveMenuId();

  const menus = getAvailableMenus();
  const targetMenu = menus.find(m => m.id === targetMenuId) || { name: 'Target Menu' };

  const checked = Array.from(document.querySelectorAll('.dish-row-cb:checked'));
  if (checked.length === 0) return;

  const selectedIds = checked.map(cb => cb.dataset.dishId);
  let count = 0;

  (adminState.items || []).forEach(dish => {
    if (selectedIds.includes(dish.id)) {
      if (!dish.menuIds || !Array.isArray(dish.menuIds)) {
        dish.menuIds = ['menu-regular'];
      }
      if (action === 'add') {
        if (!dish.menuIds.includes(targetMenuId)) {
          dish.menuIds.push(targetMenuId);
          count++;
        }
      } else if (action === 'remove') {
        if (dish.menuIds.includes(targetMenuId)) {
          dish.menuIds = dish.menuIds.filter(id => id !== targetMenuId);
          if (dish.menuIds.length === 0) dish.menuIds = ['menu-regular'];
          count++;
        }
      }
    }
  });

  deselectAllTableDishes();
  renderDishesTable();
  updateActiveMenuSwitcherUI();
  showAdminToast(`✓ ${selectedIds.length} dishes ${action === 'add' ? 'added to' : 'removed from'} ${targetMenu.name}!`, 'success');

  await pushStateToFirebase();
  publishDraftToFirebase();
}
