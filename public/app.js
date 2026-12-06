/* ==========================================================================
   ADVENTCHUR MEDIA - Firebase Cloud Sync + Local Fallback
   ========================================================================== */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  deleteDoc,
  getDoc,
  onSnapshot,
  query,
  orderBy
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Paste your Firebase Web App config here to sync across mobile and desktop devices
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyB1EoMnUnF63_ssG9pSTeMPFhGm8vh1StYI",
  authDomain: "adventchur-media-main.firebaseapp.com",
  projectId: "adventchur-media-main",
  storageBucket: "adventchur-media-main.firebasestorage.app",
  messagingSenderId: "207607968861",
  appId: "1:207607968861:web:7572e4293d8eac7dff89b4"
};

const isFirebaseConfigured = Boolean(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId);
let db = null;

if (isFirebaseConfigured) {
  const app = initializeApp(FIREBASE_CONFIG);
  db = getFirestore(app);
}

const STORAGE_KEYS = {
  AUTH_USER: 'adventchur_admin_creds',
  LOGO: 'adventchur_brand_logo',
  SESSION: 'adventchur_admin_session',
  STAFF: 'adventchur_staff_list',
  PARTNERS: 'adventchur_partners_list',
  BOOKINGS: 'adventchur_bookings_list'
};

const WHATSAPP_NUMBER = '254786749444';
const DEFAULT_LOGO_SRC = 'logo.png';

