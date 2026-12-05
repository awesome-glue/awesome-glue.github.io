// ── Navigation Scrollspy ─────────────────────────────────
if (CSS.supports('scroll-target-group: auto')) {
  const navLinks = document.querySelectorAll('.nav-links a');
  const syncAriaCurrent = () => {
    const currentLink = document.querySelector('.nav-links a:target-current');
    navLinks.forEach((link) => {
      link.setAttribute('aria-current', link === currentLink ? 'true' : 'false');
    });
  };
  syncAriaCurrent();
  requestAnimationFrame(syncAriaCurrent);
  document.addEventListener('scrollend', syncAriaCurrent);
  window.addEventListener('hashchange', syncAriaCurrent);
} else {
  const navLinks = document.querySelectorAll('.nav-links a');
  const sections = document.querySelectorAll('main section[id], header[id]');
  const spyObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const id = entry.target.getAttribute('id');
      navLinks.forEach((link) => {
        const isActive = link.getAttribute('href') === `#${id}`;
        link.classList.toggle('target-current', isActive);
        link.setAttribute('aria-current', isActive ? 'true' : 'false');
      });
    });
  }, { rootMargin: '-20% 0px -60% 0px', threshold: 0 });

  sections.forEach((section) => spyObserver.observe(section));
}

// ── Accessible Code Tabs ─────────────────────────────────
const supportsFocusGroup = Object.hasOwn(HTMLElement.prototype, 'focusGroup');

document.querySelectorAll('.code-tabs').forEach((tablist) => {
  const windowEl = tablist.closest('.code-window');
  if (!windowEl) return;

  const tabs = Array.from(tablist.querySelectorAll('.tab-btn'));
  const panels = Array.from(windowEl.querySelectorAll('.tab-panel'));
  const copyBtn = windowEl.querySelector('.btn-copy-code');

  function selectTab(selectedTab, focus = false) {
    tabs.forEach((tab) => {
      const isSelected = tab === selectedTab;
      tab.setAttribute('aria-selected', String(isSelected));
      tab.toggleAttribute('focusgroupstart', isSelected);
      if (!supportsFocusGroup) {
        tab.tabIndex = isSelected ? 0 : -1;
      }
    });

    const targetId = selectedTab.getAttribute('data-tab');
    panels.forEach((panel) => {
      if (panel.id === targetId) {
        panel.removeAttribute('hidden');
      } else {
        panel.setAttribute('hidden', 'until-found');
      }
    });

    // Keep the window's Copy button pointed at the active panel's code block
    const activeCodeId = copyBtn && document.getElementById(targetId)?.querySelector('code')?.id;
    if (activeCodeId) {
      copyBtn.setAttribute('commandfor', activeCodeId);
    }

    if (focus) selectedTab.focus();
    selectedTab.scrollIntoView({ block: 'nearest', inline: 'nearest', container: 'nearest' });
  }

  tablist.addEventListener('click', (event) => {
    const tab = event.target.closest('.tab-btn');
    if (tab && tablist.contains(tab)) selectTab(tab, true);
  });

  // Selection follows focus when native focusgroup moves focus between tabs
  tablist.addEventListener('focusin', (event) => {
    const tab = event.target.closest('.tab-btn');
    if (tab && tablist.contains(tab) && tab.getAttribute('aria-selected') !== 'true') {
      selectTab(tab);
    }
  });

  if (!supportsFocusGroup) {
    // Initialize roving tabindex fallback for browsers without focusgroup
    tabs.forEach((tab) => {
      tab.tabIndex = tab.getAttribute('aria-selected') === 'true' ? 0 : -1;
    });

    // Arrow key roving navigation (selection follows focus)
    tablist.addEventListener('keydown', (event) => {
      const currentIndex = tabs.indexOf(document.activeElement);
      if (currentIndex === -1) return;

      const nextByKey = {
        ArrowRight: (currentIndex + 1) % tabs.length,
        ArrowDown: (currentIndex + 1) % tabs.length,
        ArrowLeft: (currentIndex - 1 + tabs.length) % tabs.length,
        ArrowUp: (currentIndex - 1 + tabs.length) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      };
      const targetIndex = nextByKey[event.key];
      if (targetIndex === undefined) return;

      event.preventDefault();
      selectTab(tabs[targetIndex], true);
    });
  }

  // Reveal tab when find-in-page matches inside a hidden-until-found panel
  panels.forEach((panel) => {
    panel.addEventListener('beforematch', () => {
      const matchingTab = tabs.find((tab) => tab.getAttribute('data-tab') === panel.id);
      if (matchingTab) selectTab(matchingTab);
    });
  });
});

// ── Copy to Clipboard (Invoker Commands & Live Region) ───
const copyTimers = new WeakMap();
let lastCopyMessage = '';

function setCopyState(button, tip, state = '', message = '') {
  button.removeAttribute('data-copied');
  button.removeAttribute('data-failed');
  if (state) button.setAttribute(state, '');
  if (tip) tip.textContent = message;
}

function reportCopyStatus(button, ok) {
  const tip = button.nextElementSibling;
  clearTimeout(copyTimers.get(button));

  let message = ok ? 'Copied' : 'Copy failed';
  // Append NBSP so repeated copies still trigger a live-region announcement
  if (message === lastCopyMessage) message += '\u00A0';
  lastCopyMessage = message;

  setCopyState(button, tip, ok ? 'data-copied' : 'data-failed', '');
  if (tip) {
    requestAnimationFrame(() => {
      tip.textContent = message;
    });
  }

  copyTimers.set(button, setTimeout(() => {
    setCopyState(button, tip);
  }, 2000));
}

async function copyText(button, target) {
  const text = target?.innerText.trim();
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    reportCopyStatus(button, true);
  } catch (err) {
    console.error('Failed to copy', err);
    reportCopyStatus(button, false);
  }
}

if ('CommandEvent' in window) {
  document.addEventListener('command', (event) => {
    if (event.command === '--copy') {
      copyText(event.source, event.target);
    }
  }, true);
} else {
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented) return;
    const button = event.target.closest('button[command="--copy"]');
    if (!button) return;
    const target = document.getElementById(button.getAttribute('commandfor'));
    if (target) copyText(button, target);
  });
}
