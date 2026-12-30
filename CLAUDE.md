# NoteChain

音名のタイルをドレミの順になぞって消す音楽パズル（ドレミつなぎ）。公開 URL: https://ktkwmr.com/notechain/ （日本語: /notechain/ja/）
構成・開発の詳細は README.md。仕様の元は NOTECHAIN_SPEC（ユーザーが渡した仕様書）とプロトタイプ（単一 HTML）。

## 共通ベースライン
- 独自機能以外の共通項目は ktkwmr/webapp-baseline（非公開）の WEBAPP_BASELINE.md に従う。
  セッションに無ければ add_repo（read。更新するときは push）で追加して読む。
- 各項目の状態は docs/baseline-status.md に記録する。
- どのアプリにも当てはまる新しい作業・設定・落とし穴が出てきたら、作業の最後に
  ベースラインへの追記案を出す（ユーザーが了承したらベースラインのリポジトリに PR）。
- 共通部分のファイル（`wrangler.jsonc`、`public/_headers`、`sw.js`、workflows など）は NoteFlash（ktkwmr/NoteFlash）から写した。直したら、`webapp-baseline/templates/` の同じファイルも直す案を出す。

## このアプリの値
- スラッグ: `notechain` / ドメイン: `ktkwmr.com` / 言語: en（既定）+ ja（`/ja/`）。韓国語は「まずは日英だけ」（2026-12-12 にユーザーの指示）。足すときは NoteFlash と同じ形（`I18N.ko`、`build-ja.mjs` の `PAGES.ko`、`layout.mjs` の `LANGS`・`APP_PATH`・`UI.ko`、about・privacy の `ko`、sw.js の `ko/`）。
  `/notechain/en/` は `public/_redirects` で `/notechain/` へ 301（仕様の URL `/notechain/en/` に合わせるため）。
- 運営者: ktkwmr / 問い合わせ: ktkwmrdev@gmail.com（公開用）・GitHub Issues
- Cloudflare Web Analytics token: `5c53079cb9a64d819d1ca53e8533ca63`（ほかのアプリと同じサイト）
- ホスティング: Cloudflare Workers 静的アセット。別 Worker `notechain` に Route `ktkwmr.com/notechain*` だけを割り当てる（ベースライン §0 の A）。
  ドメイン直下（トップページ・`robots.txt`・ルートの `sitemap.xml`・ルートの 404）は `ktkwmr/ktkwmr.com`（Worker `ktkwmr-home`）。このアプリの sitemap は `/notechain/sitemap.xml`。
- ライセンス: MIT。音楽記号は Bravura（SIL OFL 1.1）の字形（ト音記号・黒い符頭・♯・♭）を SVG のパスとして `glyphs.mjs` に入れている（フォントファイルは配信しない）。
- 広告: なし。計測: Cloudflare Web Analytics だけ（§17 は未導入）。

## ルール
- 手で編集するのは `public/notechain/index.html`・`*.mjs`（`glyphs.mjs` を除く）・`sw.js`・`manifest.json`、`scripts/`、`tests/`。
  生成ファイルは編集しない:
  - `public/notechain/ja/index.html` → `node scripts/build-ja.mjs`
  - 記事（`guide/`・`faq/`・`major-scales/`・`circle-of-fifths/`）・`about/`・`privacy/`（と `ja/` の下）、`sitemap.xml` → `node scripts/build-pages.mjs`（文章は `scripts/pages/*.mjs`）
  - `img/guide/*.png`（記事の画面写真）→ `NODE_PATH=$(npm root -g) node scripts/render-guide-images.mjs`（乱数を固定）。画面の見た目を変えたら撮り直して `build-pages` も走らせる
  - `glyphs.mjs` → `python3 scripts/build-glyphs.py <Bravura.otf>`（fontTools が必要）
  - `og-image.png` → `node scripts/render-og-image.mjs`（`scripts/og-image.html`）、`icons/*.png` → `node scripts/render-icons.mjs`
  - 生成ファイルが最新かは `npm run check` で確かめる。
