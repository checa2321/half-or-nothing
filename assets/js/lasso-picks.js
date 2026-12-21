  document.addEventListener("LSAFFEventLoaded",
    function(e) {
      e.detail.init();
    });

  // Existing picks were embedded under Lasso's "Cactus" theme (70/30
  // text-vs-image flex split), which reads fine in Lasso's own wide dashboard
  // preview but collapses the product photo to a ~36px sliver once it's
  // rendered at the Amazon Picks grid's card width (Che, 2026-08-15:
  // unacceptable). Lasso ships every theme's CSS on every page regardless of
  // which one an embed was created with, so swapping the theme class after
  // their snippet renders it re-flows the same embed into the "Cutter" theme
  // (50/50 split, image block-centered, full-width button) with no separate
  // API call -- confirmed against Lasso's own stylesheet rules for
  // .embed-lasso-cutter. Originally scoped to .picks-lasso-rail only so it
  // could never touch a Lasso embed elsewhere that was deliberately built as
  // Cactus -- widened to the whole page (2026-09-02) once the account's own
  // Display Settings default was switched to Cutter too, so there's no
  // longer a legitimate Cactus embed anywhere to protect. Blog posts render
  // each [[lasso:ASIN]] pick in its own '.picks-page-grid-lasso' wrapper
  // (see blog.py's _lasso_pick_card), not one shared rail, so this can't
  // assume a single container the way the Picks grid page did.
  // Lasso's title field is the full Amazon listing name, hardcoded into the
  // embed itself (see _LASSO_SHORT_TITLES in html_output.py). Once rendered,
  // swap in the brand+type version from that div's data-short-title attribute
  // -- doesn't touch Lasso's stored data, just what this page displays.
  (function () {
    var grid = document.body;
    if (!grid) return;
    function retheme() {
      // 2026-10-13: Flow is the theme Che picked. Lasso still serves each link
      // as Cactus (theme saved on the link) and the site setting as Cutter, so
      // the swap happens here, same as before, just to Flow now.
      grid.querySelectorAll(".embed-lasso-cactus, .embed-lasso-cutter").forEach(function (el) {
        el.classList.remove("embed-lasso-cactus", "embed-lasso-cutter");
        el.classList.add("embed-lasso-flow");
      });
      // Some picks (the ones with a "Boosted" badge) bundle the button and
      // disclosure+date inside the same title/price box instead of their own
      // top-level boxes, which only gives them the ~half-card text column --
      // "Buy Now on Amazon" wrapped to 3 lines and the disclosure to 5+
      // ragged ones (Che, 2026-08-16, caught on Sam Edelman vs. Aerosoles).
      // Move both up to sit directly under the grid so the "btn"/"meta" CSS
      // rules above (full card width, same as the other picks) apply.
      grid.querySelectorAll(".embed-lasso-end, a.embed-lasso-button-1").forEach(function (el) {
        var display = el.closest(".embed-lasso-display");
        if (display && el.parentElement !== display) display.appendChild(el);
      });
      grid.querySelectorAll(".lasso-embed[data-short-title]").forEach(function (wrap) {
        var short = wrap.getAttribute("data-short-title");
        var t = wrap.querySelector(".embed-lasso-title");
        if (t && t.textContent.trim() !== short) {
          t.textContent = short;
          if (t.hasAttribute("title")) t.setAttribute("title", short);
        }
      });
      // Same frozen-at-creation issue as the colors: these embeds render
      // "Buy Now" even though Lasso's saved button text is "Buy on Amazon".
      // Amazon's Associates terms require the link's own wording make clear
      // it goes to Amazon (Che, 2026-08-15) -- "Buy Now" alone doesn't say
      // that, so it's forced to "Buy Now on Amazon" here rather than trusting
      // whatever text shipped with the embed.
      grid.querySelectorAll("a.embed-lasso-button-1, a.embed-lasso-button-2").forEach(function (btn) {
        if (btn.textContent.trim() !== "Buy Now on Amazon") btn.textContent = "Buy Now on Amazon";
      });
      // Real list price / coupon, hand-verified against Amazon (see
      // cache/amazon_picks_verified_prices.json) and passed in via
      // data-list-price/data-discount-pct/data-coupon on the wrapper div.
      // Reuses .price-was/.pct-pill from the deal grid so a real discount
      // here reads exactly like a real discount everywhere else on the site.
      grid.querySelectorAll(".lasso-embed[data-list-price], .lasso-embed[data-coupon]").forEach(function (wrap) {
        var priceEl = wrap.querySelector(".embed-lasso-price");
        if (!priceEl || priceEl.dataset.pkEnriched) return;
        priceEl.dataset.pkEnriched = "1";
        var listPrice = wrap.getAttribute("data-list-price");
        var pct = wrap.getAttribute("data-discount-pct");
        // Lasso can lag Amazon for days. While the Creators API is locked, the
        // price from our last check (CamelCamelCamel or Amazon, under 7 days
        // old, see tools/camel_prices.py) wins over Lasso's (Che, 2026-12-21).
        var checked = wrap.getAttribute("data-price");
        var priceText = document.createTreeWalker(priceEl, NodeFilter.SHOW_TEXT);
        var node;
        while (checked && (node = priceText.nextNode())) {
          if (/\$\s*[\d,.]+/.test(node.nodeValue)) {
            node.nodeValue = node.nodeValue.replace(/\$\s*[\d,]+(\.\d+)?/, "$$" + Number(checked).toLocaleString("en-US", {minimumFractionDigits: 2, maximumFractionDigits: 2}));
            break;
          }
        }
        // The pill must describe the price printed right next to it. Lasso
        // fetches Amazon on its own and can show a different price than the
        // one we verified, so the % comes from the shown price, and under
        // 50% (or unreadable) there is no pill at all (Che, 2026-10-02).
        var shown = parseFloat((priceEl.textContent || "").replace(/[^0-9.]/g, ""));
        var lp = parseFloat(listPrice);
        pct = shown > 0 && lp > shown ? String(Math.floor((1 - shown / lp) * 100)) : null;
        if (pct && parseFloat(pct) < 50) pct = null;
        if (listPrice && pct) {
          var was = document.createElement("span");
          was.className = "price-was";
          was.textContent = "$" + listPrice;
          var pill = document.createElement("span");
          // .pct-pill has no background of its own since the 2026-09-05
          // tier refactor -- the pct-tN class paints it (same bands as
          // _pct_tier_class() in html_output.py). Without it the white
          // text sat on nothing: invisible until selected.
          var n = parseFloat(pct);
          pill.className = "pct-pill " + (n >= 90 ? "pct-t5 pct-pill-extreme" : n >= 80 ? "pct-t4" : n >= 70 ? "pct-t3" : n >= 60 ? "pct-t2" : "pct-t1");
          pill.textContent = pct + "% off";
          priceEl.appendChild(was);
          priceEl.appendChild(pill);
        }
        var coupon = wrap.getAttribute("data-coupon");
        if (coupon) {
          var note = document.createElement("div");
          note.className = "pick-lasso-coupon";
          note.textContent = "+ " + coupon;
          priceEl.insertAdjacentElement("afterend", note);
        }
      });
    }
    retheme();
    new MutationObserver(retheme).observe(grid, {subtree: true, childList: true, attributes: true, attributeFilter: ["class"]});
  })();
