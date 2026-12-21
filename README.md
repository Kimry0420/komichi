# こみち 谷根千さんぽ

iPhoneのホーム画面に置けるウェブアプリ（PWA）です。記録・レビュー・バッジはSupabaseに保存します。

- 公開: このリポジトリの Settings → Pages で main ブランチのルートを公開すると、そのURLでアプリが開きます。
- つなぎ先: `config.js` に Supabase の Project URL と公開用キー（Publishable key）が入っています。秘密のキーは入れないでください。
- 更新を配るとき: `sw.js` の `VERSION` を変えると、端末のキャッシュが新しくなります。
