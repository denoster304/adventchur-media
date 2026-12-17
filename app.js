/* ==========================================================================
   ADVENTCHUR MEDIA - Firebase Cloud Sync + Local Fallback
   ========================================================================== */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore,
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  orderBy,
  where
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
  window.db = db;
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

      const alreadyBooked = await isEventDateBooked(eventDate);
  if (alreadyBooked) {
    alert("This date is already booked. Please choose another date and try again.");
    return;
  }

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
    const entereduser = document.getElementById('loginUsername').value.trim();
    const enteredpass = document.getElementById('loginPassword').value;
    const errorBox = document.getElementById('loginError');

    const creds = await fetchCredentials();
    const savedResetPassword = localStorage.getItem('adventchur_admin_password');
    const activePassword = savedResetPassword || creds.password;

    if (entereduser === creds.username && enteredpass === activePassword) {
      sessionStorage.setItem(STORAGE_KEYS.SESSION, 'authenticated');
      window.location.href = 'admin.html';
    } else {
      errorBox.textContent = 'Invalid username or password. Please try again.';
      errorBox.style.display = 'block';
    }
  });
}

document.getElementById("toggleLoginPasswordBtn")?.addEventListener("click", () => {
  const passInput = document.getElementById("loginPassword");
  const toggleBtn = document.getElementById("toggleLoginPasswordBtn");
  if (!passInput || !toggleBtn) return;

  const showing = passInput.type === "text";
  passInput.type = showing ? "password" : "text";
  toggleBtn.textContent = showing ? "Show" : "Hide";
  toggleBtn.setAttribute("aria-label", showing ? "Show password" : "Hide password");
});

const RESET_EMAIL = "hilltechmediagroup@gmail.com";
const RESET_APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyp0SH14Y1SXfVmElrEN0gcvRmbf1tP5sEk2_VCTALUpRUFY0HHH5FG_ctjIX-lRbNO/exec";
let activeResetCode = null;
let codeExpiresAt = 0;

document.getElementById("forgotPasswordBtn")?.addEventListener("click", () => {
  const panel = document.getElementById("resetPasswordPanel");
  if (!panel) return;
  panel.style.display = panel.style.display === "block" ? "none" : "block";
});

document.getElementById("sendResetCodeBtn")?.addEventListener("click", async () => {
  const statusEl = document.getElementById("resetStatusMsg");
  const sendBtn = document.getElementById("sendResetCodeBtn");

  activeResetCode = String(Math.floor(100000 + Math.random() * 900000));
  codeExpiresAt = Date.now() + 10 * 60 * 1000;

  try {
    if (sendBtn) sendBtn.disabled = true;
    if (statusEl) {
      statusEl.style.color = "#38bdf8";
      statusEl.textContent = "Sending reset code to hilltechmediagroup@gmail.com...";
    }

    await fetch(RESET_APPS_SCRIPT_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        to: RESET_EMAIL,
        code: activeResetCode
      })
    });

    const stepEl = document.getElementById("verifyResetStep");
    if (stepEl) stepEl.style.display = "block";
    if (statusEl) {
      statusEl.textContent = "Reset code sent to hilltechmediagroup@gmail.com. Check your Inbox or Spam.";
    }
    if (sendBtn) sendBtn.textContent = "Resend Reset Code to hilltechmediagroup@gmail.com";
  } catch (err) {
    if (statusEl) {
      statusEl.style.color = "#f87171";
      statusEl.textContent = "Failed to send reset email. Check your Apps Script URL.";
    }
  } finally {
    if (sendBtn) sendBtn.disabled = false;
  }
});

