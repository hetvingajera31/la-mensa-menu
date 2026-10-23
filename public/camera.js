// ==========================================================================
// LA MENSA • Dish Photo Studio (camera.js)
// Dedicated In-Stock Dish Camera Uploader - Matches Admin Dashboard Table Layout
// ==========================================================================

const DISH_PLACEHOLDER_IMG = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80';

function isDishImageEmpty(url) {
  const u = (url || '').trim();
  if (!u) return true;
  return u.indexOf('photo-1546069901-ba9599a7e63c') !== -1;
}

// Global Camera Page State
const cameraState = {
  settings: {},
  categories: [],
  items: [],
  activeCategory: 'all',
  photoStatusFilter: 'all', // 'all' | 'missing' | 'hasPhoto'
  searchQuery: '',
  activeCapturingDish: null,
  cameraStream: null,
  facingMode: 'environment', // Back camera by default
  isUploading: false
};

// Initialize on DOM Ready
document.addEventListener('DOMContentLoaded', () => {
  initMenuDataSource();
  setupSearchListeners();
});

// ==========================================================================
// 1. DATA SOURCE (Firebase Realtime Database with Local API Fallback)
// ==========================================================================
function initMenuDataSource() {
  const cfg = window.FIREBASE_CONFIG;
  const statusEl = document.getElementById('cloudStatusBadge');

  if (window.firebase && cfg && cfg.apiKey) {
    try {
      if (!firebase.apps.length) {
        firebase.initializeApp(cfg);
      }

      if (cfg.databaseURL && firebase.database) {
        const rtdbRef = firebase.database().ref('menu');

        rtdbRef.on('value', (snapshot) => {
          const data = snapshot.val();
          if (data && data.items && data.items.length) {
            cameraState.settings = data.settings || {};
            cameraState.categories = data.categories || [];
            cameraState.items = data.items || [];

            if (statusEl) {
              statusEl.innerHTML = '<span class="w-1.5 sm:w-2 h-1.5 sm:h-2 rounded-full bg-emerald-400 animate-pulse"></span><span class="hidden sm:inline">Cloud Synced (Live)</span><span class="sm:hidden">Live</span>';
            }

            populateCategoryDropdown();
            updateMetricsCards();
            renderDishesTable();
          } else {
            fetchLocalApiData();
          }
        }, (err) => {
          console.warn('Firebase RTDB read warning, falling back to API:', err);
          fetchLocalApiData();
        });
        return;
      }
    } catch (err) {
      console.warn('Firebase init warning:', err);
    }
  }

  fetchLocalApiData();
}

async function fetchLocalApiData() {
  try {
    const res = await fetch('/api/data');
    const json = await res.json();
    if (json.success && json.data) {
      cameraState.settings = json.data.settings || {};
      cameraState.categories = json.data.categories || [];
      cameraState.items = json.data.items || [];

      populateCategoryDropdown();
      updateMetricsCards();
      renderDishesTable();
    }
  } catch (e) {
    console.error('Failed to load menu data:', e);
  }
}

// ==========================================================================
// 2. STRICTLY IN-STOCK DISHES ONLY & METRICS CARDS
// ==========================================================================
function getInStockDishes() {
  // CRITICAL: Strictly show only in-stock items. Out-of-stock items are NEVER touched or altered.
  return (cameraState.items || []).filter(item => item.isAvailable !== false);
}

