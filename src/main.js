import "./coffee-sound.js";
import { initSiteAudio } from "./site-audio.js";

/* =============================================================
   K-DESSERT GENERATER — main.js
   파일 구조 인덱스 (Cmd+F 로 검색하세요)

   [1] DOMContentLoaded — 초기화 및 이벤트 등록
   [2] handleGenerate() — Generate 버튼 클릭 핸들러
   [3] handleCategoryClick() — 카테고리 카드 클릭 핸들러
   [4] navigateTo() — 페이지 이동 유틸리티
   ============================================================= */


/* =============================================================
   [1] DOMContentLoaded — 초기화
   DOM 로드 완료 후 이벤트 리스너를 등록합니다
   ============================================================= */
document.addEventListener("DOMContentLoaded", () => {
  initMainPageInteractions();

  const btnGenerate = document.getElementById("btn-generate");

  if (btnGenerate) {
    btnGenerate.addEventListener("click", handleGenerate);
  }
});


/* =============================================================
   [1-1] initMainPageInteractions() — 메인 플레이 인터랙션
   흐르는 이미지와 플레이리스트 이동을 설정합니다.
   ============================================================= */
function initMainPageInteractions() {
  const marquee = document.getElementById("play-marquee");
  const track = marquee?.querySelector(".play-track");
  const cards = [...(track?.querySelectorAll(".play-card") || [])];
  const playlistToggle = document.getElementById("playlist-toggle");
  const audio = document.getElementById("site-audio");

  if (track && cards.length) {
    const clones = cards.map((card) => {
      const clone = card.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      return clone;
    });

    track.append(...clones);
    setupPlayMarquee(marquee, track);
    setupPlayCards(marquee, [...cards, ...clones]);
  }

  const playlistMotion = setupFloatingPlaylist(playlistToggle);
  initSiteAudio({ playlistToggle, playlistMotion, audio });
}


function setupFloatingPlaylist(playlistToggle) {
  if (!playlistToggle) return null;

  const getRootValue = (name, fallback) => {
    const value = getComputedStyle(document.documentElement).getPropertyValue(name);
    const number = Number.parseFloat(value);
    return Number.isFinite(number) ? number : fallback;
  };

  let x = getRootValue("--main-playlist-start-x", 50);
  let y = getRootValue("--main-playlist-start-y", 110);
  let velocityX = getRootValue("--main-playlist-speed-x", 0.46);
  let velocityY = getRootValue("--main-playlist-speed-y", 0.34);
  let isPlaying = true;
  let isDragging = false;
  let dragMoved = false;
  let lastX = x;
  let lastY = y;
  let lastTime = performance.now();
  let dropFrame = null;

  const getMaxX = () => Math.max(0, window.innerWidth - playlistToggle.offsetWidth);
  const getMaxY = () => Math.max(0, window.innerHeight - playlistToggle.offsetHeight);
  const getFloorY = () => {
    const tickerHeight = getRootValue("--main-ticker-height", 50);
    return Math.max(0, window.innerHeight - tickerHeight - playlistToggle.offsetHeight);
  };

  const applyPosition = () => {
    playlistToggle.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  };

  const cancelDrop = () => {
    if (!dropFrame) return;
    window.cancelAnimationFrame(dropFrame);
    dropFrame = null;
  };

  const clampPosition = () => {
    x = Math.min(Math.max(x, 0), getMaxX());
    y = Math.min(Math.max(y, 0), getMaxY());
    applyPosition();
  };

  const drop = () => {
    cancelDrop();
    isPlaying = false;
    isDragging = false;
    velocityX = 0;
    velocityY = 0;

    let fallVelocity = 1.5;
    const fall = () => {
      const floorY = getFloorY();
      fallVelocity += 0.85;
      y = Math.min(y + fallVelocity, floorY);
      applyPosition();

      if (y < floorY) {
        dropFrame = window.requestAnimationFrame(fall);
      } else {
        dropFrame = null;
      }
    };

    dropFrame = window.requestAnimationFrame(fall);
  };

  const resume = () => {
    cancelDrop();
    isPlaying = true;
    if (Math.abs(velocityX) < 0.1) velocityX = getRootValue("--main-playlist-speed-x", 0.46);
    if (Math.abs(velocityY) < 0.1) velocityY = -Math.abs(getRootValue("--main-playlist-speed-y", 0.34));
    if (y >= getMaxY()) y = Math.max(0, getMaxY() - 1);
    applyPosition();
  };

  const move = () => {
    if (!isPlaying || isDragging) {
      window.requestAnimationFrame(move);
      return;
    }

    const maxX = getMaxX();
    const maxY = getMaxY();

    x += velocityX;
    y += velocityY;

    if (x <= 0 || x >= maxX) {
      velocityX *= -1;
      x = Math.min(Math.max(x, 0), maxX);
    }

    if (y <= 0 || y >= maxY) {
      velocityY *= -1;
      y = Math.min(Math.max(y, 0), maxY);
    }

    applyPosition();
    window.requestAnimationFrame(move);
  };

  clampPosition();
  window.addEventListener("resize", clampPosition);
  playlistToggle.addEventListener("pointerdown", (event) => {
    isDragging = true;
    dragMoved = false;
    lastX = event.clientX;
    lastY = event.clientY;
    lastTime = performance.now();
    velocityX = 0;
    velocityY = 0;
    playlistToggle.classList.add("is-dragging");
    playlistToggle.setPointerCapture?.(event.pointerId);
  });

  playlistToggle.addEventListener("pointermove", (event) => {
    if (!isDragging) return;

    const now = performance.now();
    const deltaX = event.clientX - lastX;
    const deltaY = event.clientY - lastY;
    const elapsed = Math.max(16, now - lastTime);

    if (Math.abs(deltaX) + Math.abs(deltaY) > 3) dragMoved = true;

    x += deltaX;
    y += deltaY;
    velocityX = deltaX / elapsed * 16;
    velocityY = deltaY / elapsed * 16;
    lastX = event.clientX;
    lastY = event.clientY;
    lastTime = now;
    clampPosition();
  });

  const endDrag = (event) => {
    if (!isDragging) return;

    isDragging = false;
    playlistToggle.classList.remove("is-dragging");
    playlistToggle.releasePointerCapture?.(event.pointerId);

    if (dragMoved) {
      playlistToggle.dataset.suppressClick = "true";
      window.setTimeout(() => {
        delete playlistToggle.dataset.suppressClick;
      }, 160);
    }

    if (!isPlaying) {
      drop();
    }
  };

  playlistToggle.addEventListener("pointerup", endDrag);
  playlistToggle.addEventListener("pointercancel", endDrag);
  window.requestAnimationFrame(move);

  return { drop, resume };
}


