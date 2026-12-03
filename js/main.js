document.addEventListener("DOMContentLoaded", () => {
  // Mobile navigation: support common button and menu naming conventions.
  const menu = document.querySelector(
    "[data-menu], .nav-menu, .navigation-menu, .main-nav, nav ul"
  );
  const menuButton = document.querySelector(
    "[data-menu-toggle], .menu-toggle, .hamburger, .nav-toggle, button[aria-controls]"
  );
  if (menuButton && menu) {
    menuButton.addEventListener("click", () => {
      const opened = menu.classList.toggle("is-open");
      menuButton.setAttribute("aria-expanded", String(opened));
      menuButton.classList.toggle("is-active", opened);
    });
  }

  // Accessible accordions.
  document.querySelectorAll("[data-accordion], .accordion button, .accordion-toggle").forEach((button) => {
    button.addEventListener("click", () => {
      const panel = button.nextElementSibling || document.getElementById(button.getAttribute("aria-controls"));
      if (!panel) return;
      const opened = button.getAttribute("aria-expanded") !== "true";
      button.setAttribute("aria-expanded", String(opened));
      panel.hidden = !opened;
    });
  });

  // Tabs.
  document.querySelectorAll("[role=tab]").forEach((tab) => {
    tab.addEventListener("click", () => {
      const container = tab.closest("[role=tablist]")?.parentElement || document;
      const targetId = tab.getAttribute("aria-controls");
      container.querySelectorAll("[role=tab]").forEach((item) => {
        item.setAttribute("aria-selected", String(item === tab));
      });
      container.querySelectorAll("[role=tabpanel]").forEach((panel) => {
        panel.hidden = panel.id !== targetId;
      });
    });
  });

  // Search forms show an honest local demonstration result.
  document.querySelectorAll("form[role=search], form[data-local-search]").forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const input = form.querySelector("input[type=search], input[name=q], input[name=search]");
      const query = input?.value.trim();
      let message = form.querySelector("[data-search-message]");
      if (!message) { message = document.createElement("p"); message.dataset.searchMessage = ""; form.appendChild(message); }
      message.textContent = query ? `「${query}」の検索デモです。実際の検索機能にはサーバー接続が必要です。` : "検索語を入力してください。";
    });
  });

  // Prevent forms without a configured backend from pretending to submit.
  document.querySelectorAll("form:not([action]):not([data-real-submit])").forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      let message = form.querySelector("[data-demo-message]");
      if (!message) { message = document.createElement("p"); message.dataset.demoMessage = ""; form.appendChild(message); }
      message.textContent = "この画面はデモのため、入力内容は送信されません。";
    });
  });



