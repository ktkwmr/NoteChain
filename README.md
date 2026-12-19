# NoteChain

A music puzzle game. Trace note tiles in scale order (C D E…, Do Re Mi, ドレミ, 도레미, German, or До Ре Ми) to clear them, and learn the sharps and flats of every major key.

音名のタイルをドレミの順になぞって消すパズルゲーム（ドレミつなぎ）。遊ぶうちに♯・♭の順番と各調の音階が身につきます。

**▶ https://ktkwmr.com/notechain/** (日本語: https://ktkwmr.com/notechain/ja/)

## Rules / ルール

- 6×6 board. Start on a tile and slide to a neighbouring tile (8 directions) whose letter is next in the scale, up or down (B → C and C → B link). The second tile sets the direction; sliding back one tile undoes it. Lift on 3 or more tiles to clear them; then each tile of the chain takes along the real tiles of its own note (letter and ♯ / ♭) right above, below, left, or right of it (not diagonally), with every tile of that note beside them the same way (a whole group; tiles further away stay; `sameNote` in `game.mjs`). Sparkles fly from the chain to the score, then from the score to those tiles. Once the chain and those tiles have cleared (nothing falls in between), tiles above fall and new ones come in: each one brings back a letter just cleared with the chance `REFILL_LOST` (70%), else it is weighted towards the letters the board has few of (`refillLetter`, `REFILL_EVEN`). Now and then (`WILD_CHANCE`, at most one on the board, never on a new or shuffled board) a new tile is a wild ★: it links as the next note (not as the first tile), and its chain also clears its row and column, fakes included (`crossOf`, `CROSS_POINTS` each). With no move left, the board is shuffled.
  6×6 の盤面。となり合うタイル（ななめも）をドレミの順になぞる。上り下りどちらも、シ→ド・ド→シもOK。向きは 2 枚目で決まり、1 つ戻ると取り消し。3 枚以上で消え、続けて、つないだタイルそれぞれの上下左右にある同じ音（♯・♭も同じ本物。ドのとなりのド、レのとなりのレ。ななめは数えない）と、その上下左右にくっついている同じ音がまとめて消える（離れた同じ音は残る）（キラキラが得点へ、得点からその音のタイルへ飛ぶ）。全部消えてから上が落ちて補充（消えた音を `REFILL_LOST`＝70% で戻し、ほかは盤面に少ない音が出やすい）。ときどき補充がワイルド★（盤面に 1 枚まで。どの音の代わりにもなるが最初にはできない。消すと★の縦横 1 列もニセモノごと消える。1 枚 10 点）。手がなければシャッフル。
- **Fakes / ニセモノ**: tiles that look the same as the real ones but do not link (they shake red and buzz): the letters the key signature changes, without the change (in G major, F is a fake and F♯ is real). Share of those letters' tiles: `FAKE` per difficulty in `config.mjs` (Normal 0%, Hard 15%, Very hard 32%). In C major (no changed letters), the fakes are notes with a ♯ or ♭ instead (F♯, B♭ …; never E♯, B♯, C♭, F♭), the same share of every tile.
  本物と同じ見た目でつながらないタイル。調号で変わる音名に、変わる前の音が混ざる（ト長調のファ）。割合は難易度ごと（ノーマル 0%・ハード 15%・ベリーハード 32%）。
- **Score / 得点**: 10 × n × (n − 1) (no doubling for an octave); 8 or more (an octave) shows “Octave!” and clears every other tile on the board, fakes and a wild included (10 each, `ALL_POINTS`); 5 or more also clear the neighbouring fakes (30 each); each tile of the same note cleared beside the chain: 10 (`MATCH_POINTS`); each tile of a wild's row and column: 10 (`CROSS_POINTS`); no time bonus. 60 seconds per game.
- **Keys and difficulty / 調と難易度**: all 15 major keys (C; G D A E B F♯ C♯; F B♭ E♭ A♭ D♭ G♭ C♭ major) are open from the start, each at three difficulties (Normal, Hard, Very hard: more fakes). No clears and no unlocking: the best score and the number of games are kept per key and difficulty, and the goal is to beat your best.
  15 の長調はすべて最初から選べる。難易度は 3 段階（ノーマル・ハード・ベリーハード。上ほどニセモノが多い）。クリアや開放はなく、調×難易度ごとのベストスコアを超えるのが目標。
- **Practice / 練習モード**: “Practice” under Start plays the key and difficulty chosen on the home screen with no clock, no score, and no countdown (no pause button; the score, time and bar are hidden). It never reaches the result screen and is not recorded; Home ends it.
  スタートの下の「練習モード」は、ホームの調・難易度のまま、時間制限・得点・カウントダウンなし（一時停止もなし）。結果画面はなく記録もしない。ホームのボタンで終わる。
