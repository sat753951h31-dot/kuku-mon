import * as Logic from './game/logic.js';

// UI関連（旧版と同じ構成。問題文は logic.js が作り、ここは表示と入力だけ担当）
let currentQuestion;
let timeLeft = 30;        // 今の問題の残り時間（問題ごとにリセット）
let questionTimeTotal = 30; // 今の問題の制限時間（残りが少ない判定に使う）
let gameActive = false;   // 冒険中かどうか（やめた後に演出の続きが動かないように）
let timerId = null;
let answerText = ""; // テンキーで入力中の答え（表示専用 div に出す）
let feedbackLock = false; // 正解/不正解の演出中は入力を受け付けない（二重押し防止）
let newMonsters = [];     // このバトルで図鑑に新しく載ったモンスター名

const $ = (id) => document.getElementById(id);
const startScreen = $("startScreen"), gameScreen = $("gameScreen"), resultScreen = $("resultScreen");

// ---- ホーム画面: カテゴリとレベル（1〜5）のボタンは logic.js の表から作る ----
function buildSelects() {
  const categorySelect = $("categorySelect");
  categorySelect.innerHTML = "";
  Logic.CATEGORIES.forEach((cat) => {
    const btn = document.createElement("button");
    btn.className = "categoryBtn" + (cat.id === Logic.state.category ? " active" : "");
    // 復習は残っている問題数、全部ランダムは説明、他はレベルの入口を出す
    const sub = cat.id === "review" ? `のこり ${Logic.getWrongList().length}もん`
      : cat.id === "random" ? "ぜんぶ まぜて出題" : cat.levels[0] + "〜";
    btn.innerHTML = `${cat.icon} ${cat.label}<small>${sub}</small>`;
    btn.addEventListener("click", () => {
      Logic.state.category = cat.id;
      buildSelects(); // レベル一覧とスタート可否を作り直す
    });
    categorySelect.appendChild(btn);
  });

  // レベル選択（復習と全部ランダムはレベル制なしなので隠す）
  const isReview = Logic.state.category === "review";
  const noLevel = isReview || Logic.state.category === "random";
  $("levelTitle").classList.toggle("hidden", noLevel);
  $("levelSelect").classList.toggle("hidden", noLevel);
  const levelSelect = $("levelSelect");
  levelSelect.innerHTML = "";
  if (!noLevel) {
    const unlocked = Logic.loadProgress()[Logic.state.category];
    if (Logic.state.stageLevel > unlocked) Logic.state.stageLevel = unlocked;
    const cat = Logic.CATEGORIES.find((c) => c.id === Logic.state.category);
    for (let lv = 1; lv <= 5; lv++) {
      const btn = document.createElement("button");
      const locked = lv > unlocked;
      btn.className = "levelBtn" + (lv === Logic.state.stageLevel ? " active" : "") + (locked ? " locked" : "");
      btn.innerHTML = locked ? `🔒<small>レベル${lv}</small>` : `レベル${lv}<small>${cat.levels[lv - 1]}</small>`;
      btn.disabled = locked; // クリアすると次が開く
      btn.addEventListener("click", () => {
        Logic.state.stageLevel = lv;
        buildSelects();
      });
      levelSelect.appendChild(btn);
    }
  }

  // 復習は記録が空だと開始できない
  const reviewEmpty = isReview && Logic.getWrongList().length === 0;
  $("reviewNote").textContent = Logic.state.category === "random"
    ? "ぜんぶのカテゴリから まぜて出るよ" : "間違えた問題が たまると ここで復習できるよ";
  $("reviewNote").classList.toggle("hidden", !reviewEmpty && Logic.state.category !== "random");
  $("startBtn").disabled = reviewEmpty;
  $("startBtn").textContent = reviewEmpty ? "まだ にがて問題がないよ" : "ぼうけんスタート！";
}