const FALLBACK_LOGO_SVG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
      <rect width="120" height="120" rx="20" fill="#38bdf8"/>
      <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-weight="800" font-size="48" fill="#050505">AM</text>
    </svg>`
  );

const DEFAULT_STAFF = [
  {
    id: 'stf-1',
    name: 'Sound & Acoustic Lead',
    role: 'Chief Audio Engineer',
    photo: '',
    bio: 'Specialist in line-array PA calibration, live mixing, and stage monitoring across Kenya.'
  },
  {
    id: 'stf-2',
    name: 'Broadcast & Visual Director',
    role: 'Head of Livestream & Media',
    photo: '',
    bio: 'Multi-camera switching, 4K event coverage, and live YouTube/Facebook broadcasting.'
  },
  {
    id: 'stf-3',
    name: 'Stage & Lighting Designer',
    role: 'Visual Production Lead',
    photo: '',
    bio: 'DMX intelligent stage lighting, LED screen setups, and custom stage backdrops.'
  }
];

const DEFAULT_PARTNERS = [
  {
    id: 'prt-1',
    name: 'Nairobi Convention & Events',
    category: 'Audio & Stage Partner',
    logo: '',
    desc: 'Providing full PA systems, stage lighting, and LED backdrops for regional conventions.'
  },
  {
    id: 'prt-2',
    name: 'Kenya Gospel & Youth Ministries',
    category: 'Livestream & Coverage Partner',
    logo: '',
    desc: 'Multi-camera event coverage, livestreaming, and promotional graphics design.'
  }
];

function initLocalDefaults() {
  if (!localStorage.getItem(STORAGE_KEYS.AUTH_USER)) {
    localStorage.setItem(
      STORAGE_KEYS.AUTH_USER,
      JSON.stringify({ username: 'admin', password: 'adventchur2026' })
    );
  }
  if (!localStorage.getItem(STORAGE_KEYS.LOGO)) {
    localStorage.setItem(STORAGE_KEYS.LOGO, DEFAULT_LOGO_SRC);
  }
  if (!localStorage.getItem(STORAGE_KEYS.STAFF)) {
    localStorage.setItem(STORAGE_KEYS.STAFF, JSON.stringify(DEFAULT_STAFF));
  }
  if (!localStorage.getItem(STORAGE_KEYS.PARTNERS)) {
    localStorage.setItem(STORAGE_KEYS.PARTNERS, JSON.stringify(DEFAULT_PARTNERS));
  }
  if (!localStorage.getItem(STORAGE_KEYS.BOOKINGS)) {
    localStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify([]));
  }
}

initLocalDefaults();

const getLocalStaff = () => JSON.parse(localStorage.getItem(STORAGE_KEYS.STAFF)) || [];
const setLocalStaff = (list) => localStorage.setItem(STORAGE_KEYS.STAFF, JSON.stringify(list));

const getLocalPartners = () => JSON.parse(localStorage.getItem(STORAGE_KEYS.PARTNERS)) || [];
const setLocalPartners = (list) => localStorage.setItem(STORAGE_KEYS.PARTNERS, JSON.stringify(list));

const getLocalBookings = () => JSON.parse(localStorage.getItem(STORAGE_KEYS.BOOKINGS)) || [];
const setLocalBookings = (list) => localStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(list));

const getLocalCreds = () => JSON.parse(localStorage.getItem(STORAGE_KEYS.AUTH_USER));
const setLocalCreds = (creds) => localStorage.setItem(STORAGE_KEYS.AUTH_USER, JSON.stringify(creds));

const getLocalLogo = () => localStorage.getItem(STORAGE_KEYS.LOGO) || DEFAULT_LOGO_SRC;
const setLocalLogo = (src) => localStorage.setItem(STORAGE_KEYS.LOGO, src || DEFAULT_LOGO_SRC);

function applyBrandLogo(src) {
  const effectiveSrc = src || DEFAULT_LOGO_SRC;
  document.querySelectorAll('.logo-img, .footer-logo-img, .login-logo-img, .sidebar-logo-img').forEach((img) => {
    img.src = effectiveSrc;
  });
  const favicon = document.getElementById('siteFavicon');
  if (favicon) favicon.href = effectiveSrc;
  const preview = document.getElementById('brandLogoPreview');
  if (preview) preview.src = effectiveSrc;
}

async function fetchBrandLogo() {
  if (!isFirebaseConfigured) return getLocalLogo();
  try {
    const snap = await getDoc(doc(db, 'adventchur_config', 'brand_logo'));
    if (snap.exists() && snap.data().url) {
      setLocalLogo(snap.data().url);
      return snap.data().url;
    }
    const local = getLocalLogo();
    await setDoc(doc(db, 'adventchur_config', 'brand_logo'), { url: local });
    return local;
  } catch {
    return getLocalLogo();
  }
}

async function saveBrandLogo(src) {
  const cleanSrc = src || DEFAULT_LOGO_SRC;
  setLocalLogo(cleanSrc);
  applyBrandLogo(cleanSrc);
  if (isFirebaseConfigured) {
    await setDoc(doc(db, 'adventchur_config', 'brand_logo'), { url: cleanSrc });
  }
}

function compressImageFile(file, maxSize = 360, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxSize) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          }
        } else {
          if (height > maxSize) {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/png', quality));
      };
      img.onerror = reject;
      img.src = event.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function getInitials(name) {
  return (name || 'AM')
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();
}

async function fetchCredentials() {
  if (!isFirebaseConfigured) return getLocalCreds();
  try {
    const snap = await getDoc(doc(db, 'adventchur_config', 'admin_creds'));
    if (snap.exists()) return snap.data();
    const local = getLocalCreds();
    await setDoc(doc(db, 'adventchur_config', 'admin_creds'), local);
    return local;
  } catch {
    return getLocalCreds();
  }
}

async function saveCredentials(creds) {
  setLocalCreds(creds);
  if (isFirebaseConfigured) {
    await setDoc(doc(db, 'adventchur_config', 'admin_creds'), creds);
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  document.querySelectorAll('.logo-img, .footer-logo-img, .login-logo-img, .sidebar-logo-img').forEach((img) => {
    img.addEventListener('error', () => {
      if (img.src !== FALLBACK_LOGO_SVG) {
        img.src = FALLBACK_LOGO_SVG;
      }
    });
  });

  applyBrandLogo(getLocalLogo());
  const syncedLogo = await fetchBrandLogo();
  applyBrandLogo(syncedLogo);

  if (isFirebaseConfigured) {
    onSnapshot(doc(db, 'adventchur_config', 'brand_logo'), (snap) => {
      if (snap.exists() && snap.data().url) {
        setLocalLogo(snap.data().url);
        applyBrandLogo(snap.data().url);
      }
    });
  }

  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mainNav = document.getElementById('mainNav');
  if (mobileMenuBtn && mainNav) {
    mobileMenuBtn.addEventListener('click', () => {
      mainNav.classList.toggle('open');
    });
  }

  /* 1. PUBLIC WEBSITE (index.html) */
  const publicStaffGrid = document.getElementById('publicStaffGrid');
  const publicPartnersGrid = document.getElementById('publicPartnersGrid');

  function renderPublicStaff(staff) {
    if (!publicStaffGrid) return;
    if (!staff || staff.length === 0) {
      publicStaffGrid.innerHTML = '<p style="color:#a1a1aa;">Our production team roster is being updated.</p>';
      return;
    }
    publicStaffGrid.innerHTML = staff
      .map((member) => {
        const initials = getInitials(member.name);
        const avatarHtml = member.photo
          ? `<img src="${member.photo}" alt="${escapeHtml(member.name)}" class="person-photo-img" />`
          : initials;
        return `
          <div class="person-card">
            <div class="person-avatar">${avatarHtml}</div>
            <span class="person-role">${escapeHtml(member.role)}</span>
            <h3>${escapeHtml(member.name)}</h3>
            <p>${escapeHtml(member.bio)}</p>
          </div>
        `;
      })
      .join('');
  }

  function renderPublicPartners(partners) {
    if (!publicPartnersGrid) return;
    if (!partners || partners.length === 0) {
      publicPartnersGrid.innerHTML = '<p style="color:#a1a1aa;">Partner directory coming soon.</p>';
      return;
    }
    publicPartnersGrid.innerHTML = partners
      .map((p) => {
        const initials = getInitials(p.name);
        const logoContent = p.logo
          ? `<img src="${p.logo}" alt="${escapeHtml(p.name)} Logo" class="partner-logo-img" />`
          : `<span class="partner-logo-fallback">${initials}</span>`;
        return `
          <div class="partner-card">
            <div class="partner-logo-box">${logoContent}</div>
            <span class="partner-badge">${escapeHtml(p.category)}</span>
            <h3>${escapeHtml(p.name)}</h3>
            <p>${escapeHtml(p.desc)}</p>
          </div>
        `;
      })
      .join('');
  }

  if (publicStaffGrid || publicPartnersGrid) {
    renderPublicStaff(getLocalStaff());
    renderPublicPartners(getLocalPartners());

    if (isFirebaseConfigured) {
      onSnapshot(collection(db, 'adventchur_staff'), (snapshot) => {
        const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        setLocalStaff(list);
        renderPublicStaff(list);
      });

      onSnapshot(collection(db, 'adventchur_partners'), (snapshot) => {
        const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        setLocalPartners(list);
        renderPublicPartners(list);
      });
    }
  }

  const bookingForm = document.getElementById('projectBookingForm');
  if (bookingForm) {
    bookingForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const clientName = document.getElementById('clientName').value.trim();
      const clientPhone = document.getElementById('clientPhone').value.trim();
      const service = document.getElementById('serviceSelect').value;
      const eventDate = document.getElementById('eventDate').value;
      const eventLocation = document.getElementById('eventLocation').value.trim();
      const projectDetails = document.getElementById('projectDetails').value.trim();

      const id = 'bk-' + Date.now();
      const newBooking = {
        id,
        clientName,
        clientPhone,
        service,
        eventDate,
        eventLocation,
        projectDetails,
        createdAt: new Date().toISOString()
      };

      const bookings = getLocalBookings();
      bookings.unshift(newBooking);
      setLocalBookings(bookings);

      if (isFirebaseConfigured) {
        try {
          await setDoc(doc(db, 'adventchur_bookings', id), newBooking);
        } catch (err) {
          console.error('Firestore booking error:', err);
        }
      }

      const waMessage =
        `*NEW PROJECT BOOKING - ADVENTCHUR MEDIA*%0A` +
        `----------------------------------%0A` +
        `*Client / Org:* ${encodeURIComponent(clientName)}%0A` +
        `*Phone:* ${encodeURIComponent(clientPhone)}%0A` +
        `*Service:* ${encodeURIComponent(service)}%0A` +
        `*Event Date:* ${encodeURIComponent(eventDate)}%0A` +
        `*Location:* ${encodeURIComponent(eventLocation)}%0A` +
        `*Project Brief:* ${encodeURIComponent(projectDetails)}%0A` +
        `----------------------------------%0A` +
        `_Sent via ADVENTCHUR MEDIA Website_`;

      const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${waMessage}`;
      bookingForm.reset();
      window.location.href = whatsappUrl;
    });
  }

  /* 2. ADMIN LOGIN (login.html) */
  const adminLoginForm = document.getElementById('adminLoginForm');
  if (adminLoginForm) {
    adminLoginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const enteredUser = document.getElementById('loginUsername').value.trim();
      const enteredPass = document.getElementById('loginPassword').value;
      const errorBox = document.getElementById('loginError');

      const creds = await fetchCredentials();

      if (enteredUser === creds.username && enteredPass === creds.password) {
        sessionStorage.setItem(STORAGE_KEYS.SESSION, 'authenticated');
        window.location.href = 'admin.html';
      } else {
        errorBox.textContent = 'Invalid username or password. Please try again.';
        errorBox.style.display = 'block';
      }
    });
  }

  /* 3. ADMIN DASHBOARD (admin.html) */
  const adminSidebar = document.getElementById('adminSidebar');
  if (adminSidebar) {
    if (sessionStorage.getItem(STORAGE_KEYS.SESSION) !== 'authenticated') {
      window.location.href = 'login.html';
      return;
    }

    let currentBookings = getLocalBookings();
    let currentStaff = getLocalStaff();
    let currentPartners = getLocalPartners();
    let uploadedStaffPhotoData = '';
    let uploadedPartnerLogoData = '';
    let pendingBrandLogoData = getLocalLogo();

    const loggedAdminName = document.getElementById('loggedAdminName');
    const newAdminUsername = document.getElementById('newAdminUsername');
    const brandLogoUrlInput = document.getElementById('brandLogoUrl');
    const brandLogoPreview = document.getElementById('brandLogoPreview');

    if (brandLogoUrlInput && pendingBrandLogoData && !pendingBrandLogoData.startsWith('data:')) {
      brandLogoUrlInput.value = pendingBrandLogoData;
    }
    if (brandLogoPreview) {
      brandLogoPreview.src = pendingBrandLogoData;
    }

    fetchCredentials().then((creds) => {
      if (loggedAdminName) loggedAdminName.textContent = creds.username;
      if (newAdminUsername) newAdminUsername.value = creds.username;
    });

    const sidebarToggle = document.getElementById('sidebarToggle');
    if (sidebarToggle) {
      sidebarToggle.addEventListener('click', () => {
        adminSidebar.classList.toggle('open');
      });
    }

    const navTabs = document.querySelectorAll('.nav-tab');
    const panels = document.querySelectorAll('.admin-panel');
    const pageTitle = document.getElementById('pageTitle');

    navTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        navTabs.forEach((t) => t.classList.remove('active'));
        panels.forEach((p) => p.classList.remove('active'));

        tab.classList.add('active');
        const targetPanel = document.getElementById(tab.dataset.target);
        if (targetPanel) targetPanel.classList.add('active');
        if (pageTitle) pageTitle.textContent = tab.textContent.trim();
        adminSidebar.classList.remove('open');
      });
    });

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        sessionStorage.removeItem(STORAGE_KEYS.SESSION);
        window.location.href = 'login.html';
      });
    }

    // Brand Logo File Upload & URL Handlers
    const brandLogoFileInput = document.getElementById('brandLogoFile');
    const resetBrandLogoBtn = document.getElementById('resetBrandLogoBtn');

    if (brandLogoFileInput) {
      brandLogoFileInput.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        try {
          pendingBrandLogoData = await compressImageFile(file, 320, 0.9);
          if (brandLogoPreview) brandLogoPreview.src = pendingBrandLogoData;
          if (brandLogoUrlInput) brandLogoUrlInput.value = '';
        } catch {
          alert('Could not read the selected logo file.');
        }
      });
    }

    if (brandLogoUrlInput) {
      brandLogoUrlInput.addEventListener('input', () => {
        const val = brandLogoUrlInput.value.trim();
        if (val) {
          pendingBrandLogoData = val;
          if (brandLogoFileInput) brandLogoFileInput.value = '';
          if (brandLogoPreview) brandLogoPreview.src = val;
        }
      });
    }

    if (resetBrandLogoBtn) {
      resetBrandLogoBtn.addEventListener('click', async () => {
        pendingBrandLogoData = DEFAULT_LOGO_SRC;
        if (brandLogoFileInput) brandLogoFileInput.value = '';
        if (brandLogoUrlInput) brandLogoUrlInput.value = '';
        await saveBrandLogo(DEFAULT_LOGO_SRC);
        const logoMsg = document.getElementById('logoMessage');
        if (logoMsg) {
          logoMsg.className = 'alert-success';
          logoMsg.textContent = 'Brand logo reset to default (logo.png).';
          logoMsg.style.display = 'block';
        }
      });
    }

    const brandLogoForm = document.getElementById('brandLogoForm');
    if (brandLogoForm) {
      brandLogoForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const urlVal = brandLogoUrlInput ? brandLogoUrlInput.value.trim() : '';
        const finalLogo = urlVal || pendingBrandLogoData || DEFAULT_LOGO_SRC;
        await saveBrandLogo(finalLogo);

        const logoMsg = document.getElementById('logoMessage');
        if (logoMsg) {
          logoMsg.className = 'alert-success';
          logoMsg.textContent = 'Brand logo updated across the website!';
          logoMsg.style.display = 'block';
        }
      });
    }

    // Staff Photo Input & Preview Handler
    const staffPhotoInput = document.getElementById('staffPhoto');
    const staffPhotoPreviewWrap = document.getElementById('staffPhotoPreviewWrap');
    const staffPhotoPreview = document.getElementById('staffPhotoPreview');
    const clearStaffPhotoBtn = document.getElementById('clearStaffPhotoBtn');

    function resetStaffPhotoUpload() {
      uploadedStaffPhotoData = '';
      if (staffPhotoInput) staffPhotoInput.value = '';
      if (staffPhotoPreview) staffPhotoPreview.src = '';
      if (staffPhotoPreviewWrap) staffPhotoPreviewWrap.style.display = 'none';
    }

    if (staffPhotoInput) {
      staffPhotoInput.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) {
          resetStaffPhotoUpload();
          return;
        }
        try {
          uploadedStaffPhotoData = await compressImageFile(file);
          staffPhotoPreview.src = uploadedStaffPhotoData;
          staffPhotoPreviewWrap.style.display = 'flex';
        } catch {
          alert('Could not read the selected image. Please try another photo.');
          resetStaffPhotoUpload();
        }
      });
    }

    if (clearStaffPhotoBtn) {
      clearStaffPhotoBtn.addEventListener('click', resetStaffPhotoUpload);
    }

    // Partner Logo File Upload & URL Handlers
    const partnerLogoFileInput = document.getElementById('partnerLogoFile');
    const partnerLogoUrlInput = document.getElementById('partnerLogoUrl');
    const partnerLogoPreviewWrap = document.getElementById('partnerLogoPreviewWrap');
    const partnerLogoPreview = document.getElementById('partnerLogoPreview');
    const clearPartnerLogoBtn = document.getElementById('clearPartnerLogoBtn');

    function updatePartnerLogoPreview(src) {
      if (src) {
        if (partnerLogoPreview) partnerLogoPreview.src = src;
        if (partnerLogoPreviewWrap) partnerLogoPreviewWrap.style.display = 'flex';
      } else {
        if (partnerLogoPreview) partnerLogoPreview.src = '';
        if (partnerLogoPreviewWrap) partnerLogoPreviewWrap.style.display = 'none';
      }
    }

    function resetPartnerLogoUpload() {
      uploadedPartnerLogoData = '';
      if (partnerLogoFileInput) partnerLogoFileInput.value = '';
      if (partnerLogoUrlInput) partnerLogoUrlInput.value = '';
      updatePartnerLogoPreview('');
    }

    if (partnerLogoFileInput) {
      partnerLogoFileInput.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) {
          uploadedPartnerLogoData = '';
          updatePartnerLogoPreview(partnerLogoUrlInput ? partnerLogoUrlInput.value.trim() : '');
          return;
        }
        try {
          uploadedPartnerLogoData = await compressImageFile(file, 320, 0.9);
          if (partnerLogoUrlInput) partnerLogoUrlInput.value = '';
          updatePartnerLogoPreview(uploadedPartnerLogoData);
        } catch {
          alert('Could not read the selected partner logo file.');
          resetPartnerLogoUpload();
        }
      });
    }

    if (partnerLogoUrlInput) {
      partnerLogoUrlInput.addEventListener('input', () => {
        const urlVal = partnerLogoUrlInput.value.trim();
        if (urlVal) {
          uploadedPartnerLogoData = '';
          if (partnerLogoFileInput) partnerLogoFileInput.value = '';
          updatePartnerLogoPreview(urlVal);
        } else if (!uploadedPartnerLogoData) {
          updatePartnerLogoPreview('');
        }
      });
    }

    if (clearPartnerLogoBtn) {
      clearPartnerLogoBtn.addEventListener('click', resetPartnerLogoUpload);
    }

    function renderAdminViews() {
      document.getElementById('statBookingsCount').textContent = currentBookings.length;
      document.getElementById('statStaffCount').textContent = currentStaff.length;
      document.getElementById('statPartnersCount').textContent = currentPartners.length;

      const bookingsTable = document.getElementById('adminBookingsTable');
      if (currentBookings.length === 0) {
        bookingsTable.innerHTML =
          '<tr><td colspan="7" style="text-align:center;color:#9ca3af;">No project bookings submitted yet.</td></tr>';
      } else {
        bookingsTable.innerHTML = currentBookings
          .map(
            (b) => `
            <tr>
              <td><strong>${escapeHtml(b.clientName)}</strong></td>
              <td>${escapeHtml(b.clientPhone)}</td>
              <td>${escapeHtml(b.service)}</td>
              <td>${escapeHtml(b.eventDate)}</td>
              <td>${escapeHtml(b.eventLocation)}</td>
              <td>${escapeHtml(b.projectDetails)}</td>
              <td>
                <button class="btn-remove" onclick="deleteBooking('${b.id}')">
                  <i class="fa-solid fa-trash"></i> Delete
                </button>
              </td>
            </tr>
          `
          )
          .join('');
      }

      const staffListEl = document.getElementById('adminStaffList');
      if (currentStaff.length === 0) {
        staffListEl.innerHTML = '<p style="color:#9ca3af;">No staff members added yet.</p>';
      } else {
        staffListEl.innerHTML = currentStaff
          .map((s) => {
            const avatar = s.photo
              ? `<img src="${s.photo}" alt="${escapeHtml(s.name)}" class="roster-avatar-img" />`
              : `<div class="roster-avatar-initials">${getInitials(s.name)}</div>`;
            return `
              <div class="manage-item">
                <div class="manage-item-left">
                  ${avatar}
                  <div>
                    <h4>${escapeHtml(s.name)}</h4>
                    <span>${escapeHtml(s.role)}</span>
                    <p>${escapeHtml(s.bio)}</p>
                  </div>
                </div>
                <button class="btn-remove" onclick="removeStaff('${s.id}')">
                  <i class="fa-solid fa-user-minus"></i> Remove
                </button>
              </div>
            `;
          })
          .join('');
      }

      const partnersListEl = document.getElementById('adminPartnersList');
      if (currentPartners.length === 0) {
        partnersListEl.innerHTML = '<p style="color:#9ca3af;">No partners added yet.</p>';
      } else {
        partnersListEl.innerHTML = currentPartners
          .map((p) => {
            const logoBadge = p.logo
              ? `<img src="${p.logo}" alt="${escapeHtml(p.name)} Logo" class="roster-partner-logo-img" />`
              : `<div class="roster-partner-logo-initials">${getInitials(p.name)}</div>`;
            return `
              <div class="manage-item">
                <div class="manage-item-left">
                  ${logoBadge}
                  <div>
                    <h4>${escapeHtml(p.name)}</h4>
                    <span>${escapeHtml(p.category)}</span>
                    <p>${escapeHtml(p.desc)}</p>
                  </div>
                </div>
                <button class="btn-remove" onclick="removePartner('${p.id}')">
                  <i class="fa-solid fa-trash"></i> Remove
                </button>
              </div>
            `;
          })
          .join('');
      }
    }

    renderAdminViews();

    if (isFirebaseConfigured) {
      onSnapshot(
        query(collection(db, 'adventchur_bookings'), orderBy('createdAt', 'desc')),
        (snapshot) => {
          currentBookings = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
          setLocalBookings(currentBookings);
          renderAdminViews();
        }
      );

      onSnapshot(collection(db, 'adventchur_staff'), (snapshot) => {
        currentStaff = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        setLocalStaff(currentStaff);
        renderAdminViews();
      });

      onSnapshot(collection(db, 'adventchur_partners'), (snapshot) => {
        currentPartners = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        setLocalPartners(currentPartners);
        renderAdminViews();
      });
    }

    const addStaffForm = document.getElementById('addStaffForm');
    addStaffForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = 'stf-' + Date.now();
      const member = {
        id,
        name: document.getElementById('staffName').value.trim(),
        role: document.getElementById('staffRole').value.trim(),
        photo: uploadedStaffPhotoData,
        bio: document.getElementById('staffBio').value.trim()
      };

      if (isFirebaseConfigured) {
        await setDoc(doc(db, 'adventchur_staff', id), member);
      } else {
        currentStaff.push(member);
        setLocalStaff(currentStaff);
        renderAdminViews();
      }
      addStaffForm.reset();
      resetStaffPhotoUpload();
    });

    const addPartnerForm = document.getElementById('addPartnerForm');
    addPartnerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = 'prt-' + Date.now();
      const urlLogo = partnerLogoUrlInput ? partnerLogoUrlInput.value.trim() : '';
      const partner = {
        id,
        name: document.getElementById('partnerName').value.trim(),
        category: document.getElementById('partnerCategory').value.trim(),
        logo: urlLogo || uploadedPartnerLogoData || '',
        desc: document.getElementById('partnerDesc').value.trim()
      };

      if (isFirebaseConfigured) {
        await setDoc(doc(db, 'adventchur_partners', id), partner);
      } else {
        currentPartners.push(partner);
        setLocalPartners(currentPartners);
        renderAdminViews();
      }
      addPartnerForm.reset();
      resetPartnerLogoUpload();
    });

    const updateCredentialsForm = document.getElementById('updateCredentialsForm');
    updateCredentialsForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = document.getElementById('newAdminUsername').value.trim();
      const pass = document.getElementById('newAdminPassword').value;
      const confirmPass = document.getElementById('confirmAdminPassword').value;
      const msgBox = document.getElementById('credMessage');

      if (pass !== confirmPass) {
        msgBox.className = 'alert-error';
        msgBox.textContent = 'Passwords do not match!';
        msgBox.style.display = 'block';
        return;
      }

      await saveCredentials({ username, password: pass });
      if (loggedAdminName) loggedAdminName.textContent = username;
      document.getElementById('newAdminPassword').value = '';
      document.getElementById('confirmAdminPassword').value = '';

      msgBox.className = 'alert-success';
      msgBox.textContent = 'Admin credentials updated successfully!';
      msgBox.style.display = 'block';
    });

    window.removeStaff = async function (id) {
      if (isFirebaseConfigured) {
        await deleteDoc(doc(db, 'adventchur_staff', id));
      } else {
        currentStaff = currentStaff.filter((item) => item.id !== id);
        setLocalStaff(currentStaff);
        renderAdminViews();
      }
    };

    window.removePartner = async function (id) {
      if (isFirebaseConfigured) {
        await deleteDoc(doc(db, 'adventchur_partners', id));
      } else {
        currentPartners = currentPartners.filter((item) => item.id !== id);
        setLocalPartners(currentPartners);
        renderAdminViews();
      }
    };

    window.deleteBooking = async function (id) {
      if (isFirebaseConfigured) {
        await deleteDoc(doc(db, 'adventchur_bookings', id));
      } else {
        currentBookings = currentBookings.filter((item) => item.id !== id);
        setLocalBookings(currentBookings);
        renderAdminViews();
      }
    };
  }
});

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}