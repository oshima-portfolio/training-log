/**
 * Supabase（publicスキーマ）のテーブル・RPC関数の型定義
 *
 * supabase-js の createClient<Database> に渡すことで、
 * テーブル名・カラム名・insert/update の値の型違いを
 * コンパイル時に検出できるようにするための定義。
 *
 * 2026-12-16に実DBの information_schema / pg_proc から確認して手書きした。
 * スキーマを変更したら（カラム追加・型変更・RPC追加など）、
 * このファイルも合わせて更新すること。
 * 将来的には `supabase gen types typescript` の生成結果に置き換えてよい。
 *
 * 読み方：
 * - Row    … select で返ってくる行の形。null許容カラムは `| null`
 * - Insert … insert に渡す形。デフォルト値がある列とnull許容列は省略可能
 * - Update … update に渡す形。全列省略可能
 */

export type Database = {
  public: {
    Tables: {
      /** ドロップセットのルーチン（短時間用トレーニング） */
      dropset_routines: {
        Row: {
          id: number
          routine_name: string | null
          exercise: string | null
          weight: number | null
          reps: number | null
          note: string | null
          sequence_number: number | null
          consecutive_success: number | null
          threshold_reps: number | null
          consecutive_failure: number | null
          demotion_threshold: number | null
          /** 完了日（YYYY-MM-DD） */
          is_completed: string | null
          user_id: string
        }
        Insert: {
          id?: number
          routine_name?: string | null
          exercise?: string | null
          weight?: number | null
          reps?: number | null
          note?: string | null
          sequence_number?: number | null
          consecutive_success?: number | null
          threshold_reps?: number | null
          consecutive_failure?: number | null
          demotion_threshold?: number | null
          is_completed?: string | null
          user_id?: string
        }
        Update: {
          id?: number
          routine_name?: string | null
          exercise?: string | null
          weight?: number | null
          reps?: number | null
          note?: string | null
          sequence_number?: number | null
          consecutive_success?: number | null
          threshold_reps?: number | null
          consecutive_failure?: number | null
          demotion_threshold?: number | null
          is_completed?: string | null
          user_id?: string
        }
        Relationships: []
      }
      /** 種目マスタ */
      exercises: {
        Row: {
          id: string
          name: string
          category: string | null
          /** 表示順キー（マスタ画面で振り直す） */
          exercises_id: number | null
          is_active: boolean
          user_id: string
        }
        Insert: {
          id?: string
          name: string
          category?: string | null
          exercises_id?: number | null
          is_active?: boolean
          user_id?: string
        }
        Update: {
          id?: string
          name?: string
          category?: string | null
          exercises_id?: number | null
          is_active?: boolean
          user_id?: string
        }
        Relationships: []
      }
      /** トレーニングセットの記録 */
      sets: {
        Row: {
          id: string
          /** 記録日（YYYY-MM-DD） */
          date: string
          exercise: string
          status: string
          set_number: number | null
          weight: number
          reps: number
          note: string | null
          exercise_order: number | null
          /** 二重記録防止用の冪等キー（ドロップセット保存で使う） */
          client_request_id: string | null
          /** 記録時刻（HH:mm:ss、JST）。過去日付の後入れ・旧記録はnull */
          recorded_time: string | null
          user_id: string
        }
        Insert: {
          id?: string
          date?: string
          exercise: string
          status: string
          set_number?: number | null
          weight: number
          reps: number
          note?: string | null
          exercise_order?: number | null
          client_request_id?: string | null
          recorded_time?: string | null
          user_id?: string
        }
        Update: {
          id?: string
          date?: string
          exercise?: string
          status?: string
          set_number?: number | null
          weight?: number
          reps?: number
          note?: string | null
          exercise_order?: number | null
          client_request_id?: string | null
          recorded_time?: string | null
          user_id?: string
        }
        Relationships: []
      }
      /** ステータスマスタ（メイン／ウォームアップ等） */
      statuses: {
        Row: {
          id: string
          name: string
          /** 表示順キー */
          statuses_id: number | null
          user_id: string
        }
        Insert: {
          id?: string
          name: string
          statuses_id?: number | null
          user_id?: string
        }
        Update: {
          id?: string
          name?: string
          statuses_id?: number | null
          user_id?: string
        }
        Relationships: []
      }
      /** 体重記録 */
      weights: {
        Row: {
          id: string
          /** 記録日（YYYY-MM-DD） */
          date: string
          weight: number
          user_id: string
        }
        Insert: {
          id?: string
          date?: string
          weight: number
          user_id?: string
        }
        Update: {
          id?: string
          date?: string
          weight?: number
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      /** 種目の名前・カテゴリ・表示順を変更し、過去記録の種目名も追随させる */
      rename_exercise: {
        Args: {
          p_exercises_id: number
          p_new_exercises_id: number
          p_new_name: string
          p_new_category: string
        }
        Returns: undefined
      }
      /** ステータスの名前・表示順を変更し、過去記録のステータス名も追随させる */
      rename_status: {
        Args: {
          p_id: string
          p_new_statuses_id: number
          p_new_name: string
        }
        Returns: undefined
      }
      /** ドロップセットの記録保存とルーチン更新を1トランザクションで行う */
      save_dropset_set: {
        Args: {
          p_routine_id: number
          p_date: string
          p_exercise: string
          p_weight: number
          p_reps: number
          p_note: string
          p_next_weight: number
          p_next_consecutive_success: number
          p_next_consecutive_failure: number
          p_client_request_id: string | null
        }
        Returns: boolean
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