function setupPlayMarquee(marquee, track) {
  const rootStyle = getComputedStyle(document.documentElement);
  const baseSpeed = Number.parseFloat(rootStyle.getPropertyValue("--main-marquee-speed")) || 0.55;
  let loopWidth = 0;
  let offset = 0;
  let velocity = 0;
  let isDragging = false;
  let dragStarted = false;
  let lastX = 0;
  let pointerStartX = 0;

  const measure = () => {
    loopWidth = track.scrollWidth / 2;
    if (!offset && loopWidth) {
      offset = -loopWidth * 0.18;
    }
  };

  const normalizeOffset = () => {
    if (!loopWidth) return;

    while (offset <= -loopWidth) offset += loopWidth;
    while (offset > 0) offset -= loopWidth;
  };

  const render = () => {
    measure();

    if (!isDragging) {
      const isPaused = marquee.classList.contains("is-paused") || marquee.classList.contains("is-locked");
      if (!isPaused) offset += baseSpeed;

      if (Math.abs(velocity) > 0.03) {
        offset += velocity;
        velocity *= 0.93;
      } else {
        velocity = 0;
      }
    }

    normalizeOffset();
    track.style.transform = `translate3d(${offset}px, 0, 0)`;
    window.requestAnimationFrame(render);
  };

  marquee.addEventListener("pointerdown", (event) => {
    isDragging = true;
    dragStarted = false;
    pointerStartX = event.clientX;
    lastX = event.clientX;
    velocity = 0;
    marquee.classList.add("is-dragging");
    marquee.setPointerCapture?.(event.pointerId);
  });

  marquee.addEventListener("pointermove", (event) => {
    if (!isDragging) return;

    const deltaX = event.clientX - lastX;
    const totalX = event.clientX - pointerStartX;
    if (Math.abs(totalX) > 4) dragStarted = true;

    offset += deltaX;
    velocity = deltaX * 1.35;
    lastX = event.clientX;
    normalizeOffset();
    track.style.transform = `translate3d(${offset}px, 0, 0)`;
  });

  const endDrag = (event) => {
    if (!isDragging) return;

    isDragging = false;
    window.setTimeout(() => {
      dragStarted = false;
      marquee.classList.remove("is-dragging");
    }, 80);
    marquee.releasePointerCapture?.(event.pointerId);
  };

  marquee.addEventListener("pointerup", endDrag);
  marquee.addEventListener("pointercancel", endDrag);
  marquee.addEventListener("pointerleave", endDrag);
  marquee.addEventListener("click", (event) => {
    if (!dragStarted) return;

    event.preventDefault();
    event.stopPropagation();
  }, true);

  window.addEventListener("resize", measure);
  measure();
  render();
}


function setupPlayCards(marquee, cards) {
  const themeTargetMap = {
    overload: "./overload.html",
    hybrid: "./hybrid.html",
    texture: "./texture.html",
    crossover: "./crossover.html"
  };

  const revealCard = (card) => {
    if (marquee.classList.contains("is-dragging")) return;
    card.classList.add("is-revealed");
  };

  cards.forEach((card) => {
    card.addEventListener("pointerenter", () => revealCard(card));
    card.addEventListener("pointerleave", () => card.classList.remove("is-revealed"));
    card.addEventListener("focus", () => revealCard(card));
    card.addEventListener("blur", () => {
      card.classList.remove("is-revealed");
    });
    card.addEventListener("click", () => {
      const target = themeTargetMap[card.dataset.theme];
      if (target) navigateTo(target);
    });
  });
}


/* =============================================================
   [2] handleGenerate() — Generate 버튼 클릭 핸들러
   랜덤으로 카테고리를 선택해 제너레이터 페이지로 이동
   동작 변경 → 이 함수 내부를 수정하세요
   ============================================================= */
function handleGenerate() {
  const btnGenerate = document.getElementById("btn-generate");
  const targetPath = btnGenerate?.dataset.target;

  if (targetPath && targetPath !== "./generater.html") {
    navigateTo(targetPath);
    return;
  }

  /* 카테고리 목록 */
  /* 추가·삭제 → 아래 배열 수정 */
  const categories = ["overload", "hybrid", "texture", "crossover"];

  /* 랜덤 선택 */
  const randomCategory = categories[Math.floor(Math.random() * categories.length)];

  console.log("Generate! 선택된 카테고리:", randomCategory);

  /* 제너레이터 결과 페이지로 이동 */
  /* 이동 경로 변경 → 아래 경로 수정 */
  navigateTo(`./generater.html?type=${randomCategory}`);
}


/* =============================================================
   [4] navigateTo() — 페이지 이동 유틸리티
   페이지 전환 효과 추가 시 → setTimeout으로 감싸서 사용
   ============================================================= */
function navigateTo(path) {
  window.location.href = path;
}
