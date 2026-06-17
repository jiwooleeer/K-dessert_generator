import "./coffee-sound.js";
import "./site-audio.js";

const GENERATOR_IMAGE_URLS = import.meta.glob("../image/generater/{before,after}/*.png", {
  eager: true,
  query: "?url",
  import: "default",
});

function getGeneratorImageUrl(folder, name) {
  return GENERATOR_IMAGE_URLS[`../image/generater/${folder}/${name}.png`];
}

const TAG_IMAGES = {
  TEXTURE: "./image/generater/min_button_texture.svg",
  HYBRID: "./image/generater/min_button_hybrid.svg",
  CROSSOVER: "./image/generater/min_button_crossover.svg",
  OVERLOAD: "./image/generater/min_button_overload.svg",
};

const BACKGROUND_IMAGES = [
  "./image/generater/background_grim_1.svg",
  "./image/generater/background_grim_2.svg",
  "./image/generater/background_grim_3.svg",
  "./image/generater/background_grim_4.svg",
  "./image/generater/background_grim_5.svg",
  "./image/generater/background_grim_6.svg",
];

function getPairedGeneratedImageIds() {
  const beforeIds = new Set();
  const afterIds = new Set();

  Object.keys(GENERATOR_IMAGE_URLS).forEach((path) => {
    const match = path.match(/\/(before|after)\/(image\d+)\.png$/);
    if (!match) return;

    const [, folder, id] = match;
    if (folder === "before") beforeIds.add(id);
    if (folder === "after") afterIds.add(id);
  });

  return [...beforeIds]
    .filter((id) => afterIds.has(id))
    .sort((a, b) => Number(a.replace("image", "")) - Number(b.replace("image", "")));
}

const TEMP_TAG_SETS = [
  ["OVERLOAD", "HYBRID"],
  ["TEXTURE", "CROSSOVER"],
  ["HYBRID", "TEXTURE"],
  ["CROSSOVER", "OVERLOAD"],
];

function createGeneratedDessert(id, index) {
  return {
    title: `생성 디저트 ${index + 1}`,
    tags: TEMP_TAG_SETS[index % TEMP_TAG_SETS.length],
    base: "임시 텍스트",
    filling: "임시 텍스트",
    topping: "임시 텍스트",
    background: "디저트 설명은 추후 입력 예정입니다.",
    peak: "피크 설명은 추후 입력 예정입니다.",
    beforeImage: getGeneratorImageUrl("before", id),
    afterImage: getGeneratorImageUrl("after", id),
  };
}

function hasValidImages(dessert) {
  return Boolean(dessert.beforeImage && dessert.afterImage);
}

const desserts = [
  {
    title: "꾸덕 치약크림 약눌레",
    tags: ["TEXTURE", "HYBRID", "CROSSOVER"],
    base: "약과 반죽을 카놀레 틀에 구운 것",
    filling: "치약맛 민트크림",
    topping: "민트 크리스피 슈가",
    background:
      "2027년 익선동의 한 한과 전문 카페가 재고 약과 반죽을 카놀레 틀에 실수로 부어 구운 것이 시작이였다. 여기에 구강청결 디저트를 표방하며 치약 민트크림을 올린 것이 SNS에서 화제가 됐다.",
    peak:
      "2027년 4월, 틱톡 치과 ASMR 계정이 '먹고 나면 양치 안해도 될 것 같다'는 영상을 올린 후 3일 만에 조회수 820만.",
    beforeImage: getGeneratorImageUrl("before", "1"),
    afterImage: getGeneratorImageUrl("after", "1"),
  },
  {
    title: "듬뿍 우황청심원 앙금 모찌빵",
    tags: ["CROSSOVER", "OVERLOAD"],
    base: "찹쌀 모찌빵",
    filling: "우황청심원 앙금",
    topping: "금박",
    background:
      "2039년 수능 시즌, 강남 학원가 골목 카페 사장이 수험생 학부모를 위해 먹는 우황청심원을 큰 쉐프로 개발했다. 찹쌀 모찌 특유의 쫀득함이 긴장을 풀어줄 것 같다는 이유로 입소문이 났고, 금박 토핑이 합격 기원 이미지와 맞아떨어지며 수능 한정 메뉴로 자리잡았다.",
    peak:
      "2039년 11월 수능 당일, 수험생 학부모 커뮤니티에서 '진짜 효과 있나'는 논쟁이 붙으며 밤 카페발 바이럴. 이후 설날 시즌에 재유행.",
    beforeImage: getGeneratorImageUrl("before", "2"),
    afterImage: getGeneratorImageUrl("after", "2"),
  },
  ...getPairedGeneratedImageIds().map(createGeneratedDessert),
].filter(hasValidImages);

