/* ==========================================================
   MOON BOX
   navigation.js

   Responsibilities:
   - Resizable Tags / Library panels
   - Nothing else

   Top navigation no longer switches screens.
   ========================================================== */

document.addEventListener("DOMContentLoaded", () => {
  /* ======================================================
        ELEMENTS
  ====================================================== */

  const musicWorkspace = document.querySelector(".music-workspace");

  const divider = document.getElementById("workspaceDivider");

  const tagPanel = document.querySelector(".tag-screen");

  const libraryPanel = document.querySelector(".library-screen");

  /* ======================================================
   AUTOMATIC TAG LAYOUT DETECTION
====================================================== */

  function updateTagCompactLayout() {
    if (!tagPanel) return;

    const tagWidth = tagPanel.getBoundingClientRect().width;

    tagPanel.classList.toggle("narrow-tags", tagWidth < 400);

    tagPanel.classList.toggle("compact-tags", tagWidth <= 270);

    tagPanel.classList.toggle("tiny-tags", tagWidth <= 210);

    tagPanel.classList.toggle("ultra-tiny-tags", tagWidth <= 165);
  }

  /* Observe actual Tags panel width */

  if (tagPanel && "ResizeObserver" in window) {
    const tagResizeObserver = new ResizeObserver(() => {
      updateTagCompactLayout();
    });

    tagResizeObserver.observe(tagPanel);
  } else {
    window.addEventListener("resize", updateTagCompactLayout);
  }

  /* Apply immediately */

  updateTagCompactLayout();

  /* ======================================================
     MOBILE-ONLY DIVIDER NAVIGATION
  ====================================================== */

  const hideTagsButton = document.getElementById("hideTagsButton");
  const hideLibraryButton = document.getElementById("hideLibraryButton");

  let mobilePanelState = "center";

  function updateMobileNavigation() {
    if (!musicWorkspace) return;

    // Always remove previous states first.
    musicWorkspace.classList.remove(
      "mobile-tags-hidden",
      "mobile-library-hidden",
    );

    if (mobilePanelState === "tags-hidden") {
      musicWorkspace.classList.add("mobile-tags-hidden");
    }

    if (mobilePanelState === "library-hidden") {
      musicWorkspace.classList.add("mobile-library-hidden");
    }

    if (hideTagsButton) {
      hideTagsButton.hidden = mobilePanelState === "tags-hidden";
    }

    if (hideLibraryButton) {
      hideLibraryButton.hidden = mobilePanelState === "library-hidden";
    }
  }

  // LEFT: Hide Tags. Restore from Library-only view.
  hideTagsButton?.addEventListener("click", (event) => {
    event.stopPropagation();

    if (window.innerWidth > 768) return;

    mobilePanelState = mobilePanelState === "center" ? "tags-hidden" : "center";

    updateMobileNavigation();
  });

  // RIGHT: Hide Library. Restore from Tags-only view.
  hideLibraryButton?.addEventListener("click", (event) => {
    event.stopPropagation();

    if (window.innerWidth > 768) return;

    mobilePanelState =
      mobilePanelState === "center" ? "library-hidden" : "center";

    updateMobileNavigation();
  });

  // Reset to the centre whenever switching layouts.
  function resetMobileNavigation() {
    mobilePanelState = "center";
    updateMobileNavigation();
  }

  window.addEventListener("resize", () => {
    if (window.innerWidth > 768) {
      resetMobileNavigation();
    }
  });

  // IMPORTANT: Initial state must always be CENTER.
  resetMobileNavigation();

  /* ======================================================
    WIDGET / VISUALIZER
  ====================================================== */

  const openWidgetButton = document.getElementById("openWidget");
  const widgetOverlay = document.getElementById("widgetOverlay");
  const closeWidgetButton = document.getElementById("closeWidget");

  function openWidget() {
    if (!widgetOverlay) {
      console.error("MoonBox widget overlay not found.");
      return;
    }

    widgetOverlay.classList.add("active");
    widgetOverlay.setAttribute("aria-hidden", "false");

    document.body.classList.add("widget-open");
  }

  function closeWidget() {
    if (!widgetOverlay) return;

    widgetOverlay.classList.remove("active");
    widgetOverlay.setAttribute("aria-hidden", "true");

    document.body.classList.remove("widget-open");

    openWidgetButton?.focus();
  }

  openWidgetButton?.addEventListener("click", openWidget);

  closeWidgetButton?.addEventListener("click", closeWidget);

  /* Close widget with Escape */
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && widgetOverlay?.classList.contains("active")) {
      closeWidget();
    }
  });

  /* ======================================================
        RESIZE STATE
  ====================================================== */

  let resizingPanels = false;

  /* ======================================================
      MINIMUM PANEL WIDTHS
====================================================== */

  const DESKTOP_TAG_MIN = 350;
  const DESKTOP_LIBRARY_MIN = 420;

  /*
  Tiny-device minimums.

  These are intentionally small because Tags and Library
  must remain visible together even on very narrow screens.
*/
  const TINY_TAG_MIN = 140;
  const TINY_LIBRARY_MIN = 140;

  /* ======================================================
      GET MINIMUM WIDTHS
====================================================== */

  function getPanelMinimums() {
    const isMobile = window.innerWidth <= 768;

    if (!isMobile) {
      return {
        tagMin: DESKTOP_TAG_MIN,
        libraryMin: DESKTOP_LIBRARY_MIN,
      };
    }

    if (!musicWorkspace || !divider) {
      return {
        tagMin: TINY_TAG_MIN,
        libraryMin: TINY_LIBRARY_MIN,
      };
    }

    const workspaceWidth = musicWorkspace.getBoundingClientRect().width;

    const dividerWidth = divider.getBoundingClientRect().width || 8;

    const availableWidth = Math.max(0, workspaceWidth - dividerWidth);

    /*
    Tags gets roughly 42% of the available space
    as its preferred minimum.

    But it is never allowed below 140px.
  */
    let tagMin = Math.max(TINY_TAG_MIN, Math.min(220, availableWidth * 0.42));

    /*
    Library gets the remaining usable space.

    On normal phones this will approach 300px.
    On very tiny devices it is allowed to shrink.
  */
    let libraryMin = Math.max(
      TINY_LIBRARY_MIN,
      Math.min(300, availableWidth - tagMin),
    );

    /*
    Final safety check:
    never demand more width than physically exists.
  */
    if (tagMin + libraryMin > availableWidth) {
      libraryMin = Math.max(TINY_LIBRARY_MIN, availableWidth - tagMin);
    }

    if (tagMin + libraryMin > availableWidth) {
      tagMin = Math.max(TINY_TAG_MIN, availableWidth - libraryMin);
    }

    return {
      tagMin,
      libraryMin,
    };
  }

  /* ======================================================
        RESIZE PANELS
  ====================================================== */

  function resizePanels(clientX) {
    if (!musicWorkspace || !tagPanel || !libraryPanel || !divider) {
      return;
    }

    const workspaceRect = musicWorkspace.getBoundingClientRect();
    const dividerWidth = divider.offsetWidth || 8;

    const { tagMin, libraryMin } = getPanelMinimums();

    const availableWidth = workspaceRect.width - dividerWidth;

    const maxTagWidth = availableWidth - libraryMin;

    let newTagWidth = clientX - workspaceRect.left;

    newTagWidth = Math.max(tagMin, Math.min(newTagWidth, maxTagWidth));

    musicWorkspace.style.setProperty("--tags-width", `${newTagWidth}px`);
  }

  /* ======================================================
        POINTER DOWN
  ====================================================== */

  if (divider) {
    divider.addEventListener("pointerdown", (event) => {
      if (window.innerWidth <= 768) return;
      /*
        Only allow primary mouse button.
      */

      if (event.pointerType === "mouse" && event.button !== 0) {
        return;
      }

      resizingPanels = true;

      divider.setPointerCapture(event.pointerId);

      document.body.classList.add("workspace-resizing");

      event.preventDefault();
    });

    /* ====================================================
          POINTER MOVE
    ==================================================== */

    divider.addEventListener("pointermove", (event) => {
      if (!resizingPanels) {
        return;
      }

      resizePanels(event.clientX);

      event.preventDefault();
    });

    /* ====================================================
          POINTER UP
    ==================================================== */

    divider.addEventListener("pointerup", (event) => {
      resizingPanels = false;

      if (divider.hasPointerCapture(event.pointerId)) {
        divider.releasePointerCapture(event.pointerId);
      }

      document.body.classList.remove("workspace-resizing");
    });

    /* ====================================================
          POINTER CANCEL
    ==================================================== */

    divider.addEventListener("pointercancel", (event) => {
      resizingPanels = false;

      if (divider.hasPointerCapture(event.pointerId)) {
        divider.releasePointerCapture(event.pointerId);
      }

      document.body.classList.remove("workspace-resizing");
    });
  }

  /* ======================================================
   DEFAULT WIDTH
====================================================== */

  if (musicWorkspace) {
    musicWorkspace.style.setProperty("--tags-width", "50%");
  }
});
