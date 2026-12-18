import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * AIチャットAPI（/api/chat）の回帰テスト
 *
 * 何を固定するか:
 * - 未ログイン（トークン無し・無効）は401、ゲストは403
 * - メッセージ数・総量の入力上限（50件／20,000字）は400
 * - 記録取得は使う列だけ（select('*') に戻さない）
 * - 500応答で内部エラーの詳細をクライアントへ返さない
 */

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  select: vi.fn(),
  streamText: vi.fn(),
  convertToModelMessages: vi.fn(),
}))

vi.mock('@/lib/supabase', () => ({
  supabase: { auth: { getUser: mocks.getUser } },
}))

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    from: () => ({
      select: mocks.select,
    }),
  }),
}))

vi.mock('@ai-sdk/groq', () => ({
  createGroq: () => (model: string) => model,
}))

vi.mock('ai', () => ({
  streamText: mocks.streamText,
  convertToModelMessages: mocks.convertToModelMessages,
}))

import { POST } from './route'

const validMessages = [{ role: 'user', parts: [{ type: 'text', text: 'こんにちは' }] }]

function makeRequest(body: unknown, token?: string) {
  return new Request('http://localhost/api/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  })
}

function mockUser(role?: string) {
  mocks.getUser.mockResolvedValue({
    data: { user: { id: 'user-1', app_metadata: role ? { role } : {} } },
    error: null,
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co'
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon-key'
  mocks.select.mockReturnValue({
    order: () => ({
      limit: () =>
        Promise.resolve({
          data: [
            {
              date: '2026-12-17',
              exercise: 'ワンハンドロウ',
              weight: 22.5,
              reps: 8,
              status: 'メイン',
            },
          ],
          error: null,
        }),
    }),
  })
  mocks.convertToModelMessages.mockResolvedValue([])
  mocks.streamText.mockResolvedValue({
    toUIMessageStreamResponse: () => new Response('stream', { status: 200 }),
  })
})

describe('POST /api/chat 認証・ゲスト遮断', () => {
  it('トークンが無ければ401', async () => {
    const res = await POST(makeRequest({ messages: validMessages }))
    expect(res.status).toBe(401)
    expect(mocks.getUser).not.toHaveBeenCalled()
  })

  it('トークンが無効なら401', async () => {
    mocks.getUser.mockResolvedValue({
      data: { user: null },
      error: new Error('invalid token'),
    })
    const res = await POST(makeRequest({ messages: validMessages }, 'bad-token'))
    expect(res.status).toBe(401)
  })

  it('ゲストは403で、記録取得もAI呼び出しもしない', async () => {
    mockUser('guest')
    const res = await POST(makeRequest({ messages: validMessages }, 'guest-token'))
    expect(res.status).toBe(403)
    expect(mocks.select).not.toHaveBeenCalled()
    expect(mocks.streamText).not.toHaveBeenCalled()
  })
})

describe('POST /api/chat 入力制限', () => {
  beforeEach(() => mockUser())

  it('メッセージが空・配列でなければ400', async () => {
    expect((await POST(makeRequest({ messages: [] }, 'token'))).status).toBe(400)
    expect((await POST(makeRequest({}, 'token'))).status).toBe(400)
  })

  it('メッセージが50件を超えたら400', async () => {
    const messages = Array.from({ length: 51 }, () => validMessages[0])
    const res = await POST(makeRequest({ messages }, 'token'))
    expect(res.status).toBe(400)
  })

  it('総量が20,000字を超えたら400', async () => {
    const messages = [{ role: 'user', parts: [{ type: 'text', text: 'あ'.repeat(20001) }] }]
    const res = await POST(makeRequest({ messages }, 'token'))
    expect(res.status).toBe(400)
  })
})

describe('POST /api/chat 正常系とエラー応答', () => {
  beforeEach(() => mockUser())

  it('記録は使う列だけ取得し、ストリーム応答を返す', async () => {
    const res = await POST(makeRequest({ messages: validMessages }, 'token'))
    expect(res.status).toBe(200)
    expect(mocks.select).toHaveBeenCalledWith('date, exercise, weight, reps, status')
    expect(mocks.streamText).toHaveBeenCalledOnce()
  })

  it('内部エラー時は500で汎用メッセージだけを返す', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    mocks.streamText.mockRejectedValue(new Error('internal-secret-detail'))
    const res = await POST(makeRequest({ messages: validMessages }, 'token'))
    expect(res.status).toBe(500)
    const body = await res.json()
    expect(body.error).toContain('AI応答の生成に失敗しました')
    expect(JSON.stringify(body)).not.toContain('internal-secret-detail')
    consoleSpy.mockRestore()
  })
})
