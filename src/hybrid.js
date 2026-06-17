import "./coffee-sound.js";
import "./site-audio.js";
import { initSharedDrawingBoard } from "./shared-drawing-board.js";

document.addEventListener("DOMContentLoaded", () => {
  const PAGE_INTRO = 0;
  const PAGE_SLICE_LOCK = 4;
  const PAGE_COME = 9;
  const SLIDE_DURATION_MS = 600;

  const leftTrack = document.querySelector(".left-track");
  const rightTrack = document.querySelector(".right-track");
  const pageWrapper = document.querySelector(".page-wrapper");
  const dragIcon = document.querySelector(".drag-icon");
  const dragBar = document.querySelector(".drag-bar");

  if (!leftTrack || !rightTrack || !pageWrapper) return;
  window.__kDessertZineReady = true;

  const totalSlides = document.querySelectorAll(".left-slide").length;
  let currentIndex = PAGE_INTRO;
  let isAnimating = false;
  let sliceComplete = false;
  let refreshDrawingPage = () => {};

  const isMobileLayout = () => window.matchMedia("(max-width: 768px)").matches;

  function updateDragIcon() {
    if (!dragIcon || !dragBar) return;

    const isMobile = isMobileLayout();
    const iconSize = isMobile ? (dragIcon.offsetWidth || 35) : (dragIcon.offsetHeight || 35);
    const barSize = isMobile ? dragBar.offsetWidth : dragBar.offsetHeight;
    const padding = 10;
    const travel = Math.max(0, barSize - iconSize - padding * 2);
    const ratio = totalSlides > 1 ? currentIndex / (totalSlides - 1) : 0;
    const nextPos = padding + travel * ratio;

    if (isMobile) {
      dragIcon.style.left = nextPos + "px";
      dragIcon.style.top = "50%";
    } else {
      dragIcon.style.top = nextPos + "px";
      dragIcon.style.left = "50%";
    }
  }

  function setIntroState(index) {
    pageWrapper.classList.toggle("is-intro", index === PAGE_INTRO);
    pageWrapper.dataset.page = String(index);
  }

  function canMoveTo(index, options = {}) {
    if (index < 0 || index >= totalSlides) return false;
    if (isAnimating && !options.force) return false;
    if (
      currentIndex === PAGE_SLICE_LOCK &&
      index > PAGE_SLICE_LOCK &&
      !sliceComplete &&
      !options.force
    ) {
      return false;
    }
    return true;
  }

  function runPageSpecialActions(index) {
    setIntroState(index);

    if (index === PAGE_SLICE_LOCK) {
      sliceComplete = false;
      const sliceZone = document.querySelector(".slice-zone");
      const sliceProgress = document.querySelector(".slice-progress");
      sliceZone?.classList.remove("is-dragging", "is-complete");
      sliceZone?.classList.add("is-guide-active");
      if (sliceProgress) {
        sliceProgress.style.height = "0px";
        sliceProgress.style.top = "8%";
      }
    }

    if (index === PAGE_COME) {
      window.setTimeout(() => {
        refreshDrawingPage();
      }, SLIDE_DURATION_MS + 30);
    }
  }

  function goTo(index, options = {}) {
    if (!canMoveTo(index, options)) return false;

    isAnimating = true;
    currentIndex = index;

    const offset = `translateY(${-currentIndex * 100}%)`;
    leftTrack.style.transform = offset;
    rightTrack.style.transform = offset;

    updateDragIcon();
    runPageSpecialActions(index);

    window.setTimeout(() => {
      isAnimating = false;
    }, SLIDE_DURATION_MS);

    return true;
  }

  setIntroState(currentIndex);
  updateDragIcon();

  let wheelLock = false;

  pageWrapper.addEventListener("wheel", (e) => {
    e.preventDefault();
    if (wheelLock || isAnimating) return;
    if (Math.abs(e.deltaY) < 25) return;

    wheelLock = true;
    goTo(currentIndex + (e.deltaY > 0 ? 1 : -1));

    window.setTimeout(() => {
      wheelLock = false;
    }, 900);
  }, { passive: false });

  let touchStartY = 0;
  let touchStartedOnSlice = false;

  pageWrapper.addEventListener("touchstart", (e) => {
    touchStartY = e.touches[0].clientY;
    touchStartedOnSlice = Boolean(e.target.closest(".slice-zone"));
  }, { passive: true });

  pageWrapper.addEventListener("touchend", (e) => {
    if (touchStartedOnSlice && !sliceComplete) return;
    const diff = touchStartY - e.changedTouches[0].clientY;
    if (diff > 30) goTo(currentIndex + 1);
    if (diff < -30) goTo(currentIndex - 1);
  }, { passive: true });

  document.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "PageDown") {
      e.preventDefault();
      goTo(currentIndex + 1);
    }

    if (e.key === "ArrowUp" || e.key === "PageUp") {
      e.preventDefault();
      goTo(currentIndex - 1);
    }
  });

  if (dragBar && dragIcon) {
    let isDragging = false;
    const PADDING = 10;

    function getDragInfo() {
      const rect = dragBar.getBoundingClientRect();
      const iconSize = isMobileLayout() ? (dragIcon.offsetWidth || 35) : (dragIcon.offsetHeight || 35);
      const barSize = isMobileLayout() ? rect.width : rect.height;
      const travel = Math.max(0, barSize - iconSize - PADDING * 2);
      return { rect, iconSize, travel };
    }

    function clampPosition(pos) {
      const { travel } = getDragInfo();
      return Math.max(PADDING, Math.min(PADDING + travel, pos));
    }

    function positionToIndex(pos) {
      const { travel } = getDragInfo();
      const ratio = travel > 0 ? (pos - PADDING) / travel : 0;
      return Math.round(ratio * (totalSlides - 1));
    }

    function moveIconFromPointer(clientX, clientY) {
      const { rect, iconSize } = getDragInfo();
      const rawPos = isMobileLayout()
        ? clientX - rect.left - iconSize / 2
        : clientY - rect.top - iconSize / 2;
      const pos = clampPosition(rawPos);

      if (isMobileLayout()) dragIcon.style.left = pos + "px";
      else dragIcon.style.top = pos + "px";

      return pos;
    }

    function startDrag(e, clientX, clientY) {
      isDragging = true;
      dragIcon.style.transition = "none";
      moveIconFromPointer(clientX, clientY);
      e.preventDefault();
      e.stopPropagation();
    }

    function endDrag(e) {
      if (!isDragging) return;

      isDragging = false;
      dragIcon.style.transition = "";

      const currentPos = isMobileLayout()
        ? parseFloat(dragIcon.style.left) || PADDING
        : parseFloat(dragIcon.style.top) || PADDING;

      goTo(positionToIndex(currentPos));
      updateDragIcon();

      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
    }

    dragBar.addEventListener("mousedown", (e) => startDrag(e, e.clientX, e.clientY));
    document.addEventListener("mousemove", (e) => {
      if (!isDragging) return;
      moveIconFromPointer(e.clientX, e.clientY);
      e.preventDefault();
    });
    document.addEventListener("mouseup", endDrag);

    dragBar.addEventListener("touchstart", (e) => {
      startDrag(e, e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: false });
    document.addEventListener("touchmove", (e) => {
      if (!isDragging) return;
      moveIconFromPointer(e.touches[0].clientX, e.touches[0].clientY);
      e.preventDefault();
      e.stopPropagation();
    }, { passive: false });
    document.addEventListener("touchend", endDrag, { passive: false });
  }

  const sliceZone = document.querySelector(".slice-zone");
  const sliceProgress = document.querySelector(".slice-progress");
  let isSlicing = false;
  let sliceStartY = 0;
  let sliceStartTop = 0;

  function isNearSliceLine(clientX) {
    if (!sliceZone) return false;
    const rect = sliceZone.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    return Math.abs(clientX - centerX) <= rect.width * 0.22;
  }

  if (sliceZone && sliceProgress) {
    sliceZone.addEventListener("pointerdown", (e) => {
      if (currentIndex !== PAGE_SLICE_LOCK || sliceComplete) return;
      if (!isNearSliceLine(e.clientX)) return;

      const rect = sliceZone.getBoundingClientRect();
      isSlicing = true;
      sliceStartY = e.clientY;
      sliceStartTop = e.clientY - rect.top;
      sliceProgress.style.top = sliceStartTop + "px";
      sliceProgress.style.height = "0px";
      sliceZone.classList.remove("is-guide-active");
      sliceZone.classList.add("is-dragging");
      sliceZone.setPointerCapture(e.pointerId);
      e.preventDefault();
      e.stopPropagation();
    });

    sliceZone.addEventListener("pointermove", (e) => {
      if (!isSlicing || currentIndex !== PAGE_SLICE_LOCK) return;

      const rect = sliceZone.getBoundingClientRect();
      const dragDistance = Math.max(0, e.clientY - sliceStartY);
      const maxProgress = rect.height - sliceStartTop - 24;
      const progress = Math.min(dragDistance, maxProgress);
      sliceProgress.style.height = progress + "px";

      if (progress >= maxProgress * 0.62) {
        sliceComplete = true;
        isSlicing = false;
        sliceZone.classList.remove("is-dragging");
        sliceZone.classList.add("is-complete");
        sliceProgress.style.height = maxProgress + "px";
      }

      e.preventDefault();
      e.stopPropagation();
    });

    const stopSlice = () => {
      if (!isSlicing) return;
      isSlicing = false;
      sliceZone.classList.remove("is-dragging");

      if (!sliceComplete) {
        sliceProgress.style.height = "0px";
        sliceZone.classList.add("is-guide-active");
      }
    };

    sliceZone.addEventListener("pointerup", stopSlice);
    sliceZone.addEventListener("pointercancel", stopSlice);
    sliceZone.addEventListener("pointerleave", stopSlice);
  }

  const drawCanvas = document.querySelector("#drawCanvas");
  const physicsCanvas = document.querySelector("#physicsCanvas");
  const undoDrawingBtn = document.querySelector("#undoDrawingBtn");
  const submitDrawingBtn = document.querySelector("#submitDrawingBtn");

  if (drawCanvas && physicsCanvas && undoDrawingBtn && submitDrawingBtn && window.Matter) {
    const drawCtx = drawCanvas.getContext("2d");
    const DRAW_COLOR = "#b07848";
    const DRAW_LINE_WIDTH = 4;
    const FALLING_BODY_RADIUS = 93;

    let strokes = [];
    let currentStroke = null;
    let isDrawing = false;

    function resizeDrawCanvas() {
      const rect = drawCanvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      drawCanvas.width = rect.width * dpr;
      drawCanvas.height = rect.height * dpr;
      drawCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      redrawCanvas();
    }

    function redrawCanvas() {
      const rect = drawCanvas.getBoundingClientRect();
      drawCtx.clearRect(0, 0, rect.width, rect.height);
      drawCtx.lineCap = "round";
      drawCtx.lineJoin = "round";
      drawCtx.strokeStyle = DRAW_COLOR;

      strokes.forEach((stroke) => {
        if (stroke.length < 2) return;
        drawCtx.beginPath();
        stroke.forEach((p, i) => {
          drawCtx.lineWidth = p.w;
          if (i === 0) drawCtx.moveTo(p.x, p.y);
          else drawCtx.lineTo(p.x, p.y);
        });
        drawCtx.stroke();
      });
    }

    function getPoint(e) {
      const rect = drawCanvas.getBoundingClientRect();
      const jitter = 1.6;
      return {
        x: e.clientX - rect.left + (Math.random() - 0.5) * jitter,
        y: e.clientY - rect.top + (Math.random() - 0.5) * jitter,
        w: DRAW_LINE_WIDTH + (Math.random() - 0.5) * 1.1
      };
    }

    function startDrawing(e) {
      isDrawing = true;
      currentStroke = [];
      currentStroke.push(getPoint(e));
      strokes.push(currentStroke);
      drawCanvas.setPointerCapture(e.pointerId);
      e.preventDefault();
      e.stopPropagation();
    }

    function draw(e) {
      if (!isDrawing || !currentStroke) return;
      currentStroke.push(getPoint(e));
      redrawCanvas();
      e.preventDefault();
      e.stopPropagation();
    }

    function stopDrawing(e) {
      if (!isDrawing) return;
      isDrawing = false;
      currentStroke = null;
      e.preventDefault();
      e.stopPropagation();
    }

    drawCanvas.addEventListener("pointerdown", startDrawing);
    drawCanvas.addEventListener("pointermove", draw);
    drawCanvas.addEventListener("pointerup", stopDrawing);
    drawCanvas.addEventListener("pointercancel", stopDrawing);
    drawCanvas.addEventListener("pointerleave", stopDrawing);

    undoDrawingBtn.addEventListener("click", (e) => {
      strokes.pop();
      redrawCanvas();
      e.preventDefault();
      e.stopPropagation();
    });

    const { Engine, Render, Runner, World, Bodies, Body } = Matter;
    const engine = Engine.create();
    engine.gravity.y = 0.35;
    const world = engine.world;

    let render;
    let runner;
    let physicsReady = false;

    function setupPhysics() {
      const rect = physicsCanvas.parentElement.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      physicsCanvas.width = rect.width * dpr;
      physicsCanvas.height = rect.height * dpr;

      if (render) {
        Render.stop(render);
        Runner.stop(runner);
        World.clear(world, false);
        Engine.clear(engine);
      }

      render = Render.create({
        canvas: physicsCanvas,
        engine,
        options: {
          width: rect.width,
          height: rect.height,
          pixelRatio: dpr,
          wireframes: false,
          background: "transparent"
        }
      });

      const floor = Bodies.rectangle(rect.width / 2, rect.height + 18, rect.width, 60, {
        isStatic: true,
        render: { visible: false }
      });
      const leftWall = Bodies.rectangle(-30, rect.height / 2, 60, rect.height, {
        isStatic: true,
        render: { visible: false }
      });
      const rightWall = Bodies.rectangle(rect.width + 30, rect.height / 2, 60, rect.height, {
        isStatic: true,
        render: { visible: false }
      });

      World.add(world, [floor, leftWall, rightWall]);
      runner = Runner.create();
      Render.run(render);
      Runner.run(runner, engine);
      physicsReady = true;
    }

    let isSharedDrawingBoardStarted = false;

    function makeDrawingImage() {
      const sourceRect = drawCanvas.getBoundingClientRect();
      const cropCanvas = document.createElement("canvas");
      const cropCtx = cropCanvas.getContext("2d");
      cropCanvas.width = sourceRect.width;
      cropCanvas.height = sourceRect.height;
      cropCtx.lineCap = "round";
      cropCtx.lineJoin = "round";
      cropCtx.strokeStyle = DRAW_COLOR;

      strokes.forEach((stroke) => {
        if (stroke.length < 2) return;
        cropCtx.beginPath();
        stroke.forEach((p, i) => {
          cropCtx.lineWidth = p.w;
          if (i === 0) cropCtx.moveTo(p.x, p.y);
          else cropCtx.lineTo(p.x, p.y);
        });
        cropCtx.stroke();
      });

      return cropCanvas.toDataURL("image/png");
    }

    function getDrawingData() {
      const rect = drawCanvas.getBoundingClientRect();

      return {
        pageId: "hybrid",
        strokes: strokes.map((stroke) => ({
          color: DRAW_COLOR,
          strokeWidth: DRAW_LINE_WIDTH,
          points: stroke.map(({ x, y }) => ({ x, y })),
        })),
        canvasWidth: rect.width,
        canvasHeight: rect.height,
      };
    }

    function dropImage(texture, options = {}) {
      if (!physicsReady) setupPhysics();

      const rect = physicsCanvas.parentElement.getBoundingClientRect();
      const bodyR = FALLING_BODY_RADIUS;
      const xRatio = Math.min(0.82, Math.max(0.18, options.xRatio ?? 0.5));
      const drawingBody = Bodies.circle(rect.width * xRatio, options.startY ?? -80, bodyR, {
        restitution: 0.45,
        friction: 0.8,
        frictionAir: 0.015,
        render: {
          fillStyle: "transparent",
          strokeStyle: "transparent",
          sprite: {
            texture,
            xScale: (bodyR * 2) / drawCanvas.getBoundingClientRect().width,
            yScale: (bodyR * 2) / drawCanvas.getBoundingClientRect().height
          }
        }
      });

      Body.setAngularVelocity(drawingBody, (Math.random() - 0.5) * 0.25);
      World.add(world, drawingBody);
    }

    function resetSharedDrawings() {
      if (!physicsReady) setupPhysics();

      const drawingBodies = world.bodies.filter((body) => !body.isStatic);
      drawingBodies.forEach((body) => World.remove(world, body));

      const ctx = physicsCanvas.getContext("2d");
      ctx.clearRect(0, 0, physicsCanvas.width, physicsCanvas.height);
    }

    function dropDrawing() {
      if (!strokes.length) return;
      dropImage(makeDrawingImage());
    }

    function clearDrawing() {
      strokes = [];
      currentStroke = null;
      redrawCanvas();
    }

    function startSharedDrawingBoard() {
      if (isSharedDrawingBoardStarted) return;
      isSharedDrawingBoardStarted = true;

      initSharedDrawingBoard({
        page: "hybrid",
        submitButton: submitDrawingBtn,
        hasDrawing: () => strokes.length > 0,
        getDrawingData,
        dropImage,
        resetSharedDrawings,
        clearDrawing,
      });
    }

    refreshDrawingPage = () => {
      resizeDrawCanvas();
      setupPhysics();
      startSharedDrawingBoard();
    };

    resizeDrawCanvas();
    setupPhysics();

    window.addEventListener("resize", () => {
      resizeDrawCanvas();
      setupPhysics();
      updateDragIcon();
    });
  }

  const otherImgs = document.querySelectorAll(".other-dessert-img");
  const otherTexts = document.querySelectorAll(".other-text");
  const otherDefault = document.querySelector(".other-default");
  const otherTitle = document.querySelector(".other-title");
  const otherTitleMap = {
    "other-1": "크로플",
    "other-2": "약과쿠키",
    "other-3": "크루키"
  };

  function hideOtherTexts() {
    otherTexts.forEach((text) => text.classList.remove("is-active"));
    otherDefault?.classList.remove("is-hidden");
    if (otherTitle) {
      otherTitle.textContent = "OTHERS";
      otherTitle.classList.remove("is-korean-title");
    }
  }

  function showOtherText(key) {
    otherTexts.forEach((text) => {
      text.classList.toggle("is-active", text.dataset.otherText === key);
    });
    otherDefault?.classList.add("is-hidden");
    if (otherTitle) {
      otherTitle.textContent = otherTitleMap[key] || "OTHERS";
      otherTitle.classList.toggle("is-korean-title", Boolean(otherTitleMap[key]));
    }
  }

  otherImgs.forEach((img) => {
    img.addEventListener("mouseenter", () => showOtherText(img.dataset.other));
    img.addEventListener("mouseleave", hideOtherTexts);
    img.addEventListener("focus", () => showOtherText(img.dataset.other));
    img.addEventListener("blur", hideOtherTexts);
    img.addEventListener("click", (e) => {
      showOtherText(img.dataset.other);
      e.preventDefault();
      e.stopPropagation();
    });
  });
});
