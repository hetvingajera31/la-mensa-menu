// ==========================================================================
// LA MENSA • Dish Photo Studio (camera.js)
// Dedicated live camera photo capture for In-Stock dishes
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
              statusEl.innerHTML = '<span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span><span>Live Cloud</span>';
            }

            renderCategoryPills();
            renderDishesGrid();
            updateMetricBadges();
            hideSkeleton();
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

      renderCategoryPills();
      renderDishesGrid();
      updateMetricBadges();
      hideSkeleton();
    }
  } catch (e) {
    console.error('Failed to load menu data:', e);
  }
}

function hideSkeleton() {
  const skeleton = document.getElementById('loadingSkeleton');
  if (skeleton) skeleton.classList.add('hidden');
}

// ==========================================================================
// 2. FILTERS & METRICS (STRICTLY IN-STOCK ITEMS ONLY)
// ==========================================================================
function getInStockDishes() {
  // CRITICAL: Strictly show only in-stock items. Never modify out-of-stock items.
  return (cameraState.items || []).filter(item => item.isAvailable !== false);
}

function updateMetricBadges() {
  const inStock = getInStockDishes();
  const missingCount = inStock.filter(item => isDishImageEmpty(item.image)).length;
  const hasPhotoCount = inStock.length - missingCount;

  const totalEl = document.getElementById('inStockBadgeCount');
  const missingEl = document.getElementById('missingPhotoCount');
  const hasPhotoEl = document.getElementById('hasPhotoCount');

  if (totalEl) totalEl.textContent = `${inStock.length} In-Stock Dishes`;
  if (missingEl) missingEl.textContent = missingCount;
  if (hasPhotoEl) hasPhotoEl.textContent = hasPhotoCount;
}

function setPhotoStatusFilter(filter) {
  cameraState.photoStatusFilter = filter;

  // Toggle button styles
  const allBtn = document.getElementById('statusFilterAll');
  const missingBtn = document.getElementById('statusFilterMissing');
  const hasPhotoBtn = document.getElementById('statusFilterHasPhoto');

  const activeClass = 'bg-[#0d2d24] text-[#ffdaa9] shadow-xs';
  const inactiveClass = 'text-stone-600 hover:bg-white';

  [allBtn, missingBtn, hasPhotoBtn].forEach(b => {
    if (b) {
      b.className = `px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap flex items-center gap-1 ${inactiveClass}`;
    }
  });

  if (filter === 'all' && allBtn) allBtn.className = `px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${activeClass}`;
  if (filter === 'missing' && missingBtn) missingBtn.className = `px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${activeClass}`;
  if (filter === 'hasPhoto' && hasPhotoBtn) hasPhotoBtn.className = `px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${activeClass}`;

  renderDishesGrid();
}

function setCategoryFilter(catId) {
  cameraState.activeCategory = catId;
  renderCategoryPills();
  renderDishesGrid();
}

function setupSearchListeners() {
  const searchInput = document.getElementById('dishSearchInput');
  const clearBtn = document.getElementById('clearSearchBtn');

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      cameraState.searchQuery = e.target.value.trim().toLowerCase();
      if (clearBtn) {
        if (cameraState.searchQuery) clearBtn.classList.remove('hidden');
        else clearBtn.classList.add('hidden');
      }
      renderDishesGrid();
    });
  }
}

function clearSearch() {
  const searchInput = document.getElementById('dishSearchInput');
  const clearBtn = document.getElementById('clearSearchBtn');
  if (searchInput) searchInput.value = '';
  if (clearBtn) clearBtn.classList.add('hidden');
  cameraState.searchQuery = '';
  renderDishesGrid();
}

function resetAllFilters() {
  cameraState.activeCategory = 'all';
  cameraState.photoStatusFilter = 'all';
  clearSearch();
  setPhotoStatusFilter('all');
  renderCategoryPills();
  renderDishesGrid();
}