- 画面の文言は `index.html` の `I18N`（en / ja。キーはそろえる。`build-ja.mjs` が確かめる）。`I18N` の閉じかっこは 6 字下げの `};`。要素には `data-i18n` / `data-i18n-html` / `data-i18n-attr`、JS で作る文言は `t()`。子要素を持つ要素に `data-i18n` は付けない。
- `ja/` には `<base href="/notechain/">` がある。モジュールは `importApp("x.mjs")`（`document.baseURI` 基準）で読む。
- クリア・開放はない（2026-12-13 にユーザーの指示）。15 調はすべて選べ、難易度（normal / hard / veryhard ＝ノーマル・ハード・ベリーハード。ニセモノ 0%・15%・32%。調にない♯・♭のニセモノは出さない。ただしハ長調だけは、全タイルのその割合で♯・♭付きのニセモノ（ファ♯・シ♭など。ミ♯・シ♯・ド♭・ファ♭は出さない。`cMajorFake`）を出す（2026-12-16 にユーザーの指示）も選ぶ。調×難易度ごとのベストスコアと回数を記録し、ベスト更新を目指す。
- 画面: ホーム（ロゴ・今の調・難易度・スタート）→ 調の一覧 → 調ごとのページ（調号・前の調との違い・音階のタイル（押すと鳴る）・「聞いてみる」・ひとこと・難易度ごとのベスト・この調で遊ぶ）→ プレイ → 結果。ツールバーに「？」は置かない（遊び方はメニューから）。難易度の説明文は画面に出さない。消して時間が増える仕組みはない（制限時間 60 秒）。プレイ画面にニセモノの説明（本物の音の一覧など）は出さない。スタート（とチュートリアルの後）は 3・2・1 のカウントダウン（盤面は操作できず、時計は止まったまま）。プレイ画面の下になぞった音の五線譜は置かない（ゲーム中は見ないため。結果画面に「いちばん長いつながり」を五線譜で出す）。
- ゲーム（`#app`）の下に、かんたんな遊び方（`.howto`。2026-12-16 にユーザーの指示）: なぞる・つなげる・けすの 3 枚のカード。どれも動く小さな盤面の絵（`HOWTO`、画面に見えている間だけ動く。`prefers-reduced-motion` では止まった絵）と、短い文（`howto.*`。10 歳がわかるくらいを目指す。子どもっぽすぎない普通の言葉で、小学 4 年までの漢字は使う（枚・離すなどはひらがな）。下りは「ミレドの順もOK」と書く。2026-12-16 にユーザーの指示）。その下に関連アプリ・説明文（`intro`）を置く。プレイ中は隠す。
- 練習モード（2026-12-17 にユーザーの指示）: ホームのスタートの下に、スタートより目立たないボタン（`#practiceBtn`、枠線だけ）。調・難易度はホームの設定のまま。時間制限・得点・カウントダウンなし（`practice`。スコア・時間・バー・一時停止は隠し「練習モード（時間・得点なし）」を出す。画面を離れても一時停止しない）。消える流れ（同じ音・★の十字・オクターブ）はそのままで、「+10」と得点へのキラキラは出さず、キラキラはタイルから上へはじける。結果画面はなく、記録（ベスト・回数）にも数えない。ホームのボタンで終わる。初回ならチュートリアルを出し、そのあとカウントダウンなしで続ける。やり直しは練習のまま。
- プレイ画面: 調の表示 → スコア・時間 → 時間のバー → 道具の列（シャッフル（いつでも、何度でも）・一時停止・やり直し・ホーム。大きめのボタン）→ 盤面。ゲームの背景は下端まで伸ばさない（盤面の大きさは JS の `fitBoard` が残りの高さから決める `--board-max`）。
- 結果画面: 何回目かは出さない。「もう一回」の下に「調を選ぶ」と「ホーム」を横に並べる。五線譜の下に「シェア」（結果の絵（canvas で作る PNG）と URL を Web Share で。使えないときは画像を保存し、文と URL をコピー）。
- 音名の表記（設定）: Note Namer（ktkwmr/NoteNamer の `note-names.mjs`）の固定ドの方式と同じ 6 種（ドレミ・C D E・Do Re Mi（Si）・도레미・ドイツ式（Fis・Es・B＝B♭・H）・До Ре Ми）。`names.mjs`（DOM なし）。移動ド・数字譜・サルガムは入れない（どの調もハ長調と同じ見た目になり、読むべき♯・♭が消えるため。2026-12-13）。既定は ja ドレミ・en C D E。古い設定値 `doremi`／`cde` は読み替える。キー名は ja＋ドレミのときだけ「ハ長調」、ほかは「{音名} major」。
- 消したとき（2026-12-13 にユーザーの指示）: つないだタイルが消え、キラキラ（`.spark`、WAAPI）が得点へ飛び、表示の得点は `SPARK_MS` 後に増えて弾む。続けて、つないだタイルそれぞれの上下左右（ななめは数えない。2026-12-19 にユーザーの指示）にある同じ音（文字と♯・♭が同じ本物。ニセモノは含まない。★はその代わりの音。ドのとなりのド、レのとなりのレ）と、その上下左右にくっついている同じ音のかたまり全部が光り、得点からそのタイルへキラキラが飛んで消える。それまで、つながりの消えたところは空いたままで何も落ちず、同じ音まで消えてから 1 回だけ落ちて補充する（何がとなりだったか分かるように。2026-12-19 にユーザーの指示）（`game.mjs` の `sameNote`。つないだ時点の盤面で決める。離れた同じ音は残す。2026-12-19 にユーザーの指示。前は最初の音を盤面から全部消していたが、次がつなぎにくくなるため。1 枚 `MATCH_POINTS`＝10 点。どの長さのつながりでも。8 枚以上はオクターブの全消し）。消えるタイルそれぞれに「+10」を出す（たくさん消えた感じのため）。「〇が全部消えた！」の文字は出さない。手順はすべてタイマー（Playwright の fake clock で決まる）で、`gen` でゲームが替わったら止める。消している間（約 2 秒）はなぞれない。`prefers-reduced-motion` ではキラキラを出さず、時間の流れは同じ。
- ワイルド ★（2026-12-15 にユーザーの指示）: 消したあとの補充で、盤面に★がないとき 1 枚ごとに `WILD_CHANCE`（3%）で★になる（盤面に 1 枚まで。最初の盤面・シャッフル・チュートリアルでは出さない）。つながりの次の音の代わりになる（調の♯・♭が付いた本物として鳴り、結果の五線譜にもその音で書く）。2 枚目の★は上か下かまだ決まらないので、なぞった時点で 1 枚目の上下 2 音を同時に（ハモリで）鳴らす（2026-12-15 にユーザーの指示）。1 枚目にはできない（同じ音の消去が決まらないため）。2 枚目が★なら 3 枚目（1 枚目から 2 つ上か下）で向きが決まる（`game.mjs` の `pathDir`・`pathLetters`）。★を含むつながりが消えると、★の横 1 列・縦 1 列もニセモノごと消える（`crossOf`、1 枚 `CROSS_POINTS`＝10 点、「+10」をそれぞれに出す）。順番はつながりと十字が同時（光の帯 `.beam`、★から離れるほど少し遅れて消える）→ 同じ音。同じ音は十字で消えた分を除いて決める。見た目は虹色に「★」（色オフでは白地に★）。
- 補充の偏り（2026-12-15 にユーザーの指示）: 消したあとに補充するタイルは、1 枚ごとに `REFILL_LOST`（70%）で、いま消えたタイルの音を 1 つずつ戻す（ニセモノもその文字に数える。★は数えない。2026-12-19 にユーザーの指示。音のバランスをくずさないため。`collapse`）。それ以外は盤面に少ない音ほど出やすい（重み 1 / (その音の枚数 + `REFILL_EVEN`)、ニセモノもその文字に数える。`refillLetter`）。特定の音が溜まるのを防ぐため。最初の盤面とシャッフルは今までどおり一様。
- 音名の色: ド赤・レ橙・ミ黄・ファ緑・ソ水色・ラ青・シ紫（`staff.mjs` の `COLORS`、`scripts/og-image.html` も同じ）。
- 五線譜はト音記号だけ。音符は下のド（C4）から上に書く（オクターブをずらして、いちばん低い音が C4〜B4）。ヘ音記号は今は使わない（入れるときは基準のファ＝F3 の近くに書く）。
- 得点: つながり n 枚で 10 × n × (n − 1)。オクターブ（8 枚以上）の 2 倍はなし（2026-12-13 にユーザーの指示）。
- オクターブの全消し（2026-12-16 にユーザーの指示）: 8 枚以上（`OCTAVE`）のつながりが消えると、盤面のほかのタイルがニセモノ・★ごと全部消える（`allTiles`、1 枚 `ALL_POINTS`＝10 点、「+10」をそれぞれに出す。そのあとの同じ音の消去は起きない）。「オクターブ！」を出し、ほかのタイルが光って震える溜め（`WIPE_HOLD` 0.7 秒）→ 最後のタイルから光と 2 重の輪（`.wipe`・`.ring`）→ 近い順に輪ごとにはじける（`WIPE_STAGGER` 80ms、`.boom`）。得点のキラキラと得点の増加ははじけたときに。
- ルールの数値（難易度ごとのニセモノの率 `FAKE`、制限時間 `TIME` など）は調整中の仮の値。`config.mjs` だけで変える。遊び方（`help.body`）・紹介文（`intro.body`）・README に数値を書いているので、変えたら一緒に直す。記事は `config.mjs`・`game.mjs`・`names.mjs`・`I18N` から読む（`scripts/pages/common.mjs`）ので、`npm run build` だけでよい（文章の言い回しは読み直す）。
- 記事（ベースライン §10。2026-12-14 にユーザーの指示）: 遊び方・よくある質問・15の長調の音階・五度圏。ほかのアプリの記事と重なる話題は書かずにリンクする（ユーザーの指示）: 調号の読み方 → NoteFlash `key-signatures`、音名の対応表 → Note Namer `note-name-chart`、コード譜の♯・♭ → Chord Transposer `sharps-and-flats`・`key-chart`（`common.mjs` の `OTHER`）。記事の追加・変更は PR にして、`docs/article-review.md` に確認してほしい点を書き、ユーザーが読んでからマージ。アプリからは `foot.guides`・`help.more`・`intro.body` でリンク。
- ルール（`game.mjs`）は DOM を使わず、乱数を引数で受ける。単体テストは `tests/game.test.mjs`（15 調の音階と主音、♯・♭の順、難易度ごとのニセモノ、つながる条件、得点）。
- デザイン: ゲーム部分（`#app` の中：盤面・タイル・HUD・調の表示・調の選択・結果）はサイト共通の白黒に合わせず、ポップな配色（仕様 §6）。それ以外（ツールバー・メニュー・ダイアログ・説明・フッター・関連アプリ）はベースラインの見た目。ニセモノは本物と同じ色・同じ見た目（見分ける手がかりは ♯・♭ だけ）。色だけに頼る情報を作らない。
- スマホ縦のプレイ画面はスクロールしない（`html.playing` で `overflow: hidden`、`#scrPlay` の高さは `100dvh` − ツールバー）。盤面は container query（`min(100cqw, 100cqh)`）で正方形。マップと結果の画面ではページはスクロールでき、説明とフッターが見える（ベースライン 5-11）。
- なぞりの判定: pointermove はセル中心からセル幅の `HIT_RADIUS`（0.44）以内だけ。pointerdown はゆるく。
- 時間: rAF の 1 フレームは最大 0.25 秒まで。`visibilitychange` で一時停止。メニューのダイアログを開いても一時停止。時間切れは「タイムアップ！」をすぐ出し（プレイ画面全体を暗く・白黒にし、赤い帯が横に伸びて白い文字が落ちる。笛の音（`AU.whistle`）。成功っぽい金色・光の筋は使わない。`#timeupOv`。`TIMEUP_MS` の間。2026-12-14 にユーザーの指示）、消去アニメーション中ならその後で結果へ。
- 1 音目の高さは向きに関係なく A3〜G4（`startStep`。ソは高いほうの G4。2026-12-16 にユーザーの指示）。下りでも 1 音目の高さが変わらない（プロトタイプの不具合の修正）。
- 初回だけのチュートリアル（ハ長調でド→レ→ミをなぞらせる。ミはななめの位置に置き、ななめもつながると説明する。ドの下にド（とその下にド）、レの下にレ、ミの右にミを置き、ドのななめと離れたところにもドとミを置く（ほかのド・レ・ミは置かない）。つないだあと止めて「上下左右の同じ音も消える（ななめは消えない）」と説明してから消す。そのあと、シャッフルのボタンを光らせ「つなげるところが見つからないときはシャッフル」と説明してから 3・2・1。どちらの説明もタップ（または Enter・Space）されるまで出したままにする（`waitTap`。2026-12-14 にユーザーの指示。出してから `TUT_TAP_ARM_MS` の間のタップは無視）。3・2・1 のあとにメッセージは出さない（邪魔なため。2026-12-14 にユーザーの指示）。止めている間はなぞれない（`explaining`）。時計は止めておく）。`notechain.tutorial` で記録。チュートリアルのつながり（と同じ音で消えた分）は得点・最長・消した回数に数えない（2026-12-13 にユーザーの指示。キラキラは出す）。遊び方のダイアログの「チュートリアルをもう一度」でやり直せる。
- 保存は `storage.mjs`（キーは `notechain.settings`・`.stage`・`.difficulty`・`.records`（`"<難易度>:<調>": { best, plays }`）・`.tutorial`。読み込んだ値は検証してから使う。仕様 §8 の指示で、ベースライン 9-3 の `<slug>-state` 1 つではなく `notechain.` 接頭辞のキーに分けた）。
- 音（`audio.mjs`）は NoteFlash と同じ iPhone のマナーモード対策と context の作り直し（ベースライン 9-19・9-22）。音オフでは何も始めない。iPhone の実機での確認はユーザーに頼む。
- 外部ホストを足したら `public/_headers` の CSP と、プライバシーの説明（アプリ内の `privacy.body`、README）を同じ PR で直し、`ktkwmr/ktkwmr.com` の `scripts/pages/app-notes.mjs`（ポリシーの元データ）を直す PR も出す。
- 関連アプリへのリンク（ベースライン §9-18）: Note Flash と Note Namer。定義の正本は ktkwmr/webapp-baseline の `related-apps.json`（変えるときはそちらを直し、`node scripts/related-apps.mjs <このリポジトリ>` で写す）。3 つ目は `/more-apps.js`（ktkwmr/ktkwmr.com）がほかのアプリをランダムに 1 つ入れる。
- トップページ（https://ktkwmr.com/）のアプリ一覧に載っている（`ktkwmr/ktkwmr.com` の `scripts/pages/home.mjs` の `APPS`・`ICON`・`PREVIEW`）。アプリ名・説明・アイコン・画面を変えたら、そちらを直す PR を別に出す（ベースライン §2-16）。
- 作業はブランチ → PR → Cloudflare のプレビュービルド確認 → squash マージ。
- 動作確認: `npm test`、`npm run check`、`NODE_PATH=$(npm root -g) node scripts/test/e2e.mjs`（Playwright。`_headers` の CSP を付けて配信、390×844・375×667・1280×800・844×390。CSP 違反・コンソールエラー 0 件。時計は Playwright の fake clock）。
- 初回作成時のプレビュー（Artifact）: https://claude.ai/artifact/N89YRnHRaHbscZTC8YpWjA（`node scripts/build-preview.mjs` → `.preview/`）。
- 本番サイト・Cloudflare 管理画面にはこの環境から届かないことが多い。確かめられなかったことは「未確認」と書き、ユーザーに確認手順を伝える。
- 運営者情報とプライバシーポリシーは全アプリ共通の 1 ページ（`ktkwmr/ktkwmr.com` の `/about/`・`/privacy/`。2026-12-26 に統合）。このアプリの分は `/privacy/#notechain` に出る。`/notechain/about/`・`/notechain/privacy/` は `public/_redirects` で転送する。
- 記事の内容を変えたら、そのページの `modified`（`scripts/pages/<slug>.mjs`）も直す。見出しの下の更新日、JSON-LD、sitemap の `lastmod` に出る。
