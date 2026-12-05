// 1. Add PARTNERS to STORAGE_KEYS
const STORAGE_KEYS = {
  BOOKINGS: 'adventchur_bookings_v1',
  HIGHLIGHTS: 'adventchur_highlights_v1',
  PARTNERS: 'adventchur_partners_v1',
  AUTH: 'adventchur_admin_session'
};

function getPartners() {
  const raw = localStorage.getItem(STORAGE_KEYS.PARTNERS);
  return raw ? JSON.parse(raw) : [];
}

function savePartners(partners) {
  localStorage.setItem(STORAGE_KEYS.PARTNERS, JSON.stringify(partners));
}

function sanitizeUrl(url) {
  if (!url) return '';
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch (_) {
    return '';
  }
  return '';
}

// 2. Call renderPublicPartners() inside initPublicSite()
function renderPublicPartners() {
  const grid = document.getElementById('publicPartnersGrid');
  if (!grid) return;

  const partners = getPartners();
  if (partners.length === 0) {
    grid.innerHTML = `<p style="color:#b0b8c4;grid-column:1/-1;">Partners will be showcased here as added by the admin team.</p>`;
    return;
  }

  grid.innerHTML = partners
    .map((p) => {
      const safeLink = sanitizeUrl(p.link);
      const safeLogo = escapeHTML(p.logo || '');
      return `
        <div class="partner-card">
          ${safeLogo ? `<img src="${safeLogo}" alt="${escapeHTML(p.name)}" class="partner-logo" onerror="this.style.display='none'" />` : ''}
          <h3>${escapeHTML(p.name)}</h3>
          ${p.role ? `<span class="partner-role">${escapeHTML(p.role)}</span>` : ''}
          ${safeLink ? `<a href="${escapeHTML(safeLink)}" target="_blank" rel="noopener" class="partner-link">Visit Partner &rarr;</a>` : ''}
        </div>
      `;
    })
    .join('');
}

// 3. Inside initAdminDashboard(), call renderAdminPartners() inside renderAdminData() and bind #partnerForm
function renderAdminPartners() {
  const listEl = document.getElementById('adminPartnersList');
  if (!listEl) return;

  const partners = getPartners();
  if (partners.length === 0) {
    listEl.innerHTML = `<p style="color:#9ca3af;font-size:0.88rem;">No partners added yet.</p>`;
    return;
  }

  listEl.innerHTML = partners
    .map(
      (p) => `
      <div class="admin-post-item">
        <div class="admin-partner-left">
          ${p.logo ? `<img src="${escapeHTML(p.logo)}" alt="${escapeHTML(p.name)}" class="admin-partner-thumb" onerror="this.style.display='none'" />` : ''}
          <div>
            <h4 style="margin:0 0 2px;">${escapeHTML(p.name)}</h4>
            <span class="sky" style="font-size:0.78rem;font-weight:600;">${escapeHTML(p.role || 'Partner')}</span>
            ${p.link ? `<div style="color:#9ca3af;font-size:0.8rem;">${escapeHTML(p.link)}</div>` : ''}
          </div>
        </div>
        <button type="button" class="btn-sm btn-delete" onclick="deletePartner('${p.id}')">Remove</button>
      </div>
    `
    )
    .join('');
}

window.deletePartner = function (id) {
  if (!confirm('Remove this partner?')) return;
  const updated = getPartners().filter((p) => p.id !== id);
  savePartners(updated);
  renderAdminPartners();
};

const ADMIN_CREDENTIALS = {
  username: 'admin',
  password: 'adventchur2026'
};

// Default seeded highlights so index.html looks complete out of the box
const DEFAULT_HIGHLIGHTS = [
  {
    id: 'hl-1',
    category: 'LIVESTREAM & PA',
    title: 'Multi-Camera HD Broadcast & Line-Array Setup',
    location: 'Nairobi • Kenya',
    summary: 'Full audio reinforcement, stage lighting, and live YouTube/Facebook broadcast production for regional conferences and conventions.'
  },
  {
    id: 'hl-2',
    category: 'STAGE & LED SCREENS',
    title: 'Custom Stage Rigging, Backdrops & Moving Heads',
    location: 'Nairobi & Countrywide',
    summary: 'Modular staging paired with vibrant LED walls and intelligent beam lighting tailored for concerts, launches, and crusades.'
  },
  {
    id: 'hl-3',
    category: 'BRANDING & PROMOTION',
    title: 'End-to-End Event Graphics & Digital Campaigns',
    location: 'Creative Studio • Nairobi',
    summary: 'Custom poster design, broadcast lower-thirds, and targeted social media event promotion across Kenya.'
  }
];

function getBookings() {
  const raw = localStorage.getItem(STORAGE_KEYS.BOOKINGS);
  return raw ? JSON.parse(raw) : [];
}

function saveBookings(bookings) {
  localStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(bookings));
}

