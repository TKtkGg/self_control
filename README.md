# Self Control

曜日ごとに繰り返す予定を管理し、予定の開始時刻を知らせるWebアプリです。

## 画面イメージ

<table>
  <tr>
    <td align="center"><img src="docs/images/title-screen.png" alt="タイトル画面" width="100%" /></td>
    <td align="center"><img src="docs/images/home-screen.png" alt="ホーム画面" width="100%" /></td>
    <td align="center"><img src="docs/images/schedule-screen.png" alt="スケジュール画面" width="100%" /></td>
  </tr>
  <tr>
    <td align="center">タイトル画面</td>
    <td align="center">ホーム画面</td>
    <td align="center">スケジュール画面</td>
  </tr>
</table>

## 概要

週ごとに決まった時間割や予定を、日付を指定せず曜日単位でまとめて管理できます。他のユーザーが公開しているプロフィールやスケジュールを閲覧し、いいねを付けることもできます。

要件資料では、高校生・大学生など、勉強や学校、アルバイトなどの予定を曜日ごとに管理したい人を主な利用者として想定しています。

## 主な機能

- アカウント登録、ログイン、ログアウト
- 月曜日から日曜日までのスケジュールタイトル管理
- 曜日ごとの予定の追加・編集・削除と、時間帯の重複チェック
- ホーム画面で今日の予定と24時間タイムラインを表示
- 予定の開始時刻に画面内通知を表示し、設定とブラウザーの許可に応じてブラウザー通知を送信
- プロフィール（名前、自己紹介、アイコン）の編集
- プロフィールとスケジュールの公開設定、ブラウザー通知設定
- 公開ユーザーの検索・ページング、プロフィールとスケジュールの閲覧、いいね

アラームは、ログインしてアプリを開いている間に動作します。ブラウザーを閉じている間に通知するプッシュ通知や、アラーム音は現在の実装には含まれていません。

## 技術構成

| 領域 | 技術 |
| --- | --- |
| フロントエンド | Next.js 16.3.0、React 19.2.8、TypeScript、CSS Modules、Tailwind CSS 4 |
| バックエンド | Java 21、Spring Boot 4.1.0、Maven |
| データベース | PostgreSQL（ローカルはPostgreSQL 16、公開環境はNeon） |
| セッション・ログイン制限 | Redis（ローカルはRedis 8、公開環境はRender Key Value） |
| マイグレーション | Flyway |
| ホスティング | Vercel（フロントエンド）、Render（バックエンド） |

## システム構成

ブラウザー上のNext.jsアプリがSpring BootのREST APIを呼び出します。認証にはCookieベースのセッションを使用し、更新系リクエストではCSRFトークンを送信します。Spring BootはPostgreSQLにアプリデータを保存し、Redisにはセッションとログイン試行制限の状態を保存します。

### バックエンドのセキュリティとデータ整合性

- Spring Securityによるセッション認証、CSRF対策、ログイン後のセッションID更新、ログアウト時のセッション無効化
- サービス層での所有者確認と公開設定確認
- BCryptによるパスワードハッシュ化、メールアドレスの正規化、登録パスワードの形式検証
- IPアドレスとアカウント識別子を使ったログイン試行制限。状態はRedisで共有し、Luaスクリプトで更新
- `ProblemDetail`を使った共通エラーレスポンス。予期しないサーバーエラーでは内部の詳細を利用者へ返さない
- `@Version`による楽観ロックで、プロフィール・設定・予定などの同時更新を検出

認証・認可、CSRF、セッション、レート制限など、通常のCRUD処理以外のセキュリティ上の仕組みを段階的に学びながら実装しました。Redisを使ったセッションとログイン制限については、複数のバックエンドインスタンスから状態を共有する統合テストも用意しています。

### Flywayを選んだ理由

データベースの変更を番号付きSQLファイルとしてリポジトリに保存し、Flywayが各環境で順番に適用・記録する方式を採用しました。これにより、ローカル・テスト・本番環境で同じ変更履歴を再現できます。

Hibernateの`ddl-auto`は`validate`に設定しています。Hibernateにテーブル構造を自動変更させず、EntityとDBの不一致を検出する役割に限定することで、DB変更を明示的なマイグレーションとして管理しています。

## ディレクトリ構成

