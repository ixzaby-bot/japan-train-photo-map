# データソース・ライセンス

| データ | 条件・扱い | 出典 |
| --- | --- | --- |
| 国土数値情報「鉄道」N02 2024 年度版 | 採用。CC BY 4.0。商用利用・改変・再配布可。出典、ライセンス、加工の明示が必要。2024年12月31日基準。全国 ZIP から対象路線を抽出し、線路接続、駅中点、座標丸めを行った | [国土交通省](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2024.html) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja) |
| 国土数値情報「河川」W05 | 静岡県版を候補として確認。配布表の使用許諾条件は非商用。将来の利用目的を踏まえて採用保留 | [国土交通省](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-W05.html) |
| OpenStreetMap | ODbL。商用利用や加工は可能。クレジット、配布する派生データベースの条件、利用先の API ポリシーを確認。今回の Overpass 照会では実装に使える対象データを取得できなかった | [OSM 著作権・ライセンス](https://www.openstreetmap.org/copyright) |
| 地理院タイル | データごとに申請要否と出典条件を確認する。公式一覧ではタイルのリアルタイム読み込みと加工・再配布で確認事項が異なる。採用保留 | [国土地理院タイル一覧](https://maps.gsi.go.jp/development/ichiran.html) |
| Natural Earth | 採用。公有。商用利用・改変・配布可。Admin 0 – Countries 1:50m v5.1.1 の GeoJSON から `ADM0_A3=JPN` のポリゴンを抽出し、経緯度を小数第4位に丸めた | [配布元](https://www.naturalearthdata.com/downloads/50m-cultural-vectors/50m-admin-0-countries-2/) · [利用条件](https://www.naturalearthdata.com/about/terms-of-use/) |
| 公式乗車案内 | 公式ページへのリンクと運行・地理の区別に使用。時刻表や画像の転載なし | [大井川鐵道 大井川本線](https://daitetsu.jp/ft_main) |
| 風景素材 | 4列車それぞれの試作用に生成した4場面を1枚に収録。外部写真の転載なし。画面内に「生成イラスト・仮素材」と表示 | `public/art/` の各 `*-postcards.jpg` · [OpenAI利用規約（コンテンツの所有権）](https://openai.com/policies/terms-of-use/#content) |
| 地図装飾・車両イラスト | 本試作用の SVG。山、川、茶畑、建物と植生は模式表現 | `src/terrain.ts` · `src/map.ts` |

アプリの実行に地図 API キー、外部タイル、外部画像サービスは不要。実写を追加する段階では、採用する写真ごとに撮影者、出典 URL、ライセンス、改変・商用条件を確認する。