// === AI自律選択機能 1: リアルタイム検索＆タグ絞り込み ===
  document.querySelectorAll("[data-ai-filter-bar]").forEach((bar) => {
    const targetId = bar.dataset.aiFilterBar;
    const grid = (targetId && document.getElementById(targetId)) || bar.nextElementSibling;
    if (!grid) return;
    const cards = Array.from(grid.children);
    const searchInput = bar.querySelector("input[type='search']");
    const tagButtons = Array.from(bar.querySelectorAll("[data-filter-tag]"));
    let activeTag = "ALL";

    const applyFilter = () => {
      const kw = (searchInput?.value || "").trim().toLowerCase();
      let visibleCount = 0;
      cards.forEach((card) => {
        const text = card.textContent.toLowerCase();
        const matchKw = !kw || text.includes(kw);
        const matchTag = activeTag === "ALL" || text.includes(activeTag.toLowerCase());
        const show = matchKw && matchTag;
        card.style.setProperty("display", show ? "" : "none", "important");
        if (show) visibleCount++;
      });
      const counter = bar.querySelector("[data-filter-count]");
      if (counter) counter.textContent = `表示中: ${visibleCount}件 / 全${cards.length}件`;
    };

    applyFilter();
    searchInput?.addEventListener("input", applyFilter);
    tagButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        tagButtons.forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        activeTag = btn.dataset.filterTag || "ALL";
        applyFilter();
      });
    });
  });

  // === AI自律選択機能 2: 文字サイズ＆高コントラスト切替バー ===
  const a11yBar = document.querySelector("[data-ai-a11y-bar]");
  if (a11yBar) {
    const applyFontScale = (scale) => {
      document.documentElement.style.fontSize = `${16 * scale}px`;
      localStorage.setItem("ai_site_font_scale", String(scale));
      a11yBar.querySelectorAll("[data-font-scale]").forEach((b) => {
        b.classList.toggle("is-active", Number(b.dataset.fontScale) === scale);
      });
    };
    const savedScale = Number(localStorage.getItem("ai_site_font_scale")) || Number(a11yBar.dataset.defaultScale || 1);
    applyFontScale(savedScale);

    a11yBar.querySelectorAll("[data-font-scale]").forEach((btn) => {
      btn.addEventListener("click", () => applyFontScale(Number(btn.dataset.fontScale)));
    });
    const contrastBtn = a11yBar.querySelector("[data-toggle-contrast]");
    const savedContrast = localStorage.getItem("ai_site_high_contrast") === "true";
    if (savedContrast) {
      document.body.classList.add("ai-high-contrast");
      contrastBtn?.classList.add("is-active");
    }
    contrastBtn?.addEventListener("click", () => {
      const active = document.body.classList.toggle("ai-high-contrast");
      contrastBtn.classList.toggle("is-active", active);
      localStorage.setItem("ai_site_high_contrast", String(active));
    });
  }

  // === AI自律選択機能 3: 気になるリスト＆合計金額シミュレーター ===
  if (document.body.dataset.aiWishlist === "true") {
    let wishlist = JSON.parse(localStorage.getItem("ai_site_wishlist") || "[]");
    const cards = document.querySelectorAll(
      ".product-card, .card, .product-item, main [class*='card'], main [class*='item']"
    );

    const tray = document.createElement("div");
    tray.className = "ai-wishlist-tray";
    document.body.appendChild(tray);

    const modal = document.createElement("div");
    modal.className = "ai-wishlist-modal";
    modal.hidden = true;
    document.body.appendChild(modal);

    const updateAllButtons = () => {
      document.querySelectorAll(".ai-wish-btn").forEach((btn) => {
        const exists = wishlist.some((x) => x.name === btn.dataset.itemName);
        btn.textContent = exists ? "♥ 気になる済み" : "♡ 気になるに追加";
        btn.classList.toggle("is-saved", exists);
      });
    };

    const renderModal = () => {
      const total = wishlist.reduce((sum, item) => sum + (item.price || 0), 0);
      const itemsHtml = wishlist.length
        ? wishlist.map((x, i) => `
            <div class="ai-modal-row">
              <span>${i + 1}. ${x.name}${x.price ? ` <strong>(¥${x.price.toLocaleString()})</strong>` : ""}</span>
              <button type="button" data-remove-wish="${i}">削除</button>
            </div>
          `).join("")
        : "<p>まだ気になる項目が追加されていません。</p>";

      modal.innerHTML = `
        <div class="ai-modal-box">
          <h3>♡ 気になるリスト・比較メモ</h3>
          <div class="ai-modal-list">${itemsHtml}</div>
          ${total > 0 ? `<p class="ai-modal-total">合計目安金額: <strong>¥${total.toLocaleString()}</strong></p>` : ""}
          <div class="ai-modal-actions">
            ${wishlist.length ? '<button type="button" data-clear-wish>すべてクリア</button>' : ""}
            <button type="button" class="is-close" data-close-wish>閉じる</button>
          </div>
        </div>
      `;
      modal.querySelectorAll("[data-remove-wish]").forEach((btn) => {
        btn.addEventListener("click", () => {
          wishlist.splice(Number(btn.dataset.removeWish), 1);
          localStorage.setItem("ai_site_wishlist", JSON.stringify(wishlist));
          updateAllButtons();
          renderTray();
          renderModal();
        });
      });
      modal.querySelector("[data-clear-wish]")?.addEventListener("click", () => {
        wishlist = [];
        localStorage.setItem("ai_site_wishlist", "[]");
        updateAllButtons();
        renderTray();
        renderModal();
      });
      modal.querySelector("[data-close-wish]")?.addEventListener("click", () => {
        modal.hidden = true;
      });
    };

    const renderTray = () => {
      const total = wishlist.reduce((sum, item) => sum + (item.price || 0), 0);
      tray.innerHTML = `
        <div class="ai-tray-inner">
          <span>♡ 気になるリスト: <strong>${wishlist.length}件</strong>${total > 0 ? `（合計目安: ¥${total.toLocaleString()}）` : ""}</span>
          <button type="button" class="ai-tray-btn" data-open-wishlist>一覧を見る</button>
        </div>
      `;
      tray.querySelector("[data-open-wishlist]")?.addEventListener("click", () => {
        renderModal();
        modal.hidden = false;
      });
    };

    cards.forEach((card, idx) => {
      if (card.querySelector(".ai-wish-btn")) return;
      const titleEl = card.querySelector("h2, h3, h4, strong");
      const name = (titleEl?.textContent || `アイテム ${idx + 1}`).trim().slice(0, 40);
      const priceMatch = card.textContent.replace(/,/g, "").match(/(?:¥|￥)\s*(\d+)|(\d+)\s*円/);
      const price = priceMatch ? Number(priceMatch[1] || priceMatch[2]) : 0;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ai-wish-btn";
      btn.dataset.itemName = name;
      btn.addEventListener("click", () => {
        const exists = wishlist.some((x) => x.name === name);
        wishlist = exists ? wishlist.filter((x) => x.name !== name) : [...wishlist, { name, price }];
        localStorage.setItem("ai_site_wishlist", JSON.stringify(wishlist));
        updateAllButtons();
        renderTray();
      });
      card.appendChild(btn);
    });
    updateAllButtons();
    renderTray();
  }

  // === AI自律選択機能 4: 住所ワンクリックコピー ===
  document.querySelectorAll("[data-copy-text]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const text = btn.dataset.copyText || "";
      try {
        await navigator.clipboard.writeText(text);
      } catch (e) {
        const ta = document.createElement("textarea");
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      const orig = btn.textContent;
      btn.textContent = "✓ コピーしました！";
      setTimeout(() => { btn.textContent = orig; }, 2000);
    });
  });
});
