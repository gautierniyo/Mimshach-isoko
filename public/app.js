/* Mimshach Isoko — logique de l'application
   Une seule page, JavaScript simple, sans étape de build.
   Toute l'interface est en français simple.
   L'API est appelée sur la même origine, préfixe /api. */

'use strict';

/* ---------- Constantes ---------- */

// Les 6 catégories de la marketplace.
const CATEGORIES = [
  'Location de maisons',
  'Maisons à vendre',
  'Parcelles à vendre',
  'Électroménager',
  'Habits',
  'Autres'
];

// Icône et couleur de chaque catégorie (pastilles de l'accueil et des cartes).
const CATEGORY_META = {
  'Location de maisons': { icon: '🏠', cls: 'cat-location' },
  'Maisons à vendre': { icon: '🏡', cls: 'cat-maisons' },
  'Parcelles à vendre': { icon: '🌍', cls: 'cat-parcelles' },
  'Électroménager': { icon: '🧊', cls: 'cat-electro' },
  'Habits': { icon: '👕', cls: 'cat-habits' },
  'Autres': { icon: '🛍️', cls: 'cat-autres' }
};

function categoryMeta(cat) {
  return CATEGORY_META[cat] || { icon: '🛍️', cls: 'cat-autres' };
}

// « Publié il y a X » en français simple, à partir d'une date ISO.
function timeAgoFr(iso) {
  if (!iso) return '';
  const then = new Date(iso).getTime();
  if (isNaN(then)) return '';
  const diff = Date.now() - then;
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'Publié à l\u2019instant';
  if (minutes < 60) return 'Publié il y a ' + minutes + ' minute' + (minutes > 1 ? 's' : '');
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return 'Publié il y a ' + hours + ' heure' + (hours > 1 ? 's' : '');
  const days = Math.floor(hours / 24);
  if (days < 30) return 'Publié il y a ' + days + ' jour' + (days > 1 ? 's' : '');
  const months = Math.floor(days / 30);
  return 'Publié il y a ' + months + ' mois';
}

// Clé du token d'authentification dans localStorage.
const TOKEN_KEY = 'mimshach_token';
// Taille maximale d'une photo avant envoi : 5 Mo.
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
// Largeur maximale d'une photo après redimensionnement.
const MAX_PHOTO_WIDTH = 1200;
// Photos par annonce et articles de boutique par annonce.
const MAX_PHOTOS = 20;
const MAX_ITEMS = 20;

/* ---------- État ---------- */

const state = {
  user: null,               // { id, name, phone, is_admin } ou null
  token: localStorage.getItem(TOKEN_KEY) || null,
  mustChangePassword: false,
  settings: null,           // { listing_fee_fbu, listing_duration_days, platform_phone }
  currentView: 'home',
  detailListingId: null,
  pendingDeclareId: null    // annonce pour laquelle ouvrir le formulaire de paiement
};

// Photos choisies dans le formulaire de vente (tableau de { mime, data }).
let sellPhotos = [];
// Articles de boutique en cours de saisie : { row, nameInput, priceInput, photo }.
let sellItems = [];
// Capture d'écran choisie dans un formulaire de déclaration de paiement.
let declareScreenshot = null;

/* ---------- Petits utilitaires ---------- */

// Échappe le HTML pour afficher du texte saisi par les utilisateurs sans danger.
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

// Normalise un numéro de téléphone côté client : enlève espaces, tirets,
// parenthèses et le préfixe +257. Le résultat est le numéro à 8 chiffres.
function normalizePhone(phone) {
  let d = String(phone || '').replace(/[\s\-()]/g, '');
  if (d.charAt(0) === '+') d = d.slice(1);
  if (d.indexOf('257') === 0 && d.length === 11) d = d.slice(3);
  return d;
}

// Affiche un numéro à 8 chiffres au format « 67 304 753 » (2-3-3).
function formatPhoneDisplay(phone) {
  const d = normalizePhone(phone);
  if (d.length === 8) return d.slice(0, 2) + ' ' + d.slice(2, 5) + ' ' + d.slice(5);
  return String(phone || '');
}

// Numéro international (sans +) pour WhatsApp : 8 chiffres -> préfixe 257.
function phoneForWhatsApp(phone) {
  const d = normalizePhone(phone);
  if (d.length === 8) return '257' + d;
  return d;
}

