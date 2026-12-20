// ゲームの状態と問題生成。画面表示は main.js、出題ルールはここ、と役割を分けている。
export const state = {
  level: 1,             // バトル中のモンスターの強さ（1〜3）
  monsterHp: 30,
  defeatedCount: 0,
  defeatedSummary: {},
  totalMonsters: 3,
  currentMonsterImage: "",
  category: "add",      // add / sub / mul / div / fracdec / geometry / clock / review / random
  stageLevel: 1,        // カテゴリ内のレベル 1〜5（復習は使わない）
  combo: 0,             // 連続正解数
  stars: 0,             // 正解で集まるスター
  playerLevel: 1,
  playerExp: 0,
  nextExp: 50,
};

// カテゴリの一覧。ホーム画面のボタンはこの表から作る。
// levels はレベル1〜5の内容説明で、レベル選択ボタンにも出す。
export const CATEGORIES = [
  { id: "add", label: "たしざん", icon: "➕",
    levels: ["1けた + 1けた", "2けた + 1けた", "2けた + 2けた",
             "3けたの たし算", "小数・大きな数"] },
  { id: "sub", label: "ひきざん", icon: "➖",
    levels: ["1けた - 1けた", "2けた - 1けた", "2けた - 2けた",
             "3けたの ひき算", "小数・大きな数"] },
  { id: "mul", label: "かけざん", icon: "✖️",
    levels: ["九九（2〜5の段）", "九九 ぜんぶ", "2けた × 1けた",
             "2けた × 2けた", "3けた × 2けた・小数"] },
  { id: "div", label: "わりざん", icon: "➗",
    levels: ["九九の ぎゃく", "あまりのある わり算", "2けた ÷ 1けた",
             "3けた ÷ 1けた・2けた ÷ 2けた", "小数の わり算"] },
  { id: "fracdec", label: "ぶんすう・しょうすう", icon: "🍰",
    levels: ["小数の たし算・ひき算", "同じ分母の 分数", "ちがう分母の 分数",
             "分数・小数のかけ算", "分数のわり算・割合"] },
  { id: "geometry", label: "ずけい", icon: "📐",
    levels: ["形の名前", "角度の計算", "長方形の面積・まわり",
             "三角形・平行四辺形の面積", "円・複合図形の面積"] },
  { id: "clock", label: "とけい・たんい", icon: "🕐",
    levels: ["時計を読む（ちょうど・半）", "時計を読む（5分きざみ）", "○分後と長さの単位",
             "重さ・かさの単位", "単位と時間の応用"] },
  { id: "review", label: "にがて復習", icon: "🔁", levels: [] }, // レベル制なし
  { id: "random", label: "ぜんぶランダム", icon: "🎲", levels: [] }, // レベル制なし・最初から遊べる
];

const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = (arr) => arr[rand(0, arr.length - 1)];

// テンキーで答える問題
function keypadQuestion(text, answer) {
  return { text, answer, answerText: String(answer), type: "keypad" };
}

// 4択で答える問題（分数や図形など、テンキーで入れにくい答え用）
function choiceQuestion(text, answerText, wrongTexts, svg = "") {
  const choices = [answerText, ...wrongTexts].sort(() => Math.random() - 0.5);
  return { text, answer: answerText, answerText, type: "choice", choices, svg };
}

// 正解の近くに散らした誤答を3つ作る
function nearChoices(answer, step = 1) {
  const set = new Set();
  while (set.size < 3) {
    const v = answer + pick([-3, -2, -1, 1, 2, 3, 10, -10]) * step;
    if (v > 0 && v !== answer) set.add(v);
  }
  return [...set].map(String);
}

// ================= たしざん =================
function addQuestion(lv) {
  if (lv === 1) { // 1けた+1けた（繰り上がりあり・なし混ぜ）
    const a = rand(2, 9), b = rand(2, 9);
    return keypadQuestion(`${a} + ${b} は？`, a + b);
  }
  if (lv === 2) { // 2けた+1けた
    const a = rand(11, 99), b = rand(2, 9);
    return keypadQuestion(`${a} + ${b} は？`, a + b);
  }
  if (lv === 3) { // 2けた+2けた
    const a = rand(11, 99), b = rand(11, 99);
    return keypadQuestion(`${a} + ${b} は？`, a + b);
  }
  if (lv === 4) { // 3けたのたし算
    const a = rand(101, 999), b = Math.random() < 0.5 ? rand(11, 99) : rand(101, 999);
    return keypadQuestion(`${a} + ${b} は？`, a + b);
  }
  // lv5: 小数のたし算と大きな数
  if (Math.random() < 0.5) {
    const a = rand(11, 999) / 10, b = rand(11, 999) / 10;
    return keypadQuestion(`${a} + ${b} は？`, Math.round((a + b) * 10) / 10);
  }
  const a = rand(1001, 9999), b = rand(101, 9999);
  return keypadQuestion(`${a} + ${b} は？`, a + b);
}

// ================= ひきざん（答えは負にしない） =================
function subQuestion(lv) {
  if (lv === 1) { // 1けた-1けた
    const a = rand(3, 9), b = rand(1, a - 1);
    return keypadQuestion(`${a} - ${b} は？`, a - b);
  }
  if (lv === 2) { // 2けた-1けた
    const a = rand(11, 99), b = rand(2, 9);
    return keypadQuestion(`${a} - ${b} は？`, a - b);
  }
  if (lv === 3) { // 2けた-2けた
    const a = rand(21, 99), b = rand(11, a - 1);
    return keypadQuestion(`${a} - ${b} は？`, a - b);
  }
  if (lv === 4) { // 3けたのひき算
    const a = rand(201, 999), b = Math.random() < 0.5 ? rand(11, 99) : rand(101, a - 1);
    return keypadQuestion(`${a} - ${b} は？`, a - b);
  }
  // lv5: 小数のひき算と大きな数
  if (Math.random() < 0.5) {
    const a = rand(51, 999) / 10, b = rand(11, Math.round(a * 10) - 1) / 10;
    return keypadQuestion(`${a} - ${b} は？`, Math.round((a - b) * 10) / 10);
  }
  const a = rand(2001, 9999), b = rand(101, a - 1);
  return keypadQuestion(`${a} - ${b} は？`, a - b);
}

