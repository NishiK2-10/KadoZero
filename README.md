# KadoZero

KadoZero は，送信前に強い表現を自動でやわらげるチャットアプリです．

ユーザー登録，ログイン，友達追加，DM，グループチャットに対応しています．メッセージ送信時には Gemini API をサーバー側から呼び出し，攻撃的な表現や責め口調が含まれる場合だけ，意味を保ったまま少し穏やかな表現に変換します．

## 主な機能

- ユーザーID，表示名，パスワードによる登録とログイン
- ユーザーIDを使った友達追加
- 友達追加時のDMルーム自動作成
- 友達を2人以上選択して作るグループチャット
- 2秒ごとのポーリングによるメッセージ更新
- 入力中メッセージのローカル保存
- Gemini API による送信前の自動言い換え
- AI で調整されたメッセージへの「AI調整済み」表示

## 技術構成

| 領域 | 使用技術 |
| --- | --- |
| フレームワーク | Next.js 16.2.3，App Router |
| 言語 | TypeScript |
| UI | React 19，Tailwind CSS v4，shadcn/ui，Base UI |
| 状態管理 | Zustand，persist middleware |
| データ保存 | Upstash Redis |
| AI | Google Gemini API |
| アイコン | lucide-react |

## アーキテクチャ

このアプリは，Next.js の App Router と Route Handlers を使ったフルスタック構成です．

ブラウザ側は画面表示，ログイン状態，入力中の下書き管理を担当します．サーバー側の Route Handlers は，認証，友達関係，ルーム，メッセージ，AI変換を扱います．Gemini API キーと Upstash Redis の接続情報はサーバー側だけで利用し，クライアントには露出しません．

## セットアップ

### 必要なもの

- Node.js 20 以上
- npm
- Upstash Redis の REST URL と REST Token
- Google Gemini API Key

### 環境変数

`.env.local` を作成し，以下を設定します．

```env
UPSTASH_REDIS_REST_URL=your_upstash_redis_rest_url
UPSTASH_REDIS_REST_TOKEN=your_upstash_redis_rest_token
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.0-flash
```

`GEMINI_MODEL` は省略可能です．未指定の場合は `gemini-2.0-flash` が使われます．

### 起動

```bash
npm install
npm run dev
```

起動後，ブラウザで以下にアクセスします．

```text
http://localhost:3000
```

同じネットワーク内の端末からアクセスしたい場合は，Next.js のホスト指定を使って起動します．

```bash
npm run dev -- -H 0.0.0.0
```

macOS でIPアドレスを確認する場合は，以下を実行します．

```bash
ipconfig getifaddr en0
```

## スクリプト

| コマンド | 内容 |
| --- | --- |
| `npm run dev` | 開発サーバーを起動します |
| `npm run build` | 本番ビルドを作成します |
| `npm run start` | 本番ビルドを起動します |
| `npm run lint` | ESLint を実行します |

## ディレクトリ構成

```text
KadoZero/
├── app/
│   ├── page.tsx                       # ホーム画面
│   ├── chat/[id]/page.tsx             # チャット画面
│   ├── onboarding/page.tsx            # オンボーディング画面
│   └── api/
│       ├── analyze/route.ts           # Gemini API による文章変換と分析
│       ├── auth/login/route.ts        # ログイン
│       ├── auth/register/route.ts     # 新規登録
│       ├── friends/route.ts           # 友達一覧と友達追加
│       ├── groups/route.ts            # グループ作成
│       ├── rooms/route.ts             # ルーム一覧
│       ├── rooms/[id]/route.ts        # ルーム削除
│       ├── rooms/[id]/messages/route.ts # メッセージ取得と送信
│       └── users/me/route.ts          # 自分のユーザー情報
├── components/                        # 画面コンポーネント
├── components/ui/                     # shadcn/ui ベースの共通UI
├── lib/
│   ├── hash.ts                        # パスワードハッシュ
│   ├── server-store.ts                # Upstash Redis を使ったサーバー側ストア
│   ├── store.ts                       # Zustand ストア
│   ├── tone.ts                        # 会話温度計算
│   ├── types.ts                       # 型定義
│   └── utils.ts                       # 共通ユーティリティ
└── public/                            # 静的ファイル
```

## API

| メソッド | パス | 内容 |
| --- | --- | --- |
| `POST` | `/api/auth/register` | ユーザー登録 |
| `POST` | `/api/auth/login` | ログイン |
| `GET` | `/api/users/me` | 自分のユーザー情報取得 |
| `GET` | `/api/friends` | 友達一覧取得 |
| `POST` | `/api/friends` | 友達追加とDMルーム作成 |
| `POST` | `/api/groups` | グループルーム作成 |
| `GET` | `/api/rooms` | 参加中ルーム一覧取得 |
| `DELETE` | `/api/rooms/[id]` | ルーム削除 |
| `GET` | `/api/rooms/[id]/messages` | メッセージ一覧取得 |
| `POST` | `/api/rooms/[id]/messages` | メッセージ送信 |
| `POST` | `/api/analyze` | Gemini API による文章変換と分析 |

`/api/rooms`，`/api/friends`，`/api/groups`，`/api/users/me`，`/api/rooms/[id]` 配下のAPIでは，`x-user-id` ヘッダーでログイン中ユーザーを識別します．

## AI 機能

送信時に `/api/analyze` の `soften` モードを呼び出します．入力された文章がすでに中立的な場合はそのまま送信し，攻撃的な表現や責め口調がある場合だけ，意味，矛先，語調を保ったまま変換します．

現在の実装では，以下のモードも Route Handler 側に用意されています．

| モード | 内容 |
| --- | --- |
| `soften` | 送信前メッセージを必要に応じてやわらげます |
| `analyze_draft` | 下書き分析用の互換モードです |
| `reframe_received` | 受信メッセージの受け取り直しを生成します |
| `analyze_conversation` | 会話全体の修復提案を生成します |

チャット画面で実際に使われている中心機能は `soften` です．

## データ保存

サーバー側データは Upstash Redis に保存します．主な保存対象は以下です．

- ユーザー情報
- ログインIDとユーザーIDの対応
- 友達関係
- ルーム一覧
- ルームごとのメッセージ一覧

ブラウザ側では Zustand の persist middleware を使い，ログイン状態と下書きなどを `localStorage` に保存します．

## 注意点

- パスワードは `loginId` と固定saltを組み合わせた SHA-256 ハッシュで保存しています．学習用，MVP用の実装であり，本番運用ではより強いハッシュ方式とセッション管理が必要です．
- クライアントは `x-user-id` ヘッダーでユーザーを識別しています．本番運用では署名付きセッションや認証プロバイダーへの置き換えが必要です．
- Gemini API キーが未設定の場合，チャット自体は開けますが，AI変換は失敗します．
