# ベースラインの実施状況（NoteChain）

基準: WEBAPP_BASELINE.md（最終更新 2026-12-12 版）。共通部分は NoteFlash（ktkwmr/NoteFlash）から写した。

初回作成時のプレビュー（Artifact, §12-12）: https://claude.ai/artifact/N89YRnHRaHbscZTC8YpWjA

| # | 項目 | 状態 | メモ |
|---|---|---|---|
| 1-4 | Claude の GitHub App に新リポジトリを許可 | ✅ | このセッションで push できた |
| 1-8 | Cloudflare の GitHub App に新リポジトリを許可 | ✅ | 2026-12-13 |
| 2-1 | `wrangler.jsonc`（assets・404・observability・build・`previews`） | ✅ | |
| 2-2 | `/` → `/<slug>/` の 301 | 対象外 | 2 つ目以降のアプリ（ドメイン直下は ktkwmr/ktkwmr.com）。`/notechain/en/` → `/notechain/` の 301 だけ `public/_redirects` に置いた |
| 2-3 | `404.html` | ✅ | `public/404.html`（このアプリの Worker のパスでだけ使われる） |
| 2-4 | `.gitignore`（`.wrangler/`・`.preview/` など） | ✅ | |
| 2-5 | `.gitattributes`（LF） | ✅ | |
| 2-6 | 生成スクリプトの `--check`・置換は 1 回一致 | ✅ | `build-ja.mjs`・`build-pages.mjs` |
| 2-7 | README（英日） | ✅ | |
| 2-8 | LICENSE（MIT） | ✅ | |
| 2-9 | CLAUDE.md | ✅ | |
| 2-11 | Cloudflare に接続（Workers Builds）・ルート | ✅ | Worker 名 `notechain`、ルート `ktkwmr.com/notechain*`（2026-12-13） |
| 2-13 | 自動デプロイの確認 | ✅ | `main` へのマージで本番に反映、PR ごとにプレビュー URL（2026-12-13） |
| 2-14 | 2 つ目以降のアプリの Worker 設定（routes・`workers_dev: false`・`preview_urls: true`） | ✅ | |
| 2-16 | トップページへの追加 | ✅ | ktkwmr/ktkwmr.com#41（追加）・#42（名前を「Note Chain」に、絵を実際の画面に近づける） |
| 2-18 | 最初の push は `main` | ✅ | README だけの初期コミット |
| 3-1〜3-5 | manifest・アイコン・PWA meta・sw.js・SW 登録 | ✅ | アイコンは `icons/icon.svg` から生成 |
| 3-6 | `file://` で開かないことを README に | ✅ | |
| 4-1〜4-3 | I18N・言語の決め方・日本語ページの自動生成 | ✅ | 日英のみ（韓国語はあとで） |
| 4-4 | 日本語の検索用タイトル・説明 | ✅ | `build-ja.mjs` 冒頭の案でユーザーが了承（2026-12-13） |
| 4-7 | `document.baseURI` 基準 | ✅ | `importApp` |
| 5-1〜5-6 | title・canonical・hreflang・OGP・og-image・JSON-LD・sitemap | ✅ | robots.txt はドメイン直下（ktkwmr/ktkwmr.com）に `Sitemap:` 行を足す |
| 5-7・5-8 | h1 とアプリの下の説明 | ✅ | `intro` |
| 5-11 | スマホでページのスクロールを止めない | ⚠️ | プレイ中だけ止める（仕様 §7 の指示）。マップ・結果画面ではスクロールでき、説明が見える |
| 6-1〜6-4 | `_headers`（CSP など）・違反 0 件 | ✅ | e2e で CSP を付けて確認 |
| 7-1〜7-3 | プライバシー（ダイアログ・ポリシー）・運営者情報 | ✅ | 日英 |
| 7-4 | 問い合わせ窓口 | ✅ | メール（公開用）と GitHub Issues |
| 7-7 | ポリシーの外部リンクを本番で確認 | ✅ | ユーザーが確認（2026-12-13） |
| 8-1〜8-3 | THIRD_PARTY_LICENSES（Bravura）・更新スクリプト・About ダイアログ | ✅ | |
| 9-1 | 設定メニュー（設定 / 遊び方 / プライバシー / このアプリについて / ほかのアプリ） | ✅ | 記事へは NoteFlash と同じく遊び方のダイアログ（`help.more`）とフッターから（メニューに記事の項目はない） |
| 9-2 | 遊び方のダイアログ | ✅ | ほかに初回のチュートリアルと「？」ボタン |
| 9-3 | localStorage に保存・try/catch | ✅ | キーは仕様どおり `notechain.*` |
| 9-4 | スマホ対応（dvh・safe-area・横向き） | ✅ | 375×667・390×844・844×390・1280×800 を e2e で確認 |
| 9-8 | アクセシビリティ | ⚠️ | ボタンの aria-label・ダイアログ・フォーカス表示はある。盤面のなぞりはポインターだけ（キーボードでは遊べない） |
| 9-9 | 自動テスト・CI | ✅ | `tests/game.test.mjs`、`.github/workflows/test.yml` |
| 9-10・9-25 | 押したときの反応・押せないものを見た目で分ける | ✅ | 選んだ難易度は押し込まれた形＋✓（色だけに頼らない） |
| 9-11 | ダイアログのフォーカス | ✅ | |
| 9-12 | iOS 26 のステータスバー | ✅ | sticky の不透明なツールバー |
| 9-14 | サイトのフッター | ✅ | |
| 9-18 | 関連アプリへのリンク | ✅ | メイン機能の下の `<nav class="related">` に 3 つ。つながりの強い Note Flash・Note Namer（定義は webapp-baseline の `related-apps.json`、`node scripts/related-apps.mjs` で写す）と、`/more-apps.js`（ktkwmr/ktkwmr.com）がランダムに選ぶほかのアプリ（2026-12-30） |
| 9-19・9-20・9-22 | iPhone のマナーモード・音が出ないとき | ✅ | NoteFlash の `audio.mjs` と同じ。実機は 👤 |
| 10 | 記事 | ⚠️ | 2026-12-14: 遊び方・よくある質問・15の長調の音階・五度圏（英日）。ほかのアプリと重なる話題（調号の読み方・音名の対応表）はリンクだけ。内容の確認待ち（`docs/article-review.md`） |
| 11-1・11-2 | Cloudflare Web Analytics | ✅ | 同じ token |
| 12-12 | 初回は Artifact で見せる | ✅ | 上の URL |
| 12-13・12-15 | 人間の動作確認の方法とタイミング | ✅ | 作業報告に記載 |
| 13・14 | 公開時・公開後 | ✅ | 本番の表示・iPhone での音・なぞり・シェアをユーザーが確認。Search Console に sitemap を送信（2026-12-13） |
| 17 | GA4 | 対象外 | 初回作成では入れない |