// Formate un prix : groupes de 3 chiffres séparés par des espaces, ex. 60 000 000 FBu.
function formatPrice(price) {
  const n = Number(price);
  if (!isFinite(n)) return String(price || '');
  return String(Math.trunc(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' FBu';
}

// Construit l'URL data: d'une photo renvoyée par l'API ({ mime, data } base64).
function photoSrc(photo) {
  return 'data:' + photo.mime + ';base64,' + photo.data;
}

/* ---------- Appels API ---------- */

// Appel générique. Lance une Error avec le message français renvoyé par l'API.
async function api(path, options) {
  options = options || {};
  const headers = { 'Content-Type': 'application/json' };
  if (state.token) headers['Authorization'] = 'Bearer ' + state.token;
  let res;
  try {
    res = await fetch(path, {
      method: options.method || 'GET',
      headers: headers,
      body: options.body ? JSON.stringify(options.body) : undefined
    });
  } catch (e) {
    throw new Error('Pas de connexion au serveur. Vérifie ta connexion et réessaie.');
  }
  let data = {};
  try { data = await res.json(); } catch (e) { /* réponse vide ou invalide */ }
  if (!data.ok) {
    throw new Error(data.error || 'Une erreur est arrivée. Réessayez.');
  }
  return data;
}

function setToken(token) {
  state.token = token;
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

/* ---------- Messages à l'écran ---------- */

const flashEl = document.getElementById('flash');
let flashTimer = null;

function showFlash(message, type) {
  flashEl.textContent = message;
  flashEl.className = 'flash ' + (type === 'success' ? 'success' : 'error');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (flashTimer) clearTimeout(flashTimer);
  flashTimer = setTimeout(function () { flashEl.classList.add('hidden'); }, 8000);
}

function hideFlash() {
  flashEl.classList.add('hidden');
}

/* ---------- Visionneuse photo (en grand) ---------- */

const lightboxEl = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightbox-img');

function openLightbox(src) {
  lightboxImg.src = src;
  lightboxEl.classList.remove('hidden');
}
function closeLightbox() {
  lightboxEl.classList.add('hidden');
  lightboxImg.src = '';
}
document.getElementById('lightbox-close').addEventListener('click', closeLightbox);
lightboxEl.addEventListener('click', function (e) {
  if (e.target === lightboxEl) closeLightbox();
});

/* ---------- Navigation par onglets (sans rechargement) ---------- */

const VIEWS = ['home', 'detail', 'sell', 'my-listings', 'account', 'admin'];

function showView(name) {
  // Si un changement de mot de passe est imposé, tout mène au compte.
  if (state.mustChangePassword && name !== 'account') {
    name = 'account';
    showFlash('Choisis d\u2019abord ton nouveau mot de passe.', 'error');
  }
  state.currentView = name;
  VIEWS.forEach(function (v) {
    document.getElementById('view-' + v).classList.toggle('hidden', v !== name);
  });
  document.querySelectorAll('.nav-btn').forEach(function (btn) {
    btn.classList.toggle('active', btn.dataset.view === name);
  });
  hideFlash();
  window.scrollTo({ top: 0 });
  if (name === 'home') loadListings();
  if (name === 'sell') renderSellView();
  if (name === 'my-listings') loadMyListings();
  if (name === 'account') renderAccountView();
  if (name === 'admin') loadAdmin();
}

document.querySelectorAll('.nav-btn').forEach(function (btn) {
  btn.addEventListener('click', function () { showView(btn.dataset.view); });
});
document.getElementById('brand-home').addEventListener('click', function (e) {
  e.preventDefault();
  showView('home');
});
document.querySelectorAll('[data-goto]').forEach(function (btn) {
  btn.addEventListener('click', function () { showView(btn.dataset.goto); });
});
document.getElementById('detail-back').addEventListener('click', function () {
  showView('home');
});

/* ---------- Réglages (frais, durée, numéro) ---------- */

async function loadSettings() {
  if (state.settings) return state.settings;
  const data = await api('/api/settings');
  state.settings = {
    listing_fee_fbu: data.listing_fee_fbu,
    listing_duration_days: data.listing_duration_days,
    platform_phone: data.platform_phone
  };
  return state.settings;
}

/* ---------- VUE ACCUEIL ---------- */

const listingsGrid = document.getElementById('listings-grid');
const listingsEmpty = document.getElementById('listings-empty');
const listingsLoading = document.getElementById('listings-loading');
const filterCity = document.getElementById('filter-city');
const filterCategory = document.getElementById('filter-category');

// Remplit la liste des catégories (une seule fois).
CATEGORIES.forEach(function (cat) {
  const opt = document.createElement('option');
  opt.value = cat;
  opt.textContent = cat;
  filterCategory.appendChild(opt);
});

// Pastilles de catégories défilantes : « Tout voir » + les 6 catégories.
// Elles pilotent le même filtre que la liste déroulante (gardée cachée).
const categoryChips = document.getElementById('category-chips');
function buildCategoryChips() {
  categoryChips.innerHTML = '';
  const all = document.createElement('button');
  all.type = 'button';
  all.className = 'cat-filter-chip';
  all.dataset.category = '';
  all.innerHTML = '<span class="chip-icon" aria-hidden="true">▦</span>Tout voir';
  categoryChips.appendChild(all);
  CATEGORIES.forEach(function (cat) {
    const meta = categoryMeta(cat);
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'cat-filter-chip ' + meta.cls;
    chip.dataset.category = cat;
    chip.innerHTML = '<span class="chip-icon" aria-hidden="true">' + meta.icon + '</span>' + esc(cat);
    categoryChips.appendChild(chip);
  });
  categoryChips.querySelectorAll('.cat-filter-chip').forEach(function (chip) {
    chip.addEventListener('click', function () {
      filterCategory.value = chip.dataset.category;
      syncCategoryChips();
      loadListings();
    });
  });
  syncCategoryChips();
}
function syncCategoryChips() {
  categoryChips.querySelectorAll('.cat-filter-chip').forEach(function (chip) {
    chip.classList.toggle('active', chip.dataset.category === filterCategory.value);
  });
}
buildCategoryChips();

document.getElementById('search-form').addEventListener('submit', function (e) {
  e.preventDefault();
  if (state.currentView !== 'home') showView('home');
  else loadListings();
});
filterCity.addEventListener('change', loadListings);

// Tri côté client sur les annonces déjà chargées (plus récentes / prix).
let lastListings = [];
document.getElementById('sort-listings').addEventListener('change', function () {
  renderListings(lastListings);
});

async function loadListings() {
  listingsLoading.classList.remove('hidden');
  listingsEmpty.classList.add('hidden');
  listingsGrid.innerHTML = '';
  const params = new URLSearchParams();
  const q = document.getElementById('search-q').value.trim();
  if (q) params.set('q', q);
  if (filterCity.value) params.set('city', filterCity.value);
  if (filterCategory.value) params.set('category', filterCategory.value);
  try {
    const data = await api('/api/listings?' + params.toString());
    listingsLoading.classList.add('hidden');
    // Villes proposées par l'API.
    const previousCity = filterCity.value;
    filterCity.innerHTML = '<option value="">Toutes les villes</option>';
    (data.cities || []).forEach(function (city) {
      const opt = document.createElement('option');
      opt.value = city;
      opt.textContent = city;
      filterCity.appendChild(opt);
    });
    if (previousCity && (data.cities || []).indexOf(previousCity) !== -1) {
      filterCity.value = previousCity;
    }
    lastListings = data.listings || [];
    renderListings(lastListings);
  } catch (err) {
    listingsLoading.classList.add('hidden');
    showFlash(err.message, 'error');
  }
}

function renderListings(listings) {
  listingsGrid.innerHTML = '';
  const countEl = document.getElementById('listings-count');
  if (countEl) {
    countEl.textContent = listings.length
      ? listings.length + ' annonce' + (listings.length > 1 ? 's' : '')
      : '';
  }
  if (!listings.length) {
    listingsEmpty.classList.remove('hidden');
    return;
  }
  listingsEmpty.classList.add('hidden');
  // Tri choisi par le visiteur, sans nouvel appel au serveur.
  const sort = document.getElementById('sort-listings').value;
  const sorted = listings.slice();
  if (sort === 'price-asc') sorted.sort(function (a, b) { return Number(a.price_fbu) - Number(b.price_fbu); });
  else if (sort === 'price-desc') sorted.sort(function (a, b) { return Number(b.price_fbu) - Number(a.price_fbu); });
  sorted.forEach(function (l) {
    const card = document.createElement('article');
    card.className = 'card';
    let photoHtml;
    if (l.photos && l.photos.length) {
      photoHtml = '<img class="card-photo" src="' + photoSrc(l.photos[0]) + '" alt="">';
    } else {
      photoHtml = '<div class="card-photo-placeholder"><img src="logo.jpg" alt="Mimshach Isoko"></div>';
    }
    const meta = categoryMeta(l.category);
    card.innerHTML = photoHtml +
      '<div class="card-body">' +
        '<span class="cat-chip ' + meta.cls + '">' + meta.icon + ' ' + esc(l.category || '') + '</span>' +
        '<h2 class="card-title">' + esc(l.title) + '</h2>' +
        '<span class="price-badge">' + esc(formatPrice(l.price_fbu)) + '</span>' +
        '<p class="card-meta">📍 ' + esc(l.city || '') + '</p>' +
      '</div>';
    card.addEventListener('click', function () { showDetail(l.id); });
    listingsGrid.appendChild(card);
  });
}

/* ---------- VUE DÉTAIL ---------- */

/* ---------- Partage d'une annonce ---------- */

// Lien direct vers une annonce : en l'ouvrant, on voit l'annonce, et le
// bouton retour / le menu donnent accès à toutes les autres annonces.
function listingShareUrl(id) {
  return window.location.origin + '/?annonce=' + encodeURIComponent(id);
}

function listingShareText(l) {
  return l.title + ' — ' + formatPrice(l.price_fbu) + ' (' + (l.city || 'Burundi') + ')\n' +
    'À voir sur Mimshach Isoko, la marketplace pour tout le Burundi :\n' +
    listingShareUrl(l.id);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    // Anciens navigateurs : copie via une zone de texte temporaire.
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }
}

async function showDetail(id) {
  state.detailListingId = id;
  showView('detail');
  const content = document.getElementById('detail-content');
  content.innerHTML = '<p class="loading">Chargement de l\u2019annonce…</p>';
  try {
    const data = await api('/api/listings/' + encodeURIComponent(id));
    renderDetail(data.listing);
  } catch (err) {
    content.innerHTML = '<p class="empty">Annonce introuvable.</p>';
    showFlash(err.message, 'error');
  }
}

function renderDetail(l) {
  const content = document.getElementById('detail-content');
  const phone = l.phone || '';
  const waNumber = phoneForWhatsApp(phone);
  const telNumber = '+257' + normalizePhone(phone);
  const hasPhotos = l.photos && l.photos.length;
  let photosHtml = '<div class="detail-photo-wrap">' +
    '<button type="button" class="round-btn detail-share-round" id="share-round" aria-label="Partager cette annonce">↗</button>';
  if (hasPhotos) {
    photosHtml += '<img class="detail-photo" id="detail-main-photo" src="' +
      photoSrc(l.photos[0]) + '" alt="' + esc(l.title) + '">';
    if (l.photos.length > 1) {
      photosHtml += '<div class="detail-dots" id="detail-dots">' +
        l.photos.map(function (ph, i) {
          return '<span class="detail-dot' + (i === 0 ? ' active' : '') + '"></span>';
        }).join('') + '</div>';
    }
  } else {
    photosHtml += '<img class="detail-photo" src="logo.jpg" alt="Mimshach Isoko">';
  }
  photosHtml += '</div>';
  if (hasPhotos && l.photos.length > 1) {
    photosHtml += '<div class="detail-thumbs">' + l.photos.map(function (ph, i) {
      return '<img src="' + photoSrc(ph) + '" alt="Photo ' + (i + 1) + '"' +
        (i === 0 ? ' class="active"' : '') + ' data-index="' + i + '" data-src="' + photoSrc(ph) + '">';
    }).join('') + '</div>';
  }
  // Articles de boutique : photo, nom et prix de chaque article.
  let itemsHtml = '';
  if (l.items && l.items.length) {
    itemsHtml = '<div class="detail-items"><h2>Articles de la boutique</h2>' +
      '<div class="detail-items-grid">' +
      l.items.map(function (it) {
        return '<div class="detail-item">' +
          (it.photo
            ? '<img class="detail-item-photo" src="' + photoSrc(it.photo) + '" alt="' + esc(it.name) + '">'
            : '<img class="detail-item-photo" src="logo.jpg" alt="Mimshach Isoko">') +
          '<div class="detail-item-info">' +
            '<p class="detail-item-name">' + esc(it.name) + '</p>' +
            '<span class="price-badge">' + esc(formatPrice(it.price_fbu)) + '</span>' +
          '</div>' +
        '</div>';
      }).join('') +
      '</div></div>';
  }
  const meta = categoryMeta(l.category);
  const published = timeAgoFr(l.published_at);
  content.innerHTML =
    photosHtml +
    '<div class="detail-card">' +
      '<div class="detail-chips">' +
        '<span class="cat-chip ' + meta.cls + '">' + meta.icon + ' ' + esc(l.category || '') + '</span>' +
        '<span class="cat-chip city-chip">📍 ' + esc(l.city || '') + '</span>' +
      '</div>' +
      '<h1>' + esc(l.title) + '</h1>' +
      '<div class="detail-price-row">' +
        '<span class="price-badge">' + esc(formatPrice(l.price_fbu)) + '</span>' +
        (published ? '<p class="detail-published">' + esc(published) + '</p>' : '') +
      '</div>' +
      (l.address ? '<p class="detail-field"><strong>Adresse / quartier :</strong> ' + esc(l.address) + '</p>' : '') +
      '<p class="detail-description">' + esc(l.description || '').replace(/\n/g, '<br>') + '</p>' +
      '<div class="seller-card">' +
        '<img src="logo.jpg" alt="" class="seller-avatar">' +
        '<div>' +
          '<p class="seller-phone">' + esc(formatPhoneDisplay(phone)) + '</p>' +
          '<p class="seller-trust">Téléphone du vendeur — contact direct, sans intermédiaire.</p>' +
        '</div>' +
      '</div>' +
    '</div>' +
    itemsHtml +
    '<div class="detail-share">' +
      '<a class="btn btn-whatsapp" href="https://wa.me/?text=' + encodeURIComponent(listingShareText(l)) + '" target="_blank" rel="noopener">Partager sur WhatsApp</a>' +
      '<button type="button" class="btn btn-secondary" id="share-copy">Copier le lien</button>' +
      '<button type="button" class="btn btn-secondary hidden" id="share-native">Partager…</button>' +
    '</div>' +
    '<p class="share-hint">Partage cette annonce sur WhatsApp, Facebook ou ailleurs : ' +
    'la personne verra l’annonce et pourra aussi visiter toutes les autres annonces du site.</p>' +
    '<div class="detail-sticky-bar">' +
      '<a class="btn btn-primary" href="tel:' + esc(telNumber) + '">📞 Appeler</a>' +
      '<a class="btn btn-whatsapp" href="https://wa.me/' + esc(waNumber) + '" target="_blank" rel="noopener">WhatsApp</a>' +
      '<button type="button" class="btn btn-secondary" id="share-sticky">Partager</button>' +
    '</div>';
  // Photo principale cliquable en grand, miniatures pour changer de photo.
  const mainPhoto = document.getElementById('detail-main-photo');
  if (mainPhoto) mainPhoto.addEventListener('click', function () { openLightbox(mainPhoto.src); });
  content.querySelectorAll('.detail-thumbs img').forEach(function (thumb) {
    thumb.addEventListener('click', function () {
      if (mainPhoto) mainPhoto.src = thumb.dataset.src;
      content.querySelectorAll('.detail-thumbs img').forEach(function (t) {
        t.classList.toggle('active', t === thumb);
      });
      const dots = content.querySelectorAll('.detail-dot');
      dots.forEach(function (dot, i) {
        dot.classList.toggle('active', i === Number(thumb.dataset.index));
      });
    });
  });
  // Photo d'un article cliquable en grand.
  content.querySelectorAll('.detail-item-photo').forEach(function (img) {
    img.addEventListener('click', function () { openLightbox(img.src); });
  });
  // Boutons de partage : copier le lien, ou partage du téléphone
  // (WhatsApp, Facebook, etc.) quand le navigateur le propose.
  async function copyShareLink() {
    const ok = await copyText(listingShareUrl(l.id));
    showFlash(ok
      ? 'Lien copié ! Colle-le sur WhatsApp, Facebook ou où tu veux.'
      : 'Copie impossible sur ce téléphone. Utilise « Partager sur WhatsApp ».',
      ok ? 'success' : 'error');
  }
  function nativeShare() {
    if (navigator.share) {
      navigator.share({
        title: l.title + ' — Mimshach Isoko',
        text: listingShareText(l),
        url: listingShareUrl(l.id)
      }).catch(function () { /* partage annulé par l’utilisateur */ });
    } else {
      copyShareLink();
    }
  }
  const copyBtn = document.getElementById('share-copy');
  if (copyBtn) copyBtn.addEventListener('click', copyShareLink);
  const nativeBtn = document.getElementById('share-native');
  if (nativeBtn && navigator.share) {
    nativeBtn.classList.remove('hidden');
    nativeBtn.addEventListener('click', nativeShare);
  }
  const roundBtn = document.getElementById('share-round');
  if (roundBtn) roundBtn.addEventListener('click', nativeShare);
  const stickyBtn = document.getElementById('share-sticky');
  if (stickyBtn) stickyBtn.addEventListener('click', nativeShare);
}

/* ---------- Photos : redimensionnement côté client ---------- */

// Lit un fichier image, le réduit (max 1200 px de large, JPEG qualité 0.8)
// et renvoie { mime, data } avec data en base64 sans préfixe data:.
// Refuse les fichiers de plus de 5 Mo.
function processPhotoFile(file) {
  return new Promise(function (resolve, reject) {
    if (file.size > MAX_PHOTO_BYTES) {
      reject(new Error('La photo « ' + file.name + ' » fait plus de 5 Mo. Choisis une photo plus petite.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = function () { reject(new Error('Impossible de lire la photo « ' + file.name + ' ».')); };
    reader.onload = function () {
      const img = new Image();
      img.onerror = function () { reject(new Error('La photo « ' + file.name + ' » n\u2019est pas une image lisible.')); };
      img.onload = function () {
        let width = img.naturalWidth;
        let height = img.naturalHeight;
        if (width > MAX_PHOTO_WIDTH) {
          height = Math.round(height * MAX_PHOTO_WIDTH / width);
          width = MAX_PHOTO_WIDTH;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d').drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        resolve({ mime: 'image/jpeg', data: dataUrl.split(',')[1] });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/* ---------- VUE VENDRE ---------- */

// Remplit la liste des catégories du formulaire (une seule fois).
const sellCategory = document.getElementById('sell-category');
CATEGORIES.forEach(function (cat) {
  const opt = document.createElement('option');
  opt.value = cat;
  opt.textContent = cat;
  sellCategory.appendChild(opt);
});

function renderSellView() {
  const loggedIn = !!state.user;
  document.getElementById('sell-login-required').classList.toggle('hidden', loggedIn);
  document.getElementById('sell-content').classList.toggle('hidden', !loggedIn);
  if (loggedIn) {
    // Prix et durée réels, depuis les réglages de la plateforme.
    loadSettings().then(function (settings) {
      const sub = document.getElementById('sell-subtitle');
      if (sub) {
        sub.textContent = formatPrice(settings.listing_fee_fbu) + ' pour ' +
          settings.listing_duration_days + ' jours en ligne • Contact direct avec les acheteurs.';
      }
    }).catch(function () { /* le texte par défaut reste affiché */ });
    // Pré-remplit le téléphone avec le numéro du compte.
    const phoneInput = document.getElementById('sell-phone');
    if (!phoneInput.value) phoneInput.value = formatPhoneDisplay(state.user.phone);
  }
}

document.getElementById('sell-photos').addEventListener('change', async function (e) {
  const files = Array.prototype.slice.call(e.target.files || []);
  const preview = document.getElementById('sell-photos-preview');
  for (const file of files) {
    if (sellPhotos.length >= MAX_PHOTOS) {
      showFlash('Tu peux ajouter ' + MAX_PHOTOS + ' photos au maximum.', 'error');
      break;
    }
    try {
      const photo = await processPhotoFile(file);
      sellPhotos.push(photo);
      const img = document.createElement('img');
      img.src = photoSrc(photo);
      img.alt = 'Aperçu';
      preview.appendChild(img);
    } catch (err) {
      showFlash(err.message, 'error');
    }
  }
  // Permet de choisir à nouveau le même fichier.
  e.target.value = '';
});

/* ---------- Articles de boutique (petits vendeurs) ---------- */

// Ajoute une ligne d'article : nom, prix, photo facultative, bouton retirer.
function addSellItemRow() {
  if (sellItems.length >= MAX_ITEMS) {
    showFlash('Tu peux ajouter ' + MAX_ITEMS + ' articles au maximum.', 'error');
    return;
  }
  const list = document.getElementById('sell-items-list');
  const row = document.createElement('div');
  row.className = 'sell-item-row';
  row.innerHTML =
    '<label>Nom de l’article' +
      '<input type="text" class="sell-item-name" maxlength="120" placeholder="Ex. : Sandales">' +
    '</label>' +
    '<label>Prix en FBu' +
      '<input type="number" class="sell-item-price" min="0" step="1" placeholder="Ex. : 15000">' +
    '</label>' +
    '<label>Photo de l’article (facultative)' +
      '<input type="file" class="sell-item-photo" accept="image/*">' +
    '</label>' +
    '<div class="photo-preview sell-item-preview"></div>' +
    '<button type="button" class="btn btn-link sell-item-remove">Retirer cet article</button>';
  const entry = {
    row: row,
    nameInput: row.querySelector('.sell-item-name'),
    priceInput: row.querySelector('.sell-item-price'),
    photo: null
  };
  row.querySelector('.sell-item-photo').addEventListener('change', async function (e) {
    const file = (e.target.files || [])[0];
    e.target.value = '';
    if (!file) return;
    try {
      entry.photo = await processPhotoFile(file);
      const preview = row.querySelector('.sell-item-preview');
      preview.innerHTML = '';
      const img = document.createElement('img');
      img.src = photoSrc(entry.photo);
      img.alt = 'Aperçu de l’article';
      preview.appendChild(img);
    } catch (err) {
      showFlash(err.message, 'error');
    }
  });
  row.querySelector('.sell-item-remove').addEventListener('click', function () {
    sellItems = sellItems.filter(function (it) { return it !== entry; });
    row.remove();
  });
  sellItems.push(entry);
  list.appendChild(row);
  entry.nameInput.focus();
}

document.getElementById('sell-add-item-btn').addEventListener('click', addSellItemRow);

// Lit les articles saisis. Les lignes entièrement vides sont ignorées ;
// une ligne commencée doit avoir un nom et un prix. Renvoie { items }
// ou { error } avec un message clair en français.
function collectSellItems() {
  const items = [];
  for (let i = 0; i < sellItems.length; i++) {
    const entry = sellItems[i];
    const name = entry.nameInput.value.trim();
    const price = Number(entry.priceInput.value);
    if (!name && !entry.priceInput.value && !entry.photo) continue;
    if (!name) return { error: 'Article ' + (i + 1) + ' : écris le nom de l’article, ou retire cette ligne.' };
    if (!Number.isInteger(price) || price <= 0) {
      return { error: 'Article « ' + name + ' » : écris son prix en FBu (un nombre supérieur à 0).' };
    }
    items.push({ name: name, price_fbu: price, photo: entry.photo });
  }
  return { items: items };
}

function clearSellItems() {
  sellItems = [];
  document.getElementById('sell-items-list').innerHTML = '';
}

document.getElementById('sell-form').addEventListener('submit', async function (e) {
  e.preventDefault();
  const collected = collectSellItems();
  if (collected.error) {
    showFlash(collected.error, 'error');
    return;
  }
  const body = {
    title: document.getElementById('sell-title').value.trim(),
    category: sellCategory.value,
    description: document.getElementById('sell-description').value.trim(),
    price_fbu: Number(document.getElementById('sell-price').value),
    city: document.getElementById('sell-city').value.trim(),
    address: document.getElementById('sell-address').value.trim(),
    phone: normalizePhone(document.getElementById('sell-phone').value),
    photos: sellPhotos,
    items: collected.items
  };
  try {
    const data = await api('/api/listings', { method: 'POST', body: body });
    const listing = data.listing;
    const settings = await loadSettings();
    // Affiche le code, le montant et le numéro, avec les 2 étapes suivantes.
    document.getElementById('sell-form').classList.add('hidden');
    const box = document.getElementById('sell-payment-info');
    box.classList.remove('hidden');
    document.getElementById('pay-code').textContent = listing.code;
    document.getElementById('pay-amount').textContent = formatPrice(settings.listing_fee_fbu);
    document.getElementById('pay-phone').textContent = formatPhoneDisplay(settings.platform_phone);
    document.getElementById('pay-step-1').textContent =
      'Paye ' + formatPrice(settings.listing_fee_fbu) + ' par Lumicash au ' +
      formatPhoneDisplay(settings.platform_phone) + ', avec le code ' + listing.code + ' en référence.';
    state.pendingDeclareId = listing.id;
    // Repart à zéro pour une éventuelle prochaine annonce.
    sellPhotos = [];
    document.getElementById('sell-photos-preview').innerHTML = '';
    clearSellItems();
    showFlash('Annonce créée. Il reste le paiement de ' + formatPrice(settings.listing_fee_fbu) + '.', 'success');
  } catch (err) {
    showFlash(err.message, 'error');
  }
});

document.getElementById('pay-declare-btn').addEventListener('click', function () {
  showView('my-listings');
});
document.getElementById('pay-my-listings-btn').addEventListener('click', function () {
  showView('my-listings');
});

/* ---------- Statut d'une annonce ---------- */

// Le serveur renvoie un statut explicite : pending_payment, payment_declared
// ou published. On le traduit vers les clés utilisées par l'interface :
// pending, declared, live, expired.
function listingStatus(l) {
  const now = Date.now();
  const expires = l.expires_at ? new Date(l.expires_at).getTime() : NaN;
  const expired = !isNaN(expires) && expires < now;
  if (l.status === 'published') return expired ? 'expired' : 'live';
  if (l.status === 'payment_declared') return 'declared';
  if (l.status === 'pending_payment') return 'pending';
  // Repli si l'API ne renvoie pas de statut : on le déduit des champs connus.
  if (l.published_at) return expired ? 'expired' : 'live';
  if (l.transaction_ref || l.payment_declared) return 'declared';
  if (expired) return 'expired';
  return 'pending';
}

const STATUS_LABELS = {
  pending: 'En attente de paiement',
  declared: 'Paiement déclaré — en vérification',
  live: 'En ligne',
  expired: 'Expirée'
};
const STATUS_BADGES = {
  pending: 'badge-pending',
  declared: 'badge-declared',
  live: 'badge-live',
  expired: 'badge-expired'
};

/* ---------- VUE MES ANNONCES ---------- */

async function loadMyListings() {
  const loggedIn = !!state.user;
  document.getElementById('my-login-required').classList.toggle('hidden', loggedIn);
  document.getElementById('my-listings-content').classList.toggle('hidden', !loggedIn);
  if (!loggedIn) return;
  const listEl = document.getElementById('my-listings-list');
  const emptyEl = document.getElementById('my-listings-empty');
  listEl.innerHTML = '<p class="loading">Chargement de tes annonces…</p>';
  emptyEl.classList.add('hidden');
  try {
    const data = await api('/api/my-listings');
    const listings = data.listings || [];
    listEl.innerHTML = '';
    if (!listings.length) {
      const countEl0 = document.getElementById('my-listings-count');
      if (countEl0) countEl0.textContent = '';
      emptyEl.classList.remove('hidden');
      return;
    }
    const countEl = document.getElementById('my-listings-count');
    if (countEl) {
      countEl.textContent = listings.length + ' annonce' + (listings.length > 1 ? 's' : '') + ' enregistrée' + (listings.length > 1 ? 's' : '');
    }
    const settings = await loadSettings().catch(function () { return null; });
    listings.forEach(function (l) {
      listEl.appendChild(buildMyListingItem(l, settings));
    });
    // Si on arrive depuis la création d'une annonce, amène au formulaire de paiement.
    if (state.pendingDeclareId) {
      const form = listEl.querySelector('.declare-payment-form[data-listing="' + state.pendingDeclareId + '"]');
      if (form) {
        form.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const refInput = form.querySelector('input[name="transaction_ref"]');
        if (refInput) refInput.focus();
      }
      state.pendingDeclareId = null;
    }
  } catch (err) {
    listEl.innerHTML = '';
    showFlash(err.message, 'error');
  }
}

function buildMyListingItem(l, settings) {
  const status = listingStatus(l);
  const item = document.createElement('div');
  item.className = 'my-item';
  const photoHtml = (l.photos && l.photos.length)
    ? '<img class="my-item-photo" src="' + photoSrc(l.photos[0]) + '" alt="">'
    : '<img class="my-item-photo" src="logo.jpg" alt="Mimshach Isoko">';
  let daysText = '';
  if (status === 'live' && l.expires_at) {
    const days = Math.ceil((new Date(l.expires_at).getTime() - Date.now()) / 86400000);
    if (days > 0) daysText = days + ' jour' + (days > 1 ? 's' : '') + ' restant' + (days > 1 ? 's' : '') + ' • ';
  }
  let html = '<div class="my-item-head">' + photoHtml +
    '<div class="my-item-main">' +
      '<div class="my-item-title-row"><h3>' + esc(l.title) + '</h3>' +
      '<span class="badge ' + STATUS_BADGES[status] + '">' + esc(STATUS_LABELS[status]) + '</span></div>' +
      '<p><span class="price-badge">' + esc(formatPrice(l.price_fbu)) + '</span></p>' +
      '<p class="my-item-meta">' + esc(daysText) + esc(l.city || '') + ' • ' + esc(l.category || '') + '</p>' +
      '<p class="my-item-meta">Code de l\u2019annonce : <span class="code">' + esc(l.code || '') + '</span></p>' +
      (l.expires_at && status !== 'live'
        ? '<p class="my-item-meta">Expire le ' + esc(new Date(l.expires_at).toLocaleDateString('fr-FR')) + '</p>'
        : '') +
    '</div></div>';
  // Formulaire de déclaration de paiement pour une annonce en attente.
  if (status === 'pending' && settings) {
    html += '<div class="declare-form">' +
      '<p>Pour publier cette annonce, paye ' + esc(formatPrice(settings.listing_fee_fbu)) +
      ' par Lumicash au ' + esc(formatPhoneDisplay(settings.platform_phone)) +
      ', avec le code ' + esc(l.code || '') + ' en référence.</p>' +
      '<form class="form declare-payment-form" data-listing="' + esc(l.id) + '">' +
        '<label>Référence de transaction *<input type="text" name="transaction_ref" required maxlength="120" placeholder="Le code reçu par SMS après le paiement"></label>' +
        '<label>Capture d\u2019écran du paiement (facultative)<input type="file" name="screenshot" accept="image/*"></label>' +
        '<button type="submit" class="btn btn-primary">Déclarer mon paiement</button>' +
      '</form></div>';
  }
  if (status === 'declared') {
    html += '<p>Référence déclarée : <strong>' + esc(l.transaction_ref || '') + '</strong></p>';
  }
  html += '<div class="item-actions">' +
    (status === 'live'
      ? '<a class="btn btn-whatsapp btn-small" href="https://wa.me/?text=' +
        encodeURIComponent(listingShareText(l)) + '" target="_blank" rel="noopener">Partager sur WhatsApp</a>' +
        '<button class="btn btn-secondary btn-small" data-copy-listing="' + esc(l.id) + '">Copier le lien</button>'
      : '') +
    '<button class="btn btn-secondary btn-small" data-view-listing="' + esc(l.id) + '">Voir l\u2019annonce</button>' +
    '<button class="btn btn-danger btn-small" data-delete-listing="' + esc(l.id) + '">Supprimer</button>' +
  '</div>';
  item.innerHTML = html;

  item.querySelectorAll('[data-view-listing]').forEach(function (btn) {
    btn.addEventListener('click', function () { showDetail(btn.dataset.viewListing); });
  });
  item.querySelectorAll('[data-copy-listing]').forEach(function (btn) {
    btn.addEventListener('click', async function () {
      const ok = await copyText(listingShareUrl(btn.dataset.copyListing));
      showFlash(ok
        ? 'Lien copié ! Colle-le sur WhatsApp, Facebook ou où tu veux.'
        : 'Copie impossible sur ce téléphone. Utilise « Partager sur WhatsApp ».',
        ok ? 'success' : 'error');
    });
  });
  item.querySelectorAll('[data-delete-listing]').forEach(function (btn) {
    btn.addEventListener('click', async function () {
      if (!window.confirm('Supprimer définitivement cette annonce ?')) return;
      try {
        await api('/api/listings/' + encodeURIComponent(btn.dataset.deleteListing), { method: 'DELETE' });
        showFlash('Annonce supprimée.', 'success');
        loadMyListings();
      } catch (err) {
        showFlash(err.message, 'error');
      }
    });
  });
  const declareForm = item.querySelector('.declare-payment-form');
  if (declareForm) {
    declareForm.addEventListener('submit', async function (e) {
      e.preventDefault();
      const ref = declareForm.transaction_ref.value.trim();
      const fileInput = declareForm.screenshot;
      const body = { transaction_ref: ref };
      try {
        if (fileInput.files && fileInput.files[0]) {
          body.screenshot = await processPhotoFile(fileInput.files[0]);
        }
        await api('/api/listings/' + encodeURIComponent(l.id) + '/declare-payment', {
          method: 'POST', body: body
        });
        showFlash('Paiement déclaré. L\u2019admin va le vérifier.', 'success');
        loadMyListings();
      } catch (err) {
        showFlash(err.message, 'error');
      }
    });
  }
  return item;
}

/* ---------- VUE COMPTE ---------- */

function renderAccountView() {
  const loggedIn = !!state.user;
  document.getElementById('force-password').classList.toggle('hidden', !state.mustChangePassword);
  document.getElementById('account-guest').classList.toggle('hidden', loggedIn || state.mustChangePassword);
  document.getElementById('account-user').classList.toggle('hidden', !loggedIn || state.mustChangePassword);
  if (loggedIn && !state.mustChangePassword) {
    document.getElementById('account-name').textContent = state.user.name;
    document.getElementById('account-phone').textContent = formatPhoneDisplay(state.user.phone);
    document.getElementById('account-admin-badge').classList.toggle('hidden', !state.user.is_admin);
  }
  updateAdminNav();
}

function updateAdminNav() {
  document.getElementById('nav-admin').classList.toggle('hidden', !(state.user && state.user.is_admin));
}

// Connexion
document.getElementById('login-form').addEventListener('submit', async function (e) {
  e.preventDefault();
  const phone = normalizePhone(document.getElementById('login-phone').value);
  const password = document.getElementById('login-password').value;
  try {
    const data = await api('/api/login', { method: 'POST', body: { phone: phone, password: password } });
    setToken(data.token);
    state.user = data.user;
    state.mustChangePassword = !!data.must_change_password;
    showFlash(state.mustChangePassword ? 'Connecté. Choisis un nouveau mot de passe.' : 'Bienvenue, ' + data.user.name + ' !', 'success');
    showView('account');
  } catch (err) {
    showFlash(err.message, 'error');
  }
});

// Création de compte
document.getElementById('register-form').addEventListener('submit', async function (e) {
  e.preventDefault();
  const body = {
    name: document.getElementById('register-name').value.trim(),
    phone: normalizePhone(document.getElementById('register-phone').value),
    password: document.getElementById('register-password').value
  };
  try {
    const data = await api('/api/register', { method: 'POST', body: body });
    setToken(data.token);
    state.user = data.user;
    state.mustChangePassword = false;
    showFlash('Compte créé. Bienvenue, ' + data.user.name + ' !', 'success');
    showView('home');
  } catch (err) {
    showFlash(err.message, 'error');
  }
});

// Mot de passe oublié
document.getElementById('forgot-link').addEventListener('click', function () {
  document.getElementById('forgot-form').classList.remove('hidden');
  document.getElementById('forgot-done').classList.add('hidden');
});
document.getElementById('forgot-form').addEventListener('submit', async function (e) {
  e.preventDefault();
  const phone = normalizePhone(document.getElementById('forgot-phone').value);
  try {
    await api('/api/request-password-reset', { method: 'POST', body: { phone: phone } });
    document.getElementById('forgot-done').classList.remove('hidden');
  } catch (err) {
    showFlash(err.message, 'error');
  }
});

// Changement de mot de passe forcé (première connexion avec un temporaire)
document.getElementById('force-password-form').addEventListener('submit', async function (e) {
  e.preventDefault();
  const current = document.getElementById('force-current').value;
  const next = document.getElementById('force-new').value;
  try {
    await api('/api/change-password', {
      method: 'POST', body: { current_password: current, new_password: next }
    });
    state.mustChangePassword = false;
    showFlash('Nouveau mot de passe enregistré.', 'success');
    renderAccountView();
  } catch (err) {
    showFlash(err.message, 'error');
  }
});

// Changement de mot de passe normal
document.getElementById('change-password-form').addEventListener('submit', async function (e) {
  e.preventDefault();
  const current = document.getElementById('change-current').value;
  const next = document.getElementById('change-new').value;
  try {
    await api('/api/change-password', {
      method: 'POST', body: { current_password: current, new_password: next }
    });
    e.target.reset();
    showFlash('Mot de passe changé.', 'success');
  } catch (err) {
    showFlash(err.message, 'error');
  }
});

// Déconnexion
document.getElementById('logout-btn').addEventListener('click', async function () {
  try { await api('/api/logout', { method: 'POST' }); } catch (e) { /* même déconnecté côté serveur, on nettoie */ }
  setToken(null);
  state.user = null;
  state.mustChangePassword = false;
  sellPhotos = [];
  document.getElementById('sell-photos-preview').innerHTML = '';
  clearSellItems();
  document.getElementById('sell-form').reset();
  document.getElementById('sell-form').classList.remove('hidden');
  document.getElementById('sell-payment-info').classList.add('hidden');
  showFlash('Tu es déconnecté(e).', 'success');
  showView('home');
});

/* ---------- VUE ADMIN ---------- */

async function loadAdmin() {
  if (!state.user || !state.user.is_admin) {
    showFlash('Cette page est réservée à l\u2019administrateur.', 'error');
    showView('home');
    return;
  }
  // Réglages
  try {
    const settings = await loadSettings();
    document.getElementById('settings-fee').value = settings.listing_fee_fbu;
    document.getElementById('settings-duration').value = settings.listing_duration_days;
    document.getElementById('settings-phone').value = formatPhoneDisplay(settings.platform_phone);
  } catch (err) {
    showFlash(err.message, 'error');
  }
  loadAdminVisitors();
  loadAdminPayments();
  loadAdminResets();
  loadAdminListings();
}

// Visiteurs par jour (7 derniers jours).
async function loadAdminVisitors() {
  const listEl = document.getElementById('admin-visitors-list');
  listEl.innerHTML = '<p class="loading">Chargement…</p>';
  try {
    const data = await api('/api/admin/visitors');
    // L'API renvoie aujourd'hui d'abord : on inverse pour lire de gauche
    // (il y a 7 jours) à droite (aujourd'hui), comme un graphique.
    const days = (data.days || []).slice().reverse();
    const max = days.reduce(function (m, d) { return Math.max(m, d.uniques || 0); }, 0);
    let maxUsed = false;
    const chart = '<div class="visitors-chart">' + days.map(function (d) {
      const isMax = !maxUsed && max > 0 && d.uniques === max;
      if (isMax) maxUsed = true;
      const height = max > 0 ? Math.max(4, Math.round((d.uniques / max) * 118)) : 4;
      const dayLabel = new Date(d.date + 'T12:00:00')
        .toLocaleDateString('fr-FR', { weekday: 'short' })
        .replace('.', '');
      const label = dayLabel.charAt(0).toUpperCase() + dayLabel.slice(1);
      return '<div class="visitor-col" title="' + esc(d.date) + ' : ' + d.uniques +
        ' visiteur' + (d.uniques > 1 ? 's' : '') + ', ' + d.visits + ' visite' + (d.visits > 1 ? 's' : '') + '">' +
        '<span class="visitor-value">' + d.uniques + '</span>' +
        '<div class="visitor-bar' + (isMax ? ' max' : '') + '" style="height:' + height + 'px"></div>' +
        '<span class="visitor-day">' + esc(label) + '</span>' +
      '</div>';
    }).join('') + '</div>';
    const today = (data.days || [])[0];
    const summary = today
      ? '<p class="visitors-summary">Aujourd’hui : <strong>' + today.uniques + ' visiteur' +
        (today.uniques > 1 ? 's' : '') + '</strong> (' + today.visits + ' visite' +
        (today.visits > 1 ? 's' : '') + ').</p>'
      : '';
    listEl.innerHTML = chart + summary;
  } catch (err) {
    listEl.innerHTML = '<p class="empty">Impossible de charger les visiteurs.</p>';
  }
}

document.getElementById('admin-settings-form').addEventListener('submit', async function (e) {
  e.preventDefault();
  const body = {
    listing_fee_fbu: Number(document.getElementById('settings-fee').value),
    listing_duration_days: Number(document.getElementById('settings-duration').value),
    platform_phone: normalizePhone(document.getElementById('settings-phone').value)
  };
  try {
    await api('/api/admin/settings', { method: 'PUT', body: body });
    state.settings = body;
    showFlash('Réglages enregistrés.', 'success');
  } catch (err) {
    showFlash(err.message, 'error');
  }
});

// (b) Paiements à vérifier
async function loadAdminPayments() {
  const listEl = document.getElementById('admin-payments-list');
  const emptyEl = document.getElementById('admin-payments-empty');
  listEl.innerHTML = '<p class="loading">Chargement…</p>';
  emptyEl.classList.add('hidden');
  try {
    const data = await api('/api/admin/payments');
    const items = data.listings || data.payments || [];
    const countBadge = document.getElementById('admin-payments-count');
    if (countBadge) {
      countBadge.textContent = items.length + ' en attente';
      countBadge.classList.toggle('hidden', !items.length);
    }
    listEl.innerHTML = '';
    if (!items.length) {
      emptyEl.classList.remove('hidden');
      return;
    }
    items.forEach(function (l) {
      const item = document.createElement('div');
      item.className = 'admin-item';
      const sellerName = l.seller_name || (l.seller && l.seller.name) || '';
      const sellerPhone = l.seller_phone || (l.seller && l.seller.phone) || l.phone || '';
      let html = '<h3>' + esc(l.title) + '</h3>' +
        '<p><strong>' + esc(formatPrice(l.price_fbu)) + '</strong> • ' + esc(l.city || '') + '</p>' +
        '<p>Vendeur : ' + esc(sellerName) + ' — ' + esc(formatPhoneDisplay(sellerPhone)) + '</p>' +
        '<p>Référence déclarée : <strong>' + esc(l.transaction_ref || '') + '</strong></p>';
      const shot = l.screenshot || (l.payment_screenshot) || null;
      if (shot) {
        html += '<p><img class="screenshot" src="' + photoSrc(shot) + '" alt="Capture du paiement"></p>';
      }
      html += '<div class="item-actions">' +
        '<button class="btn btn-primary btn-small" data-verify="' + esc(l.id) + '">Paiement reçu — publier</button>' +
        '<button class="btn btn-danger btn-small" data-reject="' + esc(l.id) + '">Refuser</button>' +
      '</div>';
      item.innerHTML = html;
      item.querySelectorAll('.screenshot').forEach(function (img) {
        img.addEventListener('click', function () { openLightbox(img.src); });
      });
      item.querySelectorAll('[data-verify]').forEach(function (btn) {
        btn.addEventListener('click', async function () {
          try {
            await api('/api/admin/payments/' + encodeURIComponent(btn.dataset.verify) + '/verify', { method: 'POST' });
            showFlash('Annonce publiée.', 'success');
            loadAdminPayments();
            loadAdminListings();
          } catch (err) { showFlash(err.message, 'error'); }
        });
      });
      item.querySelectorAll('[data-reject]').forEach(function (btn) {
        btn.addEventListener('click', async function () {
          if (!window.confirm('Refuser ce paiement ? L\u2019annonce restera en attente de paiement.')) return;
          try {
            await api('/api/admin/payments/' + encodeURIComponent(btn.dataset.reject) + '/reject', { method: 'POST' });
            showFlash('Paiement refusé.', 'success');
            loadAdminPayments();
            loadAdminListings();
          } catch (err) { showFlash(err.message, 'error'); }
        });
      });
      listEl.appendChild(item);
    });
  } catch (err) {
    listEl.innerHTML = '';
    showFlash(err.message, 'error');
  }
}

// (c) Demandes de réinitialisation de mot de passe
async function loadAdminResets() {
  const listEl = document.getElementById('admin-resets-list');
  const emptyEl = document.getElementById('admin-resets-empty');
  listEl.innerHTML = '<p class="loading">Chargement…</p>';
  emptyEl.classList.add('hidden');
  try {
    const data = await api('/api/admin/reset-requests');
    const items = data.requests || [];
    listEl.innerHTML = '';
    if (!items.length) {
      emptyEl.classList.remove('hidden');
      return;
    }
    items.forEach(function (r) {
      const item = document.createElement('div');
      item.className = 'admin-item';
      item.innerHTML = '<p><strong>' + esc(r.name || r.user_name || '') + '</strong> — ' +
        esc(formatPhoneDisplay(r.phone || '')) + '</p>' +
        '<div class="item-actions">' +
          '<button class="btn btn-primary btn-small" data-approve="' + esc(r.id) + '">Approuver</button>' +
          '<button class="btn btn-secondary btn-small" data-ignore="' + esc(r.id) + '">Ignorer</button>' +
        '</div>' +
        '<p class="temp-password-box hidden">Mot de passe temporaire à communiquer par téléphone :<br>' +
        '<span class="temp-password"></span></p>';
      item.querySelector('[data-approve]').addEventListener('click', async function () {
        try {
          const res = await api('/api/admin/reset-requests/' + encodeURIComponent(r.id) + '/approve', { method: 'POST' });
          const box = item.querySelector('.temp-password-box');
          box.querySelector('.temp-password').textContent = res.temp_password;
          box.classList.remove('hidden');
          item.querySelector('.item-actions').remove();
          showFlash('Demande approuvée. Communique le mot de passe temporaire par téléphone.', 'success');
        } catch (err) { showFlash(err.message, 'error'); }
      });
      item.querySelector('[data-ignore]').addEventListener('click', async function () {
        try {
          await api('/api/admin/reset-requests/' + encodeURIComponent(r.id) + '/ignore', { method: 'POST' });
          showFlash('Demande ignorée.', 'success');
          loadAdminResets();
        } catch (err) { showFlash(err.message, 'error'); }
      });
      listEl.appendChild(item);
    });
  } catch (err) {
    listEl.innerHTML = '';
    showFlash(err.message, 'error');
  }
}

// (d) Toutes les annonces
async function loadAdminListings() {
  const listEl = document.getElementById('admin-listings-list');
  const emptyEl = document.getElementById('admin-listings-empty');
  listEl.innerHTML = '<p class="loading">Chargement…</p>';
  emptyEl.classList.add('hidden');
  try {
    const data = await api('/api/admin/listings');
    const listings = data.listings || [];
    listEl.innerHTML = '';
    if (!listings.length) {
      emptyEl.classList.remove('hidden');
      return;
    }
    listings.forEach(function (l) {
      const status = listingStatus(l);
      const item = document.createElement('div');
      item.className = 'my-item';
      const sellerName = l.seller_name || (l.seller && l.seller.name) || '';
      item.innerHTML = '<h3>' + esc(l.title) + '</h3>' +
        '<p><span class="badge ' + STATUS_BADGES[status] + '">' + esc(STATUS_LABELS[status]) + '</span></p>' +
        '<p><strong>' + esc(formatPrice(l.price_fbu)) + '</strong> • ' + esc(l.city || '') + ' • ' + esc(l.category || '') + '</p>' +
        (sellerName ? '<p>Vendeur : ' + esc(sellerName) + '</p>' : '') +
        '<p>Code : <span class="code">' + esc(l.code || '') + '</span></p>' +
        '<div class="item-actions">' +
          '<button class="btn btn-secondary btn-small" data-view-listing="' + esc(l.id) + '">Voir l\u2019annonce</button>' +
          ((status === 'pending' || status === 'declared')
            ? '<button class="btn btn-primary btn-small" data-publish-admin="' + esc(l.id) + '">Paiement reçu — publier</button>'
            : '') +
          '<button class="btn btn-danger btn-small" data-delete-admin="' + esc(l.id) + '">Supprimer</button>' +
        '</div>';
      item.querySelector('[data-view-listing]').addEventListener('click', function () { showDetail(l.id); });
      const publishBtn = item.querySelector('[data-publish-admin]');
      if (publishBtn) {
        publishBtn.addEventListener('click', async function () {
          if (!window.confirm('Tu as bien reçu le paiement de cette annonce ? Elle sera publiée.')) return;
          try {
            await api('/api/admin/payments/' + encodeURIComponent(l.id) + '/verify', { method: 'POST' });
            showFlash('Annonce publiée pour 30 jours.', 'success');
            loadAdminListings();
            loadAdminPayments();
          } catch (err) { showFlash(err.message, 'error'); }
        });
      }
      item.querySelector('[data-delete-admin]').addEventListener('click', async function () {
        if (!window.confirm('Supprimer définitivement cette annonce ?')) return;
        try {
          await api('/api/admin/listings/' + encodeURIComponent(l.id), { method: 'DELETE' });
          showFlash('Annonce supprimée.', 'success');
          loadAdminListings();
          loadAdminPayments();
        } catch (err) { showFlash(err.message, 'error'); }
      });
      listEl.appendChild(item);
    });
  } catch (err) {
    listEl.innerHTML = '';
    showFlash(err.message, 'error');
  }
}

/* ---------- Démarrage ---------- */

async function init() {
  // Restaure la session si un token est enregistré.
  if (state.token) {
    try {
      const data = await api('/api/me');
      state.user = data.user;
      state.mustChangePassword = !!data.must_change_password;
    } catch (e) {
      // Token invalide ou expiré : on repart déconnecté.
      setToken(null);
      state.user = null;
      state.mustChangePassword = false;
    }
  }
  updateAdminNav();
  // Compteur de visiteurs : un identifiant anonyme par appareil, envoyé
  // une fois par ouverture. Les visites de l'admin ne sont pas comptées.
  if (!state.user || !state.user.is_admin) {
    try {
      let visitorId = localStorage.getItem('mimshach_visitor');
      if (!visitorId) {
        visitorId = (window.crypto && crypto.randomUUID)
          ? crypto.randomUUID()
          : 'v-' + Date.now() + '-' + Math.random().toString(36).slice(2, 12);
        localStorage.setItem('mimshach_visitor', visitorId);
      }
      fetch('/api/visit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visitor_id: visitorId })
      }).catch(function () { /* le compteur ne doit jamais gêner la visite */ });
    } catch (e) { /* stockage indisponible : on ignore */ }
  }
  if (state.mustChangePassword) {
    showView('account');
  } else {
    // Lien direct partagé (?annonce=ID) : ouvrir cette annonce d'abord.
    // Le menu et le bouton retour donnent accès à toutes les annonces.
    const sharedId = new URLSearchParams(window.location.search).get('annonce');
    if (sharedId) {
      showDetail(sharedId);
    } else {
      showView('home');
    }
  }
}

init();