// ================= かけざん =================
function mulQuestion(lv) {
  if (lv === 1) { // 九九（2〜5の段）
    const a = rand(2, 5), b = rand(2, 9);
    return keypadQuestion(`${a} × ${b} は？`, a * b);
  }
  if (lv === 2) { // 九九ぜんぶ
    const a = rand(2, 9), b = rand(2, 9);
    return keypadQuestion(`${a} × ${b} は？`, a * b);
  }
  if (lv === 3) { // 2けた×1けた
    const a = rand(11, 99), b = rand(2, 9);
    return keypadQuestion(`${a} × ${b} は？`, a * b);
  }
  if (lv === 4) { // 2けた×2けた
    const a = rand(11, 49), b = rand(11, 99);
    return keypadQuestion(`${a} × ${b} は？`, a * b);
  }
  // lv5: 3けた×2けたと小数の掛け算の入口
  if (Math.random() < 0.5) {
    const a = rand(101, 499), b = rand(11, 49);
    return keypadQuestion(`${a} × ${b} は？`, a * b);
  }
  const a = rand(11, 99) / 10, b = rand(2, 9);
  return keypadQuestion(`${a} × ${b} は？`, Math.round(a * b * 10) / 10);
}

// ================= わりざん =================
function divQuestion(lv) {
  if (lv === 1) { // 九九の逆（割り切れる）
    const b = rand(2, 9), ans = rand(2, 9);
    return keypadQuestion(`${b * ans} ÷ ${b} は？`, ans);
  }
  if (lv === 2) { // あまりのあるわり算（商かあまりを聞く）
    const b = rand(3, 9), ans = rand(2, 9), rest = rand(1, b - 1);
    const n = b * ans + rest;
    if (Math.random() < 0.5) return keypadQuestion(`${n} ÷ ${b} の商は？`, ans);
    return keypadQuestion(`${n} ÷ ${b} のあまりは？`, rest);
  }
  if (lv === 3) { // 2けた÷1けた（割り切れる）
    const b = rand(2, 9), ans = rand(11, 49);
    return keypadQuestion(`${b * ans} ÷ ${b} は？`, ans);
  }
  if (lv === 4) { // 3けた÷1けた・2けた÷2けた（割り切れる）
    if (Math.random() < 0.5) {
      const b = rand(2, 9), ans = rand(51, 199);
      return keypadQuestion(`${b * ans} ÷ ${b} は？`, ans);
    }
    const b = rand(11, 49), ans = rand(2, 9);
    return keypadQuestion(`${b * ans} ÷ ${b} は？`, ans);
  }
  // lv5: 小数のわり算の入口（答えが小数1けたになる形）
  const b = pick([2, 3, 4, 5, 6]);
  const ans = rand(11, 99) / 10;
  const n = Math.round(ans * b * 10) / 10;
  return keypadQuestion(`${n} ÷ ${b} は？`, ans);
}

