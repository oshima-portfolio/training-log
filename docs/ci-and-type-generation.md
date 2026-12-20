# CI と型生成

## CI（GitHub Actions）

`.github/workflows/ci.yml` が、`main` への push と Pull Request のたびに
Node.js 20 で以下を順に実行します。どれか1つでも失敗すると CI は赤くなります。

```bash
npm ci
npm run lint
npm run typecheck
npm test
```

秘密情報（環境変数・トークン）は使いません。ビルドや Supabase への接続も行わないため、
fork からの Pull Request でもそのまま動きます。
本番デプロイは従来どおり Vercel が `main` への push を検知して行います（CI はデプロイしません）。

## Supabase の型生成

`src/lib/database.types.ts` は現在、実DBを確認して手書きした型定義です。
スキーマ（カラム追加・型変更・RPC追加など）を変更したら、生成コマンドで置き換えられます。

前提:

- Supabase CLI は devDependencies に含まれているため、追加インストールは不要です。
- 対象プロジェクトの ref と、Supabase のアクセストークンが必要です。
  どちらもリポジトリには書かず、実行時の環境変数で渡します。

```bash
SUPABASE_PROJECT_ID=<プロジェクトref> \
SUPABASE_ACCESS_TOKEN=<アクセストークン> \
npm run gen:types
```

実行すると `src/lib/database.types.ts` が生成結果で上書きされます。
生成後は必ず差分を確認し、`npm run typecheck` と `npm test` が通ることを確かめてから
コミットしてください（生成形式が手書き版と異なるため、利用側の調整が必要になる場合があります）。

CI では型生成を行いません。アクセストークンを CI に置かないための設計です。
