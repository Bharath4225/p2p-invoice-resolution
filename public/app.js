// Harbour & Pine Retail - SAP P2P Supplier Invoice Exception Resolution Engine
// Full Application Logic & View Controller

// State Management
const state = {
  currentUser: {
    id: 'USR-101',
    name: 'Sarah Jenkins',
    role: 'AP Manager',
    email: 'sarah.jenkins@harbourandpine.co.uk',
    department: 'Accounts Payable Operations',
    avatar: 'SJ'
  },
  currentCompanyCode: '1000',
  currentView: 'dashboard', // dashboard, queue, details, approvals, tasks, analytics, audit, notifications, settings, login
  selectedExceptionId: 'EXC-460025',
  filters: {
    search: '',
    supplier: '',
    companyCode: '',
    plant: '',
    exceptionType: '',
    risk: '',
    status: '',
    owner: ''
  },
  charts: {},
  toasts: []
};

// Available Demo Users
const demoUsers = [
  { id: 'USR-101', name: 'Sarah Jenkins', role: 'AP Manager', email: 'sarah.jenkins@harbourandpine.co.uk', department: 'Accounts Payable', avatar: 'SJ' },
  { id: 'USR-102', name: 'David Chen', role: 'AP Analyst', email: 'david.chen@harbourandpine.co.uk', department: 'Accounts Payable', avatar: 'DC' },
  { id: 'USR-103', name: 'Marcus Vance', role: 'Procurement Manager', email: 'marcus.vance@harbourandpine.co.uk', department: 'Procurement', avatar: 'MV' },
  { id: 'USR-104', name: 'Elena Rostova', role: 'Approver', email: 'elena.rostova@harbourandpine.co.uk', department: 'Finance Leadership', avatar: 'ER' }
];

// Initial Data Seed (Stored in localStorage for persistence)
const STORAGE_KEYS = {
  EXCEPTIONS: 'sap_p2p_exceptions_v1',
  AUDIT_LOGS: 'sap_p2p_audit_logs_v1',
  TASKS: 'sap_p2p_tasks_v1',
  NOTIFICATIONS: 'sap_p2p_notifications_v1',
  SETTINGS: 'sap_p2p_settings_v1',
  CURRENT_USER: 'sap_p2p_user_v1'
};

// Helper Functions
function formatGBP(amount) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(amount);
}

function getStored(key, fallback) {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : fallback;
  } catch (e) {
    return fallback;
  }
}

function setStored(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (e) {
    console.error('Failed to save to localStorage:', e);
  }
}

// Data store accessors
function getExceptions() {
  return getStored(STORAGE_KEYS.EXCEPTIONS, window.INITIAL_EXCEPTIONS || []);
}

function saveExceptions(data) {
  setStored(STORAGE_KEYS.EXCEPTIONS, data);
}

function getAuditLogs() {
  return getStored(STORAGE_KEYS.AUDIT_LOGS, window.INITIAL_AUDIT_LOGS || []);
}

function saveAuditLogs(data) {
  setStored(STORAGE_KEYS.AUDIT_LOGS, data);
}

function getTasks() {
  return getStored(STORAGE_KEYS.TASKS, window.INITIAL_TASKS || []);
}

function saveTasks(data) {
  setStored(STORAGE_KEYS.TASKS, data);
}

function getNotifications() {
  return getStored(STORAGE_KEYS.NOTIFICATIONS, window.INITIAL_NOTIFICATIONS || []);
}

function saveNotifications(data) {
  setStored(STORAGE_KEYS.NOTIFICATIONS, data);
}

function getSettings() {
  return getStored(STORAGE_KEYS.SETTINGS, window.INITIAL_SETTINGS || {});
}

function saveSettings(data) {
  setStored(STORAGE_KEYS.SETTINGS, data);
}