function updateMetricsCards() {
  const inStock = getInStockDishes();
  const missingCount = inStock.filter(item => isDishImageEmpty(item.image)).length;
  const completedCount = inStock.length - missingCount;
  const missingPct = inStock.length > 0 ? Math.round((missingCount / inStock.length) * 100) : 0;

  // Distinct in-stock categories count
  const inStockCatIds = new Set(inStock.map(i => i.categoryId));

  const totalEl = document.getElementById('statTotalInStock');
  const missingEl = document.getElementById('statMissingPhotos');
  const missingPctEl = document.getElementById('statMissingPct');
  const completedEl = document.getElementById('statCompletedPhotos');
  const catsEl = document.getElementById('statTotalCategories');

  if (totalEl) totalEl.textContent = inStock.length;
  if (missingEl) missingEl.textContent = missingCount;
  if (missingPctEl) missingPctEl.textContent = `${missingPct}% pending`;
  if (completedEl) completedEl.textContent = completedCount;
  if (catsEl) catsEl.textContent = inStockCatIds.size;

  // Filter button count indicators
  const filterAllCount = document.getElementById('filterAllCount');
  const filterMissingCount = document.getElementById('filterMissingCount');
  const filterHasPhotoCount = document.getElementById('filterHasPhotoCount');

  if (filterAllCount) filterAllCount.textContent = inStock.length;
  if (filterMissingCount) filterMissingCount.textContent = missingCount;
  if (filterHasPhotoCount) filterHasPhotoCount.textContent = completedCount;
}

function populateCategoryDropdown() {
  const select = document.getElementById('dishCategoryFilter');
  if (!select) return;

  const inStock = getInStockDishes();
  const currentVal = cameraState.activeCategory;

  let html = `<option value="all">All Categories (${inStock.length})</option>`;

  (cameraState.categories || []).forEach(cat => {
    const count = inStock.filter(i => i.categoryId === cat.id).length;
    if (count > 0) {
      html += `<option value="${cat.id}">${cat.icon || '🍽️'} ${cat.name} (${count})</option>`;
    }
  });

  select.innerHTML = html;
  select.value = currentVal;
}

// ==========================================================================
// 3. SEARCH & FILTER CONTROLS
// ==========================================================================
function setupSearchListeners() {
  const searchInput = document.getElementById('dishSearchInput');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      cameraState.searchQuery = e.target.value.trim().toLowerCase();
      renderDishesTable();
    });
  }
}

function handleCategoryFilterChange(catId) {
  cameraState.activeCategory = catId;
  renderDishesTable();
}

function setPhotoFilter(mode) {
  cameraState.photoStatusFilter = mode;

  const btnAll = document.getElementById('filterBtn-all');
  const btnMissing = document.getElementById('filterBtn-missing');
  const btnHasPhoto = document.getElementById('filterBtn-hasPhoto');

  // Reset classes
  if (btnAll) btnAll.className = 'px-2.5 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs flex items-center gap-1.5 shadow-xs transition cursor-pointer';
  if (btnMissing) btnMissing.className = 'px-2.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-300 font-bold text-xs flex items-center gap-1.5 shadow-xs transition cursor-pointer';
  if (btnHasPhoto) btnHasPhoto.className = 'px-2.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold text-xs flex items-center gap-1.5 shadow-xs transition cursor-pointer';

  // Highlight active
  if (mode === 'all' && btnAll) {
    btnAll.className = 'px-2.5 py-2 rounded-xl bg-[#0d2d24] text-[#ffdaa9] font-bold text-xs flex items-center gap-1.5 shadow-xs transition cursor-pointer';
  } else if (mode === 'missing' && btnMissing) {
    btnMissing.className = 'px-2.5 py-2 rounded-xl bg-rose-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition cursor-pointer';
  } else if (mode === 'hasPhoto' && btnHasPhoto) {
    btnHasPhoto.className = 'px-2.5 py-2 rounded-xl bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition cursor-pointer';
  }

  renderDishesTable();
}

function resetFilters() {
  cameraState.activeCategory = 'all';
  cameraState.photoStatusFilter = 'all';
  cameraState.searchQuery = '';

  const searchInput = document.getElementById('dishSearchInput');
  const catSelect = document.getElementById('dishCategoryFilter');

  if (searchInput) searchInput.value = '';
  if (catSelect) catSelect.value = 'all';

  setPhotoFilter('all');
  renderDishesTable();
}