const elements = {
  backgroundImage: document.getElementById("dessert-background-image"),
  image: document.getElementById("dessert-image"),
  title: document.getElementById("dessert-title"),
  tags: document.getElementById("dessert-tags"),
  base: document.getElementById("dessert-base"),
  filling: document.getElementById("dessert-filling"),
  topping: document.getElementById("dessert-topping"),
  background: document.getElementById("dessert-background"),
  peak: document.getElementById("dessert-peak"),
  regenerate: document.getElementById("regenerate-button"),
  shell: document.querySelector(".generator-shell"),
};

let currentIndex = 0;
let currentBackgroundIndex = -1;

function pickRandomBackgroundImage() {
  if (BACKGROUND_IMAGES.length < 2) return BACKGROUND_IMAGES[0];

  let nextIndex = currentBackgroundIndex;
  while (nextIndex === currentBackgroundIndex) {
    nextIndex = Math.floor(Math.random() * BACKGROUND_IMAGES.length);
  }

  currentBackgroundIndex = nextIndex;
  return BACKGROUND_IMAGES[nextIndex];
}

function preloadImages() {
  desserts.forEach((dessert) => {
    [dessert.beforeImage, dessert.afterImage].forEach((src) => {
      if (!src) return;
      const image = new Image();
      image.src = src;
    });
  });

  BACKGROUND_IMAGES.forEach((src) => {
    const image = new Image();
    image.src = src;
  });
}

function renderDessert(index) {
  const dessert = desserts[index];
  if (!dessert) return;

  const delay = elements.title.textContent ? 140 : 0;

  elements.shell.classList.add("is-changing");

  window.setTimeout(() => {
    try {
      if (elements.backgroundImage) {
        elements.backgroundImage.src = pickRandomBackgroundImage();
      }

      elements.image.src = dessert.beforeImage;
      elements.image.alt = dessert.title;
      elements.image.classList.remove("is-pop-in");
      void elements.image.offsetWidth;
      elements.image.classList.add("is-pop-in");
      elements.title.textContent = dessert.title;
      elements.base.textContent = dessert.base;
      elements.filling.textContent = dessert.filling;
      elements.topping.textContent = dessert.topping;
      elements.background.textContent = dessert.background;
      elements.peak.textContent = dessert.peak;

      elements.tags.replaceChildren(
        ...dessert.tags.map((tag) => {
          const image = document.createElement("img");
          image.src = TAG_IMAGES[tag];
          image.alt = tag;
          return image;
        })
      );
    } catch (error) {
      console.error("Generator render failed:", error);
    } finally {
      elements.shell.classList.remove("is-changing");
    }
  }, delay);
}

function showAfterImage() {
  if (!desserts[currentIndex]?.afterImage) return;
  elements.image.src = desserts[currentIndex].afterImage;
}

function showBeforeImage() {
  if (!desserts[currentIndex]?.beforeImage) return;
  elements.image.src = desserts[currentIndex].beforeImage;
}

function regenerateDessert() {
  currentIndex = (currentIndex + 1) % desserts.length;
  renderDessert(currentIndex);
}

document.addEventListener("DOMContentLoaded", () => {
  preloadImages();
  renderDessert(currentIndex);

  elements.image.addEventListener("mouseenter", showAfterImage);
  elements.image.addEventListener("mouseleave", showBeforeImage);
  elements.regenerate.addEventListener("click", regenerateDessert);
});