document.getElementById("confirmNewPasswordBtn")?.addEventListener("click", () => {
  const enteredCode = document.getElementById("resetCodeInput")?.value.trim();
  const newPassword = document.getElementById("newAdminPasswordInput")?.value || "";
  const statusEl = document.getElementById("resetStatusMsg");

  if (!activeResetCode || Date.now() > codeExpiresAt) {
    if (statusEl) {
      statusEl.style.color = "#f87171";
      statusEl.textContent = "Code expired. Click 'Send Reset Code to Gmail' again.";
    }
    return;
  }
  if (enteredCode !== activeResetCode) {
    if (statusEl) {
      statusEl.style.color = "#f87171";
      statusEl.textContent = "Invalid 6-digit code. Check hilltechmediagroup@gmail.com.";
    }
    return;
  }
  if (newPassword.length < 6) {
    if (statusEl) {
      statusEl.style.color = "#f87171";
      statusEl.textContent = "Password must be at least 6 characters.";
    }
    return;
  }

  localStorage.setItem("adventchur_admin_password", newPassword);
  activeResetCode = null;

  if (statusEl) {
    statusEl.style.color = "#4ade80";
    statusEl.textContent = "Password updated! Sign in above with your new password.";
  }
  const stepEl = document.getElementById("verifyResetStep");
  if (stepEl) stepEl.style.display = "none";
});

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
const confirmedCount = currentBookings.filter(
  (b) => normalizeBookingStatus(b) === "confirmed"
).length;
const pendingCount = currentBookings.length - confirmedCount;

const statConfirmedEl = document.getElementById("statConfirmedBookingsCount");
const statPendingEl = document.getElementById("statPendingBookingsCount");

