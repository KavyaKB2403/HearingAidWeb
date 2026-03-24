let audioContext, stream, source;
let gainNode, bassFilter, midFilter, trebleFilter;
let compressor, limiter, highpass, analyser;

let autoMode = false;
let speechMode = false;

const volumeSlider = document.getElementById("volume");
const bassSlider = document.getElementById("bass");
const midSlider = document.getElementById("mid");
const trebleSlider = document.getElementById("treble");

// 🎧 START
document.getElementById("startBtn").onclick = async () => {
  document.getElementById("status").innerText = "Status: Running";

  audioContext = new AudioContext({ latencyHint: "interactive" });

  stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false
    }
  });

  source = audioContext.createMediaStreamSource(stream);

  // 🎯 Analyzer
  analyser = audioContext.createAnalyser();
  analyser.fftSize = 256;

  // 🎯 Filters
  highpass = audioContext.createBiquadFilter();
  highpass.type = "highpass";
  highpass.frequency.value = 100;

  bassFilter = audioContext.createBiquadFilter();
  bassFilter.type = "lowshelf";
  bassFilter.frequency.value = 200;

  midFilter = audioContext.createBiquadFilter();
  midFilter.type = "peaking";
  midFilter.frequency.value = 1000;
  midFilter.Q.value = 1.5;

  trebleFilter = audioContext.createBiquadFilter();
  trebleFilter.type = "highshelf";
  trebleFilter.frequency.value = 3000;

  // 🎯 Compressor
  compressor = audioContext.createDynamicsCompressor();
  compressor.threshold.value = -45;
  compressor.knee.value = 30;
  compressor.ratio.value = 8;
  compressor.attack.value = 0.003;
  compressor.release.value = 0.25;

  // 🎯 Gain
  gainNode = audioContext.createGain();
  gainNode.gain.value = 1;

  // 🎯 Limiter
  limiter = audioContext.createDynamicsCompressor();
  limiter.threshold.value = -10;
  limiter.ratio.value = 20;

  // 🔗 PIPELINE
  source.connect(analyser);
  analyser.connect(highpass);
  highpass.connect(bassFilter);
  bassFilter.connect(midFilter);
  midFilter.connect(trebleFilter);
  trebleFilter.connect(compressor);
  compressor.connect(gainNode);
  gainNode.connect(limiter);
  limiter.connect(audioContext.destination);

  autoGainControl();
  speechEnhancement();
};

// 🛑 STOP
document.getElementById("stopBtn").onclick = () => {
  document.getElementById("status").innerText = "Status: Stopped";

  if (stream) stream.getTracks().forEach(track => track.stop());
  if (audioContext) audioContext.close();

  audioContext = null;
};

// 🎚️ SLIDERS (SAFE CLAMP)
volumeSlider.oninput = () => {
  if (gainNode) gainNode.gain.value = Math.min(volumeSlider.value, 4);
};

bassSlider.oninput = () => {
  if (bassFilter) bassFilter.gain.value = bassSlider.value;
};

midSlider.oninput = () => {
  if (midFilter) midFilter.gain.value = Math.min(midSlider.value, 20);
};

trebleSlider.oninput = () => {
  if (trebleFilter) trebleFilter.gain.value = trebleSlider.value;
};

// ⚡ MODES
function setMode(mode) {
  if (!gainNode) return;

  if (mode === "conversation") {
    bassFilter.gain.value = -5;
    midFilter.gain.value = 10;
    trebleFilter.gain.value = 2;
    gainNode.gain.value = 2;
  }

  if (mode === "tv") {
    bassFilter.gain.value = 0;
    midFilter.gain.value = 8;
    trebleFilter.gain.value = 5;
    gainNode.gain.value = 2.2;
  }

  if (mode === "outdoor") {
    bassFilter.gain.value = -10;
    midFilter.gain.value = 12;
    trebleFilter.gain.value = 3;
    gainNode.gain.value = 2.5;
  }

  volumeSlider.value = gainNode.gain.value;
  bassSlider.value = bassFilter.gain.value;
  midSlider.value = midFilter.gain.value;
  trebleSlider.value = trebleFilter.gain.value;
}

// 🤖 TOGGLES
document.getElementById("autoBtn").onclick = () => {
  autoMode = !autoMode;
  autoBtn.style.background = autoMode ? "#22c55e" : "#334155";
};

document.getElementById("speechBtn").onclick = () => {
  speechMode = !speechMode;
  speechBtn.style.background = speechMode ? "#22c55e" : "#334155";
};

// 🔊 AUTO GAIN
function autoGainControl() {
  if (!analyser || !gainNode) return;

  if (autoMode) {
    const data = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteTimeDomainData(data);

    let sum = 0;
    for (let i = 0; i < data.length; i++) {
      let val = (data[i] - 128) / 128;
      sum += val * val;
    }

    let rms = Math.sqrt(sum / data.length);

    if (rms < 0.02) gainNode.gain.value = Math.min(gainNode.gain.value + 0.01, 4);
    else if (rms > 0.08) gainNode.gain.value = Math.max(gainNode.gain.value - 0.01, 1);
  }

  requestAnimationFrame(autoGainControl);
}

// 🧠 SPEECH MODE
function speechEnhancement() {
  if (!analyser || !midFilter) return;

  if (speechMode) {
    const data = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(data);

    let energy = 0;
    for (let i = 10; i < 50; i++) energy += data[i];

    let avg = energy / 40;

    if (avg > 50)
      midFilter.gain.value = Math.min(midFilter.gain.value + 0.2, 18);
    else
      midFilter.gain.value = Math.max(midFilter.gain.value - 0.2, 5);
  }

  requestAnimationFrame(speechEnhancement);
}