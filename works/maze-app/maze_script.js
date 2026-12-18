const canvas = document.getElementById("maze-canvas"); // HTMLのcanvas要素を取得し、迷路を描画するためのコンテキストを取得します。
const ctx = canvas.getContext("2d"); // 2D描画コンテキストを取得します。

const timerDisplay = document.getElementById("timer"); // タイマー表示要素を取得します。
const keyDisplay = document.getElementById("key-count"); // キー数表示要素を取得します。
const scoreDisplay = document.getElementById("score"); // スコア表示要素を取得します。
const messageDisplay = document.getElementById("game-message"); // ゲームメッセージ表示要素を取得します。

const startButton = document.getElementById("start-button"); // ゲーム開始ボタンを取得します。
const restartButton = document.getElementById("restart-button"); // ゲーム再開ボタンを取得します。
const mazeBgm = document.getElementById("maze-bgm"); // 迷路のBGMを取得します。
mazeBgm.volume = 0.05; // BGMの音量を5%に設定します。

const SIZE = 21; // 迷路のサイズを定義します。奇数である必要があります。
const CELL_SIZE = 600 / SIZE; // 迷路のセルのサイズを計算します。キャンバスの幅を迷路のサイズで割ることで、各セルの幅と高さを決定します。

let maze = []; // 迷路の通路と壁を格納する二次元配列です。
let player = { x: 1, y: 1 }; // プレイヤーの開始位置です。
let goal = { x: SIZE - 2, y: SIZE - 2 }; // ゴールの開始位置です。
let key = { x: 0, y: 0 }; // 鍵の開始位置です。

let hasKey = false; // 鍵を取得しているかを管理します。
let isPlaying = false; // ゲームが進行中かを管理します。
let isCleared = false; // ゲームをクリアしたかを管理します。

let elapsedTime = 0; // 経過時間を秒数で管理します。
let moveCount = 0; // プレイヤーの移動回数を管理します。
let timerInterval = null; // タイマー停止に使用するタイマーIDです。

canvas.width = 600; // キャンバスの幅を600ピクセルに設定します。
canvas.height = 600; // キャンバスの高さを600ピクセルに設定します。

function generateMaze() { // 新しい迷路を生成してゲーム状態を初期化します。
    maze = []; // 新しい迷路を格納する配列を空にします。

    for (let y = 0; y < SIZE; y++) { // y方向の各行を処理します。
        maze[y] = []; // 各行を格納する配列を作成します。

        for (let x = 0; x < SIZE; x++) { // x方向の各セルを処理します。
            maze[y][x] = 1; // すべてのセルを壁として初期化します。
        }
    }

    const stack = [{ x: 1, y: 1 }]; // 深さ優先探索の探索経路を保存します。

    maze[1][1] = 0; // プレイヤーの開始位置を通路にします。

    const directions = [ // 上下左右へ2マス進む方向を定義します。
        { x: 0, y: -2 },
        { x: 0, y: 2 },
        { x: -2, y: 0 },
        { x: 2, y: 0 }
    ];

    while (stack.length > 0) { // スタックが空になるまで探索します。
        const current = stack[stack.length - 1]; // 現在探索中のセルを取得します。

        const shuffledDirections = [...directions] // 移動方向の候補をコピーします。
            .sort(() => Math.random() - 0.5); // 移動方向をランダムな順に並べ替えます。

        let carved = false; // 新しい通路を掘れたかを記録します。

        for (const direction of shuffledDirections) { // ランダムな方向を順に確認します。
            const nx = current.x + direction.x; // 移動先のx座標を計算します。
            const ny = current.y + direction.y; // 移動先のy座標を計算します。

            if ( // 移動先が迷路内の未探索の壁かを確認します。
                nx > 0 &&
                nx < SIZE - 1 &&
                ny > 0 &&
                ny < SIZE - 1 &&
                maze[ny][nx] === 1
            ) {
                maze[current.y + direction.y / 2] // 現在地と移動先の間のセルを取得します。
                    [current.x + direction.x / 2] = 0; // 間の壁を通路にします。

                maze[ny][nx] = 0; // 移動先のセルを通路にします。

                stack.push({ x: nx, y: ny }); // 移動先をスタックへ追加します。

                carved = true; // 通路を掘れたことを記録します。
                break; // このセルの方向確認を終了します。
            }
        }

        if (!carved) { // 掘れる方向が残っていないかを確認します。
            stack.pop(); // 行き止まりのセルをスタックから削除します。
        }
    }

    player = { x: 1, y: 1 }; // プレイヤーを開始位置へ戻します。
    goal = { x: SIZE - 2, y: SIZE - 2 }; // ゴールを右下から内側へ設定します。

    placeKey(); // 鍵をランダムな通路へ配置します。

    hasKey = false; // 鍵の所持状態をリセットします。
    isCleared = false; // クリア状態をリセットします。
    elapsedTime = 0; // 経過時間をリセットします。
    moveCount = 0; // 移動回数をリセットします。

    updateInfo(); // 表示情報を初期値へ更新します。
    drawMaze(); // 生成した迷路を描画します。
}

