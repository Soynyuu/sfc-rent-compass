# SFC Rent Compass — 慶應SFC周辺 一人暮らし家賃相場ビジュアライザー

慶應義塾大学 湘南藤沢キャンパス（SFC）周辺で一人暮らしを検討する方向けの、インタラクティブ家賃相場ビジュアライゼーションツールです。

- **公開URL**: https://sfc.soynyuu.com
- **ホスティング**: Cloudflare Workers (Static Assets) + GitHub Actions CI/CD

## 主な機能

- **インタラクティブ家賃マップ（Leaflet）**
  - SFCを中心に周辺12エリア（遠藤・湘南ライフタウン・秋葉台・湘南台・六会日大前・長後・善行・辻堂・藤沢・茅ヶ崎・いずみ野・立場）の家賃相場をヒートマップカラーで可視化
  - **自転車通学圏内リング**：許容する自転車時間（5〜35分）や「電動アシスト自転車」のON/OFFに応じて、地図上の圏内リングがリアルタイムに変化
- **リアルタイム条件シミュレーター**
  - 通学スタイル（自転車圏内 / バス1本 / 電車通学OK / すべて）
  - 間取り（1R / 1K / 1DK・1LDK）、築年数、駅徒歩
  - こだわり設備（バス・トイレ別、2口コンロ・システムキッチン、独立洗面台、室内洗濯機置場、オートロック/2階以上、宅配ボックス、ネット無料）
  - **交通費込み「実質月額」モード**：SFC通学で意外と見落としがちなバス・電車定期代を加味した実質負担額で比較可能
  - SFC生タイプ別プリセット（コスパ最強自転車派 / SFC王道バランス / 自炊＆設備こだわり派 / 湘南＆都心アクセス重視）
- **トレードオフ分析（Recharts）**
  - 「通学時間 × 月額コスト」散布図（予算上限・通学上限の基準線付き）
  - 「家賃 ＋ 通学定期代」の積み上げ棒グラフ
- **エリア横並び比較 ＆ 条件コスト内訳**
  - 気になるエリアを最大3つまでピン留めして家賃・定期代・実質月額・初期費用目安・坂道レベル・生活スコアを比較
  - 各設備条件を外した場合の年間節約額をひと目で確認

## 起動方法

```bash
npm install
npm run dev
```

ビルド / デプロイ：

```bash
npm run build
npm run deploy # Cloudflare Workers (sfc.soynyuu.com) へデプロイ
```

## CI/CD (GitHub Actions)

`.github/workflows/ci-cd.yml` により以下が自動実行されます：
- **PR / Push時**: `npm run lint` および `npm run build`
- **`main` ブランチへのPush時**: Cloudflare Workers (`sfc.soynyuu.com`) へ自動デプロイ

自動デプロイを有効にするには、GitHubリポジトリの Secrets に以下を設定してください：
- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_API_TOKEN`（Workers Scripts: Edit 権限を持つAPIトークン）

## 技術スタック

- React 19 + TypeScript + Vite
- Tailwind CSS v4
- Leaflet（インタラクティブマップ）
- Recharts（散布図・積み上げ棒グラフ）
- Lucide React（アイコン）
