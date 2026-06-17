import "./coffee-sound.js";
import "./site-audio.js";
import { initSharedDrawingBoard } from "./shared-drawing-board.js";

/* =============================================================
   K-DESSERT GENERATER — overload zine.js

   [1] 페이지 번호 상수
   [2] INTRO 그래픽 애니메이션
   [3] 슬라이드 전환 / 페이지별 특수 동작
   [4] 휠 / 터치 / 키보드 이동
   [5] 드래그 바 이동
   [6] PAGE 6 반갈 인터랙션
   [7] PAGE 10 그림판 + Matter.js 낙하
   [8] PAGE 9 OTHER hover/focus 텍스트
   ============================================================= */

document.addEventListener("DOMContentLoaded", () => {
  /* =============================================================
     [1] 페이지 번호 상수
     ============================================================= */
  const PAGE_INTRO = 0;
  const PAGE_WHY_SMALL_LUXURY = 5;
  const PAGE_SLICE_LOCK = 6;
  const PAGE_COME = 9;

  const SLIDE_DURATION_MS = 650;

  const leftTrack = document.querySelector(".left-track");
  const rightTrack = document.querySelector(".right-track");
  const pageWrapper = document.querySelector(".page-wrapper");
  const dragIcon = document.querySelector(".drag-icon");
  const dragBar = document.querySelector(".drag-bar");

  /* PAGE 0 전용 애니메이션 그래픽 */
const introPopScene = document.querySelector(".intro-pop-scene");
const introPhysicsCanvas = document.querySelector("#introPhysicsCanvas");
let introPhysicsStarted = false;
let introPhysicsCleanup = null;

  if (!leftTrack || !rightTrack || !pageWrapper) return;
  window.__kDessertZineReady = true;

  const totalSlides = document.querySelectorAll(".left-slide").length;
  let currentIndex = PAGE_INTRO;
  let isAnimating = false;

  let sliceComplete = false;

  let refreshDrawingPage = () => {};

  function isMobileLayout() {
    return window.matchMedia("(max-width: 768px)").matches;
  }

  /* =============================================================
     [2] INTRO 그래픽 애니메이션
     - PAGE 0에 들어올 때마다 애니메이션을 새로 시작합니다.
     - 실제 1초 딜레이는 CSS animation-delay에서 처리합니다.
     ============================================================= */
  function restartIntroAnimation() {
  if (!introPopScene) return;

  introPhysicsStarted = false;

  if (introPhysicsCleanup) {
    introPhysicsCleanup();
    introPhysicsCleanup = null;
  }

  introPopScene.classList.remove("is-animating", "is-physics-started");

  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      introPopScene.classList.add("is-animating");

      window.setTimeout(() => {
        startIntroPhysics();
      }, 2220);
    });
  });
}

