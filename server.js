require('dotenv').config();
const express = require('express');
const multer = require('multer');
const cookieParser = require('cookie-parser');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const app = express();
const PORT = process.env.PORT || 3000;

// Admin credentials (override via environment variables in production)
const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASS = process.env.ADMIN_PASS || 'admin123';
const SESSION_SECRET = process.env.SESSION_SECRET || 'sss-idcard-secret-key-2026';

// Supabase configuration (optional: falls back to local JSON/uploads if not set)
const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const SUPABASE_BUCKET = process.env.SUPABASE_BUCKET || 'idcard-photos';
const useSupabase = Boolean(SUPABASE_URL && SUPABASE_KEY);

const supabase = useSupabase
  ? createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } })
  : null;

// Local directories (use /tmp on Vercel if Supabase env is not set yet)
const WRITABLE_BASE = process.env.VERCEL ? '/tmp' : __dirname;
const DATA_DIR = path.join(WRITABLE_BASE, 'data');
const UPLOADS_DIR = path.join(WRITABLE_BASE, 'uploads');
const PUBLIC_DIR = path.join(__dirname, 'public');

if (!fs.existsSync(PUBLIC_DIR)) fs.mkdirSync(PUBLIC_DIR, { recursive: true });
if (!useSupabase) {
  [DATA_DIR, UPLOADS_DIR].forEach((dir) => {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  });
}

const CARDS_FILE = path.join(DATA_DIR, 'idcards.json');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');

const DEFAULT_SETTINGS = {
  companyName: 'PT SARANA SUKSES SEJAHTERA',
  pjoTitle: 'PENANGGUNG JAWAB OPERASIONAL',
  pjoName: 'DEDHI HARYONO',
  safetyTextLine1: 'UTAMAKAN KESELAMATAN',
  safetyTextLine2: 'DAN KESEHATAN KERJA',
  officeLine1: 'Office : Ruko Galeri Niaga mediterania 1 Jl. Pantai Indah Kapuk',
  officeLine2: 'Utara II Blok I-8D Jakarta 14460',
  officeLine3: 'Jakarta',
  signatureImage: '',
  stampImage: ''
};

const DEFAULT_CARDS = [
  {
    id: 'sample-001',
    nama: 'NUR AZIZAH FAUZIYAH',
    jabatan: 'ADMIN HCGA',
    departemen: 'HCGA',
    nik: '1261040145',
    foto: '',
    status: 'approved',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

function readJson(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, JSON.stringify(fallback, null, 2), 'utf8');
      return JSON.parse(JSON.stringify(fallback));
    }
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (err) {
    console.error(`Error reading ${filePath}:`, err);
    return JSON.parse(JSON.stringify(fallback));
  }
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

if (!useSupabase) {
  readJson(CARDS_FILE, DEFAULT_CARDS);
  readJson(SETTINGS_FILE, DEFAULT_SETTINGS);
}

// Multer memory storage (works seamlessly for both Supabase Storage and local disk)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Hanya file gambar (JPG, PNG, WEBP) yang diperbolehkan.'));
    }
  }
});

// ---------------- STORAGE HELPERS ----------------

