// Frequently asked questions (also as FAQPage JSON-LD, from `faq`)
import { C, ui, faqList, ENHARMONIC, keyName, OTHER } from "./common.mjs";

const pct = (d) => Math.round(C.FAKE[d] * 100);
const enh = (lang) => ENHARMONIC.map(([s, f]) => `${keyName(lang, s)}${lang === "ja" ? "と" : " and "}${keyName(lang, f)}`).join(lang === "ja" ? "、" : ", ");

const en = [
  { id: "free", q: "Is NoteChain free? Do I need an account?", a: "It is free, with no sign-up and no ads. Open the page and play." },
  { id: "unlock", q: "How do I unlock the other keys?", a: `There is nothing to unlock: all 15 major keys and all three difficulties are open from the start. The goal is to beat your own best score, which is kept for each key and difficulty.` },
  { id: "time", q: "How long is a game? Does clearing tiles add time?", a: `Every game lasts ${C.TIME} seconds. Clearing tiles does not add time, so spend it on long chains: a chain of 6 scores ${C.POINTS(6)}, two chains of 3 only ${2 * C.POINTS(3)}. See <a href="../guide/#score">Points</a>. To play with no clock and no score, use “Practice” under Start (see <a href="../guide/#start">Choose a key and a difficulty</a>).` },
  { id: "start-key", q: "Which key should I start with?", a: `C major on ${ui("en", "diff.normal")}: no sharps, no flats, no fakes. Then go one key at a time down the key list – G, D, A … for the sharps, F, B♭, E♭ … for the flats. Each step changes only one note, which the key's page shows (“Take C major, raise F to F♯ …”).` },
  { id: "fake", q: "Why does a tile not link? It is next in the scale.", a: `It is probably a fake. On ${ui("en", "diff.hard")} and ${ui("en", "diff.veryhard")}, the notes the key signature changes also appear without the change, in the same colour: in G major, F♯ is real and plain F is a fake. Look for the missing ♯ or ♭. Fakes are ${pct("hard")}% (Hard) and ${pct("veryhard")}% (Very hard) of the tiles of those notes.` },
  { id: "same-note", q: "Which other tiles clear with my chain?", a: `Each tile of the chain takes along the tiles of its own note right above, below, left, or right of it (a D beside the chain's D, and so on), and every tile of that note beside those in the same way. Diagonals do not count here, and tiles of the note further away stay. Fakes never clear this way. Each such tile scores ${C.MATCH_POINTS}. So trace through bunches of the same note. See <a href="../guide/#clear">What clears</a>.` },
  { id: "wild", q: "What is the rainbow ★ tile?", a: `A wild. Now and then a new tile is a ★ (one on the board at most). It links as whatever note the chain needs next, but a chain cannot start on it. When a chain through it clears, its whole row and column clear too – fakes included – at ${C.CROSS_POINTS} points a tile. Use it where notes have piled up.` },
  { id: "c-major", q: "What are the fakes in C major?", a: `C major has no sharps or flats, so there the fakes are the other way round: notes with a sharp or flat (F♯, B♭ …). They are ${pct("hard")}% (Hard) and ${pct("veryhard")}% (Very hard) of all the tiles. In the other keys, the more sharps or flats the key has, the more tiles can be fakes.` },
  { id: "odd-notes", q: "What are E♯, B♯, C♭, and F♭? Are they mistakes?", a: `They are real notes. A scale uses every letter once, so in F♯ major the seventh note is E♯ (the same piano key as F), and in C♭ major the fourth note is F♭ (the same key as E). See <a href="../major-scales/#odd">the scales of the 15 major keys</a>.` },
  { id: "enharmonic", q: "F♯ major and G♭ major sound the same. Why are both there?", a: `They are the same keys on the piano, written with sharps or with flats, and both are used in real music. NoteChain has the three such pairs (${enh("en")}) as separate keys, each with its own best score, because the tiles you read are different.` },
  { id: "names", q: "Can the tiles show Do Re Mi, or German names?", a: `Yes. Menu → ${ui("en", "menu.settings")} → ${ui("en", "set.names")}: C D E, Do Re Mi (fixed Do), ドレミ, 도레미, German (C D E … H, with Fis, Es, and B for B♭), or До Ре Ми. Movable Do is left out on purpose: it would make every key look like C major and hide the sharps and flats you are learning to read. For the names in more languages, see <a href="${OTHER.noteNames.en}">the note name chart</a>.` },
  { id: "silent", q: "Can I play without sound?", a: `Yes. Everything is on screen, so the game is the same with the sound off. Menu → ${ui("en", "menu.settings")} → ${ui("en", "set.sound")} → ${ui("en", "set.off")}: then it makes no sound at all.` },
  { id: "sound", q: "There is no sound.", a: `Trace a tile once: browsers start sound only after a tap. Check the volume of the device and that ${ui("en", "set.sound")} is on in Settings. On an iPhone the game is meant to play even in silent mode; if it stays quiet, close the tab and open the page again.` },
  { id: "where", q: "Where are my records saved? Can I use them on another device?", a: `In this browser only (localStorage); nothing is sent to a server, so records do not move to another device or browser. ${ui("en", "set.reset")} in Settings deletes them, and so does clearing the site's data in your browser.` },
  { id: "keyboard", q: "Can I play with a keyboard?", a: "No. The tiles are traced with a finger, a mouse, or a pen; there is no way to trace them with the keys yet." },
  { id: "offline", q: "Does it work offline? Can I install it?", a: "After the first visit it works offline. On a phone, “Add to Home Screen” (iPhone: Share → Add to Home Screen) opens it like an app." },
  { id: "kids", q: "Can children or a class use it?", a: "Yes. There is no sign-up and nothing is collected. Each device keeps its own records, so on a shared device the records mix; Settings → Reset all records clears them." },
];

