// Mimshach Isoko — backend (Node.js + Express + PostgreSQL via `pg`)
// Marketplace généraliste pour tout le Burundi.
// Modèle : pas de commission. Le vendeur paie 10 000 FBu par annonce (30 jours),
// l'acheteur ne paie rien et n'a pas besoin de compte. Paiement manuel
// Lumicash, vérifié par l'admin avant publication.
// Les photos sont stockées en base64 dans Postgres, jamais sur disque
// (le disque de Render gratuit est effacé à chaque redéploiement).

const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Photos base64 : limite élevée pour accepter jusqu'à 20 photos par annonce,
// plus les photos des articles de boutique (20 articles maximum).
app.use(express.json({ limit: '40mb' }));

// ---------------------------------------------------------------------------
// Base de données (connexion paresseuse : le serveur démarre même sans base)
// ---------------------------------------------------------------------------
const hasDb = Boolean(process.env.DATABASE_URL);

// SSL : Neon exige SSL (ses URL portent sslmode=require). En local (localhost),
// le Postgres n'a pas de SSL : on n'en met pas, sauf si l'URL le demande.
// Sans cette distinction, aucun test local contre un Postgres sans SSL ne marche.
function pgSslConfig(databaseUrl) {
  try {
    const u = new URL(databaseUrl);
    const host = (u.hostname || '').toLowerCase();
    const sslmode = (u.searchParams.get('sslmode') || '').toLowerCase();
    if (sslmode === 'require' || sslmode === 'verify-ca' || sslmode === 'verify-full') {
      return { rejectUnauthorized: false };
    }
    if (sslmode === 'disable' || host === 'localhost' || host === '127.0.0.1' || host === '::1') {
      return false;
    }
    return { rejectUnauthorized: false };
  } catch {
    return { rejectUnauthorized: false };
  }
}

const pool = hasDb
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: pgSslConfig(process.env.DATABASE_URL),
    })
  : null;

pool && pool.on('error', (err) => {
  console.error('Erreur du pool Postgres :', err.message);
});

const DB_ERROR = 'Base de données non configurée. Définissez DATABASE_URL.';

// Petit garde-fou : si pas de base, chaque route /api/* répond l'erreur claire.
function requireDb(req, res, next) {
  if (!pool) return res.status(503).json({ ok: false, error: DB_ERROR });
  next();
}

// Toute erreur Postgres (base absente, indisponible, etc.) devient un message
// clair en français au lieu d'un plantage.
async function dbQuery(text, params) {
  try {
    return await pool.query(text, params);
  } catch (err) {
    console.error('Erreur SQL :', err.message);
    const e = new Error('Erreur de base de données. Réessayez plus tard.');
    e.status = 503;
    throw e;
  }
}

// Articles de boutique (petits vendeurs) : table ajoutée après le lancement,
// créée automatiquement au démarrage si elle n'existe pas encore. Purement
// additive : les annonces et comptes existants ne sont pas touchés.
if (pool) {
  pool.query(
    `CREATE TABLE IF NOT EXISTS listing_items (
       id SERIAL PRIMARY KEY,
       listing_id INTEGER REFERENCES listings(id) ON DELETE CASCADE,
       position INTEGER NOT NULL DEFAULT 0,
       name TEXT NOT NULL,
       price_fbu INTEGER NOT NULL,
       mime TEXT,
       data_base64 TEXT
     )`
  ).catch((err) => {
    console.error('Création de la table listing_items impossible :', err.message);
  });
  // Compteur de visiteurs par jour (ajouté après le lancement, additif).
  pool.query(
    `CREATE TABLE IF NOT EXISTS daily_visitors (
       visit_date DATE NOT NULL,
       visitor_id TEXT NOT NULL,
       PRIMARY KEY (visit_date, visitor_id)
     )`
  ).catch((err) => {
    console.error('Création de la table daily_visitors impossible :', err.message);
  });
  pool.query(
    `CREATE TABLE IF NOT EXISTS daily_visit_counts (
       visit_date DATE PRIMARY KEY,
       visits INTEGER NOT NULL DEFAULT 0
     )`
  ).catch((err) => {
    console.error('Création de la table daily_visit_counts impossible :', err.message);
  });
}