if (statConfirmedEl) statConfirmedEl.textContent = String(confirmedCount);
if (statPendingEl) statPendingEl.textContent = String(pendingCount);
      const bookingsTable = document.getElementById('adminBookingsTable');
      if (currentBookings.length === 0) {
        bookingsTable.innerHTML =
          '<tr><td colspan="7" style="text-align:center;color:#9ca3af;">No project bookings submitted yet.</td></tr>';
      } else {
    const badgeBaseStyle =
      "display:inline-flex;align-items:center;justify-content:center;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:600;line-height:1.2;white-space:nowrap;";
    const pendingStyle =
      `${badgeBaseStyle}background:rgba(245,158,11,0.16);color:#fbbf24;border:1px solid rgba(245,158,11,0.4);`;
    const confirmedStyle =
      `${badgeBaseStyle}background:rgba(34,197,94,0.16);color:#4ade80;border:1px solid rgba(34,197,94,0.4);`;
    const toggleBtnStyle =
      "display:inline-flex;align-items:center;justify-content:center;height:30px;padding:0 10px;border-radius:6px;font-size:12px;font-weight:600;line-height:1;white-space:nowrap;cursor:pointer;background:rgba(56,189,248,0.15);color:#38bdf8;border:1px solid rgba(56,189,248,0.45);";

    bookingsTable.innerHTML = currentBookings
      .map((b) => {
        const isConfirmed = normalizeBookingStatus(b) === "confirmed";
        const nextStatus = isConfirmed ? "pending" : "confirmed";

        return `
      <tr>
        <td><strong>${escapeHtml(b.clientName)}</strong></td>
        <td>${escapeHtml(b.clientPhone)}</td>
        <td>${escapeHtml(b.service)}</td>
        <td>${escapeHtml(b.eventDate)}</td>
        <td>${escapeHtml(b.eventLocation)}</td>
        <td>${escapeHtml(b.projectDetails)}</td>
        <td style="white-space:nowrap;">
          <span class="booking-status-badge ${isConfirmed ? "is-confirmed" : "is-pending"}" style="${isConfirmed ? confirmedStyle : pendingStyle}">
            ${isConfirmed ? "Confirmed" : "Pending"}
          </span>
        </td>
        <td style="white-space:nowrap;">
          <div class="booking-action-group" style="display:inline-flex;flex-direction:row;align-items:center;gap:8px;flex-wrap:nowrap;">
            <button type="button" class="booking-toggle-btn" style="${toggleBtnStyle}" onclick="handleToggleBookingStatus('${escapeHtml(b.id)}', '${nextStatus}')">
              ${isConfirmed ? "Mark Pending" : "Confirm"}
            </button>
            <button class="btn-remove" style="display:inline-flex;align-items:center;gap:5px;height:30px;padding:0 10px;white-space:nowrap;" onclick="deleteBooking('${escapeHtml(b.id)}')">
              <i class="fa-solid fa-trash"></i> Delete
            </button>
          </div>
        </td>
      </tr>
    `;
      })
      .join("");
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

window.handleToggleBookingStatus = async function (id, nextStatus) {
  if (!id || !nextStatus) return;

  try {
    await setBookingStatus(id, nextStatus);

    if (typeof currentBookings !== "undefined" && Array.isArray(currentBookings)) {
      const target = currentBookings.find((item) => String(item.id) === String(id));
      if (target) {
        target.status = nextStatus;
      }
      if (typeof setLocalBookings === "function") {
        setLocalBookings(currentBookings);
      }
    }

    if (typeof renderAdminViews === "function") {
      renderAdminViews();
    }
  } catch (err) {
    console.error("Failed to update booking status:", err);
    alert("Could not update booking status. Check database permissions.");
  }
};

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
function escapePortfolioHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function getSafePortfolioImageUrl(url = "") {
  const trimmed = String(url || "").trim();
  if (!trimmed) return "";

  if (/^data:image\/(jpeg|jpg|png|webp|gif);base64,/i.test(trimmed)) {
    return trimmed;
  }

  if (/^https?:\/\/[^\s"'<>]+$/i.test(trimmed)) {
    return escapePortfolioHtml(trimmed);
  }

  return "";
}

function getPortfolioStore() {
  if (typeof db !== "undefined" && db) {
    return { type: "modular-firestore", ref: collection(db, "portfolio") };
  }
  if (window.db && typeof window.db.collection === "function") {
    return { type: "compat-firestore", ref: window.db.collection("portfolio") };
  }
  if (window.rtdb && typeof window.rtdb.ref === "function") {
    return { type: "rtdb", ref: window.rtdb.ref("portfolio") };
  }
  return null;
}

async function waitForPortfolioStore(timeoutMs = 3000) {
  const existing = getPortfolioStore();
  if (existing) return existing;

  const start = Date.now();
  return new Promise((resolve) => {
    const timer = setInterval(() => {
      const store = getPortfolioStore();
      if (store) {
        clearInterval(timer);
        resolve(store);
      } else if (Date.now() - start >= timeoutMs) {
        clearInterval(timer);
        resolve(null);
      }
    }, 100);
  });
}

async function fetchPortfolioItems() {
  const store = await waitForPortfolioStore();
  if (!store) {
    throw new Error("Firestore database instance is not initialized.");
  }

  if (store.type === "modular-firestore") {
    const q = query(store.ref, orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }

  if (store.type === "compat-firestore") {
    const snap = await store.ref.orderBy("createdAt", "desc").get();
    return snap.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
  }

  const snap = await store.ref.once("value");
  const val = snap.val() || {};
  return Object.entries(val)
    .map(([id, item]) => ({ id, ...item }))
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

async function addPortfolioItem(payload) {
  const store = await waitForPortfolioStore();
  if (!store) {
    throw new Error("Firestore database instance is not initialized.");
  }

  if (store.type === "compat-firestore") {
    await store.ref.add(payload);
    return;
  }

  if (store.type === "rtdb") {
    await store.ref.push(payload);
    return;
  }

  if (store.type === "modular-firestore") {
    await addDoc(store.ref, payload);
    return;
  }
}

async function removePortfolioItem(id) {
  const store = await waitForPortfolioStore();
  if (!store) {
    throw new Error("Firestore database instance is not initialized.");
  }

  if (store.type === "modular-firestore") {
    await deleteDoc(doc(db, "portfolio", id));
    return;
  }

  if (store.type === "compat-firestore") {
    await store.ref.doc(id).delete();
    return;
  }

  await store.ref.child(id).remove();
}

async function isEventDateBooked(selectedDate) {
  const targetDate = String(selectedDate || "").trim();
  if (!targetDate) return false;

  const store = await waitForPortfolioStore();
  if (!store) {
    if (
      typeof isFirebaseConfigured === "function" &&
      isFirebaseConfigured() &&
      typeof db !== "undefined"
    ) {
      const q = query(
        collection(db, "adventchur_bookings"),
        where("eventDate", "==", targetDate)
      );
      const snap = await getDocs(q);
      return !snap.empty;
    }
    return false;
  }

  if (store.type === "modular-firestore") {
    const q = query(
      collection(db, "adventchur_bookings"),
      where("eventDate", "==", targetDate)
    );
    const snap = await getDocs(q);
    return !snap.empty;
  }

  if (store.type === "compat-firestore") {
    const snap = await store.ref.firestore
      .collection("adventchur_bookings")
      .where("eventDate", "==", targetDate)
      .limit(1)
      .get();
    return !snap.empty;
  }

  if (store.type === "rtdb") {
    const snap = await store.ref.root
      .child("adventchur_bookings")
      .orderByChild("eventDate")
      .equalTo(targetDate)
      .limitToFirst(1)
      .once("value");
    return snap.exists();
  }

  return false;
}

function normalizeBookingStatus(booking) {
  return booking && booking.status === "confirmed" ? "confirmed" : "pending";
}

async function sendAutoSmsViaPhone(booking) {
  if (!booking) return;

  const DEVICE_ID = "6b1a4a824283e706f70b9fd8";
  const API_KEY = "txb_5WGEjzI6SPP40OCQN0Cc9EtAJuhpuMqr";

  const rawPhone =
    booking.clientPhone || booking.phone || booking.contact || "";
  const digits = String(rawPhone).replace(/\D/g, "");
  if (!digits) {
    console.warn("No clientPhone found for booking:", booking);
    return;
  }

  const formattedPhone =
    digits.startsWith("0") && digits.length === 10
      ? "+254" + digits.slice(1)
      : digits.startsWith("254")
      ? "+" + digits
      : "+" + digits;

  const clientName = booking.clientName || booking.name || "Client";
  const service = booking.service || "Event Production";
  const eventDate = booking.eventDate || booking.date || "Scheduled Date";

  const message = `ADVENTCHUR MEDIA: Hi ${clientName}, your booking for ${service} on ${eventDate} is CONFIRMED.`;

  try {
    const response = await fetch(
      `https://api.textbee.dev/api/v1/gateway/devices/${DEVICE_ID}/send-sms`,
      {
        method: "POST",
        headers: {
          "x-api-key": API_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          recipients: [formattedPhone],
          message,
        }),
      }
    );

    if (!response.ok) {
      console.error("TextBee SMS failed:", await response.text());
    } else {
      console.log("Confirmation SMS sent via Safaricom SIM to", formattedPhone);
    }
  } catch (err) {
    console.error("Error reaching TextBee API:", err);
  }
}

async function setBookingStatus(id, nextStatus) {
  const statusValue = nextStatus === "confirmed" ? "confirmed" : "pending";
  const list =
    typeof currentBookings !== "undefined" && Array.isArray(currentBookings)
      ? currentBookings
      : Array.isArray(globalThis.currentBookings)
      ? globalThis.currentBookings
      : [];
  let bookingToConfirm =
    list.find((item) => String(item.id) === String(id)) || null;

  const store = await waitForPortfolioStore();
  if (!store) {
    throw new Error("Database instance is not initialized.");
  }

  if (!bookingToConfirm) {
    if (store.type === "modular-firestore") {
      const snap = await getDoc(doc(db, "adventchur_bookings", id));
      if (snap.exists()) bookingToConfirm = { id: snap.id, ...snap.data() };
    } else if (store.type === "compat-firestore") {
      const snap = await store.ref.firestore
        .collection("adventchur_bookings")
        .doc(id)
        .get();
      if (snap.exists) bookingToConfirm = { id: snap.id, ...snap.data() };
    } else if (store.type === "rtdb") {
      const snap = await store.ref.root
        .child(`adventchur_bookings/${id}`)
        .once("value");
      if (snap.exists()) bookingToConfirm = { id, ...snap.val() };
    }
  }

  if (store.type === "modular-firestore") {
    await setDoc(
      doc(db, "adventchur_bookings", id),
      { status: statusValue },
      { merge: true }
    );
 } else if (store.type === "compat-firestore") {
    await store.ref.firestore
      .collection("adventchur_bookings")
      .doc(id)
      .set({ status: statusValue }, { merge: true });
  } else if (store.type === "rtdb") {
    await store.ref.root.child(`adventchur_bookings/${id}`).update({ status: statusValue });
  }

  if (statusValue === "confirmed") {
    await sendAutoSmsViaPhone(bookingToConfirm);
  }
}

async function renderPublicPortfolio() {
  const grid = document.getElementById("portfolioGrid");
  if (!grid) return;

  try {
    const items = await fetchPortfolioItems();
    if (!items.length) {
      grid.innerHTML = `<p class="portfolio-status">No portfolio items published yet.</p>`;
      return;
    }

    grid.innerHTML = items
      .map((item) => {
        const title = escapePortfolioHtml(item.title || "Untitled Production");
        const category = escapePortfolioHtml(item.category || "Production");
        const location = escapePortfolioHtml(item.location || "");
        const description = escapePortfolioHtml(item.description || "");
        const safeImage = getSafePortfolioImageUrl(item.imageUrl);

        return `
          <article class="portfolio-card">
            ${
              safeImage
                ? `<div class="portfolio-media"><img src="${safeImage}" alt="${title}" loading="lazy" /></div>`
                : ""
            }
            <div class="portfolio-content">
              <div class="portfolio-meta">
                <span class="portfolio-category">${category}</span>
                ${
                  location
                    ? `<span class="portfolio-location"><i class="fa-solid fa-location-dot"></i> ${location}</span>`
                    : ""
                }
              </div>
              <h3>${title}</h3>
              <p>${description}</p>
            </div>
          </article>
        `;
      })
      .join("");
  } catch (err) {
    console.error("Failed to load public portfolio:", err);
    grid.innerHTML = `<p class="portfolio-status">Unable to load portfolio items right now.</p>`;
  }
}

async function loadAdminPortfolio() {
  const listEl = document.getElementById("adminPortfolioList");
  const countEl = document.getElementById("portfolioCount");
  if (!listEl && !countEl) return;

  try {
    const items = await fetchPortfolioItems();
    if (countEl) {
      countEl.textContent = String(items.length);
    }

    if (!listEl) return;

    if (!items.length) {
      listEl.innerHTML = `<p class="admin-empty-text">No portfolio items yet. Add one on the left to publish it on the main site.</p>`;
      return;
    }

    listEl.innerHTML = items
      .map((item) => {
        const id = escapePortfolioHtml(item.id);
        const title = escapePortfolioHtml(item.title || "Untitled Production");
        const category = escapePortfolioHtml(item.category || "Production");
        const location = escapePortfolioHtml(item.location || "");
        const description = escapePortfolioHtml(item.description || "");

        return `
          <div class="admin-portfolio-item">
            <div class="admin-portfolio-info">
              <strong>${title}</strong>
              <div class="admin-portfolio-meta">
                <span>${category}</span>
                ${location ? `<span>• ${location}</span>` : ""}
              </div>
              <p>${description}</p>
            </div>
            <button type="button" class="btn-delete" data-delete-portfolio-id="${id}">
              <i class="fa-solid fa-trash"></i> Remove
            </button>
          </div>
        `;
      })
      .join("");
  } catch (err) {
    console.error("Error loading admin portfolio:", err);
    if (countEl) countEl.textContent = "0";
    if (listEl) {
      listEl.innerHTML = `<p class="admin-empty-text">Could not load portfolio items. Check Firebase configuration.</p>`;
    }
  }
}

let loadedPortfolioImageData = "";

function setPortfolioImagePreview(src = "") {
  const wrap = document.getElementById("portfolioImagePreviewWrap");
  const img = document.getElementById("portfolioImagePreview");
  if (!wrap || !img) return;

  const safeSrc = getSafePortfolioImageUrl(src);
  if (!safeSrc) {
    img.removeAttribute("src");
    wrap.style.display = "none";
    return;
  }

  img.src = safeSrc;
  wrap.style.display = "block";
}

async function compressPortfolioFileSafely(file) {
  const attempts = [
    [900, 0.78],
    [720, 0.65],
    [560, 0.55],
    [420, 0.45]
  ];

  let compressed = "";
  for (const [maxW, q] of attempts) {
    compressed = await compressImageFile(file, maxW, q);
    if (compressed.length <= 750000) {
      return compressed;
    }
  }

  throw new Error("Selected image is still too large after compression. Choose a smaller photo or use an Image URL.");
}

function initPortfolioImagePicker() {
  const urlInput = document.getElementById("portfolioImage");
  const fileInput = document.getElementById("portfolioImageFile");
  const statusEl = document.getElementById("portfolioImageStatus");

  if (fileInput) {
    fileInput.addEventListener("change", async () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) {
        loadedPortfolioImageData = "";
        const fallbackUrl = urlInput ? urlInput.value.trim() : "";
        setPortfolioImagePreview(fallbackUrl);
        if (statusEl) {
          statusEl.textContent = fallbackUrl
            ? "Using image URL."
            : "Supports image files (auto-compressed) or direct image URLs.";
        }
        return;
      }

      const submitBtn = document.querySelector('#portfolioForm button[type="submit"]');
      try {
        if (submitBtn) submitBtn.disabled = true;
        if (statusEl) statusEl.textContent = `Compressing ${file.name}...`;
        loadedPortfolioImageData = await compressPortfolioFileSafely(file);
        if (urlInput) urlInput.value = "";
        setPortfolioImagePreview(loadedPortfolioImageData);
        if (statusEl) statusEl.textContent = `Selected file: ${file.name}`;
      } catch (err) {
        console.error("Portfolio image compression failed:", err);
        loadedPortfolioImageData = "";
        setPortfolioImagePreview("");
        if (statusEl) {
          statusEl.textContent = err?.message || "Could not compress image file. Try another photo or paste a URL.";
        }
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  if (urlInput) {
    urlInput.addEventListener("input", () => {
      const val = urlInput.value.trim();
      if (val) {
        loadedPortfolioImageData = "";
        if (fileInput) fileInput.value = "";
      }
      setPortfolioImagePreview(val || loadedPortfolioImageData);
      if (statusEl) {
        statusEl.textContent = val
          ? "Using image URL."
          : "Supports image files (auto-compressed) or direct image URLs.";
      }
    });
  }
}

function initPortfolioManager() {
  const form = document.getElementById("portfolioForm");
  const listEl = document.getElementById("adminPortfolioList");
  if (!form && !listEl) return;

  initPortfolioImagePicker();

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      const title = document.getElementById("portfolioTitle")?.value.trim() || "";
      const category = document.getElementById("portfolioCategory")?.value.trim() || "";
      const location = document.getElementById("portfolioLocation")?.value.trim() || "";
      const urlInput = document.getElementById("portfolioImage");
      const fileInput = document.getElementById("portfolioImageFile");
      const statusEl = document.getElementById("portfolioImageStatus");
      const typedUrl = urlInput?.value.trim() || "";
      const imageUrl = loadedPortfolioImageData || typedUrl;
      if ((fileInput?.files?.length || typedUrl) && !imageUrl) {
        alert("Please wait for the image to finish compressing or enter a valid https:// image URL.");
        return;
      }
      const description = document.getElementById("portfolioDesc")?.value.trim() || "";

      if (!title || !category || !description) return;

      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;

      try {
        await addPortfolioItem({
          title,
          category,
          location,
          imageUrl,
          description,
          createdAt: Date.now()
        });
        form.reset();
        loadedPortfolioImageData = "";
        if (fileInput) fileInput.value = "";
        setPortfolioImagePreview("");
        if (statusEl) {
          statusEl.textContent = "Supports image files (auto-compressed) or direct image URLs.";
        }
        await loadAdminPortfolio();
      } catch (err) {
        console.error("Failed to add portfolio item:", err);
        alert("Failed to add portfolio item. Check Firebase database setup and permissions.");
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  if (listEl) {
    listEl.addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-delete-portfolio-id]");
      if (!btn) return;

      const id = btn.dataset.deletePortfolioId;
      if (!id) return;

      btn.disabled = true;
      try {
        await removePortfolioItem(id);
        await loadAdminPortfolio();
      } catch (err) {
        console.error("Failed to remove portfolio item:", err);
        alert("Failed to remove portfolio item. Please try again.");
        btn.disabled = false;
      }
    });
  }

  loadAdminPortfolio();
}

document.addEventListener("DOMContentLoaded", () => {
  renderPublicPortfolio();
  initPortfolioManager();
});