// ================= ぶんすう・しょうすう =================
// 分数の誤答候補から、正解と重ならないものを3つ選ぶ
function fracChoices(ans, candidates) {
  return [...new Set(candidates)].filter((w) => w !== ans).slice(0, 3);
}
function fracDecQuestion(lv) {
  if (lv === 1) { // 小数のたし算・ひき算（小数1けた）
    const a = rand(11, 99) / 10, b = rand(11, 99) / 10;
    if (Math.random() < 0.5) return keypadQuestion(`${a} + ${b} は？`, Math.round((a + b) * 10) / 10);
    const [x, y] = a >= b ? [a, b] : [b, a];
    return keypadQuestion(`${x} - ${y} は？`, Math.round((x - y) * 10) / 10);
  }
  if (lv === 2) { // 同じ分母の分数のたし算・ひき算
    const den = pick([4, 5, 6, 8, 10]);
    if (Math.random() < 0.5) {
      const a = rand(1, den - 2), b = rand(1, den - a - 1);
      const ans = `${a + b}/${den}`;
      return choiceQuestion(`${a}/${den} + ${b}/${den} は？`, ans,
        fracChoices(ans, [`${a + b}/${den * 2}`, `${Math.abs(a - b) || 1}/${den}`, `${a + b + 1}/${den}`, `${a + b}/${den + 1}`]));
    }
    const a = rand(2, den - 1), b = rand(1, a - 1);
    const ans = `${a - b}/${den}`;
    return choiceQuestion(`${a}/${den} - ${b}/${den} は？`, ans,
      fracChoices(ans, [`${a - b}/${den * 2}`, `${a + b}/${den}`, `${a - b + 1}/${den}`, `${a - b}/${den + 1}`]));
  }
  if (lv === 3) { // ちがう分母の分数のたし算・ひき算
    const d1 = pick([2, 3, 4]), d2 = pick([3, 4, 6].filter((d) => d !== d1));
    const a = rand(1, d1 - 1);
    let b = rand(1, d2 - 1);
    if (a * d2 === b * d1) b = b > 1 ? b - 1 : b + 1; // 同じ大きさだとひき算の答えが0になるのでずらす
    const den = d1 * d2;
    if (Math.random() < 0.5) {
      const num = a * d2 + b * d1;
      const ans = `${num}/${den}`;
      return choiceQuestion(`${a}/${d1} + ${b}/${d2} は？`, ans,
        fracChoices(ans, [`${a + b}/${d1 + d2}`, `${num}/${den + d1}`, `${num + 1}/${den}`, `${num}/${den + 1}`]));
    }
    // ひき算は答えが正になるよう大きい方を前にする
    const [x, dx, y, dy] = a / d1 > b / d2 ? [a, d1, b, d2] : [b, d2, a, d1];
    const num = x * dy - y * dx;
    const ans = `${num}/${den}`;
    return choiceQuestion(`${x}/${dx} - ${y}/${dy} は？`, ans,
      fracChoices(ans, [`${Math.abs(a - b) || 1}/${Math.abs(d1 - d2) || 2}`, `${num}/${den + dx}`, `${num + 1}/${den}`, `${num}/${den + 1}`]));
  }
  if (lv === 4) { // 分数のかけ算と小数のかけ算
    if (Math.random() < 0.5) {
      const b = pick([2, 3, 4, 5]), a = rand(1, b - 1);
      const d = pick([2, 3, 5]), c = rand(1, d - 1);
      const ans = `${a * c}/${b * d}`;
      return choiceQuestion(`${a}/${b} × ${c}/${d} は？`, ans,
        fracChoices(ans, [`${a * d}/${b * c}`, `${a + c}/${b + d}`, `${a * c + 1}/${b * d}`, `${a * c}/${b * d + 1}`]));
    }
    const a = rand(11, 99) / 10, b = rand(2, 9);
    return keypadQuestion(`${a} × ${b} は？`, Math.round(a * b * 10) / 10);
  }
  // lv5: 分数のわり算と割合
  if (Math.random() < 0.5) {
    const b = pick([2, 3, 4, 5]), a = rand(1, b - 1);
    const d = pick([2, 3, 5]), c = rand(1, d - 1);
    const ans = `${a * d}/${b * c}`;
    return choiceQuestion(`${a}/${b} ÷ ${c}/${d} は？`, ans,
      fracChoices(ans, [`${a * c}/${b * d}`, `${a * d}/${b * d}`, `${a + d}/${b + c}`,
        `${a * d + 1}/${b * c}`, `${a}/${b * c}`, `${a * d}/${b * c + 1}`, `${a * d + 2}/${b * c}`]));
  }
  const base = pick([100, 200, 400, 500, 1000]);
  const rate = pick([10, 20, 25, 50]);
  return keypadQuestion(`${base}円の ${rate}% は何円？`, (base * rate) / 100);
}

// ================= ずけい =================
// 図形SVGは viewBox 220x150 に統一し、ラベル（○cmなど）が
// 図の外側にあっても切れないよう、周りに余白を取って描く
function shapeSvgWrap(inner) {
  return `<svg viewBox="0 0 220 150" class="shapeSvg">${inner}</svg>`;
}
function rectSvg(w, h) {
  return shapeSvgWrap(`<rect x="54" y="35" width="124" height="80" rx="4" fill="#ffe3e3" stroke="#ff6b6b" stroke-width="5"/><text x="116" y="24" text-anchor="middle">${w}cm</text><text x="24" y="82" text-anchor="middle">${h}cm</text>`);
}
function triSvg(base, height) {
  return shapeSvgWrap(`<polygon points="40,115 182,115 111,35" fill="#e3f2ff" stroke="#4dabf7" stroke-width="4"/><line x1="111" y1="35" x2="111" y2="115" stroke="#4dabf7" stroke-dasharray="4"/><text x="111" y="142" text-anchor="middle">${base}cm</text><text x="124" y="82">${height}cm</text>`);
}
function paraSvg(base, height) {
  return shapeSvgWrap(`<polygon points="62,115 202,115 172,40 32,40" fill="#fff4e6" stroke="#f08c00" stroke-width="4"/><line x1="62" y1="40" x2="62" y2="115" stroke="#f08c00" stroke-dasharray="4"/><text x="132" y="142" text-anchor="middle">${base}cm</text><text x="70" y="84">${height}cm</text>`);
}
function circleSvg(r) {
  return shapeSvgWrap(`<circle cx="110" cy="75" r="52" fill="#e5dbff" stroke="#7950f2" stroke-width="4"/><line x1="110" y1="75" x2="162" y2="75" stroke="#7950f2" stroke-width="3"/><text x="136" y="64" text-anchor="middle">${r}cm</text>`);
}
// L字型（大きな長方形から右上を切り取った形）。寸法は図の比率とは別に表示する
function lShapeSvg(w, h, cw, ch) {
  return shapeSvgWrap(`<polygon points="54,118 168,118 168,74 112,74 112,30 54,30" fill="#d3f9d8" stroke="#37b24d" stroke-width="4"/><text x="111" y="144" text-anchor="middle">${w}cm</text><text x="24" y="80" text-anchor="middle">${h}cm</text><text x="140" y="64" text-anchor="middle">${cw}cm</text><text x="174" y="102">${ch}cm</text>`);
}

