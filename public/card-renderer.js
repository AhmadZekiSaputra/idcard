// Shared ID Card Renderer (Front & Back) matching PT SARANA SUKSES SEJAHTERA design

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Red Gear + Green SSS Logo SVG
function getCompanyLogoSvg(size = 64) {
  const teeth = [];
  const numTeeth = 16;
  for (let i = 0; i < numTeeth; i++) {
    const angle = (i * 360) / numTeeth;
    teeth.push(
      `<rect x="45.5" y="2" width="9" height="12" rx="1.5" fill="#dc1e1e" transform="rotate(${angle} 50 50)" />`
    );
  }
  return `
    <svg viewBox="0 0 100 100" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
      ${teeth.join('')}
      <circle cx="50" cy="50" r="38" fill="#dc1e1e" />
      <circle cx="50" cy="50" r="27" fill="#0d9b3a" />
      <!-- Stylized S-S-S monogram -->
      <path d="M50 23 V77 M23 50 H77" stroke="#dc1e1e" stroke-width="4.5" />
      <path d="M36 33 C29 33 28 43 36 45 C43 47 43 57 35 58" fill="none" stroke="#dc1e1e" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M64 33 C57 33 57 43 64 45 C71 47 71 57 63 58" fill="none" stroke="#dc1e1e" stroke-width="4.5" stroke-linecap="round"/>
      <circle cx="50" cy="50" r="8.5" fill="#0d9b3a" stroke="#dc1e1e" stroke-width="3"/>
      <text x="50" y="53.5" text-anchor="middle" font-family="Arial, sans-serif" font-weight="900" font-size="10" fill="#dc1e1e">S</text>
    </svg>
  `;
}

// Green K3 / Safety First Gear Cross SVG
function getSafetyLogoSvg(size = 40) {
  const teeth = [];
  const numTeeth = 12;
  for (let i = 0; i < numTeeth; i++) {
    const angle = (i * 360) / numTeeth;
    teeth.push(
      `<rect x="44" y="3" width="12" height="14" rx="2" fill="#0b862c" transform="rotate(${angle} 50 50)" />`
    );
  }
  return `
    <svg viewBox="0 0 100 100" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
      ${teeth.join('')}
      <circle cx="50" cy="50" r="36" fill="#0b862c" />
      <circle cx="50" cy="50" r="26" fill="#ffffff" />
      <rect x="43" y="30" width="14" height="40" rx="2" fill="#0b862c" />
      <rect x="30" y="43" width="40" height="14" rx="2" fill="#0b862c" />
    </svg>
  `;
}

// Default Stamp + Signature SVG matching the reference image (Dedhi Haryono + PT. Sarana Sukses Sejahtera Jakarta stamp)
function getDefaultSignatureSvg() {
  return `
    <svg viewBox="0 0 170 76" width="130" height="54" xmlns="http://www.w3.org/2000/svg">
      <!-- Company Stamp (red gear logo + green text) -->
      <g transform="translate(62, 2)">
        <g transform="translate(18, 0) scale(0.36)">
          ${getCompanyLogoSvg(100)}
        </g>
        <text x="36" y="47" text-anchor="middle" font-family="Arial, sans-serif" font-size="6.2" font-weight="700" fill="#15803d" letter-spacing="0.2">PT. SARANA SUKSES SEJAHTERA</text>
        <text x="36" y="56" text-anchor="middle" font-family="Arial, sans-serif" font-size="6.8" font-weight="700" fill="#15803d" letter-spacing="0.4">JAKARTA</text>
      </g>
      <!-- Realistic Signature stroke overlapping left/center of stamp -->
      <path d="M52 10 C49 22, 46 38, 49 54 C52 67, 36 72, 28 64 C20 55, 29 36, 52 33 C66 31, 74 39, 64 49 C55 58, 43 58, 46 49 C49 41, 61 44, 67 48 C72 51, 75 41, 79 44 C82 47, 85 41, 89 45 C93 49, 101 38, 109 35"
        fill="none" stroke="#222222" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M31 53 C34 49, 38 51, 35 55 C33 58, 39 59, 43 56"
        fill="none" stroke="#222222" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M40 68 C58 58, 86 48, 114 45"
        fill="none" stroke="#222222" stroke-width="1.3" stroke-linecap="round"/>
    </svg>
  `;
}

