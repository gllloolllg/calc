# calc

iPhoneで演じる記念日マジック。電卓で日付を当てたあと、実際のホーム画面に戻り、別のカレンダーで同じ日の予定を見せます。端末の純正カレンダーには書き込みません。

| 画面 | パス | 主な実装 |
| --- | --- | --- |
| 電卓 | `/` | public/calc.js |
| カレンダー | `/calendar` | public/cal.js |
| 予定名・再試行 | 両画面 | public/shared.js |
| 表示 | 両画面 | app/globals.css、app/screen.tsx |
| 保存・解析 | `/records`、`/listen` | worker/api.ts、worker/voice.ts |

[演技と動作仕様](docs/SPEC.md) · [Codexの作業手順](AGENTS.md) · [移行後の課題](docs/NEXT.md)

## ローカルで試す

Node.js 22.13以上と npm を用意します。Node.js 24 でビルド確認済みです。

```sh
npm ci
npm test
npm run build
```

初回だけローカルの空の D1 にテーブルを作ります。開発中のデータは .wrangler/state に残ります。

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_modern_annihilus.sql
npm start
```

起動ログのローカルURLで電卓を開き、録音せずに `20000503 + 23 + 34 − 8 =` を入力します。表示が 20,000,503 に戻ったら、同じサーバーの /calendar で今年の5月3日を確認します。2026年なら「26回目の記念日」です。変更後はビルドして再起動します。開発用には npm run dev も使えます。

## 音声とプライバシー

音声は任意です。マイクが使える localhost または HTTPS で試します。電卓右上からマイクを許可し、テスト用の Gemini API キーを入力できます。キーは sessionStorage に入り、音声と一緒に /listen に送られます。サーバーの GEMINI_API_KEY があればそちらを優先します。モデルは GEMINI_MODEL で指定できます。

録音・外部送信は参加者の了承を得て、利用中のAPIのデータ条件に従ってください。テストでは架空の名前を使います。音声は Gemini に送信し、D1には日付、呼び名、種類等を保存します。音声そのものはD1に保存しません。

## 配備の境界

2026年12月27日版のソース 208ce0c を基にした開発用コピーです。元のサイト識別子をローカル用の仮値に置き換えました。旧版の説明書は [STARTER.md](docs/STARTER.md) にあります。GitHubへのコミットで稼働中のサイトは変わりません。実演データ、キー、認証設定は移していません。

**外部に出す前に認証が必要です。** 現状は元のホストの本人限定アクセスに依存しており、Worker自体に利用者ごとのアクセス制御はありません。新しい環境は画面と全APIを本人限定にし、専用D1を用意してください。