// ---- 角度問題 ----
// 感覚で測るのではなく、分かっている角度から計算で求める形にする。
// 図の中に既知の角度（○°）と求める角度（？°）を明記する。
// 角度は「右向きが0°、反時計回り」で数え、画面座標に変換する
const polar = (cx, cy, r, deg) => {
  const rad = (deg * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy - r * Math.sin(rad)];
};
// 角度の弧（startDeg から endDeg まで反時計回り）
function angleArc(cx, cy, r, startDeg, endDeg) {
  const [x1, y1] = polar(cx, cy, r, startDeg);
  const [x2, y2] = polar(cx, cy, r, endDeg);
  return `<path d="M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 0 0 ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="#f08c00" stroke-width="3"/>`;
}
// 角度ラベルを弧の真ん中の向きに置く
function angleLabel(cx, cy, r, deg, text) {
  const [x, y] = polar(cx, cy, r, deg);
  return `<text x="${x.toFixed(1)}" y="${(y + 6).toFixed(1)}" text-anchor="middle">${text}</text>`;
}
const ANGLE_LINE = 'stroke="#f08c00" stroke-width="4" stroke-linecap="round"';

// 一直線（180°）: 片方が分かっていて、となりを求める
function straightAngleSvg(known) {
  const cx = 110, cy = 112;
  const [rx, ry] = polar(cx, cy, 82, known);
  return shapeSvgWrap(
    `<line x1="22" y1="${cy}" x2="198" y2="${cy}" ${ANGLE_LINE}/>`
    + `<line x1="${cx}" y1="${cy}" x2="${rx.toFixed(1)}" y2="${ry.toFixed(1)}" ${ANGLE_LINE}/>`
    + angleArc(cx, cy, 40, 0, known) + angleArc(cx, cy, 40, known, 180)
    + angleLabel(cx, cy, 62, known / 2, `${known}°`)
    + angleLabel(cx, cy, 62, (known + 180) / 2, "？°"));
}
// 直角（90°）: 片方が分かっていて、残りを求める
function rightAngleSvg(known) {
  const cx = 66, cy = 118;
  const [rx, ry] = polar(cx, cy, 92, known);
  return shapeSvgWrap(
    `<line x1="${cx}" y1="${cy}" x2="200" y2="${cy}" ${ANGLE_LINE}/>`
    + `<line x1="${cx}" y1="${cy}" x2="${cx}" y2="26" ${ANGLE_LINE}/>`
    + `<line x1="${cx}" y1="${cy}" x2="${rx.toFixed(1)}" y2="${ry.toFixed(1)}" ${ANGLE_LINE}/>`
    + `<path d="M ${cx + 20} ${cy} L ${cx + 20} ${cy - 20} L ${cx} ${cy - 20}" fill="none" stroke="#f08c00" stroke-width="3"/>`
    + angleArc(cx, cy, 44, 0, known) + angleArc(cx, cy, 44, known, 90)
    + angleLabel(cx, cy, 68, known / 2, `${known}°`)
    + angleLabel(cx, cy, 68, (known + 90) / 2, "？°"));
}
// 三角形の内角の和（180°）: 2つ分かっていて、残りを求める。
// 形が角度とだいたい合うよう、底辺の両端の角度から頂点の位置を計算する
function triangleAngleSvg(a, b) {
  const baseY = 122, half = 72, cx = 110;
  const cot = (deg) => 1 / Math.tan((deg * Math.PI) / 180);
  const height = (half * 2) / (cot(a) + cot(b));
  const scale = Math.min(1, 88 / height); // 高すぎる三角形は縮めて収める
  const ax = cx - half * scale, bx = cx + half * scale;
  const topX = ax + height * cot(a) * scale, topY = baseY - height * scale;
  const centroid = [(ax + bx + topX) / 3, (baseY * 2 + topY) / 3];
  // ラベルは頂点から重心の向きに少し入ったところに置く
  const labelAt = (vx, vy, text) => {
    const dx = centroid[0] - vx, dy = centroid[1] - vy;
    const len = Math.hypot(dx, dy);
    const x = vx + (dx / len) * 30, y = vy + (dy / len) * 30;
    return `<text x="${x.toFixed(1)}" y="${(y + 6).toFixed(1)}" text-anchor="middle">${text}</text>`;
  };
  return shapeSvgWrap(
    `<polygon points="${ax.toFixed(1)},${baseY} ${bx.toFixed(1)},${baseY} ${topX.toFixed(1)},${topY.toFixed(1)}" fill="#e3f2ff" stroke="#4dabf7" stroke-width="4"/>`
    + labelAt(ax, baseY, `${a}°`) + labelAt(bx, baseY, `${b}°`) + labelAt(topX, topY, "？°"));
}
// 対頂角: 向かい合う角度は等しい
function verticalAngleSvg(known) {
  const cx = 110, cy = 75;
  const len = Math.min(88, 62 / Math.cos((known / 2) * Math.PI / 180));
  const [x1, y1] = polar(cx, cy, len, 90 - known / 2);
  const [x2, y2] = polar(cx, cy, len, 90 + known / 2);
  const [x3, y3] = polar(cx, cy, len, 270 - known / 2);
  const [x4, y4] = polar(cx, cy, len, 270 + known / 2);
  return shapeSvgWrap(
    `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x3.toFixed(1)}" y2="${y3.toFixed(1)}" ${ANGLE_LINE}/>`
    + `<line x1="${x2.toFixed(1)}" y1="${y2.toFixed(1)}" x2="${x4.toFixed(1)}" y2="${y4.toFixed(1)}" ${ANGLE_LINE}/>`
    + angleArc(cx, cy, 34, 90 - known / 2, 90 + known / 2)
    + angleArc(cx, cy, 34, 270 - known / 2, 270 + known / 2)
    + angleLabel(cx, cy, 56, 90, `${known}°`)
    + angleLabel(cx, cy, 56, 270, "？°"));
}
function angleQuestion() {
  const kind = pick(["straight", "right", "triangle", "vertical"]);
  if (kind === "straight") {
    const known = pick([30, 40, 50, 60, 70, 110, 120, 130, 140, 150]);
    const ans = 180 - known;
    return choiceQuestion(`一直線で ${known}° のとなり、？は何度？`, `${ans}°`,
      nearChoices(ans, 10).map((v) => `${v}°`), straightAngleSvg(known));
  }
  if (kind === "right") {
    const known = pick([20, 30, 40, 50, 60, 70]);
    const ans = 90 - known;
    return choiceQuestion(`直角で ${known}° の残り、？は何度？`, `${ans}°`,
      nearChoices(ans, 10).map((v) => `${v}°`), rightAngleSvg(known));
  }
  if (kind === "triangle") {
    const a = pick([30, 40, 50, 60, 70]);
    const b = pick([30, 40, 50, 60, 70].filter((v) => a + v <= 130));
    const ans = 180 - a - b;
    return choiceQuestion(`三角形の角度が ${a}° と ${b}°、？は何度？`, `${ans}°`,
      nearChoices(ans, 10).map((v) => `${v}°`), triangleAngleSvg(a, b));
  }
  const known = pick([40, 50, 60, 70, 110, 120, 130, 140]);
  return choiceQuestion(`向かい合う角度は同じ。${known}° の向かい、？は何度？`, `${known}°`,
    nearChoices(known, 10).map((v) => `${v}°`), verticalAngleSvg(known));
}
const SHAPES = [
  { name: "さんかく", svg: '<polygon points="90,20 155,100 25,100" fill="#ffe8cc" stroke="#f08c00" stroke-width="4"/>' },
  { name: "しかく", svg: '<rect x="45" y="25" width="90" height="80" fill="#d3f9d8" stroke="#37b24d" stroke-width="4"/>' },
  { name: "まる", svg: '<circle cx="90" cy="62" r="42" fill="#e5dbff" stroke="#7950f2" stroke-width="4"/>' },
  { name: "ながしかく", svg: '<rect x="20" y="40" width="140" height="50" fill="#ffe3e3" stroke="#ff6b6b" stroke-width="5"/>' },
  { name: "ごかく", svg: '<polygon points="90,15 150,60 128,108 52,108 30,60" fill="#e3f2ff" stroke="#4dabf7" stroke-width="4"/>' },
  { name: "ほし", svg: '<polygon points="90,12 105,50 146,50 113,75 125,112 90,89 55,112 67,75 34,50 75,50" fill="#fff3bf" stroke="#f08c00" stroke-width="4"/>' },
];