function getHighlights() {
  const raw = localStorage.getItem(STORAGE_KEYS.HIGHLIGHTS);
  if (!raw) {
    localStorage.setItem(STORAGE_KEYS.HIGHLIGHTS, JSON.stringify(DEFAULT_HIGHLIGHTS));
    return DEFAULT_HIGHLIGHTS;
  }
  return JSON.parse(raw);
}

function saveHighlights(items) {
  localStorage.setItem(STORAGE_KEYS.HIGHLIGHTS, JSON.stringify(items));
}

function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

/* =========================================================
   PUBLIC WEBSITE LOGIC (index.html)
   ========================================================= */
function initPublicSite() {
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mainNav = document.getElementById('mainNav');

  if (mobileMenuBtn && mainNav) {
    mobileMenuBtn.addEventListener('click', () => {
      mainNav.classList.toggle('open');
    });
  }

  // Quick-select service buttons on service cards
  document.querySelectorAll('.select-service-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const serviceName = btn.getAttribute('data-service');
      const selectEl = document.getElementById('serviceSelect');
      const bookingSection = document.getElementById('booking');
      if (selectEl) selectEl.value = serviceName;
      if (bookingSection) bookingSection.scrollIntoView({ behavior: 'smooth' });
    });
  });

  // Render dynamic highlights
  const highlightsGrid = document.getElementById('publicHighlightsGrid');
  if (highlightsGrid) {
    const highlights = getHighlights();
    highlightsGrid.innerHTML = highlights
      .map(
        (item) => `
        <article class="highlight-card">
          <span class="highlight-meta">${escapeHTML(item.category)} • ${escapeHTML(item.location)}</span>
          <h3>${escapeHTML(item.title)}</h3>
          <p>${escapeHTML(item.summary)}</p>
        </article>
      `
      )
      .join('');
  }

  renderPublicPartners();

  // Handle booking form submission
  const bookingForm = document.getElementById('bookingForm');
  const feedbackEl = document.getElementById('bookingFeedback');

  if (bookingForm) {
    bookingForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const clientName = document.getElementById('clientName').value.trim();
      const clientPhone = document.getElementById('clientPhone').value.trim();
      const eventDate = document.getElementById('eventDate').value;
      const eventLocation = document.getElementById('eventLocation').value.trim();
      const service = document.getElementById('serviceSelect').value;
      const notes = document.getElementById('eventNotes').value.trim();

      const bookings = getBookings();

      // Prevent duplicate booking for the exact same date & service if already confirmed
      const conflict = bookings.find(
        (b) => b.eventDate === eventDate && b.service === service && b.status === 'Confirmed'
      );

      if (conflict) {
        feedbackEl.className = 'form-feedback error';
        feedbackEl.textContent = `Notice: ${service} is already booked on ${eventDate}. Please call 0786 749 444 to check secondary rig availability.`;
        return;
      }

      const newBooking = {
        id: 'BK-' + Date.now(),
        clientName,
        clientPhone,
        eventDate,
        eventLocation,
        service,
        notes,
        status: 'Pending',
        createdAt: new Date().toLocaleDateString('en-KE')
      };

      bookings.unshift(newBooking);
      saveBookings(bookings);

      feedbackEl.className = 'form-feedback success';
      feedbackEl.textContent = `Thank you, ${clientName}! Your booking request (${newBooking.id}) has been received. Our Nairobi team will contact ${clientPhone} shortly.`;
      bookingForm.reset();
    });
  }
}

/* =========================================================
   LOGIN PAGE LOGIC (login.html)
   ========================================================= */
function initLoginPage() {
  const loginForm = document.getElementById('loginForm');
  if (!loginForm) return;

  if (sessionStorage.getItem(STORAGE_KEYS.AUTH) === 'true') {
    window.location.href = 'admin.html';
    return;
  }

  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const user = document.getElementById('username').value.trim();
    const pass = document.getElementById('password').value;
    const errorEl = document.getElementById('loginError');

    if (user === ADMIN_CREDENTIALS.username && pass === ADMIN_CREDENTIALS.password) {
      sessionStorage.setItem(STORAGE_KEYS.AUTH, 'true');
      window.location.href = 'admin.html';
    } else {
      errorEl.textContent = 'Invalid username or password.';
    }
  });
}

/* =========================================================
   ADMIN DASHBOARD LOGIC (admin.html)
   ========================================================= */
