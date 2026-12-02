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
const hands = ["✊ グー", "✌️ チョキ", "✋ パー"];

let recognizer;
let stream;
let running = false;
let frameId;
let lastTime = -1;
let player = "";
let wins = 0;
let losses = 0;
let draws = 0;

// 効果音を再生する関数
function playSound(soundFile) {
  const audio = new Audio(soundFile);
  audio.play();
}

// プレイヤーの手の形を更新する関数
function updatePlayer(gesture) {
  if (gesture === "Closed_Fist") {
    player = "✊ グー";
  } else if (gesture === "Victory") {
    player = "✌️ チョキ";
  } else if (gesture === "Open_Palm") {
    player = "✋ パー";
  } else {
    player = "";
  }
  document.querySelector("#playerHand").textContent = player || "未認識";
}

// コンピュータの手の形をランダムに取得する関数
function getComputerHand() {
  const index =
    Math.floor(Math.random() * hands.length);
  return hands[index];
}

// 勝敗を判定する関数
function judge(player, computer) {
  if (player === computer) {
    document.body.style.backgroundColor = "#FFF3CD"; // 背景色の変更
    return "あいこ";
  } else if (
    (player === "✊ グー" && computer === "✌️ チョキ") ||
    (player === "✌️ チョキ" && computer === "✋ パー") ||
    (player === "✋ パー" && computer === "✊ グー")
  ) {
    document.body.style.color = "green"; // 文字色の変更
    document.body.style.backgroundColor = "#F1F8E9 "; // 背景色の変更
    return "勝ち";
  } else {
    document.body.style.color = "red"; // 文字色の変更
    document.body.style.backgroundColor = "#F8D7DA"; // 背景色の変更
    return "負け";
  }
}

// ゲームを実行する関数
function playGame() {
  // プレイヤーの手が有効か確認する
  if (player === "") {
    alert("グー・チョキ・パーを出してください");
    return;
  }
  // コンピューターの手を決定する
  const computer = getComputerHand();
  // 勝敗を判定する
  const outcome = judge(player, computer);
  // コンピューターの手を表示する
  document.querySelector("#computerHand").textContent = computer;
  // 勝敗を表示する
  document.querySelector("#battleResult").textContent = outcome;
  // スコアを更新する
  updateScore(outcome);
}

// 「じゃんけん」ボタンがクリックされたときにゲームを実行する
document.querySelector("#battleButton")
  .addEventListener("click", playGame);

// スコアを更新する関数
function updateScore(outcome) {
  if (outcome === "勝ち") {
    wins++;
  } else if (outcome === "負け") {
    losses++;
  } else if (outcome === "あいこ") {
    draws++;
  }
  showScore();
  saveScore();
}

// スコアを表示する関数
function showScore() {
  document.querySelector("#winCount").textContent = wins;
  document.querySelector("#loseCount").textContent = losses;
  document.querySelector("#drawCount").textContent = draws;
  document.querySelector("#winRate").textContent = getWinRate();
}

// 「スコアをリセット」ボタンがクリックされたときにスコアをリセットする
document.querySelector("#resetScore")
  .addEventListener("click", function () {
    wins = 0;
    losses = 0;
    draws = 0;
    getWinRate();
    saveScore();
    showScore();
    document.querySelector("#computerHand").textContent = "未選択";
    document.querySelector("#battleResult").textContent = "対戦待ち";
  });

// テスト用のボタンがクリックされたときにプレイヤーの手を更新する
document.querySelector("#testRock")
  .addEventListener("click", function () {
    if (running) return;
    updatePlayer("Closed_Fist");
  });
document.querySelector("#testScissors")
  .addEventListener("click", function () {
    if (running) return;
    updatePlayer("Victory");
  });
document.querySelector("#testPaper")
  .addEventListener("click", function () {
    if (running) return;
    updatePlayer("Open_Palm");
  });

// 勝率を計算する関数
function getWinRate() {
  const total = wins + losses;
  if (total === 0) {
    return 0;
  }
  return Math.round(wins / total * 100);
}

// スコアを保存する関数
function saveScore() {
  const scores = {
    wins: wins,
    losses: losses,
    draws: draws
  };
  localStorage.setItem(
    "jankenScores",
    JSON.stringify(scores)
  );
}

// ページを開いたときにloadScore()を実行する
window.addEventListener("load", loadScore);

// スコアを読み込む関数
function loadScore() {
  const data =
    localStorage.getItem("jankenScores");
  if (data === null) return;
  const scores = JSON.parse(data);
  wins = scores.wins;
  losses = scores.losses;
  draws = scores.draws;
  showScore();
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
      updatePlayer(gesture);

      // 認識結果を表示
      if (gesture === "Closed_Fist") {
        result.textContent = "✊ グー";
        // document.body.style.backgroundColor = "#FF6B6B"; // 背景色の変更
        // document.body.style.color = "#FFFFFF"; // 文字色の変更
        // video.src = "img/janken_gu.png"; // 画像を切り替える
        // playSound("sounds/kei_2020_グー！.mp3"); // 効果音を鳴らす
      } else if (gesture === "Victory") {
        result.textContent = "✌️ チョキ";
        // document.body.style.backgroundColor = "#4D96FF"; // 背景色の変更
        // document.body.style.color = "#FFFFFF"; // 文字色の変更
        // video.src = "img/janken_choki.png"; // 画像を切り替える
        // playSound("sounds/kei_2020_チョキ！.mp3"); // 効果音を鳴らす
      } else if (gesture === "Open_Palm") {
        result.textContent = "✋ パー";
        // document.body.style.backgroundColor = "#6BCB77"; // 背景色の変更
        // document.body.style.color = "#1B4332"; // 文字色の変更
        // video.src = "img/janken_pa.png"; // 画像を切り替える
        // playSound("sounds/kei_2020_パー！.mp3"); // 効果音を鳴らす
      } else if (gesture === "Thumb_Up") {
        result.textContent = "👍 いいね";
        // document.body.style.backgroundColor = "#FFD93D"; // 背景色の変更
        // document.body.style.color = "#333333"; // 文字色の変更
      } else if (gesture === "Thumb_Down") {
        result.textContent = "👎 よくない";
        // document.body.style.backgroundColor = "#845EC2"; // 背景色の変更
        // document.body.style.color = "#FFFFFF"; // 文字色の変更
      } else if (gesture === "Pointing_Up") {
        result.textContent = "☝️ 人差し指";
        // document.body.style.backgroundColor = "#FF9F43"; // 背景色の変更
        // document.body.style.color = "#333333"; // 文字色の変更
      } else if (gesture === "ILoveYou") {
        result.textContent = "🤟 I LOVE YOU";
        // document.body.style.backgroundColor = "#FF6FAE"; // 背景色の変更
        // document.body.style.color = "#FFFFFF"; // 文字色の変更
      } else {
        result.textContent = gesture;
        // document.body.style.backgroundColor = ""; // 背景色のリセット
        // document.body.style.color = ""; // 文字色のリセット
      }

      score.textContent =
        Math.round(hand.score * 100) + "%";

    } else {

      result.textContent = "未認識";
      score.textContent = "";
      updatePlayer("");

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
  updatePlayer("");

  startButton.disabled = false;
  stopButton.disabled = true;

}

startButton.addEventListener("click", startCamera);
stopButton.addEventListener("click", stopCamera);

stopButton.disabled = true;
