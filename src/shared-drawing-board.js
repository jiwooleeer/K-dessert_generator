import { getFirebaseServices } from "./firebase.js";

const DRAWINGS_COLLECTION = "sharedDrawings";
const CLIENT_ID_KEY = "k-dessert-drawing-client-id";
const SAVE_ERROR_MESSAGE = "저장 실패";
const INITIAL_DROP_INTERVAL_MS = 180;
const initializedSubmitButtons = new WeakSet();

function getClientId() {
  const savedId = localStorage.getItem(CLIENT_ID_KEY);
  if (savedId) return savedId;

  const nextId = crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`;
  localStorage.setItem(CLIENT_ID_KEY, nextId);
  return nextId;
}

function createStatusElement(submitButton) {
  const status = document.createElement("span");
  status.setAttribute("aria-live", "polite");
  status.setAttribute("role", "status");
  status.className = "draw-save-status";
  status.style.cssText = [
    "position:absolute",
    "left:50%",
    "bottom:7.8%",
    "transform:translateX(-50%)",
    "z-index:4",
    "display:inline-flex",
    "align-items:center",
    "justify-content:center",
    "min-width:5.2em",
    "padding:4px 8px",
    "font-size:14px",
    "line-height:1.2",
    "color:#d24b4b",
    "background:rgba(255,255,255,0.88)",
    "border:1px solid rgba(210,75,75,0.35)",
    "border-radius:999px",
    "opacity:0",
    "transition:opacity 160ms ease",
    "pointer-events:none",
  ].join(";");

  submitButton.insertAdjacentElement("afterend", status);
  return status;
}

function showStatus(status, message) {
  if (!status) return;
  status.textContent = message;
  status.style.opacity = message ? "1" : "0";
}

function sanitizeDrawingData(data) {
  if (!data || !Array.isArray(data.strokes)) return null;

  return {
    pageId: data.pageId || data.page || "unknown",
    strokes: data.strokes
      .map((stroke) => ({
        color: stroke.color || "#000000",
        strokeWidth: Number(stroke.strokeWidth) || 4,
        points: Array.isArray(stroke.points)
          ? stroke.points
              .map((point) => ({
                x: Number(point.x),
                y: Number(point.y),
              }))
              .filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y))
          : [],
      }))
      .filter((stroke) => stroke.points.length >= 2),
    canvasWidth: Number(data.canvasWidth) || 1,
    canvasHeight: Number(data.canvasHeight) || 1,
  };
}

function drawingToDataUrl(drawing) {
  const data = sanitizeDrawingData(drawing);
  if (!data || data.strokes.length === 0) return "";

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  canvas.width = data.canvasWidth;
  canvas.height = data.canvasHeight;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  data.strokes.forEach((stroke) => {
    ctx.beginPath();
    ctx.strokeStyle = stroke.color;
    ctx.lineWidth = stroke.strokeWidth;

    stroke.points.forEach((point, index) => {
      if (index === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    });

    ctx.stroke();
  });

  return canvas.toDataURL("image/png");
}

export async function initSharedDrawingBoard(options) {
  const {
    page,
    pageId = page,
    submitButton,
    hasDrawing,
    getDrawingData,
    dropImage,
    resetSharedDrawings,
    clearDrawing,
    onSubmitStart,
    onSubmitEnd,
  } = options;

  if (!submitButton || !getDrawingData || !dropImage) return;
  if (initializedSubmitButtons.has(submitButton)) return;
  initializedSubmitButtons.add(submitButton);
  console.log("[sharedDrawings] init");

  const clientId = getClientId();
  const status = createStatusElement(submitButton);
  const renderedDrawingIds = new Set();
  let hasRenderedInitialSnapshot = false;
  let isSaving = false;

  const { db, firestore } = await getFirebaseServices();
  const drawingsRef = firestore.collection(db, DRAWINGS_COLLECTION);
  const drawingsQuery = firestore.query(drawingsRef, firestore.orderBy("createdAt", "asc"));

  firestore.onSnapshot(
    drawingsQuery,
    (snapshot) => {
      console.log("[sharedDrawings] snapshot size:", snapshot.docs.length);
      const isInitialSnapshot = !hasRenderedInitialSnapshot;

      if (isInitialSnapshot && snapshot.docs.length > 0) {
        console.log("[sharedDrawings] render existing drawings on load");
      }

      const nextDocs = snapshot.docs.filter((doc) => !renderedDrawingIds.has(doc.id));

      nextDocs.forEach((doc, index) => {
        console.log("sharedDrawings doc id:", doc.id);
        renderedDrawingIds.add(doc.id);

        const texture = drawingToDataUrl(doc.data());
        if (!texture) return;

        const delay = isInitialSnapshot ? index * INITIAL_DROP_INTERVAL_MS : 0;
        window.setTimeout(() => {
          dropImage(texture, {
            xRatio: 0.42 + (index % 5) * 0.04,
            startY: isInitialSnapshot ? -150 : -90,
          });
        }, delay);
      });

      hasRenderedInitialSnapshot = true;
    },
    (error) => {
      console.error("Firestore drawing subscribe failed:", error);
      showStatus(status, SAVE_ERROR_MESSAGE);
    }
  );

  submitButton.addEventListener("click", async () => {
    if (isSaving) return;
    if (hasDrawing && !hasDrawing()) return;

    const drawingData = sanitizeDrawingData(getDrawingData());
    if (!drawingData) return;

    isSaving = true;
    showStatus(status, "");
    onSubmitStart?.();

    try {
      await firestore.addDoc(drawingsRef, {
        ...drawingData,
        pageId,
        clientId,
        createdAt: firestore.serverTimestamp(),
      });

      clearDrawing?.();
    } catch (error) {
      console.error("Firestore drawing save failed:", error);
      showStatus(status, SAVE_ERROR_MESSAGE);
    } finally {
      isSaving = false;
      onSubmitEnd?.();
    }
  });
}
