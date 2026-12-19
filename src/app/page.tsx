'use client'
import { useTopPageData } from './hooks/useTopPageData'
import { TopMenu } from './components/TopMenu'
import { PartDaysAgoTable } from './components/PartDaysAgoTable'
import { TodaySetsTable } from './components/TodaySetsTable'
import { PageSkeleton } from '@/components/Skeleton'

/**
 * トップページ（メニュー、トレーニング頻度、今日の記録）。
 *
 * このファイルは画面全体の組み立てだけを持つ。
 * データ取得は useTopPageData（./hooks/useTopPageData.ts）、
 * メニューと各テーブルの表示は ./components/ 配下の各コンポーネントに
 * 分離してある。取得や計算の挙動を変えるときはフックを、見た目を
 * 変えるときは対象のコンポーネントを読むこと。
 */
export default function Home() {
  const { partDaysAgo, todaySets, isLoading } = useTopPageData()

  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-night p-6 space-y-8">
      <h1 className="text-2xl font-bold text-foreground">🏋️ トレーニング記録</h1>

      <TopMenu />

      {isLoading ? (
        <PageSkeleton />
      ) : (
        <>
          <PartDaysAgoTable partDaysAgo={partDaysAgo} />

          <TodaySetsTable todaySets={todaySets} />
        </>
      )}
    </main>
  )
}