// ---------------------------------------------------------------------------
// Constantes métier
// ---------------------------------------------------------------------------
const CATEGORIES = [
  'Location de maisons',
  'Maisons à vendre',
  'Parcelles à vendre',
  'Électroménager',
  'Habits',
  'Autres',
];
const LISTING_STATUSES = ['pending_payment', 'payment_declared', 'published'];
const MAX_PHOTOS = 20;
const MAX_ITEMS = 20;

// Libellés lisibles des statuts (pour le tableau de bord du vendeur).
const STATUS_LABELS = {
  pending_payment: 'En attente de paiement',
  payment_declared: 'Paiement déclaré — en attente de vérification',
  published: 'En ligne',
};

// ---------------------------------------------------------------------------
// Utilitaires
// ---------------------------------------------------------------------------

// Normalise un numéro burundais : enlève espaces, tirets et points,
// enlève l'indicatif +257 / 257, garde 8 chiffres.
function normalizePhone(raw) {
  if (raw == null) return '';
  let p = String(raw).replace(/[\s\-().]/g, '');
  if (p.startsWith('+257')) p = p.slice(4);
  else if (p.startsWith('257')) p = p.slice(3);
  else if (p.startsWith('+')) p = p.slice(1);
  return p;
}

function isValidPhone(raw) {
  return /^\d{8}$/.test(normalizePhone(raw));
}

const PHONE_ERROR =
  'Numéro invalide. Entrez un numéro burundais à 8 chiffres, par exemple 67 304 753.';

// Code unique d'annonce : MB- + 6 caractères hexadécimaux majuscules.
function generateListingCode() {
  return 'MB-' + crypto.randomBytes(3).toString('hex').toUpperCase();
}

// Mot de passe temporaire : Isoko- + 6 chiffres.
function generateTempPassword() {
  let digits = '';
  for (let i = 0; i < 6; i++) digits += crypto.randomInt(0, 10);
  return 'Isoko-' + digits;
}

// Enlève le préfixe data:...;base64, si présent (le frontend peut l'envoyer ou non).
function stripDataPrefix(data) {
  if (typeof data !== 'string') return '';
  const m = data.match(/^data:[^;]+;base64,(.*)$/);
  return m ? m[1] : data;
}

// Présentation publique d'un utilisateur (jamais le hash du mot de passe).
function publicUser(row) {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    is_admin: row.is_admin,
  };
}

// Récupère les réglages (avec les valeurs par défaut si la table est vide).
async function getSettings() {
  const { rows } = await dbQuery('SELECT key, value FROM settings');
  const map = {};
  for (const r of rows) map[r.key] = r.value;
  return {
    listing_fee_fbu: parseInt(map.listing_fee_fbu || '10000', 10),
    listing_duration_days: parseInt(map.listing_duration_days || '30', 10),
    platform_phone: map.platform_phone || '67 304 753',
  };
}

// ---------------------------------------------------------------------------
// Authentification par token (header Authorization: Bearer <token>)
// ---------------------------------------------------------------------------
async function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) {
    return res.status(401).json({ ok: false, error: 'Connectez-vous pour continuer.' });
  }
  try {
    const { rows } = await dbQuery(
      'SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = $1',
      [token]
    );
    if (rows.length === 0) {
      return res.status(401).json({ ok: false, error: 'Session expirée. Connectez-vous à nouveau.' });
    }
    req.user = rows[0];
    req.token = token;
    next();
  } catch (err) {
    next(err);
  }
}

function requireAdmin(req, res, next) {
  if (!req.user.is_admin) {
    return res.status(403).json({ ok: false, error: 'Accès réservé à l’administrateur.' });
  }
  next();
}

// Crée une session et renvoie son token.
async function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  await dbQuery('INSERT INTO sessions (token, user_id) VALUES ($1, $2)', [token, userId]);
  return token;
}

// ---------------------------------------------------------------------------
// Santé + réglages publics
// ---------------------------------------------------------------------------
app.get('/api/health', async (req, res) => {
  if (!pool) return res.json({ ok: false, error: DB_ERROR });
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true });
  } catch (err) {
    res.json({ ok: false, error: 'Base de données indisponible. Réessayez plus tard.' });
  }
});

