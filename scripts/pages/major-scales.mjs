// Knowledge article: the scales of the 15 major keys (C major, 7 sharp keys, 7 flat keys), with the
// whole / half step pattern, the notes E♯ B♯ C♭ F♭, and the keys that sound the same.
// Every table and staff is computed from the app's game.mjs (common.mjs), so it cannot go wrong by hand;
// common.mjs also stops the build if a scale is not whole-whole-half-whole-whole-whole-half.
// Reading key signatures is NoteFlash's article (key-signatures); this one links to it instead of repeating it.
import { STAGES, scale, nm, letter, keyName, sigText, scaleFig, oddNote, ENHARMONIC, toc, wideTable, OTHER } from "./common.mjs";

const ORDER = [0, 1, 2, 3, 4, 5, 6, 7, -1, -2, -3, -4, -5, -6, -7].filter((n) => STAGES.includes(n));
// Keys that have a note named E♯ B♯ C♭ F♭, and those notes
const ODD = ORDER.map((n) => [n, [...new Map(scale(n).filter(oddNote).map((x) => [x.l, x])).values()]]).filter(([, xs]) => xs.length);

const HEAD = {
  en: ["Key", "Key signature", "Scale"],
  ja: ["調", "調号", "音階"],
};
// Each note in its cell; notes with ♯ / ♭ in bold, so the changed notes stand out
const noteCells = (lang, n) => scale(n).map((x) => `<td>${x.a ? `<b>${nm(lang, x.l, x.a)}</b>` : nm(lang, x.l, x.a)}</td>`).join("");
const scaleTable = (lang) => wideTable(lang, `  <table class="scales">
    <thead><tr><th scope="col">${HEAD[lang][0]}</th><th scope="col">${HEAD[lang][1]}</th><th scope="col" colspan="8">${HEAD[lang][2]}</th></tr></thead>
    <tbody>
${ORDER.map((n) => `      <tr><th scope="row">${keyName(lang, n)}${lang === "ja" ? `<br><small>${keyName("en", n)}</small>` : ""}</th><td>${n ? `${Math.abs(n)}${n > 0 ? "♯" : "♭"}` : "—"}</td>${noteCells(lang, n)}</tr>`).join("\n")}
    </tbody>
  </table>`);

const ODD_ROWS = (lang) => ODD.map(([n, xs]) => `<li>${keyName(lang, n)}${lang === "ja" ? "：" : ": "}${xs.map((x) => `<b>${nm(lang, x.l, x.a)}</b>`).join(lang === "ja" ? "・" : ", ")}</li>`).join("\n");
const pairs = (lang) => ENHARMONIC.map(([s, f]) => `<tr><td>${keyName(lang, s)}</td><td>${sigText(lang, s)}</td><td>${keyName(lang, f)}</td><td>${sigText(lang, f)}</td></tr>`).join("\n");
const pairTable = (lang) => wideTable(lang, `  <table>
    <thead><tr><th scope="col">${lang === "ja" ? "♯で書く調" : "With sharps"}</th><th scope="col">${lang === "ja" ? "調号" : "Key signature"}</th><th scope="col">${lang === "ja" ? "♭で書く調" : "With flats"}</th><th scope="col">${lang === "ja" ? "調号" : "Key signature"}</th></tr></thead>
    <tbody>
${pairs(lang)}
    </tbody>
  </table>`);

const fsharp = ORDER.find((n) => n > 0 && scale(n).some(oddNote)), cflat = ORDER.find((n) => n < 0 && scale(n).some((x) => x.a === -1 && x.l === 3));
const fsharpOdd = scale(fsharp).find(oddNote), cflatOdd = scale(cflat).find((x) => x.a === -1 && x.l === 3);
// The white key with the same sound: E♯ = F, B♯ = C, F♭ = E, C♭ = B
const WHITE = { "2,1": 3, "6,1": 0, "3,-1": 2, "0,-1": 6 };
const white = (x) => WHITE[`${x.l},${x.a}`];