// Placeholder landscape icon (matching the Canva placeholder in image 1 when no photo is uploaded)
function getPlaceholderPhotoSvg() {
  return `
    <svg viewBox="0 0 120 130" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#c9ebfc"/>
          <stop offset="100%" stop-color="#f0f9ff"/>
        </linearGradient>
      </defs>
      <rect width="120" height="130" fill="url(#skyGrad)"/>
      <path d="M40 34 C40 27, 48 22, 56 24 C60 17, 74 17, 78 25 C86 25, 92 31, 90 38 C90 43, 84 46, 78 46 L44 46 C37 46, 34 40, 40 34 Z" fill="#ffffff"/>
      <path d="M0 95 Q35 78 72 95 T120 92 L120 130 L0 130 Z" fill="#b4cc66"/>
      <path d="M0 105 Q50 88 120 104 L120 130 L0 130 Z" fill="#82a024"/>
    </svg>
  `;
}

function renderIdCardFront(card, settings = {}) {
  const companyName = settings.companyName || 'PT SARANA SUKSES SEJAHTERA';
  const pjoTitle = settings.pjoTitle || 'PENANGGUNG JAWAB OPERASIONAL';
  const pjoName = settings.pjoName || 'DEDHI HARYONO';
  const safety1 = settings.safetyTextLine1 || 'UTAMAKAN KESELAMATAN';
  const safety2 = settings.safetyTextLine2 || 'DAN KESEHATAN KERJA';

  const photoHtml = card.foto
    ? `<img src="${escapeHtml(card.foto)}" alt="${escapeHtml(card.nama)}" />`
    : getPlaceholderPhotoSvg();

  const sigHtml = settings.signatureImage
    ? `<img class="idcard-pjo-sig-img" src="${escapeHtml(settings.signatureImage)}" alt="Tanda Tangan" />`
    : getDefaultSignatureSvg();

  return `
    <div class="idcard-frame">
      <div class="idcard-front">
        <!-- Lime Green Top + Black Curved Wave -->
        <svg class="idcard-front-top-bg" viewBox="0 0 304 280" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M0,0 L304,0 L304,132 C220,175 110,192 0,242 Z" fill="#a4ec1d"/>
          <path d="M0,242 C110,192 220,175 304,132 L304,160 C215,205 115,222 0,260 Z" fill="#000000"/>
        </svg>

        <div class="idcard-front-content">
          <div class="idcard-logo-top">
            ${getCompanyLogoSvg(64)}
          </div>
          <div class="idcard-company-title">${escapeHtml(companyName)}</div>

          <div class="idcard-photo-box">
            ${photoHtml}
          </div>

          <div class="idcard-employee-name">${escapeHtml(card.nama || 'NAMA KARYAWAN')}</div>

          <div class="idcard-details-table">
            <div class="idcard-detail-row">
              <span class="idcard-detail-label">JABATAN</span>
              <span class="idcard-detail-colon">:</span>
              <span class="idcard-detail-value">${escapeHtml(card.jabatan || '-')}</span>
            </div>
            <div class="idcard-detail-row">
              <span class="idcard-detail-label">DEPARTEMEN</span>
              <span class="idcard-detail-colon">:</span>
              <span class="idcard-detail-value">${escapeHtml(card.departemen || '-')}</span>
            </div>
            <div class="idcard-detail-row">
              <span class="idcard-detail-label">NIK</span>
              <span class="idcard-detail-colon">:</span>
              <span class="idcard-detail-value">${escapeHtml(card.nik || '-')}</span>
            </div>
          </div>

          <div class="idcard-front-footer">
            <div class="idcard-pjo-block">
              <div class="idcard-pjo-title">${escapeHtml(pjoTitle)}</div>
              <div class="idcard-pjo-sig-area">
                ${sigHtml}
              </div>
              <div class="idcard-pjo-name">${escapeHtml(pjoName)}</div>
            </div>

            <div class="idcard-safety-block">
              <div class="idcard-safety-icon">
                ${getSafetyLogoSvg(40)}
              </div>
              <div class="idcard-safety-text">
                ${escapeHtml(safety1)}<br/>
                ${escapeHtml(safety2)}
              </div>
            </div>
          </div>
        </div>

        <div class="idcard-front-bottom-bar"></div>
      </div>
    </div>
  `;
}