// ==========================================================================
// 4. RENDER DISHES TABLE (Exact Match to Screenshot Media Layout)
// ==========================================================================
function renderDishesTable() {
  const tbody = document.getElementById('dishesTableBody');
  const emptyState = document.getElementById('dishesEmptyState');
  if (!tbody) return;

  // 1. Strictly in-stock items
  let filtered = getInStockDishes();

  // 2. Category filter
  if (cameraState.activeCategory !== 'all') {
    filtered = filtered.filter(i => i.categoryId === cameraState.activeCategory);
  }

  // 3. Photo status filter
  if (cameraState.photoStatusFilter === 'missing') {
    filtered = filtered.filter(i => isDishImageEmpty(i.image));
  } else if (cameraState.photoStatusFilter === 'hasPhoto') {
    filtered = filtered.filter(i => !isDishImageEmpty(i.image));
  }

  // 4. Search query
  if (cameraState.searchQuery) {
    filtered = filtered.filter(i => (i.name || '').toLowerCase().includes(cameraState.searchQuery));
  }

  if (filtered.length === 0) {
    tbody.innerHTML = '';
    if (emptyState) emptyState.classList.remove('hidden');
    return;
  }

  if (emptyState) emptyState.classList.add('hidden');

  const currency = cameraState.settings.currencySymbol || '₹';

  tbody.innerHTML = filtered.map(item => {
    const hasPhoto = !isDishImageEmpty(item.image);
    const cat = (cameraState.categories || []).find(c => c.id === item.categoryId);
    const catName = cat ? cat.name : 'General';

    return `
      <tr class="hover:bg-[#fbfaf6] transition border-b border-[#f0eee6]" id="dish-row-${item.id}">
        
        <!-- 1. Dish Name & Info -->
        <td class="py-3.5 px-4 sm:px-6">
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

        <!-- 2. Photo Thumbnail -->
        <td class="py-3.5 px-4 text-center whitespace-nowrap">
          ${hasPhoto ? `
            <div class="w-12 h-12 rounded-xl overflow-hidden border border-[#e6e2d6] mx-auto shadow-2xs group relative cursor-pointer" onclick="openDishCamera('${item.id}')" title="Click to change photo">
              <img src="${item.image}" alt="${item.name}" class="w-full h-full object-cover group-hover:scale-105 transition-transform" />
              <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-xs transition-opacity">
                <i class="fa-solid fa-camera"></i>
              </div>
            </div>
          ` : `
            <div class="w-12 h-12 rounded-xl border border-dashed border-rose-300 bg-rose-50/70 flex flex-col items-center justify-center text-rose-500 mx-auto text-xs cursor-pointer hover:bg-rose-100 transition shadow-2xs" onclick="openDishCamera('${item.id}')" title="Take live photo">
              <i class="fa-solid fa-camera text-sm"></i>
              <span class="text-[8px] font-bold text-rose-700 mt-0.5">Missing</span>
            </div>
          `}
        </td>

        <!-- 3. Category Badge (Matches Screenshot Pill) -->
        <td class="py-3.5 px-4 whitespace-nowrap">
          <span class="px-2.5 py-1 rounded-full bg-[#f7f5ef] border border-[#e6e2d6] text-[11px] font-semibold text-stone-700 inline-block">
            ${catName}
          </span>
        </td>

        <!-- 4. Price -->
        <td class="py-3.5 px-4 whitespace-nowrap">
          <div class="font-extrabold text-[#0d2d24] text-sm font-sans">
            ${currency}${item.price}
          </div>
        </td>

        <!-- 5. Photo Status (Pill Badge) -->
        <td class="py-3.5 px-4 text-center whitespace-nowrap">
          ${hasPhoto ? `
            <span class="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-300 shadow-2xs inline-flex items-center gap-1.5">
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>Live Photo</span>
            </span>
          ` : `
            <span class="px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-300 shadow-2xs inline-flex items-center gap-1.5 animate-pulse">
              <span class="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
              <span>Need Photo</span>
            </span>
          `}
        </td>

        <!-- 6. Camera Actions (High Visibility Direct Buttons) -->
        <td class="py-3.5 px-4 text-right whitespace-nowrap">
          <div class="flex items-center justify-end gap-1.5">
            <button
              type="button"
              onclick="openDishCamera('${item.id}')"
              title="${hasPhoto ? 'Retake live photo' : 'Click photo for this dish'}"
              class="px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition shadow-xs cursor-pointer transform active:scale-95 ${
                hasPhoto
                  ? 'bg-[#0d2d24] hover:bg-[#153f33] text-[#ffdaa9]'
                  : 'bg-gradient-to-r from-amber-500 via-[#dfb15b] to-amber-600 hover:brightness-105 text-[#09221b]'
              }"
            >
              <i class="fa-solid fa-camera text-xs"></i>
              <span>${hasPhoto ? 'Retake' : 'Take Photo'}</span>
            </button>

            <button
              type="button"
              onclick="triggerGalleryPick('${item.id}')"
              title="Pick photo from gallery"
              class="w-8 h-8 rounded-xl bg-[#f7f5ef] hover:bg-stone-200 text-stone-700 flex items-center justify-center transition border border-[#e6e2d6] cursor-pointer shadow-2xs"
            >
              <i class="fa-solid fa-image text-xs"></i>
            </button>
          </div>
        </td>

      </tr>
    `;
  }).join('');
}

