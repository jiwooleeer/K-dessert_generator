const COFFEE_SOUNDS = [
  "./audio/coffee_sound1.mov",
  "./audio/coffee_sound2.mov",
  "./audio/coffee_sound3.mov",
];

const COFFEE_GAIN = 8;

let audioContext = null;

function getAudioContext() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioContext) audioContext = new AudioContextClass();
  return audioContext;
}

function pickCoffeeSound() {
  return COFFEE_SOUNDS[Math.floor(Math.random() * COFFEE_SOUNDS.length)];
}

async function playCoffeeSound() {
  const audio = new Audio(pickCoffeeSound());
  audio.preload = "auto";
  audio.volume = 1;

  const context = getAudioContext();
  if (!context) {
    audio.play().catch(() => {});
    return;
  }

  try {
    if (context.state === "suspended") await context.resume();

    const source = context.createMediaElementSource(audio);
    const gain = context.createGain();
    gain.gain.value = COFFEE_GAIN;
    source.connect(gain);
    gain.connect(context.destination);

    audio.addEventListener("ended", () => {
      source.disconnect();
      gain.disconnect();
    }, { once: true });

    await audio.play();
  } catch {
    audio.play().catch(() => {});
  }
}

function findCoffeeTrigger(target) {
  const trigger = target.closest?.("[data-coffee-sound], .coffee-link, .generator-coffee");
  if (trigger) return trigger;

  const image = target.closest?.("img");
  const src = image?.getAttribute("src") || "";
  if (!src.includes("coffee.svg")) return null;

  return image.closest("a, button") || image;
}

document.addEventListener("click", (event) => {
  const trigger = findCoffeeTrigger(event.target);
  if (!trigger) return;

  event.preventDefault();
  playCoffeeSound();
});