function renderIdCardBack(settings = {}) {
  const companyName = settings.companyName || 'PT. SARANA SUKSES SEJAHTERA';
  const office1 = settings.officeLine1 || 'Office : Ruko Galeri Niaga mediterania 1 Jl. Pantai Indah Kapuk';
  const office2 = settings.officeLine2 || 'Utara II Blok I-8D Jakarta 14460';
  const office3 = settings.officeLine3 || 'Jakarta';

  return `
    <div class="idcard-back-frame">
      <!-- Green Curved Corner Accents -->
      <svg class="idcard-back-bg" viewBox="0 0 324 514" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="limeWave" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#84cc16"/>
            <stop offset="100%" stop-color="#bef264"/>
          </linearGradient>
        </defs>
        <!-- Top-left corner wave -->
        <path d="M0,0 L95,0 C55,25 25,65 0,115 Z" fill="url(#limeWave)" opacity="0.85"/>
        <path d="M0,0 L65,0 C35,20 15,50 0,85 Z" fill="#65a30d" opacity="0.45"/>
        <!-- Top-right corner wave -->
        <path d="M324,0 L229,0 C269,25 299,65 324,115 Z" fill="url(#limeWave)" opacity="0.85"/>
        <path d="M324,0 L259,0 C289,20 309,50 324,85 Z" fill="#65a30d" opacity="0.45"/>
        <!-- Bottom wave -->
        <path d="M0,455 C85,492 239,492 324,455 L324,514 L0,514 Z" fill="url(#limeWave)" opacity="0.85"/>
        <path d="M0,478 C95,505 229,505 324,478 L324,514 L0,514 Z" fill="#65a30d" opacity="0.45"/>
      </svg>

      <div class="idcard-back-content">
        <div class="idcard-back-title">SAFETY GOLDEN RULES</div>

        <div class="idcard-rules-list">
          <p>Setiap karyawan wajib menggunakan APD yang dianjurkan dan tidak semua karyawan diperbolehkan untuk mengoperasikan peralatan / perkakas kerja yang berputar seperti sabuk pulley, gerigi berputar, mesin portable lainnya tanpa ada pelindung yang memadai.</p>
          <p>Gunakan peralatan kerja yang sesuai dan aman. Ini termasuk mengecek peralatan sebelum digunakan, menjaga peralatan dalam kondisi baik dan menggunakan peralatan sesuai dengan petunjuk penggunaan.</p>
          <p>Patuhi prosedur kerja yang telah ditentukan. Ini termasuk mengikuti prosedur yang berlaku untuk setiap pekerjaan. Serta ikuti perintah yang diberikan oleh atasan.</p>
          <p>Tidak ada seorangpun diperbolehkan mengendarai atau mengoperasikan kendaraan yang diketahui terdapat kerusakan. Dan hanya orang yang memiliki KIMPER yang sesuai yang boleh mengoperasikan unit.</p>
          <p>Menjaga lingkungan yang bersih dan rapi.</p>
        </div>

        <div class="idcard-back-attention">
          <strong>PERHATIAN</strong>
          <em>*ID Card ini wajib dipakai selama jam kerja</em>
        </div>

        <div class="idcard-back-footer">
          <div class="idcard-back-logo">
            ${getCompanyLogoSvg(50)}
          </div>
          <div class="idcard-back-company">${escapeHtml(companyName)}</div>
          <div class="idcard-back-office">
            ${escapeHtml(office1)}<br/>
            ${escapeHtml(office2)}<br/>
            ${escapeHtml(office3)}
          </div>
        </div>
      </div>
    </div>
  `;
}

window.IdCardRenderer = {
  renderFront: renderIdCardFront,
  renderBack: renderIdCardBack,
  getCompanyLogoSvg
};