// ==========================================================================
// 3. RENDER CATEGORY PILLS
// ==========================================================================
function renderCategoryPills() {
  const container = document.getElementById('categoryPillsContainer');
  if (!container) return;

  const inStock = getInStockDishes();
  const allCount = inStock.length;

  let html = `
    <button
      onclick="setCategoryFilter('all')"
      class="px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
        cameraState.activeCategory === 'all'
          ? 'bg-[#0d2d24] text-[#ffdaa9] shadow-xs border border-[#dfb15b]/40'
          : 'bg-[#faf9f5] text-stone-700 hover:bg-stone-100 border border-[#e6e2d6]'
      }"
    >
      <span>🍽️ All Categories</span>
      <span class="opacity-75 text-[10px] font-mono">(${allCount})</span>
    </button>
  `;

  (cameraState.categories || []).forEach(cat => {
    const catCount = inStock.filter(i => i.categoryId === cat.id).length;
    const isSelected = cameraState.activeCategory === cat.id;

    html += `
      <button
        onclick="setCategoryFilter('${cat.id}')"
        class="px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
          isSelected
            ? 'bg-[#0d2d24] text-[#ffdaa9] shadow-xs border border-[#dfb15b]/40'
            : 'bg-[#faf9f5] text-stone-700 hover:bg-stone-100 border border-[#e6e2d6]'
        }"
      >
        <span>${cat.icon || '🍽️'}</span>
        <span>${cat.name}</span>
        <span class="opacity-75 text-[10px] font-mono">(${catCount})</span>
      </button>
    `;
  });

  container.innerHTML = html;
}