// ホームのプレイヤーカード: レベル・称号・経験値バー・メリット・次のレベルのごほうび
function renderPlayerCard() {
  const lv = Logic.state.playerLevel;
  const b = Logic.getLevelBenefits(lv);
  $("playerLevelDisplay").textContent = `レベル ${lv}「${b.title}」`;
  $("expBar").style.width = Math.min(100, (Logic.state.playerExp / Logic.state.nextExp) * 100) + "%";
  $("benefitDisplay").textContent =
    `⚔️ ダメージ+${b.damageBonus}　⏱ 1問 30〜90秒${b.timeBonus ? `（+${b.timeBonus}秒）` : ""}　✨ いろちがい ${b.colorRate.toFixed(1)}%`;
  $("nextBenefitDisplay").textContent = `つぎのレベルで：${Logic.nextLevelBenefit(lv)}`;
  $("dexBtn").textContent = `📖 モンスター図鑑（${Logic.dexCount()}/12）`;
}

// 図鑑画面: 討伐済みは画像+名前+討伐数、未討伐はシルエット+？？？
function buildDex() {
  const dex = Logic.loadDex();
  $("dexProgress").textContent = `あつめたモンスター ${Logic.dexCount()} / 12`;
  const grid = $("dexGrid");
  grid.innerHTML = "";
  Logic.MONSTERS.forEach((m) => {
    const count = dex[m.src] || 0;
    const cell = document.createElement("div");
    cell.className = "dexCell" + (count ? " found" : " unknown") +
      (m.rarity === "black" ? " black-rare" : m.rarity === "rainbow" ? " rainbow-rare" : "");
    cell.innerHTML = `<img src="${m.src}" alt="${count ? m.name : "？？？"}">
      <p class="dexName">${count ? m.name : "？？？"}</p>
      <p class="dexCount">${count ? `たおした ×${count}` : "まだ みつけていない"}</p>`;
    grid.appendChild(cell);
  });
}

function renderQuestion() {
  $("questionText").textContent = currentQuestion.text;
  $("questionSvg").innerHTML = currentQuestion.svg || "";
  const bubble = $("speechBubble");
  bubble.classList.remove("correctBubble", "wrongBubble", "pop");
  void bubble.offsetWidth;
  bubble.classList.add("pop");

  // 4択かテンキーかを問題の種類で切り替える
  const isChoice = currentQuestion.type === "choice";
  // 4択（図形など図が大きい問題）はモンスターと問題を上下2段にして図を大きく出す
  $("gameUI").classList.toggle("choiceLayout", isChoice);
  $("choices").classList.toggle("hidden", !isChoice);
  $("keypad").classList.toggle("hidden", isChoice);
  $("answerDisplay").classList.toggle("hidden", isChoice);
  if (isChoice) {
    const box = $("choices");
    box.innerHTML = "";
    currentQuestion.choices.forEach((choice) => {
      const btn = document.createElement("button");
      btn.className = "choiceBtn";
      btn.textContent = choice;
      btn.addEventListener("click", () => submitAnswer(choice));
      box.appendChild(btn);
    });
  }
  answerText = "";
  renderAnswer();
}

function renderAnswer() {
  $("answerDisplay").textContent = answerText || "？";
}

function renderStatus() {
  $("score").textContent = `のこり ${Logic.state.totalMonsters - Logic.state.defeatedCount}たい　プレイヤーレベル ${Logic.state.playerLevel}`;
  $("combo").textContent = Logic.state.combo >= 2 ? `🔥 ${Logic.state.combo}コンボ` : "";
  $("combo").classList.toggle("comboHot", Logic.state.combo >= 5);
  $("stars").textContent = `⭐ ${Logic.state.stars}`;
  const maxHp = 30 + (Logic.state.level - 1) * 10;
  $("hpBar").style.width = (Logic.state.monsterHp / maxHp) * 100 + "%";
  $("hpText").textContent = `HP ${Logic.state.monsterHp} / ${maxHp}`;
}

function renderTimer() {
  $("timer").textContent = `⏱ この問題 あと${timeLeft}秒`;
  // 残りが制限時間の1/6以下になったら赤く（30秒の問題なら5秒、90秒なら15秒）
  $("timer").classList.toggle("timerDanger", timeLeft <= Math.max(3, questionTimeTotal / 6));
}

