/* Mimshach Isoko — logique de l'application
   Une seule page, JavaScript simple, sans étape de build.
   Toute l'interface est en français simple.
   L'API est appelée sur la même origine, préfixe /api. */

'use strict';

/* ---------- Constantes ---------- */

// Les 26 catégories de la marketplace (16 approuvées par Gautier le
// 2026-12-24, + 10 ajoutées à sa demande le 2026-12-25).
const CATEGORIES = [
  'Location de maisons',
  'Maisons à vendre',
  'Parcelles à vendre',
  'Voitures et motos à vendre',
  'Location de voitures',
  'Téléphones et ordinateurs',
  'Électroménager',
  'Meubles',
  'Habits et chaussures',
  'Location d\'habits',
  'Bijoux',
  'Matériaux de construction',
  'Boutiques',
  'Services',
  'Emplois',
  'Animaux et agriculture',
  'Restaurant',
  'Bar',
  'Pâtisserie',
  'Hôtel',
  'Pharmacie',
  'Salon de beauté pour femmes',
  'Salon de coiffure pour hommes',
  'Magasin',
  'Alimentation',
  'Supermarché'
];

// Icônes SVG fines (style Lucide), dessinées en ligne : aucun emoji dans l'interface.
const ICON_PATHS = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/>',
  key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m11 12 9.5-9.5"/><path d="M15.5 7.5 18 10"/>',
  home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
  land: '<path d="M3 20h18"/><path d="M5 20v-6l7-5 7 5v6"/><path d="M12 9V4"/><path d="M9 6.5 12 4l3 2.5"/>',
  tv: '<rect x="2" y="7" width="20" height="13" rx="2.5"/><path d="m17 2-5 5-5-5"/>',
  shirt: '<path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/>',
  bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
  car: '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
  calendarCar: '<path d="M8 2v4"/><path d="M16 2v4"/><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M3 10h18"/><path d="m7.5 17.5 1-2.5h7l1 2.5"/><circle cx="8.5" cy="18.5" r=".6"/><circle cx="15.5" cy="18.5" r=".6"/><path d="M9.1 18.5h5.8"/>',
  smartphone: '<rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18h2"/>',
  fridge: '<path d="M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M3 10h18"/><path d="M7 6v2"/><path d="M7 13v3"/>',
  sofa: '<path d="M20 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v3"/><path d="M2 16a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v2H6v-2a2 2 0 0 0-4 0Z"/><path d="M4 18v2"/><path d="M20 18v2"/>',
  hanger: '<path d="M12 7a2 2 0 1 0-2-2"/><path d="M12 7v2"/><path d="M12 9 3.6 15.2A1.5 1.5 0 0 0 4.5 18h15a1.5 1.5 0 0 0 .9-2.8Z"/>',
  gem: '<path d="M6 3h12l4 6-10 12L2 9Z"/><path d="M2 9h20"/><path d="m12 21-4-12 2.5-6"/><path d="m12 21 4-12L13.5 3"/>',
  brick: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 9.3h18"/><path d="M3 14.7h18"/><path d="M9 4v5.3"/><path d="M15 9.3v5.4"/><path d="M9 14.7V20"/>',
  store: '<path d="m2 7 4.4-4h11.2L22 7"/><path d="M2 7h20v2.5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0 1.5 1.5 0 0 1-2-1.4Z"/><path d="M4 12v9h16v-9"/><path d="M9.5 21v-6h5v6"/>',
  wrench: '<path d="M14.7 6.3a4.5 4.5 0 0 0-6 6L3 18l3 3 5.7-5.7a4.5 4.5 0 0 0 6-6L14 13l-3-3Z"/>',
  briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/><path d="M2 13h20"/>',
  sprout: '<path d="M7 20h10"/><path d="M12 20v-9"/><path d="M12 11a5 5 0 0 0-5-5H3v1a5 5 0 0 0 5 5h4Z"/><path d="M12 8a5 5 0 0 1 5-5h4v1a5 5 0 0 1-5 5h-4Z"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.37 1.9.72 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.35 1.85.59 2.81.72A2 2 0 0 1 22 16.92z"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.59 13.51 6.83 3.98"/><path d="m15.41 6.51-6.82 3.98"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
  chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  cart: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
  send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
  utensils: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
  glass: '<path d="M5 3h14l-7 8z"/><path d="M12 11v8"/><path d="M8 21h8"/>',
  cake: '<path d="M4 21h16"/><path d="M5 21v-6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v6"/><path d="M5 17c1.5 1.2 3 1.2 4.5 0s3-1.2 4.5 0 3 1.2 5 0"/><path d="M12 9V6"/><circle cx="12" cy="4" r="1.2"/>',
  building: '<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M9 21v-4h6v4"/><path d="M9 7h.01M15 7h.01M9 11h.01M15 11h.01M12 7h.01M12 11h.01"/>',
  cross: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
  lipstick: '<path d="M10 3c1-1 3-1 4 0v7h-4z"/><rect x="8" y="10" width="8" height="4"/><path d="M9 14v7h6v-7"/>',
  scissors: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.12 15.88"/><path d="M14.47 14.48 20 20"/><path d="M8.12 8.12 12 12"/>',
  shopfront: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M4 9h16"/><path d="M9 21v-6h6v6"/><path d="M8 6h.01M12 6h.01M16 6h.01"/>',
  basket: '<path d="m5 11 4-7"/><path d="m19 11-4-7"/><path d="M2 11h20"/><path d="M3.5 11l1.6 9.4a2 2 0 0 0 2 1.6h9.8a2 2 0 0 0 2-1.6l1.6-9.4"/><path d="M9 15v4M15 15v4M12 15v4"/>'
};
function icon(name) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    (ICON_PATHS[name] || ICON_PATHS.bag) + '</svg>';
}
const WHATSAPP_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.39-1.47-.88-.79-1.47-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.87 1.22 3.07c.15.2 2.1 3.21 5.1 4.5.71.31 1.27.49 1.7.63.72.23 1.37.2 1.89.12.57-.09 1.76-.72 2.01-1.42.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35M12.05 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.9-9.88a9.82 9.82 0 0 1 6.99 2.9 9.82 9.82 0 0 1 2.9 7c0 5.45-4.44 9.88-9.9 9.88m8.42-18.3A11.8 11.8 0 0 0 12.04 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.9 11.9 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.16-3.48-8.42"/></svg>';

