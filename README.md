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
npm run build
npm run start
```

開発時（ホットリロード）:

```bash
npm run dev
```

- UI: [http://127.0.0.1:43291](http://127.0.0.1:43291)
- API: [http://127.0.0.1:43291/api/board](http://127.0.0.1:43291/api/board)

接続できないときは Cursor の **Ports** で `43291` が Forwarded か確認し、一度外して付け直してください。

### 動作確認（スモーク）

サーバー起動中に:

```bash
npm run smoke
```

### 手動で試す手順

1. ボードを開く
2. カードをドラッグして列を移動（API に自動保存）
3. カードをクリックしてタイトル／期日を変更して保存
4. **「自動整理 ON」**で保存・移動のたびに月曜→日曜へ自動並べ替え（設定はブラウザに保存）
5. **「今すぐ曜日順」**で手動の一括並べ替えも可能
6. 「サンプルに戻す」で初期データに復元
7. 期限切れカードが**赤**になっていることを確認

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
