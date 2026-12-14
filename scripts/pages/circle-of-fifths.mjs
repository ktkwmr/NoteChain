// Knowledge article: the circle of fifths – the 15 major keys (and their relative minors) around a circle,
// why each step adds one sharp or flat, the keys that meet at the bottom, and what it is good for.
// The diagram and every table are computed from the app's game.mjs (common.mjs).
import { STAGES, scale, changed, tonic, nm, letter, keyName, keyShort, ENHARMONIC, pitchClass, toc, wideTable, OTHER, escapeHtml } from "./common.mjs";

// Clockwise from the top: C, G, D … with the flat keys from the left; positions 5–7 hold two keys
const AROUND = Array.from({ length: 12 }, (_, i) => [i <= 7 ? i : null, i >= 5 ? i - 12 : null].filter((n) => n !== null && STAGES.includes(n)));
// Each step clockwise is a perfect fifth up (7 half steps); the build stops if not
for (let i = 0; i < 12; i++) {
  const a = tonic(AROUND[i][0]), b = tonic(AROUND[(i + 1) % 12][0]);
  if ((pitchClass(b) - pitchClass(a) + 12) % 12 !== 7) throw new Error(`circle: step ${i} is not a fifth`);
}
// Neighbours share six of their seven notes
const shared = (p, q) => { const s = new Set(scale(p).slice(0, 7).map((x) => `${x.l}${x.a}`)); return scale(q).slice(0, 7).filter((x) => s.has(`${x.l}${x.a}`)).length; };
for (let n = -7; n < 7; n++) if (shared(n, n + 1) !== 6) throw new Error(`circle: ${n} and ${n + 1} do not share six notes`);

// The new sharp is the 7th note of the new key, the new flat its 4th note
const degreeOf = (n, x) => scale(n).findIndex((y) => y.l === x.l && y.a === x.a) + 1;
for (const n of STAGES) if (n) { const d = degreeOf(n, changed(n).at(-1)); if (d !== (n > 0 ? 7 : 4)) throw new Error(`circle: the new note of ${n} is degree ${d}`); }

function circleSvg(lang, title) {
  const cx = 190, cy = 190, R1 = 150, R2 = 112, R3 = 74;
  let s = `<circle cx="${cx}" cy="${cy}" r="${R1 + 26}" fill="none" stroke="currentColor" stroke-opacity=".25"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${R2 - 12}" fill="none" stroke="currentColor" stroke-opacity=".25"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${R3 - 26}" fill="none" stroke="currentColor" stroke-opacity=".25"/>`;
  const at = (i, r) => { const t = (i / 12) * 2 * Math.PI; return [cx + r * Math.sin(t), cy - r * Math.cos(t)].map((v) => Math.round(v * 10) / 10); };
  const text = (x, y, str, size, extra = "") => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" dominant-baseline="central"${extra}>${escapeHtml(str)}</text>`;
  AROUND.forEach((ns, i) => {
    const [x, y] = at(i, R1), [xs, ys] = at(i, R2), [xm, ym] = at(i, R3);
    const sig = ns.map((n) => (n ? `${Math.abs(n)}${n > 0 ? "♯" : "♭"}` : "0")).join(" / ");
    if (ns.length === 1) s += text(x, y, keyShort(ns[0]), 20, ' font-weight="700"');
    else s += text(x, y - 11, keyShort(ns[0]), 17, ' font-weight="700"') + text(x, y + 11, keyShort(ns[1]), 17, ' font-weight="700"');
    s += text(xs, ys, sig, 11, ' fill-opacity=".7"');
    if (ns.length === 1) s += text(xm, ym, keyShort(ns[0], true), 13);
    else s += text(xm, ym - 7, keyShort(ns[0], true), 11) + text(xm, ym + 7, keyShort(ns[1], true), 11);
  });
  return `<svg viewBox="0 0 380 380" xmlns="http://www.w3.org/2000/svg" role="img" fill="currentColor" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif"><title>${escapeHtml(title)}</title>${s}</svg>`;
}
const circleFig = (lang, title, caption) => `<figure class="circle">${circleSvg(lang, title)}<figcaption>${caption}</figcaption></figure>`;

