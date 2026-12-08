import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

async function read(relativePath) {
  const source = await readFile(path.join(projectRoot, relativePath), "utf8");
  return source.replace(/\r\n/g, "\n");
}

function fail(messages) {
  console.error("教材数の検査に失敗しました:\n" + messages.map((message) => `- ${message}`).join("\n"));
  process.exit(1);
}

const lessonsSource = await read("src/data/lessons.ts");
const sections = [...lessonsSource.matchAll(/section:\s*"([^"]+)"/g)].map((match) => match[1]);
const total = sections.length;
const counts = new Map();
for (const section of sections) {
  counts.set(section, (counts.get(section) ?? 0) + 1);
}

if (total === 0) fail(["src/data/lessons.ts からテーマを抽出できませんでした。"]);

const failures = [];

// README の学習マップ表（カテゴリ / テーマ数）を実データと照合する。
const readme = await read("README.md");
const mapSection = readme.match(/## 学習マップ\n([\s\S]*?)\n## /);
if (!mapSection) {
  failures.push("README.md に「## 学習マップ」節が見つかりません。");
} else {
  const rows = [...mapSection[1].matchAll(/^\|\s*([^|]+?)\s*\|\s*(\d+)\s*\|/gm)].map((match) => ({
    section: match[1],
    count: Number(match[2]),
  }));
  if (rows.length === 0) failures.push("README.md の学習マップ表からカテゴリ別件数を抽出できませんでした。");
  for (const row of rows) {
    const actual = counts.get(row.section);
    if (actual === undefined) {
      failures.push(`README.md の学習マップに実データへ存在しないカテゴリ「${row.section}」があります。`);
    } else if (row.count !== actual) {
      failures.push(`README.md の「${row.section}」は ${row.count} テーマですが、lessons.ts は ${actual} テーマです。`);
    }
  }
  for (const section of counts.keys()) {
    if (!rows.some((row) => row.section === section)) {
      failures.push(`README.md の学習マップに「${section}」の行がありません。`);
    }
  }
}

// README と LEARNING_PATH の本文中にある合計テーマ数を照合する。
const totalReferences = [...readme.matchAll(/(\d+)\s*テーマ/g)].map((match) => Number(match[1]));
if (totalReferences.length === 0) {
  failures.push("README.md に合計テーマ数の記載が見つかりません。");
}
for (const reference of totalReferences) {
  if (reference !== total) {
    failures.push(`README.md に ${reference} テーマという記載がありますが、lessons.ts は ${total} テーマです。`);
  }
}

const learningPath = await read("LEARNING_PATH.md");
const learningPathTotal = learningPath.match(/確認する(\d+)テーマ/);
if (!learningPathTotal) {
  failures.push("LEARNING_PATH.md に「確認する<N>テーマ」の記載が見つかりません。");
} else if (Number(learningPathTotal[1]) !== total) {
  failures.push(
    `LEARNING_PATH.md は ${learningPathTotal[1]} テーマですが、lessons.ts は ${total} テーマです。`
  );
}

if (failures.length) fail([...new Set(failures)]);

console.log(
  `教材数は一致しています: ${total} テーマ / ${counts.size} カテゴリ（${[...counts].map(([section, count]) => `${section} ${count}`).join(", ")}）`
);
