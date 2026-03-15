// Frontend logic for redesigned FICA marketplace layout.

// --- CONSTANTS ---
// Fee applied to worker's salary.
const FEE_WORKER = 0.05; // 5%

// --- STATE ---
// Application state.
const state = {
  token: localStorage.getItem('fica_token') || '',
  user: JSON.parse(localStorage.getItem('fica_user') || 'null'),
  // Array of jobs.
  currentJobs: [],
  currentJob: null,
  currentApplicants: [],
  appliedJobs: [],
  userLocation: null, // Stores user's current lat/lng
  mapInstance: null,
  mapMarkers: [],
  isLoading: false,
};

// --- DOM ELEMENTS ---
const DOM = {
  notificationBanner: document.getElementById('notification-banner'),
  authPanel: document.getElementById('auth-panel'),
  openRegisterBtn: document.getElementById('open-register-btn'),
  openLoginBtn: document.getElementById('open-login-btn'),
  logoutBtn: document.getElementById('logout-btn'),
  registerForm: document.getElementById('register-form'),
  homeFilterSection: document.getElementById('home-filter-section'),
  loginForm: document.getElementById('login-form'),
  sidebarCard: document.getElementById('sidebar-card'),
  createJobForm: document.getElementById('create-job-form'),
  sidebarNote: document.getElementById('sidebar-note'),
  searchKeyword: document.getElementById('search-keyword'),
  searchLocation: document.getElementById('search-location'),
  marketLayout: document.querySelector('.market-layout'),
  searchBtn: document.getElementById('search-btn'),
  loadingOverlay: document.getElementById('loading-overlay'),
  jobsGrid: document.getElementById('jobs-grid'),
  currentJobsSection: document.getElementById('current-jobs-section'),
  currentJobsList: document.getElementById('current-jobs-list'),
  applicationsSection: document.getElementById('applications-section'),
  applicationsList: document.getElementById('applications-list'),
  workersGrid: document.getElementById('workers-grid'),
  companiesGrid: document.getElementById('companies-grid'),
  companyManageSection: document.getElementById('company-manage-section'),
  manageJobTitle: document.getElementById('manage-job-title'),
  applicantsList: document.querySelector('#company-manage-section #applicants-list'),
  manageJobId: document.getElementById('manage-job-id'),
  manageApplicationId: document.getElementById('manage-application-id'),
  manageWorkerId: document.getElementById('manage-worker-id'),
  manageStatus: document.getElementById('manage-status'),
  manageEscrowId: document.getElementById('manage-escrow-id'),
  manageAmount: document.getElementById('manage-amount'),
  approveWorkerBtn: document.getElementById('approve-worker-btn'),
  updateStatusBtn: document.getElementById('update-status-btn'),
  fundEscrowBtn: document.getElementById('fund-escrow-btn'),
  releaseEscrowBtn: document.getElementById('release-escrow-btn'),
  jobDetail: document.getElementById('job-detail'),
  jobDetailContent: document.getElementById('job-detail-content'),
  jobApplyBtn: document.getElementById('job-apply-btn'),
  jobBackBtn: document.getElementById('job-back-btn'),
  chatMessages: document.getElementById('chat-messages'),
  chatReceiverId: document.getElementById('chat-receiver-id'),
  chatInput: document.getElementById('chat-input'),
  chatSendBtn: document.getElementById('chat-send-btn'),
  walletBalance: document.getElementById('wallet-balance'),
  escrowList: document.getElementById('escrow-list'),
  profileInfo: document.getElementById('profile-info'),
  notificationsList: document.getElementById('notifications-list'),
  workerDetailPanel: document.getElementById('worker-detail-panel'),
  workerActions: document.getElementById('worker-actions'),
  // New: Worker Profile Elements
  profileAvatarDisplay: document.getElementById('profile-avatar-display'),
  avatarUploadInput: document.getElementById('avatar-upload-input'),
  uploadAvatarBtn: document.getElementById('upload-avatar-btn'),
  profileNameInput: document.getElementById('profile-name-input'),
  workerProfileForm: document.getElementById('worker-profile-form'),
  workExperienceInput: document.getElementById('work-experience-input'),
  skillsInput: document.getElementById('skills-input'),
  personalDescriptionInput: document.getElementById('personal-description-input'),
  availableTimeStartInput: document.getElementById('available-time-start-input'),
  availableTimeEndInput: document.getElementById('available-time-end-input'),
  availableDaysCheckboxes: document.getElementById('available-days-checkboxes'),
  saveProfileBtn: document.getElementById('save-profile-btn'),
  // New: Home Page Filters
  homeFilterForm: document.getElementById('home-filter-form'),
  homeFilterKeyword: document.getElementById('home-filter-keyword'),
  homeFilterLocation: document.getElementById('home-filter-location'),
  homeFilterCategory: document.getElementById('home-filter-category'),
  homeFilterHourStart: document.getElementById('home-filter-hour-start'),
  homeFilterHourEnd: document.getElementById('home-filter-hour-end'),
  homeFilterSalaryMin: document.getElementById('home-filter-salary-min'),
  homeFilterSalaryMax: document.getElementById('home-filter-salary-max'),
  homeFilterDistance: document.getElementById('home-filter-distance'),
  homeDistanceDisplay: document.getElementById('home-distance-display'),
  homeFilterDays: document.getElementById('home-filter-days'),
  // New: Payment Elements
  paymentBalanceDisplay: document.getElementById('payment-balance-display'),
  depositAmountInput: document.getElementById('deposit-amount-input'),
  depositFundsBtn: document.getElementById('deposit-funds-btn'),
  // New: Job Filter Elements
  jobFiltersForm: document.getElementById('job-filters-form'),
  filterTimeStart: document.getElementById('filter-time-start'),
  filterTimeEnd: document.getElementById('filter-time-end'),
  filterDaysCheckboxes: document.getElementById('filter-days-checkboxes'),
  filterPreferredLocation: document.getElementById('filter-preferred-location'),
  filterDistanceRadius: document.getElementById('filter-distance-radius'),
  distanceValueSpan: document.getElementById('distance-value'),
  applyJobFiltersBtn: document.getElementById('apply-job-filters-btn'),
  // New: Map Filter Elements
  mapFiltersForm: document.getElementById('map-filters-form'),
  mapFilterTimeStart: document.getElementById('map-filter-time-start'),
  mapFilterTimeEnd: document.getElementById('map-filter-time-end'),
  mapFilterDaysCheckboxes: document.getElementById('map-filter-days-checkboxes'),
  mapFilterDistanceRadius: document.getElementById('map-filter-distance-radius'),
  mapDistanceValueSpan: document.getElementById('map-distance-value'),
  applyMapFiltersBtn: document.getElementById('apply-map-filters-btn'),
  mapJobsList: document.getElementById('map-jobs-list'), // For jobs displayed next to the map
  workerInfoContent: document.getElementById('worker-info-content'),
  rateWorkerForm: document.getElementById('rate-worker-form'),
  companyChatMessages: document.getElementById('company-chat-messages'),
  companyChatInput: document.getElementById('company-chat-input'),
  companyChatSendBtn: document.getElementById('company-chat-send-btn'),
};

// --- UI HELPERS ---

// Shows the loading overlay.
function showLoader() {
  state.isLoading = true;
  if (DOM.loadingOverlay) DOM.loadingOverlay.classList.remove('hidden');
}

function hideLoader() {
  state.isLoading = false;
  if (DOM.loadingOverlay) DOM.loadingOverlay.classList.add('hidden');
}

// Displays a notification banner.
function notify(message, type = 'info') {
  if (!DOM.notificationBanner) return;
  DOM.notificationBanner.textContent = message;
  DOM.notificationBanner.style.background = type === 'error' ? '#dc2626' : '#2563eb';
  DOM.notificationBanner.classList.remove('hidden');
  setTimeout(() => DOM.notificationBanner.classList.add('hidden'), 3000);
}