// Audit Logger
function logAudit(action, documentRef, oldValue, newValue, details) {
  const logs = getAuditLogs();
  const now = new Date();
  const pad = n => n.toString().padStart(2, '0');
  const timestamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

  const entry = {
    id: `AUD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp,
    user: state.currentUser.name,
    role: state.currentUser.role,
    action,
    document: documentRef,
    oldValue: String(oldValue),
    newValue: String(newValue),
    details: details || ''
  };

  logs.unshift(entry);
  saveAuditLogs(logs);
  return entry;
}

// Toast Notifications
function showToast(message, type = 'info') {
  const toastContainer = document.getElementById('toast-container');
  if (!toastContainer) return;

  const id = `toast-${Date.now()}`;
  const icons = {
    success: '✓',
    error: '✕',
    warning: '⚠',
    info: 'ℹ'
  };

  const bgColors = {
    success: 'bg-emerald-700 text-white border-emerald-800',
    error: 'bg-rose-700 text-white border-rose-800',
    warning: 'bg-amber-600 text-white border-amber-700',
    info: 'bg-sky-700 text-white border-sky-800'
  };

  const el = document.createElement('div');
  el.id = id;
  el.className = `flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg border text-sm font-medium transition-all duration-300 transform translate-y-2 opacity-0 ${bgColors[type] || bgColors.info}`;
  el.innerHTML = `
    <span class="font-bold text-base">${icons[type] || 'ℹ'}</span>
    <span class="flex-1">${message}</span>
    <button class="ml-2 hover:opacity-75" onclick="document.getElementById('${id}').remove()">✕</button>
  `;

  toastContainer.appendChild(el);
  setTimeout(() => {
    el.classList.remove('translate-y-2', 'opacity-0');
  }, 20);

  setTimeout(() => {
    el.classList.add('opacity-0', 'translate-x-4');
    setTimeout(() => el.remove(), 300);
  }, 4000);
}

// Navigation Controller
function navigateTo(view, param = null) {
  state.currentView = view;
  if (param) {
    state.selectedExceptionId = param;
  }

  // Update active navigation state in sidebar
  document.querySelectorAll('[data-nav-target]').forEach(btn => {
    const target = btn.getAttribute('data-nav-target');
    if (target === view) {
      btn.classList.add('bg-sky-900', 'text-white', 'border-l-4', 'border-sky-400');
      btn.classList.remove('text-slate-300', 'hover:bg-slate-800');
    } else {
      btn.classList.remove('bg-sky-900', 'text-white', 'border-l-4', 'border-sky-400');
      btn.classList.add('text-slate-300', 'hover:bg-slate-800');
    }
  });

  // Update notification badge
  updateNotificationBadge();

  // Render View
  renderMainContent();
}

function updateNotificationBadge() {
  const notifs = getNotifications();
  const unreadCount = notifs.filter(n => !n.read).length;
  const badge = document.getElementById('shell-notif-badge');
  if (badge) {
    if (unreadCount > 0) {
      badge.textContent = unreadCount > 9 ? '9+' : unreadCount;
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  }

  // Also update pending approvals count in sidebar
  const pendingApprovals = getExceptions().filter(e => e.status === 'Pending Approval').length;
  const approvalBadge = document.getElementById('nav-approval-badge');
  if (approvalBadge) {
    if (pendingApprovals > 0) {
      approvalBadge.textContent = pendingApprovals;
      approvalBadge.classList.remove('hidden');
    } else {
      approvalBadge.classList.add('hidden');
    }
  }
}

// Switch User Role
function switchUser(userId) {
  const found = demoUsers.find(u => u.id === userId);
  if (found) {
    state.currentUser = { ...found };
    setStored(STORAGE_KEYS.CURRENT_USER, state.currentUser);
    document.getElementById('shell-user-name').textContent = found.name;
    document.getElementById('shell-user-role').textContent = found.role;
    document.getElementById('shell-user-avatar').textContent = found.avatar;
    showToast(`Switched active persona to ${found.name} (${found.role})`, 'info');
    renderMainContent();
  }
}

// Global Main Render Dispatcher
function renderMainContent() {
  const container = document.getElementById('app-main-content');
  if (!container) return;

  // Clean up any Chart.js instances before destroying DOM
  Object.keys(state.charts).forEach(key => {
    if (state.charts[key]) {
      try {
        state.charts[key].destroy();
      } catch (e) {}
      delete state.charts[key];
    }
  });

  switch (state.currentView) {
    case 'dashboard':
      container.innerHTML = renderDashboardView();
      initDashboardCharts();
      break;
    case 'queue':
      container.innerHTML = renderExceptionQueueView();
      break;
    case 'details':
      container.innerHTML = renderExceptionDetailView(state.selectedExceptionId);
      break;
    case 'approvals':
      container.innerHTML = renderApprovalsView();
      break;
    case 'tasks':
      container.innerHTML = renderTasksView();
      break;
    case 'analytics':
      container.innerHTML = renderAnalyticsView();
      initAnalyticsCharts();
      break;
    case 'audit':
      container.innerHTML = renderAuditLogView();
      break;
    case 'notifications':
      container.innerHTML = renderNotificationsView();
      break;
    case 'settings':
      container.innerHTML = renderSettingsView();
      break;
    case 'login':
      container.innerHTML = renderLoginView();
      break;
    default:
      container.innerHTML = renderDashboardView();
      initDashboardCharts();
  }
}

// ----------------------------------------------------
// 1. LOGIN VIEW
// ----------------------------------------------------
function renderLoginView() {
  return `
    <div class="max-w-4xl mx-auto py-12 px-4">
      <div class="text-center mb-10">
        <div class="inline-flex items-center justify-center w-16 h-16 bg-sky-900 text-white rounded-2xl mb-4 shadow-lg border border-sky-700">
          <span class="text-2xl font-black">HP</span>
        </div>
        <h1 class="text-3xl font-bold text-slate-800">Harbour & Pine Retail</h1>
        <p class="text-slate-500 mt-2 text-base">SAP S/4HANA Supplier Invoice Exception Resolution Hub</p>
      </div>

      <div class="bg-white rounded-xl shadow-md border border-slate-200 p-8 mb-8">
        <h2 class="text-xl font-bold text-slate-800 mb-2">Select a Demo Persona</h2>
        <p class="text-sm text-slate-500 mb-6">Choose a preconfigured SAP enterprise role to experience tailored permissions and workflows.</p>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${demoUsers.map(user => `
            <div onclick="switchUser('${user.id}'); navigateTo('dashboard');" class="flex items-center p-4 border-2 rounded-xl cursor-pointer transition-all hover:border-sky-500 hover:shadow-md ${state.currentUser.id === user.id ? 'border-sky-600 bg-sky-50/50' : 'border-slate-200 bg-white'}">
              <div class="w-12 h-12 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold text-lg mr-4 shadow">
                ${user.avatar}
              </div>
              <div class="flex-1">
                <div class="flex items-center justify-between">
                  <h3 class="font-bold text-slate-800">${user.name}</h3>
                  <span class="text-xs px-2.5 py-0.5 rounded-full font-medium ${
                    user.role === 'AP Manager' ? 'bg-sky-100 text-sky-800' :
                    user.role === 'AP Analyst' ? 'bg-indigo-100 text-indigo-800' :
                    user.role === 'Procurement Manager' ? 'bg-amber-100 text-amber-800' :
                    'bg-emerald-100 text-emerald-800'
                  }">${user.role}</span>
                </div>
                <p class="text-xs text-slate-500 mt-0.5">${user.department}</p>
                <p class="text-xs text-slate-400 mt-1 font-mono">${user.email}</p>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="bg-slate-100 rounded-xl p-6 border border-slate-200 text-sm text-slate-600">
        <h4 class="font-bold text-slate-800 mb-1">Demo Quick Tip: Primary Evaluation Flow</h4>
        <p>Login as <strong>Sarah Jenkins (AP Manager)</strong> or <strong>David Chen (AP Analyst)</strong>, open high-risk invoice <strong>INV-460025</strong> from the dashboard, evaluate the price variance, assign it, request approval from <strong>Elena Rostova</strong>, approve it, and mark as resolved!</p>
      </div>
    </div>
  `;
}

// ----------------------------------------------------
// 2. DASHBOARD VIEW
// ----------------------------------------------------
function renderDashboardView() {
  const exceptions = getExceptions();
  const openExceptions = exceptions.filter(e => e.status !== 'Resolved' && e.status !== 'Closed');
  const highRisk = openExceptions.filter(e => e.risk === 'High' || e.risk === 'Critical');
  const totalExposure = openExceptions.reduce((sum, e) => sum + e.amount, 0);
  const slaBreaches = openExceptions.filter(e => e.slaStatus === 'Breached').length;
  const resolvedCount = exceptions.filter(e => e.status === 'Resolved').length + 39; // +39 baseline

  // Priority table records (top 6 open high priority)
  const priorityList = [...openExceptions]
    .sort((a, b) => (b.priority === 'P1' ? 1 : 0) - (a.priority === 'P1' ? 1 : 0) || b.riskScore - a.riskScore)
    .slice(0, 6);

  return `
    <div class="space-y-6">
      <!-- Page Header -->
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <div class="flex items-center gap-2">
            <span class="text-xs font-bold uppercase tracking-wider text-sky-700 bg-sky-50 px-2.5 py-0.5 rounded border border-sky-200">SAP S/4HANA OData V4 Engine</span>
            <span class="text-xs text-slate-400">• Company Code 1000 (UK Retail)</span>
          </div>
          <h1 class="text-2xl font-bold text-slate-900 mt-1">Supplier Invoice Exception Dashboard</h1>
          <p class="text-sm text-slate-500">Real-time 3-way matching exceptions, financial risk posture and resolution workflows</p>
        </div>
        <div class="flex items-center gap-2">
          <button onclick="navigateTo('queue')" class="btn-sap-secondary px-4 py-2 rounded-lg text-sm flex items-center gap-2">
            <span>📋</span> Open Full Queue (${openExceptions.length})
          </button>
          <button onclick="quickAddDemoException()" class="btn-sap-primary px-4 py-2 rounded-lg text-sm flex items-center gap-2 shadow-sm">
            <span>⚡</span> Simulate SAP Invoice Ingestion
          </button>
        </div>
      </div>

      <!-- 6 KPI Cards -->
      <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <!-- Open Exceptions -->
        <div onclick="navigateTo('queue')" class="sap-kpi-tile p-4 cursor-pointer">
          <div class="flex justify-between items-start">
            <span class="text-xs font-semibold text-slate-500 uppercase">Open Exceptions</span>
            <span class="text-sky-600 bg-sky-50 text-xs px-1.5 py-0.5 rounded font-mono">LIVE</span>
          </div>
          <div class="text-2xl font-extrabold text-slate-900 mt-2">${openExceptions.length}</div>
          <div class="text-xs text-amber-600 mt-1 font-medium flex items-center gap-1">
            <span>▲ +2 today</span>
          </div>
        </div>

        <!-- High Risk -->
        <div onclick="state.filters.risk='High'; navigateTo('queue');" class="sap-kpi-tile p-4 cursor-pointer border-l-4 border-l-rose-500">
          <div class="flex justify-between items-start">
            <span class="text-xs font-semibold text-slate-500 uppercase">High Risk</span>
            <span class="text-rose-600 bg-rose-50 text-xs px-1.5 py-0.5 rounded font-mono">P0/P1</span>
          </div>
          <div class="text-2xl font-extrabold text-rose-600 mt-2">${highRisk.length}</div>
          <div class="text-xs text-rose-500 mt-1 font-medium">Requires Priority AP Action</div>
        </div>

        <!-- Financial Exposure -->
        <div class="sap-kpi-tile p-4">
          <div class="flex justify-between items-start">
            <span class="text-xs font-semibold text-slate-500 uppercase">Financial Exposure</span>
            <span class="text-slate-400 text-xs font-mono">GBP</span>
          </div>
          <div class="text-2xl font-extrabold text-slate-900 mt-2">${formatGBP(totalExposure)}</div>
          <div class="text-xs text-slate-500 mt-1">Blocked invoice gross value</div>
        </div>

        <!-- SLA Breaches -->
        <div class="sap-kpi-tile p-4 border-l-4 border-l-amber-500">
          <div class="flex justify-between items-start">
            <span class="text-xs font-semibold text-slate-500 uppercase">SLA Breaches</span>
            <span class="text-amber-700 bg-amber-50 text-xs px-1.5 py-0.5 rounded font-mono">&gt;96h</span>
          </div>
          <div class="text-2xl font-extrabold text-amber-600 mt-2">${slaBreaches}</div>
          <div class="text-xs text-amber-700 mt-1 font-medium">Escalated to Managers</div>
        </div>

        <!-- Average Resolution Time -->
        <div class="sap-kpi-tile p-4">
          <div class="flex justify-between items-start">
            <span class="text-xs font-semibold text-slate-500 uppercase">Avg Resolution</span>
            <span class="text-emerald-600 text-xs">▼ 12%</span>
          </div>
          <div class="text-2xl font-extrabold text-slate-900 mt-2">3.2 <span class="text-sm font-medium text-slate-500">days</span></div>
          <div class="text-xs text-emerald-600 mt-1 font-medium">Target: &lt; 4.0 days</div>
        </div>

        <!-- Resolved This Month -->
        <div class="sap-kpi-tile p-4">
          <div class="flex justify-between items-start">
            <span class="text-xs font-semibold text-slate-500 uppercase">Resolved This Month</span>
            <span class="text-emerald-600 bg-emerald-50 text-xs px-1.5 py-0.5 rounded">M-T-D</span>
          </div>
          <div class="text-2xl font-extrabold text-emerald-600 mt-2">${resolvedCount}</div>
          <div class="text-xs text-slate-500 mt-1">Cleared for payment run</div>
        </div>
      </div>

      <!-- Charts Section (5 Analytical Breakdowns) -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        <!-- Exceptions by Type -->
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col">
          <div class="flex items-center justify-between mb-3">
            <h3 class="font-bold text-slate-800 text-sm">Exceptions by Type</h3>
            <span class="text-xs text-slate-400">3-Way Match Categories</span>
          </div>
          <div class="relative flex-1 min-h-[220px]">
            <canvas id="chart-type"></canvas>
          </div>
        </div>

        <!-- Exceptions by Risk -->
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col">
          <div class="flex items-center justify-between mb-3">
            <h3 class="font-bold text-slate-800 text-sm">Exceptions by Risk Level</h3>
            <span class="text-xs text-slate-400">Calculated Score Posture</span>
          </div>
          <div class="relative flex-1 min-h-[220px]">
            <canvas id="chart-risk"></canvas>
          </div>
        </div>

        <!-- Ageing Breakdown -->
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col">
          <div class="flex items-center justify-between mb-3">
            <h3 class="font-bold text-slate-800 text-sm">Ageing Buckets</h3>
            <span class="text-xs text-slate-400">Days Since Ingestion</span>
          </div>
          <div class="relative flex-1 min-h-[220px]">
            <canvas id="chart-ageing"></canvas>
          </div>
        </div>

        <!-- Financial Exposure by Supplier -->
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col lg:col-span-2">
          <div class="flex items-center justify-between mb-3">
            <h3 class="font-bold text-slate-800 text-sm">Top Blocked Exposure by Supplier (£)</h3>
            <span class="text-xs text-slate-400">Top 5 Vendors</span>
          </div>
          <div class="relative flex-1 min-h-[220px]">
            <canvas id="chart-exposure"></canvas>
          </div>
        </div>

        <!-- Resolution Trend -->
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col">
          <div class="flex items-center justify-between mb-3">
            <h3 class="font-bold text-slate-800 text-sm">Resolution Velocity (Last 7 Days)</h3>
            <span class="text-xs text-slate-400">Resolved vs New</span>
          </div>
          <div class="relative flex-1 min-h-[220px]">
            <canvas id="chart-trend"></canvas>
          </div>
        </div>
      </div>

      <!-- Priority Exception Table -->
      <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50/50">
          <div>
            <h3 class="font-bold text-slate-900 text-base">Immediate Action Queue (High Risk & P1)</h3>
            <p class="text-xs text-slate-500">Highest risk invoice exceptions requiring investigation and management review</p>
          </div>
          <button onclick="navigateTo('queue')" class="text-xs font-semibold text-sky-700 hover:text-sky-900 flex items-center gap-1">
            View All ${exceptions.length} Invoices →
          </button>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm text-slate-700">
            <thead class="bg-slate-100/75 text-xs uppercase font-semibold text-slate-600 border-b border-slate-200">
              <tr>
                <th class="py-3 px-4">Priority</th>
                <th class="py-3 px-4">Invoice #</th>
                <th class="py-3 px-4">Supplier</th>
                <th class="py-3 px-4">PO Reference</th>
                <th class="py-3 px-4">Exception Type</th>
                <th class="py-3 px-4 text-right">Amount</th>
                <th class="py-3 px-4 text-center">Risk Score</th>
                <th class="py-3 px-4">Status</th>
                <th class="py-3 px-4">Owner</th>
                <th class="py-3 px-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200">
              ${priorityList.map(item => `
                <tr class="hover:bg-sky-50/40 transition cursor-pointer ${item.id === 'EXC-460025' ? 'bg-amber-50/30' : ''}" onclick="navigateTo('details', '${item.id}')">
                  <td class="py-3.5 px-4">
                    <span class="inline-block px-2 py-0.5 rounded text-xs ${
                      item.priority === 'P1' ? 'badge-p1' :
                      item.priority === 'P2' ? 'badge-p2' :
                      item.priority === 'P3' ? 'badge-p3' : 'badge-p4'
                    }">${item.priority}</span>
                  </td>
                  <td class="py-3.5 px-4 font-mono font-bold text-sky-700 hover:underline">
                    ${item.invoiceNumber}
                    ${item.id === 'EXC-460025' ? '<span class="ml-1 text-[10px] bg-amber-200 text-amber-900 px-1 rounded font-sans">DEMO P0</span>' : ''}
                  </td>
                  <td class="py-3.5 px-4 font-medium text-slate-900">${item.supplierName}</td>
                  <td class="py-3.5 px-4 font-mono text-xs text-slate-600">${item.poNumber}</td>
                  <td class="py-3.5 px-4">
                    <span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                      item.exceptionType === 'Price Variance' ? 'bg-amber-100 text-amber-800' :
                      item.exceptionType === 'Quantity Variance' ? 'bg-orange-100 text-orange-800' :
                      item.exceptionType === 'Duplicate Invoice' ? 'bg-rose-100 text-rose-800' :
                      item.exceptionType === 'Missing Goods Receipt' ? 'bg-blue-100 text-blue-800' :
                      item.exceptionType === 'Missing PO' ? 'bg-red-100 text-red-800' : 'bg-purple-100 text-purple-800'
                    }">${item.exceptionType}</span>
                  </td>
                  <td class="py-3.5 px-4 text-right font-bold text-slate-900">${formatGBP(item.amount)}</td>
                  <td class="py-3.5 px-4 text-center">
                    <span class="inline-block px-2 py-0.5 rounded-md text-xs font-bold ${
                      item.risk === 'Critical' ? 'badge-critical' :
                      item.risk === 'High' ? 'badge-high' :
                      item.risk === 'Medium' ? 'badge-medium' : 'badge-low'
                    }">${item.riskScore} (${item.risk})</span>
                  </td>
                  <td class="py-3.5 px-4">
                    <span class="inline-block px-2 py-0.5 rounded text-xs font-medium ${
                      item.status === 'Open' ? 'badge-status-open' :
                      item.status === 'In Review' ? 'badge-status-inreview' :
                      item.status === 'Pending Approval' ? 'badge-status-pending' :
                      item.status === 'Escalated' ? 'badge-status-escalated' : 'badge-status-resolved'
                    }">${item.status}</span>
                  </td>
                  <td class="py-3.5 px-4 text-slate-600 text-xs">${item.owner}</td>
                  <td class="py-3.5 px-4 text-center" onclick="event.stopPropagation();">
                    <button onclick="navigateTo('details', '${item.id}')" class="text-xs bg-sky-50 text-sky-700 hover:bg-sky-100 font-semibold px-2.5 py-1 rounded border border-sky-200">
                      Investigate →
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