function startIntroPhysics() {
  if (!introPopScene || !introPhysicsCanvas || !window.Matter || introPhysicsStarted) return;

  introPhysicsStarted = true;
  introPopScene.classList.add("is-physics-started");

  const {
    Engine,
    Render,
    Runner,
    Composite,
    Bodies,
    Body
  } = Matter;

  const sceneRect = introPopScene.getBoundingClientRect();
  const canvasRect = introPhysicsCanvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;

  introPhysicsCanvas.width = canvasRect.width * dpr;
  introPhysicsCanvas.height = canvasRect.height * dpr;

  const engine = Engine.create();
  engine.gravity.y = 0.95;

  const render = Render.create({
    canvas: introPhysicsCanvas,
    engine,
    options: {
      width: canvasRect.width,
      height: canvasRect.height,
      pixelRatio: dpr,
      wireframes: false,
      background: "transparent"
    }
  });

  const runner = Runner.create();

  function getCanvasPointFromElement(selector) {
    const el = document.querySelector(selector);
    const rect = el.getBoundingClientRect();

    return {
      x: rect.left - canvasRect.left + rect.width / 2,
      y: rect.top - canvasRect.top + rect.height / 2,
      radius: rect.width / 2
    };
  }

  const points = [
    getCanvasPointFromElement(".intro-filling--left"),
    getCanvasPointFromElement(".intro-filling--right"),
    getCanvasPointFromElement(".intro-filling--top"),
    getCanvasPointFromElement(".intro-filling--bottom")
  ];

  const commonOptions = {
    restitution: 0.88,
    friction: 0.02,
    frictionAir: 0.01,
    density: 0.001,
    render: {
      fillStyle: "#ffc6e3",
      strokeStyle: "transparent"
    }
  };

  const balls = points.map((p) => {
    return Bodies.circle(p.x, p.y, p.radius, commonOptions);
  });

  const sceneLeft = sceneRect.left - canvasRect.left;
  const sceneRight = sceneLeft + sceneRect.width;
  const sceneBottom = sceneRect.top - canvasRect.top + sceneRect.height;

  const floor = Bodies.rectangle(
    (sceneLeft + sceneRight) / 2,
    sceneBottom + 34,
    sceneRect.width * 1.4,
    70,
    {
      isStatic: true,
      render: { visible: false }
    }
  );

  const leftWall = Bodies.rectangle(
    sceneLeft - 80,
    sceneBottom / 2,
    80,
    sceneRect.height * 1.6,
    {
      isStatic: true,
      render: { visible: false }
    }
  );

  const rightWall = Bodies.rectangle(
    sceneRight + 80,
    sceneBottom / 2,
    80,
    sceneRect.height * 1.6,
    {
      isStatic: true,
      render: { visible: false }
    }
  );

  Composite.add(engine.world, [...balls, floor, leftWall, rightWall]);

  Render.run(render);
  Runner.run(runner, engine);

  const velocities = [
    { x: -14, y: -5 },
    { x: 14, y: -4 },
    { x: -10, y: -8 },
    { x: 10, y: -2 }
  ];

  balls.forEach((ball, index) => {
    Body.setVelocity(ball, velocities[index]);
    Body.setAngularVelocity(ball, (Math.random() - 0.5) * 0.25);
  });

  introPhysicsCleanup = () => {
    Render.stop(render);
    Runner.stop(runner);
    Composite.clear(engine.world, false);
    Engine.clear(engine);

    const ctx = render.canvas.getContext("2d");
    ctx.clearRect(0, 0, render.canvas.width, render.canvas.height);

    render.textures = {};
  };
}

  /* =============================================================
     [3] 슬라이드 전환 / 페이지별 특수 동작
     ============================================================= */
  function updateDragIcon() {
    if (!dragIcon || !dragBar) return;

    const isMobile = isMobileLayout();
    const iconSize = isMobile ? (dragIcon.offsetWidth || 35) : (dragIcon.offsetHeight || 40);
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
      !options.fromSliceSuccess &&
      !options.force
    ) {
      return false;
    }

    return true;
  }

  function runPageSpecialActions(index, options = {}) {
    setIntroState(index);

    /* PAGE 0: 들어오면 1초 뒤 시작되는 INTRO 애니메이션을 다시 준비 */
    if (index === PAGE_INTRO) {
      restartIntroAnimation();
    }

   /* PAGE 6: 반갈 페이지에 새로 들어오면 점선 애니메이션 재시작 */
if (index === PAGE_SLICE_LOCK && !options.keepSliceState) {
  sliceComplete = false;
  resetSliceInteraction();

  window.setTimeout(() => {
    sliceZone?.classList.add("is-guide-active");
    }, SLIDE_DURATION_MS + 120);
}

    /* PAGE 9: 그림판 크기 재계산 */
    if (index === PAGE_COME) {
      window.setTimeout(() => {
        refreshDrawingPage();
      }, SLIDE_DURATION_MS + 30);
    }


  }

  function goTo(index, options = {}) {
    if (!canMoveTo(index, options)) return false;

    isAnimating = true;
    const previousIndex = currentIndex;
    currentIndex = index;

    const offset = `translateY(${-currentIndex * 100}%)`;

    /*
      PAGE 5 -> PAGE 6:
      왼쪽 이미지는 같은 grim4-overload.svg이므로 왼쪽 트랙만 즉시 점프시켜
      이미지가 슬라이드되는 느낌을 줄이고, 오른쪽 텍스트만 자연스럽게 넘어가게 합니다.
    */
    const shouldSnapLeftTrack =
      previousIndex === PAGE_WHY_SMALL_LUXURY &&
      currentIndex === PAGE_SLICE_LOCK;

    if (shouldSnapLeftTrack) {
      leftTrack.style.transition = "none";
      leftTrack.style.transform = offset;

      window.requestAnimationFrame(() => {
        leftTrack.style.transition = "";
      });
    } else {
      leftTrack.style.transform = offset;
    }

    rightTrack.style.transform = offset;

    updateDragIcon();
    runPageSpecialActions(index, options);

    window.setTimeout(() => {
      isAnimating = false;
    }, SLIDE_DURATION_MS);

    return true;
  }

  setIntroState(currentIndex);
  updateDragIcon();
  restartIntroAnimation();

  /* =============================================================
     [4] 휠 / 터치 / 키보드 이동
     ============================================================= */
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

  /* =============================================================
     [5] 드래그 바 이동
     ============================================================= */
  if (dragBar && dragIcon) {
    let isDragging = false;
    const PADDING = 10;

    function getDragInfo() {
      const rect = dragBar.getBoundingClientRect();
      const iconSize = isMobileLayout() ? (dragIcon.offsetWidth || 35) : (dragIcon.offsetHeight || 40);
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

      if (isMobileLayout()) {
        dragIcon.style.left = pos + "px";
      } else {
        dragIcon.style.top = pos + "px";
      }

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

    dragBar.addEventListener("mousedown", (e) => {
      startDrag(e, e.clientX, e.clientY);
    });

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

  /* =============================================================
     [6] PAGE 6 반갈 인터랙션
     ============================================================= */
  const sliceZone = document.querySelector(".slice-zone");
  const sliceProgress = document.querySelector(".slice-progress");
  let isSlicing = false;
  let sliceStartY = 0;
  let sliceStartTop = 0;

function resetSliceInteraction() {
  if (!sliceZone || !sliceProgress) return;

  isSlicing = false;
  sliceZone.classList.remove("is-dragging", "is-complete", "is-guide-active");
  sliceProgress.style.height = "0px";
  sliceProgress.style.top = "8%";
}

  function isNearSliceLine(e) {
    if (!sliceZone) return false;

    const rect = sliceZone.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const distanceX = Math.abs(e.clientX - centerX);
    const allowedDistance = Math.max(34, rect.width * 0.12);

    return distanceX <= allowedDistance;
  }

  if (sliceZone && sliceProgress) {
    sliceZone.addEventListener("pointerdown", (e) => {
      if (currentIndex !== PAGE_SLICE_LOCK || sliceComplete) return;
      if (!isNearSliceLine(e)) return;

      isSlicing = true;
      const rect = sliceZone.getBoundingClientRect();

sliceStartY = e.clientY;
sliceStartTop = e.clientY - rect.top;

sliceProgress.style.top = sliceStartTop + "px";
sliceProgress.style.height = "0px";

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
const progress = Math.min(maxProgress, dragDistance);
      /* 충분히 길게 그어야 성공합니다. 너무 쉽게 넘어가지 않도록 70% 기준 유지. */
      const successDistance = rect.height * 0.70;

      sliceProgress.style.height = progress + "px";

      if (dragDistance >= successDistance) {
        isSlicing = false;
        sliceComplete = true;

        sliceZone.classList.remove("is-dragging");
        sliceZone.classList.add("is-complete");
        sliceProgress.style.height = maxProgress + "px";
      }

      e.preventDefault();
      e.stopPropagation();
    });

    function stopSlice(e) {
      if (!isSlicing) return;

      isSlicing = false;
      sliceZone.classList.remove("is-dragging");

      if (!sliceComplete) {
        sliceProgress.style.height = "0px";
      }

      e.preventDefault();
      e.stopPropagation();
    }

    sliceZone.addEventListener("pointerup", stopSlice);
    sliceZone.addEventListener("pointercancel", stopSlice);
    sliceZone.addEventListener("pointerleave", stopSlice);
  }

  /* =============================================================
     [7] PAGE 10 그림판 + Matter.js 낙하
     ============================================================= */
  const drawCanvas = document.querySelector("#drawCanvas");
  const physicsCanvas = document.querySelector("#physicsCanvas");
  const undoDrawingBtn = document.querySelector("#undoDrawingBtn");
  const submitDrawingBtn = document.querySelector("#submitDrawingBtn");

  if (drawCanvas && physicsCanvas && window.Matter) {
    const drawCtx = drawCanvas.getContext("2d");

    const DRAW_COLOR = "#ffc6e3";
    const DRAW_LINE_WIDTH = 4;
    /* PAGE 10 낙하 결과물 크기. 값이 커질수록 왼쪽에 떨어지는 그림이 커집니다. */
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
      const jitter = 1.8;

      const x = e.clientX - rect.left + (Math.random() - 0.5) * jitter;
      const y = e.clientY - rect.top + (Math.random() - 0.5) * jitter;
      const w = DRAW_LINE_WIDTH + (Math.random() - 0.5) * 1.2;

      return { x, y, w };
    }

    function startDrawing(e) {
      isDrawing = true;
      currentStroke = [];

      const p = getPoint(e);
      currentStroke.push(p);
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

    const {
      Engine,
      Render,
      Runner,
      World,
      Bodies,
      Body
    } = Matter;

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

      cropCtx.clearRect(0, 0, cropCanvas.width, cropCanvas.height);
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
        pageId: "overload",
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

      const drawingBody = Bodies.circle(
        rect.width * xRatio,
        options.startY ?? -80,
        bodyR,
        {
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
        }
      );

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
        page: "overload",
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

  /* =============================================================
     [8] PAGE 9 OTHER hover/focus 텍스트
     ============================================================= */
  const otherImgs = document.querySelectorAll(".other-dessert-img");
  const otherTexts = document.querySelectorAll(".other-text");
  const otherDefault = document.querySelector(".other-default");
  const otherTitle = document.querySelector(".other-title");

  /* PAGE 9: data-other 값과 연결되는 소제목 목록입니다. */
  const otherTitleMap = {
    "other-1": "딸기시루",
    "other-2": "요거트 아이스크림의 정석",
    "other-3": "대왕 카스테라",
    "other-4": "맘모스빵",
    "other-5": "연세우유 생크림빵",
    "other-6": "뚱와플"
  };

  function hideOtherTexts() {
    otherTexts.forEach((text) => {
      text.classList.remove("is-active");
    });

    if (otherDefault) {
      otherDefault.classList.remove("is-hidden");
    }

    if (otherTitle) {
      otherTitle.textContent = "OTHER";
      otherTitle.classList.remove("is-korean-title");
    }
  }

  function showOtherText(key) {
    otherTexts.forEach((text) => {
      const isTarget = text.dataset.otherText === key;
      text.classList.toggle("is-active", isTarget);
    });

    if (otherDefault) {
      otherDefault.classList.add("is-hidden");
    }

    if (otherTitle) {
      otherTitle.textContent = otherTitleMap[key] || "OTHER";
      otherTitle.classList.toggle("is-korean-title", Boolean(otherTitleMap[key]));
    }
  }

  otherImgs.forEach((img) => {
    img.addEventListener("mouseenter", () => {
      showOtherText(img.dataset.other);
    });

    img.addEventListener("mouseleave", () => {
      hideOtherTexts();
    });

    img.addEventListener("pointerenter", () => {
      showOtherText(img.dataset.other);
    });

    img.addEventListener("pointerleave", () => {
      hideOtherTexts();
    });

    img.addEventListener("focus", () => {
      showOtherText(img.dataset.other);
    });

    img.addEventListener("blur", () => {
      hideOtherTexts();
    });

    img.addEventListener("click", (e) => {
      showOtherText(img.dataset.other);

      e.preventDefault();
      e.stopPropagation();
    });
  });
});