function placeKey() { // 鍵を配置できる通路候補を探します。
    const candidates = []; // 候補座標を格納する配列です。

    for (let y = 1; y < SIZE - 1; y++) { // 外周を除いたy方向を処理します。
        for (let x = 1; x < SIZE - 1; x++) { // 外周を除いたx方向を処理します。
            if ( // 通路かつ開始位置とゴール以外かを確認します。
                maze[y][x] === 0 &&
                !(x === player.x && y === player.y) &&
                !(x === goal.x && y === goal.y)
            ) {
                candidates.push({ x, y }); // 値を候補配列へ追加します。
            }
        }
    }

    key = candidates[ // 候補配列からランダムな要素を選びます。
        Math.floor(Math.random() * candidates.length)
    ];
}

function drawMaze() { // 迷路とキャラクターをキャンバスへ描画します。
    ctx.clearRect(0, 0, canvas.width, canvas.height); // 前回の描画内容を消去します。

    for (let y = 0; y < SIZE; y++) { // y方向の各セルを処理します。
        for (let x = 0; x < SIZE; x++) { // x方向の各セルを処理します。
            const px = x * CELL_SIZE; // セルの左上x座標を計算します。
            const py = y * CELL_SIZE; // セルの左上y座標を計算します。

            if (maze[y][x] === 1) { // 壁のセルかを確認します。
                ctx.fillStyle = "#374151"; // 壁は濃い灰色で塗ります。
            } else {
                ctx.fillStyle = "#111827"; // 通路は暗い紺色で塗ります。
            }

            ctx.fillRect( // セルを塗りつぶした四角として描画します。
                px,
                py,
                CELL_SIZE,
                CELL_SIZE
            );

            ctx.strokeStyle = "#1f2937"; // セルの輪郭線の色を設定します。
            ctx.lineWidth = 1; // 輪郭線の太さを1ピクセルにします。

            ctx.strokeRect( // セルの輪郭線を描画します。
                px,
                py,
                CELL_SIZE,
                CELL_SIZE
            );
        }
    }

    drawKey(); // 鍵を描画します。
    drawGoal(); // ゴールを描画します。
    drawPlayer(); // プレイヤーを描画します。
}

function drawKey() { // 鍵をキャンバスへ描画します。
    if (hasKey) return; // 鍵を取得済みなら描画しません。

    const x = key.x * CELL_SIZE + CELL_SIZE / 2; // 鍵のセル中央x座標です。
    const y = key.y * CELL_SIZE + CELL_SIZE / 2; // 鍵のセル中央y座標です。

    ctx.fillStyle = "#facc15"; // 鍵は黄色で塗ります。
    ctx.beginPath(); // 円を描くパスを開始します。
    ctx.arc(x, y, CELL_SIZE * 0.25, 0, Math.PI * 2); // 鍵を円として描きます。
    ctx.fill(); // 円の内側を塗りつぶします。
}