let askedKeys = new Set(); // この冒険で出題済みの問題（同じ問題の繰り返し防止）

function startGame() {
  askedKeys = new Set();
  const popup = $("damagePopup"); // 前回のダメージ表示が残らないように消す
  popup.textContent = "";
  popup.classList.remove("show");
  Logic.state.level = 1;
  Logic.state.monsterHp = 30;
  Logic.state.defeatedCount = 0;
  Logic.state.defeatedSummary = {};
  Logic.state.combo = 0;
  Logic.state.stars = 0;
  newMonsters = [];
  feedbackLock = false;
  $("result").textContent = "";
  $("answerReveal").classList.add("hidden");
  gameActive = true;
  updateMonsterImage();
  nextQuestion(); // 制限時間は問題ごとにここでセットされる
  renderStatus();
  clearInterval(timerId);
  timerId = setInterval(() => {
    if (!gameActive || feedbackLock) return; // 答えを見せている間は時間を止める（覚える時間を奪わない）
    timeLeft--;
    renderTimer();
    if (timeLeft <= 0) handleTimeout(); // 時間切れはその問題だけ不正解（ゲームオーバーにはしない）
  }, 1000);
}

function nextQuestion() {
  // 同じ冒険の中で同じ問題を繰り返さない（候補が尽きたら諦めてそのまま出す）
  for (let i = 0; i < 20; i++) {
    currentQuestion = Logic.generateQuestion();
    const key = (currentQuestion.text || "") + (currentQuestion.svg || "");
    if (!askedKeys.has(key)) { askedKeys.add(key); break; }
  }
  // 1問ごとの制限時間をリセット（計算の重さで長さが変わる）
  questionTimeTotal = Logic.questionTimeLimit(currentQuestion, Logic.state.playerLevel);
  timeLeft = questionTimeTotal;
  renderQuestion();
  renderTimer();
}

function submitAnswer(value) {
  if (!currentQuestion || value === "" || feedbackLock) return;
  const isCorrect = Logic.checkAnswer(currentQuestion, value);
  const bubble = $("speechBubble");

  if (isCorrect) {
    if (Logic.state.category === "review") Logic.resolveWrong(currentQuestion); // 復習で正解したら記録から外す
    Logic.state.combo++;
    Logic.state.stars++;
    // ダメージ = 10 + プレイヤーレベル + コンボ（最大+10）。レベルを上げる意味がここに出る
    const damage = 10 + Logic.state.playerLevel + Math.min(Logic.state.combo - 1, 10);
    Logic.damageMonster(damage);
    $("result").textContent = `⭕ 正解！`;
    $("result").className = "correct";
    bubble.classList.remove("wrongBubble");
    bubble.classList.add("correctBubble");
    showDamage(damage);
    hitMonster();
    if (navigator.vibrate) navigator.vibrate(30); // iPhoneは未対応でも害はない

    if (Logic.state.monsterHp <= 0) {
      defeatMonster();
      if (Logic.state.defeatedCount >= Logic.state.totalMonsters) {
        renderStatus();
        endGame(true);
        return;
      }
      Logic.state.monsterHp = 30 + (Logic.state.level - 1) * 10;
      updateMonsterImage();
      $("result").textContent = "🎉 敵を倒した！新しい敵がでてきた！";
    }
    renderStatus();
    feedbackLock = true; // 連打で次の問題まで答えてしまわないよう一瞬だけ止める
    setTimeout(() => { feedbackLock = false; if (gameActive) nextQuestion(); }, 350);
  } else {
    showWrongAnswer("❌ ざんねん…");
  }
}