function geometryQuestion(lv) {
  if (lv === 1) { // 形の名前
    const shape = pick(SHAPES);
    const wrong = SHAPES.filter((s) => s.name !== shape.name)
      .sort(() => Math.random() - 0.5).slice(0, 3).map((s) => s.name);
    return choiceQuestion("この形の名前は？", shape.name, wrong,
      shapeSvgWrap(`<g transform="translate(20 15)">${shape.svg}</g>`));
  }
  if (lv === 2) return angleQuestion(); // 角度の計算（分かっている角度から求める）
  if (lv === 3) { // 長方形の面積・まわりの長さ
    const w = rand(3, 12), h = rand(3, 12);
    if (Math.random() < 0.5) {
      return choiceQuestion("長方形の面積は？", `${w * h}cm²`,
        nearChoices(w * h).map((v) => `${v}cm²`), rectSvg(w, h));
    }
    return choiceQuestion("長方形のまわりの長さは？", `${(w + h) * 2}cm`,
      nearChoices((w + h) * 2).map((v) => `${v}cm`), rectSvg(w, h));
  }
  if (lv === 4) { // 三角形・平行四辺形の面積
    if (Math.random() < 0.5) {
      const base = pick([4, 6, 8, 10, 12]), height = rand(3, 12);
      const ans = (base * height) / 2;
      return choiceQuestion("三角形の面積は？", `${ans}cm²`,
        nearChoices(ans).map((v) => `${v}cm²`), triSvg(base, height));
    }
    const base = rand(4, 12), height = rand(3, 10);
    return choiceQuestion("平行四辺形の面積は？", `${base * height}cm²`,
      nearChoices(base * height).map((v) => `${v}cm²`), paraSvg(base, height));
  }
  // lv5: 円の面積（円周率3.14）とL字型の面積
  if (Math.random() < 0.5) {
    const r = pick([2, 3, 4, 5, 10]);
    const ans = Math.round(r * r * 3.14 * 100) / 100;
    // 半径2だと円周と面積が同じ数になるので、正解と重なる誤答は外して補う
    const wrong = [...new Set([r * 2 * 3.14, r * r * 3, ans + 3.14, ans * 2, ans + 6.28]
      .map((v) => `${Math.round(v * 100) / 100}cm²`))].filter((w) => w !== `${ans}cm²`).slice(0, 3);
    return choiceQuestion("円の面積は？（円周率は3.14）", `${ans}cm²`, wrong, circleSvg(r));
  }
  const w = rand(8, 14), h = rand(6, 12);
  const cw = rand(2, w - 4), ch = rand(2, h - 3); // 切り取る部分
  const ans = w * h - cw * ch;
  return choiceQuestion("この形の面積は？", `${ans}cm²`,
    nearChoices(ans).map((v) => `${v}cm²`), lShapeSvg(w, h, cw, ch));
}