// ==========================================================================
// 5. CAMERA OPEN & LIVE VIEW FINDER
// ==========================================================================
async function openDishCamera(itemId) {
  const item = cameraState.items.find(i => i.id === itemId);
  if (!item) return;

  cameraState.activeCapturingDish = item;

  const modal = document.getElementById('liveCameraModal');
  const modalDishName = document.getElementById('cameraModalDishName');
  const video = document.getElementById('cameraVideo');
  const canvas = document.getElementById('cameraCapturedCanvas');
  const liveControls = document.getElementById('cameraLiveControls');
  const reviewControls = document.getElementById('cameraReviewControls');
  const framingGrid = document.getElementById('cameraFramingGrid');

  if (modalDishName) modalDishName.textContent = item.name;

  if (video) video.classList.remove('hidden');
  if (canvas) canvas.classList.add('hidden');
  if (framingGrid) framingGrid.classList.remove('hidden');
  if (liveControls) liveControls.classList.remove('hidden');
  if (reviewControls) reviewControls.classList.add('hidden');

  // Try opening stream
  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    try {
      if (modal) modal.classList.remove('hidden');
      await startCameraStream();
      return;
    } catch (err) {
      console.warn('WebRTC camera error, falling back to native shutter input:', err);
      if (modal) modal.classList.add('hidden');
    }
  }

  // Fallback directly to native device camera shutter
  triggerNativeFileInput(itemId);
}

async function startCameraStream() {
  const video = document.getElementById('cameraVideo');
  if (!video) return;

  stopCameraStream();

  const constraints = {
    video: {
      facingMode: { ideal: cameraState.facingMode },
      width: { ideal: 1920 },
      height: { ideal: 1080 }
    },
    audio: false
  };

  const stream = await navigator.mediaDevices.getUserMedia(constraints);
  cameraState.cameraStream = stream;
  video.srcObject = stream;
  await video.play();
}

function stopCameraStream() {
  if (cameraState.cameraStream) {
    cameraState.cameraStream.getTracks().forEach(track => track.stop());
    cameraState.cameraStream = null;
  }
  const video = document.getElementById('cameraVideo');
  if (video) video.srcObject = null;
}

function toggleCameraFacing() {
  cameraState.facingMode = cameraState.facingMode === 'environment' ? 'user' : 'environment';
  startCameraStream().catch(err => {
    showToast('Could not flip camera: ' + err.message, 'warning');
  });
}

function closeLiveCameraModal() {
  stopCameraStream();
  const modal = document.getElementById('liveCameraModal');
  if (modal) modal.classList.add('hidden');
  cameraState.activeCapturingDish = null;
}

