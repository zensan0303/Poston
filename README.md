# ポストン ホームページ

ポストンの予定管理・試合結果確認・お問い合わせができるWebアプリケーションです。

## 主な機能

- 📅 **カレンダー機能**: 練習・試合の予定を時間単位で表示
- 🏆 **試合結果**: 過去の試合成績をモーダルで確認
- 📧 **お問い合わせ**: 新規参加希望者向けのフォーム
- 👤 **管理者機能**: 予定・試合結果の追加/編集
- 📎 **ファイル添付**: Excelファイルなどを予定に添付可能
- 🏢 **企業ロゴ**: トップページのお知らせの下にロゴを表示

### 予定の保存期間と自動削除

予定は開始日時から日本時間で暦上3か月が経過するとホーム、カレンダー、管理画面に表示されません。新規作成・編集時には自動削除用の `expiresAt` が設定されます。試合結果は削除対象ではありません。

Firestoreから実際に自動削除するには、以下の初期設定が必要です。**設定前は古い予定は非表示になるだけで、データベースには残ります。**

1. 必要な予定をバックアップしてください。削除されたデータは通常の操作では元に戻せません。
2. Google Cloud Consoleで対象FirebaseプロジェクトのFirestoreのTTLポリシーを開き、コレクショングループ `events`、タイムスタンプフィールド `expiresAt` のTTLポリシーを作成します。TTLの有効化には時間がかかる場合があります。
3. 管理画面の「予定管理」で「既存の予定に保存期限を設定」を実行し、完了を確認してください。既存の予定はこの操作を行うまで自動削除の対象になりません。管理者に予定の読み取り・更新権限が必要です。エラー時は再実行できます。

TTLによる削除は期限ぴったりには実行されず、遅れることがあります。またFirestoreの削除料金が発生する場合があります。Firebase Storageの添付ファイルやサブコレクションはTTLでは削除されません。公開画面の非表示はアクセス制御ではないため、直接アクセスの制限が必要な場合はFirestoreのセキュリティルールも別途設定してください。

### 企業ロゴの設定

ロゴを変更する場合は、画像を `public/logos/` に配置し、`components/LogoMarquee.tsx` の `companyLogos` に識別子・企業名・画像パス・リンク先を設定してください。例えば `{ id: 'company', name: '企業名', image: '/logos/company.png', url: 'https://example.com/' }` のように設定します。項目の追加・削除も可能です。お知らせが非表示または空の場合、ロゴはヘッダーの直下に表示されます。

### ロゴのクリック集計

FirebaseプロジェクトでGoogle Analyticsを有効にし、ウェブアプリの測定IDを `.env.local` の `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID` に設定してください。デプロイ先にも同じ環境変数を設定し、再ビルドが必要です。未設定または非対応のブラウザーでは集計されませんが、ロゴのリンクは使えます。

クリックは `logo_click` イベントとしてGoogle Analyticsに送信され、`logo_id` で企業を区別します（`kampo`、`japan_post`、`yucho`、`shinko`）。Google Analyticsの「管理」→「カスタム定義」でイベントスコープのカスタムディメンション `logo_id` を登録すると、探索レポートで企業別のイベント数を確認できます。標準レポートへの反映には時間がかかります。デバッグ時はDebugViewも利用できます。集計はGoogle Analyticsの制限や広告ブロッカー等の影響を受けるため、厳密なクリック数ではありません。

Google AnalyticsはCookie等を使用し、自動収集イベントも送信する場合があります。運用前にプライバシーポリシーや必要な同意取得を整備してください。

## 技術スタック

- **フロントエンド**: Next.js 15 (App Router), TypeScript, Tailwind CSS
- **バックエンド**: Firebase (Auth, Firestore, Storage)
- **カレンダー**: React Big Calendar
- **日付処理**: date-fns

## デザイン

- モバイルファースト設計
- 高齢者向けの大きなフォント・ボタン
- 水色と白を基調としたカラースキーム
- シンプルでわかりやすいUI

## セットアップ

### 1. 依存関係のインストール

\`\`\`bash
npm install
\`\`\`

### 2. Firebase設定

1. [Firebase Console](https://console.firebase.google.com/)でプロジェクトを作成
2. Authentication, Firestore Database, Storageを有効化
3. \`.env.local.example\`を\`.env.local\`にコピーして、Firebase設定を記入

\`\`\`bash
cp .env.local.example .env.local
\`\`\`

\`.env.local\`に以下の情報を記入:

\`\`\`
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key_here
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
\`\`\`

### 3. Firestore データベース構造

以下のコレクションを作成してください:

#### events (予定)
\`\`\`
{
  title: string,
  start: Timestamp,
  end: Timestamp,
  expiresAt: Timestamp, // 開始日時の3か月後。Firestore TTL用
  type: 'practice' | 'game' | 'meeting' | 'other',
  description?: string,
  location?: string,
  attachments?: Array<{
    id: string,
    name: string,
    url: string,
    type: string,
    size: number,
    uploadedAt: Timestamp
  }>,
  createdAt: Timestamp,
  updatedAt: Timestamp
}
\`\`\`

#### gameResults (試合結果)
\`\`\`
{
  date: Timestamp,
  opponent: string,
  ourScore: number,
  opponentScore: number,
  result: 'win' | 'lose' | 'draw',
  location?: string,
  notes?: string,
  createdAt: Timestamp,
  updatedAt: Timestamp
}
\`\`\`

#### contacts (お問い合わせ)
\`\`\`
{
  name: string,
  email: string,
  phone?: string,
  message: string,
  status: 'unread' | 'read' | 'replied',
  createdAt: Timestamp
}
\`\`\`

### 4. 管理者アカウントの作成

Firebase Consoleで管理者用のメールアドレスとパスワードを設定してください。

### 5. 開発サーバーの起動

\`\`\`bash
npm run dev
\`\`\`

ブラウザで [http://localhost:3000](http://localhost:3000) を開きます。

## ビルドとデプロイ

### 本番ビルド

\`\`\`bash
npm run build
npm start
\`\`\`

### Vercelへのデプロイ

1. GitHubにプッシュ
2. [Vercel](https://vercel.com)でインポート
3. 環境変数を設定
4. デプロイ

## プロジェクト構造

\`\`\`
.
├── app/                    # Next.js App Router
│   ├── admin/             # 管理者ページ
│   ├── calendar/          # カレンダーページ
│   ├── contact/           # お問い合わせページ
│   ├── results/           # 試合結果ページ
│   └── layout.tsx         # ルートレイアウト
├── components/            # Reactコンポーネント
│   ├── Calendar.tsx       # カレンダーコンポーネント
│   ├── EventModal.tsx     # イベント詳細モーダル
│   ├── GameResultModal.tsx # 試合結果モーダル
│   └── FileUpload.tsx     # ファイルアップロード
├── contexts/              # Reactコンテキスト
│   └── AuthContext.tsx    # 認証コンテキスト
├── lib/                   # ユーティリティ
│   └── firebase.ts        # Firebase設定
└── types/                 # TypeScript型定義
    └── index.ts
\`\`\`

## ライセンス

MIT

## お問い合わせ

プロジェクトに関する質問は、管理者までお問い合わせください。