// 不正解と時間切れの共通処理: コンボが切れ、にがて復習に記録され、
// 正しい答えを大きく見せてから次の問題へ進む（表示中はタイマーが止まる）
function showWrongAnswer(message) {
  Logic.state.combo = 0;
  Logic.recordWrong(currentQuestion); // にがて復習用に記録
  $("result").textContent = message;
  $("result").className = "wrong";
  const bubble = $("speechBubble");
  bubble.classList.remove("correctBubble");
  bubble.classList.add("wrongBubble");
  const reveal = $("answerReveal");
  reveal.textContent = `答えは ${currentQuestion.answerText}`;
  reveal.classList.remove("hidden");
  renderStatus();
  feedbackLock = true;
  setTimeout(() => {
    reveal.classList.add("hidden");
    feedbackLock = false;
    if (gameActive) nextQuestion(); // 途中でやめていたら次へ進まない
  }, 1500);
}

// 1問の制限時間切れ: その問題は不正解として答えを見せ、冒険は続く
function handleTimeout() {
  if (!gameActive || feedbackLock) return;
  timeLeft = 0;
  renderTimer();
  showWrongAnswer("⌛ 時間切れ…");
}

// ダメージ数字をモンスターの上にポップアップ（一瞬だけの演出）
function showDamage(damage) {
  const popup = $("damagePopup");
  popup.textContent = `-${damage}`;
  popup.classList.remove("show");
  void popup.offsetWidth; // アニメーション再適用
  popup.classList.add("show");
}
// 被弾アニメーション（揺れて一瞬光る。常時動く表現は付けない）
function hitMonster() {
  const img = $("monsterImg");
  img.classList.remove("hit");
  void img.offsetWidth;
  img.classList.add("hit");
}

// モンスター画像とレア出現率（旧版のまま。画像だけ WebP に差し替え）
function updateMonsterImage() {
  const monsterSets = {
    1: ["/monsters/monster_lv1.webp", "/monsters/monster_lv4.webp", "/monsters/monster_lv7.webp", "/monsters/monster_lv10.webp"],
    2: ["/monsters/monster_lv2.webp", "/monsters/monster_lv5.webp", "/monsters/monster_lv8.webp", "/monsters/monster_lv11.webp"],
    3: ["/monsters/monster_lv3.webp", "/monsters/monster_lv6.webp", "/monsters/monster_lv9.webp", "/monsters/monster_lv12.webp"],
  };
  const rand = Math.random();
  let variantIndex = 0;
  // しきい値はレベルメリット表から取る（ホーム表示の出現率と一致させる）
  const [tColor, tBlack, tRainbow] = Logic.getLevelBenefits(Logic.state.playerLevel).thresholds;
  if (rand < tColor) variantIndex = 1;
  else if (rand < tBlack) variantIndex = 2;
  else if (rand < tRainbow) variantIndex = 3;

  const baseLevel = ((Logic.state.level - 1) % 3) + 1;
  const selectedImage = monsterSets[baseLevel][variantIndex];
  $("monsterImg").src = selectedImage;
  Logic.state.currentMonsterImage = selectedImage;
  const monster = Logic.monsterBySrc(selectedImage);
  $("monsterName").textContent = monster ? monster.name : "";
  if (variantIndex >= 2) showRareEffect(variantIndex);
}

function showRareEffect(type) {
  const effect = $("rareEffect");
  effect.style.display = "block";
  effect.textContent = type === 2 ? "✨レアカラー出現！(黒)" : "🌈超レア！虹色モンスター登場！";
  setTimeout(() => (effect.style.display = "none"), 3000);
}

function defeatMonster() {
  const img = Logic.state.currentMonsterImage;
  Logic.state.defeatedSummary[img] = (Logic.state.defeatedSummary[img] || 0) + 1;
  if (Logic.recordDefeat(img)) { // 図鑑に初めて載ったら結果画面で知らせる
    const monster = Logic.monsterBySrc(img);
    if (monster) newMonsters.push(monster.name);
  }
  Logic.state.defeatedCount++;
  Logic.state.level++;
}

function showResultScreen() {
  const list = $("resultMonsterList");
  list.innerHTML = "";
  Object.entries(Logic.state.defeatedSummary).forEach(([src, count]) => {
    const wrapper = document.createElement("div");
    wrapper.className = "result-item";
    if (/lv[789]\./.test(src)) wrapper.classList.add("black-rare");
    if (/lv1[012]\./.test(src)) wrapper.classList.add("rainbow-rare");
    const img = document.createElement("img");
    img.src = src;
    img.className = "resultMonsterIcon";
    const label = document.createElement("div");
    label.className = "result-count";
    label.textContent = `×${count}`;
    wrapper.appendChild(img);
    wrapper.appendChild(label);
    list.appendChild(wrapper);
  });
}

