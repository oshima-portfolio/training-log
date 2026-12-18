import { streamText, convertToModelMessages } from 'ai';
import { createGroq } from '@ai-sdk/groq'; // GoogleからGroqに変更
import { createClient } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/lib/database.types';
import { isGuestUser } from '@/lib/passwordReset';

// Groqの初期化
const groq = createGroq({
  apiKey: process.env.GROQ_API_KEY,
});

export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    // 認証チェック：未ログインは401、ゲスト（閲覧専用）は403
    const authHeader = req.headers.get('authorization') ?? '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    if (!token) {
      return new Response(JSON.stringify({ error: 'ログインが必要です' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    const { data: userData, error: authError } = await supabase.auth.getUser(token);
    if (authError || !userData.user) {
      return new Response(JSON.stringify({ error: 'ログインが必要です' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (isGuestUser(userData.user.app_metadata)) {
      return new Response(JSON.stringify({ error: 'ゲストはAIコーチングを利用できません' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const { messages } = await req.json();

    // 入力検証：メッセージ数と総量に上限を設ける
    if (!Array.isArray(messages) || messages.length === 0 || messages.length > 50) {
      return new Response(JSON.stringify({ error: 'メッセージが不正です' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (JSON.stringify(messages).length > 20000) {
      return new Response(JSON.stringify({ error: 'メッセージが長すぎます' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // RLS下でも本人の記録を読めるよう、ユーザーのJWT付きクライアントで取得する
    const userClient = createClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { global: { headers: { Authorization: `Bearer ${token}` } } }
    );

    let context = '最近のトレーニング記録はありません。';
    const { data: setsData, error: dbError } = await userClient
      .from('sets')
      .select('date, exercise, weight, reps, status')
      .order('date', { ascending: false })
      .limit(30);

    if (!dbError && setsData) {
      context = setsData.map(set => `${set.date} - ${set.exercise}: ${set.weight}kg x ${set.reps}回 (${set.status})`).join('\n');
    }

    const systemPrompt = `あなたは、プロのパーソナルトレーナーであり、親しみやすく、かつ専門的なAIコーチです。
ユーザーの最近のトレーニング記録を踏まえて、アドバイスや質問への回答を行ってください。

【ユーザーの最近のトレーニング記録】
${context}

これらを踏まえて、以下を意識して回答してください：
1. トレーニングの頑張りをポジティブに励ます。
2. フォームや重量アップのアドバイスを提供する。
3. 専門用語は分かりやすく解説する。
4. 回答は簡潔に、読みやすいフォーマット（マークダウン）を使用する。`;

    const result = await streamText({
      // モデルを Groq の高性能モデルに変更
      model: groq('llama-3.3-70b-versatile'),
      system: systemPrompt,
      messages: await convertToModelMessages(messages),
    });

    // streamText の戻り値をレスポンスとして返却
    return result.toUIMessageStreamResponse();
  } catch (error: unknown) { // anyからunknownに変更（デプロイエラー対策）
    // 内部エラーの詳細はサーバーログだけに残し、クライアントへは返さない
    console.error('Error generating AI response:', error);
    return new Response(
      JSON.stringify({ error: 'AI応答の生成に失敗しました。時間をおいて再度お試しください。' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}