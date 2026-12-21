import { readFileSync, readdirSync } from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

/**
 * 明色クラス互換レイヤー撤去の回帰テスト（次期候補2、2026-12-21）。
 *
 * globals.css の読み替えを消したため、明色ユーティリティが
 * 画面に残ると白地・白文字の事故が再発する。src 配下の
 * コンポーネントに明色クラスが無いことと、読み替え定義が
 * globals.css に戻っていないことを固定する。
 */
const LIGHT_CLASS_PATTERN =
  /\b(?:bg-white|bg-gray-\d+|text-gray-\d+|border-gray-\d+|divide-gray-\d+|bg-blue-50|bg-red-50|bg-green-50|text-blue-600|text-indigo-\d+|text-red-900|text-green-900|hover:bg-(?:gray|blue|red|indigo)-\d+)\b/;

function collectSourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) return collectSourceFiles(fullPath);
    if (/\.(tsx|ts)$/.test(entry.name) && !entry.name.includes(".test.")) {
      return [fullPath];
    }
    return [];
  });
}

describe("ダークテーマ（互換レイヤー撤去）", () => {
  it("src配下のコンポーネントに明色ユーティリティが残っていない", () => {
    const offenders = collectSourceFiles(
      path.resolve(process.cwd(), "src")
    ).filter((file) =>
      LIGHT_CLASS_PATTERN.test(readFileSync(file, "utf-8"))
    );
    expect(offenders).toEqual([]);
  });

  it("globals.cssに明色クラスの読み替え定義が無い", () => {
    const globals = readFileSync(
      path.resolve(process.cwd(), "src/app/globals.css"),
      "utf-8"
    );
    expect(globals).not.toMatch(/^\.bg-white\s*\{/m);
    expect(globals).not.toMatch(/^\.text-gray-\d+\s*[,{]/m);
    // 入力欄の面・文字色固定は白地事故防止のため残す
    expect(globals).toContain("color-scheme: dark");
  });
});