function endGame(isClear = false) {
  gameActive = false;
  clearInterval(timerId);
  timerId = null;
  gameScreen.classList.add("hidden");
  resultScreen.classList.remove("hidden");
  const expResult = Logic.addExp(isClear);
  // クリアしたら次のレベルを開く
  const unlocked = isClear ? Logic.unlockNext(Logic.state.category, Logic.state.stageLevel) : null;
  $("resultTitle").textContent = isClear ? "🏆 ゲームクリア！" : "🌱 ぼうけん おわり";
  $("resultDetail").innerHTML =
    `${Logic.state.defeatedCount}/${Logic.state.totalMonsters} 討伐完了<br>` +
    `⭐ スター：${Logic.state.stars}<br>` +
    `けいけんち：${expResult.gained}（討伐） + ${expResult.bonus}（ボーナス）<br>合計：${expResult.total}` +
    (unlocked ? `<br><br>🔓 レベル${unlocked}が開いたよ！` : "") +
    (newMonsters.length ? `<br><br>📖 図鑑に新しく載った！<br>${newMonsters.join("・")}` : "") +
    (Logic.state.leveledUp
      ? `<br><br>🎉 レベルアップ！ ${expResult.levelBefore} → ${expResult.levelAfter}<br>` +
        Logic.levelUpMessages(expResult.levelBefore, expResult.levelAfter).join("<br>")
      : "") +
    `<br><br>現在レベル：${Logic.state.playerLevel}「${Logic.getTitle(Logic.state.playerLevel)}」` +
    `<br>現在経験値：${Logic.state.playerExp} / ${Logic.state.nextExp}`;
  showResultScreen();
}

// ---- ボタン類 ----
$("startBtn").addEventListener("click", () => {
  startScreen.classList.add("hidden");
  gameScreen.classList.remove("hidden");
  startGame();
});
$("quitBtn").addEventListener("click", () => {
  if (confirm("ぼうけんを やめる？")) endGame(false); // 討伐分だけ経験値が入る
});
$("retryBtn").addEventListener("click", () => {
  resultScreen.classList.add("hidden");
  gameScreen.classList.remove("hidden");
  startGame();
});
$("backToTitleBtn").addEventListener("click", () => {
  resultScreen.classList.add("hidden");
  startScreen.classList.remove("hidden");
  renderPlayerCard();
  buildSelects(); // 解放レベルと復習の残り数を更新
});

$("dexBtn").addEventListener("click", () => {
  buildDex();
  startScreen.classList.add("hidden");
  $("dexScreen").classList.remove("hidden");
});
$("dexBackBtn").addEventListener("click", () => {
  $("dexScreen").classList.add("hidden");
  startScreen.classList.remove("hidden");
  renderPlayerCard();
});

// テンキー入力（表示専用 div に文字列としてためる）
document.querySelectorAll(".key").forEach((btn) => {
  btn.addEventListener("click", () => {
    const val = btn.textContent;
    if (val === "←") answerText = answerText.slice(0, -1);
    else if (val === "OK") { submitAnswer(answerText); return; }
    else if (val === ".") { if (!answerText.includes(".")) answerText += "."; }
    else if (answerText.replace(".", "").length < 6) answerText += val;
    renderAnswer();
  });
});

// 初期設定: 旧バージョンの保存データを引き継ぐ
window.addEventListener("DOMContentLoaded", () => {
  try {
    const saved = JSON.parse(localStorage.getItem("kukuPlayer"));
    if (saved) {
      Logic.state.playerLevel = saved.level;
      Logic.state.playerExp = saved.exp;
      Logic.state.nextExp = saved.nextExp;
    }
  } catch { /* 壊れていたら初期値のまま */ }
  renderPlayerCard();
  buildSelects();
});