// One step at a time: the key and the note that changes (always the 7th / 4th note of the new key: checked above)
const STEP_HEAD = {
  en: ["Key", "From the key before"],
  ja: ["調", "前の調からの変化"],
};
const stepRows = (lang, ns) => ns.map((n) => {
  const prev = n > 0 ? n - 1 : n + 1, x = changed(n).at(-1);
  const from = lang === "ja" ? `${keyName("ja", prev)}の${nm("ja", x.l)}→${nm("ja", x.l, x.a)}` : `${keyName("en", prev)}: ${letter(x.l)} → ${letter(x.l, x.a)}`;
  return `      <tr><th scope="row">${keyName(lang, n)}</th><td>${from}</td></tr>`;
}).join("\n");
const stepTable = (lang, ns) => wideTable(lang, `  <table>
    <thead><tr>${STEP_HEAD[lang].map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead>
    <tbody>
${stepRows(lang, ns)}
    </tbody>
  </table>`);
const SHARPS = STAGES.filter((n) => n > 0), FLATS = STAGES.filter((n) => n < 0).sort((a, b) => b - a);
const list = (lang, ns, minor = false) => ns.map((n) => (lang === "ja" ? keyName("ja", n, minor).replace(/長調|短調/, "") : keyShort(n, minor))).join(lang === "ja" ? "・" : " ");
const pairs = (lang) => ENHARMONIC.map(([s, f]) => `${keyName(lang, s)} = ${keyName(lang, f)}`).join(lang === "ja" ? "、" : ", ");