// Formats a number as currency.
function formatCurrency(amount) {
  return Number(amount).toLocaleString('vi-VN') + 'đ';
}

// --- API WRAPPER ---

// Generic API handler with centralized loading and error handling.

// Generic API handler with centralized loading and error handling
async function api(path, method = 'GET', body = null) {
  showLoader();
  const headers = {
    ...(state.token ? { Authorization: `Bearer ${state.token}` } : {}),
  };

  let requestBody = null;
  if (body) {
    if (body instanceof FormData) {
      requestBody = body;
    } else {
      headers['Content-Type'] = 'application/json';
      requestBody = JSON.stringify(body);
    }
  }

  const response = await fetch(path, { method, headers, body: requestBody });
  try {
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Yêu cầu thất bại');
    }
    return data;
  } finally {
    // Always hide loader regardless of success or failure
    hideLoader();
  }
}


// --- AUTHENTICATION ---

// Sets the session token and user data.
function setSession(token, user) {
  state.token = token;
  state.user = user;
  localStorage.setItem('fica_token', token);
  localStorage.setItem('fica_user', JSON.stringify(user));
  renderByAuth();
  loadJobs(); // Ensure jobs are loaded for the new user session.
}

// Clears the session token and user data.
function clearSession() {
  state.token = '';
  state.user = null;
  localStorage.removeItem('fica_token');
  localStorage.removeItem('fica_user');
  renderByAuth();
}

// --- NAVIGATION & TABS ---

// Sets the active tab.
function setActiveTab(tabKey) {
  document.querySelectorAll('.nav-link').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tabKey);
  });

  document.querySelectorAll('.tab-pane').forEach((pane) => {
    pane.classList.toggle('active', pane.id === `tab-${tabKey}`);
  });

  // Show/hide the map wrapper which is now outside the tab panes
  const mapWrapper = document.getElementById('map-container-wrapper');
  if (mapWrapper) mapWrapper.classList.toggle('hidden', tabKey !== 'map');
}

// Adjusts the UI based on authentication state.
function renderByAuth() {
  const loggedIn = Boolean(state.token && state.user);
  // Auth buttons
  if (DOM.openRegisterBtn) DOM.openRegisterBtn.classList.toggle('hidden', loggedIn);
  if (DOM.openLoginBtn) DOM.openLoginBtn.classList.toggle('hidden', loggedIn);
  if (DOM.logoutBtn) DOM.logoutBtn.classList.toggle('hidden', !loggedIn);

  // Get nav buttons that need to be toggled
  const companyNavBtn = document.querySelector('[data-tab="company"]');
  const profileNavBtn = document.querySelector('[data-tab="profile"]');
  const findJobsNavBtn = document.querySelector('[data-tab="jobs"]');
  const findWorkersNavBtn = document.querySelector('[data-tab="find-workers"]');
  const paymentNavBtn = document.querySelector('[data-tab="payment"]');

  if (!loggedIn) {
    // --- Guest View ---
    if (DOM.sidebarCard) DOM.sidebarCard.classList.add('hidden');
    if (DOM.applicationsSection) DOM.applicationsSection.classList.add('hidden');
    if (DOM.currentJobsSection) DOM.currentJobsSection.classList.add('hidden');
    if (DOM.companyManageSection) DOM.companyManageSection.classList.add('hidden');
    if (DOM.marketLayout) DOM.marketLayout.style.gridTemplateColumns = '1fr';
    if (companyNavBtn) companyNavBtn.classList.add('hidden');
    if (paymentNavBtn) paymentNavBtn.classList.add('hidden');
    if (profileNavBtn) profileNavBtn.classList.add('hidden');
    if (findJobsNavBtn) findJobsNavBtn.classList.remove('hidden');
    if (findWorkersNavBtn) findWorkersNavBtn.classList.add('hidden');
    if (DOM.homeFilterSection) DOM.homeFilterSection.classList.add('hidden');

    loadJobs(); // Load jobs for guests
    setActiveTab('home');
    return;
  }

  // --- Logged-In View ---
  const isCompany = state.user.role === 'company';
  const isWorker = state.user.role === 'worker';

  // Sidebar only for companies
  if (DOM.sidebarCard) DOM.sidebarCard.classList.toggle('hidden', !isCompany);
  if (DOM.sidebarNote) DOM.sidebarNote.classList.toggle('hidden', isCompany);

  // Điều chỉnh layout: Nếu là worker (ẩn sidebar) thì mở rộng content ra 1 cột
  // Nếu là company (hiện sidebar) thì chia cột như cũ, trừ khi trên mobile
  if (DOM.marketLayout) {
    if (!isCompany && window.innerWidth > 992) {
      DOM.marketLayout.style.gridTemplateColumns = '1fr';
    } else {
      DOM.marketLayout.style.removeProperty('grid-template-columns');
    }
  }

  // Toggle role-specific nav buttons
  if (DOM.homeFilterSection) DOM.homeFilterSection.classList.toggle('hidden', !isWorker);
  if (companyNavBtn) companyNavBtn.classList.toggle('hidden', isCompany);
  if (paymentNavBtn) paymentNavBtn.classList.toggle('hidden', !isCompany);
  if (profileNavBtn) profileNavBtn.classList.remove('hidden');
  if (findJobsNavBtn) findJobsNavBtn.classList.toggle('hidden', isCompany);
  if (findWorkersNavBtn) findWorkersNavBtn.classList.toggle('hidden', !isCompany);

  // Reset content sections
  if (DOM.applicationsSection) DOM.applicationsSection.classList.toggle('hidden', !isWorker);
  if (DOM.currentJobsSection) DOM.currentJobsSection.classList.toggle('hidden', !isWorker);
  if (DOM.companyManageSection) DOM.companyManageSection.classList.add('hidden'); // Hidden by default, shown on job click

  // Load initial data
  loadJobs();
  loadWallet();
  loadProfile();
  loadNotifications();
  
  if (isWorker) {
    loadAppliedJobs();
    loadCurrentJobs();
  }

  setActiveTab('home');
}

// --- FEATURES: COMPANIES ---

// Loads and renders the list of companies.
async function loadCompanies() {
  try {
    // LƯU Ý: Chức năng này giả định có một API endpoint mới là /api/companies
    const data = await api('/api/companies');
    if (!DOM.companiesGrid) return;
    DOM.companiesGrid.innerHTML = '';

    if (!data.companies || !data.companies.length) {
      DOM.companiesGrid.innerHTML = '<p class="muted-note">Chưa có doanh nghiệp nào trên hệ thống.</p>';
      return;
    }

    data.companies.forEach((company) => {
      const card = document.createElement('article');
      card.className = 'job-card'; // Tái sử dụng style của job-card
      card.innerHTML = `
        <h4>${company.name}</h4>
        <p class="job-meta">Email: ${company.email}</p>
        <p class="job-meta">Điện thoại: ${company.phone}</p>
        <p class="job-meta">Rating: ${Number(company.rating || 0).toFixed(1)} sao</p>
      `;
      DOM.companiesGrid.appendChild(card);
    });
  } catch (error) {
    notify('Không thể tải danh sách doanh nghiệp. ' + error.message, 'error');
    DOM.companiesGrid.innerHTML = '<p class="muted-note">Lỗi khi tải danh sách doanh nghiệp.</p>';
  }
}

// --- FEATURES: WORKERS ---

