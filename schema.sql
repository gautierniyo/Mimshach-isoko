-- Schéma de la base Mimshach Isoko
-- À exécuter une fois sur la base Neon (ou toute base Postgres) :
--   psql "$DATABASE_URL" -f schema.sql

-- Comptes utilisateurs. Le premier compte créé devient admin (géré dans server.js).
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT UNIQUE NOT NULL, -- normalisé : 8 chiffres, sans indicatif
  password_hash TEXT NOT NULL,
  is_admin BOOLEAN DEFAULT FALSE,
  must_change_password BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Réglages modifiables par l'admin (clé / valeur texte).
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Valeurs par défaut : 10 000 FBu par annonce, 30 jours, numéro de la plateforme.
INSERT INTO settings (key, value) VALUES
  ('listing_fee_fbu', '10000'),
  ('listing_duration_days', '30'),
  ('platform_phone', '67 304 753')
ON CONFLICT (key) DO NOTHING;

-- Annonces.
-- status : pending_payment (créée, en attente de paiement),
--          payment_declared (paiement déclaré, en attente de vérification admin),
--          published (publique, visible 30 jours).
CREATE TABLE IF NOT EXISTS listings (
  id SERIAL PRIMARY KEY,
  code TEXT UNIQUE NOT NULL, -- ex. MB-1AFF7E
  user_id INTEGER REFERENCES users(id),
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  price_fbu INTEGER NOT NULL,
  city TEXT NOT NULL,
  address TEXT NOT NULL,
  phone TEXT NOT NULL, -- téléphone du vendeur, normalisé (8 chiffres)
  status TEXT NOT NULL DEFAULT 'pending_payment',
  transaction_ref TEXT,
  payment_screenshot_base64 TEXT,
  payment_screenshot_mime TEXT, -- type MIME de la capture (image/jpeg en pratique)
  published_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Photos des annonces, stockées en base64 dans Postgres (jamais sur disque).
CREATE TABLE IF NOT EXISTS listing_photos (
  id SERIAL PRIMARY KEY,
  listing_id INTEGER REFERENCES listings(id) ON DELETE CASCADE,
  position INTEGER NOT NULL DEFAULT 0,
  mime TEXT NOT NULL,
  data_base64 TEXT NOT NULL
);

-- Articles de boutique (petits vendeurs) : nom, prix et photo facultative
-- pour chaque article d'une seule annonce de boutique.
CREATE TABLE IF NOT EXISTS listing_items (
  id SERIAL PRIMARY KEY,
  listing_id INTEGER REFERENCES listings(id) ON DELETE CASCADE,
  position INTEGER NOT NULL DEFAULT 0,
  name TEXT NOT NULL,
  price_fbu INTEGER NOT NULL,
  mime TEXT,
  data_base64 TEXT
);

-- Compteur de visiteurs par jour : identifiant anonyme par appareil,
-- visiteurs uniques et nombre total de visites (heure du Burundi).
CREATE TABLE IF NOT EXISTS daily_visitors (
  visit_date DATE NOT NULL,
  visitor_id TEXT NOT NULL,
  PRIMARY KEY (visit_date, visitor_id)
);

CREATE TABLE IF NOT EXISTS daily_visit_counts (
  visit_date DATE PRIMARY KEY,
  visits INTEGER NOT NULL DEFAULT 0
);

-- Sessions : un token par connexion.
CREATE TABLE IF NOT EXISTS sessions (
  id SERIAL PRIMARY KEY,
  token TEXT UNIQUE NOT NULL,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Demandes de réinitialisation de mot de passe.
-- status : pending (en attente), approved (approuvée, temporaire généré), ignored (ignorée).
CREATE TABLE IF NOT EXISTS password_reset_requests (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  phone TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  temp_password TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

-- Messagerie interne vendeur ↔ admin, dans l'application.
-- sender_role : system (message automatique), seller, admin.
-- recipient_role : seller ou admin. transaction_reference : référence
-- Lumicash reçue par SMS (à ne pas confondre avec le code MB- de l'annonce).
CREATE TABLE IF NOT EXISTS messages (
  id SERIAL PRIMARY KEY,
  listing_id INTEGER REFERENCES listings(id) ON DELETE CASCADE,
  sender_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  sender_role TEXT NOT NULL,
  recipient_role TEXT NOT NULL,
  body TEXT NOT NULL,
  transaction_reference TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_listings_status_expires ON listings (status, expires_at);
CREATE INDEX IF NOT EXISTS idx_listings_user ON listings (user_id);
CREATE INDEX IF NOT EXISTS idx_listing_photos_listing ON listing_photos (listing_id);
CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions (token);