function captureFrameSnapshot() {
  const video = document.getElementById('cameraVideo');
  const canvas = document.getElementById('cameraCapturedCanvas');
  const liveControls = document.getElementById('cameraLiveControls');
  const reviewControls = document.getElementById('cameraReviewControls');
  const framingGrid = document.getElementById('cameraFramingGrid');

  if (!video || !canvas) return;

  const width = video.videoWidth || 1280;
  const height = video.videoHeight || 720;

  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  ctx.drawImage(video, 0, 0, width, height);

  video.classList.add('hidden');
  canvas.classList.remove('hidden');
  if (framingGrid) framingGrid.classList.add('hidden');

  if (liveControls) liveControls.classList.add('hidden');
  if (reviewControls) reviewControls.classList.remove('hidden');

  try {
    confetti({ particleCount: 15, spread: 40, origin: { y: 0.8 } });
  } catch (e) {}
}

function retakeFrameSnapshot() {
  const video = document.getElementById('cameraVideo');
  const canvas = document.getElementById('cameraCapturedCanvas');
  const liveControls = document.getElementById('cameraLiveControls');
  const reviewControls = document.getElementById('cameraReviewControls');
  const framingGrid = document.getElementById('cameraFramingGrid');

  if (video) video.classList.remove('hidden');
  if (canvas) canvas.classList.add('hidden');
  if (framingGrid) framingGrid.classList.remove('hidden');

  if (liveControls) liveControls.classList.remove('hidden');
  if (reviewControls) reviewControls.classList.add('hidden');
}

// ==========================================================================
// 6. NATIVE DEVICE CAMERA & GALLERY INPUTS
// ==========================================================================
function triggerNativeFileInput(itemId) {
  if (itemId) {
    const item = cameraState.items.find(i => i.id === itemId);
    if (item) cameraState.activeCapturingDish = item;
  }
  closeLiveCameraModal();
  const input = document.getElementById('nativeCameraInput');
  if (input) {
    input.value = '';
    input.click();
  }
}

function triggerGalleryPick(itemId) {
  const item = cameraState.items.find(i => i.id === itemId);
  if (item) cameraState.activeCapturingDish = item;

  const input = document.getElementById('nativeGalleryInput');
  if (input) {
    input.value = '';
    input.click();
  }
}

async function handleNativePhotoSelected(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;

  if (!cameraState.activeCapturingDish) {
    showToast('Please select a dish first', 'warning');
    return;
  }

  await processAndUploadImageBlob(file, cameraState.activeCapturingDish);
}

async function confirmAndUploadPhoto() {
  const canvas = document.getElementById('cameraCapturedCanvas');
  const dish = cameraState.activeCapturingDish;

  if (!canvas || !dish) {
    showToast('No photo captured', 'error');
    return;
  }

  const confirmBtn = document.getElementById('confirmPhotoBtn');
  if (confirmBtn) {
    confirmBtn.disabled = true;
    confirmBtn.innerHTML = '<i class="fa-solid fa-spinner animate-spin"></i><span>Compressing & Uploading...</span>';
  }

  canvas.toBlob(async (blob) => {
    if (!blob) {
      showToast('Canvas capture error', 'error');
      if (confirmBtn) confirmBtn.disabled = false;
      return;
    }

    await processAndUploadImageBlob(blob, dish);
    closeLiveCameraModal();

    if (confirmBtn) {
      confirmBtn.disabled = false;
      confirmBtn.innerHTML = '<i class="fa-solid fa-cloud-arrow-up text-sm"></i><span>Upload to ImgBB & Save</span>';
    }
  }, 'image/jpeg', 0.88);
}

// ==========================================================================
// 7. CLIENT-SIDE COMPRESSION & DIRECT IMGBB UPLOAD
// ==========================================================================
async function compressImageToJpeg(fileOrBlob, maxDimension = 1080, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(fileOrBlob);

    img.onload = () => {
      URL.revokeObjectURL(url);
      let width = img.width;
      let height = img.height;

      if (width > maxDimension || height > maxDimension) {
        if (width > height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob((compressedBlob) => {
        if (compressedBlob) resolve(compressedBlob);
        else reject(new Error('Canvas compression failed'));
      }, 'image/jpeg', quality);
    };

    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };

    img.src = url;
  });
}