async function loadWorkers() {
  try {
    // This assumes a new backend endpoint /api/company/workers exists
    const data = await api('/api/company/workers');
    if (!DOM.workersGrid) return;
    DOM.workersGrid.innerHTML = '';

    if (!data.workers || !data.workers.length) {
      DOM.workersGrid.innerHTML = '<p class="muted-note">Không tìm thấy người lao động nào.</p>';
      return;
    }

    data.workers.forEach((worker) => {
      const card = document.createElement('article');
      card.className = 'job-card';
      card.innerHTML = `
        <h4>${worker.name}</h4>
        <p class="job-meta">Email: ${worker.email}</p>
        <p class="job-meta">SĐT: ${worker.phone}</p>
        <p class="job-meta"><strong>Rating: ${Number(worker.rating || 0).toFixed(1)} ⭐</strong></p>
        <div class="job-footer"><button class="ghost-btn">Xem hồ sơ</button></div>
      `;
      DOM.workersGrid.appendChild(card);
    });
  } catch (error) {
    notify('Không thể tải danh sách người lao động. ' + error.message, 'error');
  }
}
// --- FEATURES: JOBS ---

// Renders a list of jobs.

function renderJobs(jobs, targetElement = DOM.jobsGrid) {
  if (!DOM.jobsGrid) return;
  DOM.jobsGrid.innerHTML = '';

  if (!jobs.length) {
    DOM.jobsGrid.innerHTML = '<p class="muted-note">Chưa có công việc phù hợp.</p>';
    return;
  }

  jobs.forEach((job) => {
    const card = document.createElement('article');
    card.className = 'job-card';

    // --- LOGIC MỚI: HIỂN THỊ LƯƠNG THEO VAI TRÒ ---
    // Người lao động sẽ thấy lương sau khi trừ phí nền tảng.
    // Doanh nghiệp thấy lương gốc đã đăng.
    const isWorker = state.user?.role === 'worker';
    const displaySalary = isWorker ? job.salary * (1 - FEE_WORKER) : job.salary;

    // Đảm bảo chỉ role 'company' mới được coi là doanh nghiệp
    const isCompany = state.user && state.user.role === 'company';
    const btnLabel = isCompany ? 'Quản lý' : 'Ứng tuyển';
    const jobStatus = job.status || 'open';

    // Logic hiển thị số lượng
    const hired = job.hired_count || 0;
    const quantity = job.quantity || 1;

    // Hiển thị khung giờ làm việc
    const workingTimeDisplay = (job.start_hour !== undefined && job.end_hour !== undefined) 
      ? `⏰ ${job.start_hour}h - ${job.end_hour}h` 
      : `⏰ ${job.working_time || 'Thỏa thuận'}`;

    card.innerHTML = `
      <h4>${job.title}</h4>
      <p class="job-meta">${job.location}</p>
      <p class="job-meta">${workingTimeDisplay} (${job.start_date} - ${job.end_date})</p>
      <p class="job-meta"><strong>${formatCurrency(displaySalary)}</strong></p>
      <p class="job-meta">${job.company?.name || 'Công ty'} | ${Number(job.company?.rating || 5).toFixed(1)} sao</p>
      <div class="badge-quantity">Đã tuyển: ${hired}/${quantity}</div>
      <div class="job-footer">
        <div style="display: flex; flex-direction: column; gap: 4px;">
          <span class="status-badge status-${jobStatus}">${jobStatus}</span>
          ${(() => {
            if (state.userLocation && job.lat && job.lng) {
              const dist = calculateDistance(state.userLocation.lat, state.userLocation.lng, job.lat, job.lng);
              if (dist !== null && dist !== Infinity) {
                return `<span style="font-size: 12px; color: var(--green); font-weight: 600;">📍 ${dist.toFixed(1)} km away</span>`;
              }
            }
            return '';
          })()}
        </div>
        <button class="primary-btn">${btnLabel}</button>
      </div>
    `;

    card.querySelector('button').addEventListener('click', () => {
      if (isCompany) {
        state.currentJob = job; // Set the current job context for chat and other actions
        if (DOM.manageJobId) DOM.manageJobId.value = job.id;
        if (DOM.manageJobTitle) DOM.manageJobTitle.textContent = `${job.title} (${job.hired_count || 0}/${job.quantity || 1})`;
        if (DOM.companyManageSection) DOM.companyManageSection.classList.remove('hidden');
        if (DOM.jobDetail) DOM.jobDetail.classList.add('hidden');
        // Reset detail panel
        if (DOM.workerDetailPanel) DOM.workerDetailPanel.classList.add('hidden');
        loadApplicants();
      } else {
        showJobDetail(job.id);
      }
      setActiveTab('jobs');
    });
    targetElement.appendChild(card);
  });
}