// Icône et couleur de chaque catégorie (tuiles de l'accueil et puces des cartes).
const CATEGORY_META = {
  'Location de maisons': { icon: 'key', cls: 'cat-location' },
  'Maisons à vendre': { icon: 'home', cls: 'cat-maisons' },
  'Parcelles à vendre': { icon: 'land', cls: 'cat-parcelles' },
  'Voitures et motos à vendre': { icon: 'car', cls: 'cat-voitures' },
  'Location de voitures': { icon: 'calendarCar', cls: 'cat-location-voitures' },
  'Téléphones et ordinateurs': { icon: 'smartphone', cls: 'cat-telephones' },
  'Électroménager': { icon: 'fridge', cls: 'cat-electro' },
  'Meubles': { icon: 'sofa', cls: 'cat-meubles' },
  'Habits et chaussures': { icon: 'shirt', cls: 'cat-habits' },
  'Location d\'habits': { icon: 'hanger', cls: 'cat-location-habits' },
  'Bijoux': { icon: 'gem', cls: 'cat-bijoux' },
  'Matériaux de construction': { icon: 'brick', cls: 'cat-materiaux' },
  'Boutiques': { icon: 'store', cls: 'cat-boutiques' },
  'Services': { icon: 'wrench', cls: 'cat-services' },
  'Emplois': { icon: 'briefcase', cls: 'cat-emplois' },
  'Animaux et agriculture': { icon: 'sprout', cls: 'cat-animaux' },
  'Restaurant': { icon: 'utensils', cls: 'cat-restaurant' },
  'Bar': { icon: 'glass', cls: 'cat-bar' },
  'Pâtisserie': { icon: 'cake', cls: 'cat-patisserie' },
  'Hôtel': { icon: 'building', cls: 'cat-hotel' },
  'Pharmacie': { icon: 'cross', cls: 'cat-pharmacie' },
  'Salon de beauté pour femmes': { icon: 'lipstick', cls: 'cat-salon-beaute' },
  'Salon de coiffure pour hommes': { icon: 'scissors', cls: 'cat-coiffure-hommes' },
  'Magasin': { icon: 'shopfront', cls: 'cat-magasin' },
  'Alimentation': { icon: 'basket', cls: 'cat-alimentation' },
  'Supermarché': { icon: 'cart', cls: 'cat-supermarche' }
};

function categoryMeta(cat) {
  return CATEGORY_META[cat] || { icon: 'bag', cls: 'cat-autres' };
}

