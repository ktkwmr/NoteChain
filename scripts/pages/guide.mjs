// How to play (with screenshots from scripts/render-guide-images.mjs). Numbers come from config.mjs and
// the button labels from the app's I18N (common.mjs), so the guide follows the app.
import { C, ui, shot, toc, wideTable, nm, keyName, SYSTEM_IDS } from "./common.mjs";
import { noteName } from "../../public/notechain/names.mjs";

const pct = (d) => Math.round(C.FAKE[d] * 100);
// A button label in bold (in Japanese also in 「」, so it reads as a name inside the sentence)
const b = (lang, key) => (lang === "ja" ? `<b>「${ui(lang, key)}」</b>` : `<b>${ui(lang, key)}</b>`);

// Points for a chain of 3 … 8 tiles
const pointsTable = (lang) => {
  const ns = [3, 4, 5, 6, 7, 8];
  const head = lang === "ja" ? ["つないだ枚数", "得点"] : ["Tiles in the chain", "Points"];
  return wideTable(lang, `  <table>
    <thead><tr><th scope="row">${head[0]}</th>${ns.map((n) => `<th scope="col">${n}</th>`).join("")}</tr></thead>
    <tbody>
      <tr><th scope="row">${head[1]}</th>${ns.map((n) => `<td class="num">${C.POINTS(n)}</td>`).join("")}</tr>
    </tbody>
  </table>`);
};

// The difficulties and their share of fakes
const diffTable = (lang) => {
  const head = lang === "ja" ? ["難易度", "ニセモノ"] : ["Difficulty", "Fakes"];
  const share = (d) => (C.FAKE[d] ? (lang === "ja" ? `調号で変わる音のタイルの ${pct(d)}%` : `${pct(d)}% of the tiles of the notes the key changes`) : lang === "ja" ? "なし" : "none");
  return `<div class="table-wrap"><table class="text">
    <thead><tr><th scope="col">${head[0]}</th><th scope="col">${head[1]}</th></tr></thead>
    <tbody>
${C.DIFFICULTIES.map((d) => `      <tr><th scope="row">${ui(lang, "diff." + d)}</th><td>${share(d)}</td></tr>`).join("\n")}
    </tbody>
  </table></div>`;
};

// The note names of the settings, with a few notes as examples
const SAMPLES = [[0, 0], [3, 1], [6, -1], [6, 0], [2, 1]]; // C, F♯, B♭, B, E♯
const namesTable = (lang) => {
  const head = lang === "ja" ? "表記" : "Note names";
  return wideTable(lang, `  <table>
    <thead><tr><th scope="col">${head}</th>${SAMPLES.map(([l, a]) => `<th scope="col">${noteName(l, a, "letter")}</th>`).join("")}</tr></thead>
    <tbody>
${SYSTEM_IDS.map((s) => `      <tr><th scope="row">${ui(lang, "sys." + s)}</th>${SAMPLES.map(([l, a]) => `<td>${noteName(l, a, s)}</td>`).join("")}</tr>`).join("\n")}
    </tbody>
  </table>`);
};

