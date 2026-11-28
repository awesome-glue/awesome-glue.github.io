// ── Copy Functionality (Invoker Commands & Live Region) ──
const copyTimers = new WeakMap();
let lastCopyMessage = '';

function reportCopyStatus(button, ok) {
  const tip = button.nextElementSibling;
  clearTimeout(copyTimers.get(button));
  button.removeAttribute('data-copied');
  button.removeAttribute('data-failed');
  let message = ok ? 'Copied' : 'Copy failed';
  if (message === lastCopyMessage) message += '\u00A0';
  lastCopyMessage = message;

  if (tip) tip.textContent = '';
  button.setAttribute(ok ? 'data-copied' : 'data-failed', '');
  if (tip) {
    requestAnimationFrame(() => (tip.textContent = message));
  }
  copyTimers.set(button, setTimeout(() => {
    button.removeAttribute('data-copied');
    button.removeAttribute('data-failed');
    if (tip) tip.textContent = '';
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

// Declarative Invoker Commands with click fallback for older browsers
if ('CommandEvent' in window) {
  document.addEventListener('command', (event) => {
    if (event.command === '--copy') {
      copyText(event.source, event.target);
    }
  }, true);
} else {
  document.addEventListener('click', (event) => {
    const button = event.target.closest('button[command="--copy"]');
    if (!button) return;
    const target = document.getElementById(button.getAttribute('commandfor'));
    if (target) copyText(button, target);
  });
}

// ── Accessible Code Tabs ──
document.querySelectorAll('.code-tabs').forEach(tablist => {
  const tabs = Array.from(tablist.querySelectorAll('.tab-btn'));
  const windowEl = tablist.closest('.code-window');
  if (!windowEl) return;
  const panels = Array.from(windowEl.querySelectorAll('.tab-panel'));
  const copyBtn = windowEl.querySelector('.btn-copy-code');

  function selectTab(selectedTab, focus = false) {
    tabs.forEach(tab => {
      const isSelected = tab === selectedTab;
      tab.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      tab.toggleAttribute('focusgroupstart', isSelected);
      tab.tabIndex = isSelected ? 0 : -1;
    });

    const targetId = selectedTab.getAttribute('data-tab');
    panels.forEach(panel => {
      if (panel.id === targetId) {
        panel.removeAttribute('hidden');
      } else {
        panel.setAttribute('hidden', 'until-found');
      }
    });

    // Sync copy button target to active panel's code block
    if (copyBtn) {
      const activeCode = document.getElementById(targetId)?.querySelector('code');
      if (activeCode?.id) {
        copyBtn.setAttribute('commandfor', activeCode.id);
      }
    }

    if (focus) selectedTab.focus();
  }

  // Initialize roving tabindex
  tabs.forEach(tab => {
    const isSelected = tab.getAttribute('aria-selected') === 'true';
    tab.tabIndex = isSelected ? 0 : -1;
    tab.addEventListener('click', () => selectTab(tab, true));
  });

  // Arrow key roving navigation (selection follows focus)
  tablist.addEventListener('keydown', (event) => {
    const currentIndex = tabs.indexOf(document.activeElement);
    if (currentIndex === -1) return;

    let targetIndex = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      targetIndex = (currentIndex + 1) % tabs.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      targetIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    } else if (event.key === 'Home') {
      targetIndex = 0;
    } else if (event.key === 'End') {
      targetIndex = tabs.length - 1;
    }

    if (targetIndex !== null) {
      event.preventDefault();
      selectTab(tabs[targetIndex], true);
    }
  });

  // Reveal tab when find-in-page matches inside a hidden-until-found panel
  panels.forEach(panel => {
    panel.addEventListener('beforematch', () => {
      const matchingTab = tabs.find(t => t.getAttribute('data-tab') === panel.id);
      if (matchingTab) selectTab(matchingTab);
    });
  });
});

// ── Scrollspy Navigation ──
if (CSS.supports('scroll-target-group: auto')) {
  const syncAriaCurrent = () => {
    const currentLink = document.querySelector('.nav-links a:target-current');
    document.querySelectorAll('.nav-links a').forEach(link => {
      link.setAttribute('aria-current', link === currentLink ? 'true' : 'false');
    });
  };
  syncAriaCurrent();
  document.addEventListener('scrollend', syncAriaCurrent);
  window.addEventListener('hashchange', syncAriaCurrent);
} else {
  const navLinks = document.querySelectorAll('.nav-links a');
  const sections = document.querySelectorAll('main section[id], header[id]');
  const spyObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.getAttribute('id');
        navLinks.forEach(link => {
          const isActive = link.getAttribute('href') === `#${id}`;
          link.classList.toggle('target-current', isActive);
          link.setAttribute('aria-current', isActive ? 'true' : 'false');
        });
      }
    });
  }, { rootMargin: '-20% 0px -60% 0px', threshold: 0 });

  sections.forEach(s => spyObserver.observe(s));
}

// ── Navigation Reveal on Scroll (Fallback & Reduced Motion) ──
const supportsScrollNav = CSS.supports('(animation-timeline: scroll()) and (animation-range: 0% 100%)');
const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
let navObserver = null;

function syncNavRevealFallback() {
  const heroEl = document.getElementById('top');
  const navEl = document.querySelector('nav.nav');
  if (!navEl) return;

  const needsFallback = !supportsScrollNav || reducedMotionQuery.matches;
  if (!needsFallback) {
    if (navObserver) {
      navObserver.disconnect();
      navObserver = null;
    }
    navEl.classList.remove('nav-visible');
    return;
  }

  if (heroEl) {
    if (!navObserver) {
      navObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting && entry.intersectionRatio > 0.15) {
              navEl.classList.remove('nav-visible');
            } else {
              navEl.classList.add('nav-visible');
            }
          });
        },
        { threshold: [0, 0.15, 0.5] }
      );
      navObserver.observe(heroEl);
    }
  } else {
    navEl.classList.add('nav-visible');
  }
}

syncNavRevealFallback();
reducedMotionQuery.addEventListener('change', syncNavRevealFallback);