async function saveUploadedFile(file) {
  if (!file) return '';
  const ext = path.extname(file.originalname).toLowerCase();
  const safeExt = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext) ? ext : '.jpg';
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${safeExt}`;

  if (useSupabase) {
    const { error } = await supabase.storage
      .from(SUPABASE_BUCKET)
      .upload(filename, file.buffer, {
        contentType: file.mimetype || 'image/jpeg',
        upsert: false
      });
    if (error) throw new Error(`Gagal upload ke Supabase Storage: ${error.message}`);
    const { data } = supabase.storage.from(SUPABASE_BUCKET).getPublicUrl(filename);
    return data.publicUrl;
  }

  fs.writeFileSync(path.join(UPLOADS_DIR, filename), file.buffer);
  return `/uploads/${filename}`;
}

async function deleteUploadedFile(fileUrl) {
  if (!fileUrl) return;
  if (useSupabase) {
    const marker = `/storage/v1/object/public/${SUPABASE_BUCKET}/`;
    const idx = fileUrl.indexOf(marker);
    if (idx !== -1) {
      const objectPath = decodeURIComponent(fileUrl.slice(idx + marker.length));
      await supabase.storage.from(SUPABASE_BUCKET).remove([objectPath]);
    }
    return;
  }

  if (fileUrl.startsWith('/uploads/')) {
    const localPath = path.join(UPLOADS_DIR, path.basename(fileUrl));
    fs.unlink(localPath, () => {});
  }
}

// ---------------- DATABASE HELPERS ----------------

function mapRowToCard(row) {
  return {
    id: row.id,
    nama: row.nama,
    jabatan: row.jabatan,
    departemen: row.departemen,
    nik: row.nik,
    foto: row.foto || '',
    status: row.status || 'pending',
    createdAt: row.created_at || row.createdAt,
    updatedAt: row.updated_at || row.updatedAt
  };
}

function mapRowToSettings(row) {
  if (!row) return { ...DEFAULT_SETTINGS };
  return {
    companyName: row.company_name ?? DEFAULT_SETTINGS.companyName,
    pjoTitle: row.pjo_title ?? DEFAULT_SETTINGS.pjoTitle,
    pjoName: row.pjo_name ?? DEFAULT_SETTINGS.pjoName,
    safetyTextLine1: row.safety_text_line1 ?? DEFAULT_SETTINGS.safetyTextLine1,
    safetyTextLine2: row.safety_text_line2 ?? DEFAULT_SETTINGS.safetyTextLine2,
    officeLine1: row.office_line1 ?? DEFAULT_SETTINGS.officeLine1,
    officeLine2: row.office_line2 ?? DEFAULT_SETTINGS.officeLine2,
    officeLine3: row.office_line3 ?? DEFAULT_SETTINGS.officeLine3,
    signatureImage: row.signature_image ?? '',
    stampImage: row.stamp_image ?? '',
    adminUsername: row.admin_username || '',
    adminPasswordHash: row.admin_password_hash || ''
  };
}

async function dbListCards({ search = '', departemen = '', status = '' }) {
  if (useSupabase) {
    let query = supabase
      .from('idcards')
      .select('*')
      .order('created_at', { ascending: false });

    if (status) query = query.eq('status', status);
    if (departemen) query = query.ilike('departemen', departemen);

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    let cards = (data || []).map(mapRowToCard);
    if (search) {
      const s = search.toLowerCase();
      cards = cards.filter(
        (c) =>
          c.nama.toLowerCase().includes(s) ||
          c.nik.toLowerCase().includes(s) ||
          c.jabatan.toLowerCase().includes(s) ||
          c.departemen.toLowerCase().includes(s)
      );
    }
    return cards;
  }

  const cards = readJson(CARDS_FILE, DEFAULT_CARDS);
  const s = search.toLowerCase();
  const d = departemen.toLowerCase();
  const st = status.toLowerCase();
  return cards.filter((c) => {
    const matchSearch =
      !s ||
      c.nama.toLowerCase().includes(s) ||
      c.nik.toLowerCase().includes(s) ||
      c.jabatan.toLowerCase().includes(s) ||
      c.departemen.toLowerCase().includes(s);
    const matchDept = !d || c.departemen.toLowerCase() === d;
    const matchStatus = !st || (c.status || 'pending').toLowerCase() === st;
    return matchSearch && matchDept && matchStatus;
  });
}

async function dbGetCard(id) {
  if (useSupabase) {
    const { data, error } = await supabase.from('idcards').select('*').eq('id', id).maybeSingle();
    if (error) throw new Error(error.message);
    return data ? mapRowToCard(data) : null;
  }
  const cards = readJson(CARDS_FILE, DEFAULT_CARDS);
  return cards.find((c) => c.id === id) || null;
}

async function dbCreateCard(card) {
  if (useSupabase) {
    const { data, error } = await supabase
      .from('idcards')
      .insert({
        id: card.id,
        nama: card.nama,
        jabatan: card.jabatan,
        departemen: card.departemen,
        nik: card.nik,
        foto: card.foto,
        status: card.status,
        created_at: card.createdAt,
        updated_at: card.updatedAt
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return mapRowToCard(data);
  }

  const cards = readJson(CARDS_FILE, DEFAULT_CARDS);
  cards.unshift(card);
  writeJson(CARDS_FILE, cards);
  return card;
}

async function dbUpdateCard(id, patch) {
  if (useSupabase) {
    const { data, error } = await supabase
      .from('idcards')
      .update({
        nama: patch.nama,
        jabatan: patch.jabatan,
        departemen: patch.departemen,
        nik: patch.nik,
        foto: patch.foto,
        status: patch.status,
        updated_at: patch.updatedAt
      })
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return mapRowToCard(data);
  }

  const cards = readJson(CARDS_FILE, DEFAULT_CARDS);
  const idx = cards.findIndex((c) => c.id === id);
  if (idx === -1) return null;
  cards[idx] = { ...cards[idx], ...patch };
  writeJson(CARDS_FILE, cards);
  return cards[idx];
}

async function dbDeleteCard(id) {
  if (useSupabase) {
    const { error } = await supabase.from('idcards').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return true;
  }

  const cards = readJson(CARDS_FILE, DEFAULT_CARDS);
  const idx = cards.findIndex((c) => c.id === id);
  if (idx === -1) return false;
  cards.splice(idx, 1);
  writeJson(CARDS_FILE, cards);
  return true;
}

async function dbGetSettings() {
  if (useSupabase) {
    const { data, error } = await supabase.from('settings').select('*').eq('id', 1).maybeSingle();
    if (error) throw new Error(error.message);
    return mapRowToSettings(data);
  }
  return readJson(SETTINGS_FILE, DEFAULT_SETTINGS);
}

async function dbUpdateSettings(updated) {
  if (useSupabase) {
    const payload = {
      id: 1,
      company_name: updated.companyName,
      pjo_title: updated.pjoTitle,
      pjo_name: updated.pjoName,
      safety_text_line1: updated.safetyTextLine1,
      safety_text_line2: updated.safetyTextLine2,
      office_line1: updated.officeLine1,
      office_line2: updated.officeLine2,
      office_line3: updated.officeLine3,
      signature_image: updated.signatureImage,
      stamp_image: updated.stampImage || '',
      updated_at: new Date().toISOString()
    };
    if (updated.adminUsername !== undefined) payload.admin_username = updated.adminUsername || null;
    if (updated.adminPasswordHash !== undefined) payload.admin_password_hash = updated.adminPasswordHash || null;

    const { data, error } = await supabase
      .from('settings')
      .upsert(payload)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return mapRowToSettings(data);
  }

  writeJson(SETTINGS_FILE, updated);
  return updated;
}

// ---------------- MIDDLEWARE & AUTH ----------------

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
if (!useSupabase) {
  app.use('/uploads', express.static(UPLOADS_DIR));
}
app.use(express.static(PUBLIC_DIR));

function signToken(username) {
  const payload = Buffer.from(JSON.stringify({ u: username, iat: Date.now() })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  if (sig.length !== expectedSig.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) return null;
  try {
    return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function verifyPassword(password, storedHash, fallbackPlain) {
  if (storedHash && storedHash.startsWith('scrypt:')) {
    const [, salt, hex] = storedHash.split(':');
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(hex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  }
  return password === fallbackPlain;
}

async function getEffectiveCredentials() {
  try {
    const settings = await dbGetSettings();
    return {
      username: settings.adminUsername || ADMIN_USER,
      passwordHash: settings.adminPasswordHash || '',
      settings
    };
  } catch {
    return { username: ADMIN_USER, passwordHash: '', settings: null };
  }
}

async function requireAdmin(req, res, next) {
  const session = verifyToken(req.cookies?.admin_session);
  if (!session) {
    return res.status(401).json({ error: 'Akses ditolak. Silakan login sebagai Admin.' });
  }
  const creds = await getEffectiveCredentials();
  if (session.u !== creds.username) {
    return res.status(401).json({ error: 'Sesi tidak valid. Silakan login ulang.' });
  }
  req.admin = session;
  next();
}

// ---------------- AUTH ROUTES ----------------

app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body || {};
    const creds = await getEffectiveCredentials();
    if (username === creds.username && verifyPassword(password || '', creds.passwordHash, ADMIN_PASS)) {
      const token = signToken(username);
      res.cookie('admin_session', token, {
        httpOnly: true,
        sameSite: 'lax',
        maxAge: 24 * 60 * 60 * 1000
      });
      return res.json({ ok: true, username });
    }
    return res.status(401).json({ error: 'Username atau password salah.' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/logout', (req, res) => {
  res.clearCookie('admin_session');
  res.json({ ok: true });
});

app.get('/api/auth/me', async (req, res) => {
  const session = verifyToken(req.cookies?.admin_session);
  if (!session) return res.json({ authenticated: false });
  const creds = await getEffectiveCredentials();
  if (session.u !== creds.username) return res.json({ authenticated: false });
  res.json({ authenticated: true, username: session.u });
});

app.put('/api/auth/credentials', requireAdmin, async (req, res) => {
  try {
    const currentPassword = req.body.currentPassword || '';
    const newUsername = (req.body.newUsername || '').trim();
    const newPassword = req.body.newPassword || '';

    if (!currentPassword || !newUsername || !newPassword) {
      return res.status(400).json({ error: 'Semua field wajib diisi.' });
    }
    if (newUsername.length < 3) {
      return res.status(400).json({ error: 'Username baru minimal 3 karakter.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Password baru minimal 6 karakter.' });
    }

    const creds = await getEffectiveCredentials();
    if (!verifyPassword(currentPassword, creds.passwordHash, ADMIN_PASS)) {
      return res.status(401).json({ error: 'Password saat ini salah.' });
    }

    const currentSettings = creds.settings || (await dbGetSettings());
    await dbUpdateSettings({
      ...currentSettings,
      adminUsername: newUsername,
      adminPasswordHash: hashPassword(newPassword)
    });

    const token = signToken(newUsername);
    res.cookie('admin_session', token, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000
    });

    res.json({ ok: true, username: newUsername, message: 'Username dan password berhasil diperbarui.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------- CARD CREATION (ADMIN ONLY) ----------------

app.post('/api/cards', requireAdmin, upload.single('foto'), async (req, res) => {
  try {
    const nama = (req.body.nama || '').trim().toUpperCase();
    const jabatan = (req.body.jabatan || '').trim().toUpperCase();
    const departemen = (req.body.departemen || '').trim().toUpperCase();
    const nik = (req.body.nik || '').trim();

    if (!nama || !jabatan || !departemen || !nik) {
      return res.status(400).json({ error: 'Semua field (Nama, Jabatan, Departemen, NIK) wajib diisi.' });
    }

    const fotoUrl = req.file ? await saveUploadedFile(req.file) : '';
    const now = new Date().toISOString();
    const newCard = await dbCreateCard({
      id: `card-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      nama,
      jabatan,
      departemen,
      nik,
      foto: fotoUrl,
      status: 'pending',
      createdAt: now,
      updatedAt: now
    });

    res.status(201).json({
      ok: true,
      message: 'Data ID Card berhasil dikirim! Silakan hubungi Admin untuk pencetakan.',
      card: {
        id: newCard.id,
        nama: newCard.nama,
        jabatan: newCard.jabatan,
        departemen: newCard.departemen,
        nik: newCard.nik
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Gagal menyimpan data.' });
  }
});