const ja = [
  { id: "free", q: "無料ですか？ 登録は必要ですか？", a: "無料で、登録も広告もありません。ページを開けばすぐに遊べます。" },
  { id: "unlock", q: "ほかの調はどうすれば開きますか？", a: "開く仕組みはありません。15の長調と 3 つの難易度は、最初からすべて選べます。調と難易度ごとに残るベストスコアを超えることが目標です。" },
  { id: "time", q: "1 回は何秒ですか？ 消すと時間は増えますか？", a: `1 回は${C.TIME}秒です。消しても時間は増えないので、長くつなぐのがコツです（6 枚のつながりは${C.POINTS(6)}点、3 枚を 2 回では${2 * C.POINTS(3)}点）。<a href="../guide/#score">得点</a>もご覧ください。時間も得点もなしで遊びたいときは、スタートの下の「練習モード」を使ってください（<a href="../guide/#start">調と難易度を選ぶ</a>）。` },
  { id: "start-key", q: "どの調から始めればいいですか？", a: `ハ長調の「${ui("ja", "diff.normal")}」がおすすめです（♯も♭もニセモノもありません）。そのあとは調の一覧の順に、ト・ニ・イ長調…（♯）、ヘ・変ロ・変ホ長調…（♭）と 1 つずつ進むと、変わる音は毎回 1 つだけです。何が変わったかは調のページに出ます（「ハ長調のファをファ♯にすると、ト長調」）。` },
  { id: "fake", q: "ドレミの順なのに、つながらないタイルがあります。", a: `ニセモノかもしれません。「${ui("ja", "diff.hard")}」と「${ui("ja", "diff.veryhard")}」では、調号で変わる音に、変わる前の音が同じ色で混ざります（ト長調ならファ♯が本物で、ただのファがニセモノ）。♯・♭がついているかを見てください。ニセモノは、その音のタイルのうちハードで${pct("hard")}%、ベリーハードで${pct("veryhard")}%です。` },
  { id: "same-note", q: "つないだタイルのほかに、どのタイルが消えますか？", a: `つないだタイルそれぞれの上下左右にある同じ音のタイル（レのとなりのレなど）と、その上下左右にくっついている同じ音が全部消えます。ななめは数えず、離れたところにある同じ音は残ります。ニセモノはこの方法では消えません。1 枚${C.MATCH_POINTS}点です。同じ音が固まっているところを通るようにつなぐのがコツです。<a href="../guide/#clear">消えるもの</a>もご覧ください。` },
  { id: "wild", q: "虹色の★のタイルは何ですか？", a: `ワイルドです。ときどき新しいタイルが★になります（盤面に 1 枚まで）。つながりに必要な次の音の代わりになりますが、★からつなぎ始めることはできません。★を含むつながりが消えると、★のあった横 1 列と縦 1 列もニセモノを含めて全部消えます（1 枚${C.CROSS_POINTS}点）。音が溜まったところで使うと効果的です。` },
  { id: "c-major", q: "ハ長調のニセモノは？", a: `ハ長調には♯も♭もないので、反対に♯・♭のついた音（ファ♯、シ♭など）がニセモノです。すべてのタイルのうちハードで${pct("hard")}%、ベリーハードで${pct("veryhard")}%です。ほかの調では、♯・♭が多いほどニセモノになりうるタイルが増えます。` },
  { id: "odd-notes", q: "ミ♯・シ♯・ド♭・ファ♭とは？ まちがいではありませんか？", a: `本物の音です。音階ではドレミファソラシを 1 回ずつ使うので、嬰ヘ長調の 7 番目の音はミ♯（ピアノではファと同じ鍵盤）、変ハ長調の 4 番目の音はファ♭（ミと同じ鍵盤）になります。<a href="../major-scales/#odd">15の長調の音階</a>で説明しています。` },
  { id: "enharmonic", q: "嬰ヘ長調と変ト長調は同じ音です。なぜ両方あるのですか？", a: `ピアノでは同じ鍵盤を、♯で書くか♭で書くかのちがいで、どちらも実際の曲で使われます。NoteChain では、このような 3 組（${enh("ja")}）を別の調として、それぞれにベストスコアを残します。読むタイルがちがうからです。` },
  { id: "names", q: "タイルを C D E やドイツ音名にできますか？", a: `できます。メニュー →「${ui("ja", "menu.settings")}」→「${ui("ja", "set.names")}」で、ドレミ・C D E・Do Re Mi（固定ド）・도레미・ドイツ式（C D E … H。Fis・Es、シ♭は B）・До Ре Ми から選べます。移動ドはあえて入れていません。どの調もハ長調と同じ見た目になり、読むべき♯・♭が消えてしまうからです。ほかの言語の呼び方は<a href="${OTHER.noteNames.ja}">音名の対応表</a>へ。` },
  { id: "silent", q: "音なしでも遊べますか？", a: `遊べます。すべて画面に出るので、音を消しても同じです。メニュー →「${ui("ja", "menu.settings")}」→「${ui("ja", "set.sound")}」を「${ui("ja", "set.off")}」にすると、音はまったく出ません。電車の中や静かな場所でもどうぞ。` },
  { id: "sound", q: "音が出ません。", a: `一度タイルをなぞってください（ブラウザは、画面に触れるまで音を出しません）。端末の音量と、設定の「${ui("ja", "set.sound")}」がオンかを確かめてください。iPhone ではマナーモードでも鳴るようにしています。それでも鳴らないときは、タブを閉じてページを開き直してください。` },
  { id: "where", q: "記録はどこに保存されますか？ ほかの端末でも使えますか？", a: `このブラウザの中（localStorage）にだけ保存します。サーバーには送らないので、ほかの端末やブラウザには引き継げません。設定の「${ui("ja", "set.reset")}」か、ブラウザでこのサイトのデータを消すと消えます。` },
  { id: "keyboard", q: "キーボードで遊べますか？", a: "遊べません。タイルは指・マウス・ペンでなぞります。キーでなぞる方法は、今はありません。" },
  { id: "offline", q: "オフラインでも使えますか？ アプリとして入れられますか？", a: "一度開いたあとはオフラインでも使えます。スマホでは「ホーム画面に追加」（iPhone は 共有 → ホーム画面に追加）すると、アプリのように開けます。" },
  { id: "kids", q: "子どもやレッスン・授業で使えますか？", a: `使えます。登録はなく、情報も集めません。記録は端末ごとなので、1 台を何人かで使うと記録が混ざります。設定の「${ui("ja", "set.reset")}」で消せます。` },
];