function initAdminDashboard() {
  const bookingsTableBody = document.getElementById('bookingsTableBody');
  if (!bookingsTableBody) return;

  // Guard route
  if (sessionStorage.getItem(STORAGE_KEYS.AUTH) !== 'true') {
    window.location.href = 'login.html';
    return;
  }

  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      sessionStorage.removeItem(STORAGE_KEYS.AUTH);
      window.location.href = 'login.html';
    });
  }

  const statusFilter = document.getElementById('statusFilter');

  function renderAdminData() {
    const bookings = getBookings();
    const highlights = getHighlights();
    const filterValue = statusFilter ? statusFilter.value : 'ALL';

    // Update stats
    document.getElementById('statTotal').textContent = bookings.length;
    document.getElementById('statPending').textContent = bookings.filter((b) => b.status === 'Pending').length;
    document.getElementById('statConfirmed').textContent = bookings.filter((b) => b.status === 'Confirmed').length;
    document.getElementById('statPosts').textContent = highlights.length;

    // Render Bookings Table
    const filtered =
      filterValue === 'ALL' ? bookings : bookings.filter((b) => b.status === filterValue);

    if (filtered.length === 0) {
      bookingsTableBody.innerHTML = `<tr><td colspan="8" style="text-align:center;color:#9ca3af;padding:20px;">No bookings found for this filter.</td></tr>`;
    } else {
      bookingsTableBody.innerHTML = filtered
        .map(
          (b) => `
          <tr>
            <td><strong>${escapeHTML(b.clientName)}</strong></td>
            <td><a href="tel:${escapeHTML(b.clientPhone)}" class="sky">${escapeHTML(b.clientPhone)}</a></td>
            <td>${escapeHTML(b.eventDate)}</td>
            <td>${escapeHTML(b.eventLocation)}</td>
            <td>${escapeHTML(b.service)}</td>
            <td>${escapeHTML(b.notes || '-')}</td>
            <td><span class="status-pill status-${escapeHTML(b.status)}">${escapeHTML(b.status)}</span></td>
            <td>
              <div class="action-btns">
                <button class="btn-sm btn-confirm" onclick="updateBookingStatus('${b.id}', 'Confirmed')">Confirm</button>
                <button class="btn-sm btn-complete" onclick="updateBookingStatus('${b.id}', 'Completed')">Done</button>
                <button class="btn-sm btn-delete" onclick="deleteBooking('${b.id}')">Delete</button>
              </div>
            </td>
          </tr>
        `
        )
        .join('');
    }

    renderAdminPartners();

    // Render Highlights List
    const adminHighlightsList = document.getElementById('adminHighlightsList');
    if (adminHighlightsList) {
      adminHighlightsList.innerHTML = highlights
        .map(
          (h) => `
          <div class="admin-post-item">
            <div>
              <span class="sky" style="font-size:0.75rem;font-weight:700;">${escapeHTML(h.category)} • ${escapeHTML(h.location)}</span>
              <h4 style="margin:3px 0;">${escapeHTML(h.title)}</h4>
              <p style="color:#9ca3af;font-size:0.85rem;">${escapeHTML(h.summary)}</p>
            </div>
            <button class="btn-sm btn-delete" onclick="deleteHighlight('${h.id}')">Remove</button>
          </div>
        `
        )
        .join('');
    }
  }

  window.updateBookingStatus = function (id, newStatus) {
    const bookings = getBookings().map((b) => (b.id === id ? { ...b, status: newStatus } : b));
    saveBookings(bookings);
    renderAdminData();
  };

  window.deleteBooking = function (id) {
    if (!confirm('Delete this booking record?')) return;
    const bookings = getBookings().filter((b) => b.id !== id);
    saveBookings(bookings);
    renderAdminData();
  };

  window.deleteHighlight = function (id) {
    const highlights = getHighlights().filter((h) => h.id !== id);
    saveHighlights(highlights);
    renderAdminData();
  };

  if (statusFilter) {
    statusFilter.addEventListener('change', renderAdminData);
  }

  const highlightForm = document.getElementById('highlightForm');
  if (highlightForm) {
    highlightForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const highlights = getHighlights();
      highlights.unshift({
        id: 'hl-' + Date.now(),
        category: document.getElementById('postCategory').value.trim().toUpperCase(),
        title: document.getElementById('postTitle').value.trim(),
        location: document.getElementById('postLocation').value.trim(),
        summary: document.getElementById('postSummary').value.trim()
      });
      saveHighlights(highlights);
      highlightForm.reset();
      renderAdminData();
   });
  }

  const partnerForm = document.getElementById('partnerForm');
  if (partnerForm) {
    partnerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('partnerName').value.trim();
      if (!name) return;

      const role = document.getElementById('partnerRole').value.trim();
      const link = document.getElementById('partnerLink').value.trim();
      const fileInput = document.getElementById('partnerLogo');
      const file = fileInput && fileInput.files ? fileInput.files[0] : null;

      const savePartnerRecord = (logoData) => {
        const partners = getPartners();
        partners.unshift({
          id: 'PT-' + Date.now(),
          name,
          role,
          logo: logoData || '',
          link
        });
        savePartners(partners);
        partnerForm.reset();
        renderAdminPartners();
      };

      if (file) {
        if (file.size > 800 * 1024) {
          alert('Please choose an image smaller than 800 KB so it saves smoothly.');
          return;
        }
        const reader = new FileReader();
        reader.onload = () => savePartnerRecord(reader.result);
        reader.readAsDataURL(file);
      } else {
        savePartnerRecord('');
      }
    });
  }

  renderAdminData();
}

// Initialize page-specific modules
document.addEventListener('DOMContentLoaded', () => {
  initPublicSite();
  initLoginPage();
  initAdminDashboard();
});