export default {
  slug: "major-scales",
  modified: "2026-12-14",
  en: {
    title: "All 15 Major Scales: Notes, Key Signatures, and the Keys That Sound the Same",
    heading: "The scales of the 15 major keys",
    nav: "The 15 major scales",
    description: "The notes of all 15 major scales in one table: C major, the 7 sharp keys, and the 7 flat keys. The whole-and-half-step pattern, why E♯, B♯, C♭, and F♭ appear, and the keys that sound the same (B / C♭, F♯ / G♭, C♯ / D♭).",
    body: () => `
<p class="lead">There are 12 different notes in an octave, so there are 12 major scales by sound. Written down, there are 15: three of them can be written either with sharps or with flats. This page lists all 15, note by note.</p>
${toc("On this page", [["pattern", "The pattern of a major scale"], ["table", "The 15 major scales"], ["odd", "E♯, B♯, C♭, and F♭"], ["same", "Keys that sound the same"], ["staff", "The scales on the staff"], ["practice", "Practising in NoteChain"]])}

<h2 id="pattern">1. The pattern of a major scale</h2>
<p>A major scale is eight notes from the tonic up to the tonic an octave higher. The steps between them always follow the same pattern: <b>whole, whole, half, whole, whole, whole, half</b> (a whole step is two half steps, like C to D; a half step is the next key on the piano, like E to F).</p>
<p>On the white keys, the pattern starts on C: E–F and B–C are the two half steps. Starting on any other note, some notes must be raised or lowered to keep the pattern, and those sharps or flats are the key signature. A second rule fixes how they are written: <b>every letter is used once</b>. G major is G A B C D E F♯ G – the seventh note is F♯, not G♭, because G is already the first note.</p>

<h2 id="table">2. The 15 major scales</h2>
<p>The notes with a sharp or flat are in bold. The keys are in the order of the <a href="../circle-of-fifths/">circle of fifths</a>: each sharp key has one sharp more than the one above it, and each flat key one flat more.</p>
${scaleTable("en")}
<p class="cap">Computed with the rules the game uses; every row is checked to be whole-whole-half-whole-whole-whole-half.</p>
<p>Which notes a key signature changes, and in what order the sharps and flats are written, is explained in <a href="${OTHER.keySignatures.en}">How to read key signatures quickly</a> (NoteFlash).</p>

<h2 id="odd">3. E♯, B♯, C♭, and F♭</h2>
<p>Because every letter is used once, keys with many sharps or flats need notes that look odd at first:</p>
<ul>
${ODD_ROWS("en")}
</ul>
<p>In F♯ major the seventh note is ${letter(fsharpOdd.l, fsharpOdd.a)}: it sounds like ${letter(white(fsharpOdd))} (the same piano key), but it has to be called E-something, because F is already taken by F♯. In the same way, C♭ major has ${letter(cflatOdd.l, cflatOdd.a)}, the same key as ${letter(white(cflatOdd))}. They are not mistakes – they are what keeps the scale readable, one note on each line or space of the staff.</p>

<h2 id="same">4. Keys that sound the same</h2>
<p>Three pairs of keys use the same piano keys and sound the same; only the writing differs. In each pair the numbers of sharps and flats add up to 12.</p>
${pairTable("en")}
<p>Which one a piece uses depends on the music around it and on what is easier to read. Beyond seven sharps or flats a key would need double sharps or double flats (G♯ major would need an F double sharp), so it is usually written as the key with the same sound instead (A♭ major). For sharps and flats in chord charts, see <a href="${OTHER.sharpsFlats.en}">Sharps or flats?</a> (Chord Transposer).</p>

<h2 id="staff">5. The scales on the staff</h2>
<p>Each scale written from its tonic, with the sharps and flats in front of the notes (in a piece they would be in the key signature).</p>
${ORDER.map((n) => scaleFig("en", n, `${keyName("en", n)}: ${scale(n).map((x) => letter(x.l, x.a)).join(" ")}`)).join("\n")}

<h2 id="practice">6. Practising in NoteChain</h2>
<p>In NoteChain you trace these scales on a board of note tiles. All 15 keys can be chosen. On Hard and Very hard, the notes the key changes also appear without the change (plain F in G major), in the same colour, so you have to read every ♯ and ♭ – E♯, B♯, C♭, and F♭ included. The page of each key in the game shows its scale; tap a note to hear it. See <a href="../guide/">How to play</a>.</p>
`,
  },
  ja: {
    title: "長調の音階一覧：15の調の音と調号、同じ音に聞こえる調",
    heading: "15の長調の音階",
    nav: "15の長調の音階",
    description: "ハ長調、♯の調 7 つ、♭の調 7 つ、15の長調の音階を 1 つの表にまとめました。全全半全全全半のならび、ミ♯・シ♯・ド♭・ファ♭が出てくる理由、同じ音に聞こえる調（ロ長調と変ハ長調など）も説明します。",
    body: () => `
<p class="lead">1 オクターブの中の音は 12 なので、音の高さで数えると長調は 12 です。でも楽譜に書くと 15 になります。3 つの調は、♯でも♭でも書けるからです。このページでは 15 の長調の音階を、1 音ずつ表にしました。</p>
${toc("このページの内容", [["pattern", "長調の音階のならび"], ["table", "15の長調の音階"], ["odd", "ミ♯・シ♯・ド♭・ファ♭"], ["same", "同じ音に聞こえる調"], ["staff", "五線譜で見る"], ["practice", "NoteChain での練習"]])}

<h2 id="pattern">1. 長調の音階のならび</h2>
<p>長調の音階は、主音から 1 オクターブ上の主音までの 8 つの音です。音と音の間は、いつも<b>全・全・半・全・全・全・半</b>（全音・半音）のならびです。半音はピアノのとなりの鍵盤（ミとファなど）、全音は半音 2 つ分（ドとレなど）です。</p>
<p>白い鍵盤だけでこのならびになるのは、ドから始めたときだけです（ミ–ファ、シ–ドが半音）。ほかの音から始めると、このならびにするためにいくつかの音を上げたり下げたりする必要があり、その♯・♭が調号になります。書き方にはもう 1 つ決まりがあり、<b>ドレミファソラシを 1 回ずつ使います</b>。ト長調はソ ラ シ ド レ ミ ファ♯ ソ。7 番目の音はソ♭ではなくファ♯です。ソはもう最初に使っているからです。</p>

<h2 id="table">2. 15の長調の音階</h2>
<p>♯・♭のつく音を太字にしています。調は<a href="../circle-of-fifths/">五度圏</a>の順にならべました。♯の調は上の調より♯が 1 つ多く、♭の調は♭が 1 つ多くなります。</p>
${scaleTable("ja")}
<p class="cap">ゲームと同じ決まりで計算した表です。どの行も全・全・半・全・全・全・半になっていることを確かめています。</p>
<p>調号がどの音を変えるか、♯・♭がどの順番で書かれるかは、<a href="${OTHER.keySignatures.ja}">調号をすばやく読むコツ</a>（NoteFlash）で説明しています。</p>

<h2 id="odd">3. ミ♯・シ♯・ド♭・ファ♭</h2>
<p>ドレミファソラシを 1 回ずつ使うので、♯・♭の多い調では、見慣れない音が出てきます。</p>
<ul>
${ODD_ROWS("ja")}
</ul>
<p>嬰ヘ長調の 7 番目の音は${nm("ja", fsharpOdd.l, fsharpOdd.a)}です。ピアノでは${nm("ja", white(fsharpOdd))}と同じ鍵盤ですが、ファはもうファ♯として使っているので、ミの仲間として書きます。同じように、変ハ長調には${nm("ja", cflatOdd.l, cflatOdd.a)}（${nm("ja", white(cflatOdd))}と同じ鍵盤）が出てきます。まちがいではなく、五線譜の線と間に 1 音ずつ書けて、楽譜が読みやすくなるための書き方です。</p>

<h2 id="same">4. 同じ音に聞こえる調</h2>
<p>次の 3 組は、ピアノでは同じ鍵盤を使い、同じ音に聞こえます。ちがうのは書き方だけです。どの組も、♯と♭の数を足すと 12 になります。</p>
${pairTable("ja")}
<p>どちらで書くかは、前後の曲の流れや読みやすさで決まります。♯・♭が 7 つより多い調はダブルシャープやダブルフラットが必要になるので（嬰ト長調ならファのダブルシャープ）、ふつうは同じ音の別の調（変イ長調）で書きます。コード譜での♯と♭の使い分けは<a href="${OTHER.sharpsFlats.ja}">#と♭の使い分け</a>（Chord Transposer）へ。</p>

<h2 id="staff">5. 五線譜で見る</h2>
<p>それぞれの音階を主音から書きました。♯・♭は音符の前に書いています（曲の中では調号にまとめて書きます）。</p>
${ORDER.map((n) => scaleFig("ja", n, `${keyName("ja", n)}：${scale(n).map((x) => nm("ja", x.l, x.a)).join(" ")}`)).join("\n")}

<h2 id="practice">6. NoteChain での練習</h2>
<p>NoteChain では、この音階を音名タイルの盤面でなぞります。15 の調はすべて選べます。ハードとベリーハードでは、調号で変わる音に、変わる前の音（ト長調ならただのファ）が同じ色で混ざるので、♯・♭を 1 つずつ読む必要があります。ミ♯・シ♯・ド♭・ファ♭も出てきます。ゲームの中の調のページでも音階が見られ、タイルを押すと音が鳴ります。<a href="../guide/">遊び方</a>もご覧ください。</p>
`,
  },
};
