// Operator information (site information page, linked from the footer)
const ISSUES = "https://github.com/ktkwmr/NoteChain/issues";
const REPO = "https://github.com/ktkwmr/NoteChain";
const BRAVURA = "https://github.com/steinbergmedia/bravura";

export default {
  slug: "about",
  schemaType: "AboutPage",
  modified: "2026-12-12",
  en: {
    title: "About This Site",
    heading: "About this site",
    nav: "About this site",
    description: "Operator information for NoteChain: who runs the site, how to contact us, disclaimer, and copyright.",
    body: () => `
<div class="table-wrap">
  <table class="text stack">
    <tbody>
      <tr><th scope="row">Site name</th><td>NoteChain</td></tr>
      <tr><th scope="row">URL</th><td><a href="/notechain/">https://ktkwmr.com/notechain/</a></td></tr>
      <tr><th scope="row">Operator</th><td>ktkwmr (individual developer)</td></tr>
      <tr><th scope="row">What we offer</th><td>A free music puzzle game: trace note tiles in scale order to clear them, through the major keys from C major to seven sharps and seven flats</td></tr>
      <tr><th scope="row">Contact</th><td><a href="mailto:ktkwmrdev@gmail.com">ktkwmrdev@gmail.com</a> / <a href="${ISSUES}" rel="noopener">GitHub Issues</a></td></tr>
    </tbody>
  </table>
</div>

<h2 id="contact">Contact</h2>
<p>For questions, bug reports, and suggestions, please email <a href="mailto:ktkwmrdev@gmail.com">ktkwmrdev@gmail.com</a>, or open an issue on <a href="${ISSUES}" rel="noopener">GitHub Issues</a> (a GitHub account, free, is required).</p>
<p>Issues are public. Do not include personal information. For a problem, your browser, your device, and the key and difficulty you were playing help.</p>

<h2 id="disclaimer">Disclaimer</h2>
<ul>
  <li>We do not guarantee that the app or the information on this site is correct or complete.</li>
  <li>We are not responsible for any loss or damage resulting from the use of this site.</li>
  <li>Links to other websites are provided for convenience. We are not responsible for their content.</li>
  <li>The content of this site may be changed or removed, and the service may be stopped, without notice.</li>
</ul>

<h2 id="copyright">Copyright</h2>
<ul>
  <li>The app's source code is published under the <a href="${REPO}/blob/main/LICENSE" rel="noopener">MIT License</a> on <a href="${REPO}" rel="noopener">GitHub</a>.</li>
  <li>The treble clef, note heads, sharps, and flats on the staff are drawn with outlines from the <a href="${BRAVURA}" rel="noopener">Bravura</a> music font by Steinberg Media Technologies, licensed under the SIL Open Font License 1.1. The full license is under Menu → About in the app.</li>
  <li>The text and images on this site are © 2026 ktkwmr.</li>
</ul>

<h2 id="privacy">Privacy</h2>
<p>How this site handles information is described in the <a href="../privacy/">privacy policy</a>.</p>
`,
  },
  ja: {
    title: "運営者情報",
    heading: "運営者情報",
    nav: "運営者情報",
    description: "NoteChain の運営者情報。運営者、お問い合わせ先、免責事項、著作権について。",
    body: () => `
<div class="table-wrap">
  <table class="text stack">
    <tbody>
      <tr><th scope="row">サイト名</th><td>NoteChain</td></tr>
      <tr><th scope="row">URL</th><td><a href="/notechain/ja/">https://ktkwmr.com/notechain/ja/</a></td></tr>
      <tr><th scope="row">運営者</th><td>ktkwmr（個人開発者）</td></tr>
      <tr><th scope="row">提供内容</th><td>音名のタイルをドレミの順になぞって消す、無料の音楽パズルゲーム（ハ長調から♯・♭7つまでの長調）</td></tr>
      <tr><th scope="row">お問い合わせ</th><td><a href="mailto:ktkwmrdev@gmail.com">ktkwmrdev@gmail.com</a> ／ <a href="${ISSUES}" rel="noopener">GitHub Issues</a></td></tr>
    </tbody>
  </table>
</div>

<h2 id="contact">お問い合わせ</h2>
<p>ご質問・不具合の報告・ご要望は、<a href="mailto:ktkwmrdev@gmail.com">ktkwmrdev@gmail.com</a> へのメール、または <a href="${ISSUES}" rel="noopener">GitHub Issues</a>（GitHub のアカウント（無料）が必要です）でお送りください。</p>
<p>Issues は公開されます。個人情報は書かないでください。不具合のときは、ブラウザ・端末と、遊んでいた調と難易度を書いていただけると助かります。</p>

<h2 id="disclaimer">免責事項</h2>
<ul>
  <li>アプリや本サイトの情報の正確さ・完全さは保証しません。</li>
  <li>本サイトの利用によって生じた損害について、運営者は責任を負いません。</li>
  <li>ほかのサイトへのリンクは便宜のためのもので、リンク先の内容に責任は負いません。</li>
  <li>本サイトの内容は、予告なく変更・削除したり、提供を終了したりすることがあります。</li>
</ul>

<h2 id="copyright">著作権</h2>
<ul>
  <li>アプリのソースコードは <a href="${REPO}/blob/main/LICENSE" rel="noopener">MIT ライセンス</a>で <a href="${REPO}" rel="noopener">GitHub</a> に公開しています。</li>
  <li>五線譜のト音記号・符頭・♯・♭は、Steinberg Media Technologies の楽譜フォント <a href="${BRAVURA}" rel="noopener">Bravura</a>（SIL Open Font License 1.1）の字形で描いています。ライセンスの全文はアプリの「メニュー → このアプリについて」にあります。</li>
  <li>本サイトの文章・画像の著作権は ktkwmr に帰属します（© 2026 ktkwmr）。</li>
</ul>

<h2 id="privacy">プライバシー</h2>
<p>情報の取り扱いは<a href="../privacy/">プライバシーポリシー</a>をご覧ください。</p>
`,
  },
};