// Chart Initializers using Chart.js with fallback SVG if CDN is offline
function initDashboardCharts() {
  const exceptions = getExceptions();
  const openExceptions = exceptions.filter(e => e.status !== 'Resolved' && e.status !== 'Closed');

  if (typeof Chart === 'undefined') {
    console.warn('Chart.js CDN not ready, will render fallback visualizations.');
    return;
  }

  // 1. Exceptions by Type
  const typeCounts = {};
  exceptions.forEach(e => {
    typeCounts[e.exceptionType] = (typeCounts[e.exceptionType] || 0) + 1;
  });

  const ctxType = document.getElementById('chart-type');
  if (ctxType) {
    state.charts.type = new Chart(ctxType, {
      type: 'doughnut',
      data: {
        labels: Object.keys(typeCounts),
        datasets: [{
          data: Object.values(typeCounts),
          backgroundColor: ['#d97706', '#ea580c', '#e11d48', '#2563eb', '#9333ea', '#059669', '#6366f1'],
          borderWidth: 2,
          borderColor: '#ffffff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 10 } } }
        }
      }
    });
  }

  // 2. Exceptions by Risk
  const riskCounts = { Low: 0, Medium: 0, High: 0, Critical: 0 };
  openExceptions.forEach(e => {
    if (riskCounts[e.risk] !== undefined) riskCounts[e.risk]++;
  });

  const ctxRisk = document.getElementById('chart-risk');
  if (ctxRisk) {
    state.charts.risk = new Chart(ctxRisk, {
      type: 'pie',
      data: {
        labels: ['Low', 'Medium', 'High', 'Critical'],
        datasets: [{
          data: [riskCounts.Low, riskCounts.Medium, riskCounts.High, riskCounts.Critical],
          backgroundColor: ['#16a34a', '#d97706', '#dc2626', '#7f1d1d'],
          borderWidth: 2,
          borderColor: '#ffffff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 10 } } }
        }
      }
    });
  }

  // 3. Ageing Buckets
  const ageingBuckets = { '< 5 Days': 0, '5-10 Days': 0, '11-20 Days': 0, '20+ Days': 0 };
  openExceptions.forEach(e => {
    if (e.ageingDays < 5) ageingBuckets['< 5 Days']++;
    else if (e.ageingDays <= 10) ageingBuckets['5-10 Days']++;
    else if (e.ageingDays <= 20) ageingBuckets['11-20 Days']++;
    else ageingBuckets['20+ Days']++;
  });

  const ctxAgeing = document.getElementById('chart-ageing');
  if (ctxAgeing) {
    state.charts.ageing = new Chart(ctxAgeing, {
      type: 'bar',
      data: {
        labels: Object.keys(ageingBuckets),
        datasets: [{
          label: 'Invoices',
          data: Object.values(ageingBuckets),
          backgroundColor: '#0284c7',
          borderRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: { y: { beginAtZero: true, ticks: { stepSize: 2 } } },
        plugins: { legend: { display: false } }
      }
    });
  }

  // 4. Financial Exposure by Top Suppliers
  const supplierSpend = {};
  openExceptions.forEach(e => {
    supplierSpend[e.supplierName] = (supplierSpend[e.supplierName] || 0) + e.amount;
  });

  const topSuppliers = Object.entries(supplierSpend)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const ctxExposure = document.getElementById('chart-exposure');
  if (ctxExposure) {
    state.charts.exposure = new Chart(ctxExposure, {
      type: 'bar',
      data: {
        labels: topSuppliers.map(s => s[0].length > 18 ? s[0].substring(0, 16) + '...' : s[0]),
        datasets: [{
          label: 'Blocked Value (£)',
          data: topSuppliers.map(s => s[1]),
          backgroundColor: '#0ea5e9',
          borderRadius: 4
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            ticks: {
              callback: value => '£' + (value / 1000) + 'k'
            }
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: context => `Exposure: £${context.raw.toLocaleString()}`
            }
          }
        }
      }
    });
  }

  // 5. Resolution Trend
  const ctxTrend = document.getElementById('chart-trend');
  if (ctxTrend) {
    state.charts.trend = new Chart(ctxTrend, {
      type: 'line',
      data: {
        labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        datasets: [
          {
            label: 'Resolved',
            data: [6, 8, 5, 9, 7, 3, 3],
            borderColor: '#16a34a',
            backgroundColor: 'rgba(22, 163, 74, 0.1)',
            fill: true,
            tension: 0.3
          },
          {
            label: 'New Exceptions',
            data: [4, 6, 8, 5, 6, 2, 1],
            borderColor: '#dc2626',
            borderDash: [5, 5],
            tension: 0.3
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom', labels: { boxWidth: 10 } } }
      }
    });
  }
}

// ----------------------------------------------------
// 3. EXCEPTION QUEUE VIEW
// ----------------------------------------------------
function renderExceptionQueueView() {
  const exceptions = getExceptions();
  
  // Filter logic
  let filtered = exceptions.filter(e => {
    const f = state.filters;
    if (f.search) {
      const q = f.search.toLowerCase();
      const match = e.invoiceNumber.toLowerCase().includes(q) ||
                    e.supplierName.toLowerCase().includes(q) ||
                    e.poNumber.toLowerCase().includes(q) ||
                    e.material.toLowerCase().includes(q) ||
                    e.exceptionReason.toLowerCase().includes(q);
      if (!match) return false;
    }
    if (f.supplier && !e.supplierName.toLowerCase().includes(f.supplier.toLowerCase())) return false;
    if (f.companyCode && e.companyCode !== f.companyCode) return false;
    if (f.plant && e.plant !== f.plant) return false;
    if (f.exceptionType && e.exceptionType !== f.exceptionType) return false;
    if (f.risk && e.risk !== f.risk) return false;
    if (f.status && e.status !== f.status) return false;
    if (f.owner && !e.owner.toLowerCase().includes(f.owner.toLowerCase())) return false;
    return true;
  });

  // Extract unique filter dropdown values
  const suppliers = Array.from(new Set(exceptions.map(e => e.supplierName))).sort();
  const plants = Array.from(new Set(exceptions.map(e => e.plant))).sort();
  const exceptionTypes = Array.from(new Set(exceptions.map(e => e.exceptionType))).sort();

  return `
    <div class="space-y-5">
      <!-- Header -->
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h1 class="text-2xl font-bold text-slate-900">SAP Invoice Exception Worklist</h1>
          <p class="text-sm text-slate-500">Filter, prioritize, investigate and batch process blocked supplier invoices</p>
        </div>
        <div class="flex items-center gap-2">
          <button onclick="refreshQueue()" class="btn-sap-secondary px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5">
            <span>🔄</span> Refresh
          </button>
          <button onclick="exportToCSV()" class="btn-sap-secondary px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5">
            <span>📥</span> Export CSV
          </button>
        </div>
      </div>

      <!-- SAP Fiori FilterBar -->
      <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
        <div class="flex items-center justify-between border-b border-slate-100 pb-3">
          <div class="flex items-center gap-2 text-sm font-bold text-slate-800">
            <span>🔍</span> Filter Criteria (${filtered.length} of ${exceptions.length} matching)
          </div>
          <button onclick="resetFilters()" class="text-xs font-medium text-sky-700 hover:text-sky-900 hover:underline">
            Reset All Filters
          </button>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          <!-- Search -->
          <div>
            <label class="block font-semibold text-slate-600 mb-1">Search Keywords</label>
            <input type="text" id="filter-search" value="${state.filters.search}" placeholder="Invoice, Supplier, PO, Material..." 
              oninput="updateFilter('search', this.value)"
              class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none text-xs" />
          </div>

          <!-- Supplier -->
          <div>
            <label class="block font-semibold text-slate-600 mb-1">Supplier</label>
            <select onchange="updateFilter('supplier', this.value)" class="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white outline-none">
              <option value="">All Suppliers (${suppliers.length})</option>
              ${suppliers.map(s => `<option value="${s}" ${state.filters.supplier === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>

          <!-- Exception Type -->
          <div>
            <label class="block font-semibold text-slate-600 mb-1">Exception Type</label>
            <select onchange="updateFilter('exceptionType', this.value)" class="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white outline-none">
              <option value="">All Types</option>
              ${exceptionTypes.map(t => `<option value="${t}" ${state.filters.exceptionType === t ? 'selected' : ''}>${t}</option>`).join('')}
            </select>
          </div>

          <!-- Risk Level -->
          <div>
            <label class="block font-semibold text-slate-600 mb-1">Risk Level</label>
            <select onchange="updateFilter('risk', this.value)" class="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white outline-none">
              <option value="">All Risk Levels</option>
              <option value="Critical" ${state.filters.risk === 'Critical' ? 'selected' : ''}>Critical (&gt;= 85)</option>
              <option value="High" ${state.filters.risk === 'High' ? 'selected' : ''}>High (70-84)</option>
              <option value="Medium" ${state.filters.risk === 'Medium' ? 'selected' : ''}>Medium (45-69)</option>
              <option value="Low" ${state.filters.risk === 'Low' ? 'selected' : ''}>Low (&lt; 45)</option>
            </select>
          </div>

          <!-- Status -->
          <div>
            <label class="block font-semibold text-slate-600 mb-1">Status</label>
            <select onchange="updateFilter('status', this.value)" class="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white outline-none">
              <option value="">All Statuses</option>
              <option value="Open" ${state.filters.status === 'Open' ? 'selected' : ''}>Open</option>
              <option value="In Review" ${state.filters.status === 'In Review' ? 'selected' : ''}>In Review</option>
              <option value="Pending Approval" ${state.filters.status === 'Pending Approval' ? 'selected' : ''}>Pending Approval</option>
              <option value="Escalated" ${state.filters.status === 'Escalated' ? 'selected' : ''}>Escalated</option>
              <option value="Resolved" ${state.filters.status === 'Resolved' ? 'selected' : ''}>Resolved</option>
            </select>
          </div>

          <!-- Plant -->
          <div>
            <label class="block font-semibold text-slate-600 mb-1">Plant / Site</label>
            <select onchange="updateFilter('plant', this.value)" class="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white outline-none">
              <option value="">All Plants</option>
              ${plants.map(p => `<option value="${p}" ${state.filters.plant === p ? 'selected' : ''}>Plant ${p}</option>`).join('')}
            </select>
          </div>

          <!-- Company Code -->
          <div>
            <label class="block font-semibold text-slate-600 mb-1">Company Code</label>
            <select onchange="updateFilter('companyCode', this.value)" class="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white outline-none">
              <option value="">All CoCodes</option>
              <option value="1000" ${state.filters.companyCode === '1000' ? 'selected' : ''}>1000 - Harbour & Pine UK</option>
            </select>
          </div>

          <!-- Owner -->
          <div>
            <label class="block font-semibold text-slate-600 mb-1">Assigned Owner</label>
            <input type="text" value="${state.filters.owner}" placeholder="Filter by owner..." 
              oninput="updateFilter('owner', this.value)"
              class="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none text-xs" />
          </div>
        </div>
      </div>

      <!-- Exception Queue Table -->
      <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs text-slate-700">
            <thead class="bg-slate-100 text-[11px] uppercase font-bold text-slate-600 border-b border-slate-200 tracking-wider">
              <tr>
                <th class="py-3.5 px-3 text-center">Priority</th>
                <th class="py-3.5 px-3">Invoice #</th>
                <th class="py-3.5 px-3">Supplier Name</th>
                <th class="py-3.5 px-3">PO #</th>
                <th class="py-3.5 px-2 text-center">CoCode</th>
                <th class="py-3.5 px-2 text-center">Plant</th>
                <th class="py-3.5 px-3">Exception Type</th>
                <th class="py-3.5 px-3 text-right">Amount (£)</th>
                <th class="py-3.5 px-2 text-center">Ageing</th>
                <th class="py-3.5 px-3 text-center">Risk</th>
                <th class="py-3.5 px-3">Status</th>
                <th class="py-3.5 px-3">Owner</th>
                <th class="py-3.5 px-2 text-center">SLA</th>
                <th class="py-3.5 px-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200">
              ${filtered.length === 0 ? `
                <tr>
                  <td colspan="14" class="py-12 text-center text-slate-400 text-sm">
                    No exceptions found matching current filter criteria.
                  </td>
                </tr>
              ` : filtered.map(item => `
                <tr class="hover:bg-sky-50/50 transition cursor-pointer ${item.id === 'EXC-460025' ? 'bg-amber-50/40' : ''}" onclick="navigateTo('details', '${item.id}')">
                  <td class="py-3 px-3 text-center">
                    <span class="inline-block px-2 py-0.5 rounded text-[11px] font-bold ${
                      item.priority === 'P1' ? 'badge-p1' :
                      item.priority === 'P2' ? 'badge-p2' :
                      item.priority === 'P3' ? 'badge-p3' : 'badge-p4'
                    }">${item.priority}</span>
                  </td>
                  <td class="py-3 px-3 font-mono font-bold text-sky-700 hover:underline">
                    ${item.invoiceNumber}
                    ${item.id === 'EXC-460025' ? '<span class="block text-[9px] text-amber-700 font-sans font-semibold">TARGET DEMO</span>' : ''}
                  </td>
                  <td class="py-3 px-3 font-medium text-slate-900 max-w-[150px] truncate" title="${item.supplierName}">
                    ${item.supplierName}
                  </td>
                  <td class="py-3 px-3 font-mono text-slate-600 text-[11px]">${item.poNumber}</td>
                  <td class="py-3 px-2 text-center font-mono text-slate-500">${item.companyCode}</td>
                  <td class="py-3 px-2 text-center font-mono text-slate-500">${item.plant}</td>
                  <td class="py-3 px-3">
                    <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${
                      item.exceptionType === 'Price Variance' ? 'bg-amber-100 text-amber-800' :
                      item.exceptionType === 'Quantity Variance' ? 'bg-orange-100 text-orange-800' :
                      item.exceptionType === 'Duplicate Invoice' ? 'bg-rose-100 text-rose-800' :
                      item.exceptionType === 'Missing Goods Receipt' ? 'bg-blue-100 text-blue-800' :
                      item.exceptionType === 'Missing PO' ? 'bg-red-100 text-red-800' : 'bg-purple-100 text-purple-800'
                    }">${item.exceptionType}</span>
                  </td>
                  <td class="py-3 px-3 text-right font-bold text-slate-900">${formatGBP(item.amount)}</td>
                  <td class="py-3 px-2 text-center text-slate-600 font-medium">${item.ageingDays}d</td>
                  <td class="py-3 px-3 text-center">
                    <span class="inline-block px-2 py-0.5 rounded text-[11px] font-bold ${
                      item.risk === 'Critical' ? 'badge-critical' :
                      item.risk === 'High' ? 'badge-high' :
                      item.risk === 'Medium' ? 'badge-medium' : 'badge-low'
                    }">${item.riskScore} (${item.risk})</span>
                  </td>
                  <td class="py-3 px-3">
                    <span class="inline-block px-2 py-0.5 rounded text-[11px] font-medium ${
                      item.status === 'Open' ? 'badge-status-open' :
                      item.status === 'In Review' ? 'badge-status-inreview' :
                      item.status === 'Pending Approval' ? 'badge-status-pending' :
                      item.status === 'Escalated' ? 'badge-status-escalated' : 'badge-status-resolved'
                    }">${item.status}</span>
                  </td>
                  <td class="py-3 px-3 text-slate-700 max-w-[110px] truncate" title="${item.owner}">${item.owner}</td>
                  <td class="py-3 px-2 text-center">
                    <span class="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      item.slaStatus === 'Breached' ? 'bg-rose-100 text-rose-800' :
                      item.slaStatus === 'At Risk' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                    }">${item.slaStatus}</span>
                  </td>
                  <td class="py-3 px-3 text-center" onclick="event.stopPropagation();">
                    <button onclick="navigateTo('details', '${item.id}')" class="bg-sky-50 text-sky-700 hover:bg-sky-100 font-semibold px-2 py-1 rounded border border-sky-200 text-[11px]">
                      View →
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function updateFilter(key, val) {
  state.filters[key] = val;
  renderMainContent();
}

function resetFilters() {
  state.filters = {
    search: '',
    supplier: '',
    companyCode: '',
    plant: '',
    exceptionType: '',
    risk: '',
    status: '',
    owner: ''
  };
  renderMainContent();
}

function refreshQueue() {
  showToast('Synchronized with SAP S/4HANA OData V4 buffer', 'info');
  renderMainContent();
}

function exportToCSV() {
  const exceptions = getExceptions();
  const headers = ['Priority', 'InvoiceNumber', 'Supplier', 'PONumber', 'CompanyCode', 'Plant', 'ExceptionType', 'Amount', 'Currency', 'AgeingDays', 'Risk', 'RiskScore', 'Status', 'Owner', 'SLAStatus'];
  const rows = exceptions.map(e => [
    e.priority,
    e.invoiceNumber,
    `"${e.supplierName.replace(/"/g, '""')}"`,
    e.poNumber,
    e.companyCode,
    e.plant,
    `"${e.exceptionType}"`,
    e.amount,
    e.currency,
    e.ageingDays,
    e.risk,
    e.riskScore,
    e.status,
    `"${e.owner}"`,
    e.slaStatus
  ]);

  const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `SAP_Invoice_Exceptions_${new Date().toISOString().substring(0,10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  showToast('Exception worklist exported to CSV successfully', 'success');
}

// ----------------------------------------------------
// 4 & 5. EXCEPTION DETAILS & ACTIONS VIEW
// ----------------------------------------------------
function renderExceptionDetailView(exceptionId) {
  const exceptions = getExceptions();
  const exc = exceptions.find(e => e.id === exceptionId || e.invoiceNumber === exceptionId) || exceptions[0];

  const hasPO = exc.poLineItems && exc.poLineItems.length > 0;
  const hasInv = exc.invoiceLineItems && exc.invoiceLineItems.length > 0;

  // 9-Stage Standard SAP Process Flow Stages
  const standardStages = [
    { name: 'Purchase Requisition', desc: 'PR Approved', icon: '📝' },
    { name: 'Purchase Order', desc: 'PO Issued', icon: '📄' },
    { name: 'Goods Receipt', desc: 'MIGO Received', icon: '📦' },
    { name: 'Supplier Invoice', desc: 'MIRO Ingested', icon: '🧾' },
    { name: 'Validation', desc: '3-Way Matching', icon: '⚖️' },
    { name: 'Exception Detected', desc: 'Payment Blocked', icon: '⚠️' },
    { name: 'Review', desc: 'AP / Buyer Review', icon: '🔍' },
    { name: 'Approval', desc: 'Sign-Off', icon: '✍️' },
    { name: 'Resolution', desc: 'Clearance', icon: '✅' }
  ];

  // Determine active stage index based on exception status
  let currentStageIndex = 6; // Default Review
  if (exc.status === 'Resolved' || exc.status === 'Closed') currentStageIndex = 8;
  else if (exc.status === 'Pending Approval') currentStageIndex = 7;
  else if (exc.status === 'In Review' || exc.status === 'Escalated') currentStageIndex = 6;
  else if (exc.status === 'Open' || exc.status === 'New') currentStageIndex = 5;

  return `
    <div class="space-y-6">
      <!-- Breadcrumb & Nav -->
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2 text-xs text-slate-500">
          <button onclick="navigateTo('queue')" class="hover:text-sky-700 flex items-center gap-1 font-medium">
            ← Back to Exception Queue
          </button>
          <span>/</span>
          <span class="font-mono text-slate-700 font-bold">${exc.invoiceNumber}</span>
          <span>(${exc.supplierName})</span>
        </div>
        <div class="flex items-center gap-2">
          <span class="text-xs bg-slate-100 text-slate-600 px-2.5 py-1 rounded font-mono">SAP Doc: RE-1900041209</span>
          <button onclick="refreshQueue()" class="text-xs text-sky-700 hover:text-sky-900">Refresh</button>
        </div>
      </div>

      <!-- SAP Object Header -->
      <div class="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-6">
        <!-- Top Bar: Title & Action Sheet -->
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div>
            <div class="flex items-center gap-3 flex-wrap">
              <h1 class="text-2xl font-bold text-slate-900 font-mono">${exc.invoiceNumber}</h1>
              <span class="px-2.5 py-0.5 rounded text-xs font-bold ${
                exc.priority === 'P1' ? 'badge-p1' :
                exc.priority === 'P2' ? 'badge-p2' :
                exc.priority === 'P3' ? 'badge-p3' : 'badge-p4'
              }">${exc.priority}</span>
              <span class="px-2.5 py-0.5 rounded text-xs font-bold ${
                exc.risk === 'Critical' ? 'badge-critical' :
                exc.risk === 'High' ? 'badge-high' :
                exc.risk === 'Medium' ? 'badge-medium' : 'badge-low'
              }">${exc.risk} Risk (${exc.riskScore}/100)</span>
              <span class="px-2.5 py-0.5 rounded text-xs font-medium ${
                exc.status === 'Open' ? 'badge-status-open' :
                exc.status === 'In Review' ? 'badge-status-inreview' :
                exc.status === 'Pending Approval' ? 'badge-status-pending' :
                exc.status === 'Escalated' ? 'badge-status-escalated' : 'badge-status-resolved'
              }">${exc.status}</span>
            </div>
            <p class="text-base font-semibold text-slate-800 mt-1">${exc.supplierName} <span class="text-xs font-normal text-slate-500 font-mono">(${exc.supplierId} • Tax ID: ${exc.supplierTaxId})</span></p>
          </div>

          <!-- Action Buttons Bar (All Functional!) -->
          <div class="flex items-center gap-2 flex-wrap">
            <button onclick="openModal('assign', '${exc.id}')" class="btn-sap-secondary px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 shadow-sm">
              <span>👤</span> Assign Owner
            </button>
            <button onclick="openModal('priority', '${exc.id}')" class="btn-sap-secondary px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 shadow-sm">
              <span>⚡</span> Priority
            </button>
            <button onclick="openModal('comment', '${exc.id}')" class="btn-sap-secondary px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 shadow-sm">
              <span>💬</span> Comment
            </button>
            
            ${exc.status !== 'Pending Approval' && exc.status !== 'Resolved' ? `
              <button onclick="openModal('requestApproval', '${exc.id}')" class="bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 shadow-sm">
                <span>✍️</span> Request Approval
              </button>
            ` : ''}

            ${exc.status === 'Pending Approval' ? `
              <button onclick="openModal('approve', '${exc.id}')" class="btn-sap-success px-3.5 py-1.5 rounded-lg text-xs flex items-center gap-1.5 shadow-sm">
                <span>✓</span> Approve Variance
              </button>
              <button onclick="openModal('reject', '${exc.id}')" class="btn-sap-danger px-3.5 py-1.5 rounded-lg text-xs flex items-center gap-1.5 shadow-sm">
                <span>✕</span> Reject
              </button>
            ` : ''}

            <button onclick="openModal('escalate', '${exc.id}')" class="bg-amber-600 hover:bg-amber-700 text-white font-medium px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 shadow-sm">
              <span>🚨</span> Escalate
            </button>

            ${exc.status !== 'Resolved' ? `
              <button onclick="openModal('resolve', '${exc.id}')" class="btn-sap-success px-4 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm">
                <span>✓</span> Mark Resolved
              </button>
            ` : `
              <button onclick="openModal('reopen', '${exc.id}')" class="bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold">
                <span>🔄</span> Reopen
              </button>
            `}
          </div>
        </div>

        <!-- Facet Attributes Header Grid -->
        <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4 text-xs">
          <div class="bg-slate-50 p-3 rounded-lg border border-slate-100">
            <span class="text-slate-500 block uppercase text-[10px] font-bold">Invoice Amount</span>
            <span class="text-base font-extrabold text-slate-900 block mt-0.5">${formatGBP(exc.amount)}</span>
            <span class="text-[11px] text-slate-500">Date: ${exc.invoiceDate}</span>
          </div>

          <div class="bg-slate-50 p-3 rounded-lg border border-slate-100">
            <span class="text-slate-500 block uppercase text-[10px] font-bold">PO Reference</span>
            <span class="text-base font-bold text-sky-700 font-mono block mt-0.5">${exc.poNumber}</span>
            <span class="text-[11px] text-slate-500">PO Val: ${formatGBP(exc.poAmount)}</span>
          </div>

          <div class="bg-slate-50 p-3 rounded-lg border border-slate-100">
            <span class="text-slate-500 block uppercase text-[10px] font-bold">Org Units</span>
            <span class="text-xs font-bold text-slate-800 block mt-0.5">CoCode: ${exc.companyCode}</span>
            <span class="text-[11px] text-slate-500">Plant: ${exc.plant} • Loc: ${exc.storageLocation}</span>
          </div>

          <div class="bg-slate-50 p-3 rounded-lg border border-slate-100">
            <span class="text-slate-500 block uppercase text-[10px] font-bold">Cost Centre / Asset</span>
            <span class="text-xs font-bold text-slate-800 font-mono block mt-0.5">${exc.costCentre}</span>
            <span class="text-[11px] text-slate-500">Facilities & Maintenance</span>
          </div>

          <div class="bg-slate-50 p-3 rounded-lg border border-slate-100">
            <span class="text-slate-500 block uppercase text-[10px] font-bold">Assigned Owner</span>
            <span class="text-xs font-bold text-slate-900 block mt-0.5">${exc.owner}</span>
            <span class="text-[11px] text-slate-500">${exc.assignedRole}</span>
          </div>

          <div class="bg-slate-50 p-3 rounded-lg border border-slate-100">
            <span class="text-slate-500 block uppercase text-[10px] font-bold">SLA / Ageing</span>
            <span class="text-xs font-bold block mt-0.5 ${exc.slaStatus === 'Breached' ? 'text-rose-600' : 'text-slate-800'}">${exc.slaStatus} (${exc.ageingDays}d)</span>
            <span class="text-[11px] text-slate-500">Due: ${exc.slaDueDate}</span>
          </div>
        </div>

        <!-- AI / SAP Recommendation Box -->
        <div class="bg-gradient-to-r from-sky-50 to-blue-50/70 border border-sky-200 rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
          <div class="flex items-start gap-3">
            <div class="w-8 h-8 rounded-lg bg-sky-600 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-sm">
              ⚡
            </div>
            <div>
              <div class="flex items-center gap-2">
                <h4 class="text-xs font-bold uppercase tracking-wider text-sky-900">SAP Smart Recommendation</h4>
                <span class="text-[10px] bg-sky-200 text-sky-800 px-1.5 py-0.2 rounded font-semibold">Rule: ${exc.exceptionType}</span>
              </div>
              <p class="text-sm font-medium text-slate-800 mt-0.5">${exc.recommendedAction}</p>
            </div>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button onclick="executeRecommendation('${exc.id}', '${exc.exceptionType}')" class="btn-sap-primary px-3 py-1.5 rounded-lg text-xs font-bold shadow-sm">
              Apply Next Step →
            </button>
          </div>
        </div>

        <!-- Exception Reason & Risk Breakdown -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <!-- Reason Box -->
          <div class="md:col-span-2 bg-amber-50/60 border border-amber-200 rounded-xl p-4">
            <h4 class="font-bold text-amber-900 text-xs uppercase mb-1 flex items-center gap-1.5">
              <span>⚠️</span> Exception Trigger Detail (SAP Message Code M8-082)
            </h4>
            <p class="text-slate-800 font-medium text-sm leading-relaxed">${exc.exceptionReason}</p>
            <div class="mt-3 flex items-center gap-4 text-[11px] text-slate-600">
              <span><strong>Material:</strong> ${exc.material}</span>
              <span><strong>Description:</strong> ${exc.materialDescription}</span>
            </div>
          </div>

          <!-- Risk Score Meter -->
          <div class="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col justify-between">
            <div>
              <div class="flex justify-between items-center mb-2">
                <span class="font-bold text-slate-700 uppercase text-[10px]">Calculated Risk Score</span>
                <span class="font-extrabold text-sm ${exc.risk === 'Critical' ? 'text-rose-600' : exc.risk === 'High' ? 'text-rose-500' : 'text-amber-600'}">${exc.riskScore} / 100</span>
              </div>
              <!-- Progress Bar -->
              <div class="w-full bg-slate-200 rounded-full h-2.5 overflow-hidden">
                <div class="h-2.5 rounded-full ${
                  exc.riskScore >= 85 ? 'bg-red-700' :
                  exc.riskScore >= 70 ? 'bg-red-500' :
                  exc.riskScore >= 45 ? 'bg-amber-500' : 'bg-emerald-500'
                }" style="width: ${exc.riskScore}%"></div>
              </div>
            </div>
            
            <div class="mt-3 grid grid-cols-3 gap-1 text-[10px] text-slate-500">
              <div>Exposure: <strong>${exc.riskBreakdown?.financialScore || 0}pt</strong></div>
              <div>Variance: <strong>${exc.riskBreakdown?.varianceScore || 0}pt</strong></div>
              <div>SLA / Age: <strong>${(exc.riskBreakdown?.slaScore || 0) + (exc.riskBreakdown?.ageScore || 0)}pt</strong></div>
            </div>
          </div>
        </div>
      </div>

      <!-- SAP 9-Stage Process Flow Timeline -->
      <div class="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div class="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 class="font-bold text-slate-900 text-sm flex items-center gap-2">
            <span>🔄</span> SAP End-to-End P2P Process Flow & Milestone Progression
          </h3>
          <span class="text-xs text-slate-400">Current Stage: <strong>${standardStages[currentStageIndex]?.name}</strong></span>
        </div>

        <div class="pt-4 pb-2 overflow-x-auto">
          <div class="sap-timeline-track min-w-[760px] px-4">
            ${standardStages.map((stage, idx) => {
              const isPast = idx < currentStageIndex;
              const isCurrent = idx === currentStageIndex;
              const isFuture = idx > currentStageIndex;
              const nodeClass = isPast ? 'completed' : isCurrent ? (exc.status === 'Escalated' ? 'error' : exc.status === 'Pending Approval' ? 'warning' : 'current') : 'pending';

              return `
                <div class="sap-step-node ${nodeClass}">
                  <div class="sap-step-circle">
                    ${isPast ? '✓' : stage.icon}
                  </div>
                  <span class="text-xs font-bold text-slate-800 mt-2">${stage.name}</span>
                  <span class="text-[10px] text-slate-500 mt-0.5">${stage.desc}</span>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>

      <!-- 3-Way Match Line Items Comparison Table -->
      <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="px-6 py-4 border-b border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 class="font-bold text-slate-900 text-sm">SAP 3-Way Match Comparison (PO vs Goods Receipt vs Invoice)</h3>
            <p class="text-xs text-slate-500">Line item level price, quantity, and tolerance variance diagnostics</p>
          </div>
          <span class="text-xs bg-amber-100 text-amber-900 px-2.5 py-1 rounded font-mono font-semibold">
            Price Variance: +33.93% (+£11,875.00)
          </span>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs text-slate-700">
            <thead class="bg-slate-100 text-[11px] uppercase font-bold text-slate-600 border-b border-slate-200">
              <tr>
                <th class="py-3 px-3">Item #</th>
                <th class="py-3 px-4">Material / Description</th>
                <th class="py-3 px-3 text-right">PO Qty</th>
                <th class="py-3 px-3 text-right">PO Unit Price</th>
                <th class="py-3 px-3 text-right">PO Net Total</th>
                <th class="py-3 px-3 text-right">GR Qty</th>
                <th class="py-3 px-3 text-right bg-amber-50/50 font-bold">Inv Qty</th>
                <th class="py-3 px-3 text-right bg-amber-50/50 font-bold">Inv Unit Price</th>
                <th class="py-3 px-3 text-right bg-amber-50/50 font-bold">Inv Net Total</th>
                <th class="py-3 px-3 text-center">Variance %</th>
                <th class="py-3 px-3 text-center">Match Status</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200">
              ${hasPO && hasInv ? `
                <tr class="bg-amber-50/30">
                  <td class="py-3 px-3 font-mono font-bold">${exc.poLineItems[0]?.itemNo || '00010'}</td>
                  <td class="py-3 px-4">
                    <div class="font-bold text-slate-900">${exc.material}</div>
                    <div class="text-[11px] text-slate-500">${exc.materialDescription}</div>
                  </td>
                  <td class="py-3 px-3 text-right font-medium">${exc.poLineItems[0]?.poQty} ${exc.poLineItems[0]?.unit}</td>
                  <td class="py-3 px-3 text-right font-medium">${formatGBP(exc.poLineItems[0]?.poUnitPrice)}</td>
                  <td class="py-3 px-3 text-right font-bold text-slate-900">${formatGBP(exc.poLineItems[0]?.poNetTotal)}</td>
                  <td class="py-3 px-3 text-right text-emerald-700 font-medium">${exc.poLineItems[0]?.grQty} ${exc.poLineItems[0]?.unit}</td>
                  <td class="py-3 px-3 text-right bg-amber-50/80 font-bold">${exc.invoiceLineItems[0]?.invQty} ${exc.invoiceLineItems[0]?.unit}</td>
                  <td class="py-3 px-3 text-right bg-amber-50/80 font-bold text-rose-700">${formatGBP(exc.invoiceLineItems[0]?.invUnitPrice)}</td>
                  <td class="py-3 px-3 text-right bg-amber-50/80 font-bold text-rose-700">${formatGBP(exc.invoiceLineItems[0]?.invNetTotal)}</td>
                  <td class="py-3 px-3 text-center">
                    <span class="inline-block px-2 py-0.5 rounded font-bold text-rose-700 bg-rose-100 text-xs">
                      +${exc.invoiceLineItems[0]?.variancePercentage || '33.93'}%
                    </span>
                  </td>
                  <td class="py-3 px-3 text-center">
                    <span class="inline-block px-2 py-0.5 rounded font-bold text-xs bg-rose-100 text-rose-800">
                      R-Block (Price)
                    </span>
                  </td>
                </tr>
              ` : `
                <tr>
                  <td colspan="11" class="py-6 text-center text-slate-400">
                    No matching PO line item records available for Non-PO invoice.
                  </td>
                </tr>
              `}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Bottom Split: Audit Log Trail & Comments -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Audit Trail on Document -->
        <div class="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
          <div class="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 class="font-bold text-slate-900 text-sm flex items-center gap-2">
              <span>📜</span> Document Audit Trail & State Transitions
            </h3>
            <span class="text-xs text-slate-400">Immutable Log</span>
          </div>

          <div class="space-y-3 max-h-[300px] overflow-y-auto pr-1">
            ${exc.timeline && exc.timeline.length > 0 ? exc.timeline.map(t => `
              <div class="flex items-start gap-3 p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                <div class="w-6 h-6 rounded-full ${t.status === 'completed' ? 'bg-emerald-100 text-emerald-700' : t.status === 'warning' ? 'bg-amber-100 text-amber-700' : t.status === 'error' ? 'bg-rose-100 text-rose-700' : 'bg-sky-100 text-sky-700'} flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                  ${t.status === 'completed' ? '✓' : '!'}
                </div>
                <div class="flex-1">
                  <div class="flex items-center justify-between">
                    <span class="font-bold text-slate-800">${t.title}</span>
                    <span class="text-[10px] text-slate-400 font-mono">${t.timestamp}</span>
                  </div>
                  <p class="text-slate-600 mt-0.5">${t.description}</p>
                  ${t.performedBy ? `<span class="text-[10px] text-slate-400 mt-1 block">By: ${t.performedBy}</span>` : ''}
                </div>
              </div>
            `).join('') : '<p class="text-slate-400 text-center py-4">No audit milestones recorded yet.</p>'}
          </div>
        </div>

        <!-- Comments & Internal Notes -->
        <div class="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4 flex flex-col justify-between">
          <div>
            <div class="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 class="font-bold text-slate-900 text-sm flex items-center gap-2">
                <span>💬</span> AP Analyst & Management Discussion
              </h3>
              <span class="text-xs text-slate-400">${exc.comments ? exc.comments.length : 0} Notes</span>
            </div>

            <div class="space-y-3 mt-3 max-h-[200px] overflow-y-auto pr-1">
              ${exc.comments && exc.comments.length > 0 ? exc.comments.map(c => `
                <div class="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                  <div class="flex items-center justify-between mb-1">
                    <span class="font-bold text-slate-800">${c.author} <span class="font-normal text-slate-500">(${c.role})</span></span>
                    <span class="text-[10px] text-slate-400 font-mono">${c.timestamp}</span>
                  </div>
                  <p class="text-slate-700">${c.text}</p>
                </div>
              `).join('') : '<p class="text-slate-400 text-center py-6 text-xs">No notes added. Add a comment below.</p>'}
            </div>
          </div>

          <!-- Quick Comment Input Box -->
          <div class="pt-3 border-t border-slate-100">
            <div class="flex gap-2">
              <input type="text" id="quick-comment-input" placeholder="Type a note (e.g., Buyer confirmed PO price was outdated)..." 
                class="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-xs outline-none focus:ring-2 focus:ring-sky-500"
                onkeypress="if(event.key==='Enter') executeQuickComment('${exc.id}')" />
              <button onclick="executeQuickComment('${exc.id}')" class="btn-sap-primary px-3 py-2 rounded-lg text-xs font-semibold">
                Post Note
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

// ----------------------------------------------------
// 6. APPROVALS VIEW
// ----------------------------------------------------
function renderApprovalsView() {
  const exceptions = getExceptions();
  const pendingApprovals = exceptions.filter(e => e.status === 'Pending Approval');

  return `
    <div class="space-y-6">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h1 class="text-2xl font-bold text-slate-900">SAP Management Approvals Inbox</h1>
          <p class="text-sm text-slate-500">Authorize tolerance overrides, price variations, and exceptional supplier payments</p>
        </div>
        <div class="flex items-center gap-2">
          <span class="text-xs bg-amber-100 text-amber-900 px-3 py-1 rounded-full font-bold">
            ${pendingApprovals.length} Pending Approval
          </span>
        </div>
      </div>

      ${pendingApprovals.length === 0 ? `
        <div class="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
          <div class="w-16 h-16 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto mb-3 text-2xl font-bold">
            ✓
          </div>
          <h3 class="text-lg font-bold text-slate-800">All Approvals Clear</h3>
          <p class="text-sm text-slate-500 mt-1">There are no pending supplier invoice approval requests waiting in your inbox.</p>
        </div>
      ` : `
        <div class="space-y-4">
          ${pendingApprovals.map(item => `
            <div class="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
              <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div class="flex items-center gap-2">
                    <span class="font-mono font-bold text-lg text-sky-800">${item.invoiceNumber}</span>
                    <span class="px-2 py-0.5 rounded text-xs ${item.priority === 'P1' ? 'badge-p1' : 'badge-p2'}">${item.priority}</span>
                    <span class="px-2 py-0.5 rounded text-xs badge-high">${item.risk} Risk (${item.riskScore})</span>
                  </div>
                  <h4 class="font-bold text-slate-900 mt-1">${item.supplierName} <span class="font-normal text-xs text-slate-500">(${item.supplierId})</span></h4>
                </div>

                <div class="flex items-center gap-2">
                  <button onclick="openModal('approve', '${item.id}')" class="btn-sap-success px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm">
                    <span>✓</span> Approve Variance
                  </button>
                  <button onclick="openModal('reject', '${item.id}')" class="btn-sap-danger px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm">
                    <span>✕</span> Reject
                  </button>
                  <button onclick="openModal('comment', '${item.id}')" class="btn-sap-secondary px-3 py-2 rounded-lg text-xs font-medium">
                    Request Info
                  </button>
                </div>
              </div>

              <!-- Key Metrics Grid -->
              <div class="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                <div class="bg-slate-50 p-3 rounded-lg">
                  <span class="text-slate-500 block uppercase text-[10px]">Invoice Total</span>
                  <span class="text-base font-extrabold text-slate-900">${formatGBP(item.amount)}</span>
                </div>
                <div class="bg-slate-50 p-3 rounded-lg">
                  <span class="text-slate-500 block uppercase text-[10px]">Original PO Value</span>
                  <span class="text-base font-bold text-slate-700">${formatGBP(item.poAmount)}</span>
                </div>
                <div class="bg-slate-50 p-3 rounded-lg">
                  <span class="text-slate-500 block uppercase text-[10px]">Exception Reason</span>
                  <span class="font-bold text-amber-800">${item.exceptionType}</span>
                </div>
                <div class="bg-slate-50 p-3 rounded-lg">
                  <span class="text-slate-500 block uppercase text-[10px]">Routed Approver</span>
                  <span class="font-bold text-slate-900">${item.pendingApprovalWith || 'Finance Manager'}</span>
                </div>
              </div>

              <!-- Justification Box -->
              <div class="bg-sky-50/70 border border-sky-200 rounded-lg p-3 text-xs">
                <span class="font-bold text-sky-900 block mb-1">Requester Justification:</span>
                <p class="text-slate-800">${item.approvalJustification || 'Variance within acceptable operational limits. Procurement manager recommended approval.'}</p>
              </div>
            </div>
          `).join('')}
        </div>
      `}
    </div>
  `;
}

// ----------------------------------------------------
// 7. MY TASKS VIEW
// ----------------------------------------------------
function renderTasksView() {
  const tasks = getTasks();
  const myTasks = tasks.filter(t => t.assignedTo.toLowerCase().includes(state.currentUser.name.toLowerCase()) || state.currentUser.role === 'AP Manager');

  return `
    <div class="space-y-6">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h1 class="text-2xl font-bold text-slate-900">AP Investigation Tasks & Action Items</h1>
          <p class="text-sm text-slate-500">Track and complete action items assigned to you or your AP team</p>
        </div>
        <button onclick="openModal('createTask')" class="btn-sap-primary px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm">
          <span>➕</span> Create New Task
        </button>
      </div>

      <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs text-slate-700">
            <thead class="bg-slate-100 uppercase font-bold text-slate-600 border-b border-slate-200 text-[11px]">
              <tr>
                <th class="py-3 px-3 text-center">Status</th>
                <th class="py-3 px-4">Task Description</th>
                <th class="py-3 px-3">Related Document</th>
                <th class="py-3 px-3">Supplier</th>
                <th class="py-3 px-2 text-center">Priority</th>
                <th class="py-3 px-3">Due Date</th>
                <th class="py-3 px-3">Assigned To</th>
                <th class="py-3 px-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200">
              ${tasks.map(task => `
                <tr class="hover:bg-slate-50 transition ${task.status === 'Completed' ? 'bg-emerald-50/30' : ''}">
                  <td class="py-3 px-3 text-center">
                    <input type="checkbox" ${task.status === 'Completed' ? 'checked' : ''} 
                      onchange="toggleTask('${task.id}', this.checked)"
                      class="w-4 h-4 text-emerald-600 rounded cursor-pointer" />
                  </td>
                  <td class="py-3 px-4 font-semibold text-slate-900 ${task.status === 'Completed' ? 'line-through text-slate-400' : ''}">
                    ${task.taskTitle}
                  </td>
                  <td class="py-3 px-3 font-mono font-bold text-sky-700 hover:underline cursor-pointer" onclick="navigateTo('details', '${task.exceptionId}')">
                    ${task.invoiceNumber}
                  </td>
                  <td class="py-3 px-3 text-slate-700">${task.supplierName}</td>
                  <td class="py-3 px-2 text-center">
                    <span class="inline-block px-2 py-0.5 rounded text-[10px] font-bold ${task.priority === 'P1' ? 'badge-p1' : 'badge-p2'}">${task.priority}</span>
                  </td>
                  <td class="py-3 px-3 font-medium text-slate-600">${task.dueDate}</td>
                  <td class="py-3 px-3 text-slate-800">${task.assignedTo}</td>
                  <td class="py-3 px-3 text-center">
                    <button onclick="navigateTo('details', '${task.exceptionId}')" class="text-xs text-sky-700 hover:underline font-semibold">
                      Open Exception →
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function toggleTask(taskId, completed) {
  const tasks = getTasks();
  const task = tasks.find(t => t.id === taskId);
  if (task) {
    task.status = completed ? 'Completed' : 'In Progress';
    saveTasks(tasks);
    logAudit('TASK_UPDATE', task.invoiceNumber, completed ? 'Pending' : 'Completed', task.status, `Task "${task.taskTitle}" marked ${task.status}`);
    showToast(`Task updated to ${task.status}`, 'success');
    renderMainContent();
  }
}

// ----------------------------------------------------
// 8. ANALYTICS VIEW
// ----------------------------------------------------
function renderAnalyticsView() {
  return `
    <div class="space-y-6">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h1 class="text-2xl font-bold text-slate-900">SAP P2P Advanced Analytics & SLA Performance</h1>
          <p class="text-sm text-slate-500">Root-cause diagnostics, plant exposure distributions, and supplier compliance metrics</p>
        </div>
        <div class="flex items-center gap-2">
          <span class="text-xs bg-sky-100 text-sky-800 px-3 py-1 rounded-md font-semibold">FY26 Q3 Live Data</span>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <!-- Chart 1: Exception Type -->
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <h3 class="font-bold text-slate-800 text-sm mb-3">Exception Breakdown by Category</h3>
          <div class="relative min-h-[220px]">
            <canvas id="an-chart-type"></canvas>
          </div>
        </div>

        <!-- Chart 2: Plant Performance -->
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <h3 class="font-bold text-slate-800 text-sm mb-3">Blocked Exceptions by Plant / DC</h3>
          <div class="relative min-h-[220px]">
            <canvas id="an-chart-plant"></canvas>
          </div>
        </div>

        <!-- Chart 3: SLA Performance -->
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <h3 class="font-bold text-slate-800 text-sm mb-3">SLA Compliance Rate (%)</h3>
          <div class="relative min-h-[220px]">
            <canvas id="an-chart-sla"></canvas>
          </div>
        </div>

        <!-- Chart 4: Financial Exposure by Cost Centre -->
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm lg:col-span-2">
          <h3 class="font-bold text-slate-800 text-sm mb-3">Blocked Value by Cost Centre (£)</h3>
          <div class="relative min-h-[220px]">
            <canvas id="an-chart-cc"></canvas>
          </div>
        </div>

        <!-- Chart 5: Risk Heatmap Distribution -->
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <h3 class="font-bold text-slate-800 text-sm mb-3">Risk Distribution Breakdown</h3>
          <div class="relative min-h-[220px]">
            <canvas id="an-chart-risk-dist"></canvas>
          </div>
        </div>
      </div>
    </div>
  `;
}

function initAnalyticsCharts() {
  if (typeof Chart === 'undefined') return;
  const exceptions = getExceptions();

  // 1. Types
  const typeCounts = {};
  exceptions.forEach(e => typeCounts[e.exceptionType] = (typeCounts[e.exceptionType] || 0) + 1);
  const ctx1 = document.getElementById('an-chart-type');
  if (ctx1) {
    state.charts.anType = new Chart(ctx1, {
      type: 'doughnut',
      data: {
        labels: Object.keys(typeCounts),
        datasets: [{ data: Object.values(typeCounts), backgroundColor: ['#0284c7', '#d97706', '#dc2626', '#16a34a', '#9333ea', '#ea580c', '#64748b'] }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 9 } } } } }
    });
  }

  // 2. Plants
  const plantCounts = {};
  exceptions.forEach(e => plantCounts[`Plant ${e.plant}`] = (plantCounts[`Plant ${e.plant}`] || 0) + 1);
  const ctx2 = document.getElementById('an-chart-plant');
  if (ctx2) {
    state.charts.anPlant = new Chart(ctx2, {
      type: 'bar',
      data: {
        labels: Object.keys(plantCounts),
        datasets: [{ label: 'Exceptions', data: Object.values(plantCounts), backgroundColor: '#0284c7', borderRadius: 4 }]
      },
      options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } } }
    });
  }

  // 3. SLA
  const ctx3 = document.getElementById('an-chart-sla');
  if (ctx3) {
    state.charts.anSla = new Chart(ctx3, {
      type: 'pie',
      data: {
        labels: ['On Track', 'At Risk', 'Breached'],
        datasets: [{ data: [16, 5, 3], backgroundColor: ['#16a34a', '#d97706', '#dc2626'] }]
      },
      options: { responsive: true, maintainAspectRatio: false }
    });
  }

  // 4. Cost Centre
  const ccSpend = {};
  exceptions.forEach(e => ccSpend[e.costCentre] = (ccSpend[e.costCentre] || 0) + e.amount);
  const ctx4 = document.getElementById('an-chart-cc');
  if (ctx4) {
    state.charts.anCc = new Chart(ctx4, {
      type: 'bar',
      data: {
        labels: Object.keys(ccSpend),
        datasets: [{ label: 'Exposure (£)', data: Object.values(ccSpend), backgroundColor: '#38bdf8', borderRadius: 4 }]
      },
      options: { responsive: true, maintainAspectRatio: false }
    });
  }

  // 5. Risk Heatmap
  const ctx5 = document.getElementById('an-chart-risk-dist');
  if (ctx5) {
    state.charts.anRisk = new Chart(ctx5, {
      type: 'polarArea',
      data: {
        labels: ['Critical (85+)', 'High (70-84)', 'Medium (45-69)', 'Low (<45)'],
        datasets: [{ data: [4, 8, 9, 3], backgroundColor: ['#7f1d1d', '#dc2626', '#d97706', '#16a34a'] }]
      },
      options: { responsive: true, maintainAspectRatio: false }
    });
  }
}

// ----------------------------------------------------
// 9. AUDIT LOG VIEW
// ----------------------------------------------------
function renderAuditLogView() {
  const logs = getAuditLogs();

  return `
    <div class="space-y-6">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h1 class="text-2xl font-bold text-slate-900">SAP S/4HANA Enterprise Audit Log</h1>
          <p class="text-sm text-slate-500">Immutable chronological record of all exception actions, overrides, and approvals</p>
        </div>
        <span class="text-xs bg-slate-100 text-slate-700 px-3 py-1 rounded font-mono">
          ${logs.length} Total Audit Records
        </span>
      </div>

      <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs text-slate-700">
            <thead class="bg-slate-100 text-[11px] uppercase font-bold text-slate-600 border-b border-slate-200">
              <tr>
                <th class="py-3.5 px-4">Timestamp</th>
                <th class="py-3.5 px-4">User & Role</th>
                <th class="py-3.5 px-3">Action</th>
                <th class="py-3.5 px-3">Document</th>
                <th class="py-3.5 px-4">Old Value</th>
                <th class="py-3.5 px-4">New Value</th>
                <th class="py-3.5 px-4">Details & Notes</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200">
              ${logs.map(entry => `
                <tr class="hover:bg-slate-50">
                  <td class="py-3 px-4 font-mono text-[11px] text-slate-500">${entry.timestamp}</td>
                  <td class="py-3 px-4">
                    <span class="font-bold text-slate-900 block">${entry.user}</span>
                    <span class="text-[10px] text-slate-400 font-medium">${entry.role}</span>
                  </td>
                  <td class="py-3 px-3">
                    <span class="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-800 font-mono">
                      ${entry.action}
                    </span>
                  </td>
                  <td class="py-3 px-3 font-mono font-bold text-sky-700">${entry.document}</td>
                  <td class="py-3 px-4 text-slate-500 font-mono text-[11px] max-w-[140px] truncate" title="${entry.oldValue}">${entry.oldValue}</td>
                  <td class="py-3 px-4 font-bold text-slate-800 font-mono text-[11px] max-w-[160px] truncate" title="${entry.newValue}">${entry.newValue}</td>
                  <td class="py-3 px-4 text-slate-600 max-w-[240px] truncate" title="${entry.details}">${entry.details}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

// ----------------------------------------------------
// 10. NOTIFICATIONS VIEW
// ----------------------------------------------------
function renderNotificationsView() {
  const notifs = getNotifications();

  return `
    <div class="space-y-6">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h1 class="text-2xl font-bold text-slate-900">SAP Alert & Notification Hub</h1>
          <p class="text-sm text-slate-500">Real-time alerts for high-risk exceptions, assignments, approvals, and SLA breaches</p>
        </div>
        <button onclick="markAllRead()" class="btn-sap-secondary px-4 py-2 rounded-lg text-xs font-semibold">
          Mark All as Read
        </button>
      </div>

      <div class="bg-white rounded-xl border border-slate-200 shadow-sm divide-y divide-slate-100">
        ${notifs.map(item => `
          <div class="p-5 flex items-start gap-4 hover:bg-slate-50 transition cursor-pointer ${!item.read ? 'bg-sky-50/30' : ''}" onclick="openNotifDoc('${item.id}', '${item.documentRef}')">
            <div class="w-10 h-10 rounded-full flex items-center justify-center font-bold text-base shrink-0 ${
              item.severity === 'error' ? 'bg-rose-100 text-rose-700' :
              item.severity === 'warning' ? 'bg-amber-100 text-amber-700' :
              item.severity === 'success' ? 'bg-emerald-100 text-emerald-700' : 'bg-sky-100 text-sky-700'
            }">
              ${item.severity === 'error' ? '🚨' : item.severity === 'warning' ? '⚠️' : item.severity === 'success' ? '✓' : 'ℹ'}
            </div>
            <div class="flex-1">
              <div class="flex items-center justify-between">
                <h4 class="font-bold text-slate-900 text-sm ${!item.read ? 'text-sky-900 font-extrabold' : ''}">${item.title}</h4>
                <span class="text-xs text-slate-400 font-mono">${item.timestamp}</span>
              </div>
              <p class="text-xs text-slate-600 mt-1">${item.message}</p>
              <div class="mt-2 flex items-center gap-3">
                <span class="font-mono text-xs text-sky-700 font-bold hover:underline">${item.documentRef} →</span>
                ${!item.read ? '<span class="text-[10px] bg-sky-100 text-sky-800 px-2 py-0.5 rounded font-bold">NEW</span>' : ''}
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function openNotifDoc(notifId, docRef) {
  const notifs = getNotifications();
  const n = notifs.find(item => item.id === notifId);
  if (n) {
    n.read = true;
    saveNotifications(notifs);
  }
  navigateTo('details', docRef);
}

function markAllRead() {
  const notifs = getNotifications();
  notifs.forEach(n => n.read = true);
  saveNotifications(notifs);
  showToast('All notifications marked as read', 'info');
  renderMainContent();
}

// ----------------------------------------------------
// 11. SETTINGS VIEW
// ----------------------------------------------------
function renderSettingsView() {
  const set = getSettings();

  return `
    <div class="max-w-4xl mx-auto space-y-6">
      <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <h1 class="text-2xl font-bold text-slate-900">SAP P2P Business Rules & Tolerance Settings</h1>
        <p class="text-sm text-slate-500">Configure global 3-way matching tolerances, SLA alert thresholds, and automated risk formulas</p>
      </div>

      <div class="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-6">
        <!-- Price Variance Tolerances -->
        <div class="border-b border-slate-100 pb-6 space-y-4">
          <h3 class="font-bold text-slate-900 text-base flex items-center gap-2">
            <span>💰</span> Price Variance Tolerance Parameters
          </h3>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Percentage Tolerance Ceiling (%)</label>
              <input type="number" id="set-price-pct" value="${set.priceVarianceTolerancePercent || 5.0}" step="0.5" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              <span class="text-[11px] text-slate-400">Variances exceeding this % will trigger automated R-Block</span>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Absolute Value Threshold (£)</label>
              <input type="number" id="set-price-amt" value="${set.priceVarianceToleranceAmount || 500.0}" step="50" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              <span class="text-[11px] text-slate-400">Maximum currency variation tolerated without manager approval</span>
            </div>
          </div>
        </div>

        <!-- Quantity Variance Tolerances -->
        <div class="border-b border-slate-100 pb-6 space-y-4">
          <h3 class="font-bold text-slate-900 text-base flex items-center gap-2">
            <span>📦</span> Quantity Variance Tolerance Parameters
          </h3>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Quantity Tolerance (%)</label>
              <input type="number" id="set-qty-pct" value="${set.quantityVarianceTolerancePercent || 2.0}" step="0.5" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Unit Tolerance Threshold</label>
              <input type="number" id="set-qty-units" value="${set.quantityVarianceToleranceUnits || 5}" step="1" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
            </div>
          </div>
        </div>

        <!-- SLA & Risk Thresholds -->
        <div class="border-b border-slate-100 pb-6 space-y-4">
          <h3 class="font-bold text-slate-900 text-base flex items-center gap-2">
            <span>⏱️</span> SLA & Risk Formula Weights
          </h3>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">SLA Warning Threshold (Hours)</label>
              <input type="number" id="set-sla-warn" value="${set.slaWarningThresholdHours || 48}" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">SLA Breach Cutoff (Hours)</label>
              <input type="number" id="set-sla-breach" value="${set.slaBreachThresholdHours || 96}" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">High Risk Threshold Score</label>
              <input type="number" id="set-risk-high" value="${set.riskThresholdHigh || 70}" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Critical Risk Threshold Score</label>
              <input type="number" id="set-risk-crit" value="${set.riskThresholdCritical || 85}" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
            </div>
          </div>
        </div>

        <!-- SAP Integration Endpoint -->
        <div class="space-y-4">
          <h3 class="font-bold text-slate-900 text-base flex items-center gap-2">
            <span>🌐</span> SAP S/4HANA OData V4 Integration
          </h3>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">OData V4 Service URL Endpoint</label>
            <input type="text" id="set-sap-url" value="${set.sapODataEndpoint || 'https://s4hana-prod.harbourandpine.corp/sap/opu/odata4/sap/api_supplierinvoice_process_srv/v0001'}" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono" />
          </div>
        </div>

        <!-- Save Buttons -->
        <div class="flex items-center justify-between pt-4 border-t border-slate-100">
          <button onclick="resetToDefaults()" class="text-xs text-rose-600 hover:text-rose-800 font-semibold">
            Reset to SAP Default Configuration
          </button>
          <button onclick="saveSettingsForm()" class="btn-sap-primary px-6 py-2 rounded-lg text-sm font-bold shadow-md">
            Save System Settings
          </button>
        </div>
      </div>
    </div>
  `;
}

function saveSettingsForm() {
  const current = getSettings();
  current.priceVarianceTolerancePercent = parseFloat(document.getElementById('set-price-pct').value) || 5.0;
  current.priceVarianceToleranceAmount = parseFloat(document.getElementById('set-price-amt').value) || 500.0;
  current.quantityVarianceTolerancePercent = parseFloat(document.getElementById('set-qty-pct').value) || 2.0;
  current.quantityVarianceToleranceUnits = parseInt(document.getElementById('set-qty-units').value, 10) || 5;
  current.slaWarningThresholdHours = parseInt(document.getElementById('set-sla-warn').value, 10) || 48;
  current.slaBreachThresholdHours = parseInt(document.getElementById('set-sla-breach').value, 10) || 96;
  current.riskThresholdHigh = parseInt(document.getElementById('set-risk-high').value, 10) || 70;
  current.riskThresholdCritical = parseInt(document.getElementById('set-risk-crit').value, 10) || 85;
  current.sapODataEndpoint = document.getElementById('set-sap-url').value;

  saveSettings(current);
  logAudit('SETTINGS_SAVED', 'GLOBAL_CONFIG', 'Previous Config', 'Updated Parameters', 'Global tolerance rules updated.');
  showToast('Settings saved and applied to risk formula engine', 'success');
  renderMainContent();
}

function resetToDefaults() {
  if (confirm('Are you sure you want to reset all mock records and settings to initial SAP defaults?')) {
    localStorage.clear();
    showToast('Reset to original SAP mock baseline', 'info');
    location.reload();
  }
}

// ----------------------------------------------------
// MODAL DIALOGS CONTROLLER (All 10 Action Modals!)
// ----------------------------------------------------
function openModal(modalType, targetId = null) {
  const modalContainer = document.getElementById('modal-container');
  if (!modalContainer) return;

  const exceptions = getExceptions();
  const exc = targetId ? exceptions.find(e => e.id === targetId || e.invoiceNumber === targetId) : null;

  let modalHtml = '';

  switch (modalType) {
    case 'assign':
      modalHtml = `
        <div class="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 animate-scale">
          <div class="flex justify-between items-center border-b border-slate-100 pb-3">
            <h3 class="font-bold text-slate-900 text-base">Assign Exception Owner</h3>
            <button onclick="closeModal()" class="text-slate-400 hover:text-slate-600">✕</button>
          </div>
          <p class="text-xs text-slate-500">Assign responsible AP specialist or buyer for <strong>${exc.invoiceNumber}</strong>.</p>
          
          <div class="space-y-3">
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Select Specialist</label>
              <select id="modal-assign-user" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white">
                <option value="David Chen|AP Analyst">David Chen (AP Analyst)</option>
                <option value="Sarah Jenkins|AP Manager">Sarah Jenkins (AP Manager)</option>
                <option value="Marcus Vance|Procurement Manager">Marcus Vance (Procurement Manager)</option>
                <option value="Elena Rostova|Approver">Elena Rostova (Approver / Controller)</option>
              </select>
            </div>
          </div>

          <div class="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button onclick="closeModal()" class="px-4 py-2 border rounded-lg text-xs text-slate-600 hover:bg-slate-50">Cancel</button>
            <button onclick="executeAssign('${exc.id}')" class="btn-sap-primary px-4 py-2 rounded-lg text-xs font-bold">Assign Owner</button>
          </div>
        </div>
      `;
      break;

    case 'priority':
      modalHtml = `
        <div class="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
          <div class="flex justify-between items-center border-b border-slate-100 pb-3">
            <h3 class="font-bold text-slate-900 text-base">Adjust Exception Priority</h3>
            <button onclick="closeModal()" class="text-slate-400 hover:text-slate-600">✕</button>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Select Priority Level</label>
            <select id="modal-priority-select" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white">
              <option value="P1" ${exc.priority === 'P1' ? 'selected' : ''}>P1 - Critical Priority (Immediate AP Action)</option>
              <option value="P2" ${exc.priority === 'P2' ? 'selected' : ''}>P2 - High Priority</option>
              <option value="P3" ${exc.priority === 'P3' ? 'selected' : ''}>P3 - Medium Priority</option>
              <option value="P4" ${exc.priority === 'P4' ? 'selected' : ''}>P4 - Low Priority</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Reason for Change</label>
            <input type="text" id="modal-priority-reason" placeholder="e.g. Critical plant spare needed for uptime..." class="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs" />
          </div>
          <div class="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button onclick="closeModal()" class="px-4 py-2 border rounded-lg text-xs text-slate-600">Cancel</button>
            <button onclick="executePriority('${exc.id}')" class="btn-sap-primary px-4 py-2 rounded-lg text-xs font-bold">Update Priority</button>
          </div>
        </div>
      `;
      break;

    case 'requestApproval':
      modalHtml = `
        <div class="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-lg w-full p-6 space-y-4">
          <div class="flex justify-between items-center border-b border-slate-100 pb-3">
            <h3 class="font-bold text-slate-900 text-base">Request Management Approval</h3>
            <button onclick="closeModal()" class="text-slate-400 hover:text-slate-600">✕</button>
          </div>
          <p class="text-xs text-slate-500">Route variance tolerance override for <strong>${exc.invoiceNumber}</strong> (£${exc.amount.toLocaleString()}) to an authorized manager.</p>
          
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Select Approver</label>
            <select id="modal-approver-select" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white">
              <option value="Elena Rostova">Elena Rostova (Approver / Financial Controller)</option>
              <option value="Marcus Vance">Marcus Vance (Procurement Manager)</option>
              <option value="Sarah Jenkins">Sarah Jenkins (AP Manager)</option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Variance Justification</label>
            <textarea id="modal-approval-justification" rows="3" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs" placeholder="Explain why price/quantity variance should be accepted...">Supplier increased rate due to urgent emergency dispatch for Plant 1107 maintenance downtime. Approved by Engineering Lead.</textarea>
          </div>

          <div class="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button onclick="closeModal()" class="px-4 py-2 border rounded-lg text-xs text-slate-600">Cancel</button>
            <button onclick="executeRequestApproval('${exc.id}')" class="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 py-2 rounded-lg text-xs">Submit Request</button>
          </div>
        </div>
      `;
      break;

    case 'approve':
      modalHtml = `
        <div class="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
          <div class="flex justify-between items-center border-b border-slate-100 pb-3">
            <h3 class="font-bold text-slate-900 text-base text-emerald-800">Approve Exception Variance</h3>
            <button onclick="closeModal()" class="text-slate-400 hover:text-slate-600">✕</button>
          </div>
          <p class="text-xs text-slate-600">You are approving the invoice variance for <strong>${exc.invoiceNumber}</strong> (${formatGBP(exc.amount)}). This will clear the SAP approval block.</p>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Approval Comments</label>
            <input type="text" id="modal-approve-comment" value="Approved. Price adjustment verified against emergency purchase agreement." class="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs" />
          </div>
          <div class="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button onclick="closeModal()" class="px-4 py-2 border rounded-lg text-xs text-slate-600">Cancel</button>
            <button onclick="executeApprove('${exc.id}')" class="btn-sap-success px-4 py-2 rounded-lg text-xs font-bold">Confirm Approval</button>
          </div>
        </div>
      `;
      break;

    case 'reject':
      modalHtml = `
        <div class="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
          <div class="flex justify-between items-center border-b border-slate-100 pb-3">
            <h3 class="font-bold text-slate-900 text-base text-rose-800">Reject Invoice Variance</h3>
            <button onclick="closeModal()" class="text-slate-400 hover:text-slate-600">✕</button>
          </div>
          <p class="text-xs text-slate-600">Enter reason for rejection. The exception will be escalated and sent back for dispute resolution.</p>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Rejection Reason</label>
            <textarea id="modal-reject-reason" rows="2" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs">Price exceeds PO contract price with no prior written amendment. Credit note requested.</textarea>
          </div>
          <div class="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button onclick="closeModal()" class="px-4 py-2 border rounded-lg text-xs text-slate-600">Cancel</button>
            <button onclick="executeReject('${exc.id}')" class="btn-sap-danger px-4 py-2 rounded-lg text-xs font-bold">Confirm Rejection</button>
          </div>
        </div>
      `;
      break;

    case 'escalate':
      modalHtml = `
        <div class="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
          <div class="flex justify-between items-center border-b border-slate-100 pb-3">
            <h3 class="font-bold text-slate-900 text-base text-amber-900">Escalate Exception</h3>
            <button onclick="closeModal()" class="text-slate-400 hover:text-slate-600">✕</button>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Escalation Recipient</label>
            <select id="modal-escalate-target" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white">
              <option value="Sarah Jenkins (AP Manager)">Sarah Jenkins (AP Manager)</option>
              <option value="Marcus Vance (Procurement Manager)">Marcus Vance (Procurement Manager)</option>
              <option value="Head of Commercial Finance">Head of Commercial Finance</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Escalation Note</label>
            <textarea id="modal-escalate-reason" rows="2" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs">SLA breach imminent; supplier payment terms due tomorrow. Immediate review required.</textarea>
          </div>
          <div class="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button onclick="closeModal()" class="px-4 py-2 border rounded-lg text-xs text-slate-600">Cancel</button>
            <button onclick="executeEscalate('${exc.id}')" class="bg-amber-600 hover:bg-amber-700 text-white font-bold px-4 py-2 rounded-lg text-xs">Escalate Now</button>
          </div>
        </div>
      `;
      break;

    case 'resolve':
      modalHtml = `
        <div class="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
          <div class="flex justify-between items-center border-b border-slate-100 pb-3">
            <h3 class="font-bold text-slate-900 text-base text-emerald-800">Resolve & Clear for Payment</h3>
            <button onclick="closeModal()" class="text-slate-400 hover:text-slate-600">✕</button>
          </div>
          <p class="text-xs text-slate-600">This will release the SAP payment block on <strong>${exc.invoiceNumber}</strong> and mark the exception as resolved.</p>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Resolution Reason Code</label>
            <select id="modal-resolve-code" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white">
              <option value="Price Variance Approved by Buyer">Price Variance Approved by Buyer</option>
              <option value="Credit Note Applied / Offset">Credit Note Applied / Offset</option>
              <option value="Goods Receipt Posted & Matched">Goods Receipt Posted & Matched</option>
              <option value="Retroactive PO Created">Retroactive PO Created</option>
              <option value="Master Data Corrected">Master Data Corrected</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Resolution Closing Note</label>
            <textarea id="modal-resolve-note" rows="2" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs">Price difference investigated and validated with procurement. Payment block removed in SAP S/4HANA.</textarea>
          </div>
          <div class="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button onclick="closeModal()" class="px-4 py-2 border rounded-lg text-xs text-slate-600">Cancel</button>
            <button onclick="executeResolve('${exc.id}')" class="btn-sap-success px-4 py-2 rounded-lg text-xs font-bold">Release & Resolve</button>
          </div>
        </div>
      `;
      break;

    case 'reopen':
      modalHtml = `
        <div class="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
          <div class="flex justify-between items-center border-b border-slate-100 pb-3">
            <h3 class="font-bold text-slate-900 text-base text-amber-900">Reopen Exception</h3>
            <button onclick="closeModal()" class="text-slate-400 hover:text-slate-600">✕</button>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Reason for Reopening</label>
            <input type="text" id="modal-reopen-reason" placeholder="e.g. Credit note was rejected by bank..." class="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs" />
          </div>
          <div class="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button onclick="closeModal()" class="px-4 py-2 border rounded-lg text-xs text-slate-600">Cancel</button>
            <button onclick="executeReopen('${exc.id}')" class="btn-sap-primary px-4 py-2 rounded-lg text-xs font-bold">Reopen</button>
          </div>
        </div>
      `;
      break;

    case 'createTask':
      modalHtml = `
        <div class="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
          <div class="flex justify-between items-center border-b border-slate-100 pb-3">
            <h3 class="font-bold text-slate-900 text-base">Create AP Task</h3>
            <button onclick="closeModal()" class="text-slate-400 hover:text-slate-600">✕</button>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Task Title</label>
            <input type="text" id="modal-task-title" placeholder="e.g. Contact supplier credit controller..." class="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Assign To</label>
            <select id="modal-task-user" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white">
              <option value="David Chen">David Chen (AP Analyst)</option>
              <option value="Sarah Jenkins">Sarah Jenkins (AP Manager)</option>
              <option value="Marcus Vance">Marcus Vance (Procurement Manager)</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Due Date</label>
            <input type="date" id="modal-task-due" value="2026-09-05" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs" />
          </div>
          <div class="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button onclick="closeModal()" class="px-4 py-2 border rounded-lg text-xs text-slate-600">Cancel</button>
            <button onclick="executeCreateTask()" class="btn-sap-primary px-4 py-2 rounded-lg text-xs font-bold">Create Task</button>
          </div>
        </div>
      `;
      break;

    case 'comment':
      modalHtml = `
        <div class="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
          <div class="flex justify-between items-center border-b border-slate-100 pb-3">
            <h3 class="font-bold text-slate-900 text-base">Add AP Note / Comment</h3>
            <button onclick="closeModal()" class="text-slate-400 hover:text-slate-600">✕</button>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Comment Text</label>
            <textarea id="modal-comment-text" rows="3" placeholder="Enter notes regarding discussion with buyer or vendor..." class="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"></textarea>
          </div>
          <div class="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button onclick="closeModal()" class="px-4 py-2 border rounded-lg text-xs text-slate-600">Cancel</button>
            <button onclick="executeModalComment('${exc.id}')" class="btn-sap-primary px-4 py-2 rounded-lg text-xs font-bold">Post Comment</button>
          </div>
        </div>
      `;
      break;
  }

  modalContainer.innerHTML = modalHtml;
  modalContainer.classList.remove('hidden');
}

function closeModal() {
  const modalContainer = document.getElementById('modal-container');
  if (modalContainer) {
    modalContainer.classList.add('hidden');
    modalContainer.innerHTML = '';
  }
}

// ----------------------------------------------------
// ACTION EXECUTIONS (With Audit Logging & State Sync)
// ----------------------------------------------------
function executeAssign(id) {
  const selectVal = document.getElementById('modal-assign-user').value;
  const [userName, userRole] = selectVal.split('|');
  const exceptions = getExceptions();
  const exc = exceptions.find(e => e.id === id);

  if (exc) {
    const oldOwner = exc.owner;
    exc.owner = userName;
    exc.assignedRole = userRole;
    if (exc.status === 'New' || exc.status === 'Open') exc.status = 'In Review';

    exc.timeline.push({
      id: `TL-${Date.now()}`,
      title: `Assigned to ${userName}`,
      stage: 'Review',
      status: 'completed',
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      documentRef: exc.invoiceNumber,
      description: `Ownership transferred from ${oldOwner} to ${userName} (${userRole}).`,
      performedBy: state.currentUser.name
    });

    saveExceptions(exceptions);
    logAudit('ASSIGN_OWNER', exc.invoiceNumber, oldOwner, `${userName} (${userRole})`, `Assigned by ${state.currentUser.name}`);
    showToast(`Assigned ${exc.invoiceNumber} to ${userName}`, 'success');
  }

  closeModal();
  renderMainContent();
}

function executePriority(id) {
  const newPriority = document.getElementById('modal-priority-select').value;
  const reason = document.getElementById('modal-priority-reason').value;
  const exceptions = getExceptions();
  const exc = exceptions.find(e => e.id === id);

  if (exc) {
    const oldP = exc.priority;
    exc.priority = newPriority;
    saveExceptions(exceptions);
    logAudit('CHANGE_PRIORITY', exc.invoiceNumber, oldP, newPriority, reason || 'Priority updated');
    showToast(`Priority updated to ${newPriority}`, 'success');
  }

  closeModal();
  renderMainContent();
}

function executeRequestApproval(id) {
  const approver = document.getElementById('modal-approver-select').value;
  const justification = document.getElementById('modal-approval-justification').value;
  const exceptions = getExceptions();
  const exc = exceptions.find(e => e.id === id);

  if (exc) {
    exc.status = 'Pending Approval';
    exc.pendingApprovalWith = approver;
    exc.approvalJustification = justification;

    exc.timeline.push({
      id: `TL-APPR-${Date.now()}`,
      title: `Approval Requested from ${approver}`,
      stage: 'Approval',
      status: 'warning',
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      documentRef: exc.invoiceNumber,
      description: `Tolerance override justification submitted: "${justification}"`,
      performedBy: state.currentUser.name
    });

    saveExceptions(exceptions);
    logAudit('REQUEST_APPROVAL', exc.invoiceNumber, 'In Review', `Pending Approval (${approver})`, justification);
    showToast(`Approval requested from ${approver}`, 'success');
  }

  closeModal();
  renderMainContent();
}

function executeApprove(id) {
  const comment = document.getElementById('modal-approve-comment').value;
  const exceptions = getExceptions();
  const exc = exceptions.find(e => e.id === id);

  if (exc) {
    exc.status = 'In Review';
    exc.pendingApprovalWith = undefined;

    exc.timeline.push({
      id: `TL-APP-OK-${Date.now()}`,
      title: `Approved by ${state.currentUser.name}`,
      stage: 'Approval',
      status: 'completed',
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      documentRef: exc.invoiceNumber,
      description: `Variance accepted. ${comment}`,
      performedBy: state.currentUser.name
    });

    saveExceptions(exceptions);
    logAudit('APPROVE_VARIANCE', exc.invoiceNumber, 'Pending Approval', 'Approved', comment);
    showToast(`Variance approved for ${exc.invoiceNumber}`, 'success');
  }

  closeModal();
  renderMainContent();
}

function executeReject(id) {
  const reason = document.getElementById('modal-reject-reason').value;
  const exceptions = getExceptions();
  const exc = exceptions.find(e => e.id === id);

  if (exc) {
    exc.status = 'Escalated';
    exc.pendingApprovalWith = undefined;

    exc.timeline.push({
      id: `TL-REJ-${Date.now()}`,
      title: `Rejected by ${state.currentUser.name}`,
      stage: 'Approval',
      status: 'error',
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      documentRef: exc.invoiceNumber,
      description: `Rejection note: "${reason}"`,
      performedBy: state.currentUser.name
    });

    saveExceptions(exceptions);
    logAudit('REJECT_VARIANCE', exc.invoiceNumber, 'Pending Approval', 'Escalated / Rejected', reason);
    showToast(`Invoice variance rejected and escalated`, 'error');
  }

  closeModal();
  renderMainContent();
}

function executeEscalate(id) {
  const target = document.getElementById('modal-escalate-target').value;
  const reason = document.getElementById('modal-escalate-reason').value;
  const exceptions = getExceptions();
  const exc = exceptions.find(e => e.id === id);

  if (exc) {
    exc.status = 'Escalated';
    exc.priority = 'P1';

    exc.timeline.push({
      id: `TL-ESC-${Date.now()}`,
      title: `Escalated to ${target}`,
      stage: 'Review',
      status: 'warning',
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      documentRef: exc.invoiceNumber,
      description: `Escalation note: "${reason}"`,
      performedBy: state.currentUser.name
    });

    saveExceptions(exceptions);
    logAudit('ESCALATE_EXCEPTION', exc.invoiceNumber, 'Open', `Escalated to ${target}`, reason);
    showToast(`Exception escalated to ${target}`, 'warning');
  }

  closeModal();
  renderMainContent();
}

function executeResolve(id) {
  const code = document.getElementById('modal-resolve-code').value;
  const note = document.getElementById('modal-resolve-note').value;
  const exceptions = getExceptions();
  const exc = exceptions.find(e => e.id === id);

  if (exc) {
    exc.status = 'Resolved';
    exc.resolutionDetails = {
      resolvedAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
      resolvedBy: state.currentUser.name,
      reasonCode: code,
      note
    };

    exc.timeline.push({
      id: `TL-RES-${Date.now()}`,
      title: `Resolved & Cleared for Payment`,
      stage: 'Resolution',
      status: 'completed',
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      documentRef: `FI-CLR-${Math.floor(100000 + Math.random() * 900000)}`,
      description: `Resolution code: ${code}. Payment block released. Note: "${note}"`,
      performedBy: state.currentUser.name
    });

    // Complete any related task
    const tasks = getTasks();
    tasks.forEach(t => {
      if (t.exceptionId === id || t.invoiceNumber === exc.invoiceNumber) t.status = 'Completed';
    });
    saveTasks(tasks);

    saveExceptions(exceptions);
    logAudit('RESOLVE_EXCEPTION', exc.invoiceNumber, 'Blocked', 'Resolved (Cleared)', `${code}: ${note}`);
    showToast(`Invoice ${exc.invoiceNumber} successfully resolved and cleared for payment!`, 'success');
  }

  closeModal();
  renderMainContent();
}

function executeReopen(id) {
  const reason = document.getElementById('modal-reopen-reason').value || 'Reopened for investigation';
  const exceptions = getExceptions();
  const exc = exceptions.find(e => e.id === id);

  if (exc) {
    exc.status = 'Open';
    exc.resolutionDetails = undefined;

    exc.timeline.push({
      id: `TL-REOP-${Date.now()}`,
      title: `Exception Reopened`,
      stage: 'Review',
      status: 'warning',
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      documentRef: exc.invoiceNumber,
      description: `Reopened reason: "${reason}"`,
      performedBy: state.currentUser.name
    });

    saveExceptions(exceptions);
    logAudit('REOPEN_EXCEPTION', exc.invoiceNumber, 'Resolved', 'Open', reason);
    showToast(`Exception reopened`, 'info');
  }

  closeModal();
  renderMainContent();
}

function executeModalComment(id) {
  const text = document.getElementById('modal-comment-text').value;
  if (!text) return;

  const exceptions = getExceptions();
  const exc = exceptions.find(e => e.id === id);
  if (exc) {
    exc.comments = exc.comments || [];
    exc.comments.push({
      id: `CMT-${Date.now()}`,
      author: state.currentUser.name,
      role: state.currentUser.role,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      text,
      isInternal: true
    });
    saveExceptions(exceptions);
    logAudit('ADD_COMMENT', exc.invoiceNumber, '-', 'Comment Added', text);
    showToast('Note added to exception history', 'success');
  }

  closeModal();
  renderMainContent();
}

function executeQuickComment(id) {
  const input = document.getElementById('quick-comment-input');
  if (!input || !input.value.trim()) return;

  const text = input.value.trim();
  const exceptions = getExceptions();
  const exc = exceptions.find(e => e.id === id);
  if (exc) {
    exc.comments = exc.comments || [];
    exc.comments.push({
      id: `CMT-${Date.now()}`,
      author: state.currentUser.name,
      role: state.currentUser.role,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      text,
      isInternal: true
    });
    saveExceptions(exceptions);
    logAudit('ADD_COMMENT', exc.invoiceNumber, '-', 'Comment Added', text);
    showToast('Note posted', 'success');
    input.value = '';
    renderMainContent();
  }
}

function executeCreateTask() {
  const title = document.getElementById('modal-task-title').value;
  const user = document.getElementById('modal-task-user').value;
  const due = document.getElementById('modal-task-due').value;

  if (!title) {
    alert('Please enter a task title');
    return;
  }

  const tasks = getTasks();
  const newTask = {
    id: `TSK-${Date.now()}`,
    taskTitle: title,
    exceptionId: state.selectedExceptionId || 'EXC-460025',
    invoiceNumber: 'INV-460025',
    supplierName: 'Greenford Utilities',
    priority: 'P1',
    dueDate: due,
    assignedTo: user,
    status: 'Pending',
    createdDate: new Date().toISOString().substring(0, 10)
  };

  tasks.unshift(newTask);
  saveTasks(tasks);
  logAudit('CREATE_TASK', newTask.invoiceNumber, '-', `Assigned to ${user}`, title);
  showToast(`Task assigned to ${user}`, 'success');

  closeModal();
  renderMainContent();
}

function executeRecommendation(id, type) {
  switch (type) {
    case 'Price Variance':
    case 'Approval Pending':
      openModal('requestApproval', id);
      break;
    case 'Duplicate Invoice':
      openModal('reject', id);
      break;
    case 'Missing Goods Receipt':
    case 'Quantity Variance':
      openModal('assign', id);
      break;
    default:
      openModal('resolve', id);
  }
}

function quickAddDemoException() {
  const randNum = Math.floor(460050 + Math.random() * 900);
  const exceptions = getExceptions();
  const newExc = {
    id: `EXC-${randNum}`,
    invoiceNumber: `INV-${randNum}`,
    invoiceDate: new Date().toISOString().substring(0, 10),
    supplierId: 'VEND-88029',
    supplierName: 'Greenford Utilities',
    supplierTaxId: 'GB992837411',
    poNumber: `PO-${randNum}`,
    companyCode: '1000',
    plant: '1107',
    storageLocation: 'SL14',
    costCentre: 'CC-2225',
    material: 'Servo Drive SD-480 Module',
    materialDescription: 'Automation Drive Spares Bay 14',
    amount: 38750.00,
    poAmount: 32000.00,
    currency: 'GBP',
    exceptionType: 'Price Variance',
    exceptionReason: 'Unit price billed exceeds PO rate (+21.1%). Automated R-Block applied.',
    risk: 'High',
    riskScore: 78,
    riskBreakdown: { financialScore: 26, varianceScore: 20, duplicateScore: 0, slaScore: 12, missingPoScore: 0, ageScore: 20, totalScore: 78, level: 'High' },
    priority: 'P1',
    status: 'Open',
    owner: 'Unassigned',
    assignedRole: 'AP Analyst',
    ageingDays: 1,
    slaStatus: 'On Track',
    slaDueDate: '2026-09-08',
    recommendedAction: 'Review invoice and PO pricing and request buyer approval.',
    poLineItems: [{ itemNo: '00010', material: 'MAT-99201', description: 'Servo Drive SD-480', poQty: 10, unit: 'EA', poUnitPrice: 3200.00, poNetTotal: 32000.00, grQty: 10, grTotal: 32000.00, costCentre: 'CC-2225', plant: '1107', storageLocation: 'SL14' }],
    invoiceLineItems: [{ itemNo: '00010', material: 'MAT-99201', description: 'Servo Drive SD-480', invQty: 10, unit: 'EA', invUnitPrice: 3875.00, invNetTotal: 38750.00, taxAmount: 7750.00, variancePercentage: 21.09 }],
    timeline: [
      { id: `TL-NEW-${Date.now()}`, title: 'Invoice Ingested via EDI', stage: 'Supplier Invoice', status: 'completed', timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16), documentRef: `INV-${randNum}`, description: 'Ingested into SAP buffer.' }
    ],
    comments: []
  };

  exceptions.unshift(newExc);
  saveExceptions(exceptions);
  logAudit('SAP_INGESTION', newExc.invoiceNumber, 'External', 'Status: Open (Blocked)', 'Simulated S/4HANA invoice ingestion.');
  showToast(`Simulated new SAP invoice ingestion: ${newExc.invoiceNumber} (£38,750)`, 'info');
  renderMainContent();
}

// ----------------------------------------------------
// INITIALIZATION
// ----------------------------------------------------
window.addEventListener('DOMContentLoaded', () => {
  // Load initial persona
  const storedUser = getStored(STORAGE_KEYS.CURRENT_USER, demoUsers[0]);
  state.currentUser = storedUser;

  // Set user profile in header
  const nameEl = document.getElementById('shell-user-name');
  const roleEl = document.getElementById('shell-user-role');
  const avatarEl = document.getElementById('shell-user-avatar');
  if (nameEl) nameEl.textContent = storedUser.name;
  if (roleEl) roleEl.textContent = storedUser.role;
  if (avatarEl) avatarEl.textContent = storedUser.avatar;

  // Set initial navigation
  navigateTo('dashboard');
});