- The share of fakes and the time limit are still being tuned: they are in `public/notechain/config.mjs`.
  ニセモノの率・制限時間は調整中の仮の値。`config.mjs` にまとめてある。
- **Screens / 画面**: home (key, difficulty, Start, Practice) → key list → a page for each key (key signature, what changed from the neighbouring key, its scale to tap and hear, a short note) → play → result (play again, choose a key, or home). Clearing tiles sends sparkles to the score.
- English / Japanese (`/notechain/ja/` is generated from `index.html`). Installable PWA, works offline. No accounts, no ads; settings and best scores stay in the browser (localStorage, keys `notechain.*`). Works with the sound off and with the colours off.

## Files / ファイル

| | |
|---|---|
| `public/notechain/index.html` | The app: markup, styles, `I18N` (en / ja), screens, tracing / アプリ本体 |
| `config.mjs` | Board size, time, fake share per difficulty, scoring / 定数（調整用） |
| `game.mjs` | Keys, tiles, linking, refills, scoring (no DOM) / ルール |
| `staff.mjs`, `glyphs.mjs` | The key signature and the longest chain (result screen) on a staff, as SVG (treble clef, written from middle C up); symbols are outlines from Bravura (`scripts/build-glyphs.py`) / 五線譜 |
| `names.mjs` | Note name systems: ドレミ, C D E, Do Re Mi, 도레미, German (Fis, Es, H), До Ре Ми – Note Namer's fixed systems (no DOM) / 音名の表記 |
| `audio.mjs`, `storage.mjs` | Sound (Web Audio), saved data / 音・保存 |
| `scripts/build-ja.mjs` | Generates `ja/index.html` / 日本語ページを生成 |
| `scripts/build-pages.mjs`, `scripts/pages/` | Guide pages (how to play, FAQ, the 15 major scales, the circle of fifths), about and privacy pages (en / ja), and `sitemap.xml`. Numbers, keys, note names, and button labels are read from the app's files (`common.mjs`) / 記事（遊び方・よくある質問・15の長調の音階・五度圏）・運営者情報・プライバシーポリシー・sitemap。数値・調・音名・ボタン名はアプリのファイルから読む |
| `scripts/render-guide-images.mjs` | Screenshots for the guide (`public/notechain/img/guide/`, seeded boards) / 記事の画面写真 |
| `scripts/test/e2e.mjs`, `tests/` | Playwright end-to-end check, unit tests / テスト |

## Development / 開発

No build step and no npm dependencies. ES modules need a web server (`file://` does not work; if an old screen shows, reload).
ビルド手順も npm の依存もありません。`file://` では動かずサーバーが必要です（古い画面が出たら再読み込み）。

```sh
npx wrangler dev                 # http://localhost:8787/notechain/ (runs build-ja / build-pages first; _headers applies)
npm test                         # unit tests (node --test)
npm run check                    # generated pages are up to date
NODE_PATH=$(npm root -g) node scripts/test/e2e.mjs   # Playwright: every screen at phone, PC, and landscape sizes
```

- Edit `public/notechain/index.html`, the `.mjs` files, and `scripts/`. Do not edit generated files: `ja/index.html`, the guide pages (`guide/`, `faq/`, `major-scales/`, `circle-of-fifths/`), `about/`, `privacy/`, `sitemap.xml` (`npm run build`), `img/guide/*.png` (`NODE_PATH=$(npm root -g) node scripts/render-guide-images.mjs`, then `npm run build`), `glyphs.mjs` (`python3 scripts/build-glyphs.py Bravura.otf`), `og-image.png` (`node scripts/render-og-image.mjs`), `icons/*.png` (`node scripts/render-icons.mjs`).
  手で編集するのは `index.html`・`.mjs`・`scripts/`。生成ファイルは編集しない。
- Hosting: Cloudflare Workers static assets, route `ktkwmr.com/notechain*` (`wrangler.jsonc`). Pushes to `main` deploy; branches get preview URLs.
  ホスティングは Cloudflare Workers の静的アセット。`main` への push で公開、ブランチはプレビュー URL。

## Privacy / プライバシー

The game runs in your browser; nothing you do in it is sent anywhere. The site is served by Cloudflare (access logs) and counts page views with Cloudflare Web Analytics (no cookies). See the [privacy policy](https://ktkwmr.com/notechain/privacy/).
ゲームはブラウザの中で動き、遊んだ内容はどこにも送りません。配信は Cloudflare（アクセスログ）、閲覧数は Cloudflare Web Analytics（Cookie なし）で数えます。詳しくは[プライバシーポリシー](https://ktkwmr.com/notechain/ja/privacy/)。

## License / ライセンス

[MIT](LICENSE) © 2026 ktkwmr. Music symbols from [Bravura](https://github.com/steinbergmedia/bravura) (SIL Open Font License 1.1, see [THIRD_PARTY_LICENSES.md](public/notechain/THIRD_PARTY_LICENSES.md)).