function drawGoal() { // ゴールマスをキャンバスへ描画します。
    const x = goal.x * CELL_SIZE; // ゴールセルのx座標です。
    const y = goal.y * CELL_SIZE; // ゴールセルのy座標です。

    ctx.fillStyle = "#16a34a"; // ゴールは緑色で塗ります。

    ctx.fillRect( // ゴールセルを緑色の四角で塗ります。
        x + 3,
        y + 3,
        CELL_SIZE - 6,
        CELL_SIZE - 6
    );

    ctx.fillStyle = "#ffffff"; // ゴール文字は白色にします。
    ctx.font = `${CELL_SIZE * 0.55}px Arial`; // G文字のサイズを設定します。
    ctx.textAlign = "center"; // G文字を水平方向中央揃えにします。
    ctx.textBaseline = "middle"; // G文字を垂直方向中央揃えにします。

    ctx.fillText( // ゴールを示すG文字を描画します。
        "G",
        x + CELL_SIZE / 2,
        y + CELL_SIZE / 2
    );
}

function drawPlayer() { // プレイヤーをキャンバスへ描画します。
    const x = player.x * CELL_SIZE + CELL_SIZE / 2; // プレイヤーの中央x座標です。
    const y = player.y * CELL_SIZE + CELL_SIZE / 2; // プレイヤーの中央y座標です。

    ctx.fillStyle = "#38bdf8"; // プレイヤーは水色で塗ります。

    ctx.beginPath(); // 円を描くパスを開始します。
    ctx.arc( // プレイヤーを円として描きます。
        x,
        y,
        CELL_SIZE * 0.35,
        0,
        Math.PI * 2
    );

    ctx.fill(); // 円の内側を塗りつぶします。

    ctx.strokeStyle = "#ffffff"; // プレイヤーの輪郭は白色にします。
    ctx.lineWidth = 2; // 輪郭線の太さを2ピクセルにします。
    ctx.stroke(); // プレイヤーの輪郭線を描画します。
}

function movePlayer(dx, dy) { // 指定方向へプレイヤーを移動させます。
    if (!isPlaying || isCleared) return; // 非進行中またはクリア後は移動しません。

    const nextX = player.x + dx; // 移動先のx座標を計算します。
    const nextY = player.y + dy; // 移動先のy座標を計算します。

    if ( // 移動先が迷路の範囲外かを確認します。
        nextX < 0 ||
        nextX >= SIZE ||
        nextY < 0 ||
        nextY >= SIZE
    ) {
        return; // 範囲外なら移動を中止します。
    }

    if (maze[nextY][nextX] === 1) { // 移動先が壁かを確認します。
        return; // 壁なら移動を中止します。
    }

    player.x = nextX; // プレイヤーのx座標を更新します。
    player.y = nextY; // プレイヤーのy座標を更新します。

    moveCount++; // 移動回数を1増やします。

    checkKey(); // 移動後に鍵を取得できたか確認します。
    checkGoal(); // 移動後にゴールへ到達したか確認します。

    updateInfo(); // 表示情報を最新状態へ更新します。
    drawMaze(); // 移動後の迷路を再描画します。
}

function checkKey() { // プレイヤーが鍵を取得したか確認します。
    if ( // プレイヤーと鍵の座標が一致し、未取得かを確認します。
        player.x === key.x &&
        player.y === key.y &&
        !hasKey
    ) {
        hasKey = true; // 鍵を取得済みにします。

        messageDisplay.textContent = // 鍵取得を案内するメッセージを設定します。
            "鍵を手に入れた！ゴールを目指そう！"; // キー取得後の案内文です。
    }
}

function checkGoal() { // プレイヤーがゴールへ到達したか確認します。
    if ( // プレイヤーとゴールの座標が一致するか確認します。
        player.x === goal.x &&
        player.y === goal.y
    ) {
        if (hasKey) { // 鍵を所持しているか確認します。
            clearGame(); // 鍵があればゲームをクリアします。
        } else {
            messageDisplay.textContent = // 鍵が必要である旨を表示します。
                "ゴールには鍵が必要だよ！"; // 鍵未所持時の案内文です。
        }
    }
}

function startGame() { // ゲームの進行とタイマーを開始します。
    if (isPlaying || isCleared) return; // 進行中またはクリア済みなら開始しません。

    mazeBgm.play(); // ゲーム開始時にBGMを再生します。
    isPlaying = true; // ゲームを進行中へ変更します。

    messageDisplay.textContent = // 開始時の案内メッセージを設定します。
        "迷路を探索して鍵を見つけよう！"; // ゲーム開始時の案内文です。

    timerInterval = setInterval(() => { // 1秒ごとの処理を登録します。
        elapsedTime++; // 経過時間を1秒増やします。
        updateInfo(); // タイマー表示を更新します。
    }, 1000); // 間隔を1000ミリ秒に設定します。
}

