import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/database.types'

/**
 * アプリ共通のSupabaseクライアント
 * Database型を付けることで、テーブル名・カラム名・insert/updateの
 * 型違いをコンパイル時に検出する（型定義は database.types.ts）
 */

export const supabase = createClient<Database>(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)
