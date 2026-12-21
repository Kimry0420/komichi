// こみち 谷根千さんぽ の設定
// supabaseUrl と supabaseKey が空のままなら、記録はこのスマホの中だけに保存します（今までの試作と同じ）。
// 入れると、メールのコードでログインした人の記録（コース・着いた時刻・メモ・感想）が Supabase にも保存され、
// 「みんなの感想」にほかの人の感想が並びます。
window.KOMICHI_CONFIG = {
  // Supabase の Project Settings → Data API（または API）にある Project URL。例: 'https://abcdefgh.supabase.co'
  supabaseUrl: 'https://xpviumwehfianysbxquv.supabase.co',
  // Project Settings → API Keys にある Publishable key（sb_publishable_ で始まる）。古い画面なら anon public key。
  // この鍵はアプリに入れて配ってよい種類です。secret key（sb_secret_…）や service_role key は絶対に入れないこと。
  supabaseKey: 'sb_publishable_5QrzwdPv-CrjedCHPszRmw_3zYOhgVb'
};