```text
.
├── docker-compose.yml                 # ローカルPostgreSQL・Redis
├── requirements.txt                   # 日本語の要件資料
├── frontend/
│   └── selfcontrol/
│       ├── src/app/                    # 画面とルーティング
│       ├── src/components/             # 共通レイアウト・画面部品
│       ├── src/lib/                    # APIクライアント・日付・時刻処理
│       ├── src/types/                  # フロントエンドの型
│       └── package.json
├── backend/
│   └── selfcontrol/
│       ├── src/main/java/.../controller/ # REST API
│       ├── src/main/java/.../service/    # アプリケーション処理
│       ├── src/main/java/.../entity/     # JPA Entity
│       ├── src/main/java/.../repository/ # DBアクセス
│       ├── src/main/java/.../dto/        # APIの入出力
│       ├── src/main/java/.../exception/  # 共通エラー処理
│       ├── src/main/resources/db/migration/ # Flyway SQL
│       ├── src/main/resources/redis/     # Redis Luaスクリプト
│       ├── src/test/java/                # テスト
│       ├── Dockerfile
│       └── pom.xml
└── LICENSE
```

## 必要な環境

- Node.js 20.9.0以上、npm
- Java 21
- Docker Desktop（ローカルPostgreSQL・Redis用）

Node.jsのバージョンはリポジトリ内で固定していません。フロントエンドのNext.js 16.3.0がNode.js 20.9.0以上を要求します。Mavenは同梱のMaven Wrapper（`mvnw`）を使用できます。

## ローカルでの起動

### 1. PostgreSQLとRedisを起動

リポジトリのルートで実行します。

```bash
docker compose up -d
```

Docker ComposeはPostgreSQLをホストの5434番ポート、Redisを6379番ポートで起動します。バックエンドのローカル設定はこのDBとRedisを使用します。

### 2. フロントエンドのAPI URLを設定

`frontend/selfcontrol/.env.local`を作成し、ローカルのバックエンドURLを設定します。

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:8080
```

この値はブラウザーからAPIへ接続するために公開されます。秘密情報は設定しないでください。

### 3. バックエンドを起動

別のターミナルで実行します。

```bash
cd backend/selfcontrol
./mvnw spring-boot:run
```

Flywayがマイグレーションを適用し、HibernateがEntityとDBの構造を検証します。

### 4. フロントエンドを起動

別のターミナルで実行します。

```bash
cd frontend/selfcontrol
npm ci
npm run dev
```

ブラウザーで[http://localhost:3000](http://localhost:3000)を開きます。

## テスト・ビルド

### フロントエンド

```bash
cd frontend/selfcontrol
npm run lint
npm run build
```

### バックエンド

バックエンドテストはPostgreSQLのテスト用DBとRedisを必要とします。テスト用DBはローカル設定で`self_control_test`を使用します。初回のみ、Docker ComposeのPostgreSQLが起動した状態で作成してください。

```bash
docker exec selfcontrol-db psql -U self_control_user -d postgres \
  -c "CREATE DATABASE self_control_test;"
```

`TEST_DB_PASSWORD`にローカルPostgreSQLのパスワードを設定してから、バックエンドディレクトリで実行します。

```bash
cd backend/selfcontrol
TEST_DB_PASSWORD='<ローカルPostgreSQLのパスワード>' ./mvnw test
```

Dockerイメージをローカルでビルドする場合は、バックエンドディレクトリで実行します。

```bash
cd backend/selfcontrol
docker build -t selfcontrol-backend .
```

## デプロイ

- **Vercel:** リポジトリを接続し、Root Directoryを`frontend/selfcontrol`に設定します。`NEXT_PUBLIC_API_URL`にはRenderのバックエンドURLを設定します。
- **Render:** Root Directoryを`backend/selfcontrol`、Languageを`Docker`、Dockerfile Pathを`Dockerfile`に設定します。Renderの環境変数に本番プロファイル、Neon接続情報、Render Key Value接続情報、Vercelのオリジンを設定します。
- **Neon:** PostgreSQLデータベースを提供します。アプリケーション起動時にFlywayがDBマイグレーションを適用します。
- **Render Key Value:** Redis互換ストレージを提供し、セッションとログイン制限の状態を保存します。

Vercelの環境変数を変更した場合は、新しいデプロイに反映させるため再デプロイしてください。デプロイ設定自体は各サービスのダッシュボードで管理しており、リポジトリにはVercelやRenderのデプロイマニフェストを置いていません。

## 今後改善したいこと

- アラーム時に音を鳴らす機能

## ライセンス
MIT License

## 関連リンク
- GitHub: [https://github.com/TKtkGg/](https://github.com/TKtkGg/)
- リポジトリ: [https://github.com/TKtkGg/self_control/](https://github.com/TKtkGg/self_control/)
- デプロイ: [https://self-control-seven.vercel.app/](https://self-control-seven.vercel.app/)
