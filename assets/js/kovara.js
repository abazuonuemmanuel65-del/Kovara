/* ==========================================================================
   Kovara — front-end interactions & dashboard demo
   --------------------------------------------------------------------------
   This file powers the marketing site and an in-browser product demo.
   There is NO backend, OAuth, payment, or real device integration here:
   every "connection", scan, lock, alert and sign-up is simulated locally.
   ========================================================================== */

(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     Small helpers
     ------------------------------------------------------------------------ */

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const delay = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

  const esc = (value) =>
    String(value ?? '').replace(/[&<>"']/g, (char) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[char]);

  const icon = (name, className = 'h-4 w-4') => {
    const ref = name.startsWith('i-') ? name : `i-${name}`;
    return `<svg class="icon ${className}" aria-hidden="true"><use href="#${ref}"/></svg>`;
  };

  const spinner = (className = 'h-4 w-4') =>
    `<svg class="icon ${className} spin" aria-hidden="true"><use href="#i-refresh"/></svg>`;

  const prefersReducedMotion = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const isVisible = (el) => {
    if (!el || !(el instanceof Element)) return false;
    if (el.closest('[hidden]')) return false;
    const style = window.getComputedStyle(el);
    if (style.visibility === 'hidden' || style.display === 'none') return false;
    return el.getClientRects().length > 0;
  };

  const getFocusable = (root) =>
    $$(
      'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      root
    ).filter(isVisible);

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  /* ------------------------------------------------------------------------
     Static content registries
     ------------------------------------------------------------------------ */

  const PLANS = {
    starter: {
      name: 'Starter',
      badge: 'Starter · Free Forever',
      title: 'Create your free Kovara account',
      subtitle: 'One master login. Every account and device protected from one calm dashboard.',
      priceSuffix: '',
      prices: {
        NGN: { price: 'Free Forever', altPrice: '₦0 / $0 · no card required' },
        USD: { price: 'Free Forever', altPrice: '$0 / ₦0 · no card required' }
      },
      note: 'Free forever. No credit card required.',
      features: [
        'Up to 3 connected accounts & 1 device',
        'Instant dark-web & breach alerts',
        'Weekly security health report'
      ],
      cta: 'Create My Free Account',
      successTitle: 'Your Kovara vault is ready.',
      successCopy: 'Your master account is set up. Next, connect your first account to start monitoring.',
      welcome: 'Welcome to Kovara, {name}. Your free Starter plan is active.'
    },
    pro: {
      name: 'Kovara Pro',
      badge: 'Kovara Pro · 14-day free trial',
      title: 'Start your Kovara Pro trial',
      subtitle: 'Complete, real-time protection for your accounts and devices. Free for 14 days.',
      prices: {
        NGN: { price: '₦3,500', altPrice: 'or $3.50/mo' },
        USD: { price: '$3.50', altPrice: 'or ₦3,500/mo' }
      },
      priceSuffix: '/month',
      note: '14-day free trial. No charge today — cancel anytime.',
      features: [
        'Unlimited accounts & up to 5 devices',
        'Real-time anti-phishing & malicious link blocker',
        'Instant SMS, WhatsApp & email hijack alerts',
        'Priority emergency recovery'
      ],
      cta: 'Start 14-Day Free Trial',
      successTitle: 'Your Kovara Pro trial is active.',
      successCopy: 'You have 14 days of complete protection, free. Next, connect your accounts to see your live Safety Score.',
      welcome: 'Your 14-day Pro trial is active. Welcome, {name}.'
    },
    family: {
      name: 'Kovara Family / Team',
      badge: 'Family / Team · ₦9,500/month',
      badges: {
        NGN: 'Family / Team · ₦9,500/month',
        USD: 'Family / Team · $9.50/month'
      },
      title: 'Protect your family or team',
      subtitle: 'One shared shield for up to 5 members and 20 devices, managed from a central dashboard.',
      prices: {
        NGN: { price: '₦9,500', altPrice: 'or $9.50/mo' },
        USD: { price: '$9.50', altPrice: 'or ₦9,500/mo' }
      },
      priceSuffix: '/month',
      note: 'Up to 5 members & 20 devices. Billed monthly after your workspace is set up.',
      features: [
        'Up to 5 members & 20 devices',
        'Shared family scam alerts',
        'Central admin dashboard'
      ],
      cta: 'Protect Your Team',
      successTitle: 'Your Family & Team workspace is ready.',
      successCopy: 'Your shared workspace is set up with room for 5 members and 20 devices. Next, open the dashboard to invite your team.',
      welcome: 'Your Family & Team workspace is ready. Welcome, {name}.'
    }
  };

  const CURRENCY_INFO = {
    NGN: {
      label: 'Nigerian Naira (NGN)',
      note: 'Prices shown in Nigerian Naira (₦). USD equivalent shown on each plan.'
    },
    USD: {
      label: 'US Dollar (USD)',
      note: 'Prices shown in US Dollars ($). Nigerian Naira (₦) equivalent shown on each plan.'
    }
  };

  let displayCurrency = 'NGN';

  const PROVIDER_META = {
    gmail: {
      label: 'Gmail',
      tile: 'bg-rose-50 text-rose-500',
      icon: '<svg class="h-4 w-5" viewBox="0 0 32 24" aria-hidden="true"><path fill="#4285F4" d="M2 22h5V11L0 6v13.8C0 21.3.9 22 2 22Z"/><path fill="#34A853" d="M25 22h5c1.1 0 2-.7 2-2.2V6l-7 5v11Z"/><path fill="#EA4335" d="M0 6.1V6C0 3.7 2.6 2.4 4.4 4L7 6.1l9 6.8 9-6.8 2.6-2.1C29.4 2.4 32 3.7 32 6v.1l-7 5.2-9 6.7-9-6.7L0 6.1Z"/></svg>'
    },
    outlook: {
      label: 'Outlook',
      tile: 'bg-sky-50 text-sky-600',
      icon: '<svg class="icon h-5 w-5" aria-hidden="true"><use href="#i-mail"/></svg>'
    },
    instagram: {
      label: 'Instagram',
      tile: 'bg-gradient-to-br from-fuchsia-500 via-rose-500 to-amber-400 text-white',
      icon: '<svg class="icon-fill h-5 w-5" aria-hidden="true"><use href="#i-social-instagram"/></svg>'
    },
    x: {
      label: 'X / Twitter',
      tile: 'bg-midnight text-white',
      icon: '<svg class="icon-fill h-4 w-4" aria-hidden="true"><use href="#i-social-x"/></svg>'
    },
    facebook: {
      label: 'Facebook',
      tile: 'bg-[#0866FF] text-white',
      icon: '<svg class="icon-fill h-5 w-5" aria-hidden="true"><use href="#i-social-facebook"/></svg>'
    },
    linkedin: {
      label: 'LinkedIn',
      tile: 'bg-[#0A66C2] text-white',
      icon: '<svg class="icon-fill h-4 w-4" aria-hidden="true"><use href="#i-social-linkedin"/></svg>'
    },
    apple: {
      label: 'Apple ID',
      tile: 'bg-slate-900 text-white',
      icon: '<svg class="h-5 w-4 fill-current" viewBox="0 0 384 512" aria-hidden="true"><path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-36.8-2.8-77 21.4-91.7 21.4-15.6 0-50.1-20.4-78.1-20.4C61.6 140.6 4 184.4 4 274.1c0 40.3 14.8 82 34.4 117.3 17.6 31.2 43.2 66.6 74 65.4 29.9-1.2 41.2-19.3 77.3-19.3s46.4 19.3 78.1 18.7c32.1-.6 58.5-31.8 75.3-63.1 16.2-30.2 22.9-60.2 23.6-61.7-39.8-18.8-48-69.2-48-62.7ZM262.8 100.5c16.8-20.4 27.6-48.7 24.6-77.2-24 1-53.1 16-70.3 36.4-15.1 17.4-28.3 45.8-24.8 72.9 26.8 2.1 54.1-12.4 70.5-32.1Z"/></svg>'
    },
    email: {
      label: 'Email monitor',
      tile: 'bg-cyan-electric/10 text-cyan-700',
      icon: '<svg class="icon h-5 w-5" aria-hidden="true"><use href="#i-mail"/></svg>'
    }
  };

  const FEED_TONES = {
    red: 'bg-rose-50 text-coral-red',
    green: 'bg-emerald-50 text-emerald-700',
    cyan: 'bg-cyan-50 text-cyan-700',
    amber: 'bg-amber-50 text-amber-700'
  };

  const BADGE_CLASSES = {
    protected: 'badge badge-green',
    clean: 'badge badge-green',
    risk: 'badge badge-red',
    locked: 'badge badge-slate'
  };

  const LEGAL_DOCS = {
    privacy: { title: 'Privacy Policy' },
    terms: { title: 'Terms of Service' },
    security: { title: 'Security & Encryption' },
    ndpa: { title: 'NDPA Compliance' }
  };

  /* ------------------------------------------------------------------------
     Demo state — starts from the exact sample data in the product brief
     ------------------------------------------------------------------------ */

  const state = {
    user: { name: 'Ada Okafor', email: 'ada.okafor@example.com' },
    workspace: 'personal',
    plan: 'pro',
    accounts: [
      {
        id: 'gmail',
        provider: 'gmail',
        name: 'Gmail',
        handle: 'user@gmail.com',
        status: 'protected',
        statusLabel: 'Protected',
        detail: 'Last Login: Lagos, NG (2 mins ago)',
        action: 'manage'
      },
      {
        id: 'instagram',
        provider: 'instagram',
        name: 'Instagram',
        handle: '@username',
        status: 'risk',
        statusLabel: 'Action Needed',
        detail: 'Alert: 2FA not detected',
        action: 'secure'
      },
      {
        id: 'x',
        provider: 'x',
        name: 'X / Twitter',
        handle: '@username',
        status: 'protected',
        statusLabel: 'Protected',
        detail: 'Active Sessions: 2 devices',
        action: 'manage'
      }
    ],
    devices: [
      {
        id: 'iphone-15-pro',
        name: 'iPhone 15 Pro',
        os: 'iOS 19',
        detail: 'Last Scan: Today, 10:15 AM',
        status: 'clean',
        statusLabel: 'Clean',
        action: 'scan',
        scanning: false,
        icon: 'phone'
      },
      {
        id: 'windows-11-laptop',
        name: 'Windows 11 Laptop',
        os: '',
        detail: 'Web Shield: Active',
        status: 'protected',
        statusLabel: 'Protected',
        action: 'lock',
        scanning: false,
        icon: 'laptop'
      }
    ],
    feed: [
      {
        id: 'feed-1',
        time: '10:42 AM',
        text: 'Blocked suspicious phishing link disguised as a bank alert.',
        icon: 'shield-x',
        tone: 'red'
      },
      {
        id: 'feed-2',
        time: 'Yesterday',
        text: 'Dark web scan completed: 0 new password leaks found.',
        icon: 'radar',
        tone: 'green'
      }
    ],
    notifications: [
      {
        id: 'notif-instagram',
        title: 'Instagram needs attention',
        body: '2FA is not detected on @username. Secure it now.',
        time: '8 mins ago',
        read: false,
        icon: 'alert-triangle',
        tone: 'amber',
        action: 'risks'
      },
      {
        id: 'notif-alerts',
        title: 'Turn on instant alerts',
        body: 'Enable WhatsApp & SMS alerts for hijack warnings.',
        time: '1 hr ago',
        read: false,
        icon: 'chat',
        tone: 'cyan',
        action: 'risks'
      },
      {
        id: 'notif-phishing',
        title: 'Phishing link blocked',
        body: 'A fake bank alert link was stopped before you tapped it.',
        time: '10:42 AM',
        read: false,
        icon: 'shield-x',
        tone: 'red',
        action: 'none'
      }
    ],
    risks: {
      instagram2fa: false,
      alertChannels: false
    },
    counters: {
      account: 0,
      device: 0,
      feed: 2
    }
  };

  /* ------------------------------------------------------------------------
     Cached elements
     ------------------------------------------------------------------------ */

  const landingView = $('#landing-view');
  const dashboardView = $('#dashboard-view');
  const siteHeader = $('#site-header');
  const mobileMenu = $('#mobile-menu');
  const mobileMenuToggle = $('#mobile-menu-toggle');
  const accountsGrid = $('#accounts-grid');
  const devicesList = $('#devices-list');
  const activityFeed = $('#activity-feed');
  const toastStack = $('#toast-stack');
  const signupModal = $('#signup-modal');
  const signupForm = $('#signup-form');
  const signupSuccess = $('#signup-success');
  const risksModal = $('#risks-modal');
  const risksContent = $('#risks-content');
  const accountModal = $('#account-modal');
  const connectModal = $('#connect-modal');
  const confirmModal = $('#confirm-modal');
  const legalModal = $('#legal-modal');
  const confirmActionBtn = $('#confirm-action');

  const reducedMotion = prefersReducedMotion();

  /* ------------------------------------------------------------------------
     Derived state helpers
     ------------------------------------------------------------------------ */

  const RISK_KEYS = ['instagram2fa', 'alertChannels'];

  const getRemainingRisks = () => RISK_KEYS.filter((key) => !state.risks[key]);
  const isRiskFixed = (key) => Boolean(state.risks[key]);

  const getScore = () =>
    92 + (state.risks.instagram2fa ? 4 : 0) + (state.risks.alertChannels ? 4 : 0);

  const getScoreColor = (score) => {
    if (score >= 80) return '#10B981';
    if (score >= 50) return '#F59E0B';
    return '#EF4444';
  };

  const getRiskLabel = (remaining) => {
    if (remaining <= 0) return 'All Risks Fixed';
    if (remaining === 1) return 'Fix 1 Security Risk';
    return 'Fix 2 Security Risks';
  };

  const getInitials = (name) => {
    const parts = String(name || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (!parts.length) return 'K';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const getFirstName = (name) => {
    const first = String(name || '').trim().split(/\s+/)[0];
    return first || 'there';
  };

  const nextId = (kind) => {
    state.counters[kind] = (state.counters[kind] || 0) + 1;
    return `${kind}-${state.counters[kind]}`;
  };

  /* ------------------------------------------------------------------------
     Shared bindings (hero preview, showcase window & real dashboard)
     ------------------------------------------------------------------------ */

  function updateBindings() {
    const score = getScore();
    const remaining = getRemainingRisks().length;
    const protectedAccounts = state.accounts.filter((account) => account.status !== 'risk').length;
    const protectedDevices = state.devices.filter((device) => device.status !== 'risk').length;

    $$('[data-bind="score"]').forEach((el) => {
      el.textContent = `${score}%`;
    });

    $$('[data-ring-progress]').forEach((ring) => {
      ring.style.strokeDashoffset = String(100 - score);
      ring.style.stroke = getScoreColor(score);
    });

    $$('[data-bind="risk-label"]').forEach((el) => {
      el.textContent = getRiskLabel(remaining);
    });

    $$('[data-risk-cta]').forEach((cta) => {
      cta.classList.toggle('is-clear', remaining === 0);
    });

    $$('[data-bind="accounts-protected"]').forEach((el) => {
      el.textContent = `${protectedAccounts} of ${state.accounts.length}`;
    });

    $$('[data-bind="devices-protected"]').forEach((el) => {
      el.textContent = `${protectedDevices} of ${state.devices.length}`;
    });

    const subtext = $('#safety-subtext');
    if (subtext) {
      if (remaining === 2) {
        subtext.textContent = "You're in good shape. Fix 2 remaining risks to reach 100%.";
      } else if (remaining === 1) {
        subtext.textContent = "Almost there. Fix 1 remaining risk to reach 100%.";
      } else {
        subtext.textContent = "You're fully protected. Kovara is watching everything for you.";
      }
      subtext.classList.toggle('text-emerald-300', remaining === 0);
      subtext.classList.toggle('text-slate-400', remaining > 0);
    }
  }

  /* ------------------------------------------------------------------------
     Toasts
     ------------------------------------------------------------------------ */

  const TOAST_TONES = {
    success: { tile: 'bg-emerald-mint/15 text-emerald-300', icon: 'check' },
    info: { tile: 'bg-cyan-electric/15 text-cyan-300', icon: 'info' },
    warning: { tile: 'bg-amber-gold/15 text-amber-300', icon: 'alert-triangle' }
  };

  function showToast(message, tone = 'success') {
    if (!toastStack) return;
    const meta = TOAST_TONES[tone] || TOAST_TONES.success;

    while (toastStack.children.length >= 3) {
      toastStack.firstElementChild.remove();
    }

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.setAttribute('role', 'status');
    toast.innerHTML = `
      <span class="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${meta.tile}">
        ${icon(meta.icon, 'h-4 w-4')}
      </span>
      <p class="min-w-0 flex-1 text-[13px] font-medium leading-5 text-slate-100">${esc(message)}</p>
      <button type="button" class="toast-dismiss -mr-1 -mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-white/10 hover:text-white" aria-label="Dismiss notification">
        ${icon('close', 'h-3.5 w-3.5')}
      </button>`;

    let removed = false;
    let timer = 0;
    const dismiss = () => {
      if (removed) return;
      removed = true;
      window.clearTimeout(timer);
      toast.classList.add('is-leaving');
      window.setTimeout(() => toast.remove(), 240);
    };

    $('.toast-dismiss', toast).addEventListener('click', dismiss);
    toastStack.appendChild(toast);
    timer = window.setTimeout(dismiss, 4800);
  }

  /* ------------------------------------------------------------------------
     Activity feed
     ------------------------------------------------------------------------ */

  function renderFeed() {
    if (!activityFeed) return;
    const visibleFeed = state.feed.slice(0, 12);

    activityFeed.innerHTML = visibleFeed
      .map((entry) => {
        const tone = FEED_TONES[entry.tone] || FEED_TONES.cyan;
        return `
          <li class="relative flex items-start gap-4 pb-5 last:pb-0">
            <span class="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ring-4 ring-white ${tone}">
              ${icon(entry.icon, 'h-4 w-4')}
            </span>
            <p class="min-w-0 flex-1 pt-1.5 text-[13px] leading-6 text-slate-600">
              <span class="font-bold text-slate-500">${esc(entry.time)}</span>
              <span class="mx-0.5 text-slate-300" aria-hidden="true">—</span>
              ${esc(entry.text)}
            </p>
          </li>`;
      })
      .join('');
  }

  function addFeed(text, { time = 'Just now', tone = 'cyan', iconName = 'activity' } = {}) {
    state.feed.unshift({
      id: nextId('feed'),
      time,
      text,
      tone,
      icon: iconName
    });
    if (state.feed.length > 14) state.feed.length = 14;
  }

  /* ------------------------------------------------------------------------
     Notifications dropdown
     ------------------------------------------------------------------------ */

  function renderNotifications() {
    const list = $('#notifications-list');
    const badge = $('#notif-badge');
    const markAll = $('#mark-all-read');
    if (!list || !badge) return;

    const unread = state.notifications.filter((item) => !item.read).length;

    list.innerHTML = state.notifications
      .map((item) => {
        const tone = FEED_TONES[item.tone] || FEED_TONES.cyan;
        return `
          <button type="button"
            class="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition ${item.read ? 'hover:bg-cloud' : 'bg-cyan-50/60 hover:bg-cyan-50'}"
            role="menuitem"
            data-notification="${esc(item.id)}">
            <span class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${tone}">
              ${icon(item.icon, 'h-4 w-4')}
            </span>
            <span class="min-w-0 flex-1">
              <span class="flex items-start gap-2">
                <span class="min-w-0 flex-1 text-[13px] font-bold leading-5 text-midnight">${esc(item.title)}</span>
                ${item.read ? '' : '<span class="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-coral-red" aria-label="Unread"></span>'}
              </span>
              <span class="mt-0.5 block text-xs leading-5 text-slate-500">${esc(item.body)}</span>
              <span class="mt-1 block text-[10px] font-semibold text-slate-400">${esc(item.time)}</span>
            </span>
          </button>`;
      })
      .join('');

    if (unread > 0) {
      badge.textContent = unread > 9 ? '9+' : String(unread);
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }

    if (markAll) {
      markAll.disabled = unread === 0;
      markAll.classList.toggle('opacity-40', unread === 0);
    }
  }

  function markNotificationRead(id) {
    const item = state.notifications.find((notification) => notification.id === id);
    if (!item || item.read) return false;
    item.read = true;
    return true;
  }

  function markAllNotificationsRead() {
    let changed = false;
    state.notifications.forEach((item) => {
      if (!item.read) {
        item.read = true;
        changed = true;
      }
    });
    if (changed) {
      renderNotifications();
      showToast('All notifications marked as read.', 'info');
    }
  }

  /* ------------------------------------------------------------------------
     Modal system (focus trap, inert background, focus restore)
     ------------------------------------------------------------------------ */

  let activeModal = null;
  let modalTrigger = null;
  let dashboardHistoryEntry = false;
  let landingScrollY = 0;

  const setBackgroundInert = (inert) => {
    [landingView, dashboardView].forEach((view) => {
      if (view) view.inert = inert;
    });
  };

  function getFallbackFocus() {
    if (dashboardView && !dashboardView.classList.contains('hidden')) {
      return (
        $('[data-dropdown="profile"] [data-dropdown-trigger]') ||
        $('#refresh-dashboard') ||
        dashboardView
      );
    }
    const main = $('#main-content');
    if (main) main.setAttribute('tabindex', '-1');
    return main || $('#site-header a');
  }

  function openModal(modal, { initialFocus = null } = {}) {
    if (!modal) return;
    if (activeModal) closeModal(activeModal, { restoreFocus: false });

    const current = document.activeElement;
    modalTrigger =
      current instanceof HTMLElement && current !== document.body ? current : null;

    activeModal = modal;
    modal.hidden = false;
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    setBackgroundInert(true);

    const dialog = $('[role="dialog"], [role="alertdialog"]', modal);
    if (dialog && !dialog.hasAttribute('tabindex')) dialog.setAttribute('tabindex', '-1');

    const scroller = $('.modal-scroll', modal);
    if (scroller) scroller.scrollTop = 0;

    window.requestAnimationFrame(() => {
      if (activeModal !== modal) return;
      let target = initialFocus ? $(initialFocus, modal) : $('[data-autofocus]', modal);
      if (!isVisible(target)) {
        target = getFocusable(modal)[0];
      }
      if (!isVisible(target)) target = dialog;
      if (target) target.focus({ preventScroll: true });
    });
  }

  function closeModal(modal, { restoreFocus = true } = {}) {
    if (!modal) return;
    const wasActive = activeModal === modal;

    modal.hidden = true;
    modal.setAttribute('aria-hidden', 'true');

    if (modal === signupModal) signupSeq += 1;
    if (modal === connectModal) {
      connectSeq += 1;
      resetConnectUi();
    }
    if (modal === confirmModal) {
      confirmSeq += 1;
      confirmBusy = false;
      if (confirmActionBtn) confirmActionBtn.disabled = false;
    }

    if (wasActive) {
      activeModal = null;
      document.body.classList.remove('modal-open');
      setBackgroundInert(false);

      const trigger = modalTrigger;
      modalTrigger = null;

      if (restoreFocus) {
        const canRestore =
          trigger instanceof HTMLElement &&
          document.contains(trigger) &&
          isVisible(trigger);
        const fallback = canRestore ? trigger : getFallbackFocus();
        window.requestAnimationFrame(() => {
          if (activeModal) return;
          if (fallback && document.contains(fallback) && isVisible(fallback)) {
            fallback.focus({ preventScroll: true });
          }
        });
      }
    }
  }

  function trapModalFocus(event) {
    if (!activeModal || event.key !== 'Tab') return;
    const focusable = getFocusable(activeModal);
    if (!focusable.length) {
      event.preventDefault();
      const dialog = $('[role="dialog"], [role="alertdialog"]', activeModal);
      if (dialog) dialog.focus({ preventScroll: true });
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const current = document.activeElement;

    if (!focusable.includes(current)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
      return;
    }
    if (event.shiftKey && current === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && current === last) {
      event.preventDefault();
      first.focus();
    }
  }

  /* ------------------------------------------------------------------------
     Sign-up flow (simulated — nothing leaves the browser)
     ------------------------------------------------------------------------ */

  let signupSeq = 0;
  let signupPlan = 'starter';
  let pendingWelcomeMessage = null;

  function renderSignupSummary(plan) {
    const summary = $('#signup-plan-summary');
    if (!summary) return;
    const priceInfo = (plan.prices && plan.prices[displayCurrency]) || { price: '', altPrice: '' };
    const suffix = plan.priceSuffix
      ? `<span class="font-sans text-[11px] font-medium text-slate-500">${esc(plan.priceSuffix)}</span>`
      : '';
    const alt = priceInfo.altPrice
      ? `<p class="mt-0.5 text-[11px] text-slate-500">${esc(priceInfo.altPrice)}</p>`
      : '';

    summary.innerHTML = `
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-cyan-700">Selected plan</p>
          <p class="mt-1 font-display text-[1.05rem] font-semibold leading-tight tracking-[-0.02em] text-midnight">${esc(plan.name)}</p>
        </div>
        <div class="shrink-0 text-right">
          <p class="font-display text-[1.05rem] font-semibold leading-tight tracking-[-0.02em] text-midnight">${esc(priceInfo.price)}${suffix}</p>
          ${alt}
        </div>
      </div>
      <ul class="mt-3 grid gap-1.5 text-xs leading-5 text-slate-600">
        ${plan.features
          .map(
            (feature) => `
              <li class="flex items-start gap-2">
                <span class="mt-1 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-emerald-mint/15 text-emerald-700">${icon('check', 'h-2.5 w-2.5')}</span>
                <span>${esc(feature)}</span>
              </li>`
          )
          .join('')}
      </ul>
      <p class="mt-3 border-t border-slate-200/80 pt-2.5 text-[11px] font-medium leading-5 text-slate-500">${esc(plan.note)}</p>`;
  }

  function openSignup(planKey = 'starter') {
    signupPlan = PLANS[planKey] ? planKey : 'starter';
    signupSeq += 1;
    pendingWelcomeMessage = null;

    const plan = PLANS[signupPlan];
    const badge = $('#signup-plan-badge');
    const title = $('#signup-title');
    const subtitle = $('#signup-subtitle');
    const nameInput = $('#signup-name');
    const emailInput = $('#signup-email');
    const submit = $('#signup-submit');
    const error = $('#signup-error');

    closeMobileMenu();
    closeAllDropdowns();

    const badgeText = plan.badges ? plan.badges[displayCurrency] || plan.badge : plan.badge;
    if (badge) badge.innerHTML = `${icon('shield-check', 'h-3.5 w-3.5')}<span>${esc(badgeText)}</span>`;
    if (title) title.textContent = plan.title;
    if (subtitle) subtitle.textContent = plan.subtitle;

    renderSignupSummary(plan);

    signupForm.reset();
    $('#signup-passkey').checked = true;
    signupForm.classList.remove('hidden');
    signupSuccess.classList.add('hidden');
    error.textContent = '';
    error.classList.add('hidden');
    [nameInput, emailInput].forEach((input) => input.removeAttribute('aria-invalid'));

    submit.disabled = false;
    submit.removeAttribute('aria-busy');
    submit.innerHTML = `${esc(plan.cta)} ${icon('arrow-right', 'h-4 w-4')}`;

    openModal(signupModal, { initialFocus: '#signup-name' });
  }

  function showSignupError(message, field) {
    const error = $('#signup-error');
    error.textContent = message;
    error.classList.remove('hidden');
    [$('#signup-name'), $('#signup-email')].forEach((input) => input.removeAttribute('aria-invalid'));
    if (field) {
      field.setAttribute('aria-invalid', 'true');
      field.focus();
    }
  }

  /* ------------------------------------------------------------------------
     Confirmation dialog
     ------------------------------------------------------------------------ */

  let confirmAction = null;
  let confirmSeq = 0;
  let confirmBusy = false;

  function openConfirm({ title, body, actionLabel, loadingLabel = 'Working…', onConfirm }) {
    confirmSeq += 1;
    confirmBusy = false;
    confirmAction = { actionLabel, loadingLabel, onConfirm };

    $('#confirm-title').textContent = title;
    $('#confirm-body').textContent = body;
    confirmActionBtn.disabled = false;
    confirmActionBtn.textContent = actionLabel;

    openModal(confirmModal, {
      initialFocus: '#confirm-modal .modal-dialog [data-modal-close]'
    });
  }

  /* ------------------------------------------------------------------------
     Legal / trust center
     ------------------------------------------------------------------------ */

  function renderLegalDoc(key) {
    const doc = LEGAL_DOCS[key];
    const template = document.getElementById(`legal-${key}`);
    const title = $('#legal-title');
    const body = $('#legal-body');
    if (!doc || !template || !title || !body) return false;

    title.textContent = doc.title;
    body.innerHTML = '';
    body.appendChild(template.content.cloneNode(true));

    const scroller = $('.modal-scroll', legalModal);
    if (scroller) scroller.scrollTop = 0;
    return true;
  }

  function openLegal(key) {
    if (!renderLegalDoc(key)) return;
    closeAllDropdowns();
    closeMobileMenu();
    openModal(legalModal);
  }

  function switchLegalDoc(key) {
    if (!LEGAL_DOCS[key]) return;
    renderLegalDoc(key);
    const closeBtn = $('.modal-close', legalModal);
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }

  /* ------------------------------------------------------------------------
     Security checklist modal
     ------------------------------------------------------------------------ */

  function renderRisksModal({ moveFocus = false } = {}) {
    const subtitle = $('#risks-subtitle');
    const remaining = getRemainingRisks();

    if (subtitle) {
      if (remaining.length === 2) {
        subtitle.textContent = 'Two quick fixes stand between you and a perfect 100% score.';
      } else if (remaining.length === 1) {
        subtitle.textContent = "One quick fix left — you're almost at 100%.";
      } else {
        subtitle.textContent = "You're fully protected. Every recommended check is complete.";
      }
    }

    const rows = [
      {
        key: 'instagram2fa',
        fixed: isRiskFixed('instagram2fa'),
        tile: 'bg-gradient-to-br from-fuchsia-500 via-rose-500 to-amber-400 text-white',
        iconHtml: '<svg class="icon-fill h-5 w-5" aria-hidden="true"><use href="#i-social-instagram"/></svg>',
        title: 'Turn on 2FA for Instagram',
        desc: 'Alert: 2FA is not detected on @username. Add an authenticator app or passkey to block account hijacks.',
        buttonLabel: 'Secure Now',
        helper: 'Takes about 1 minute',
        doneHelper: 'Instagram now shows as Protected in your dashboard.'
      },
      {
        key: 'alertChannels',
        fixed: isRiskFixed('alertChannels'),
        tile: 'bg-cyan-electric/10 text-cyan-700',
        iconHtml: icon('chat', 'h-5 w-5'),
        title: 'Turn on instant WhatsApp & SMS alerts',
        desc: 'Get hijack warnings by WhatsApp and SMS as well as email — so you know the moment something is wrong, even offline from your inbox.',
        buttonLabel: 'Enable Alerts',
        helper: 'Recommended for every account',
        doneHelper: 'WhatsApp and SMS alerts are now active.'
      }
    ];

    const rowsHtml = rows
      .map((row) => {
        const action = row.fixed
          ? `<span class="btn btn-sm cursor-default border border-emerald-mint/25 bg-emerald-mint/10 text-emerald-700">${icon('check', 'h-3.5 w-3.5')} Completed</span>`
          : `<button type="button" class="btn btn-dark btn-sm w-full sm:w-auto" data-risk-fix="${row.key}">${esc(row.buttonLabel)} ${icon('arrow-right', 'h-3.5 w-3.5')}</button>`;

        return `
          <div class="risk-row ${row.fixed ? 'is-fixed' : ''}" data-risk-row="${row.key}">
            <div class="flex items-start gap-3.5 sm:gap-4">
              <span class="provider-tile ${row.tile}">${row.iconHtml}</span>
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-2">
                  <h3 class="font-display text-[1.02rem] font-semibold leading-snug tracking-[-0.01em] text-midnight">${esc(row.title)}</h3>
                  <span class="badge ${row.fixed ? 'badge-green' : 'badge-amber'}">${row.fixed ? 'Fixed' : 'Open'}</span>
                </div>
                <p class="mt-1.5 text-[13px] leading-6 text-slate-500">${esc(row.desc)}</p>
                <div class="mt-3.5 flex flex-col gap-2 sm:flex-row sm:items-center">
                  ${action}
                  <span class="text-[11px] font-medium leading-5 text-slate-400">${esc(row.fixed ? row.doneHelper : row.helper)}</span>
                </div>
              </div>
            </div>
          </div>`;
      })
      .join('');

    const completeHtml =
      remaining.length === 0
        ? `
          <div class="flex flex-col items-center rounded-2xl border border-emerald-mint/25 bg-emerald-50/70 px-4 py-5 text-center">
            <span class="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-mint/15 text-emerald-700">${icon('shield-check', 'h-6 w-6')}</span>
            <p class="mt-3 font-display text-lg font-semibold tracking-[-0.02em] text-midnight">Your digital life is 100% protected.</p>
            <p class="mt-1 max-w-[24rem] text-xs leading-5 text-slate-500">Both risks are closed and your Safety Score is perfect. Kovara will keep watching quietly in the background.</p>
            <button type="button" class="btn btn-primary btn-sm mt-4" data-modal-close>
              Back to dashboard
              ${icon('check', 'h-3.5 w-3.5')}
            </button>
          </div>`
        : '';

    risksContent.innerHTML = `
      ${rowsHtml}
      ${completeHtml}
      <p class="flex items-start gap-2.5 px-1 pt-1 text-[11px] leading-5 text-slate-400">
        ${icon('info', 'mt-0.5 h-3.5 w-3.5 shrink-0')}
        <span>Fixes in this prototype are simulated. Each completed step updates your demo Safety Score and dashboard instantly.</span>
      </p>`;

    if (moveFocus) {
      const target =
        $('[data-risk-fix]', risksContent) || $('[data-modal-close]', risksContent);
      if (target) target.focus({ preventScroll: true });
    }
  }

  function openRisksModal() {
    closeAllDropdowns();
    renderRisksModal();
    const remaining = getRemainingRisks();
    openModal(risksModal, {
      initialFocus:
        remaining.length > 0
          ? '#risks-content [data-risk-fix]'
          : '#risks-content [data-modal-close]'
    });
  }

  function fixRisk(key) {
    if (!RISK_KEYS.includes(key) || state.risks[key]) return;

    if (key === 'instagram2fa') {
      state.risks.instagram2fa = true;
      const account = state.accounts.find((item) => item.id === 'instagram');
      if (account) {
        account.status = 'protected';
        account.statusLabel = 'Protected';
        account.detail = '2FA active · Authenticator app';
        account.action = 'manage';
      }
      markNotificationRead('notif-instagram');
      addFeed('Two-factor authentication enabled for Instagram.', {
        tone: 'green',
        iconName: 'shield-check'
      });
      showToast('Instagram secured. Two-factor authentication is now active.');
    }

    if (key === 'alertChannels') {
      state.risks.alertChannels = true;
      markNotificationRead('notif-alerts');
      addFeed('Instant WhatsApp & SMS hijack alerts enabled.', {
        tone: 'cyan',
        iconName: 'chat'
      });
      showToast('WhatsApp & SMS alerts enabled. You will be warned the moment a hijack is attempted.');
    }

    commitState();
    renderRisksModal({ moveFocus: true });
  }

  /* ------------------------------------------------------------------------
     Accounts
     ------------------------------------------------------------------------ */

  function getAccountChecks(account) {
    const monitoring = ['Connection', 'Encrypted read-only OAuth token'];
    if (account.id === 'gmail') {
      return [
        ['Two-factor authentication', 'Active'],
        ['Dark-web exposure', '0 new leaks found'],
        ['Last login', 'Lagos, NG · 2 mins ago'],
        monitoring
      ];
    }
    if (account.id === 'x') {
      return [
        ['Two-factor authentication', 'Active'],
        ['Active sessions', '2 devices'],
        ['Login alerts', 'On'],
        monitoring
      ];
    }
    if (account.id === 'instagram') {
      return account.status === 'risk'
        ? [
            ['Two-factor authentication', 'Not detected'],
            ['Recovery options', 'Needs review'],
            ['Login alerts', 'Email only'],
            monitoring
          ]
        : [
            ['Two-factor authentication', 'Active · Authenticator app'],
            ['Recovery options', 'Verified'],
            ['Login alerts', 'On'],
            monitoring
          ];
    }
    return [
      ['Two-factor authentication', 'Active'],
      ['Breach exposure', '0 new leaks found'],
      ['Last security check', 'Just now'],
      monitoring
    ];
  }

  function openAccountModal(accountId) {
    const account = state.accounts.find((item) => item.id === accountId);
    if (!account) return;

    const meta = PROVIDER_META[account.provider] || PROVIDER_META.email;
    const badgeClass = BADGE_CLASSES[account.status] || BADGE_CLASSES.protected;

    $('#account-modal-title').textContent = account.name;
    $('#account-modal-body').innerHTML = `
      <div class="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-cloud p-3.5">
        <span class="provider-tile ${meta.tile}">${meta.icon}</span>
        <div class="min-w-0 flex-1">
          <p class="truncate text-sm font-bold text-midnight">${esc(account.handle)}</p>
          <p class="mt-0.5 text-xs text-slate-500">${esc(account.name)} &middot; encrypted read-only access</p>
        </div>
        <span class="${badgeClass}">${esc(account.statusLabel)}</span>
      </div>
      <dl class="mt-4 space-y-2">
        ${getAccountChecks(account)
          .map(
            ([label, value]) => `
              <div class="flex items-center justify-between gap-4 rounded-xl border border-slate-100 px-3.5 py-2.5">
                <dt class="text-xs text-slate-500">${esc(label)}</dt>
                <dd class="text-right text-xs font-bold text-midnight">${esc(value)}</dd>
              </div>`
          )
          .join('')}
      </dl>
      <p class="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-100 bg-emerald-50/60 px-3.5 py-3 text-xs leading-5 text-slate-600">
        ${icon('lock', 'mt-0.5 h-4 w-4 shrink-0 text-emerald-700')}
        <span>Kovara never views or stores your raw password. This demo card uses sample data and makes no network requests.</span>
      </p>
      <div class="mt-5 flex justify-end">
        <button type="button" class="btn btn-dark btn-md w-full sm:w-auto" data-modal-close>Close</button>
      </div>`;

    openModal(accountModal, {
      initialFocus: '#account-modal .modal-close'
    });
  }

  function renderAccounts() {
    if (!accountsGrid) return;
    const count = $('#accounts-count');
    if (count) count.textContent = `${state.accounts.length} connected`;

    accountsGrid.innerHTML = state.accounts
      .map((account) => {
        const meta = PROVIDER_META[account.provider] || PROVIDER_META.email;
        const badgeClass = BADGE_CLASSES[account.status] || BADGE_CLASSES.protected;
        const isRisk = account.status === 'risk';

        let detailIcon = 'shield-check';
        if (isRisk) detailIcon = 'alert-triangle';
        else if (account.detail.startsWith('Last Login')) detailIcon = 'clock';
        else if (account.detail.startsWith('Active Sessions')) detailIcon = 'link';

        const actionButton = isRisk
          ? `<button type="button" class="btn risk-cta btn-sm w-full sm:w-auto" data-account-action="secure" data-account-id="${esc(account.id)}">
               Secure Now
               ${icon('arrow-right', 'h-3.5 w-3.5')}
             </button>`
          : `<button type="button" class="btn btn-outline btn-sm w-full sm:w-auto" data-account-action="manage" data-account-id="${esc(account.id)}">
               Manage
               ${icon('arrow-right', 'h-3.5 w-3.5')}
             </button>`;

        return `
          <article class="dash-card ${isRisk ? 'is-risk' : ''} flex flex-col p-5" data-account-card="${esc(account.id)}">
            <div class="flex items-start justify-between gap-3">
              <span class="provider-tile ${meta.tile}">${meta.icon}</span>
              <span class="${badgeClass}">${esc(account.statusLabel)}</span>
            </div>
            <div class="mt-4">
              <h3 class="font-display text-[1.2rem] font-semibold leading-tight tracking-[-0.02em] text-midnight">${esc(account.name)}</h3>
              <p class="mt-1 truncate text-[13px] font-medium text-slate-500">${esc(account.handle)}</p>
            </div>
            <p class="mt-4 flex flex-1 items-start gap-2 text-xs leading-5 ${isRisk ? 'font-semibold text-amber-800' : 'text-slate-500'}">
              ${icon(detailIcon, 'mt-0.5 h-3.5 w-3.5 shrink-0')}
              <span>${esc(account.detail)}</span>
            </p>
            <div class="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-4 min-[380px]:flex-row min-[380px]:items-center min-[380px]:justify-between">
              <span class="text-[11px] font-semibold ${isRisk ? 'text-amber-700' : 'text-slate-400'}">${isRisk ? 'Needs your attention' : 'Monitored 24/7'}</span>
              ${actionButton}
            </div>
          </article>`;
      })
      .join('');
  }

  /* ------------------------------------------------------------------------
     Devices
     ------------------------------------------------------------------------ */

  function renderDevices() {
    if (!devicesList) return;
    const count = $('#devices-count');
    if (count) {
      count.textContent = state.devices.length === 1 ? '1 device' : `${state.devices.length} devices`;
    }

    devicesList.innerHTML = state.devices
      .map((device) => {
        const badgeClass = BADGE_CLASSES[device.status] || BADGE_CLASSES.protected;
        const isPhone = device.icon === 'phone';
        const isLocked = device.action === 'locked';

        const tileClass = isLocked
          ? 'bg-slate-100 text-slate-500'
          : isPhone
            ? 'bg-cyan-electric/10 text-cyan-700'
            : 'bg-emerald-mint/10 text-emerald-700';

        let buttonClass = 'btn btn-outline btn-sm w-full sm:w-auto';
        let buttonInner = 'Scan Now';
        let disabled = false;

        if (device.scanning) {
          buttonClass = 'btn btn-outline btn-sm w-full sm:w-auto';
          buttonInner = `${spinner('h-4 w-4')}<span>Scanning…</span>`;
          disabled = true;
        } else if (isLocked) {
          buttonClass = 'btn btn-outline btn-sm w-full sm:w-auto';
          buttonInner = `${icon('lock', 'h-3.5 w-3.5')}<span>Locked</span>`;
          disabled = true;
        } else if (device.action === 'lock') {
          buttonClass = 'btn btn-dark btn-sm w-full sm:w-auto';
          buttonInner = `${icon('lock', 'h-3.5 w-3.5')}<span>Remote Lock</span>`;
        }

        const detail = device.os ? `${device.os} · ${device.detail}` : device.detail;

        return `
          <div class="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-cloud/70 p-4 transition sm:flex-row sm:items-center" data-device-row="${esc(device.id)}">
            <div class="flex min-w-0 flex-1 items-center gap-3.5">
              <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${tileClass}">
                ${icon(isPhone ? 'phone' : 'laptop', 'h-5 w-5')}
              </span>
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <p class="text-sm font-bold text-midnight">${esc(device.name)}</p>
                  <span class="${badgeClass}">${esc(device.statusLabel)}</span>
                </div>
                <p class="mt-1 text-xs leading-5 text-slate-500">${esc(detail)}</p>
              </div>
            </div>
            <button type="button" class="${buttonClass}" data-device-action="${esc(device.action)}" data-device-id="${esc(device.id)}" ${disabled ? 'disabled' : ''}>
              ${buttonInner}
            </button>
          </div>`;
      })
      .join('');
  }

  function commitState() {
    updateBindings();
    renderAccounts();
    renderDevices();
    renderFeed();
    renderNotifications();
  }

  /* ------------------------------------------------------------------------
     Device actions (simulated scan & remote lock)
     ------------------------------------------------------------------------ */

  function startDeviceScan(deviceId) {
    const device = state.devices.find((item) => item.id === deviceId);
    if (!device || device.scanning || device.action !== 'scan') return;

    device.scanning = true;
    renderDevices();

    window.setTimeout(() => {
      const target = state.devices.find((item) => item.id === deviceId);
      if (!target) return;
      target.scanning = false;
      target.status = 'clean';
      target.statusLabel = 'Clean';
      target.detail = 'Last Scan: Just now';
      target.action = 'scan';

      addFeed(`Device scan completed on ${target.name}: no threats found.`, {
        tone: 'green',
        iconName: 'smartphone-check'
      });
      commitState();
      showToast(`${target.name} is clean — no threats found.`);
    }, 1300);
  }

  function requestRemoteLock(deviceId) {
    const device = state.devices.find((item) => item.id === deviceId);
    if (!device || device.action !== 'lock') return;

    openConfirm({
      title: `Remote lock ${device.name}?`,
      body: `This ends active sessions and locks the screen of ${device.name} the next time it comes online. You can unlock it with your device PIN or password.`,
      actionLabel: 'Lock device',
      loadingLabel: 'Locking device…',
      onConfirm: async (token) => {
        await delay(1100);
        if (token !== confirmSeq || activeModal !== confirmModal) return;

        const target = state.devices.find((item) => item.id === deviceId);
        if (!target) {
          closeModal(confirmModal, { restoreFocus: false });
          return;
        }

        target.status = 'locked';
        target.statusLabel = 'Locked';
        target.detail = 'Remote lock active · Web Shield on';
        target.action = 'locked';

        addFeed(`${target.name} locked remotely. Active sessions ended.`, {
          tone: 'amber',
          iconName: 'lock'
        });

        closeModal(confirmModal, { restoreFocus: false });
        commitState();

        const lockedButton = $(`[data-device-row="${target.id}"] [data-device-action="locked"]`);
        if (lockedButton) lockedButton.focus({ preventScroll: true });
        showToast(`${target.name} locked remotely. Sessions ended.`);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Connect account / device flow (simulated — no OAuth redirects)
     ------------------------------------------------------------------------ */

  let connectTab = 'account';
  let connectSelection = null;
  let connectSeq = 0;
  let connectLoading = false;

  function hideConnectError() {
    const error = $('#connect-error');
    if (!error) return;
    error.textContent = '';
    error.classList.add('hidden');
  }

  function showConnectError(message, field) {
    const error = $('#connect-error');
    if (error) {
      error.textContent = message;
      error.classList.remove('hidden');
    }
    if (field) {
      field.setAttribute('aria-invalid', 'true');
      field.focus();
    }
  }

  function updateConnectContinue() {
    const button = $('#connect-continue');
    if (!button) return;
    button.disabled = connectLoading || !connectSelection;
  }

  function clearConnectSelection() {
    connectSelection = null;
    $$('.connect-option', connectModal).forEach((option) => {
      option.classList.remove('is-selected');
      option.setAttribute('aria-pressed', 'false');
    });
    const wrap = $('#connect-custom-email-wrap');
    if (wrap) wrap.classList.add('hidden');
    const customInput = $('#connect-custom-email');
    if (customInput) {
      customInput.value = '';
      customInput.removeAttribute('aria-invalid');
    }
    hideConnectError();
    updateConnectContinue();
  }

  function setConnectTab(tabName, { focus = false } = {}) {
    connectTab = tabName === 'device' ? 'device' : 'account';

    $$('.connect-tab', connectModal).forEach((tab) => {
      const active = tab.dataset.connectTab === connectTab;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      if (active && focus) tab.focus();
    });

    const accountPanel = $('#connect-panel-account');
    const devicePanel = $('#connect-panel-device');
    if (accountPanel) accountPanel.classList.toggle('hidden', connectTab !== 'account');
    if (devicePanel) devicePanel.classList.toggle('hidden', connectTab !== 'device');

    clearConnectSelection();
  }

  function resetConnectUi() {
    connectSeq += 1;
    connectLoading = false;
    $$('.connect-option', connectModal).forEach((option) => {
      option.disabled = false;
    });
    const button = $('#connect-continue');
    if (button) {
      button.removeAttribute('aria-busy');
      button.innerHTML = `Continue securely ${icon('arrow-right', 'h-4 w-4')}`;
    }
    setConnectTab('account');
  }

  function openConnectModal() {
    closeAllDropdowns();
    resetConnectUi();
    openModal(connectModal, { initialFocus: '#connect-tab-account' });
  }

  function makeUniqueHandle(base) {
    const used = state.accounts.map((account) => account.handle.toLowerCase());
    if (!used.includes(base.toLowerCase())) return base;

    if (base.includes('@') && !base.startsWith('@')) {
      const [local, domain] = base.split('@');
      let suffix = 2;
      while (used.includes(`${local}+${suffix}@${domain}`.toLowerCase())) suffix += 1;
      return `${local}+${suffix}@${domain}`;
    }

    let suffix = 2;
    while (used.includes(`${base}${suffix}`.toLowerCase())) suffix += 1;
    return `${base}${suffix}`;
  }

  function buildConnectedAccount(value, customEmail) {
    const definitions = {
      google: { provider: 'gmail', name: 'Gmail', handle: 'work.account@gmail.com' },
      microsoft: { provider: 'outlook', name: 'Outlook', handle: 'user@outlook.com' },
      meta: { provider: 'facebook', name: 'Facebook', handle: '@yourname' },
      x: { provider: 'x', name: 'X / Twitter', handle: '@yourhandle' },
      linkedin: { provider: 'linkedin', name: 'LinkedIn', handle: 'in/yourname' },
      apple: { provider: 'apple', name: 'Apple ID', handle: 'user@icloud.com' },
      custom: { provider: 'email', name: 'Email Monitor', handle: customEmail }
    };
    const definition = definitions[value] || definitions.custom;

    return {
      id: nextId('account'),
      provider: definition.provider,
      name: definition.name,
      handle: value === 'custom' ? definition.handle : makeUniqueHandle(definition.handle),
      status: 'protected',
      statusLabel: 'Protected',
      detail: 'Monitoring active · Just connected',
      action: 'manage'
    };
  }

  function buildConnectedDevice(value) {
    const definitions = {
      android: { name: 'Android Phone', os: 'Android 15', icon: 'phone' },
      iphone: { name: 'iPhone 16', os: 'iOS 19', icon: 'phone' },
      windows: { name: 'Windows 11 Desktop', os: 'Windows 11', icon: 'laptop' },
      mac: { name: 'MacBook Air', os: 'macOS 15', icon: 'laptop' }
    };
    const definition = definitions[value] || definitions.windows;

    const sameNameCount = state.devices.filter(
      (device) => device.name === definition.name || device.name.startsWith(`${definition.name} (`)
    ).length;
    const name = sameNameCount ? `${definition.name} (${sameNameCount + 1})` : definition.name;

    return {
      id: nextId('device'),
      name,
      os: definition.os,
      detail: 'Last Scan: Just now',
      status: 'clean',
      statusLabel: 'Clean',
      action: 'scan',
      scanning: false,
      icon: definition.icon
    };
  }

  async function handleConnectContinue() {
    if (!connectSelection || connectLoading) return;

    const selection = { ...connectSelection };
    let customEmail = '';

    if (selection.group === 'account' && selection.value === 'custom') {
      const customInput = $('#connect-custom-email');
      customEmail = customInput ? customInput.value.trim() : '';
      if (!EMAIL_RE.test(customEmail)) {
        showConnectError(
          'Enter a valid email address to monitor, like name@yourdomain.com.',
          customInput
        );
        return;
      }
    }

    connectLoading = true;
    const seq = ++connectSeq;
    const continueBtn = $('#connect-continue');
    if (continueBtn) {
      continueBtn.disabled = true;
      continueBtn.setAttribute('aria-busy', 'true');
      continueBtn.innerHTML = `${spinner('h-4 w-4')}<span>Connecting securely…</span>`;
    }
    $$('.connect-option', connectModal).forEach((option) => {
      option.disabled = true;
    });

    await delay(1000);
    if (seq !== connectSeq || activeModal !== connectModal) return;

    let toastMessage = '';

    if (selection.group === 'account') {
      const account = buildConnectedAccount(selection.value, customEmail);
      state.accounts.push(account);
      addFeed(`${account.name} connected securely with read-only access.`, {
        tone: 'green',
        iconName: 'link'
      });
      toastMessage = `${account.name} connected and protected.`;
    } else {
      const device = buildConnectedDevice(selection.value);
      state.devices.push(device);
      addFeed(`New device connected: ${device.name}. Real-time monitoring started.`, {
        tone: 'cyan',
        iconName: 'smartphone-check'
      });
      toastMessage = `${device.name} connected. Real-time protection is active.`;
    }

    connectLoading = false;
    closeModal(connectModal);
    commitState();
    showToast(toastMessage);
  }

  /* ------------------------------------------------------------------------
     Profile & workspace
     ------------------------------------------------------------------------ */

  function updateProfileUI() {
    const { name, email } = state.user;
    const initials = getInitials(name);
    const firstName = getFirstName(name);

    $$('[data-profile-initials]').forEach((el) => {
      el.textContent = initials;
    });
    $$('[data-profile-name]').forEach((el) => {
      el.textContent = name;
    });
    $$('[data-profile-email]').forEach((el) => {
      el.textContent = email;
    });
    $$('[data-profile-first-name]').forEach((el) => {
      el.textContent = firstName;
    });
  }

  function applyWorkspaceUI() {
    const isFamily = state.workspace === 'family';
    const label = isFamily ? 'Family & Team' : 'Personal';

    $$('[data-workspace-label]').forEach((el) => {
      el.textContent = label;
    });
    $$('[data-workspace-icon]').forEach((el) => {
      el.setAttribute('href', isFamily ? '#i-users' : '#i-user');
    });
    $$('[data-dashboard-workspace-name]').forEach((el) => {
      el.textContent = isFamily ? 'Family & Team workspace' : 'Personal workspace';
    });
    $$('[data-workspace-option]').forEach((option) => {
      const active = option.dataset.workspaceOption === state.workspace;
      option.classList.toggle('is-active', active);
      option.setAttribute('aria-checked', String(active));
      const check = $('[data-workspace-check]', option);
      if (check) check.classList.toggle('hidden', !active);
    });
  }

  function setWorkspace(workspace) {
    const next = workspace === 'family' ? 'family' : 'personal';
    closeAllDropdowns({ returnFocus: true });
    if (next === state.workspace) return;

    state.workspace = next;
    applyWorkspaceUI();
    showToast(
      next === 'family'
        ? 'Switched to Family & Team workspace. Shared alerts are on.'
        : 'Switched to Personal workspace.',
      'info'
    );
  }

  /* ------------------------------------------------------------------------
     Dropdown menus
     ------------------------------------------------------------------------ */

  function closeAllDropdowns({ except = null, returnFocus = false } = {}) {
    $$('[data-dropdown].is-open').forEach((dropdown) => {
      if (dropdown === except) return;
      dropdown.classList.remove('is-open');
      const trigger = $('[data-dropdown-trigger]', dropdown);
      const menu = $('[data-dropdown-menu]', dropdown);
      if (trigger) trigger.setAttribute('aria-expanded', 'false');
      if (menu) menu.classList.add('hidden');
      if (returnFocus && trigger && isVisible(trigger)) {
        trigger.focus({ preventScroll: true });
      }
    });
  }

  function toggleDropdown(dropdown) {
    if (!dropdown) return;
    const isOpen = dropdown.classList.contains('is-open');
    closeAllDropdowns();

    if (!isOpen) {
      const trigger = $('[data-dropdown-trigger]', dropdown);
      const menu = $('[data-dropdown-menu]', dropdown);
      dropdown.classList.add('is-open');
      if (trigger) trigger.setAttribute('aria-expanded', 'true');
      if (menu) menu.classList.remove('hidden');
      if (dropdown.dataset.dropdown === 'notifications') renderNotifications();
    }
  }

  /* ------------------------------------------------------------------------
     Mobile navigation
     ------------------------------------------------------------------------ */

  function isMobileMenuOpen() {
    return Boolean(mobileMenu && !mobileMenu.classList.contains('hidden'));
  }

  function openMobileMenu() {
    if (!mobileMenu) return;
    mobileMenu.classList.remove('hidden');
    if (mobileMenuToggle) {
      mobileMenuToggle.setAttribute('aria-expanded', 'true');
      mobileMenuToggle.setAttribute('aria-label', 'Close navigation menu');
    }
    $('#mobile-menu-open-icon')?.classList.add('hidden');
    $('#mobile-menu-close-icon')?.classList.remove('hidden');
    closeAllDropdowns();
  }

  function closeMobileMenu() {
    if (!mobileMenu) return;
    mobileMenu.classList.add('hidden');
    if (mobileMenuToggle) {
      mobileMenuToggle.setAttribute('aria-expanded', 'false');
      mobileMenuToggle.setAttribute('aria-label', 'Open navigation menu');
    }
    $('#mobile-menu-open-icon')?.classList.remove('hidden');
    $('#mobile-menu-close-icon')?.classList.add('hidden');
  }

  function toggleMobileMenu() {
    if (isMobileMenuOpen()) closeMobileMenu();
    else openMobileMenu();
  }

  /* ------------------------------------------------------------------------
     Landing ↔ dashboard routing (history state + #dashboard)
     ------------------------------------------------------------------------ */

  function isDashboardVisible() {
    return Boolean(dashboardView && !dashboardView.classList.contains('hidden'));
  }

  function safePushState(data, url) {
    try {
      window.history.pushState(data, '', url);
      return true;
    } catch {
      return false;
    }
  }

  function safeReplaceState(data, url) {
    try {
      window.history.replaceState(data, '', url);
      return true;
    } catch {
      return false;
    }
  }

  function showDashboardView({ focus = true } = {}) {
    if (!dashboardView || !landingView) return;

    closeMobileMenu();
    closeAllDropdowns();

    landingView.classList.add('hidden');
    dashboardView.classList.remove('hidden');
    document.body.classList.add('dashboard-open');

    commitState();
    window.scrollTo(0, 0);

    if (focus) {
      const heading = $('h1', dashboardView);
      if (heading) {
        heading.setAttribute('tabindex', '-1');
        heading.focus({ preventScroll: true });
      }
    }
  }

  function showLandingView({ focus = true } = {}) {
    if (!dashboardView || !landingView) return;

    closeAllDropdowns();
    dashboardView.classList.add('hidden');
    landingView.classList.remove('hidden');
    document.body.classList.remove('dashboard-open');

    const hash = window.location.hash;
    const hasAnchor = Boolean(hash && hash !== '#dashboard');

    if (!hasAnchor && Number.isFinite(landingScrollY)) {
      const targetY = landingScrollY;
      window.requestAnimationFrame(() => window.scrollTo(0, targetY));
    }

    if (focus) {
      const main = $('#main-content');
      if (main) {
        main.setAttribute('tabindex', '-1');
        main.focus({ preventScroll: true });
      }
    }
  }

  function openDashboard() {
    if (isDashboardVisible()) return;

    landingScrollY = window.scrollY;

    if (window.location.hash !== '#dashboard') {
      const pushed = safePushState({ kovaraView: 'dashboard' }, '#dashboard');
      dashboardHistoryEntry = pushed;
    } else {
      dashboardHistoryEntry = false;
    }

    showDashboardView({ focus: true });
  }

  function closeDashboard() {
    if (!isDashboardVisible()) return;

    if (dashboardHistoryEntry) {
      dashboardHistoryEntry = false;
      window.history.back();
      return;
    }

    const baseUrl = window.location.pathname + window.location.search;
    safeReplaceState({ kovaraView: 'landing' }, baseUrl);
    showLandingView({ focus: true });
  }

  function syncRoute() {
    const wantsDashboard = window.location.hash === '#dashboard';

    if (wantsDashboard && !isDashboardVisible()) {
      dashboardHistoryEntry = true;
      showDashboardView({ focus: true });
    } else if (!wantsDashboard && isDashboardVisible()) {
      dashboardHistoryEntry = false;
      showLandingView({ focus: true });
    }
  }

  /* ------------------------------------------------------------------------
     Dashboard refresh
     ------------------------------------------------------------------------ */

  let refreshBusy = false;

  function refreshDashboard() {
    if (refreshBusy) return;
    refreshBusy = true;

    const button = $('#refresh-dashboard');
    const refreshIcon = $('#refresh-icon');
    const synced = $('#last-synced');

    if (button) {
      button.disabled = true;
      button.classList.add('pointer-events-none', 'opacity-60');
    }
    refreshIcon?.classList.add('spin');
    if (synced) synced.textContent = 'Syncing…';

    window.setTimeout(() => {
      refreshBusy = false;
      if (button) {
        button.disabled = false;
        button.classList.remove('pointer-events-none', 'opacity-60');
      }
      refreshIcon?.classList.remove('spin');
      if (synced) synced.textContent = 'Last synced just now';
      showToast('Dashboard refreshed. No new threats found.', 'info');
    }, 950);
  }

  /* ------------------------------------------------------------------------
     FAQ accordion
     ------------------------------------------------------------------------ */

  function toggleFaq(trigger) {
    const item = trigger.closest('[data-faq-item]');
    if (!item) return;
    const group = trigger.closest('[data-faq]') || document;
    const wasOpen = item.classList.contains('is-open');

    $$('[data-faq-item]', group).forEach((other) => {
      const open = other === item && !wasOpen;
      other.classList.toggle('is-open', open);
      const otherTrigger = $('[data-faq-trigger]', other);
      const panel = $('.faq-panel', other);
      if (otherTrigger) otherTrigger.setAttribute('aria-expanded', String(open));
      if (panel) panel.setAttribute('aria-hidden', String(!open));
    });
  }

  /* ------------------------------------------------------------------------
     Scroll reveal
     ------------------------------------------------------------------------ */

  function initReveal() {
    const items = $$('.reveal');
    if (!items.length) return;

    if (reducedMotion || !('IntersectionObserver' in window)) {
      items.forEach((item) => item.classList.add('is-visible'));
      return;
    }

    document.documentElement.classList.add('reveal-ready');

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -6% 0px' }
    );

    items.forEach((item) => observer.observe(item));
    window.addEventListener('beforeprint', () => {
      items.forEach((item) => item.classList.add('is-visible'));
    });
  }

  /* ------------------------------------------------------------------------
     Pricing: display currency & interactive plan cards
     ------------------------------------------------------------------------ */

  function swapPriceText(el, value) {
    if (!el || el.textContent === value) return false;
    if (el._priceSwapTimer) window.clearTimeout(el._priceSwapTimer);
    el.classList.remove('price-swap');
    el.textContent = value;
    void el.offsetWidth;
    el.classList.add('price-swap');
    el._priceSwapTimer = window.setTimeout(() => {
      el.classList.remove('price-swap');
      el._priceSwapTimer = 0;
    }, 420);
    return true;
  }

  function applyCurrency(currency) {
    if (!CURRENCY_INFO[currency]) return;
    displayCurrency = currency;

    $$('[data-currency]').forEach((button) => {
      const active = button.dataset.currency === currency;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });

    $$('[data-price-plan]').forEach((card) => {
      const plan = PLANS[card.dataset.pricePlan];
      const priceInfo = plan && plan.prices && plan.prices[currency];
      if (!priceInfo) return;
      swapPriceText($('[data-price-main]', card), priceInfo.price);
      swapPriceText($('[data-price-alt]', card), priceInfo.altPrice);
    });

    const note = $('[data-currency-note]');
    if (note) note.textContent = CURRENCY_INFO[currency].note;
  }

  function initPlanCards() {
    $$('[data-plan-card]').forEach((card) => {
      let frame = 0;
      let lastEvent = null;

      const finePointer = () =>
        window.matchMedia('(hover: hover) and (pointer: fine)').matches;

      const reset = () => {
        if (frame) {
          window.cancelAnimationFrame(frame);
          frame = 0;
        }
        lastEvent = null;
        card.classList.remove('is-tilting');
        ['--plan-rx', '--plan-ry', '--plan-mx', '--plan-my'].forEach((prop) =>
          card.style.removeProperty(prop)
        );
      };

      const update = () => {
        frame = 0;
        if (!lastEvent || !finePointer() || prefersReducedMotion()) return;
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;

        const px = Math.min(Math.max((lastEvent.clientX - rect.left) / rect.width, 0), 1);
        const py = Math.min(Math.max((lastEvent.clientY - rect.top) / rect.height, 0), 1);

        // Base tilt lifts the card and tips its top edge away; the pointer adds
        // a small amount of horizontal parallax and moves the light source.
        const tiltX = 3.2 + (0.5 - py) * 2.8;
        const tiltY = (px - 0.5) * 5.2;
        card.style.setProperty('--plan-rx', `${tiltX.toFixed(2)}deg`);
        card.style.setProperty('--plan-ry', `${tiltY.toFixed(2)}deg`);
        card.style.setProperty('--plan-mx', `${(px * 100).toFixed(1)}%`);
        card.style.setProperty('--plan-my', `${(py * 100).toFixed(1)}%`);
      };

      card.addEventListener('pointerenter', (event) => {
        if (event.pointerType === 'touch' || !finePointer() || prefersReducedMotion()) return;
        card.classList.add('is-tilting');
        lastEvent = event;
        update();
      });

      card.addEventListener('pointermove', (event) => {
        if (event.pointerType === 'touch' || !finePointer() || prefersReducedMotion()) return;
        lastEvent = event;
        if (!card.classList.contains('is-tilting')) card.classList.add('is-tilting');
        if (!frame) frame = window.requestAnimationFrame(update);
      });

      card.addEventListener('pointerleave', reset);
      card.addEventListener('pointercancel', reset);

      const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      if (motionQuery.addEventListener) motionQuery.addEventListener('change', reset);
      else if (motionQuery.addListener) motionQuery.addListener(reset);
    });

    applyCurrency(displayCurrency);
  }

  /* ------------------------------------------------------------------------
     Sign-up form
     ------------------------------------------------------------------------ */

  async function handleSignupSubmit(event) {
    event.preventDefault();

    const nameInput = $('#signup-name');
    const emailInput = $('#signup-email');
    const error = $('#signup-error');
    const submit = $('#signup-submit');
    const passkey = $('#signup-passkey');

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();

    error.classList.add('hidden');
    error.textContent = '';
    nameInput.removeAttribute('aria-invalid');
    emailInput.removeAttribute('aria-invalid');

    if (name.length < 2) {
      showSignupError('Please enter your full name so we know what to call you.', nameInput);
      return;
    }
    if (!EMAIL_RE.test(email)) {
      showSignupError('Enter a valid email address, like you@example.com.', emailInput);
      return;
    }

    const plan = PLANS[signupPlan];
    const seq = ++signupSeq;

    submit.disabled = true;
    submit.setAttribute('aria-busy', 'true');
    submit.innerHTML = `${spinner('h-4 w-4')}<span>Creating your vault…</span>`;

    await delay(950);
    if (seq !== signupSeq || activeModal !== signupModal) return;

    state.user.name = name;
    state.user.email = email;
    state.plan = signupPlan;
    state.workspace = signupPlan === 'family' ? 'family' : 'personal';

    updateProfileUI();
    applyWorkspaceUI();

    pendingWelcomeMessage = plan.welcome.replace('{name}', getFirstName(name));

    const successCopy = plan.successCopy;
    $('#signup-success-title').textContent = plan.successTitle;
    $('#signup-success-copy').textContent = `${getFirstName(name)}, ${successCopy.charAt(0).toLowerCase()}${successCopy.slice(1)}`;
    $('#signup-check-passkey').textContent = passkey.checked
      ? 'Master login protection enabled'
      : 'Passkey can be added anytime in settings';

    signupForm.classList.add('hidden');
    signupSuccess.classList.remove('hidden');

    submit.removeAttribute('aria-busy');
    submit.disabled = false;
    submit.innerHTML = `${esc(plan.cta)} ${icon('arrow-right', 'h-4 w-4')}`;

    const scroller = $('.modal-scroll', signupModal);
    if (scroller) scroller.scrollTop = 0;
    $('#signup-open-dashboard')?.focus({ preventScroll: true });
  }

  /* ------------------------------------------------------------------------
     Event wiring
     ------------------------------------------------------------------------ */

  // Sign-up form controls
  signupForm?.addEventListener('submit', handleSignupSubmit);
  signupForm?.addEventListener('input', (event) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;
    input.removeAttribute('aria-invalid');
    const error = $('#signup-error');
    if (error && !error.classList.contains('hidden')) {
      error.classList.add('hidden');
      error.textContent = '';
    }
  });

  $('#signup-open-dashboard')?.addEventListener('click', () => {
    const message = pendingWelcomeMessage;
    pendingWelcomeMessage = null;
    closeModal(signupModal, { restoreFocus: false });
    openDashboard();
    if (message) showToast(message, 'success');
  });

  // Confirmation dialog action
  confirmActionBtn?.addEventListener('click', async () => {
    if (!confirmAction || confirmBusy) return;
    const action = confirmAction;
    confirmBusy = true;
    const clickSeq = ++confirmSeq;

    confirmActionBtn.disabled = true;
    confirmActionBtn.innerHTML = `${spinner('h-4 w-4')}<span>${esc(action.loadingLabel)}</span>`;

    await action.onConfirm(clickSeq);

    if (activeModal === confirmModal && clickSeq === confirmSeq) {
      confirmBusy = false;
      confirmActionBtn.disabled = false;
      confirmActionBtn.textContent = action.actionLabel;
    }
  });

  // Connect modal: tabs, options, custom email, continue
  connectModal?.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    const tab = target.closest('[data-connect-tab]');
    if (tab && connectModal.contains(tab)) {
      if (!connectLoading) setConnectTab(tab.dataset.connectTab, { focus: false });
      return;
    }

    const option = target.closest('.connect-option');
    if (option && connectModal.contains(option)) {
      if (connectLoading) return;
      const group = option.dataset.connectGroup;
      const value = option.dataset.connectValue;
      if (group !== connectTab) return;

      connectSelection = { group, value };
      $$('.connect-option', connectModal).forEach((item) => {
        const selected = item === option;
        item.classList.toggle('is-selected', selected);
        item.setAttribute('aria-pressed', String(selected));
      });

      const wrap = $('#connect-custom-email-wrap');
      if (wrap) wrap.classList.toggle('hidden', value !== 'custom');

      hideConnectError();
      updateConnectContinue();

      if (value === 'custom') {
        const customInput = $('#connect-custom-email');
        if (customInput) customInput.focus();
      }
    }
  });

  connectModal?.addEventListener('keydown', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    const tab = target.closest('[data-connect-tab]');
    if (!tab) return;
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;

    const tabs = $$('.connect-tab', connectModal);
    const currentIndex = tabs.indexOf(tab);
    let nextIndex = currentIndex;

    if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    else if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % tabs.length;
    else if (event.key === 'Home') nextIndex = 0;
    else nextIndex = tabs.length - 1;

    event.preventDefault();
    setConnectTab(tabs[nextIndex].dataset.connectTab, { focus: true });
  });

  $('#connect-custom-email')?.addEventListener('input', (event) => {
    event.target.removeAttribute('aria-invalid');
    hideConnectError();
  });

  $('#connect-continue')?.addEventListener('click', handleConnectContinue);

  // Refresh button
  $('#refresh-dashboard')?.addEventListener('click', refreshDashboard);

  // Global delegated click handling
  document.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    const currencyButton = target.closest('[data-currency]');
    if (currencyButton) {
      applyCurrency(currencyButton.dataset.currency);
      return;
    }

    const faqTrigger = target.closest('[data-faq-trigger]');
    if (faqTrigger) {
      toggleFaq(faqTrigger);
      return;
    }

    const legalSwitch = target.closest('[data-legal-switch]');
    if (legalSwitch) {
      event.preventDefault();
      switchLegalDoc(legalSwitch.dataset.legalSwitch);
      return;
    }

    const modalClose = target.closest('[data-modal-close]');
    if (modalClose) {
      const modal = modalClose.closest('.modal');
      if (modal) closeModal(modal);
      return;
    }

    if (target.closest('#mobile-menu-toggle')) {
      toggleMobileMenu();
      return;
    }

    const mobileLink = target.closest('[data-mobile-link]');
    if (mobileLink) {
      closeMobileMenu();
      return;
    }

    const dropdownTrigger = target.closest('[data-dropdown-trigger]');
    if (dropdownTrigger) {
      toggleDropdown(dropdownTrigger.closest('[data-dropdown]'));
      return;
    }

    const workspaceOption = target.closest('[data-workspace-option]');
    if (workspaceOption) {
      setWorkspace(workspaceOption.dataset.workspaceOption);
      return;
    }

    if (target.closest('#mark-all-read')) {
      markAllNotificationsRead();
      return;
    }

    const notification = target.closest('[data-notification]');
    if (notification) {
      const item = state.notifications.find(
        (entry) => entry.id === notification.dataset.notification
      );
      if (item) {
        const changed = markNotificationRead(item.id);
        if (changed) renderNotifications();
        closeAllDropdowns();
        if (item.action === 'risks') openRisksModal();
      }
      return;
    }

    const legalButton = target.closest('[data-legal]');
    if (legalButton) {
      openLegal(legalButton.dataset.legal);
      return;
    }

    const signupButton = target.closest('[data-open-signup]');
    if (signupButton) {
      openSignup(signupButton.dataset.plan || 'starter');
      return;
    }

    const dashboardButton = target.closest('[data-open-dashboard]');
    if (dashboardButton) {
      event.preventDefault();
      closeMobileMenu();
      openDashboard();
      return;
    }

    const closeDashboardButton = target.closest('[data-close-dashboard]');
    if (closeDashboardButton) {
      closeAllDropdowns();
      closeMobileMenu();
      closeDashboard();
      return;
    }

    if (target.closest('[data-open-demo-risks]') || target.closest('[data-open-risks]')) {
      openRisksModal();
      return;
    }

    const riskFix = target.closest('[data-risk-fix]');
    if (riskFix) {
      fixRisk(riskFix.dataset.riskFix);
      return;
    }

    const accountAction = target.closest('[data-account-action]');
    if (accountAction) {
      if (accountAction.dataset.accountAction === 'secure') {
        openRisksModal();
      } else {
        openAccountModal(accountAction.dataset.accountId);
      }
      return;
    }

    const deviceAction = target.closest('[data-device-action]');
    if (deviceAction) {
      const deviceId = deviceAction.dataset.deviceId;
      if (deviceAction.dataset.deviceAction === 'scan') {
        startDeviceScan(deviceId);
      } else if (deviceAction.dataset.deviceAction === 'lock') {
        requestRemoteLock(deviceId);
      }
      return;
    }

    if (target.closest('[data-open-connect]')) {
      openConnectModal();
      return;
    }

    // Clicking outside closes open menus
    if (!target.closest('[data-dropdown]')) closeAllDropdowns();
    if (isMobileMenuOpen() && !target.closest('#site-header')) closeMobileMenu();
  });

  // Global keyboard handling: modal focus trap, Escape, dropdown arrows
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Tab' && activeModal) {
      trapModalFocus(event);
      return;
    }

    if (event.key === 'Escape') {
      if (activeModal) {
        event.preventDefault();
        closeModal(activeModal);
        return;
      }
      const openDropdown = $('[data-dropdown].is-open');
      if (openDropdown) {
        event.preventDefault();
        closeAllDropdowns({ returnFocus: true });
        return;
      }
      if (isMobileMenuOpen()) {
        event.preventDefault();
        closeMobileMenu();
        mobileMenuToggle?.focus();
      }
      return;
    }

    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    const dropdownTrigger = target.closest('[data-dropdown-trigger]');
    if (dropdownTrigger && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      const dropdown = dropdownTrigger.closest('[data-dropdown]');
      if (dropdown && !dropdown.classList.contains('is-open')) toggleDropdown(dropdown);
      const items = $$('[role^="menuitem"]', dropdown).filter(
        (item) => !item.disabled && isVisible(item)
      );
      if (items.length) {
        (event.key === 'ArrowDown' ? items[0] : items[items.length - 1]).focus();
      }
      return;
    }

    const menu = target.closest('[data-dropdown-menu]');
    if (menu && ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      const items = $$('[role^="menuitem"]', menu).filter(
        (item) => !item.disabled && isVisible(item)
      );
      if (!items.length) return;
      event.preventDefault();
      const currentIndex = items.indexOf(document.activeElement);
      let nextIndex = 0;
      if (event.key === 'ArrowDown') nextIndex = (currentIndex + 1) % items.length;
      else if (event.key === 'ArrowUp') {
        nextIndex = (currentIndex - 1 + items.length) % items.length;
      } else if (event.key === 'End') nextIndex = items.length - 1;
      items[nextIndex].focus();
    }
  });

  // Header scroll state
  const updateHeaderState = () => {
    if (siteHeader) siteHeader.classList.toggle('is-scrolled', window.scrollY > 12);
  };
  window.addEventListener('scroll', updateHeaderState, { passive: true });

  // Close the mobile menu if the viewport grows to desktop width
  const desktopQuery = window.matchMedia('(min-width: 1280px)');
  const handleDesktopChange = (event) => {
    if (event.matches) closeMobileMenu();
  };
  if (desktopQuery.addEventListener) desktopQuery.addEventListener('change', handleDesktopChange);
  else if (desktopQuery.addListener) desktopQuery.addListener(handleDesktopChange);

  // Browser history / manual #dashboard navigation
  window.addEventListener('popstate', syncRoute);
  window.addEventListener('hashchange', syncRoute);

  /* ------------------------------------------------------------------------
     Initialise
     ------------------------------------------------------------------------ */

  function init() {
    updateProfileUI();
    applyWorkspaceUI();
    commitState();
    initReveal();
    initPlanCards();
    updateHeaderState();

    if (window.location.hash === '#dashboard') {
      safeReplaceState({ kovaraView: 'dashboard' }, '#dashboard');
      dashboardHistoryEntry = false;
      showDashboardView({ focus: false });
    }
  }

  init();
})();