async function processAndUploadImageBlob(rawFileOrBlob, dish) {
  if (cameraState.isUploading) return;
  cameraState.isUploading = true;

  showToast(`Uploading photo for "${dish.name}" to ImgBB...`, 'info');

  try {
    // 1. Client-side smart compress: converts raw 10MB mobile file into crisp ~180KB JPEG
    const compressedBlob = await compressImageToJpeg(rawFileOrBlob, 1080, 0.85);

    // 2. Direct client-to-ImgBB upload (0 bytes through Vercel server, 100% free limit safe!)
    const key = window.IMGBB_API_KEY || '1c4e7f2fb1d5bcd0570a5894a27546db';
    const formData = new FormData();
    formData.append('image', compressedBlob, `dish-${dish.id}-${Date.now()}.jpg`);

    const res = await fetch(`https://api.imgbb.com/1/upload?key=${key}`, {
      method: 'POST',
      body: formData
    });

    const data = await res.json();
    if (!data.success) {
      throw new Error(data.error ? data.error.message : 'ImgBB upload rejected');
    }

    const uploadedUrl = data.data.display_url || data.data.url;

    // 3. Save ONLY the image field in Firebase and Local API (STRICT SAFETY: Leaves stock & all other fields 100% intact!)
    await saveDishImageUpdate(dish.id, uploadedUrl);

    // 4. Update memory state
    dish.image = uploadedUrl;
    renderDishesTable();
    updateMetricsCards();

    showToast(`✓ Photo for "${dish.name}" published live!`, 'success');

    try {
      confetti({ particleCount: 50, spread: 70, origin: { y: 0.7 } });
    } catch (e) {}

  } catch (err) {
    console.error('Photo upload error:', err);
    showToast('Upload failed: ' + err.message, 'error');
  } finally {
    cameraState.isUploading = false;
  }
}

// Update ONLY the image field in Firebase and Server (never touches stock, price, or any other field)
async function saveDishImageUpdate(itemId, imageUrl) {
  // 1. Update Firebase Realtime Database
  if (window.firebase && firebase.apps.length && firebase.database) {
    try {
      const rtdb = firebase.database().ref('menu');
      const snap = await rtdb.once('value');
      const val = snap.val();

      if (val && Array.isArray(val.items)) {
        const itemIdx = val.items.findIndex(i => i.id === itemId);
        if (itemIdx !== -1) {
          // Strictly update ONLY the image property at this index
          await rtdb.child(`items/${itemIdx}/image`).set(imageUrl);
          await rtdb.child('updatedAt').set(new Date().toISOString());
        }
      }
    } catch (firebaseErr) {
      console.warn('Firebase RTDB update warning (falling back to server API):', firebaseErr);
    }
  }

  // 2. Update local db.json via Server API PATCH
  try {
    await fetch(`/api/items/${itemId}/image`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: imageUrl })
    });
  } catch (apiErr) {
    console.warn('Server API image update warning:', apiErr);
  }
}

// ==========================================================================
// 8. TOAST NOTIFICATIONS
// ==========================================================================
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  const bg = type === 'success' ? 'bg-[#0d2d24] text-[#ffdaa9] border border-[#dfb15b]' :
             type === 'error' ? 'bg-rose-900 text-white border border-rose-700' :
             type === 'warning' ? 'bg-amber-800 text-white border border-amber-600' :
             'bg-[#09221b] text-white border border-white/20';

  const icon = type === 'success' ? 'fa-circle-check text-emerald-400' :
               type === 'error' ? 'fa-triangle-exclamation text-rose-300' :
               type === 'warning' ? 'fa-circle-exclamation text-amber-300' :
               'fa-circle-info text-[#dfb15b]';

  toast.className = `${bg} px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-xs font-bold pointer-events-auto transition-all transform duration-300 translate-y-4 opacity-0 max-w-sm`;
  toast.innerHTML = `<i class="fa-solid ${icon} text-sm"></i><span>${message}</span>`;

  container.appendChild(toast);

  requestAnimationFrame(() => {
    toast.classList.remove('translate-y-4', 'opacity-0');
  });

  setTimeout(() => {
    toast.classList.add('translate-y-4', 'opacity-0');
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}
