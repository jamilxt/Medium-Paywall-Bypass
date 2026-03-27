(function () {
  // Prevent adding multiple buttons if script runs twice
  if (document.getElementById('freedium-bypass-btn')) return;

  // Store settings locally for synchronous access
  let currentSettings = { 
    bypassMirrorUrl: "https://freedium-mirror.cfd/", 
    bypassTrigger: "manual", 
    openDestination: "current",
    buttonPosition: "bottom_center" 
  };

  const isArticleUrl = (urlStr) => {
    try {
      const u = new URL(urlStr);
      if (u.pathname.split('/').length < 2 || u.pathname === '/') return false;
      if (u.pathname.includes('/p/')) return true;
      if (u.pathname.match(/-[a-z0-9]{7,16}\/?(\?.*)?$/i)) return true;
      return false;
    } catch(e) { return false; }
  };

  const triggerBypass = (url) => {
    let mirrorUrl = currentSettings.bypassMirrorUrl;
    if (!mirrorUrl.endsWith('/')) mirrorUrl += '/';
    const bypassedUrl = mirrorUrl + url;

    // For Auto-bypass, we always stay in the current tab to avoid loops/confusion.
    // Manual clicks respect the destination setting.
    if (currentSettings.bypassTrigger === "manual" && currentSettings.openDestination === "new_tab") {
      window.open(bypassedUrl, '_blank');
    } else if (currentSettings.bypassTrigger === "manual" && currentSettings.openDestination === "side_panel") {
      chrome.runtime.sendMessage({ action: "open_side_panel", url: bypassedUrl });
    } else {
      // current or auto-bypass mode
      window.location.replace(bypassedUrl);
    }
  };

  const init = () => {
    // 1. Intercept clicks (Everywhere mode)
    document.addEventListener('click', (e) => {
      if (currentSettings.bypassTrigger !== "auto_everywhere") return;

      const link = e.target.closest('a');
      if (!link || !link.href || !link.href.startsWith('http')) return;
      if (!isArticleUrl(link.href)) return;

      let parent = link.parentElement;
      let isPremiumCard = false;
      for (let i = 0; i < 12 && parent; i++) {
          if (parent.tagName === 'BODY' || parent.tagName === 'NAV') break;
          const indicators = parent.querySelectorAll('svg, p, span, div');
          for (let node of indicators) {
              const aria = node.getAttribute('aria-label') || "";
              const text = node.innerText || "";
              const html = node.outerHTML ? node.outerHTML.toLowerCase() : "";
              if (aria.toLowerCase().includes('star') || aria.toLowerCase().includes('member-only') || text.includes('Member-only') || html.includes('#ffc017')) {
                  isPremiumCard = true;
                  break;
              }
          }
          if (isPremiumCard) break;
          if (parent.tagName === 'ARTICLE') break;
          parent = parent.parentElement;
      }

      if (isPremiumCard) {
          e.preventDefault();
          e.stopPropagation();
          triggerBypass(link.href);
      }
    }, true);

    // 2. Add floating button
    const btn = document.createElement('button');
    btn.id = 'freedium-bypass-btn';
    btn.className = 'freedium-floating-btn';
    btn.innerText = 'Read Full Article';
    btn.addEventListener('click', () => triggerBypass(window.location.href));
    btn.classList.add(`pos-${currentSettings.buttonPosition.replace('_', '-')}`);
    document.body.appendChild(btn);

    // 3. Status Check & Auto-Redirect
    const isPremiumArticle = () => {
      if (!isArticleUrl(window.location.href)) return false;
      const bodyText = document.body.innerText || "";
      return (
        bodyText.includes("Member-only story") || 
        document.querySelector('svg[aria-label="Star"]') !== null ||
        document.querySelector('meta[property="al:ios:url"][content*="medium://p/"]') !== null
      );
    };

    const checkAndShowButton = () => {
      const isPremium = isPremiumArticle();
      if (isPremium) {
        if (currentSettings.bypassTrigger === "auto_article" || currentSettings.bypassTrigger === "auto_everywhere") {
          triggerBypass(window.location.href);
        } else {
          btn.classList.add('freedium-show');
        }
        return true;
      } else {
        btn.classList.remove('freedium-show');
      }
      return false;
    };

    checkAndShowButton();
    const observer = new MutationObserver(() => checkAndShowButton());
    observer.observe(document.body, { childList: true, subtree: true });

    let lastUrl = location.href;
    setInterval(() => {
        if (location.href !== lastUrl) {
            lastUrl = location.href;
            checkAndShowButton();
        }
    }, 500);
  };

  // Load settings then init
  chrome.storage.sync.get(currentSettings, (items) => {
    currentSettings = items;
    // Map old settings if they exist (for smooth transition)
    if (items.openBehavior) {
       if (items.openBehavior === "direct_redirect_all") currentSettings.bypassTrigger = "auto_everywhere";
       else if (items.openBehavior === "direct_redirect_detail") currentSettings.bypassTrigger = "auto_article";
       else if (items.openBehavior === "new_tab") currentSettings.openDestination = "new_tab";
       else if (items.openBehavior === "side_panel") currentSettings.openDestination = "side_panel";
    }
    init();
  });
  
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'sync') {
      if (changes.bypassMirrorUrl) currentSettings.bypassMirrorUrl = changes.bypassMirrorUrl.newValue;
      if (changes.bypassTrigger) currentSettings.bypassTrigger = changes.bypassTrigger.newValue;
      if (changes.openDestination) currentSettings.openDestination = changes.openDestination.newValue;
      if (changes.buttonPosition) currentSettings.buttonPosition = changes.buttonPosition.newValue;
      
      // Update button position class if it changed
      const btn = document.getElementById('freedium-bypass-btn');
      if (btn && (changes.buttonPosition || changes.bypassTrigger)) {
          btn.className = 'freedium-floating-btn'; // reset
          btn.classList.add(`pos-${currentSettings.buttonPosition.replace('_', '-')}`);
          if (currentSettings.bypassTrigger === 'manual' && isPremiumArticle()) {
              btn.classList.add('freedium-show');
          }
      }
    }
  });

})();