// Loads and renders the list of jobs.
async function loadJobs() {
  try {
    // Company users see their own jobs
    if (state.user && state.user.role === 'company') {
      const data = await api('/api/company/jobs');
      const jobs = data.jobs.map((job) => ({ ...job, company: state.user }));
      state.currentJobs = jobs;
      renderJobs(jobs, DOM.jobsGrid);
      return;
    }
    // Workers and guests see the public marketplace
    const activeTab = document.querySelector('.nav-link.active')?.dataset.tab;
    
    // Thu thập tham số tìm kiếm
    let keyword = '';
    let locationText = '';
    const filters = { status: 'open' };

    // Tọa độ tham chiếu để lọc (mặc định là vị trí thực của user)
    let refLat = state.userLocation?.lat;
    let refLng = state.userLocation?.lng;

    if (activeTab === 'home' && DOM.homeFilterForm) {
      keyword = DOM.homeFilterKeyword.value;
      locationText = DOM.homeFilterLocation.value.trim();

      // Nếu người dùng nhập địa chỉ cụ thể, thực hiện Geocoding qua Nominatim
      if (locationText) {
        try {
          const geoRes = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(locationText)}&limit=1`);
          const geoData = await geoRes.json();
          
          if (geoData && geoData.length > 0) {
            refLat = parseFloat(geoData[0].lat);
            refLng = parseFloat(geoData[0].lon);
          } else {
            notify('Không tìm thấy tọa độ cho địa chỉ này. Vui lòng nhập chi tiết hơn.', 'error');
            state.currentJobs = [];
            renderJobs([], DOM.jobsGrid);
            return;
          }
        } catch (err) {
          console.error("Geocoding error:", err);
        }
      }

      if (DOM.homeFilterCategory.value) filters.category = DOM.homeFilterCategory.value;
      if (DOM.homeFilterHourStart.value) filters.min_hour = DOM.homeFilterHourStart.value;
      if (DOM.homeFilterHourEnd.value) filters.max_hour = DOM.homeFilterHourEnd.value;
      if (DOM.homeFilterSalaryMin.value) filters.min_salary = DOM.homeFilterSalaryMin.value;
      if (DOM.homeFilterSalaryMax.value) filters.max_salary = DOM.homeFilterSalaryMax.value;
      
      if (DOM.homeFilterDistance.value && refLat && refLng) {
        filters.user_lat = refLat;
        filters.user_lng = refLng;
        filters.max_distance = DOM.homeFilterDistance.value;
      }
    }

    filters.search = keyword;
    filters.location = locationText;

    if (DOM.filterTimeStart && DOM.filterTimeStart.value) filters.min_hour = DOM.filterTimeStart.value;
    if (DOM.filterTimeEnd && DOM.filterTimeEnd.value) filters.max_hour = DOM.filterTimeEnd.value;
    if (DOM.filterPreferredLocation && DOM.filterPreferredLocation.value) filters.preferred_location = DOM.filterPreferredLocation.value;
    
    const selectedDays = Array.from(DOM.filterDaysCheckboxes ? DOM.filterDaysCheckboxes.querySelectorAll('input[name="filter_days"]:checked') : [])
                              .map(cb => cb.value).join(',');
    if (selectedDays) filters.days = selectedDays;

    // Add user location and distance if available
    if (state.userLocation && DOM.filterDistanceRadius && DOM.filterDistanceRadius.value) {
      filters.user_lat = state.userLocation.lat;
      filters.user_lng = state.userLocation.lng;
      filters.max_distance = DOM.filterDistanceRadius.value; // in km
    }

    const queryString = new URLSearchParams(filters).toString();
    const data = await api(`/api/jobs?${queryString}`);
    state.currentJobs = data.jobs;

    if (activeTab === 'map') {
      renderJobs(data.jobs, DOM.mapJobsList); // Render to map sidebar
    } else {
      renderJobs(data.jobs, DOM.jobsGrid); // Render to main jobs grid
    }
  } catch (error) {
    notify(error.message, 'error');
  }
}

// Shows the job detail view.
async function showJobDetail(jobId) {
  try {
    // FIX: Add a guard clause to ensure a user is logged in before proceeding.
    if (!state.user) {
      notify('Vui lòng đăng nhập để xem chi tiết và ứng tuyển.', 'error');
      if (DOM.authPanel) DOM.authPanel.classList.remove('hidden');
      return;
    }

    let job;

    if (state.user.role === 'worker') {
      const data = await api(`/api/worker/jobs/${jobId}`);
      job = data.job;
    } else {
      // This path is for a company user, but they are typically routed to the manage page.
      job = state.currentJobs.find((item) => item.id === Number(jobId));
    }

    if (!job) {
      throw new Error('Không tìm thấy chi tiết công việc.');
    }

    state.currentJob = job;
    if (DOM.jobDetail) DOM.jobDetail.classList.remove('hidden');
    if (DOM.jobApplyBtn) DOM.jobApplyBtn.classList.toggle('hidden', state.user.role !== 'worker');

    // --- LOGIC MỚI: HIỂN THỊ LƯƠNG THEO VAI TRÒ ---
    const isWorker = state.user?.role === 'worker';
    const displaySalary = isWorker ? job.salary * (1 - FEE_WORKER) : job.salary;
    const salaryLabel = isWorker ? 'Lương thực nhận' : 'Lương chi trả';

    const workingTimeDisplay = (job.start_hour !== undefined && job.end_hour !== undefined) 
      ? `${job.start_hour}h - ${job.end_hour}h` 
      : (job.working_time || 'Thỏa thuận');

    if (DOM.jobDetailContent) {
      DOM.jobDetailContent.innerHTML = `
        <h3>${job.title}</h3>
        <p><strong>Địa điểm:</strong> ${job.location}</p>
        <p><strong>${salaryLabel}:</strong> ${formatCurrency(displaySalary)}</p>
        <p><strong>Tiến độ tuyển dụng:</strong> ${job.hired_count || 0} / ${job.quantity || 1} nhân sự</p>
        <p><strong>Khung giờ:</strong> ${workingTimeDisplay} (${job.start_date} - ${job.end_date})</p>
        <p><strong>Mô tả:</strong> ${job.description}</p>
        <p><strong>Công ty:</strong> ${job.company?.name || state.user.name}</p>
      `;
    }

    // Tự động thiết lập người nhận là công ty đăng tuyển
    if (job.company) {
      if (DOM.chatReceiverId) DOM.chatReceiverId.value = job.company.id;
      loadChat(job.company.id);
    }

    // --- LOGIC MỚI: CHAT VISIBILITY (WORKER SIDE) ---
    // Chỉ hiện chat khi đã ứng tuyển VÀ được duyệt (approved)
    const application = state.appliedJobs.find(app => app.job.id === job.id);
    const chatBox = DOM.jobDetail.querySelector('.chat-box');
    if (chatBox) {
      const canChat = application && application.status === 'approved';
      chatBox.classList.toggle('hidden', !canChat);
    }

    updateJobDetailButtons();
  } catch (error) {
    notify(error.message, 'error');
  }
}

// Updates the job detail buttons based on application status.
function updateJobDetailButtons() {
  if (!state.currentJob || !DOM.jobDetail || DOM.jobDetail.classList.contains('hidden')) {
    return; // Do nothing if detail view is not visible
  }

  const application = state.appliedJobs.find(app => app.job.id === state.currentJob.id);

  // Use cloneNode to safely remove all previous event listeners
  const newBtn = DOM.jobApplyBtn ? DOM.jobApplyBtn.cloneNode(true) : null;
  if (!newBtn) return;

  DOM.jobApplyBtn.parentNode.replaceChild(newBtn, DOM.jobApplyBtn);
  DOM.jobApplyBtn = newBtn; // Re-assign DOM reference

  // Reset styles and state
  DOM.jobApplyBtn.disabled = false;
  DOM.jobApplyBtn.classList.remove('ghost-btn');
  DOM.jobApplyBtn.classList.add('primary-btn');

  if (application) {
    if (application.status === 'applied') {
      DOM.jobApplyBtn.textContent = 'Hủy ứng tuyển';
      DOM.jobApplyBtn.classList.replace('primary-btn', 'ghost-btn');
      DOM.jobApplyBtn.addEventListener('click', () => cancelApplicationFE(state.currentJob.id));
    } else {
      DOM.jobApplyBtn.textContent = `Trạng thái: ${application.status}`;
      DOM.jobApplyBtn.disabled = true;
    }
  } else {
    DOM.jobApplyBtn.textContent = 'Ứng tuyển';
    DOM.jobApplyBtn.addEventListener('click', applyCurrentJob);
  }
}

// Applies for the current job.
async function applyCurrentJob() {
  try {
    if (!state.currentJob) {
      throw new Error('Bạn chưa chọn công việc.');
    }

    await api(`/api/worker/jobs/${state.currentJob.id}/apply`, 'POST');
    notify('Ứng tuyển thành công.');
    await loadAppliedJobs(); // Await to ensure state is fresh before UI update
  } catch (error) {
    notify(error.message, 'error');
  }
}

// Cancels the application for a job.
async function cancelApplicationFE(jobId) {
  try {
    if (!confirm('Bạn có chắc chắn muốn hủy ứng tuyển cho công việc này?')) {
      return;
    }
    // The backend route for canceling is a PATCH request
    await api(`/api/worker/jobs/${jobId}/cancel`, 'PATCH');
    notify('Đã hủy ứng tuyển thành công.');
    loadAppliedJobs(); // Refresh the list
  } catch (error) {
    notify(error.message, 'error');
  }
}

// Loads the current jobs for a worker.
async function loadCurrentJobs() {
  try {
    const data = await api('/api/worker/current-jobs');
    if (!DOM.currentJobsList) return;
    DOM.currentJobsList.innerHTML = '';

    if (!data.jobs || !data.jobs.length) {
      DOM.currentJobsList.innerHTML = '<li class="muted-note" style="border: none; padding: 10px 0;">Bạn chưa có công việc nào đang thực hiện.</li>';
      return;
    }

    data.jobs.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'application-card';
      li.style.borderColor = '#2D7A59'; // Highlight border for active jobs
      li.style.backgroundColor = '#f0fdf4';

      li.innerHTML = `
        <div class="app-card-main">
          <strong>${item.job.title}</strong>
          <span class="job-meta">Công ty: ${item.job.company.name} | SĐT: ${item.job.company.phone}</span>
        </div>
        <div class="app-card-status">
          <span class="status-badge status-in_progress">Đang thực hiện</span>
          <button class="primary-btn" onclick="showJobDetail(${item.job.id}); setActiveTab('jobs');">Xem chi tiết</button>
        </div>
      `;
      
      DOM.currentJobsList.appendChild(li);
    });
  } catch (error) {
    notify(error.message, 'error');
  }
}

// Loads the applied jobs for a worker.
async function loadAppliedJobs() {
  try {
    const data = await api('/api/worker/applied-jobs');
    state.appliedJobs = data.applications; // Store applications in state
    if (!DOM.applicationsList) return;
    DOM.applicationsList.innerHTML = '';

    if (!data.applications.length) {
      DOM.applicationsList.innerHTML = '<li class="muted-note" style="border: none; padding: 10px 0;">Bạn chưa ứng tuyển công việc nào.</li>';
      // Still need to update job detail in case all applications were cancelled
      updateJobDetailButtons();
      return;
    }

    data.applications.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'application-card'; // New class for styling

      let actionButton = '';
      if (item.status === 'applied') {
        actionButton = `<button class="cancel-btn" data-job-id="${item.job.id}">Hủy</button>`;
      }

      let ratingForm = '';
      // Allow rating if the job is completed
      if (item.job.status === 'completed') {
        ratingForm = `
          <form class="rate-company-form" data-job-id="${item.job.id}" data-company-id="${item.job.company.id}">
            <h6 style="margin: 10px 0 5px;">Đánh giá công ty</h6>
            <div class="input-group" style="display: flex; gap: 8px; margin-bottom: 8px;">
              <input type="number" name="score" min="1" max="5" placeholder="Sao (1-5)" required style="width: 100px;" />
              <input type="text" name="comment" placeholder="Nhận xét của bạn" required style="flex: 1;" />
            </div>
            <button type="submit" class="ghost-btn" style="width: 100%;">Gửi</button>
          </form>
        `;
      }

      li.innerHTML = `
        <div class="app-card-main">
          <strong>${item.job.title}</strong>
          <span class="job-meta">${item.job.company.name}</span>
        </div>
        <div class="app-card-status">
          <span class="status-badge status-${item.status}">${item.status}</span>
          ${actionButton}
        </div>
        ${ratingForm}
      `;

      DOM.applicationsList.appendChild(li);
    });

    // Add event listeners after rendering
    DOM.applicationsList.querySelectorAll('.cancel-btn').forEach(btn => {
      btn.addEventListener('click', (e) => cancelApplicationFE(e.target.dataset.jobId));
    });

    DOM.applicationsList.querySelectorAll('.rate-company-form').forEach(form => {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const body = {
            target_user_id: Number(e.target.dataset.companyId),
            job_id: Number(e.target.dataset.jobId),
            score: Number(e.target.score.value),
            comment: e.target.comment.value,
          };
          await api('/api/ratings', 'POST', body);
          notify('Cảm ơn bạn đã đánh giá!');
          loadAppliedJobs(); // Refresh list
        } catch (error) {
          notify(error.message, 'error');
        }
      });
    });

    // Update the job detail view if it's open
    if (state.currentJob) {
        updateJobDetailButtons();
    }
  } catch (error) {
    notify(error.message, 'error');
  }
}

// --- FEATURES: COMPANY MANAGEMENT ---

// Loads the applicants for a job.

async function loadApplicants() {
  try {
    if (!DOM.manageJobId) return;
    const jobId = Number(DOM.manageJobId.value);
    if (!jobId) {
      throw new Error('Cần có Job ID.');
    }

    const data = await api(`/api/company/jobs/${jobId}/applicants`);
    state.currentApplicants = data.applicants;
    if (!DOM.applicantsList) return;
    DOM.applicantsList.innerHTML = '';

    if (data.applicants.length === 0) {
      DOM.applicantsList.innerHTML = '<li class="muted-note">Chưa có ứng viên nào.</li>';
      return;
    }

    data.applicants.forEach((app) => {
      const li = document.createElement('li');
      li.style.cursor = 'pointer';
      li.innerHTML = `
        <strong>${app.worker.name}</strong> 
        <span class="muted-note">(${app.status})</span><br>
        <small>App ID: ${app.id}</small>
      `;
      
      li.addEventListener('click', () => {
        if (DOM.manageApplicationId) DOM.manageApplicationId.value = app.id;
        if (DOM.manageWorkerId) DOM.manageWorkerId.value = app.worker.id;
        // Pass status to render logic
        renderWorkerDetail(app);
      });
      DOM.applicantsList.appendChild(li);
    });
  } catch (error) {
    notify(error.message, 'error');
  }
}

// Renders the worker detail panel.
function renderWorkerDetail(application) {
  const worker = application.worker;
  const status = application.status;
  if (DOM.workerDetailPanel) DOM.workerDetailPanel.classList.remove('hidden');
  if (DOM.workerActions) DOM.workerActions.classList.remove('hidden');
  
  const ratingDisplay = worker.rating ? `${Number(worker.rating).toFixed(1)} ⭐` : 'Chưa có đánh giá';

  if (DOM.workerInfoContent) {
    DOM.workerInfoContent.innerHTML = `
      <div style="display: flex; gap: 20px; align-items: start; margin-bottom: 20px;">
        <img src="${worker.avatar_url || 'https://placehold.co/80x80/e2e8f0/64748b?text=User'}" 
             style="width: 80px; height: 80px; border-radius: 50%; object-fit: cover; border: 2px solid var(--green-light);">
        <div>
          <h4 style="margin: 0 0 5px 0;">${worker.name}</h4>
          <p class="job-meta" style="margin: 0;">${worker.email || 'N/A'}</p>
          <p class="job-meta" style="margin: 0;">${worker.phone || 'N/A'}</p>
          <p style="margin: 5px 0 0 0; color: var(--green); font-weight: 600;">${ratingDisplay}</p>
        </div>
      </div>
      <div style="display: flex; flex-direction: column; gap: 12px;">
        <div class="card" style="padding: 12px; background: #f8fafc; box-shadow: none; border-color: #e2e8f0;">
          <h5 style="margin: 0 0 5px 0; color: #334155;">Kinh nghiệm làm việc</h5>
          <p style="margin: 0; font-size: 0.95rem;">${worker.work_experience || 'Chưa có thông tin'}</p>
        </div>
        <div class="card" style="padding: 12px; background: #f8fafc; box-shadow: none; border-color: #e2e8f0;">
          <h5 style="margin: 0 0 5px 0; color: #334155;">Kỹ năng</h5>
          <div style="display: flex; gap: 5px; flex-wrap: wrap;">
            ${(worker.skills || 'Chưa cập nhật').split(',').map(s => `<span class="badge-quantity" style="margin: 0;">${s.trim()}</span>`).join('')}
          </div>
        </div>
        <div class="card" style="padding: 12px; background: #f8fafc; box-shadow: none; border-color: #e2e8f0;">
          <h5 style="margin: 0 0 5px 0; color: #334155;">Giới thiệu</h5>
          <p style="margin: 0; font-size: 0.95rem; font-style: italic;">"${worker.personal_description || 'Chưa có mô tả cá nhân'}"</p>
        </div>
      </div>
    `;
  }

  // Show rating form.
  if (DOM.rateWorkerForm) DOM.rateWorkerForm.classList.remove('hidden');

  // Setup Approve / Cancel buttons
  const approveBtn = document.getElementById('approve-worker-btn');
  if (approveBtn) {
    // Reset clone to clear listeners
    const newApproveBtn = approveBtn.cloneNode(true);
    approveBtn.parentNode.replaceChild(newApproveBtn, approveBtn);
    
    if (status === 'approved') {
        newApproveBtn.textContent = 'Hủy duyệt (Trong vòng 1h)';
        newApproveBtn.classList.replace('primary-btn', 'cancel-btn');
        newApproveBtn.onclick = cancelApprovalFE;
    } else if (status === 'applied') {
        newApproveBtn.textContent = 'Duyệt ứng viên này';
        newApproveBtn.classList.replace('cancel-btn', 'primary-btn');
        newApproveBtn.onclick = approveWorker;
    } else {
        newApproveBtn.classList.add('hidden');
    }
  }

  // --- LOGIC MỚI: CHAT VISIBILITY (COMPANY SIDE) ---
  // Chỉ hiện chat khi ứng viên đã được duyệt (approved)
  const chatBox = DOM.workerDetailPanel.querySelector('.chat-box');
  if (chatBox) chatBox.classList.toggle('hidden', status !== 'approved');

  // Load chat with this worker
  loadCompanyChat(worker.id);
}

async function cancelApprovalFE() {
    try {
        if (!DOM.manageApplicationId) return;
        const applicationId = Number(DOM.manageApplicationId.value);
        
        if (!confirm('Bạn có chắc muốn hủy duyệt ứng viên này? Hành động này chỉ khả dụng trong vòng 1 giờ sau khi duyệt.')) return;

        const data = await api(`/api/company/applications/${applicationId}/cancel-approval`, 'PATCH');
        notify('Đã hủy duyệt ứng viên.');

        // Update UI
        const updatedJob = data.job;
        updateJobState(updatedJob);
        
        // Refresh lists
        renderJobs(state.currentJobs);
        await loadApplicants();
        DOM.workerDetailPanel.classList.add('hidden');
    } catch (error) {
        notify(error.message, 'error');
    }
}

// Approves a worker for a job.
async function approveWorker() {
  try {
    if (!DOM.manageApplicationId) return;
    const applicationId = Number(DOM.manageApplicationId.value);
    if (!applicationId) {
      throw new Error('Cần chọn một ứng viên để duyệt.');
    }

    const data = await api(`/api/company/applications/${applicationId}/approve`, 'PATCH');
    notify('Đã duyệt người lao động.');

    // Logic to update UI without full reload:
    updateJobState(data.job);
    await loadApplicants();

    // 3. Re-render the main jobs grid with the updated data and reload applicants
    renderJobs(state.currentJobs);
    await loadApplicants();
  } catch (error) {
    notify(error.message, 'error');
  }

}

// Updates the job state.
function updateJobState(updatedJob) {
  // 1. Update the job in the main state array `state.currentJobs`
  const jobIndex = state.currentJobs.findIndex(j => j.id === updatedJob.id);
  if (jobIndex > -1) {
    // Merge the updated job data with the existing job object to preserve associations like 'company'
    state.currentJobs[jobIndex] = { ...state.currentJobs[jobIndex], ...updatedJob };
  }

  // 2. Update the currently managed job object
  if (state.currentJob && state.currentJob.id === updatedJob.id) {
    // Also merge here to ensure the detailed view context is up-to-date
    state.currentJob = { ...state.currentJob, ...updatedJob };
    if (DOM.manageJobTitle) {
      DOM.manageJobTitle.textContent = `${state.currentJob.title} (${state.currentJob.hired_count}/${state.currentJob.quantity})`;
    }

      renderJobs(state.currentJobs);
  }
}

// Updates the job status.
async function updateJobStatus() {
  try {
    if (!DOM.manageJobId) return;
    const jobId = Number(DOM.manageJobId.value);
    if (!jobId) {
      throw new Error('Cần có Job ID.');
    }

    await api(`/api/company/jobs/${jobId}/status`, 'PATCH', { status: DOM.manageStatus ? DOM.manageStatus.value : 'open' });
    notify('Đã cập nhật trạng thái công việc.');
    loadJobs();
  } catch (error) {
    notify(error.message, 'error');
  }
}

// --- FEATURES: MAP ---

// Plots the jobs on the map.
function plotJobsOnMap() {
  if (!state.mapInstance) return;

  // 1. Clear existing markers from the map and the tracking array
  state.mapMarkers.forEach(marker => marker.removeFrom(state.mapInstance));
  state.mapMarkers = [];

  if (!state.currentJobs || state.currentJobs.length === 0) return;

  // Filter jobs based on current map filters if available
  const filteredJobsForMap = getFilteredJobsForMap(state.currentJobs);
  if (filteredJobsForMap.length === 0) return;

  const bounds = [];

  // 2. Iterate through jobs and create markers
  state.currentJobs.forEach(job => {
    // In a real app, lat/lng would come from the database.
    // Here, we simulate them for demonstration if they don't exist.
    if (!job.lat || !job.lng) {
      job.lat = 21.0285 + (Math.random() - 0.5) * 0.2; // Randomly around Ha Noi
      job.lng = 105.8542 + (Math.random() - 0.5) * 0.2;
    }
    
    const marker = L.marker([job.lat, job.lng])
      .addTo(state.mapInstance)
      .bindPopup(`
        <div class="map-popup">
          <strong>${job.title}</strong><br>
          <span>${formatCurrency(job.salary)}</span><br>
          <button class="popup-view-btn" data-job-id="${job.id}">Xem chi tiết</button>
        </div>
      `);

    state.mapMarkers.push(marker); // Add all jobs to markers, filtering happens in getFilteredJobsForMap
    bounds.push([job.lat, job.lng]);
  });

  // 3. Use event delegation on the map to handle clicks on our custom buttons
  state.mapInstance.off('popupopen').on('popupopen', function (e) {
    const btn = e.popup.getElement().querySelector('.popup-view-btn');
    if (btn) {
      // This listener is added *after* the popup opens
      btn.addEventListener('click', (event) => {
        const jobId = event.target.dataset.jobId;
        if (jobId) {
          showJobDetail(jobId);
          setActiveTab('jobs');
        }
      });
    }
  });

  // 4. Adjust map view to fit all markers
  if (bounds.length > 0) {
    state.mapInstance.fitBounds(bounds, { padding: [50, 50] });
  }
}

// --- FEATURES: PAYMENT ---

async function loadPaymentInfo() {
  try {
    const data = await api('/api/wallet');
    if (DOM.paymentBalanceDisplay) DOM.paymentBalanceDisplay.textContent = `Số dư: ${formatCurrency(data.user.wallet_balance)}`;
  } catch (error) { console.error(error); }
}

async function depositFunds() {
  try {
    const amount = Number(DOM.depositAmountInput.value);
    if (!amount || amount <= 0) throw new Error('Vui lòng nhập số tiền hợp lệ.');
    const data = await api('/api/company/deposit', 'POST', { amount });
    notify(data.message);
    DOM.depositAmountInput.value = '';
    loadPaymentInfo();
    loadWallet();
  } catch (error) { notify(error.message, 'error'); }
}

// --- SHARED HELPERS ---

function calculateDistance(lat1, lon1, lat2, lon2) {
  if (!lat1 || !lon1 || !lat2 || !lon2) return null;
  return L.latLng(lat1, lon1).distanceTo(L.latLng(lat2, lon2)) / 1000; // Returns KM
}

// --- MISSING CORE FUNCTIONS ---

async function loadProfile() {
  try {
    const data = await api('/api/auth/me');
    if (DOM.profileInfo) {
      DOM.profileInfo.innerHTML = `
        <p><strong>Tài khoản:</strong> ${data.user.email}</p>
        <p><strong>Vai trò:</strong> ${data.user.role === 'worker' ? 'Người lao động' : 'Doanh nghiệp'}</p>
      `;
    }

    // Toggle and populate worker edit section
    const isWorker = data.user.role === 'worker';
    const workerSection = document.getElementById('worker-profile-section');
    if (workerSection) {
      workerSection.classList.toggle('hidden', !isWorker);
    }

    if (isWorker) {
      if (DOM.profileNameInput) DOM.profileNameInput.value = data.user.name || '';
      if (DOM.workExperienceInput) DOM.workExperienceInput.value = data.user.work_experience || '';
      if (DOM.skillsInput) DOM.skillsInput.value = data.user.skills || '';
      if (DOM.personalDescriptionInput) DOM.personalDescriptionInput.value = data.user.personal_description || '';
      if (DOM.profileAvatarDisplay) DOM.profileAvatarDisplay.src = data.user.avatar_url || 'https://placehold.co/150x150/e2e8f0/64748b?text=Avatar';
    }
  } catch (error) { console.error(error); }
}

async function loadWallet() {
  try {
    const data = await api('/api/wallet');
    if (DOM.walletBalance) DOM.walletBalance.textContent = `Số dư: ${formatCurrency(data.user.wallet_balance)}`;
  } catch (error) { console.error(error); }
}

async function loadNotifications() {
  try {
    const data = await api('/api/notifications');
    if (DOM.notificationsList) {
      DOM.notificationsList.innerHTML = data.notifications.length 
        ? data.notifications.map(n => `<li>${n.title}: ${n.content}</li>`).join('')
        : '<li class="muted-note">Không có thông báo mới.</li>';
    }
  } catch (error) { console.error(error); }
}

async function sendChat() {
  try {
    const receiverId = Number(DOM.chatReceiverId?.value);
    const message = DOM.chatInput?.value.trim();
    if (!receiverId || !message || !state.currentJob) return;
    await api(`/api/chat/${state.currentJob.id}/messages`, 'POST', { receiver_id: receiverId, message });
    DOM.chatInput.value = '';
    loadChat(receiverId);
  } catch (error) { notify(error.message, 'error'); }
}

async function loadChat(withUserId) {
  try {
    if (!state.currentJob || !withUserId) return;
    const data = await api(`/api/chat/${state.currentJob.id}/messages?withUserId=${withUserId}`);
    if (DOM.chatMessages) {
      DOM.chatMessages.innerHTML = data.messages.map(m => `<p><strong>${m.sender.name}:</strong> ${m.message}</p>`).join('');
      DOM.chatMessages.scrollTop = DOM.chatMessages.scrollHeight;
    }
  } catch (error) { console.error(error); }
}

async function sendCompanyChat() {
  try {
    const receiverId = Number(DOM.manageWorkerId?.value);
    const message = DOM.companyChatInput?.value.trim();
    if (!receiverId || !message || !state.currentJob) return;
    await api(`/api/chat/${state.currentJob.id}/messages`, 'POST', { receiver_id: receiverId, message });
    DOM.companyChatInput.value = '';
    loadCompanyChat(receiverId);
  } catch (error) { notify(error.message, 'error'); }
}

async function loadCompanyChat(withUserId) {
  try {
    if (!state.currentJob || !withUserId) return;
    const data = await api(`/api/chat/${state.currentJob.id}/messages?withUserId=${withUserId}`);
    if (DOM.companyChatMessages) {
      DOM.companyChatMessages.innerHTML = data.messages.map(m => `<p><strong>${m.sender.name}:</strong> ${m.message}</p>`).join('');
      DOM.companyChatMessages.scrollTop = DOM.companyChatMessages.scrollHeight;
    }
  } catch (error) { console.error(error); }
}

async function fundEscrow() {
  try {
    const jobId = Number(DOM.manageJobId.value);
    const workerId = Number(DOM.manageWorkerId.value);
    const amount = Number(DOM.manageAmount?.value) || null;
    const body = { job_id: jobId, worker_id: workerId };
    if (amount) body.amount = amount;
    const data = await api('/api/company/escrow/pay', 'POST', body);
    notify(`Đã nạp escrow #${data.escrow.id}`);
    loadWallet();
  } catch (error) { notify(error.message, 'error'); }
}

async function releaseEscrow() {
  try {
    const escrowId = Number(DOM.manageEscrowId?.value);
    if (!escrowId) throw new Error('Chưa chọn giao dịch.');
    await api(`/api/company/escrow/${escrowId}/release`, 'POST');
    notify('Giải ngân thành công');
    loadWallet();
  } catch (error) { notify(error.message, 'error'); }
}

async function updateWorkerProfile() {
  try {
    const formData = new FormData(DOM.workerProfileForm);
    const body = Object.fromEntries(formData);
    body.available_days = Array.from(DOM.availableDaysCheckboxes.querySelectorAll('input:checked')).map(cb => cb.value).join(',');
    
    // Lấy ảnh đại diện hiện tại từ giao diện hiển thị
    if (DOM.profileAvatarDisplay) {
      body.avatar_url = DOM.profileAvatarDisplay.src;
    }

    const data = await api('/api/profile/worker', 'PATCH', body);
    
    // Cập nhật state và localStorage mà không reset UI
    state.user = data.user;
    localStorage.setItem('fica_user', JSON.stringify(data.user));
    
    loadProfile(); // Chỉ cập nhật lại thông tin hiển thị trong tab hồ sơ
    notify('Cập nhật hồ sơ thành công');
  } catch (error) { notify(error.message, 'error'); }
}

async function handleAvatarUpload(event) {
  try {
    const file = event.target.files[0];
    if (!file) return;

    // 1. Client-side preview
    const reader = new FileReader();
    reader.onload = (e) => {
      if (DOM.profileAvatarDisplay) {
        DOM.profileAvatarDisplay.src = e.target.result;
      }
    };
    reader.readAsDataURL(file);

    // 2. Server-side upload
    const formData = new FormData();
    formData.append('avatar', file);
    const data = await api('/api/upload/avatar', 'POST', formData);
    notify('Tải ảnh đại diện thành công');
  } catch (error) { notify(error.message, 'error'); }
}

// --- UI UTILITIES ---

/**
 * Initializes auto-resizing for textareas (e.g., job description)
 */
function initAutoResizeTextarea() {
  const tx = document.getElementById('job-desc-textarea');
  if (!tx) return;
  tx.addEventListener('input', function() {
    this.style.height = 'auto';
    this.style.height = (this.scrollHeight) + 'px';
  });
}

/**
 * Initializes address suggestions using OpenStreetMap Nominatim API
 */
function initLocationSearch() {
  const input = document.getElementById('job-location-input');
  const suggestionsList = document.getElementById('location-suggestions');
  const latInput = document.getElementById('job-lat');
  const lngInput = document.getElementById('job-lng');
  let timeoutId;

  if (!input || !suggestionsList) return;

  input.addEventListener('input', (e) => {
    const query = e.target.value;
    clearTimeout(timeoutId);

    if (query.length < 3) {
      suggestionsList.classList.add('hidden');
      return;
    }

    timeoutId = setTimeout(async () => {
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5`);
        const results = await res.json();
        
        suggestionsList.innerHTML = '';
        if (results.length > 0) {
          results.forEach(item => {
            const li = document.createElement('li');
            li.textContent = item.display_name;
            li.addEventListener('click', () => {
              input.value = item.display_name;
              latInput.value = item.lat;
              lngInput.value = item.lon;
              suggestionsList.classList.add('hidden');
            });
            suggestionsList.appendChild(li);
          });
          suggestionsList.classList.remove('hidden');
        } else {
          suggestionsList.classList.add('hidden');
        }
      } catch (err) {
        console.error('Location search error:', err);
      }
    }, 500);
  });

  document.addEventListener('click', (e) => {
    if (!input.contains(e.target) && !suggestionsList.contains(e.target)) {
      suggestionsList.classList.add('hidden');
    }
  });
}

/**
 * Automatically detect user location and refresh view
 */
function detectUserLocation() {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition((pos) => {
      state.userLocation = {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude
      };
      loadJobs(); // Refresh to calculate distances
    }, (err) => console.warn("Geolocation denied or error:", err.message));
  }
}

// Helper to get filtered jobs for map display (client-side filtering for map markers)
function getFilteredJobsForMap(jobs) {
  const filters = {};
  if (DOM.mapFilterTimeStart && DOM.mapFilterTimeStart.value) filters.min_hour = parseInt(DOM.mapFilterTimeStart.value);
  if (DOM.mapFilterTimeEnd && DOM.mapFilterTimeEnd.value) filters.max_hour = parseInt(DOM.mapFilterTimeEnd.value);
  
  const selectedDays = Array.from(DOM.mapFilterDaysCheckboxes ? DOM.mapFilterDaysCheckboxes.querySelectorAll('input[name="filter_days"]:checked') : [])
                            .map(cb => cb.value);
  if (selectedDays.length > 0) filters.days = selectedDays;

  let filtered = jobs;

  if (filters.min_hour !== undefined) {
    filtered = filtered.filter(job => job.start_time_hour >= filters.min_hour); // Assuming job has start_time_hour
  }
  if (filters.max_hour !== undefined) {
    filtered = filtered.filter(job => job.end_time_hour <= filters.max_hour); // Assuming job has end_time_hour
  }
  if (filters.days && filters.days.length > 0) {
    filtered = filtered.filter(job => {
      // Assuming job.available_days is a comma-separated string like "Mon,Tue"
      const jobDays = job.available_days ? job.available_days.split(',') : [];
      return filters.days.some(day => jobDays.includes(day));
    });
  }

  // Distance filtering (already handled by backend loadJobs, but for client-side marker display if needed)
  if (state.userLocation && filters.max_distance !== undefined) {
    filtered = filtered.filter(job => {
      const distance = calculateDistance(state.userLocation.lat, state.userLocation.lng, job.lat, job.lng);
      return distance <= filters.max_distance * 1000; // Convert km to meters
    });
  }

  return filtered;
}


// Initializes the map.
function initMap() {
  if (state.mapInstance) {
    setTimeout(() => state.mapInstance.invalidateSize(), 100);
    return;
  }

 try {
    if (!document.getElementById('map-container')) return;

    // Initial map center and zoom
    state.mapInstance = L.map('map-container').setView([21.0285, 105.8542], 12);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(state.mapInstance);

    // Plot any jobs that might already be in the state
    plotJobsOnMap();

    // --- FEATURE: AUTO-DETECT CURRENT LOCATION ---
    state.mapInstance.locate({ setView: true, maxZoom: 13 });
    let userLocationMarker = null; // Keep track of the user location marker

    function onLocationFound(e) {
      const radius = e.accuracy / 2;
      const userLatLng = e.latlng;

      // Remove the previous marker if it exists
      if (userLocationMarker) {
        state.mapInstance.removeLayer(userLocationMarker);
      }

      // Add the new marker
      userLocationMarker = L.marker(userLatLng).addTo(state.mapInstance)
        .bindPopup(`Bạn đang ở bán kính ${radius} mét từ điểm này`).openPopup();

      // Add a circle to visualize the accuracy.
      L.circle(userLatLng, radius).addTo(state.mapInstance);

      // Calculate the distance to each job and sort them
      const jobsWithDistance = state.currentJobs.map(job => ({
        ...job,
        distance: calculateDistance(userLatLng.lat, userLatLng.lng, job.lat, job.lng)
      }));

      jobsWithDistance.sort((a, b) => a.distance - b.distance);

      // Render the sorted jobs list
      renderJobs(jobsWithDistance);

      // Optional: Highlight the nearest jobs on the map.
      // You'd likely want to remove any existing highlights first.
    }

    function onLocationError(e) {
      alert(e.message);
    }


    // Attach the event listeners for location found/error
    state.mapInstance.on('locationfound', onLocationFound);
    state.mapInstance.on('locationerror', onLocationError);
  } catch (error) {
    notify('Không thể khởi tạo bản đồ. ' + error.message, 'error');
  }
}

// --- EVENT LISTENERS ---

if (DOM.openRegisterBtn) {
  DOM.openRegisterBtn.addEventListener('click', () => {
    if (DOM.authPanel) DOM.authPanel.classList.toggle('hidden');
  });
}
if (DOM.openLoginBtn) {
  DOM.openLoginBtn.addEventListener('click', () => {
    if (DOM.authPanel) DOM.authPanel.classList.toggle('hidden');
  });
}

if (DOM.logoutBtn) {
  DOM.logoutBtn.addEventListener('click', () => {
    clearSession();
    notify('Đã đăng xuất.');
  });
}

if (DOM.registerForm) {
  DOM.registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      const body = Object.fromEntries(new FormData(DOM.registerForm));
      const data = await api('/api/auth/register', 'POST', body);
      setSession(data.token, data.user);
      if (DOM.authPanel) DOM.authPanel.classList.add('hidden');
      DOM.registerForm.reset();
      notify('Đăng ký thành công.');
    } catch (error) {
      notify(error.message, 'error');
    }
  });
}

if (DOM.loginForm) {
  DOM.loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      const body = Object.fromEntries(new FormData(DOM.loginForm));
      const data = await api('/api/auth/login', 'POST', body);
      setSession(data.token, data.user);
      if (DOM.authPanel) DOM.authPanel.classList.add('hidden');
      DOM.loginForm.reset();
      notify('Đăng nhập thành công.');
    } catch (error) {
      notify(error.message, 'error');
    }
  });
}

if (DOM.createJobForm) {
  DOM.createJobForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      if (!state.user || state.user.role !== 'company') {
        throw new Error('Chỉ doanh nghiệp mới được đăng công việc.');
      }
      const body = Object.fromEntries(new FormData(DOM.createJobForm));
      await api('/api/company/jobs', 'POST', body);
      DOM.createJobForm.reset();
      notify('Đăng công việc thành công.');
      loadJobs();
    } catch (error) {
      notify(error.message, 'error');
    }
  });
}

if (DOM.searchBtn) {
  DOM.searchBtn.addEventListener('click', () => {
    loadJobs();
  });
}

if (DOM.jobBackBtn) DOM.jobBackBtn.addEventListener('click', () => { 
  if (DOM.jobDetail) DOM.jobDetail.classList.add('hidden'); 
});

if (DOM.chatSendBtn) DOM.chatSendBtn.addEventListener('click', sendChat);
if (DOM.updateStatusBtn) DOM.updateStatusBtn.addEventListener('click', updateJobStatus);
if (DOM.fundEscrowBtn) DOM.fundEscrowBtn.addEventListener('click', fundEscrow);
if (DOM.releaseEscrowBtn) DOM.releaseEscrowBtn.addEventListener('click', releaseEscrow);
if (DOM.companyChatSendBtn) DOM.companyChatSendBtn.addEventListener('click', sendCompanyChat);
if (DOM.depositFundsBtn) DOM.depositFundsBtn.addEventListener('click', depositFunds);

// Worker Profile Events
if (DOM.uploadAvatarBtn) {
  DOM.uploadAvatarBtn.addEventListener('click', () => DOM.avatarUploadInput.click());
}
if (DOM.avatarUploadInput) {
  DOM.avatarUploadInput.addEventListener('change', handleAvatarUpload);
}
if (DOM.workerProfileForm) {
  DOM.workerProfileForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    await updateWorkerProfile();
  });
}

// Filters Events
if (DOM.jobFiltersForm) {
  DOM.jobFiltersForm.addEventListener('submit', (event) => {
    event.preventDefault();
    loadJobs();
  });
}

if (DOM.homeFilterForm) {
  DOM.homeFilterForm.addEventListener('submit', (e) => {
    e.preventDefault();
    loadJobs();
  });
  DOM.homeFilterForm.addEventListener('reset', () => {
    setTimeout(loadJobs, 10);
  });
}

if (DOM.homeFilterDistance && DOM.homeDistanceDisplay) {
  DOM.homeFilterDistance.addEventListener('input', (e) => {
    DOM.homeDistanceDisplay.textContent = e.target.value;
  });
}

if (DOM.mapFiltersForm) {
  DOM.mapFiltersForm.addEventListener('submit', (event) => {
    event.preventDefault();
    loadJobs();
    plotJobsOnMap();
  });
}

document.querySelectorAll('.nav-link').forEach((btn) => {
  btn.addEventListener('click', () => {
    const tabKey = btn.dataset.tab;
    setActiveTab(tabKey);
    if (tabKey === 'company') {
      loadCompanies();
    }
    if (tabKey === 'map') {
      initMap();
      plotJobsOnMap();
    }
    if (tabKey === 'find-workers') {
      loadWorkers();
    }
    if (tabKey === 'payment') {
      loadPaymentInfo();
    }
    if (tabKey === 'profile') {
      // Ensure profile is loaded when tab is activated
      loadProfile(); 
    }
  });
});

// --- INITIALIZATION ---
renderByAuth();
initAutoResizeTextarea();
initLocationSearch();
detectUserLocation();
