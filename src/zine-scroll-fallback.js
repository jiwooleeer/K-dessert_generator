(function () {
  function initFallback() {
    if (window.__kDessertZineReady) return;

    const leftTrack = document.querySelector(".left-track");
    const rightTrack = document.querySelector(".right-track");
    const pageWrapper = document.querySelector(".page-wrapper");
    const dragIcon = document.querySelector(".drag-icon");
    const dragBar = document.querySelector(".drag-bar");
    const slides = Array.from(document.querySelectorAll(".left-slide"));

    if (!leftTrack || !rightTrack || !pageWrapper || slides.length === 0) return;

    let currentIndex = Number(pageWrapper.dataset.page || 0);
    let isAnimating = false;
    let wheelLock = false;
    let touchStartY = 0;

    function isMobileLayout() {
      return window.matchMedia("(max-width: 768px)").matches;
    }

    function updateDragIcon() {
      if (!dragIcon || !dragBar) return;

      const isMobile = isMobileLayout();
      const iconSize = isMobile ? (dragIcon.offsetWidth || 35) : (dragIcon.offsetHeight || 35);
      const barSize = isMobile ? dragBar.offsetWidth : dragBar.offsetHeight;
      const padding = 10;
      const travel = Math.max(0, barSize - iconSize - padding * 2);
      const ratio = slides.length > 1 ? currentIndex / (slides.length - 1) : 0;
      const nextPos = padding + travel * ratio;

      if (isMobile) {
        dragIcon.style.left = `${nextPos}px`;
        dragIcon.style.top = "50%";
      } else {
        dragIcon.style.top = `${nextPos}px`;
        dragIcon.style.left = "50%";
      }
    }

    function goTo(index) {
      if (index < 0 || index >= slides.length || isAnimating) return;

      isAnimating = true;
      currentIndex = index;

      const offset = `translateY(${-currentIndex * 100}%)`;
      leftTrack.style.transform = offset;
      rightTrack.style.transform = offset;
      pageWrapper.classList.toggle("is-intro", currentIndex === 0);
      pageWrapper.dataset.page = String(currentIndex);
      updateDragIcon();

      window.setTimeout(() => {
        isAnimating = false;
      }, 650);
    }

    pageWrapper.addEventListener("wheel", (event) => {
      event.preventDefault();
      if (wheelLock || Math.abs(event.deltaY) < 25) return;

      wheelLock = true;
      goTo(currentIndex + (event.deltaY > 0 ? 1 : -1));

      window.setTimeout(() => {
        wheelLock = false;
      }, 900);
    }, { passive: false });

    pageWrapper.addEventListener("touchstart", (event) => {
      touchStartY = event.touches[0].clientY;
    }, { passive: true });

    pageWrapper.addEventListener("touchend", (event) => {
      const diff = touchStartY - event.changedTouches[0].clientY;
      if (diff > 30) goTo(currentIndex + 1);
      if (diff < -30) goTo(currentIndex - 1);
    }, { passive: true });

    document.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown" || event.key === "PageDown") {
        event.preventDefault();
        goTo(currentIndex + 1);
      }

      if (event.key === "ArrowUp" || event.key === "PageUp") {
        event.preventDefault();
        goTo(currentIndex - 1);
      }
    });

    pageWrapper.dataset.page = String(currentIndex);
    updateDragIcon();
    console.warn("[zine fallback] module scroll failed; fallback scroll enabled");
  }

  window.setTimeout(initFallback, 900);
})();