export default {
  slug: "guide",
  modified: "2026-12-22",
  en: {
    title: "How to Play NoteChain: Trace the Scale, Clear the Tiles, Spot the Fakes",
    heading: "How to play NoteChain",
    nav: "How to play",
    description: `How to play NoteChain, the music puzzle game: trace note tiles in scale order, the same notes beside the chain that clear too, the points, the fakes of Hard and Very hard, the ${C.TIME}-second game, the 15 major keys, and the settings.`,
    body: () => `
<p class="lead">The board is full of note tiles. Trace neighbouring tiles in scale order – C D E, or down G F E – to clear them, and score as much as you can in ${C.TIME} seconds. This page shows every screen of the game.</p>
${toc("On this page", [["start", "Choose a key and a difficulty"], ["trace", "Trace the tiles"], ["clear", "What clears"], ["score", "Points"], ["fakes", "Fakes: Hard and Very hard"], ["tools", "Shuffle, pause, start over"], ["result", "The result"], ["keys", "The key list and the key pages"], ["settings", "Settings"]])}

<h2 id="start">1. Choose a key and a difficulty</h2>
<p>The home screen shows the key you will play, the difficulty, and ${b("en", "home.start")}. Press the key to choose another one, and pick ${b("en", "diff.normal")}, ${b("en", "diff.hard")}, or ${b("en", "diff.veryhard")} below it. Every key and difficulty is open from the start; there is nothing to unlock.</p>
${shot("en", "home", "The home screen: the NoteChain logo, the key card “C major” with the best score, the difficulty buttons Normal, Hard, and Very hard, the Start button, and the Practice button under it.", "The key card shows your best score for that key at the chosen difficulty.")}
<p>The very first game starts with a short tutorial in C major: trace the glowing C → D → E. The tutorial’s chain does not count for the score. To see it again, open the menu (top right) → ${b("en", "menu.help")} → ${b("en", "help.tutorial")}.</p>
${shot("en", "tutorial", "The tutorial: three tiles C, D, and E glow, with the tip “Trace the glowing C → D → E, then lift your finger. Diagonals link too!”.")}
<p>After ${b("en", "home.start")}, a 3-2-1 countdown runs. The board cannot be traced and the clock does not move until it is over.</p>
<p>${b("en", "home.practice")}, under ${b("en", "home.start")}, plays the same key and difficulty with no clock, no score, and no countdown – a way to get used to a new key at your own pace. Everything clears just as in a game, but nothing is recorded and there is no result screen; press ${ui("en", "hud.stages")} when you are done.</p>

<h2 id="trace">2. Trace the tiles</h2>
<p>Put your finger (or the mouse) on a tile and slide it to a neighbouring tile whose note comes next in the scale. Neighbours include the diagonals, so each tile has up to eight.</p>
<ul>
  <li><b>Up or down</b>: C → D → E goes up, G → F → E goes down. The second tile decides the direction; after that the chain cannot turn around.</li>
  <li><b>Round the octave</b>: B → C and C → B link too, so a chain can go on past the octave. A chain of ${C.OCTAVE} or more shows “${ui("en", "float.octave")}” and clears <b>every other tile on the board</b>.</li>
  <li><b>Undo</b>: slide back onto the tile before to take off the last one.</li>
  <li>Each tile plays its note as you reach it, so a chain sounds like a scale.</li>
</ul>
${shot("en", "trace", "A chain being traced on the board: a white line joins A, G, and F going down, the three tiles are outlined, and a rainbow ★ tile sits next to the F.", "A chain being traced. Lift your finger to clear it.")}

<h2 id="clear">3. What clears</h2>
<p>Lift your finger on ${C.MIN_CHAIN} or more tiles and they clear. Then each tile of the chain takes along the tiles of <b>its own note right above, below, left, or right of it</b>: a C beside the chain’s C, a D beside its D, and so on. Diagonals do not count here, though they do when you trace. They light up and clear, and so does every tile of that note beside them in the same way, however far the group goes. Tiles of those notes further away stay. So it pays to trace through bunches of the same note.</p>
${shot("en", "tutorial-same", "After a chain C D E, the C, D, and E tiles beside it (and a C below one of them) glow, with the tip “A tile with the same note above, below, left, or right of a tile of your chain clears too – and so does the same note beside it! Diagonals don’t count here.”. A C diagonal to the chain and a C and an E far away do not glow.", "The tutorial stops here to show it; in a game it goes straight on.")}
<ul>
  <li>Only real tiles count: in G major, an F♯ in a chain also clears the F♯ beside it, but not the fakes (plain F).</li>
  <li>A chain of ${C.SWEEP_FROM} or more also clears the fakes next to it.</li>
  <li><b>Wild ★</b>: now and then a new tile is a rainbow ★ (at most one on the board). It links as whatever note the chain needs next – C ★ E makes it D, C ★ A makes it B going down – but a chain cannot start on it. When a chain through the ★ clears, the whole row and the whole column of the ★ clear too, fakes included. The ★ counts as the note it stood for, so tiles of that note beside it clear as well.</li>
  <li>Once the chain and the tiles beside it have cleared, the tiles above fall into the gaps and new tiles come in from the top – mostly of the notes that just cleared, and otherwise more often of the notes the board is short of – so the notes stay balanced. While tiles are clearing (about two seconds), you cannot start a new chain.</li>
  <li>Two tiles do not clear: lift on two and nothing happens.</li>
</ul>

<h2 id="score">4. Points</h2>
<p>A chain of n tiles scores 10 × n × (n − 1), so a long chain is worth much more than two short ones:</p>
${pointsTable("en")}
<p class="cap">Computed from the rule the game uses.</p>
<p>On top of that, each tile of the same note that clears beside the chain scores ${C.MATCH_POINTS} (a “+${C.MATCH_POINTS}” appears on it), each fake cleared by a chain of ${C.SWEEP_FROM} or more scores ${C.SWEEP_POINTS}, each tile of the row and column of a ★ scores ${C.CROSS_POINTS}, and each tile cleared by a chain of ${C.OCTAVE} or more (the whole board) scores ${C.ALL_POINTS}. There is no time bonus: the game always lasts ${C.TIME} seconds.</p>

<h2 id="fakes">5. Fakes: Hard and Very hard</h2>
<p>On ${b("en", "diff.hard")} and ${b("en", "diff.veryhard")}, the notes the key signature changes also appear <b>without the change</b>. In G major the real note is F♯, and a plain F is a fake. Fakes have the same colour as the real tiles; the only difference is the missing ♯ or ♭.</p>
${diffTable("en")}
${shot("en", "fakes", "Hard, G major: the key signature with one sharp above the board, and among the tiles F♯ and plain F, all in the same green.", "Hard, G major: the plain F tiles are fakes, the F♯ tiles are real.")}
<ul>
  <li>A fake does not link: tracing onto it makes it shake red with a buzz, and it does not join the chain.</li>
  <li>Only the notes the key changes can be fakes. A sharp key never shows a flat, and a flat key never shows a sharp.</li>
  <li>C major changes no notes, so its fakes are the other way round: notes with a sharp or flat (F♯, B♭ …), ${pct("hard")}% (Hard) and ${pct("veryhard")}% (Very hard) of all the tiles.</li>
  <li>The key signature at the top of the play screen shows which notes take a sharp or flat. In the keys with many sharps or flats, even E♯, B♯, C♭, and F♭ are real notes – see <a href="../major-scales/">the scales of the 15 major keys</a>.</li>
</ul>

<h2 id="tools">6. Shuffle, pause, start over</h2>
<p>Below the time bar are four buttons:</p>
<ul>
  <li>${b("en", "hud.shuffle")}: deals a new board, any time, as often as you like. It costs no points, but the clock keeps running. When the board has no chain left, it is shuffled for you.</li>
  <li>Pause: stops the clock (not in practice, which has no clock). The game also pauses when you switch tabs or open Settings, How to play, or another window from the menu.</li>
  <li>${ui("en", "hud.restart")}: a new game in the same key and difficulty.</li>
  <li>${ui("en", "hud.stages")}: back to the home screen.</li>
</ul>

<h2 id="result">7. The result</h2>
<p>When the time is up, “${ui("en", "float.timeup")}” appears and then the result: your score, your best for this key and difficulty, your longest chain and how many chains you cleared. The longest chain is also written on a staff, from middle C up.</p>
${shot("en", "result", "The result screen: New Record!, C major · Normal, the score and the best, the longest chain and the number of chains cleared, a treble staff with the notes of the longest chain, and the buttons Share, Play again, Choose a key, and Home.")}
<ul>
  <li>The title is “${ui("en", "end.best")}” when you beat your best; otherwise it says how many points were missing (or that you tied).</li>
  <li>${b("en", "end.share")} sends a picture of the result and the link (on a computer without sharing, the picture is saved and the link copied).</li>
  <li>${b("en", "end.again")} plays the same key again; ${b("en", "end.map")} opens the key list.</li>
</ul>

<h2 id="keys">8. The key list and the key pages</h2>
<p>The key list shows all 15 major keys with your best score at the chosen difficulty: C major at the top, then the sharp keys (one more sharp each step) and the flat keys (one more flat each step). This is the order of the <a href="../circle-of-fifths/">circle of fifths</a>.</p>
${shot("en", "keys", "The key list: C major at the top, then two columns, Sharp keys from G major (1♯) to C♯ major (7♯) and Flat keys from F major (1♭) to C♭ major (7♭).")}
<p>Tap a key to open its page: the key signature and tonic, what changed from the key before (“Take C major, raise F to F♯, and you get G major”), the scale as tiles (tap one to hear it), ${b("en", "kp.listen")} to hear the whole scale, a short note about the key, and your best at each difficulty. ${b("en", "kp.play")} starts a game.</p>
${shot("en", "key", "The page of G major: the key signature with one sharp, “1♯ · starts on G”, “Take C major, raise F to F♯, and you get G major”, the scale G A B C D E F♯ G as tiles with F♯ outlined, the Listen button, and Play this key.")}

<h2 id="settings">9. Settings</h2>
<p>Open the menu (top right) → ${b("en", "menu.settings")}.</p>
<ul>
  <li>${b("en", "set.names")}: how the tiles, scales, and key names are written. All of them name the notes themselves (C is always Do), so the ♯ and ♭ of the key stay on the tiles:</li>
</ul>
${namesTable("en")}
<p class="cap">German has its own names for sharps and flats (Fis, Es …), and calls B♭ “B” and B “H”. For the names in more languages, see <a href="/notenamer/note-name-chart/">the note name chart</a> (Note Namer).</p>
<ul>
  <li>${b("en", "set.colors")}: each note has its own colour (C red, D orange, E yellow, F green, G light blue, A blue, B purple). Off: every tile has the same colour. Nothing in the game depends on colour alone.</li>
  <li>${b("en", "set.sound")}: off makes the game silent. Everything is on screen, so it plays the same.</li>
  <li>${b("en", "set.reset")}: deletes your best scores and play counts (press twice).</li>
</ul>
<p>Your settings and records stay in this browser only. More answers in the <a href="../faq/">FAQ</a>.</p>
`,
  },
  ja: {
    title: "NoteChain（ドレミつなぎ）の遊び方：なぞって消す・同じ音も消える・ニセモノの見分け方",
    heading: "NoteChain の遊び方",
    nav: "遊び方",
    description: `音楽パズル NoteChain（ドレミつなぎ）の遊び方。音名タイルをドレミの順になぞって消す方法、上下左右の同じ音も消えるルール、得点、ハード・ベリーハードのニセモノ、${C.TIME}秒のゲーム、15の長調、設定を画面写真で説明します。`,
    body: () => `
<p class="lead">盤面には音名のタイルが並んでいます。となり合うタイルをドレミの順（ド→レ→ミ、下りならソ→ファ→ミ）になぞって消し、${C.TIME}秒でできるだけ高い得点を目指します。このページでは、ゲームの画面を順に説明します。</p>
${toc("このページの内容", [["start", "調と難易度を選ぶ"], ["trace", "なぞる"], ["clear", "消えるもの"], ["score", "得点"], ["fakes", "ニセモノ（ハード・ベリーハード）"], ["tools", "シャッフル・一時停止・やり直し"], ["result", "結果"], ["keys", "調の一覧と調のページ"], ["settings", "設定"]])}

<h2 id="start">1. 調と難易度を選ぶ</h2>
<p>ホームには、遊ぶ調と難易度、${b("ja", "home.start")}のボタンがあります。調のボタンを押すと別の調を選べます。その下で${b("ja", "diff.normal")}・${b("ja", "diff.hard")}・${b("ja", "diff.veryhard")}から難易度を選びます。調も難易度も最初からすべて選べます（クリアして開く仕組みはありません）。</p>
${shot("ja", "home", "ホーム画面：NoteChain のロゴ、ベストスコアのついた「ハ長調」のボタン、難易度のボタン（ノーマル・ハード・ベリーハード）、スタートのボタンと、その下の練習モードのボタン。", "調のボタンには、選んでいる難易度でのその調のベストスコアが出ます。")}
<p>はじめて遊ぶときは、ハ長調の短いチュートリアルから始まります。光っているド→レ→ミをなぞってください。チュートリアルでつないだ分は得点に入りません。もう一度見たいときは、右上のメニュー → ${b("ja", "menu.help")} → ${b("ja", "help.tutorial")}。</p>
${shot("ja", "tutorial", "チュートリアル：ド・レ・ミの 3 枚のタイルが光り、「光っている ド→レ→ミ を順になぞって、指を離そう。ななめにもつながるよ！」と表示されている。")}
<p>${ui("ja", "home.start")}を押すと 3・2・1 のカウントダウンがあります。その間は盤面をなぞれず、時計も止まっています。</p>
<p>${b("ja", "home.start")}の下の${b("ja", "home.practice")}では、同じ調と難易度で、時間制限・得点・カウントダウンなしで遊べます。新しい調に自分のペースで慣れたいときに使ってください。消え方はふつうのゲームと同じですが、記録には残らず、結果画面もありません。終わるときは${ui("ja", "hud.stages")}のボタンを押します。</p>

<h2 id="trace">2. なぞる</h2>
<p>タイルに指（またはマウス）を置き、ドレミで次の音のタイルへすべらせます。となりのタイルは上下左右とななめの最大 8 枚です。</p>
<ul>
  <li><b>上りでも下りでも</b>：ド→レ→ミは上り、ソ→ファ→ミは下り。向きは 2 枚目で決まり、途中で折り返すことはできません。</li>
  <li><b>シとドもつながる</b>：シ→ド、ド→シもつながるので、オクターブを越えて続けられます。${C.OCTAVE}枚以上つなぐと「${ui("ja", "float.octave")}」と出て、<b>盤面のほかのタイルが全部消えます</b>。</li>
  <li><b>取り消し</b>：1 つ前のタイルに戻ると、最後の 1 枚を取り消せます。</li>
  <li>なぞったタイルごとに音が鳴るので、つながりが音階として聞こえます。</li>
</ul>
${shot("ja", "trace", "盤面でなぞっているところ：ラ・ソ・ファ（下り）のタイルが白い線でつながり、白い枠で囲まれている。ファのとなりに虹色の★のタイルがある。", "なぞっているところ。指を離すと消えます。")}

<h2 id="clear">3. 消えるもの</h2>
<p>${C.MIN_CHAIN}枚以上つないで指を離すと、そのタイルが消えます。続けて、つないだタイルそれぞれの<b>上下左右にある同じ音</b>のタイルが光って消えます。ドのとなりのド、レのとなりのレ、という具合です。なぞるときとちがって、ななめは数えません。その上下左右にくっついている同じ音も、つながっている限りまとめて全部消えます。離れたところにある同じ音は残ります。同じ音が固まっているところを通るようにつなぐのがコツです。</p>
${shot("ja", "tutorial-same", "ド・レ・ミとつないだあと、その上下左右のド・レ・ミ（とドの下のド）が光っている。「つないだタイルの上下左右に同じ音があると、それも消えるよ。さらにその上下左右の同じ音も！（ななめは消えない）」と表示されている。ななめのドと、離れたところのドとミは光っていない。", "チュートリアルではここで止まって説明します。ゲーム中は止まらずに続けて消えます。")}
<ul>
  <li>同じ音として消えるのは本物だけです。ト長調でファ♯をつなぐと、その上下左右のファ♯は消えますが、ニセモノ（ただのファ）は残ります。</li>
  <li>${C.SWEEP_FROM}枚以上つなぐと、つながりのとなりにあるニセモノもまとめて消えます。</li>
  <li><b>ワイルド ★</b>：ときどき、新しいタイルが虹色の★になります（盤面に 1 枚まで）。★はつながりに必要な次の音の代わりになります（ド★ミなら★はレ、ド★ラなら下りで★はシ）。ただし★からつなぎ始めることはできません。★を含むつながりが消えると、★のあった横 1 列と縦 1 列もニセモノを含めて全部消えます。★は代わりになった音として数えるので、★の上下左右にあるその音も消えます。</li>
  <li>つながりと上下左右の同じ音が全部消えてから、上のタイルが落ち、上から新しいタイルが入ります。新しいタイルは、消えた音が多めに出て、そのほかは盤面に少ない音が出やすいので、音のバランスはくずれません。消えている間（2 秒ほど）は、次のつながりをなぞれません。</li>
  <li>2 枚だけでは消えません。</li>
</ul>

<h2 id="score">4. 得点</h2>
<p>n 枚のつながりは 10 × n × (n − 1) 点です。短いつながりを 2 回作るより、長く 1 回つなぐほうがずっと得点が高くなります。</p>
${pointsTable("ja")}
<p class="cap">ゲームと同じ式で計算した表です。</p>
<p>このほか、つながりの上下左右の同じ音で消えたタイルは 1 枚${C.MATCH_POINTS}点（タイルの上に「+${C.MATCH_POINTS}」と出ます）、${C.SWEEP_FROM}枚以上のつながりで消えたニセモノは 1 枚${C.SWEEP_POINTS}点、★の縦横で消えたタイルは 1 枚${C.CROSS_POINTS}点、${C.OCTAVE}枚以上のつながりで盤面ごと消えたタイルは 1 枚${C.ALL_POINTS}点です。消しても時間は増えません。1 回は必ず${C.TIME}秒です。</p>

<h2 id="fakes">5. ニセモノ（ハード・ベリーハード）</h2>
<p>${b("ja", "diff.hard")}と${b("ja", "diff.veryhard")}では、調号で変わる音に、<b>変わる前の音</b>が混ざります。ト長調なら本物はファ♯で、ただの「ファ」はニセモノです。ニセモノは本物と同じ色で、ちがいは♯・♭があるかないかだけです。</p>
${diffTable("ja")}
${shot("ja", "fakes", "ハードのト長調：盤面の上に♯1 つの調号。タイルの中にファ♯とただのファがあり、どれも同じ緑。", "ハードのト長調。ただの「ファ」がニセモノで、「ファ♯」が本物です。")}
<ul>
  <li>ニセモノにはつなげられません。なぞると赤く揺れてブザーが鳴り、つながりには入りません。</li>
  <li>ニセモノになるのは調号で変わる音だけです。♯の調に♭が出たり、♭の調に♯が出たりすることはありません。</li>
  <li>ハ長調には変わる音がないので、反対に♯・♭のついた音（ファ♯、シ♭など）がニセモノです。すべてのタイルのうちハードで ${pct("hard")}%、ベリーハードで ${pct("veryhard")}%。</li>
  <li>どの音に♯・♭がつくかは、プレイ画面の上の調号で分かります。♯・♭の多い調では、ミ♯・シ♯・ド♭・ファ♭も本物の音として出てきます（<a href="../major-scales/">15の長調の音階</a>）。</li>
</ul>

<h2 id="tools">6. シャッフル・一時停止・やり直し</h2>
<p>時間のバーの下に 4 つのボタンがあります。</p>
<ul>
  <li>${b("ja", "hud.shuffle")}：盤面を新しいタイルに入れ替えます。いつでも何度でも使え、得点は減りません（時計は進みます）。つなげる手がなくなると自動でシャッフルします。</li>
  <li>${ui("ja", "hud.pause")}：時計を止めます（時計のない練習モードにはありません）。タブを切り替えたときや、メニューから設定・遊び方などの画面を開いたときも一時停止します。</li>
  <li>${ui("ja", "hud.restart")}：同じ調・同じ難易度で始めからやり直します。</li>
  <li>${ui("ja", "hud.stages")}：ホームにもどります。</li>
</ul>

<h2 id="result">7. 結果</h2>
<p>時間切れになると「${ui("ja", "float.timeup")}」と出て、結果の画面になります。得点、この調と難易度のベスト、いちばん長いつながりの枚数、消した回数が出ます。いちばん長いつながりは、下のド（真ん中のド）から上に五線譜でも書かれます。</p>
${shot("ja", "result", "結果の画面：New Record!、ハ長調・ノーマル、得点とベスト、最長の枚数と消した回数、いちばん長いつながりの五線譜、シェア・もう一回・調を選ぶ・ホームのボタン。")}
<ul>
  <li>ベストを超えると「${ui("ja", "end.best")}」、超えなかったときは、ベストまであと何点だったか（同点ならそのこと）が出ます。</li>
  <li>${b("ja", "end.share")}：結果の画像とリンクを送れます（共有の機能がないパソコンでは、画像を保存し、リンクをコピーします）。</li>
  <li>${b("ja", "end.again")}で同じ調をもう一度、${b("ja", "end.map")}で調の一覧へ。</li>
</ul>

<h2 id="keys">8. 調の一覧と調のページ</h2>
<p>調の一覧には、15の長調が、選んでいる難易度のベストスコアと一緒に並びます。いちばん上がハ長調、左の列が♯の調（下へ 1 つずつ♯が増える）、右の列が♭の調（1 つずつ♭が増える）です。これは<a href="../circle-of-fifths/">五度圏</a>の順番です。</p>
${shot("ja", "keys", "調の一覧：いちばん上にハ長調。その下に 2 列で、♯の調（ト長調 ♯1 〜 嬰ハ長調 ♯7）と♭の調（ヘ長調 ♭1 〜 変ハ長調 ♭7）。")}
<p>調を押すと、その調のページが開きます。調号と主音、前の調から何が変わったか（「ハ長調のファをファ♯にすると、ト長調」）、音階のタイル（押すと鳴ります）、音階を通して鳴らす${b("ja", "kp.listen")}、その調のひとこと、難易度ごとのベストが見られます。${b("ja", "kp.play")}でゲームが始まります。</p>
${shot("ja", "key", "ト長調のページ：♯1 つの調号、「♯1 ・ ソからはじまる」、「ハ長調のファをファ♯にすると、ト長調」、音階のタイル ソ ラ シ ド レ ミ ファ♯ ソ（ファ♯が枠で囲まれている）、聞いてみるのボタン、この調で遊ぶのボタン。")}

<h2 id="settings">9. 設定</h2>
<p>右上のメニュー → ${b("ja", "menu.settings")}。</p>
<ul>
  <li>${b("ja", "set.names")}：タイル・音階・調の名前の書き方です。どれも音そのものの名前（ドはいつも C）なので、調の♯・♭がタイルに残ります。</li>
</ul>
${namesTable("ja")}
<p class="cap">ドイツ式は♯・♭のついた音にも別の名前があり（Fis、Es など）、シ♭を「B」、シを「H」と呼びます。ほかの言語の呼び方は<a href="/notenamer/ja/note-name-chart/">音名の対応表</a>（Note Namer）へ。</p>
<ul>
  <li>${b("ja", "set.colors")}：音ごとに色が分かれます（ド赤・レ橙・ミ黄・ファ緑・ソ水色・ラ青・シ紫）。オフにすると全部同じ色になります。色だけで分かる情報はないので、オフでも遊べます。</li>
  <li>${b("ja", "set.sound")}：オフにすると音が出ません。すべて画面に出るので、同じように遊べます。</li>
  <li>${b("ja", "set.reset")}：ベストスコアと遊んだ回数を消します（2 回押します）。</li>
</ul>
<p>設定と記録は、このブラウザの中にだけ保存されます。ほかの疑問は<a href="../faq/">よくある質問</a>へ。</p>
`,
  },
};