// ================= とけい・たんい =================
// アナログ時計のSVG。針の角度は data 属性にも入れて、あとで検証できるようにする
export function clockSvg(hour, minute) {
  const cx = 90, cy = 62, r = 50;
  const minAngle = minute * 6;                    // 分針: 1分で6度
  const hourAngle = (hour % 12) * 30 + minute * 0.5; // 時針: 1時間で30度、1分で0.5度
  const hand = (angle, len) => {
    const rad = ((angle - 90) * Math.PI) / 180; // 12時の向きが上になるよう-90度
    return [cx + len * Math.cos(rad), cy + len * Math.sin(rad)];
  };
  const [hx, hy] = hand(hourAngle, 28);
  const [mx, my] = hand(minAngle, 42);
  let ticks = "";
  for (let i = 0; i < 12; i++) {
    const [x1, y1] = hand(i * 30, 44);
    const [x2, y2] = hand(i * 30, 49);
    ticks += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#868e96" stroke-width="3"/>`;
  }
  return `<svg viewBox="0 0 180 124" class="shapeSvg" data-hour="${hour}" data-minute="${minute}" data-hour-angle="${hourAngle}" data-minute-angle="${minAngle}">`
    + `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" stroke="#4dabf7" stroke-width="4"/>${ticks}`
    + `<text x="${cx}" y="${cy - 34}" text-anchor="middle">12</text>`
    + `<text x="${cx + 38}" y="${cy + 5}" text-anchor="middle">3</text>`
    + `<text x="${cx}" y="${cy + 44}" text-anchor="middle">6</text>`
    + `<text x="${cx - 38}" y="${cy + 5}" text-anchor="middle">9</text>`
    + `<line x1="${cx}" y1="${cy}" x2="${hx.toFixed(1)}" y2="${hy.toFixed(1)}" stroke="#234" stroke-width="6" stroke-linecap="round"/>`
    + `<line x1="${cx}" y1="${cy}" x2="${mx.toFixed(1)}" y2="${my.toFixed(1)}" stroke="#ff6b6b" stroke-width="5" stroke-linecap="round"/>`
    + `<circle cx="${cx}" cy="${cy}" r="5" fill="#234"/></svg>`;
}
const timeText = (h, m) => (m === 0 ? `${h}じ` : `${h}じ${m}ぷん`);

function readClockQuestion(minutes) {
  const hour = rand(1, 12), minute = pick(minutes);
  const ans = timeText(hour, minute);
  const wrong = new Set();
  while (wrong.size < 3) {
    const t = timeText(rand(1, 12), pick(minutes));
    if (t !== ans) wrong.add(t);
  }
  return choiceQuestion("なんじ なんぷん？", ans, [...wrong], clockSvg(hour, minute));
}

function clockQuestion(lv) {
  if (lv === 1) return readClockQuestion([0, 30]);
  if (lv === 2) return readClockQuestion([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]);
  if (lv === 3) { // ○分後、長さの単位（cm↔m、mm↔cm）
    const kind = pick(["later", "length", "length"]);
    if (kind === "later") {
      const hour = rand(1, 11), minute = pick([0, 10, 20, 30, 40]);
      const add = pick([10, 20, 30]);
      const total = hour * 60 + minute + add;
      const ans = timeText(Math.floor(total / 60), total % 60);
      const wrong = new Set();
      while (wrong.size < 3) {
        const t = timeText(rand(1, 12), pick([0, 10, 20, 30, 40, 50]));
        if (t !== ans) wrong.add(t);
      }
      return choiceQuestion(`${timeText(hour, minute)}の ${add}ぷん後は？`, ans, [...wrong]);
    }
    if (Math.random() < 0.5) {
      const m = rand(2, 9);
      return keypadQuestion(`${m}m は 何cm？`, m * 100);
    }
    const cm = rand(2, 9);
    return keypadQuestion(`${cm}cm は 何mm？`, cm * 10);
  }
  if (lv === 4) { // 重さ（g↔kg）、かさ（mL↔L）、時間の長さ
    const kind = pick(["weight", "volume", "duration"]);
    if (kind === "weight") {
      const kg = rand(2, 9);
      if (Math.random() < 0.5) return keypadQuestion(`${kg}kg は 何g？`, kg * 1000);
      return keypadQuestion(`${kg * 1000}g は 何kg？`, kg);
    }
    if (kind === "volume") {
      if (Math.random() < 0.5) {
        const l = rand(2, 9);
        return keypadQuestion(`${l}L は 何mL？`, l * 1000);
      }
      const l = rand(2, 9);
      return keypadQuestion(`${l * 1000}mL は 何L？`, l);
    }
    const start = pick([0, 10, 20, 30]);
    const dur = pick([20, 30, 40, 50]);
    return keypadQuestion(`${start}ぷんから ${start + dur}ぷんまでは 何ぷん？`, dur);
  }
  // lv5: 小数の単位変換と、時をまたぐ時間計算
  const kind = pick(["decimal", "mixed", "later"]);
  if (kind === "decimal") {
    const v = pick([1.5, 2.5, 0.5, 3.5, 1.2, 2.4]);
    if (Math.random() < 0.5) return keypadQuestion(`${v}m は 何cm？`, Math.round(v * 100));
    return keypadQuestion(`${v}kg は 何g？`, Math.round(v * 1000));
  }
  if (kind === "mixed") {
    const kg = rand(1, 5), g = pick([100, 200, 300, 500, 800]);
    return keypadQuestion(`${kg}kg${g}g は 何g？`, kg * 1000 + g);
  }
  const hour = rand(1, 11), minute = pick([40, 45, 50, 55]);
  const add = pick([15, 20, 30, 45]);
  const total = hour * 60 + minute + add;
  const ans = timeText(Math.floor(total / 60), total % 60);
  const wrong = new Set();
  while (wrong.size < 3) {
    const t = timeText(rand(1, 12), pick([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]));
    if (t !== ans) wrong.add(t);
  }
  return choiceQuestion(`${timeText(hour, minute)}の ${add}ぷん後は？`, ans, [...wrong]);
}

