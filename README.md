# 全国列車真館 · Japan Train Photo Map

大井川本線、はやぶさ、こまち、山手線を選び、小さな列車と沿線のイラストを楽しむ Phase 1B の体験検証用α版（v0.1.0-alpha）です。

## ローカルで遊ぶ

Node.js 22.12 以降（Node.js 24.23 で検証）を用意し、このフォルダで実行します。

```powershell
npm ci
npm run dev
```

[http://127.0.0.1:5173/](http://127.0.0.1:5173/) を開き、日本地図の左上にあるイラストか地図の列車名を選びます。PowerShell の実行ポリシーで `npm.ps1` が止まる場合は `npm.cmd` を使えます。

- 紹介カードは自動で切り替わり、カード下の矢印でも操作できます。地図は選んだ列車の地域へズームし、白くフェードして路線図に切り替わります。動きの軽減を指定した端末では、カードを手動で切り替え、路線画面の「走る」で出発できます。
- 季節ボタンは地図の色を切り替えます。風景は走行位置に連動する生成イラストです。
- 地図の照準ボタンは列車への追従と全体表示を切り替えます。大井川本線は全20駅、山手線は全30駅を「駅から旅する」に表示します。新幹線の駅ボタンは鑑賞ルート上の立ち寄り地点です。
- 山手線は東京を出発して外回りで周回を続けます。実際に乗車するときは画面下の公式案内を参照してください。

## ビルドとテスト

```powershell
npm run build
npx playwright install chromium
npm test
```

インストール済み Chrome を利用する場合は `$env:TRAIN_MAP_BROWSER = "chrome"` を指定できます。テストは `dist/` のプレビューを起動します。4173 が使用中の場合は `$env:TRAIN_MAP_TEST_PORT = "4175"` のように別のポートを指定できます。手動でビルド済み画面を見る場合は `npm run preview` を実行します。

## GitHub Pages 更新

公開用リポジトリの Settings → Pages で、公開元に **GitHub Actions** を設定します。`main` へのプッシュで型チェック・ビルド・ブラウザテストが走り、通過した `dist/` を公開します。Actions タブから手動でも実行できます。次のバージョンを切る場合は `package.json` とロックファイルのバージョンをそろえ、公開を確認したコミットにタグを付けます。

## 開発資料

- [Phase 1B 実装と技術判断](docs/phase-1b.md)
- [技術・体験検証レポートと描画方式の選定](docs/phase-1a.md)
- [データソースとライセンス](docs/sources.md)
- [初期データ設計と追加方法](docs/data-design.md)
- [テスト結果](docs/test-results.md)
- [PC画面](docs/captures/desktop.png) · [スマートフォン画面](docs/captures/mobile.png)
- [Phase 1B 以降の実装計画](docs/next-phases.md)