// ---------------- ADMIN ROUTES ----------------

app.get('/api/cards', requireAdmin, async (req, res) => {
  try {
    const cards = await dbListCards({
      search: (req.query.search || '').trim(),
      departemen: (req.query.departemen || '').trim(),
      status: (req.query.status || '').trim()
    });
    res.json({ cards, total: cards.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/cards/:id', requireAdmin, async (req, res) => {
  try {
    const card = await dbGetCard(req.params.id);
    if (!card) return res.status(404).json({ error: 'Data ID Card tidak ditemukan.' });
    res.json({ card });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/cards/:id', requireAdmin, upload.single('foto'), async (req, res) => {
  try {
    const existing = await dbGetCard(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Data ID Card tidak ditemukan.' });

    const nama = req.body.nama !== undefined ? req.body.nama.trim().toUpperCase() : existing.nama;
    const jabatan = req.body.jabatan !== undefined ? req.body.jabatan.trim().toUpperCase() : existing.jabatan;
    const departemen = req.body.departemen !== undefined ? req.body.departemen.trim().toUpperCase() : existing.departemen;
    const nik = req.body.nik !== undefined ? req.body.nik.trim() : existing.nik;
    const status = req.body.status !== undefined ? req.body.status.trim() : (existing.status || 'approved');

    let foto = existing.foto;
    if (req.file) {
      await deleteUploadedFile(existing.foto);
      foto = await saveUploadedFile(req.file);
    } else if (req.body.removeFoto === 'true') {
      await deleteUploadedFile(existing.foto);
      foto = '';
    }

    const updated = await dbUpdateCard(req.params.id, {
      nama,
      jabatan,
      departemen,
      nik,
      foto,
      status,
      updatedAt: new Date().toISOString()
    });

    res.json({ ok: true, card: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/cards/:id', requireAdmin, async (req, res) => {
  try {
    const existing = await dbGetCard(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Data ID Card tidak ditemukan.' });

    await deleteUploadedFile(existing.foto);
    await dbDeleteCard(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/settings', async (req, res) => {
  try {
    const settings = await dbGetSettings();
    const { adminUsername, adminPasswordHash, ...publicSettings } = settings;
    res.json({ settings: publicSettings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put(
  '/api/settings',
  requireAdmin,
  upload.fields([
    { name: 'signatureImage', maxCount: 1 },
    { name: 'stampImage', maxCount: 1 }
  ]),
  async (req, res) => {
    try {
      const current = await dbGetSettings();
      let signatureImage = current.signatureImage;
      let stampImage = current.stampImage || '';

      const sigFile = req.files?.signatureImage?.[0];
      const stampFile = req.files?.stampImage?.[0];

      if (sigFile) {
        await deleteUploadedFile(current.signatureImage);
        signatureImage = await saveUploadedFile(sigFile);
      } else if (req.body.removeSignature === 'true') {
        await deleteUploadedFile(current.signatureImage);
        signatureImage = '';
      }

      if (stampFile) {
        await deleteUploadedFile(current.stampImage);
        stampImage = await saveUploadedFile(stampFile);
      } else if (req.body.removeStamp === 'true') {
        await deleteUploadedFile(current.stampImage);
        stampImage = '';
      }

      const updated = await dbUpdateSettings({
        ...current,
        companyName: req.body.companyName ?? current.companyName,
        pjoTitle: req.body.pjoTitle ?? current.pjoTitle,
        pjoName: req.body.pjoName ?? current.pjoName,
        safetyTextLine1: req.body.safetyTextLine1 ?? current.safetyTextLine1,
        safetyTextLine2: req.body.safetyTextLine2 ?? current.safetyTextLine2,
        officeLine1: req.body.officeLine1 ?? current.officeLine1,
        officeLine2: req.body.officeLine2 ?? current.officeLine2,
        officeLine3: req.body.officeLine3 ?? current.officeLine3,
        signatureImage,
        stampImage
      });

      const { adminUsername, adminPasswordHash, ...publicSettings } = updated;
      res.json({ ok: true, settings: publicSettings });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// Page routes
app.get('/admin', (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'admin.html'));
});

app.get('/', (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: `Upload error: ${err.message}` });
  }
  if (err) {
    return res.status(400).json({ error: err.message });
  }
  next();
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server ID Card berjalan di http://localhost:${PORT}`);
    console.log(`- Mode Penyimpanan    : ${useSupabase ? 'Supabase (Postgres + Storage)' : 'Lokal (JSON + folder uploads)'}`);
    console.log(`- Halaman Form Publik : http://localhost:${PORT}/`);
    console.log(`- Halaman Admin       : http://localhost:${PORT}/admin`);
  });
}

module.exports = app;