export default {
  slug: "circle-of-fifths",
  modified: "2026-12-14",
  en: {
    title: "The Circle of Fifths Explained: Why Each Key Adds One Sharp or Flat",
    heading: "The circle of fifths",
    nav: "The circle of fifths",
    description: "The circle of fifths with all 15 major keys and their relative minors: why each step adds one sharp or flat, which note changes, where the sharp and flat keys meet, and how to use it to remember the keys.",
    body: () => `
<p class="lead">The circle of fifths puts the keys around a circle so that neighbours differ by only one note. Going clockwise adds a sharp, going anticlockwise adds a flat. Once you see why, the key signatures of all 15 major keys follow from one idea.</p>
${toc("On this page", [["circle", "The circle"], ["sharps", "Clockwise: one sharp more"], ["flats", "Anticlockwise: one flat more"], ["bottom", "Where the two sides meet"], ["minor", "The inner ring: relative minors"], ["use", "What it is good for"], ["practice", "Practising in NoteChain"]])}

<h2 id="circle">1. The circle</h2>
${circleFig("en", "The circle of fifths: C at the top; clockwise G, D, A, E, B or C♭, F♯ or G♭, C♯ or D♭, A♭, E♭, B♭, F. Inside each key, its number of sharps or flats, and its relative minor on the inner ring.", "Outer ring: major keys. Middle: the number of sharps or flats. Inner ring: the relative minor (same key signature).")}
<p>Each step clockwise goes up a <b>fifth</b> (seven half steps): C → G → D → A → E → B → F♯ → C♯. Each step anticlockwise goes down a fifth: C → F → B♭ → E♭ → A♭ → D♭ → G♭ → C♭. Twelve steps of a fifth come back to the same key on the piano, which is why the line of keys closes into a circle.</p>

<h2 id="sharps">2. Clockwise: one sharp more</h2>
<p>G major has the same notes as C major except one: F becomes F♯. D major is G major with C raised to C♯, and so on. Each step keeps six of the seven notes and raises one – always the <b>seventh note</b> of the new key, the note just below its tonic.</p>
${stepTable("en", SHARPS)}
<p class="cap">Computed with the rules the game uses.</p>
<p>So the order of the sharps (${changed(7).map((x) => letter(x.l, x.a)).join(" ")}) is itself a line of fifths, starting two steps before G – and the tonic of each sharp key is the note a half step above its last sharp.</p>

<h2 id="flats">3. Anticlockwise: one flat more</h2>
<p>F major is C major with B lowered to B♭; B♭ major is F major with E lowered to E♭. Each step lowers one note – always the <b>fourth note</b> of the new key.</p>
${stepTable("en", FLATS)}
<p class="cap">Computed with the rules the game uses.</p>
<p>The order of the flats (${changed(-7).map((x) => letter(x.l, x.a)).join(" ")}) is the order of the sharps backwards, and from B♭ major on, the tonic of each flat key is its second-to-last flat. For reading the sharps and flats on the staff, see <a href="${OTHER.keySignatures.en}">How to read key signatures quickly</a> (NoteFlash).</p>

<h2 id="bottom">4. Where the two sides meet</h2>
<p>At the bottom of the circle the sharp side and the flat side overlap: ${pairs("en")}. Each pair is the same set of piano keys, written two ways, which is why there are 15 major keys on paper but only 12 by sound. See <a href="../major-scales/#same">Keys that sound the same</a>.</p>

<h2 id="minor">5. The inner ring: relative minors</h2>
<p>Every key signature is shared by one major key and one minor key, its <b>relative minor</b>. The minor key starts on the sixth note of the major scale, three half steps below the major tonic: A minor for C major, E minor for G major, D minor for F major. On the circle it sits just inside its major key, so the inner ring is a circle of fifths too: ${list("en", [0, ...SHARPS], true)} going clockwise.</p>

<h2 id="use">6. What it is good for</h2>
<ul>
  <li><b>Remembering key signatures</b>: count the steps from C. Three steps clockwise (A major) means three sharps; three steps anticlockwise (E♭ major) means three flats.</li>
  <li><b>Close keys</b>: neighbours share six of their seven notes, so changing to the key next door sounds smooth. That is one reason pieces often move to the key a fifth above or below.</li>
  <li><b>Chords</b>: in a major key, the three major chords I, IV, and V are the key and its two neighbours on the circle (C, F, and G in C major). See <a href="${OTHER.keyChart.en}">Chords in every key</a> (Chord Transposer).</li>
</ul>

<h2 id="practice">7. Practising in NoteChain</h2>
<p>NoteChain's key list follows the circle: C major at the top, then the sharp keys and the flat keys one step at a time. The page of each key shows the one note that changed from the key before (“Take C major, raise F to F♯, and you get G major”). Going down the list one key at a time, you learn one new note each time – and on Hard and Very hard, the note without the change appears as a fake. See <a href="../guide/#keys">the key list and the key pages</a>.</p>
`,
  },
  ja: {
    title: "五度圏とは？ 調ごとに♯・♭が 1 つずつ増える理由と覚え方",
    heading: "五度圏",
    nav: "五度圏",
    description: "15の長調と平行調を円にならべた五度圏の見方。時計回りに♯、反時計回りに♭が 1 つずつ増える理由、毎回どの音が変わるか、♯と♭の調が重なるところ、調号の覚え方への使い方を図と表で説明します。",
    body: () => `
<p class="lead">五度圏は、となり同士の調が 1 音だけちがうように、調を円にならべた図です。時計回りに進むと♯が 1 つ、反時計回りに進むと♭が 1 つ増えます。理由が分かれば、15の長調の調号はすべて 1 つの考え方で説明できます。</p>
${toc("このページの内容", [["circle", "五度圏の図"], ["sharps", "時計回り：♯が 1 つ増える"], ["flats", "反時計回り：♭が 1 つ増える"], ["bottom", "♯と♭が出会うところ"], ["minor", "内側の輪：平行調（短調）"], ["use", "何に役立つか"], ["practice", "NoteChain での練習"]])}

<h2 id="circle">1. 五度圏の図</h2>
${circleFig("ja", "五度圏：いちばん上が C（ハ長調）。時計回りに G、D、A、E、B または C♭、F♯ または G♭、C♯ または D♭、A♭、E♭、B♭、F。それぞれの♯・♭の数と、内側の輪に平行調（短調）。", "外側の輪：長調。真ん中：♯・♭の数。内側の輪：平行調（同じ調号の短調。m は短調）。")}
<p>時計回りに 1 つ進むと<b>5 度</b>（半音 7 つ）上がります。C → G → D → A → E → B → F♯ → C♯（ハ・ト・ニ・イ・ホ・ロ・嬰ヘ・嬰ハ長調）。反時計回りに進むと 5 度下がります。C → F → B♭ → E♭ → A♭ → D♭ → G♭ → C♭（ハ・ヘ・変ロ・変ホ・変イ・変ニ・変ト・変ハ長調）。5 度を 12 回重ねると、ピアノでは同じ鍵盤（何オクターブか上）に戻るので、調のならびが円になります。</p>

<h2 id="sharps">2. 時計回り：♯が 1 つ増える</h2>
<p>ト長調は、ハ長調の音のうちファだけをファ♯にした音階です。ニ長調は、ト長調のドをド♯にしたもの。1 つ進むたびに 7 つの音のうち 6 つはそのままで、1 つだけ上がります。上がるのはいつも新しい調の<b>7 番目の音</b>、つまり主音のすぐ下の音です。</p>
${stepTable("ja", SHARPS)}
<p class="cap">ゲームと同じ決まりで計算した表です。</p>
<p>だから♯の順番（${changed(7).map((x) => nm("ja", x.l, x.a)).join("・")}）も 5 度ずつのならびで、♯の調の主音は、最後の♯の半音上になります。</p>

<h2 id="flats">3. 反時計回り：♭が 1 つ増える</h2>
<p>ヘ長調は、ハ長調のシをシ♭にした音階、変ロ長調は、ヘ長調のミをミ♭にしたものです。1 つ進むたびに 1 つの音が下がります。下がるのはいつも新しい調の<b>4 番目の音</b>です。</p>
${stepTable("ja", FLATS)}
<p class="cap">ゲームと同じ決まりで計算した表です。</p>
<p>♭の順番（${changed(-7).map((x) => nm("ja", x.l, x.a)).join("・")}）は♯の順番の逆で、変ロ長調から先は、最後から 2 番目の♭が主音です。五線譜の上での調号の読み方は<a href="${OTHER.keySignatures.ja}">調号をすばやく読むコツ</a>（NoteFlash）へ。</p>

<h2 id="bottom">4. ♯と♭が出会うところ</h2>
<p>円のいちばん下では、♯の側と♭の側が重なります（${pairs("ja")}）。どの組もピアノでは同じ鍵盤で、書き方が 2 通りあるだけです。だから長調は、楽譜の上では 15、音の高さでは 12 です。<a href="../major-scales/#same">同じ音に聞こえる調</a>もご覧ください。</p>

<h2 id="minor">5. 内側の輪：平行調（短調）</h2>
<p>1 つの調号は、1 つの長調と 1 つの短調で共通です。この短調を<b>平行調</b>といいます。平行調の主音は、長調の音階の 6 番目の音（長調の主音から半音 3 つ下）です。ハ長調ならイ短調、ト長調ならホ短調、ヘ長調ならニ短調。図では長調のすぐ内側にあり、内側の輪も時計回りに${list("ja", [0, ...SHARPS], true)}と 5 度ずつならびます。</p>

<h2 id="use">6. 何に役立つか</h2>
<ul>
  <li><b>調号を覚える</b>：ハ長調から何歩目かを数えます。時計回りに 3 歩（イ長調）なら♯3 つ、反時計回りに 3 歩（変ホ長調）なら♭3 つ。</li>
  <li><b>近い調</b>：となり同士の調は 7 つの音のうち 6 つが同じなので、となりの調へ移ってもなめらかに聞こえます。曲の途中で 5 度上や 5 度下の調へ移ることが多いのは、このためでもあります。</li>
  <li><b>コード</b>：長調の 3 つのメジャーコード（I・IV・V）は、その調と五度圏で両どなりの調の主音です（ハ長調なら C・F・G）。<a href="${OTHER.keyChart.ja}">キー別のコード表</a>（Chord Transposer）もご覧ください。</li>
</ul>

<h2 id="practice">7. NoteChain での練習</h2>
<p>NoteChain の調の一覧は、五度圏の順にならんでいます。いちばん上がハ長調で、その下に♯の調と♭の調が 1 歩ずつ続きます。それぞれの調のページには、前の調から変わった 1 音が出ます（「ハ長調のファをファ♯にすると、ト長調」）。一覧を上から 1 つずつ進めば、毎回 1 音ずつ覚えられます。ハードとベリーハードでは、変わる前の音がニセモノとして出てきます。<a href="../guide/#keys">調の一覧と調のページ</a>もご覧ください。</p>
`,
  },
};
