# こみち 谷根千さんぽ

iPhoneのホーム画面に置けるウェブアプリ（PWA）です。記録・レビュー・バッジはSupabaseに保存します。

- 公開: Cloudflare Pages にこのリポジトリをつないで公開しています（ビルドコマンドなし、出力先はリポジトリのルート）。main に push すると自動で新しい版が出ます。GitHub Pages（Settings → Pages）でも同じように開けます。
- つなぎ先: `config.js` に Supabase の Project URL と公開用キー（Publishable key）が入っています。秘密のキーは入れないでください。
- 更新を配るとき: `sw.js` の `VERSION` を変えると、端末のキャッシュが新しくなります。