export default {
  slug: "faq",
  faq: true,
  modified: "2026-12-14",
  en: {
    title: "NoteChain FAQ: Fakes, Keys, E♯ and C♭, Sound, and Records",
    heading: "NoteChain: frequently asked questions",
    nav: "FAQ",
    description: "Answers about NoteChain: why a tile does not link (fakes), which key to start with, why E♯, B♯, C♭, and F♭ appear, F♯ vs G♭ major, note names, playing without sound, and where records are saved.",
    faq: en,
    body: () => `<p class="lead">Common questions about NoteChain. For the rules and the screens, see <a href="../guide/">How to play</a>.</p>\n${faqList(en)}`,
  },
  ja: {
    title: "NoteChain（ドレミつなぎ）のよくある質問：ニセモノ・調の選び方・ミ♯やド♭・音・記録",
    heading: "NoteChain のよくある質問",
    nav: "よくある質問",
    description: "NoteChain（ドレミつなぎ）のよくある質問。つながらないタイル（ニセモノ）、どの調から始めるか、ミ♯・シ♯・ド♭・ファ♭が出る理由、嬰ヘ長調と変ト長調、音名の表記、音なしで遊ぶ方法、記録の保存先。",
    faq: ja,
    body: () => `<p class="lead">NoteChain についてよくある質問です。ルールと画面の説明は<a href="../guide/">遊び方</a>へ。</p>\n${faqList(ja)}`,
  },
};
