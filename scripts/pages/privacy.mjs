// Privacy policy (site information page, linked from the footer and from the app's Privacy dialog).
// Includes the external-transmission notice required in Japan (電気通信事業法の外部送信規律).
// Update `modified` and the dates at the end when the content changes (for example when a service is added),
// and the app's own summary (`privacy.body` in public/notechain/index.html) and README in the same change.
const ISSUES = "https://github.com/ktkwmr/NoteChain/issues";
const CLOUDFLARE = "https://www.cloudflare.com/privacypolicy/";

export default {
  slug: "privacy",
  schemaType: "WebPage",
  modified: "2026-12-12",
  en: {
    title: "Privacy Policy",
    heading: "Privacy policy",
    nav: "Privacy policy",
    description:
      "How NoteChain handles information: the game runs in your browser, best scores saved in your browser, external services (Cloudflare), and analytics without cookies. No accounts and no ads.",
    body: () => `
<p class="lead">This policy explains how NoteChain (https://ktkwmr.com/notechain/, "this site") handles information. In short: the game runs in your browser, what you do in the game and your records are not sent anywhere, and there are no accounts, ads, or tracking cookies.</p>

<nav class="toc" aria-label="Contents"><b>Contents</b><ol>
  <li><a href="#app">What you do in the app</a></li>
  <li><a href="#storage">Data saved in your browser</a></li>
  <li><a href="#external">Information sent to external services</a></li>
  <li><a href="#cookies">Cookies</a></li>
  <li><a href="#third-party">Sharing with third parties</a></li>
  <li><a href="#contact">Contact</a></li>
  <li><a href="#changes">Changes to this policy</a></li>
</ol></nav>

<h2 id="app">1. What you do in the app</h2>
<p>The board, your moves, scores, and sounds are all made and judged in your browser. They are never sent to our server or to anyone else. This site has no accounts, and we do not ask for your name, email address, or other personal information.</p>

<h2 id="storage">2. Data saved in your browser</h2>
<p>The following data is saved in your browser's storage on your device (localStorage and the cache of the app's files). It is not sent to us.</p>
<ul>
  <li><b>Settings:</b> how note names are written (C D E, Do Re Mi, and others), colors, sound on or off, and the difficulty you chose.</li>
  <li><b>Records:</b> the best score and the number of games for each key and difficulty, the last key you played, and whether you have finished the tutorial.</li>
  <li><b>App files:</b> the pages of this site you have opened, so the app starts quickly and works offline.</li>
</ul>
<p>“Reset all records” in Settings removes the records. To delete everything, clear this site's data (site data, cookies, and storage for ktkwmr.com) in your browser settings.</p>

<h2 id="external">3. Information sent to external services</h2>
<p>When you use this site, your browser sends information to the following services. This list also serves as the notice of external transmission required under Japan's Telecommunications Business Act.</p>
<div class="table-wrap">
  <table class="text stack">
    <thead><tr><th scope="col">Service (operator)</th><th scope="col">When</th><th scope="col">Information sent</th><th scope="col">Purpose</th></tr></thead>
    <tbody>
      <tr><th scope="row"><a href="${CLOUDFLARE}" rel="noopener">Cloudflare</a> (Cloudflare, Inc.)</th><td data-label="When:">Every page and file request</td><td data-label="Information sent:">IP address, browser information (user agent), requested URL, date and time</td><td data-label="Purpose:">Hosting this site, security, and access logs for operation</td></tr>
      <tr><th scope="row"><a href="${CLOUDFLARE}" rel="noopener">Cloudflare Web Analytics</a> (Cloudflare, Inc.)</th><td data-label="When:">Every page view</td><td data-label="Information sent:">IP address, browser information (user agent), the URL of the page, referrer, page load time. No cookies are used.</td><td data-label="Purpose:">Counting page views, without identifying or tracking individual visitors</td></tr>
    </tbody>
  </table>
</div>
<p>Your moves, scores, and records are not included in any of these.</p>

<h2 id="cookies">4. Cookies</h2>
<p>This site does not use cookies for analytics or advertising, and it shows no ads.</p>

<h2 id="third-party">5. Sharing with third parties</h2>
<p>We do not collect personal information that identifies you, and we do not sell or provide it to third parties, except where required by law.</p>

<h2 id="contact">6. Contact</h2>
<p>For questions about this policy, please email <a href="mailto:ktkwmrdev@gmail.com">ktkwmrdev@gmail.com</a> or open an issue on <a href="${ISSUES}" rel="noopener">GitHub Issues</a>. See <a href="../about/">about this site</a> for the operator.</p>

<h2 id="changes">7. Changes to this policy</h2>
<p>We may update this policy when the site changes, for example when we add or remove a service. The updated policy applies from the time it is posted on this page.</p>
<p>Effective: December 12, 2026</p>
`,
  },
  ja: {
    title: "プライバシーポリシー",
    heading: "プライバシーポリシー",
    nav: "プライバシーポリシー",
    description:
      "NoteChain のプライバシーポリシー。ゲームはブラウザの中で動くこと、ブラウザに保存するベストスコア、外部への送信（Cloudflare）、Cookie を使わないアクセス解析について。アカウント・広告はありません。",
    body: () => `
<p class="lead">NoteChain（https://ktkwmr.com/notechain/、以下「本サイト」）での情報の取り扱いについて説明します。要点は、ゲームはブラウザの中で動き、遊んだ内容や記録をどこにも送らないこと、アカウント・広告・追跡用の Cookie がないことです。</p>

<nav class="toc" aria-label="目次"><b>目次</b><ol>
  <li><a href="#app">アプリで行うこと</a></li>
  <li><a href="#storage">ブラウザに保存するデータ</a></li>
  <li><a href="#external">外部への情報の送信</a></li>
  <li><a href="#cookies">Cookie</a></li>
  <li><a href="#third-party">第三者への提供</a></li>
  <li><a href="#contact">お問い合わせ</a></li>
  <li><a href="#changes">改定</a></li>
</ol></nav>

<h2 id="app">1. アプリで行うこと</h2>
<p>盤面・なぞった手・得点・音は、すべてブラウザの中で作り、判定します。運営者のサーバーやほかの誰にも送りません。本サイトにはアカウントがなく、名前・メールアドレスなどの個人情報はお聞きしません。</p>

<h2 id="storage">2. ブラウザに保存するデータ</h2>
<p>次のデータを、お使いの端末のブラウザ（localStorage とアプリのファイルのキャッシュ）に保存します。運営者には送られません。</p>
<ul>
  <li><b>設定:</b> 音名の表記（ドレミ、CDE など）、色分け、音のオン・オフ、選んだ難易度。</li>
  <li><b>記録:</b> 調と難易度ごとのベストスコアと遊んだ回数、最後に遊んだ調、チュートリアルを終えたかどうか。</li>
  <li><b>アプリのファイル:</b> 開いたことのある本サイトのページ（すばやく起動し、オフラインでも使えるようにするため）。</li>
</ul>
<p>記録は設定の「記録をすべて消す」で消せます。すべてを消すには、ブラウザの設定で本サイト（ktkwmr.com）のデータ（サイトデータ・Cookie・ストレージ）を消してください。</p>

<h2 id="external">3. 外部への情報の送信</h2>
<p>本サイトを利用すると、お使いのブラウザから次のサービスに情報が送信されます。この一覧は、電気通信事業法の外部送信規律にもとづく公表を兼ねています。</p>
<div class="table-wrap">
  <table class="text stack">
    <thead><tr><th scope="col">送信先（運営者）</th><th scope="col">送信するとき</th><th scope="col">送信する情報</th><th scope="col">目的</th></tr></thead>
    <tbody>
      <tr><th scope="row"><a href="${CLOUDFLARE}" rel="noopener">Cloudflare</a>（Cloudflare, Inc.）</th><td data-label="送信するとき:">ページ・ファイルを読み込むたび</td><td data-label="送信する情報:">IP アドレス、ブラウザの情報（ユーザーエージェント）、要求した URL、日時</td><td data-label="目的:">本サイトの配信、セキュリティ、運営のためのアクセスログ</td></tr>
      <tr><th scope="row"><a href="${CLOUDFLARE}" rel="noopener">Cloudflare Web Analytics</a>（Cloudflare, Inc.）</th><td data-label="送信するとき:">ページを開くたび</td><td data-label="送信する情報:">IP アドレス、ブラウザの情報（ユーザーエージェント）、ページの URL、参照元、ページの読み込み時間。Cookie は使いません。</td><td data-label="目的:">ページの閲覧数を数えるため（個人を特定・追跡しません）</td></tr>
    </tbody>
  </table>
</div>
<p>なぞった手・得点・記録は、どの送信にも含まれません。</p>

<h2 id="cookies">4. Cookie</h2>
<p>本サイトは、アクセス解析や広告のための Cookie を使いません。広告も表示しません。</p>

<h2 id="third-party">5. 第三者への提供</h2>
<p>個人を特定できる情報は集めておらず、法令にもとづく場合を除き、第三者に販売・提供しません。</p>

<h2 id="contact">6. お問い合わせ</h2>
<p>このポリシーについてのご質問は、<a href="mailto:ktkwmrdev@gmail.com">ktkwmrdev@gmail.com</a> へのメール、または <a href="${ISSUES}" rel="noopener">GitHub Issues</a> でお送りください。運営者については<a href="../about/">運営者情報</a>をご覧ください。</p>

<h2 id="changes">7. 改定</h2>
<p>サービスの追加・削除など、本サイトの変更に合わせてこのポリシーを改定することがあります。改定後のポリシーは、このページに掲載した時点から適用します。</p>
<p>制定: 2026年12月12日</p>
`,
  },
};
