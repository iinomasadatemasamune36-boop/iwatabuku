# Harbor（フロント + バック同時）

Trello風カンバンです。**1つの `next dev` でフロントエンドとバックエンド API が同時に起動**します。

## 構成

| 層 | 置き場 | 役割 |
| --- | --- | --- |
| フロントエンド | `src/components/`, `src/app/page.tsx` | UI・ドラッグ＆ドロップ |
| バックエンド | `src/app/api/board/`, `src/server/` | REST API・メモリ上のボード保存 |
| 共有 | `src/shared/` | 型・期日ヘルパー・ID |

```
ブラウザ (FE)
   │  fetch /api/board
   ▼
Next.js Route Handlers (BE)
   │
   ▼
src/server/board-store.ts（プロセス内メモリ）
```

## 起動（FE + BE 同時）

```bash
npm install
npm run dev
```

- UI: [http://127.0.0.1:43127](http://127.0.0.1:43127)
- API: [http://127.0.0.1:43127/api/board](http://127.0.0.1:43127/api/board)

本番相当:

```bash
npm run build
npm run start
```

## API

| メソッド | パス | 内容 |
| --- | --- | --- |
| `GET` | `/api/board` | ボード取得 |
| `PUT` | `/api/board` | ボード保存 |
| `POST` | `/api/board?action=reset` | サンプルに戻す |

## 補足

- サーバー再起動でメモリ上のデータは初期化されます（課題用の簡易バックエンド）。
- 期日の**期限切れだけ赤**表示します。
- リスト幅はモバイルで `min(85vw, 292px)`、編集ダイアログは下から開くようにしています。