function clearGame() { // ゴール到達時にゲームをクリアします。
    isPlaying = false; // ゲームの進行を停止します。
    isCleared = true; // ゲームをクリア済みにします。

    mazeBgm.pause(); // ゲームクリア時にBGMを停止します。
    mazeBgm.currentTime = 0; // 次回再生時に冒頭から再生します。

    clearInterval(timerInterval); // 経過時間タイマーを停止します。

    const score = calculateScore(); // 最終スコアを計算します。

    messageDisplay.textContent = // クリアメッセージへタイムとスコアを設定します。
        `クリア！タイム：${formatTime(elapsedTime)} / スコア：${score}`; // 表示するクリア内容です。

    updateInfo(); // 最終スコアと情報表示を更新します。
}

function calculateScore() { // 経過時間と移動回数からスコアを計算します。
    return Math.max( // 計算結果が0未満にならないようにします。
        0,
        1000 - elapsedTime * 5 - moveCount * 2
    );
}

function formatTime(seconds) { // 秒数をMM:SS形式へ変換します。
    const minutes = Math.floor(seconds / 60); // 経過分数を求めます。
    const remainingSeconds = seconds % 60; // 60秒未満の余りを求めます。

    return ( // 分と秒を2桁の文字列へ整えて結合します。
        String(minutes).padStart(2, "0") +
        ":" +
        String(remainingSeconds).padStart(2, "0")
    );
}

function updateInfo() { // 表示要素を最新状態へ更新します。
    timerDisplay.textContent = formatTime(elapsedTime); // タイマー表示を更新します。

    keyDisplay.textContent = hasKey ? "1 / 1" : "0 / 1"; // 鍵の所持状態を表示します。

    scoreDisplay.textContent = calculateScore(); // スコア表示を更新します。
}

function restartGame() { // タイマーを停止してゲームを再開始します。
    clearInterval(timerInterval); // 既存タイマーを停止します。

    isPlaying = false; // ゲームを未進行状態へ戻します。
    isCleared = false; // クリア状態を解除します。

    generateMaze(); // 新しい迷路を生成します。
    startGame(); // 再生成した迷路でゲームを開始します。
}

document.addEventListener("keydown", (event) => { // キーボード操作を検出します。
    const keyName = event.key.toLowerCase(); // キー名を小文字へ統一します。

    const controls = { // キー名と移動方向の対応表です。
        arrowup: [0, -1],
        w: [0, -1],
        arrowdown: [0, 1],
        s: [0, 1],
        arrowleft: [-1, 0],
        a: [-1, 0],
        arrowright: [1, 0],
        d: [1, 0]
    };

    if (controls[keyName]) { // 押されたキーが移動キーかを確認します。
        event.preventDefault(); // 矢印キーのページスクロールを抑止します。

        const [dx, dy] = controls[keyName]; // 移動量を取り出します。

        movePlayer(dx, dy); // プレイヤーを対応方向へ移動します。
    }
});

document.getElementById("move-up") // 上へ移動ボタンを取得します。
    .addEventListener("click", () => movePlayer(0, -1)); // クリック時に上へ移動します。

document.getElementById("move-down") // 下へ移動ボタンを取得します。
    .addEventListener("click", () => movePlayer(0, 1)); // クリック時に下へ移動します。

document.getElementById("move-left") // 左へ移動ボタンを取得します。
    .addEventListener("click", () => movePlayer(-1, 0)); // クリック時に左へ移動します。

document.getElementById("move-right") // 右へ移動ボタンを取得します。
    .addEventListener("click", () => movePlayer(1, 0)); // クリック時に右へ移動します。

startButton.addEventListener("click", startGame); // 開始ボタンのクリックを登録します。

restartButton.addEventListener("click", restartGame); // 再開始ボタンのクリックを登録します。

generateMaze(); // ページ読み込み時に最初の迷路を生成します。