// ================= にがて復習 =================
// 間違えた問題は問題文ごと保存するので、そのまま再出題できる
export function getWrongList() {
  try { return JSON.parse(localStorage.getItem("kukuWrong") || "[]"); }
  catch { return []; }
}
function saveWrongList(list) {
  try { localStorage.setItem("kukuWrong", JSON.stringify(list.slice(-100))); }
  catch { /* 保存できなくてもゲームは続ける */ }
}

export function recordWrong(question) {
  const list = getWrongList();
  const found = list.find((q) => q.text === question.text && q.answerText === question.answerText);
  if (found) found.count = (found.count || 1) + 1; // 同じ問題は回数を増やす
  else list.push({
    text: question.text, answer: question.answer, answerText: question.answerText,
    type: question.type, choices: question.choices || null, svg: question.svg || "",
    category: state.category, stageLevel: state.stageLevel, count: 1,
  });
  saveWrongList(list);
}

// 復習で正解したら回数を減らし、0になったら記録から外す
export function resolveWrong(question) {
  const list = getWrongList();
  const found = list.find((q) => q.text === question.text && q.answerText === question.answerText);
  if (!found) return;
  found.count = (found.count || 1) - 1;
  saveWrongList(list.filter((q) => q.count > 0)); // count 0 は外す（0 || 1 だと残ってしまう）
}

function reviewQuestion() {
  const list = getWrongList();
  const q = pick(list);
  // 旧バージョンの記録（問題文と答えだけ）でも出題できるように補う
  let question;
  if (!q.type) {
    const num = Number(q.answerText);
    if (!Number.isNaN(num)) question = keypadQuestion(q.text, num);
    else question = choiceQuestion(q.text, q.answerText,
      SHAPES.map((s) => s.name).filter((n) => n !== q.answerText).slice(0, 3));
  } else if (q.type === "choice") {
    question = choiceQuestion(q.text, q.answerText,
      q.choices.filter((c) => c !== q.answerText), q.svg || "");
  } else {
    question = keypadQuestion(q.text, q.answer);
  }
  question.category = q.category;     // 記録時のカテゴリ・レベル（制限時間用）
  question.stageLevel = q.stageLevel;
  return question;
}

// ================= レベル解放 =================
// 解放済みの最大レベルをカテゴリごとに保存する（新規キー。旧データとは別）
// レベル制のあるカテゴリ（復習と全部ランダムはレベル制なし）
const LEVELED = ["add", "sub", "mul", "div", "fracdec", "geometry", "clock"];
export function loadProgress() {
  const progress = {};
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem("kukuProgress") || "{}"); } catch { saved = {}; }
  // 旧「けいさん」(calc) の解放状態は演算別に分けられないので引き継がない。
  // ずけい・とけいは旧キー名のままなので、そのまま引き継げる。
  for (const id of LEVELED) progress[id] = Math.min(5, Math.max(1, saved[id] || 1));
  return progress;
}

// クリア時に次レベルを開く。新しく開いたらそのレベル番号、開かなかったら null
export function unlockNext(category, clearedLevel) {
  if (!LEVELED.includes(category) || clearedLevel >= 5) return null;
  const progress = loadProgress();
  if (progress[category] > clearedLevel) return null; // すでに開いている
  progress[category] = clearedLevel + 1;
  try { localStorage.setItem("kukuProgress", JSON.stringify(progress)); } catch { /* 続行 */ }
  return clearedLevel + 1;
}

const GENERATORS = {
  add: addQuestion, sub: subQuestion, mul: mulQuestion, div: divQuestion,
  fracdec: fracDecQuestion, geometry: geometryQuestion, clock: clockQuestion,
};

export function generateQuestion() {
  const { category, stageLevel } = state;
  let q, cat = category, lv = stageLevel;
  if (category === "review") {
    q = reviewQuestion();
    // 復習は記録時のカテゴリ・レベルで制限時間を決める（旧記録は不明なので既定値）
    cat = q.category || "review";
    lv = q.stageLevel || 3;
  } else if (category === "random") {
    // 全部ランダム: 復習以外の全カテゴリから混ぜる。
    // レベルはそのカテゴリの解放済み範囲（最低2まで）から選ぶので、進み具合に合った難しさになる
    cat = pick(LEVELED);
    const unlocked = loadProgress()[cat];
    lv = rand(1, Math.max(2, unlocked));
    q = GENERATORS[cat](lv);
  } else {
    q = GENERATORS[category](stageLevel);
  }
  // どのカテゴリ・レベルの問題かを問題自体に持たせる（制限時間の決定に使う）
  q.category = cat;
  q.stageLevel = lv;
  return q;
}

// ================= 1問ごとの制限時間 =================
// 冒険全体ではなく1問ごとに数える。全問題90秒スタートで、
// その冒険の中で正解を重ねるほど制限時間が伸びる（連続正解数×5秒）。
// 間違えるとボーナス分はなくなり、90秒に戻る。
export const BASE_QUESTION_TIME = 90;
export function questionTimeLimit(question, playerLevel, combo = 0) {
  return BASE_QUESTION_TIME + combo * 5 + getLevelBenefits(playerLevel).timeBonus;
}

export function checkAnswer(question, userInput) {
  if (question.type === "choice") return userInput === question.answer;
  return Math.abs(Number(userInput) - question.answer) < 0.001; // 小数の誤差を許す
}

export function damageMonster(amount = 5) {
  state.monsterHp -= amount;
  if (state.monsterHp < 0) state.monsterHp = 0;
}