app.get('/api/settings', requireDb, async (req, res, next) => {
  try {
    res.json({ ok: true, ...(await getSettings()) });
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// Comptes : inscription, connexion, déconnexion, mot de passe
// ---------------------------------------------------------------------------
app.post('/api/register', requireDb, async (req, res, next) => {
  try {
    const { name, phone, password } = req.body || {};
    if (!name || !String(name).trim()) {
      return res.status(400).json({ ok: false, error: 'Le nom est requis.' });
    }
    if (!isValidPhone(phone)) {
      return res.status(400).json({ ok: false, error: PHONE_ERROR });
    }
    if (!password || String(password).length < 4) {
      return res.status(400).json({ ok: false, error: 'Le mot de passe doit contenir au moins 4 caractères.' });
    }
    const normalized = normalizePhone(phone);
    const existing = await dbQuery('SELECT id FROM users WHERE phone = $1', [normalized]);
    if (existing.rows.length > 0) {
      return res.status(409).json({
        ok: false,
        error: 'Un compte existe déjà avec ce numéro de téléphone. Connectez-vous.',
      });
    }
    // Le premier compte créé devient admin.
    const count = await dbQuery('SELECT COUNT(*)::int AS n FROM users');
    const isAdmin = count.rows[0].n === 0;
    const hash = await bcrypt.hash(String(password), 10);
    const { rows } = await dbQuery(
      'INSERT INTO users (name, phone, password_hash, is_admin) VALUES ($1, $2, $3, $4) RETURNING *',
      [String(name).trim(), normalized, hash, isAdmin]
    );
    const user = rows[0];
    const token = await createSession(user.id);
    res.status(201).json({ ok: true, user: publicUser(user), token });
  } catch (err) {
    next(err);
  }
});

app.post('/api/login', requireDb, async (req, res, next) => {
  try {
    const { phone, password } = req.body || {};
    if (!isValidPhone(phone)) {
      return res.status(400).json({ ok: false, error: PHONE_ERROR });
    }
    const normalized = normalizePhone(phone);
    const { rows } = await dbQuery('SELECT * FROM users WHERE phone = $1', [normalized]);
    if (rows.length === 0) {
      return res.status(404).json({ ok: false, error: 'Aucun compte avec ce numéro.' });
    }
    const user = rows[0];
    const ok = await bcrypt.compare(String(password || ''), user.password_hash);
    if (!ok) {
      return res.status(401).json({ ok: false, error: 'Mot de passe incorrect.' });
    }
    const token = await createSession(user.id);
    res.json({
      ok: true,
      user: publicUser(user),
      token,
      must_change_password: user.must_change_password,
    });
  } catch (err) {
    next(err);
  }
});

app.post('/api/logout', requireDb, auth, async (req, res, next) => {
  try {
    await dbQuery('DELETE FROM sessions WHERE token = $1', [req.token]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

app.get('/api/me', requireDb, auth, (req, res) => {
  res.json({
    ok: true,
    user: publicUser(req.user),
    must_change_password: req.user.must_change_password,
  });
});

app.post('/api/change-password', requireDb, auth, async (req, res, next) => {
  try {
    const { current_password, new_password } = req.body || {};
    if (!new_password || String(new_password).length < 4) {
      return res.status(400).json({ ok: false, error: 'Le nouveau mot de passe doit contenir au moins 4 caractères.' });
    }
    const ok = await bcrypt.compare(String(current_password || ''), req.user.password_hash);
    if (!ok) {
      return res.status(401).json({ ok: false, error: 'Mot de passe incorrect.' });
    }
    const hash = await bcrypt.hash(String(new_password), 10);
    await dbQuery(
      'UPDATE users SET password_hash = $1, must_change_password = FALSE WHERE id = $2',
      [hash, req.user.id]
    );
    // Le mot de passe temporaire n'est plus valable une fois changé.
    await dbQuery(
      "UPDATE password_reset_requests SET temp_password = NULL WHERE user_id = $1 AND status = 'approved'",
      [req.user.id]
    );
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// Mot de passe oublié : demande → approbation admin → mot de passe temporaire
// ---------------------------------------------------------------------------
app.post('/api/request-password-reset', requireDb, async (req, res, next) => {
  try {
    const { phone } = req.body || {};
    // On répond toujours ok, même si le numéro n'existe pas (on ne révèle rien).
    if (isValidPhone(phone)) {
      const normalized = normalizePhone(phone);
      const { rows } = await dbQuery('SELECT id FROM users WHERE phone = $1', [normalized]);
      if (rows.length > 0) {
        const userId = rows[0].id;
        // Une seule demande en attente par utilisateur : pas de doublon.
        const pending = await dbQuery(
          "SELECT id FROM password_reset_requests WHERE user_id = $1 AND status = 'pending'",
          [userId]
        );
        if (pending.rows.length === 0) {
          await dbQuery(
            'INSERT INTO password_reset_requests (user_id, phone) VALUES ($1, $2)',
            [userId, normalized]
          );
        }
      }
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

app.get('/api/admin/reset-requests', requireDb, auth, requireAdmin, async (req, res, next) => {
  try {
    const { rows } = await dbQuery(
      `SELECT r.id, r.user_id, r.phone, r.status, r.temp_password, r.created_at, r.resolved_at,
              u.name AS user_name
       FROM password_reset_requests r
       JOIN users u ON u.id = r.user_id
       WHERE r.status IN ('pending', 'approved')
       ORDER BY r.created_at DESC
       LIMIT 100`
    );
    res.json({ ok: true, requests: rows });
  } catch (err) {
    next(err);
  }
});

app.post('/api/admin/reset-requests/:id/approve', requireDb, auth, requireAdmin, async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { rows } = await dbQuery(
      "SELECT * FROM password_reset_requests WHERE id = $1 AND status = 'pending'",
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ ok: false, error: 'Demande introuvable ou déjà traitée.' });
    }
    const request = rows[0];
    const tempPassword = generateTempPassword();
    const hash = await bcrypt.hash(tempPassword, 10);
    await dbQuery(
      'UPDATE users SET password_hash = $1, must_change_password = TRUE WHERE id = $2',
      [hash, request.user_id]
    );
    // Les anciennes sessions sont invalidées : l'utilisateur doit se reconnecter
    // avec le mot de passe temporaire.
    await dbQuery('DELETE FROM sessions WHERE user_id = $1', [request.user_id]);
    await dbQuery(
      "UPDATE password_reset_requests SET status = 'approved', temp_password = $1, resolved_at = NOW() WHERE id = $2",
      [tempPassword, id]
    );
    // Le temporaire est affiché à l'admin, qui le communique par téléphone.
    res.json({ ok: true, temp_password: tempPassword });
  } catch (err) {
    next(err);
  }
});

app.post('/api/admin/reset-requests/:id/ignore', requireDb, auth, requireAdmin, async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { rowCount } = await dbQuery(
      "UPDATE password_reset_requests SET status = 'ignored', resolved_at = NOW() WHERE id = $1 AND status = 'pending'",
      [id]
    );
    if (rowCount === 0) {
      return res.status(404).json({ ok: false, error: 'Demande introuvable ou déjà traitée.' });
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// Réglages (admin)
// ---------------------------------------------------------------------------
app.put('/api/admin/settings', requireDb, auth, requireAdmin, async (req, res, next) => {
  try {
    const { listing_fee_fbu, listing_duration_days, platform_phone } = req.body || {};
    const fee = parseInt(listing_fee_fbu, 10);
    const days = parseInt(listing_duration_days, 10);
    if (!Number.isInteger(fee) || fee <= 0) {
      return res.status(400).json({ ok: false, error: 'Le frais par annonce doit être un nombre entier supérieur à 0.' });
    }
    if (!Number.isInteger(days) || days <= 0) {
      return res.status(400).json({ ok: false, error: 'La durée en jours doit être un nombre entier supérieur à 0.' });
    }
    if (!platform_phone || !String(platform_phone).trim()) {
      return res.status(400).json({ ok: false, error: 'Le numéro de la plateforme est requis.' });
    }
    await dbQuery(
      `INSERT INTO settings (key, value) VALUES
         ('listing_fee_fbu', $1), ('listing_duration_days', $2), ('platform_phone', $3)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
      [String(fee), String(days), String(platform_phone).trim()]
    );
    res.json({ ok: true, ...(await getSettings()) });
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// Annonces — helpers
// ---------------------------------------------------------------------------

// Valide les champs d'une annonce. Renvoie une erreur (string) ou null.
function validateListingInput(body) {
  const { title, category, description, price_fbu, city, address, phone, photos, items } = body || {};
  if (!title || !String(title).trim()) return 'Le titre est requis.';
  if (!CATEGORIES.includes(category)) return 'Catégorie invalide.';
  if (!description || !String(description).trim()) return 'La description est requise.';
  const price = parseInt(price_fbu, 10);
  if (!Number.isInteger(price) || price <= 0) return 'Le prix doit être un nombre entier supérieur à 0.';
  if (!city || !String(city).trim()) return 'La ville est requise.';
  if (!address || !String(address).trim()) return 'L’adresse ou le quartier est requis.';
  if (!isValidPhone(phone)) return PHONE_ERROR;
  if (photos !== undefined) {
    if (!Array.isArray(photos)) return 'Les photos doivent être une liste.';
    if (photos.length > MAX_PHOTOS) return `Maximum ${MAX_PHOTOS} photos par annonce.`;
    for (const p of photos) {
      if (!p || typeof p.data !== 'string' || !p.data.trim()) return 'Chaque photo doit contenir des données.';
      if (!p.mime || typeof p.mime !== 'string' || !p.mime.startsWith('image/')) {
        return 'Chaque photo doit être une image.';
      }
    }
  }
  if (items !== undefined) {
    if (!Array.isArray(items)) return 'Les articles doivent être une liste.';
    if (items.length > MAX_ITEMS) return `Maximum ${MAX_ITEMS} articles par annonce.`;
    for (const it of items) {
      if (!it || !String(it.name || '').trim()) return 'Chaque article doit avoir un nom.';
      if (String(it.name).trim().length > 120) return 'Le nom d’un article est trop long (120 caractères maximum).';
      const itemPrice = parseInt(it.price_fbu, 10);
      if (!Number.isInteger(itemPrice) || itemPrice <= 0) {
        return 'Chaque article doit avoir un prix entier supérieur à 0.';
      }
      if (it.photo !== undefined && it.photo !== null) {
        if (typeof it.photo.data !== 'string' || !it.photo.data.trim()) {
          return 'La photo d’un article doit contenir des données.';
        }
        if (!it.photo.mime || typeof it.photo.mime !== 'string' || !it.photo.mime.startsWith('image/')) {
          return 'La photo d’un article doit être une image.';
        }
      }
    }
  }
  return null;
}

// Insère les photos d'une annonce (base64, en base).
async function insertPhotos(listingId, photos) {
  for (let i = 0; i < (photos || []).length; i++) {
    const p = photos[i];
    await dbQuery(
      'INSERT INTO listing_photos (listing_id, position, mime, data_base64) VALUES ($1, $2, $3, $4)',
      [listingId, i, p.mime, stripDataPrefix(p.data)]
    );
  }
}

// Charge les photos d'une ou plusieurs annonces, groupées par listing_id.
async function loadPhotos(listingIds) {
  if (listingIds.length === 0) return {};
  const { rows } = await dbQuery(
    'SELECT listing_id, mime, data_base64 AS data FROM listing_photos WHERE listing_id = ANY($1) ORDER BY listing_id, position',
    [listingIds]
  );
  const byListing = {};
  for (const r of rows) {
    (byListing[r.listing_id] = byListing[r.listing_id] || []).push({ mime: r.mime, data: r.data });
  }
  return byListing;
}

// Insère les articles de boutique d'une annonce (nom, prix, photo facultative).
async function insertItems(listingId, items) {
  for (let i = 0; i < (items || []).length; i++) {
    const it = items[i];
    await dbQuery(
      `INSERT INTO listing_items (listing_id, position, name, price_fbu, mime, data_base64)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        listingId, i, String(it.name).trim(), parseInt(it.price_fbu, 10),
        it.photo ? it.photo.mime : null,
        it.photo ? stripDataPrefix(it.photo.data) : null,
      ]
    );
  }
}

// Charge les articles de boutique d'une annonce, dans l'ordre saisi.
// Tolérant : si la table n'existe pas encore, renvoie une liste vide plutôt
// que de casser la page de l'annonce.
async function loadItems(listingId) {
  try {
    const { rows } = await dbQuery(
      `SELECT name, price_fbu, mime, data_base64 AS data
       FROM listing_items WHERE listing_id = $1 ORDER BY position`,
      [listingId]
    );
    return rows.map((r) => ({
      name: r.name,
      price_fbu: r.price_fbu,
      photo: r.data ? { mime: r.mime, data: r.data } : null,
    }));
  } catch (err) {
    console.error('Lecture des articles impossible :', err.message);
    return [];
  }
}

// ---------------------------------------------------------------------------
// Annonces — création et consultation publique
// ---------------------------------------------------------------------------
app.post('/api/listings', requireDb, auth, async (req, res, next) => {
  try {
    const error = validateListingInput(req.body);
    if (error) return res.status(400).json({ ok: false, error });
    const { title, category, description, price_fbu, city, address, phone, photos, items } = req.body;
    // Code unique : on réessaie en cas de collision (très rare).
    let listing = null;
    for (let attempt = 0; attempt < 5 && !listing; attempt++) {
      const code = generateListingCode();
      try {
        const { rows } = await dbQuery(
          `INSERT INTO listings (code, user_id, title, category, description, price_fbu, city, address, phone, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'pending_payment') RETURNING *`,
          [
            code, req.user.id, String(title).trim(), category, String(description).trim(),
            parseInt(price_fbu, 10), String(city).trim(), String(address).trim(), normalizePhone(phone),
          ]
        );
        listing = rows[0];
      } catch (err) {
        // Collision sur le code unique : on réessaie avec un nouveau code.
        if (err.message && err.message.includes('code')) continue;
        throw err;
      }
    }
    if (!listing) {
      return res.status(500).json({ ok: false, error: 'Impossible de créer l’annonce. Réessayez.' });
    }
    await insertPhotos(listing.id, photos || []);
    await insertItems(listing.id, items || []);
    const photosByListing = await loadPhotos([listing.id]);
    res.status(201).json({
      ok: true,
      listing: {
        ...listing,
        status_label: STATUS_LABELS[listing.status],
        photos: photosByListing[listing.id] || [],
        items: await loadItems(listing.id),
      },
    });
  } catch (err) {
    next(err);
  }
});

// Annonces publiques : publiées et non expirées, recherche et filtres.
app.get('/api/listings', requireDb, async (req, res, next) => {
  try {
    const { q, city, category } = req.query;
    const conditions = ["status = 'published'", 'expires_at > NOW()'];
    const params = [];
    if (q && String(q).trim()) {
      params.push('%' + String(q).trim() + '%');
      conditions.push(`(title ILIKE $${params.length} OR description ILIKE $${params.length})`);
    }
    if (city && String(city).trim()) {
      params.push(String(city).trim());
      conditions.push(`city = $${params.length}`);
    }
    if (category && CATEGORIES.includes(String(category))) {
      params.push(String(category));
      conditions.push(`category = $${params.length}`);
    }
    const { rows } = await dbQuery(
      `SELECT id, code, title, category, description, price_fbu, city, address, phone,
              published_at, expires_at
       FROM listings WHERE ${conditions.join(' AND ')} ORDER BY published_at DESC`,
      params
    );
    const photosByListing = await loadPhotos(rows.map((r) => r.id));
    const { rows: cityRows } = await dbQuery(
      "SELECT DISTINCT city FROM listings WHERE status = 'published' AND expires_at > NOW() ORDER BY city"
    );
    res.json({
      ok: true,
      listings: rows.map((r) => ({ ...r, photos: photosByListing[r.id] || [] })),
      cities: cityRows.map((r) => r.city),
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/listings/:id', requireDb, async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { rows } = await dbQuery(
      `SELECT id, code, title, category, description, price_fbu, city, address, phone,
              published_at, expires_at
       FROM listings WHERE id = $1 AND status = 'published' AND expires_at > NOW()`,
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ ok: false, error: 'Annonce introuvable.' });
    }
    const photosByListing = await loadPhotos([id]);
    res.json({
      ok: true,
      listing: { ...rows[0], photos: photosByListing[id] || [], items: await loadItems(id) },
    });
  } catch (err) {
    next(err);
  }
});

// Mes annonces (tous statuts, avec la référence de transaction et le statut lisible).
app.get('/api/my-listings', requireDb, auth, async (req, res, next) => {
  try {
    const { rows } = await dbQuery(
      `SELECT id, code, title, category, description, price_fbu, city, address, phone,
              status, transaction_ref, published_at, expires_at, created_at
       FROM listings WHERE user_id = $1 ORDER BY created_at DESC`,
      [req.user.id]
    );
    const photosByListing = await loadPhotos(rows.map((r) => r.id));
    res.json({
      ok: true,
      listings: rows.map((r) => ({
        ...r,
        status_label: STATUS_LABELS[r.status] || r.status,
        photos: photosByListing[r.id] || [],
      })),
    });
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// Paiement d'une annonce (déclaration par le vendeur)
// ---------------------------------------------------------------------------
app.post('/api/listings/:id/declare-payment', requireDb, auth, async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { transaction_ref, screenshot } = req.body || {};
    if (!transaction_ref || !String(transaction_ref).trim()) {
      return res.status(400).json({ ok: false, error: 'La référence de la transaction est requise.' });
    }
    if (screenshot !== undefined && screenshot !== null) {
      if (!screenshot.data || typeof screenshot.data !== 'string' || !screenshot.data.trim()) {
        return res.status(400).json({ ok: false, error: 'La capture d’écran est invalide.' });
      }
      if (!screenshot.mime || !String(screenshot.mime).startsWith('image/')) {
        return res.status(400).json({ ok: false, error: 'La capture d’écran doit être une image.' });
      }
    }
    const { rows } = await dbQuery('SELECT * FROM listings WHERE id = $1', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ ok: false, error: 'Annonce introuvable.' });
    }
    const listing = rows[0];
    if (listing.user_id !== req.user.id) {
      return res.status(403).json({ ok: false, error: 'Cette annonce ne vous appartient pas.' });
    }
    if (listing.status !== 'pending_payment') {
      return res.status(400).json({ ok: false, error: 'Le paiement de cette annonce a déjà été déclaré.' });
    }
    const screenshotBase64 = screenshot ? stripDataPrefix(screenshot.data) : null;
    const screenshotMime = screenshot ? String(screenshot.mime) : null;
    await dbQuery(
      `UPDATE listings SET status = 'payment_declared', transaction_ref = $1,
         payment_screenshot_base64 = $2, payment_screenshot_mime = $3, updated_at = NOW() WHERE id = $4`,
      [String(transaction_ref).trim(), screenshotBase64, screenshotMime, id]
    );
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Suppression d'une annonce (propriétaire ou admin).
app.delete('/api/listings/:id', requireDb, auth, async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { rows } = await dbQuery('SELECT user_id FROM listings WHERE id = $1', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ ok: false, error: 'Annonce introuvable.' });
    }
    if (rows[0].user_id !== req.user.id && !req.user.is_admin) {
      return res.status(403).json({ ok: false, error: 'Vous ne pouvez pas supprimer cette annonce.' });
    }
    await dbQuery('DELETE FROM listings WHERE id = $1', [id]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// Admin : paiements à vérifier, toutes les annonces
// ---------------------------------------------------------------------------
// Date du jour au Burundi (AAAA-MM-JJ), quel que soit le fuseau du serveur.
function burundiDate(offsetDays) {
  const d = new Date(Date.now() + (offsetDays || 0) * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Bujumbura', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(d);
}

// Compteur de visiteurs : le navigateur envoie un identifiant anonyme
// (stocké sur l'appareil) une fois par ouverture du site. On compte les
// visiteurs uniques et les visites par jour, heure du Burundi.
app.post('/api/visit', requireDb, async (req, res, next) => {
  try {
    const visitorId = String((req.body || {}).visitor_id || '');
    if (!/^[A-Za-z0-9-]{8,64}$/.test(visitorId)) {
      return res.status(400).json({ ok: false, error: 'Identifiant visiteur invalide.' });
    }
    const today = burundiDate(0);
    await dbQuery(
      `INSERT INTO daily_visitors (visit_date, visitor_id)
       VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [today, visitorId]
    );
    await dbQuery(
      `INSERT INTO daily_visit_counts (visit_date, visits)
       VALUES ($1, 1)
       ON CONFLICT (visit_date) DO UPDATE SET visits = daily_visit_counts.visits + 1`,
      [today]
    );
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Visiteurs des 7 derniers jours (aujourd'hui inclus), pour l'admin.
app.get('/api/admin/visitors', requireDb, auth, requireAdmin, async (req, res, next) => {
  try {
    const dates = [];
    for (let i = 0; i < 7; i++) dates.push(burundiDate(-i));
    const oldest = dates[dates.length - 1];
    const uniquesRows = (await dbQuery(
      `SELECT visit_date, COUNT(*) AS uniques FROM daily_visitors
       WHERE visit_date >= $1 GROUP BY visit_date`,
      [oldest]
    )).rows;
    const countsRows = (await dbQuery(
      `SELECT visit_date, visits FROM daily_visit_counts WHERE visit_date >= $1`,
      [oldest]
    )).rows;
    const key = (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v).slice(0, 10));
    const uniquesByDate = {};
    uniquesRows.forEach((r) => { uniquesByDate[key(r.visit_date)] = Number(r.uniques); });
    const visitsByDate = {};
    countsRows.forEach((r) => { visitsByDate[key(r.visit_date)] = Number(r.visits); });
    res.json({
      ok: true,
      days: dates.map((date) => ({
        date,
        uniques: uniquesByDate[date] || 0,
        visits: visitsByDate[date] || 0,
      })),
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/admin/payments', requireDb, auth, requireAdmin, async (req, res, next) => {
  try {
    const { rows } = await dbQuery(
      `SELECT l.*, u.name AS seller_name, u.phone AS seller_phone
       FROM listings l JOIN users u ON u.id = l.user_id
       WHERE l.status = 'payment_declared' ORDER BY l.created_at ASC`
    );
    // La capture est renvoyée sous forme d'objet { mime, data }, comme les photos,
    // pour que le frontend puisse l'afficher (le client envoie toujours du JPEG).
    res.json({
      ok: true,
      payments: rows.map((r) => ({
        ...r,
        payment_screenshot: r.payment_screenshot_base64
          ? { mime: r.payment_screenshot_mime || 'image/jpeg', data: r.payment_screenshot_base64 }
          : null,
      })),
    });
  } catch (err) {
    next(err);
  }
});

app.post('/api/admin/payments/:id/verify', requireDb, auth, requireAdmin, async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    // L'admin peut publier après déclaration du vendeur, ou directement
    // s'il a déjà reçu l'argent mais que le vendeur n'a pas déclaré.
    const { rows } = await dbQuery(
      "SELECT * FROM listings WHERE id = $1 AND status IN ('payment_declared', 'pending_payment')",
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ ok: false, error: 'Paiement introuvable ou déjà traité.' });
    }
    const settings = await getSettings();
    const { rows: updated } = await dbQuery(
      `UPDATE listings SET status = 'published', published_at = NOW(),
         expires_at = NOW() + ($1 || ' days')::interval, updated_at = NOW()
       WHERE id = $2 RETURNING *`,
      [String(settings.listing_duration_days), id]
    );
    res.json({ ok: true, listing: updated[0] });
  } catch (err) {
    next(err);
  }
});

app.post('/api/admin/payments/:id/reject', requireDb, auth, requireAdmin, async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { rowCount } = await dbQuery(
      `UPDATE listings SET status = 'pending_payment', transaction_ref = NULL,
         payment_screenshot_base64 = NULL, payment_screenshot_mime = NULL, updated_at = NOW()
       WHERE id = $1 AND status = 'payment_declared'`,
      [id]
    );
    if (rowCount === 0) {
      return res.status(404).json({ ok: false, error: 'Paiement introuvable ou déjà traité.' });
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

app.get('/api/admin/listings', requireDb, auth, requireAdmin, async (req, res, next) => {
  try {
    const { rows } = await dbQuery(
      `SELECT l.*, u.name AS seller_name, u.phone AS seller_phone
       FROM listings l JOIN users u ON u.id = l.user_id
       ORDER BY l.created_at DESC`
    );
    res.json({
      ok: true,
      listings: rows.map((r) => ({
        ...r,
        status_label: STATUS_LABELS[r.status] || r.status,
      })),
    });
  } catch (err) {
    next(err);
  }
});

app.delete('/api/admin/listings/:id', requireDb, auth, requireAdmin, async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { rowCount } = await dbQuery('DELETE FROM listings WHERE id = $1', [id]);
    if (rowCount === 0) {
      return res.status(404).json({ ok: false, error: 'Annonce introuvable.' });
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// Fichiers statiques (le frontend) + gestion des erreurs
// ---------------------------------------------------------------------------
app.use(express.static(path.join(__dirname, 'public')));

// Toute route /api/* inconnue.
app.use('/api', (req, res) => {
  res.status(404).json({ ok: false, error: 'Route inconnue.' });
});

// Erreurs : message clair en français, jamais de détail technique exposé.
app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || 500;
  const message = err.status
    ? err.message
    : 'Une erreur est arrivée. Réessayez.';
  res.status(status).json({ ok: false, error: message });
});

app.listen(PORT, () => {
  console.log(`Mimshach Isoko : serveur démarré sur le port ${PORT}`);
  if (!hasDb) {
    console.log('DATABASE_URL non défini : les routes /api/* répondront une erreur, la page d’accueil reste servie.');
  }
});
