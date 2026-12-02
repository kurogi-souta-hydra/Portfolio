import {
  GestureRecognizer,
  FilesetResolver
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/vision_bundle.mjs";

const camera = document.querySelector("#camera");
const result = document.querySelector("#result");
const score = document.querySelector("#score");
const status = document.querySelector("#status");
const startButton = document.querySelector("#start");
const stopButton = document.querySelector("#stop");

let recognizer;
let stream;
let running = false;
let frameId;
let lastTime = -1;

// 効果音を再生する関数
function playSound(soundFile) {
  const audio = new Audio(soundFile);
  audio.play();
}

// AIモデルの準備
async function setupAI() {

  const vision =
    await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm"
    );

  recognizer =
    await GestureRecognizer.createFromOptions(vision, {

      baseOptions: {
        modelAssetPath:
          "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task"
      },

      runningMode: "VIDEO",
      numHands: 1

    });

}

// カメラの起動
async function startCamera() {

  if (running) return;

  startButton.disabled = true;
  stopButton.disabled = true;

  try {

    status.textContent = "AIモデルを準備しています…";

    if (!recognizer) {
      await setupAI();
    }

    stream =
      await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user"
        },
        audio: false
      });

    camera.srcObject = stream;
    await camera.play();

    lastTime = -1;
    running = true;

    status.textContent = "カメラ起動中";
    stopButton.disabled = false;

    detectGesture();

  } catch (error) {

    stopCamera();
    status.textContent = error.message;
    console.error(error);

  }

}

// AIによるジェスチャー認識
function detectGesture() {

  if (!running) return;

  if (
    camera.readyState >= 2 &&
    camera.currentTime !== lastTime
  ) {

    lastTime = camera.currentTime;

    const prediction =
      recognizer.recognizeForVideo(
        camera,
        performance.now()
      );

    const hand = prediction.gestures[0]?.[0];

    if (hand) {

      const gesture = hand.categoryName;

      // 認識結果を表示
      if (gesture === "Closed_Fist") {
        result.textContent = "✊ グー";
        document.body.style.backgroundColor = "#FF6B6B"; // 背景色の変更
        document.body.style.color = "#FFFFFF"; // 文字色の変更
        video.src = "img/janken_gu.png"; // 画像を切り替える
        playSound("sounds/kei_2020_グー！.mp3"); // 効果音を鳴らす
      } else if (gesture === "Victory") {
        result.textContent = "✌️ チョキ";
        document.body.style.backgroundColor = "#4D96FF"; // 背景色の変更
        document.body.style.color = "#FFFFFF"; // 文字色の変更
        video.src = "img/janken_choki.png"; // 画像を切り替える
        playSound("sounds/kei_2020_チョキ！.mp3"); // 効果音を鳴らす
      } else if (gesture === "Open_Palm") {
        result.textContent = "✋ パー";
        document.body.style.backgroundColor = "#6BCB77"; // 背景色の変更
        document.body.style.color = "#1B4332"; // 文字色の変更
        video.src = "img/janken_pa.png"; // 画像を切り替える
        playSound("sounds/kei_2020_パー！.mp3"); // 効果音を鳴らす
      } else if (gesture === "Thumb_Up") {
        result.textContent = "👍 いいね";
        document.body.style.backgroundColor = "#FFD93D"; // 背景色の変更
        document.body.style.color = "#333333"; // 文字色の変更
      } else if (gesture === "Thumb_Down") {
        result.textContent = "👎 よくない";
        document.body.style.backgroundColor = "#845EC2"; // 背景色の変更
        document.body.style.color = "#FFFFFF"; // 文字色の変更
      } else if (gesture === "Pointing_Up") {
        result.textContent = "☝️ 人差し指";
        document.body.style.backgroundColor = "#FF9F43"; // 背景色の変更
        document.body.style.color = "#333333"; // 文字色の変更
      } else if (gesture === "ILoveYou") {
        result.textContent = "🤟 I LOVE YOU";
        document.body.style.backgroundColor = "#FF6FAE"; // 背景色の変更
        document.body.style.color = "#FFFFFF"; // 文字色の変更
      } else {
        result.textContent = gesture;
        document.body.style.backgroundColor = ""; // 背景色のリセット
        document.body.style.color = ""; // 文字色のリセット
      }

      score.textContent =
        Math.round(hand.score * 100) + "%";

    } else {

      result.textContent = "未認識";
      score.textContent = "";

    }

  }

  frameId = requestAnimationFrame(detectGesture);

}

// カメラ停止
function stopCamera() {

  running = false;

  cancelAnimationFrame(frameId);

  if (stream) {
    stream.getTracks().forEach(track => track.stop());
    stream = null;
  }

  camera.srcObject = null;

  result.textContent = "未認識";
  score.textContent = "";
  status.textContent = "カメラ停止中";

  startButton.disabled = false;
  stopButton.disabled = true;

}

startButton.addEventListener("click", startCamera);
stopButton.addEventListener("click", stopCamera);

stopButton.disabled = true;