export function addExp(isClear) {
  const base = 10;
  const gained = state.defeatedCount * base;
  const bonus = isClear ? 10 : 0;
  const total = gained + bonus;
  state.playerExp += total;
  const levelBefore = state.playerLevel;
  state.leveledUp = false;
  while (state.playerExp >= state.nextExp) {
    state.playerExp -= state.nextExp;
    state.playerLevel++;
    state.nextExp = Math.floor(state.nextExp * 1.4);
    state.leveledUp = true;
  }
  // 旧バージョンと同じキー・同じ形で保存する（レベルを引き継ぐため）
  localStorage.setItem("kukuPlayer", JSON.stringify({
    level: state.playerLevel, exp: state.playerExp, nextExp: state.nextExp,
  }));
  return { gained, bonus, total, levelBefore, levelAfter: state.playerLevel };
}

// ================= モンスター図鑑 =================
// 3種（スライム/モンスター/ドラゴン）×4バリエーション（通常/いろちがい/くろ/にじいろ）
// 画像ファイル名の対応は旧版の monsterSets と同じ並び
export const MONSTERS = [
  { src: "/monsters/monster_lv1.webp", name: "ぷにスライム", rarity: "normal" },
  { src: "/monsters/monster_lv4.webp", name: "いろちがいスライム", rarity: "color" },
  { src: "/monsters/monster_lv7.webp", name: "くろスライム", rarity: "black" },
  { src: "/monsters/monster_lv10.webp", name: "にじいろスライム", rarity: "rainbow" },
  { src: "/monsters/monster_lv2.webp", name: "げんきモンスター", rarity: "normal" },
  { src: "/monsters/monster_lv5.webp", name: "いろちがいモンスター", rarity: "color" },
  { src: "/monsters/monster_lv8.webp", name: "くろモンスター", rarity: "black" },
  { src: "/monsters/monster_lv11.webp", name: "にじいろモンスター", rarity: "rainbow" },
  { src: "/monsters/monster_lv3.webp", name: "ちびドラゴン", rarity: "normal" },
  { src: "/monsters/monster_lv6.webp", name: "いろちがいドラゴン", rarity: "color" },
  { src: "/monsters/monster_lv9.webp", name: "くろドラゴン", rarity: "black" },
  { src: "/monsters/monster_lv12.webp", name: "にじいろドラゴン", rarity: "rainbow" },
];
export const monsterBySrc = (src) => MONSTERS.find((m) => m.src === src);

// 討伐記録は新規キー kukuDex に { 画像パス: 討伐数 } で保存する（既存キーとは別）
export function loadDex() {
  try { return JSON.parse(localStorage.getItem("kukuDex") || "{}"); }
  catch { return {}; }
}
// 討伐を記録する。図鑑に初めて載ったら true（結果画面でお知らせするため）
export function recordDefeat(src) {
  const dex = loadDex();
  const isNew = !dex[src];
  dex[src] = (dex[src] || 0) + 1;
  try { localStorage.setItem("kukuDex", JSON.stringify(dex)); } catch { /* 続行 */ }
  return isNew;
}
export function dexCount() {
  const dex = loadDex();
  return MONSTERS.filter((m) => dex[m.src] > 0).length;
}

// ================= レベルメリット =================
// レベルを上げる理由を数字で見せるための表。計算はここに集めて、
// ホーム表示・バトル・結果画面で同じ値を使う（表示と実際がずれないように）
export function getTitle(level) {
  if (level >= 16) return "でんせつの算数王";
  if (level >= 12) return "算数マスター";
  if (level >= 8) return "モンスター博士";
  if (level >= 5) return "九九ハンター";
  if (level >= 3) return "けいさんチャレンジャー";
  return "さんすう見習い";
}
export function getLevelBenefits(level) {
  const rareBonus = level * 0.005; // レア出現率の上乗せ（旧版の補正を少し広げた）
  return {
    level,
    title: getTitle(level),
    damageBonus: level,                          // 正解ダメージ 10 + この値 + コンボ
    timeBonus: Math.floor(level / 5) * 5,        // レベル5ごとに1問の制限時間+5秒
    // 出現率（%表示用）。しきい値の差がそのまま各バリエーションの確率になる
    colorRate: 15 + rareBonus * 100,
    blackRate: 3 + rareBonus * 40,
    rainbowRate: 1 + rareBonus * 20,
    // バトルで使う累積しきい値（0〜1）
    thresholds: [0.15 + rareBonus, 0.18 + rareBonus * 1.4, 0.19 + rareBonus * 1.6],
  };
}
// 次のレベルで何が良くなるかを1行で返す（ホームの「つぎのレベルで○○」用）
export function nextLevelBenefit(level) {
  const now = getLevelBenefits(level);
  const next = getLevelBenefits(level + 1);
  const gains = [`ダメージ+${next.damageBonus}`];
  if (next.timeBonus > now.timeBonus) gains.push(`1問の制限時間 +${next.timeBonus}秒`);
  if (next.title !== now.title) gains.push(`称号「${next.title}」`);
  gains.push("レアが出やすくなる");
  return gains.join("・");
}
// レベルアップで実際に上がったものを列挙する（結果画面用）
export function levelUpMessages(before, after) {
  if (after <= before) return [];
  const a = getLevelBenefits(before), b = getLevelBenefits(after);
  const msgs = [`ダメージが +${a.damageBonus} → +${b.damageBonus} に上がった！`];
  if (b.timeBonus > a.timeBonus) msgs.push(`1問の制限時間が +${a.timeBonus}秒 → +${b.timeBonus}秒 になった！`);
  msgs.push(`いろちがい出現率 ${a.colorRate.toFixed(1)}% → ${b.colorRate.toFixed(1)}%！`);
  if (b.title !== a.title) msgs.push(`称号が「${b.title}」になった！`);
  return msgs;
}