// ==========================================================================
// 4. RENDER IN-STOCK DISHES GRID
// ==========================================================================
function renderDishesGrid() {
  const grid = document.getElementById('dishesGrid');
  const emptyState = document.getElementById('emptyDishesState');
  const filterInfoBar = document.getElementById('filterInfoBar');
  const filterInfoText = document.getElementById('filterInfoText');

  if (!grid) return;

  // 1. Filter: strictly in-stock items only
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

  // Filter info indicator bar
  const isFiltered = cameraState.activeCategory !== 'all' || cameraState.photoStatusFilter !== 'all' || cameraState.searchQuery;
  if (filterInfoBar && filterInfoText) {
    if (isFiltered) {
      filterInfoBar.classList.remove('hidden');
      filterInfoText.textContent = `Showing ${filtered.length} in-stock dishes matching your filters.`;
    } else {
      filterInfoBar.classList.add('hidden');
    }
  }

  // Handle empty state
  if (filtered.length === 0) {
    grid.innerHTML = '';
    if (emptyState) emptyState.classList.remove('hidden');
    return;
  }

  if (emptyState) emptyState.classList.add('hidden');

  const currency = cameraState.settings.currencySymbol || '₹';

  grid.innerHTML = filtered.map(item => {
    const hasPhoto = !isDishImageEmpty(item.image);
    const cat = (cameraState.categories || []).find(c => c.id === item.categoryId);
    const catName = cat ? cat.name : 'General';
    const catIcon = cat ? (cat.icon || '🍽️') : '🍽️';

    return `
      <div
        id="dish-card-${item.id}"
        class="bg-white rounded-3xl p-4 border transition-all shadow-xs hover:shadow-md flex flex-col justify-between space-y-3.5 ${
          hasPhoto ? 'border-[#e6e2d6]' : 'border-rose-200 bg-rose-50/15 ring-1 ring-rose-200/60'
        }"
      >
        <!-- Top Half: Dish Image Box -->
        <div class="relative w-full aspect-[4/3] rounded-2xl overflow-hidden bg-stone-100 border border-[#e6e2d6] group">
          ${hasPhoto ? `
            <img
              src="${item.image}"
              alt="${item.name}"
              loading="lazy"
              class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <span class="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-emerald-950/80 text-emerald-300 border border-emerald-400/30 text-[10px] font-bold backdrop-blur-xs flex items-center gap-1 shadow-sm">
              <i class="fa-solid fa-check text-[9px]"></i>
              <span>Live Photo</span>
            </span>
          ` : `
            <div class="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gradient-to-b from-[#faf9f5] to-rose-50/40 border-2 border-dashed border-rose-300/80 rounded-2xl">
              <div class="w-11 h-11 rounded-2xl bg-rose-100/80 text-rose-600 flex items-center justify-center text-lg mb-1.5 shadow-2xs">
                <i class="fa-solid fa-camera"></i>
              </div>
              <span class="text-xs font-bold text-rose-700">No Photo Yet</span>
              <span class="text-[10px] text-stone-500 mt-0.5">Tap below to capture live dish photo</span>
            </div>
          `}

          <!-- Quick In-Stock Tag -->
          <span class="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-[#0d2d24]/85 text-[#ffdaa9] border border-[#dfb15b]/30 text-[9px] font-bold backdrop-blur-xs shadow-xs">
            In-Stock
          </span>
        </div>

        <!-- Middle: Dish Details -->
        <div class="space-y-1.5 min-w-0">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0 flex-1">
              <h3 class="font-serif font-bold text-sm sm:text-base text-[#0d2d24] leading-snug break-words">
                ${item.name}
              </h3>
              <div class="flex items-center gap-1.5 mt-1 flex-wrap">
                <span class="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-[#f7f5ef] text-stone-700 border border-[#e6e2d6]">
                  <span>${catIcon}</span>
                  <span class="truncate max-w-[120px]">${catName}</span>
                </span>
                ${item.isVeg ? `
                  <span class="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                    Pure Veg
                  </span>
                ` : ''}
              </div>
            </div>

            <!-- Price -->
            <div class="text-right shrink-0">
              <span class="font-serif font-black text-sm sm:text-base text-[#0d2d24]">
                ${currency}${item.price}
              </span>
            </div>
          </div>
        </div>

        <!-- Bottom: Primary Camera Capture Button -->
        <div class="pt-2 border-t border-[#f0eee6] flex items-center gap-2">
          
          <!-- Big Shutter Trigger Button -->
          <button
            type="button"
            onclick="openDishCamera('${item.id}')"
            class="flex-1 py-2.5 px-3 rounded-xl font-extrabold text-xs flex items-center justify-center gap-2 transition shadow-sm cursor-pointer transform active:scale-98 ${
              hasPhoto
                ? 'bg-[#0d2d24] hover:bg-[#153f33] text-[#ffdaa9]'
                : 'bg-gradient-to-r from-amber-500 via-[#dfb15b] to-amber-600 hover:brightness-105 text-[#09221b]'
            }"
          >
            <i class="fa-solid fa-camera text-xs"></i>
            <span>${hasPhoto ? 'Retake Photo' : 'Click Dish Photo'}</span>
          </button>

          <!-- Gallery Option Button -->
          <button
            type="button"
            onclick="triggerGalleryPick('${item.id}')"
            title="Upload photo from phone gallery"
            class="w-10 h-10 rounded-xl bg-[#f7f5ef] hover:bg-stone-200 text-stone-700 flex items-center justify-center border border-[#e6e2d6] transition cursor-pointer shrink-0 shadow-2xs"
          >
            <i class="fa-solid fa-image text-xs"></i>
          </button>

        </div>

      </div>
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

  // On Mobile, if getUserMedia is restricted or user prefers native,
  // we check if browser supports mediaDevices.
  const modal = document.getElementById('liveCameraModal');
  const modalDishName = document.getElementById('cameraModalDishName');
  const video = document.getElementById('cameraVideo');
  const canvas = document.getElementById('cameraCapturedCanvas');
  const liveControls = document.getElementById('cameraLiveControls');
  const reviewControls = document.getElementById('cameraReviewControls');
  const framingGrid = document.getElementById('cameraFramingGrid');

  if (modalDishName) modalDishName.textContent = item.name;

  // Reset to live mode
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
      console.warn('Live WebRTC camera failed, falling back to native shutter input:', err);
      if (modal) modal.classList.add('hidden');
    }
  }

  // Fallback directly to native device camera shutter
  triggerNativeFileInput(itemId);
}

async function startCameraStream() {
  const video = document.getElementById('cameraVideo');
  if (!video) return;

  // Stop any existing stream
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
    showToast('Could not switch camera facing: ' + err.message, 'warning');
  });
}

function closeLiveCameraModal() {
  stopCameraStream();
  const modal = document.getElementById('liveCameraModal');
  if (modal) modal.classList.add('hidden');
  cameraState.activeCapturingDish = null;
}

// Capture current video frame snapshot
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

  // Switch display from video to frozen canvas
  video.classList.add('hidden');
  canvas.classList.remove('hidden');
  if (framingGrid) framingGrid.classList.add('hidden');

  if (liveControls) liveControls.classList.add('hidden');
  if (reviewControls) reviewControls.classList.remove('hidden');

  // Trigger sound / flash visual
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
// 6. NATIVE DEVICE CAMERA & GALLERY PICK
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
    showToast('Please select a dish to update its photo', 'warning');
    return;
  }

  await processAndUploadImageBlob(file, cameraState.activeCapturingDish);
}

// Confirm captured canvas frame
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
      confirmBtn.innerHTML = '<i class="fa-solid fa-cloud-arrow-up text-sm"></i><span>Upload & Save to Menu</span>';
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
    renderDishesGrid();
    updateMetricBadges();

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

// Update ONLY the image field in Firebase and Server (never touches stock, price, etc.)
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
// 8. TOAST NOTIFICATION UTILITY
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