// Anciennes annonces : leur catégorie en base n'est pas touchée, mais
// l'affichage et le filtre utilisent la nouvelle catégorie correspondante.
// « Habits » devient « Habits et chaussures » ; pour « Autres » (ou une
// valeur inconnue), on devine depuis le titre. Sans indice clair, on garde
// « Autres » en affichage seulement — jamais proposé dans les listes.
function normalizeCategory(listing) {
  const cat = listing && listing.category ? String(listing.category).trim() : '';
  if (CATEGORIES.indexOf(cat) !== -1) return cat;
  if (cat === 'Habits') return 'Habits et chaussures';
  const title = String((listing && listing.title) || '')
    .toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const has = function (words) {
    return words.some(function (w) { return title.indexOf(w) !== -1; });
  };
  if (has(['boucle', 'bijou', 'bracelet', 'chainette', 'bague', 'collier', 'perle', 'oreille'])) return 'Bijoux';
  if (has(['nissan', 'corolla', 'toyota', 'toyata', 'voiture', 'moto', 'vehicule'])) return 'Voitures et motos à vendre';
  if (has(['chaussure', 'tissu', 'costume', 'robe', 'habit', 'vetement', 'pantalon', 'chemise'])) return 'Habits et chaussures';
  if (has(['appartement', 'immeuble', 'maison', 'chambre']) &&
      has(['louer', 'location', 'loyer'])) return 'Location de maisons';
  if (has(['parcelle', 'terrain'])) return 'Parcelles à vendre';
  if (has(['frigo', 'television', 'cuisiniere', 'congelateur'])) return 'Électroménager';
  if (has(['telephone', 'ordinateur', 'iphone', 'samsung'])) return 'Téléphones et ordinateurs';
  // Mot entier pour « meuble »/« table » : « immeuble » ne doit pas matcher.
  if (/(^|[^a-z])(canape|meubles?|armoire|table|chaise|lit)([^a-z]|$)/.test(title)) return 'Meubles';
  if (has(['ciment', 'tole', 'brique', 'sable', 'bois de construction'])) return 'Matériaux de construction';
  if (has(['chevre', 'vache', 'poulet', 'semence', 'animal'])) return 'Animaux et agriculture';
  return cat || 'Autres';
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
  pendingDeclareId: null,   // annonce pour laquelle ouvrir le formulaire de paiement
  messagesFocusId: null,    // conversation à ouvrir en arrivant dans Messages
  unreadMessages: 0,        // messages non lus (badge)
  legalReturnView: 'home'   // vue où revenir après lecture des CGU / confidentialité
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

const VIEWS = ['home', 'detail', 'sell', 'my-listings', 'messages', 'account', 'admin', 'cgu', 'confidentialite'];

function showView(name) {
  // Si un changement de mot de passe est imposé, tout mène au compte.
  if (state.mustChangePassword && name !== 'account') {
    name = 'account';
    showFlash('Choisis d\u2019abord ton nouveau mot de passe.', 'error');
  }
  state.currentView = name;
  document.body.classList.toggle('view-detail-active', name === 'detail');
  VIEWS.forEach(function (v) {
    document.getElementById('view-' + v).classList.toggle('hidden', v !== name);
  });
  document.querySelectorAll('.nav-btn').forEach(function (btn) {
    // La vue Messages n'a pas son propre onglet : on éclaire « Compte ».
    btn.classList.toggle('active',
      btn.dataset.view === name ||
      (name === 'messages' && btn.dataset.view === 'account') ||
      ((name === 'cgu' || name === 'confidentialite') && btn.dataset.view === state.legalReturnView));
  });
  hideFlash();
  window.scrollTo({ top: 0 });
  if (name === 'home') loadListings();
  if (name === 'sell') renderSellView();
  if (name === 'my-listings') loadMyListings();
  if (name === 'messages') loadMessagesView();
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

/* ---------- Pages légales (CGU / confidentialité) ---------- */

// Ouvre une page légale en mémorisant la vue de retour, pour ne pas perdre
// les valeurs déjà saisies dans les formulaires (elles restent dans le DOM).
function openLegal(name) {
  if (state.currentView !== 'cgu' && state.currentView !== 'confidentialite') {
    state.legalReturnView = state.currentView;
  }
  showView(name);
}
document.querySelectorAll('[data-legal]').forEach(function (btn) {
  btn.addEventListener('click', function (e) { e.preventDefault(); openLegal(btn.dataset.legal); });
});
document.getElementById('cgu-back').addEventListener('click', function () {
  showView(state.legalReturnView || 'home');
});
document.getElementById('confidentialite-back').addEventListener('click', function () {
  showView(state.legalReturnView || 'home');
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
const filterCategory = document.getElementById('filter-category');

// Remplit la liste des catégories (une seule fois).
CATEGORIES.forEach(function (cat) {
  const opt = document.createElement('option');
  opt.value = cat;
  opt.textContent = cat;
  filterCategory.appendChild(opt);
});

// Tuiles de catégories défilantes : « Tout voir » + les 26 catégories.
// Elles pilotent le même filtre que la liste déroulante (gardée cachée).
const categoryChips = document.getElementById('category-chips');
function buildCategoryChips() {
  categoryChips.innerHTML = '';
  const all = document.createElement('button');
  all.type = 'button';
  all.className = 'cat-tile cat-all';
  all.dataset.category = '';
  all.innerHTML = '<span class="cat-tile-icon" aria-hidden="true">' + icon('grid') + '</span><span class="cat-tile-label">Tout voir</span>';
  categoryChips.appendChild(all);
  CATEGORIES.forEach(function (cat) {
    const meta = categoryMeta(cat);
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'cat-tile ' + meta.cls;
    chip.dataset.category = cat;
    chip.innerHTML = '<span class="cat-tile-icon" aria-hidden="true">' + icon(meta.icon) + '</span><span class="cat-tile-label">' + esc(cat) + '</span>';
    categoryChips.appendChild(chip);
  });
  categoryChips.querySelectorAll('.cat-tile').forEach(function (chip) {
    chip.addEventListener('click', function () {
      filterCategory.value = chip.dataset.category;
      syncCategoryChips();
      loadListings();
    });
  });
  syncCategoryChips();
}
function syncCategoryChips() {
  categoryChips.querySelectorAll('.cat-tile').forEach(function (chip) {
    chip.classList.toggle('active', chip.dataset.category === filterCategory.value);
  });
}
buildCategoryChips();

document.getElementById('search-form').addEventListener('submit', function (e) {
  e.preventDefault();
  if (state.currentView !== 'home') showView('home');
  else loadListings();
});
let lastListings = [];

// Bouton de l'état vide : efface recherche et filtres, recharge tout.
const listingsResetBtn = document.getElementById('listings-reset');
if (listingsResetBtn) {
  listingsResetBtn.addEventListener('click', function () {
    document.getElementById('search-q').value = '';
    filterCategory.value = '';
    syncCategoryChips();
    loadListings();
  });
}


/* ---------- Vitrine d'accueil (carrousel) ---------- */

// Vitrine : 20 photos par défaut avec des visages, une par grande
// catégorie (choix de Gautier, 2026-12-24 ; + 10 le 2026-12-25). Pas de photos d'annonces
// dans le carrousel : les annonces vivent dans la grille en dessous.
// Un appui sur une photo filtre l'accueil sur cette catégorie.
const SHOWCASE_DEFAULTS = [
  { photo: 'showcase-vendre.jpg', badge: 'Boutiques',
    title: 'Ta boutique entière pour 10 000 FBu / 30 jours',
    alt: 'Une vendeuse souriante dans sa boutique, téléphone à la main',
    category: 'Boutiques' },
  { photo: 'showcase-location-maisons.jpg', badge: 'Location de maisons',
    title: 'Trouve ta maison à louer, en contact direct',
    alt: 'Une famille souriante reçoit les clés de sa maison',
    category: 'Location de maisons' },
  { photo: 'showcase-voitures.jpg', badge: 'Voitures et motos à vendre',
    title: 'Voitures et motos, prix affichés',
    alt: 'Un homme souriant, fier à côté de sa voiture',
    category: 'Voitures et motos à vendre' },
  { photo: 'showcase-habits.jpg', badge: 'Habits et chaussures',
    title: 'Habits et chaussures pour toute la famille',
    alt: 'Une femme souriante essaie des habits colorés dans une boutique',
    category: 'Habits et chaussures' },
  { photo: 'showcase-bijoux.jpg', badge: 'Bijoux',
    title: 'Bracelets, chaînettes, bagues, boucles d’oreilles',
    alt: 'Une femme souriante portant des bijoux dorés',
    category: 'Bijoux' },
  { photo: 'showcase-electromenager.jpg', badge: 'Électroménager',
    title: 'Frigos, télévisions et plus pour la maison',
    alt: 'Un vendeur souriant à côté de frigos et de télévisions',
    category: 'Électroménager' },
  { photo: 'showcase-telephones.jpg', badge: 'Téléphones et ordinateurs',
    title: 'Téléphones et ordinateurs au meilleur prix',
    alt: 'Un jeune homme souriant tient un smartphone dans une boutique',
    category: 'Téléphones et ordinateurs' },
  { photo: 'showcase-materiaux.jpg', badge: 'Matériaux de construction',
    title: 'Ciment, tôles et briques pour construire',
    alt: 'Un ouvrier souriant avec des sacs de ciment et des briques',
    category: 'Matériaux de construction' },
  { photo: 'showcase-location-habits.jpg', badge: 'Location d’habits',
    title: 'Robes et costumes de cérémonie à louer',
    alt: 'Un couple souriant en habits élégants de cérémonie',
    category: 'Location d\'habits' },
  { photo: 'showcase-animaux.jpg', badge: 'Animaux et agriculture',
    title: 'Chèvres, vaches, poulets et semences',
    alt: 'Un agriculteur souriant avec ses chèvres dans les collines',
    category: 'Animaux et agriculture' },
  { photo: 'showcase-restaurant.jpg', badge: 'Restaurant',
    title: 'Plats délicieux, en contact direct',
    alt: 'Une serveuse souriante sert un plat dans un restaurant',
    category: 'Restaurant' },
  { photo: 'showcase-bar.jpg', badge: 'Bar',
    title: 'Boissons fraîches et bonne ambiance',
    alt: 'Un barman souriant sert des boissons fraîches à des clients',
    category: 'Bar' },
  { photo: 'showcase-patisserie.jpg', badge: 'Pâtisserie',
    title: 'Gâteaux et douceurs pour vos fêtes',
    alt: 'Une pâtissière souriante avec ses gâteaux',
    category: 'Pâtisserie' },
  { photo: 'showcase-hotel.jpg', badge: 'Hôtel',
    title: 'Chambres confortables partout au Burundi',
    alt: 'Une réceptionniste souriante accueille un client à l’hôtel',
    category: 'Hôtel' },
  { photo: 'showcase-pharmacie.jpg', badge: 'Pharmacie',
    title: 'Médicaments et conseils de santé',
    alt: 'Une pharmacienne souriante dans sa pharmacie',
    category: 'Pharmacie' },
  { photo: 'showcase-salon-beaute.jpg', badge: 'Salon de beauté pour femmes',
    title: 'Coiffure, ongles et beauté',
    alt: 'Une femme souriante se fait coiffer dans un salon de beauté',
    category: 'Salon de beauté pour femmes' },
  { photo: 'showcase-coiffure-hommes.jpg', badge: 'Salon de coiffure pour hommes',
    title: 'Coupe nette, style garanti',
    alt: 'Un coiffeur souriant coupe les cheveux d’un client',
    category: 'Salon de coiffure pour hommes' },
  { photo: 'showcase-magasin.jpg', badge: 'Magasin',
    title: 'Tout pour la maison au meilleur prix',
    alt: 'Un commerçant souriant dans son magasin bien rempli',
    category: 'Magasin' },
  { photo: 'showcase-alimentation.jpg', badge: 'Alimentation',
    title: 'Produits frais du marché chaque jour',
    alt: 'Une vendeuse souriante avec des légumes et fruits frais',
    category: 'Alimentation' },
  { photo: 'showcase-supermarche.jpg', badge: 'Supermarché',
    title: 'Courses complètes pour la famille',
    alt: 'Une famille souriante fait ses courses au supermarché',
    category: 'Supermarché' }
];

const showcaseEl = document.getElementById('showcase');
const showcaseTrack = document.getElementById('showcase-track');
const showcaseDots = document.getElementById('showcase-dots');
let showcaseIndex = 0;
let showcaseTimer = null;
let showcasePaused = false;
const showcaseReducedMotion = window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function showcaseSlides() {
  return showcaseTrack.querySelectorAll('.showcase-slide');
}

function showcaseGoTo(index) {
  const slides = showcaseSlides();
  if (!slides.length) return;
  showcaseIndex = ((index % slides.length) + slides.length) % slides.length;
  slides.forEach(function (slide, i) {
    slide.classList.toggle('active', i === showcaseIndex);
  });
  showcaseDots.querySelectorAll('.showcase-dot').forEach(function (dot, i) {
    dot.classList.toggle('active', i === showcaseIndex);
  });
}

function showcaseRestartTimer() {
  if (showcaseTimer) { clearInterval(showcaseTimer); showcaseTimer = null; }
  if (showcaseReducedMotion || showcasePaused) return;
  if (showcaseSlides().length < 2) return;
  showcaseTimer = setInterval(function () {
    if (state.currentView === 'home' && !document.hidden) {
      showcaseGoTo(showcaseIndex + 1);
    }
  }, 4000);
}

function showcaseSyncDots() {
  const count = showcaseSlides().length;
  showcaseDots.innerHTML = '';
  for (let i = 0; i < count; i++) {
    const dot = document.createElement('span');
    dot.className = 'showcase-dot' + (i === showcaseIndex ? ' active' : '');
    showcaseDots.appendChild(dot);
  }
}

// Construit la vitrine : les 20 photos par défaut des catégories,
// dès l'ouverture, sans dépendre des annonces publiées.
function buildShowcase() {
  if (!showcaseTrack) return;
  showcaseTrack.innerHTML = '';

  SHOWCASE_DEFAULTS.forEach(function (d) {
    const slide = document.createElement('button');
    slide.type = 'button';
    slide.className = 'showcase-slide showcase-slide-default';
    slide.setAttribute('aria-label', 'Voir la catégorie : ' + d.badge);
    slide.innerHTML =
      '<img class="showcase-photo" src="' + d.photo + '" alt="' + esc(d.alt) + '">' +
      '<span class="showcase-caption">' +
        '<span class="showcase-badge">' + esc(d.badge) + '</span>' +
        '<span class="showcase-title">' + esc(d.title) + '</span>' +
      '</span>';
    const dimg = slide.querySelector('img.showcase-photo');
    dimg.addEventListener('error', function () {
      // Photo par défaut illisible : fond dégradé de secours, légende gardée.
      dimg.remove();
      slide.classList.add('showcase-fallback');
    });
    slide.addEventListener('click', function () {
      // Même filtre que les tuiles de catégories.
      filterCategory.value = d.category;
      syncCategoryChips();
      if (state.currentView !== 'home') showView('home');
      loadListings();
      const grid = document.getElementById('listings-grid');
      if (grid && grid.scrollIntoView) {
        grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
    showcaseTrack.appendChild(slide);
  });

  showcaseIndex = 0;
  showcaseSyncDots();
  showcaseGoTo(0);
  showcaseRestartTimer();
}

// Pause au survol / au toucher, reprise ensuite ; balayage gauche-droite.
if (showcaseEl) {
  let touchStartX = null;
  showcaseEl.addEventListener('mouseenter', function () {
    showcasePaused = true; showcaseRestartTimer();
  });
  showcaseEl.addEventListener('mouseleave', function () {
    showcasePaused = false; showcaseRestartTimer();
  });
  showcaseEl.addEventListener('touchstart', function (e) {
    showcasePaused = true; showcaseRestartTimer();
    touchStartX = e.changedTouches[0].clientX;
  }, { passive: true });
  showcaseEl.addEventListener('touchend', function (e) {
    if (touchStartX !== null) {
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 40) showcaseGoTo(showcaseIndex + (dx < 0 ? 1 : -1));
      touchStartX = null;
    }
    showcasePaused = false; showcaseRestartTimer();
  }, { passive: true });
  // Les 20 photos des catégories dès l'ouverture.
  buildShowcase();
}

function skeletonCards() {
  let html = '';
  for (let i = 0; i < 6; i++) {
    html += '<div class="skeleton-card" aria-hidden="true"><div class="skeleton-media"></div>' +
      '<div class="skeleton-line"></div><div class="skeleton-line short"></div></div>';
  }
  return html;
}

async function loadListings() {
  listingsLoading.classList.add('hidden');
  listingsEmpty.classList.add('hidden');
  listingsGrid.innerHTML = skeletonCards();
  const params = new URLSearchParams();
  const q = document.getElementById('search-q').value.trim();
  if (q) params.set('q', q);
  // Le filtre catégorie se fait ici, sur la catégorie normalisée : ainsi les
  // anciennes annonces (« Habits », « Autres » devinée depuis le titre)
  // apparaissent dans leur nouvelle catégorie, sans toucher la base.
  try {
    const data = await api('/api/listings?' + params.toString());
    listingsLoading.classList.add('hidden');
    lastListings = data.listings || [];
    const shown = filterCategory.value
      ? lastListings.filter(function (l) { return normalizeCategory(l) === filterCategory.value; })
      : lastListings;
    renderListings(shown);
  } catch (err) {
    listingsLoading.classList.add('hidden');
    listingsGrid.innerHTML = '';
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
  // Ordre renvoyé par le serveur : les plus récentes d'abord.
  listings.forEach(function (l) {
    const card = document.createElement('article');
    card.className = 'card';
    const displayCat = normalizeCategory(l);
    let mediaHtml;
    if (l.photos && l.photos.length) {
      mediaHtml = '<img class="card-photo" src="' + photoSrc(l.photos[0]) + '" alt="' + esc(l.title) + '" loading="lazy">';
    } else {
      mediaHtml = '<div class="card-photo-placeholder"><img src="logo.jpg" alt="Mimshach Isoko"></div>';
    }
    card.innerHTML =
      '<div class="card-media">' + mediaHtml +
        '<span class="card-cat-chip">' + esc(displayCat) + '</span>' +
      '</div>' +
      '<div class="card-body">' +
        '<p class="card-price">' + esc(formatPrice(l.price_fbu)) + '</p>' +
        '<h2 class="card-title">' + esc(l.title) + '</h2>' +
        '<p class="card-meta">' + icon('pin') + '<span>' + esc(l.city || '') + '</span></p>' +
        '<a class="btn btn-primary card-buy" href="' + esc(buyWhatsAppUrl(l.phone, buyListingText(l))) +
          '" target="_blank" rel="noopener" aria-label="Acheter : ' + esc(l.title) + '">' +
          icon('cart') + 'Acheter</a>' +
      '</div>';
    card.addEventListener('click', function (e) {
      // Le bouton Acheter ouvre WhatsApp sans ouvrir le détail de l'annonce.
      if (e.target.closest('.card-buy')) return;
      showDetail(l.id);
    });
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

/* ---------- Acheter : contact direct du vendeur sur WhatsApp ---------- */

// Prix affichable dans un message d'achat, ou '' si le prix est absent/nul.
function buyPricePart(price) {
  const n = Number(price);
  return isFinite(n) && n > 0 ? ' à ' + formatPrice(n) : '';
}

// Message pré-rempli pour acheter une annonce entière.
function buyListingText(l) {
  return 'Bonjour, je veux acheter « ' + l.title + ' »' + buyPricePart(l.price_fbu) +
    ', vu sur Mimshach Isoko' + (l.city ? ' (' + l.city + ')' : '') +
    '. Est-ce encore disponible ?\n' + listingShareUrl(l.id);
}

// Message pré-rempli pour acheter un article précis d'une boutique.
function buyItemText(l, it) {
  return 'Bonjour, je veux acheter « ' + it.name + ' »' + buyPricePart(it.price_fbu) +
    ', vu sur Mimshach Isoko dans l\u2019annonce « ' + l.title + ' »' +
    (l.city ? ' (' + l.city + ')' : '') +
    '. Est-il encore disponible ?\n' + listingShareUrl(l.id);
}

// Lien WhatsApp direct vers le vendeur, message d'achat déjà écrit.
function buyWhatsAppUrl(phone, text) {
  return 'https://wa.me/' + phoneForWhatsApp(phone) + '?text=' + encodeURIComponent(text);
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
  const telNumber = '+257' + normalizePhone(phone);
  const hasPhotos = l.photos && l.photos.length;
  let photosHtml = '<div class="detail-photo-wrap">' +
    '<button type="button" class="round-btn detail-share-round" id="share-round" aria-label="Partager cette annonce">' + icon('share') + '</button>';
  if (hasPhotos) {
    photosHtml += '<img class="detail-photo" id="detail-main-photo" src="' +
      photoSrc(l.photos[0]) + '" alt="' + esc(l.title) + '">';
    if (l.photos.length > 1) {
      photosHtml += '<div class="detail-dots" id="detail-dots">' +
        l.photos.map(function (ph, i) {
          return '<span class="detail-dot' + (i === 0 ? ' active' : '') + '"></span>';
        }).join('') + '</div>' +
        '<span class="detail-counter" id="detail-counter">1/' + l.photos.length + '</span>';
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
    itemsHtml = '<div class="detail-items"><h2 class="detail-section-title">Articles de la boutique</h2>' +
      '<div class="detail-items-grid">' +
      l.items.map(function (it) {
        return '<div class="detail-item">' +
          (it.photo
            ? '<img class="detail-item-photo" src="' + photoSrc(it.photo) + '" alt="' + esc(it.name) + '">'
            : '<img class="detail-item-photo" src="logo.jpg" alt="Mimshach Isoko">') +
          '<div class="detail-item-info">' +
            '<p class="detail-item-name">' + esc(it.name) + '</p>' +
            (Number(it.price_fbu) > 0
              ? '<p class="detail-item-price">' + esc(formatPrice(it.price_fbu)) + '</p>'
              : '') +
            '<a class="btn btn-primary detail-item-buy" href="' +
              esc(buyWhatsAppUrl(phone, buyItemText(l, it))) +
              '" target="_blank" rel="noopener" aria-label="Acheter : ' + esc(it.name) + '">' +
              icon('cart') + 'Acheter</a>' +
          '</div>' +
        '</div>';
      }).join('') +
      '</div></div>';
  }
  const displayCat = normalizeCategory(l);
  const meta = categoryMeta(displayCat);
  const published = timeAgoFr(l.published_at);
  content.innerHTML =
    photosHtml +
    '<div class="detail-card">' +
      '<div class="detail-chips">' +
        '<span class="cat-chip ' + meta.cls + '">' + icon(meta.icon) + esc(displayCat) + '</span>' +
        '<span class="cat-chip city-chip">' + icon('pin') + esc(l.city || '') + '</span>' +
      '</div>' +
      '<h1>' + esc(l.title) + '</h1>' +
      '<div class="detail-price-row">' +
        '<p class="detail-price">' + esc(formatPrice(l.price_fbu)) + '</p>' +
        (published ? '<p class="detail-published">' + esc(published) + '</p>' : '') +
      '</div>' +
      (l.address ? '<p class="detail-field">' + icon('pin') + '<span><strong>Adresse / quartier :</strong> ' + esc(l.address) + '</span></p>' : '') +
      '<h2 class="detail-section-title">Description</h2>' +
      '<p class="detail-description">' + esc(l.description || '').replace(/\n/g, '<br>') + '</p>' +
      '<div class="seller-card">' +
        '<div class="seller-avatar" aria-hidden="true">' + icon('user') + '</div>' +
        '<div>' +
          '<p class="seller-label">Vendeur</p>' +
          '<p class="seller-phone">' + esc(formatPhoneDisplay(phone)) + '</p>' +
          '<p class="seller-trust">' + icon('check') + 'Contact direct, sans intermédiaire.</p>' +
        '</div>' +
      '</div>' +
    '</div>' +
    itemsHtml +
    '<div class="detail-share">' +
      '<a class="btn btn-whatsapp" href="https://wa.me/?text=' + encodeURIComponent(listingShareText(l)) + '" target="_blank" rel="noopener">' + WHATSAPP_ICON + 'Partager sur WhatsApp</a>' +
      '<button type="button" class="btn btn-secondary" id="share-copy">Copier le lien</button>' +
      '<button type="button" class="btn btn-secondary hidden" id="share-native">' + icon('share') + 'Partager…</button>' +
    '</div>' +
    '<p class="share-hint">Partage cette annonce sur WhatsApp, Facebook ou ailleurs : ' +
    'la personne verra l’annonce et pourra aussi visiter toutes les autres annonces du site.</p>' +
    '<div class="detail-sticky-bar">' +
      '<a class="btn btn-primary detail-buy" href="' + esc(buyWhatsAppUrl(phone, buyListingText(l))) +
        '" target="_blank" rel="noopener" aria-label="Acheter : ' + esc(l.title) + '">' +
        icon('cart') + 'Acheter</a>' +
      '<a class="btn btn-secondary" href="tel:' + esc(telNumber) + '">' + icon('phone') + 'Appeler</a>' +
      '<button type="button" class="btn btn-secondary" id="share-sticky">' + icon('share') + 'Partager</button>' +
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
      const counter = document.getElementById('detail-counter');
      if (counter) counter.textContent = (Number(thumb.dataset.index) + 1) + '/' + dots.length;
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
    '<div class="sell-item-head"><strong>Article de la boutique</strong></div>' +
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
    showFlash('Annonce créée. Tu as reçu un message avec ton code d’annonce. Il reste le paiement de ' + formatPrice(settings.listing_fee_fbu) + '.', 'success');
    refreshUnreadMessages();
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
  let daysProgressHtml = '';
  if (status === 'live' && l.expires_at) {
    const days = Math.ceil((new Date(l.expires_at).getTime() - Date.now()) / 86400000);
    if (days > 0) {
      daysText = days + ' jour' + (days > 1 ? 's' : '') + ' restant' + (days > 1 ? 's' : '') + ' • ';
      const total = (settings && settings.listing_duration_days) || 30;
      const pct = Math.max(3, Math.min(100, Math.round((days / total) * 100)));
      daysProgressHtml = '<div class="days-progress" aria-hidden="true">' +
        '<div class="days-progress-fill" style="width:' + pct + '%"></div></div>' +
        '<p class="days-label">' + days + ' jour' + (days > 1 ? 's' : '') + ' restant' + (days > 1 ? 's' : '') + ' en ligne</p>';
    }
  }
  let html = '<div class="my-item-head">' + photoHtml +
    '<div class="my-item-main">' +
      '<div class="my-item-title-row"><h3>' + esc(l.title) + '</h3>' +
      '<span class="badge ' + STATUS_BADGES[status] + '">' + esc(STATUS_LABELS[status]) + '</span></div>' +
      '<p class="my-item-price">' + esc(formatPrice(l.price_fbu)) + '</p>' +
      '<p class="my-item-meta">' + esc(daysText) + esc(l.city || '') + ' • ' + esc(normalizeCategory(l)) + '</p>' +
      '<p class="my-item-meta">Code de l\u2019annonce : <span class="code">' + esc(l.code || '') + '</span></p>' +
      (l.expires_at && status !== 'live'
        ? '<p class="my-item-meta">Expire le ' + esc(new Date(l.expires_at).toLocaleDateString('fr-FR')) + '</p>'
        : '') +
    '</div></div>' + daysProgressHtml;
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
        encodeURIComponent(listingShareText(l)) + '" target="_blank" rel="noopener">' + WHATSAPP_ICON + 'Partager sur WhatsApp</a>' +
        '<button class="btn btn-secondary btn-small" data-copy-listing="' + esc(l.id) + '">Copier le lien</button>'
      : '') +
    '<button class="btn btn-secondary btn-small" data-messages-listing="' + esc(l.id) + '">' + icon('chat') + 'Messages</button>' +
    '<button class="btn btn-secondary btn-small" data-view-listing="' + esc(l.id) + '">Voir l\u2019annonce</button>' +
    '<button class="btn btn-danger btn-small" data-delete-listing="' + esc(l.id) + '">Supprimer</button>' +
  '</div>';
  item.innerHTML = html;

  item.querySelectorAll('[data-view-listing]').forEach(function (btn) {
    btn.addEventListener('click', function () { showDetail(btn.dataset.viewListing); });
  });
  item.querySelectorAll('[data-messages-listing]').forEach(function (btn) {
    btn.addEventListener('click', function () { openMessages(btn.dataset.messagesListing); });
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

/* ---------- MESSAGES (vendeur ↔ équipe, dans l'application) ---------- */

// Met à jour tous les badges de messages non lus (nav, compte, mes annonces, admin).
function setUnreadBadges(count) {
  state.unreadMessages = count || 0;
  const label = state.unreadMessages > 99 ? '99+' : String(state.unreadMessages);
  ['nav-account-badge', 'nav-admin-badge', 'account-messages-badge', 'my-messages-badge']
    .forEach(function (id) {
      const el = document.getElementById(id);
      if (!el) return;
      el.textContent = label;
      el.classList.toggle('hidden', !state.unreadMessages);
    });
  const adminCount = document.getElementById('admin-messages-count');
  if (adminCount) {
    adminCount.textContent = state.unreadMessages + ' non lu' + (state.unreadMessages > 1 ? 's' : '');
    adminCount.classList.toggle('hidden', !state.unreadMessages);
  }
}

// Recharge le nombre de messages non lus (badge) sans gêner la navigation.
async function refreshUnreadMessages() {
  if (!state.user) { setUnreadBadges(0); return; }
  try {
    const data = await api('/api/messages');
    setUnreadBadges(data.unread_count || 0);
  } catch (e) { /* le badge ne doit jamais bloquer l'application */ }
}

function formatMessageDate(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) + ' à ' +
    d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

// Ouvre la vue Messages, éventuellement sur la conversation d'une annonce.
function openMessages(listingId) {
  state.messagesFocusId = listingId || null;
  showView('messages');
}

document.getElementById('my-messages-btn').addEventListener('click', function () { openMessages(null); });
document.getElementById('account-messages-btn').addEventListener('click', function () { openMessages(null); });
document.getElementById('pay-messages-btn').addEventListener('click', function () {
  openMessages(state.pendingDeclareId);
});

// Construit une conversation (en-tête + bulles + zone d'écriture).
// isAdminView : true dans la section Admin (réponses au vendeur),
// false dans la vue Messages du vendeur (écrire à l'équipe).
function buildConversation(conv, isAdminView, expanded) {
  const card = document.createElement('div');
  card.className = 'conv-card';
  const statusKey = listingStatus({ status: conv.listing_status });
  const sellerLine = isAdminView
    ? '<p class="conv-seller">Vendeur : <strong>' + esc(conv.seller_name || '') + '</strong> — ' +
      esc(formatPhoneDisplay(conv.seller_phone || '')) + '</p>'
    : '';
  let bubbles = '';
  (conv.messages || []).forEach(function (m) {
    const mine = isAdminView ? m.sender_role === 'admin' : m.sender_role === 'seller';
    let label = '';
    if (!mine) {
      if (m.sender_role === 'system') label = 'Mimshach Isoko';
      else if (m.sender_role === 'admin') label = 'Équipe Mimshach Isoko';
      else label = conv.seller_name || 'Vendeur';
    }
    const bodyHtml = esc(m.body || '')
      .replace(/\?annonce=(\d+)/g, '<a href="?annonce=$1" class="msg-link" data-open-listing="$1">?annonce=$1</a>')
      .replace(/\n/g, '<br>');
    bubbles += '<div class="msg-row' + (mine ? ' mine' : '') + '">' +
      '<div class="msg-bubble' + (m.sender_role === 'system' ? ' system' : '') + '">' +
        (label ? '<p class="msg-label">' + esc(label) + '</p>' : '') +
        '<p class="msg-text">' + bodyHtml + '</p>' +
        (m.transaction_reference
          ? '<p class="msg-ref"><span>Référence de transaction Lumicash</span>' +
            '<strong>' + esc(m.transaction_reference) + '</strong></p>'
          : '') +
        '<p class="msg-date">' + esc(formatMessageDate(m.created_at)) + '</p>' +
      '</div></div>';
  });
  const composerHtml = isAdminView
    ? '<form class="msg-composer">' +
        '<textarea name="body" rows="2" maxlength="2000" placeholder="Répondre au vendeur…"></textarea>' +
        '<button type="submit" class="btn btn-primary btn-small">' + icon('send') + 'Envoyer</button>' +
      '</form>'
    : '<form class="msg-composer msg-composer-seller">' +
        '<textarea name="body" rows="2" maxlength="2000" placeholder="Écris ton message à l’équipe Mimshach Isoko…"></textarea>' +
        '<label class="msg-ref-label">Référence de transaction Lumicash (facultative)' +
          '<input type="text" name="transaction_reference" maxlength="120" placeholder="Le code reçu par SMS après ton paiement">' +
          '<span class="hint">C’est le code reçu par SMS de Lumicash après ton paiement. ' +
          'Ce n’est pas le code de ton annonce (' + esc(conv.listing_code || 'MB-…') + ').</span>' +
        '</label>' +
        '<button type="submit" class="btn btn-primary btn-small">' + icon('send') + 'Envoyer</button>' +
      '</form>';
  card.innerHTML =
    '<button type="button" class="conv-head" aria-expanded="' + (expanded ? 'true' : 'false') + '">' +
      '<span class="conv-head-main">' +
        '<span class="conv-title">' + esc(conv.listing_title || '') + '</span>' +
        '<span class="conv-meta"><span class="code">' + esc(conv.listing_code || '') + '</span>' +
        '<span class="badge ' + STATUS_BADGES[statusKey] + '">' + esc(STATUS_LABELS[statusKey]) + '</span></span>' +
      '</span>' +
      (conv.unread_count
        ? '<span class="unread-badge">' + conv.unread_count + '</span>'
        : '') +
      '<svg class="conv-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>' +
    '</button>' +
    sellerLine +
    '<div class="conv-body' + (expanded ? '' : ' hidden') + '">' +
      '<div class="msg-thread">' + bubbles + '</div>' +
      composerHtml +
    '</div>';

  const head = card.querySelector('.conv-head');
  const bodyEl = card.querySelector('.conv-body');
  async function markConversationRead() {
    if (!conv.unread_count) return;
    conv.unread_count = 0;
    const badge = card.querySelector('.conv-head .unread-badge');
    if (badge) badge.remove();
    try {
      const data = await api('/api/messages/read', {
        method: 'POST', body: { listing_id: conv.listing_id }
      });
      setUnreadBadges(data.unread_count || 0);
    } catch (e) { /* on réessaiera à la prochaine ouverture */ }
  }
  head.addEventListener('click', function () {
    const nowHidden = bodyEl.classList.toggle('hidden');
    head.setAttribute('aria-expanded', nowHidden ? 'false' : 'true');
    card.classList.toggle('open', !nowHidden);
    if (!nowHidden) markConversationRead();
  });
  if (expanded) {
    card.classList.add('open');
    markConversationRead();
  }
  card.querySelectorAll('[data-open-listing]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      e.preventDefault();
      showDetail(link.dataset.openListing);
    });
  });
  const form = card.querySelector('.msg-composer');
  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    const text = form.body.value.trim();
    const refInput = form.transaction_reference;
    const reference = refInput ? refInput.value.trim() : '';
    let bodyText = text;
    if (!bodyText && reference) {
      bodyText = 'Bonjour, voici ma référence de transaction Lumicash pour mon annonce « ' +
        (conv.listing_title || '') + ' » (code de l’annonce : ' + (conv.listing_code || '') + ').';
    }
    if (!bodyText) {
      showFlash('Écris ton message avant de l’envoyer.', 'error');
      return;
    }
    try {
      await api('/api/messages', {
        method: 'POST',
        body: {
          listing_id: conv.listing_id,
          body: bodyText,
          transaction_reference: reference || undefined
        }
      });
      showFlash(isAdminView ? 'Réponse envoyée au vendeur.' : 'Message envoyé à l’équipe Mimshach Isoko.', 'success');
      if (isAdminView) loadAdminMessages(conv.listing_id);
      else { state.messagesFocusId = conv.listing_id; loadMessagesView(); }
      refreshUnreadMessages();
    } catch (err) {
      showFlash(err.message, 'error');
    }
  });
  return card;
}

function renderConversations(container, conversations, isAdminView, focusId) {
  container.innerHTML = '';
  conversations.forEach(function (conv, idx) {
    const expanded = focusId
      ? Number(conv.listing_id) === Number(focusId)
      : (conv.unread_count > 0 || idx === 0);
    container.appendChild(buildConversation(conv, isAdminView, expanded));
  });
}

// Vue Messages du vendeur : uniquement les conversations de ses annonces.
async function loadMessagesView() {
  const loggedIn = !!state.user;
  document.getElementById('messages-login-required').classList.toggle('hidden', loggedIn);
  document.getElementById('messages-content').classList.toggle('hidden', !loggedIn);
  if (!loggedIn) return;
  const listEl = document.getElementById('messages-list');
  const emptyEl = document.getElementById('messages-empty');
  listEl.innerHTML = '<p class="loading">Chargement de tes messages…</p>';
  emptyEl.classList.add('hidden');
  try {
    const data = await api('/api/messages');
    setUnreadBadges(data.unread_count || 0);
    const mine = (data.conversations || []).filter(function (c) {
      return Number(c.seller_id) === Number(state.user.id);
    });
    if (!mine.length) {
      listEl.innerHTML = '';
      emptyEl.classList.remove('hidden');
      return;
    }
    renderConversations(listEl, mine, false, state.messagesFocusId);
    state.messagesFocusId = null;
  } catch (err) {
    listEl.innerHTML = '';
    showFlash(err.message, 'error');
  }
}

// Section Admin : messages des vendeurs, avec réponse possible.
async function loadAdminMessages(focusId) {
  const listEl = document.getElementById('admin-messages-list');
  const emptyEl = document.getElementById('admin-messages-empty');
  if (!listEl) return;
  listEl.innerHTML = '<p class="loading">Chargement…</p>';
  emptyEl.classList.add('hidden');
  try {
    const data = await api('/api/messages');
    setUnreadBadges(data.unread_count || 0);
    const conversations = data.conversations || [];
    if (!conversations.length) {
      listEl.innerHTML = '';
      emptyEl.classList.remove('hidden');
      return;
    }
    renderConversations(listEl, conversations, true, focusId || null);
  } catch (err) {
    listEl.innerHTML = '<p class="empty">Impossible de charger les messages.</p>';
  }
}

/* ---------- VUE COMPTE ---------- */

function renderAccountView() {
  const loggedIn = !!state.user;
  document.getElementById('force-password').classList.toggle('hidden', !state.mustChangePassword);
  document.getElementById('account-guest').classList.toggle('hidden', loggedIn || state.mustChangePassword);
  document.getElementById('account-user').classList.toggle('hidden', !loggedIn || state.mustChangePassword);
  if (loggedIn && !state.mustChangePassword) {
    document.getElementById('account-name').textContent = state.user.name;
    const initialEl = document.getElementById('account-initial');
    if (initialEl) initialEl.textContent = (state.user.name || 'M').trim().charAt(0).toUpperCase();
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
    updateAdminNav();
    refreshUnreadMessages();
    showView('account');
  } catch (err) {
    showFlash(err.message, 'error');
  }
});

// Création de compte
document.getElementById('register-form').addEventListener('submit', async function (e) {
  e.preventDefault();
  if (!document.getElementById('register-accept').checked) {
    showFlash('Pour créer ton compte, coche la case : tu dois accepter les Conditions Générales d\u2019Utilisation et la Politique de confidentialité.', 'error');
    document.getElementById('register-accept').focus();
    return;
  }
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
    updateAdminNav();
    refreshUnreadMessages();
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
  setUnreadBadges(0);
  updateAdminNav();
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
  loadAdminMessages();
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
    const chart = '<div class="visitors-chart">' + days.map(function (d, idx) {
      const isToday = idx === days.length - 1;
      const height = max > 0 ? Math.max(4, Math.round((d.uniques / max) * 118)) : 4;
      const dayLabel = new Date(d.date + 'T12:00:00')
        .toLocaleDateString('fr-FR', { weekday: 'short' })
        .replace('.', '');
      const label = dayLabel.charAt(0).toUpperCase() + dayLabel.slice(1);
      return '<div class="visitor-col' + (isToday ? ' today' : '') + '" title="' + esc(d.date) + ' : ' + d.uniques +
        ' visiteur' + (d.uniques > 1 ? 's' : '') + ', ' + d.visits + ' visite' + (d.visits > 1 ? 's' : '') + '">' +
        '<span class="visitor-value">' + d.uniques + '</span>' +
        '<div class="visitor-bar' + (isToday ? ' today' : '') + '" style="height:' + height + 'px"></div>' +
        '<span class="visitor-day">' + (isToday ? 'Auj.' : esc(label)) + '</span>' +
      '</div>';
    }).join('') + '</div>';
    const today = (data.days || [])[0];
    const summary = today
      ? '<p class="visitors-summary">Aujourd’hui : <strong>' + today.uniques + ' visiteur' +
        (today.uniques > 1 ? 's' : '') + '</strong> (' + today.visits + ' visite' +
        (today.visits > 1 ? 's' : '') + ').</p>'
      : '';
    listEl.innerHTML = chart + summary;
    // Cartes statistiques au-dessus du graphique.
    const statsEl = document.getElementById('admin-stats');
    if (statsEl) {
      const total7 = days.reduce(function (sum, d) { return sum + (d.uniques || 0); }, 0);
      statsEl.innerHTML =
        '<div class="stat-card"><p class="stat-value orange">' + (today ? today.uniques : 0) + '</p>' +
          '<p class="stat-label">Visiteurs aujourd’hui</p></div>' +
        '<div class="stat-card"><p class="stat-value">' + total7 + '</p>' +
          '<p class="stat-label">Visiteurs sur 7 jours</p></div>' +
        '<div class="stat-card"><p class="stat-value">' + (today ? today.visits : 0) + '</p>' +
          '<p class="stat-label">Visites aujourd’hui</p></div>';
    }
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
        '<p class="my-item-price">' + esc(formatPrice(l.price_fbu)) + '</p>' +
        '<p class="my-item-meta">' + esc(l.city || '') + ' • ' + esc(normalizeCategory(l)) + '</p>' +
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
        '<p class="my-item-price">' + esc(formatPrice(l.price_fbu)) + '</p>' +
        '<p class="my-item-meta">' + esc(l.city || '') + ' • ' + esc(normalizeCategory(l)) + '</p>' +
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
  refreshUnreadMessages();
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
