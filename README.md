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

- UI: [http://127.0.0.1:43317](http://127.0.0.1:43317)
- API: [http://127.0.0.1:43317/api/board](http://127.0.0.1:43317/api/board)

接続できないときは Cursor の **Ports** で `43317` が Forwarded か確認し、一度外して付け直してください。

### 動作確認（スモーク）

サーバー起動中に:

```bash
npm run smoke
```

### 手動で試す手順

1. ボードを開く
2. カードをドラッグして列を移動（API に自動保存）
3. カードをクリックしてタイトル／期日を変更して保存
4. 不要なカードは編集ダイアログの **「物理削除」** で完全削除（確認あり・復元不可）
5. **「自動整理 ON」**で保存・移動のたびに月曜→日曜へ自動並べ替え（設定はブラウザに保存）
6. **「今すぐ曜日順」**で手動の一括並べ替えも可能
7. 「サンプルに戻す」で初期データに復元
8. 期限切れカードが**赤**になっていることを確認

## API

| メソッド | パス | 内容 |
| --- | --- | --- |
| `GET` | `/api/board` | ボード取得 |
| `PUT` | `/api/board` | ボード保存（zod 検証・レート制限あり） |
| `POST` | `/api/board?action=reset` | サンプルに戻す |
| `GET` | `/api/health` | 死活監視 |

## 非機能要件（実装済み）

| 観点 | 内容 |
| --- | --- |
| 入力検証 | `zod` でボード全体を検証。タイトル／説明の長さ上限あり |
| セキュリティヘッダー | `X-Frame-Options`, `nosniff`, CSP, Referrer-Policy など（middleware） |
| レート制限 | 変更系 API はクライアントあたり約 90 回/分 |
| 可観測性 | JSON 構造化ログ + `X-Request-Id` |
| 信頼性 | 保存失敗時は直前の確定状態へロールバック、API 5xx は短い再試行 |
| エラー境界 | `error.tsx` / `global-error.tsx`、読み込み `loading.tsx` |
| アクセシビリティ | `lang=ja`、スキップリンク、aria-live、リスト見出し、reduced-motion |
| 運用 | `/api/health`、`npm run smoke`（ヘッダー／検証／削除含む） |

## 補足

- サーバー再起動でメモリ上のデータは初期化されます（課題用の簡易バックエンド）。
- 不要タスクはアーカイブではなく**物理削除**します（リスト参照とカード本体の両方を除去）。
- 期日の**期限切れだけ赤**表示します。
- リスト幅はモバイルで `min(85vw, 292px)`、編集ダイアログは下から開くようにしています。
- 認証・永続 DB・本格 APM はスコープ外です（必要になったら追加）。

## 公開

Cursor Publish（public）で恒久公開できます。
