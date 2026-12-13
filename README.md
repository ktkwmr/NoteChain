# NoteChain

A music puzzle game. Trace note tiles in scale order (C D E… or Do Re Mi) to clear them, and learn the sharps and flats of every major key.

音名のタイルをドレミの順になぞって消すパズルゲーム（ドレミつなぎ）。遊ぶうちに♯・♭の順番と各調の音階が身につきます。

**▶ https://ktkwmr.com/notechain/** (日本語: https://ktkwmr.com/notechain/ja/)

## Rules / ルール

- 6×6 board. Start on a tile and slide to a neighbouring tile (8 directions) whose letter is next in the scale, up or down (B → C and C → B link). The second tile sets the direction; sliding back one tile undoes it. Lift on 3 or more tiles to clear them; tiles above fall and new ones come in. With no move left, the board is shuffled.
  6×6 の盤面。となり合うタイル（ななめも）をドレミの順になぞる。上り下りどちらも、シ→ド・ド→シもOK。向きは 2 枚目で決まり、1 つ戻ると取り消し。3 枚以上で消え、上が落ちて補充。手がなければシャッフル。
- **Fakes / ニセモノ**: tiles that look the same as the real ones but do not link (they shake red and buzz). The letters the key signature changes also appear without the change (in G major, F is a fake and F♯ is real); from Normal up, letters the key leaves alone also appear with a ♯ or ♭ the key does not have (F♯ in C major). How many: `FAKE` per difficulty in `config.mjs` (Easy 15% / 0%, Normal 32% / 6%, Hard 45% / 16%).
  本物と同じ見た目でつながらないタイル。調号で変わる音名に変わる前の音（ト長調のファ）、「ふつう」からは調にない♯・♭のついた音（ハ長調のファ♯）も混ざる。量は難易度ごと。
- **Score / 得点**: 10 × n × (n − 1); 8 or more ×2 (octave); 5 or more also clear the neighbouring fakes (30 each); 4 or more add n − 3 seconds. 90 seconds per game.
- **Keys and difficulty / 調と難易度**: all 15 major keys (C; G D A E B F♯ C♯; F B♭ E♭ A♭ D♭ G♭ C♭ major) are open from the start, each at three difficulties (Easy, Normal, Hard: more fakes). No clears and no unlocking: the best score and the number of games are kept per key and difficulty, and the goal is to beat your best.
  15 の長調はすべて最初から選べる。難易度は 3 段階（むずかしいほどニセモノが多い）。クリアや開放はなく、調×難易度ごとのベストスコアを超えるのが目標。
- The share of fakes and the time limit are still being tuned: they are in `public/notechain/config.mjs`.
  ニセモノの率・制限時間は調整中の仮の値。`config.mjs` にまとめてある。
- English / Japanese (`/notechain/ja/` is generated from `index.html`). Installable PWA, works offline. No accounts, no ads; settings and best scores stay in the browser (localStorage, keys `notechain.*`). Works with the sound off and with the colours off.

## Files / ファイル

| | |
|---|---|
| `public/notechain/index.html` | The app: markup, styles, `I18N` (en / ja), screens, tracing / アプリ本体 |
| `config.mjs` | Board size, time, fake share per difficulty, scoring / 定数（調整用） |
| `game.mjs` | Keys, tiles, linking, refills, scoring (no DOM) / ルール |
| `staff.mjs`, `glyphs.mjs` | The key signature and the traced notes on a staff, as SVG; symbols are outlines from Bravura (`scripts/build-glyphs.py`) / 五線譜 |
| `audio.mjs`, `storage.mjs` | Sound (Web Audio), saved data / 音・保存 |
| `scripts/build-ja.mjs` | Generates `ja/index.html` / 日本語ページを生成 |
| `scripts/build-pages.mjs`, `scripts/pages/` | About and privacy pages (en / ja) and `sitemap.xml` / 運営者情報・プライバシーポリシー・sitemap |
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

- Edit `public/notechain/index.html`, the `.mjs` files, and `scripts/`. Do not edit generated files: `ja/index.html`, `about/`, `privacy/`, `sitemap.xml` (`npm run build`), `glyphs.mjs` (`python3 scripts/build-glyphs.py Bravura.otf`), `og-image.png` (`node scripts/render-og-image.mjs`), `icons/*.png` (`node scripts/render-icons.mjs`).
  手で編集するのは `index.html`・`.mjs`・`scripts/`。生成ファイルは編集しない。
- Hosting: Cloudflare Workers static assets, route `ktkwmr.com/notechain*` (`wrangler.jsonc`). Pushes to `main` deploy; branches get preview URLs.
  ホスティングは Cloudflare Workers の静的アセット。`main` への push で公開、ブランチはプレビュー URL。

## Privacy / プライバシー

The game runs in your browser; nothing you do in it is sent anywhere. The site is served by Cloudflare (access logs) and counts page views with Cloudflare Web Analytics (no cookies). See the [privacy policy](https://ktkwmr.com/notechain/privacy/).
ゲームはブラウザの中で動き、遊んだ内容はどこにも送りません。配信は Cloudflare（アクセスログ）、閲覧数は Cloudflare Web Analytics（Cookie なし）で数えます。詳しくは[プライバシーポリシー](https://ktkwmr.com/notechain/ja/privacy/)。

## License / ライセンス

[MIT](LICENSE) © 2026 ktkwmr. Music symbols from [Bravura](https://github.com/steinbergmedia/bravura) (SIL Open Font License 1.1, see [THIRD_PARTY_LICENSES.md](public/notechain/THIRD_PARTY_LICENSES.md)).
