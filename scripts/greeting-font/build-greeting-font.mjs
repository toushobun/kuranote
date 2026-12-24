// 用法：node scripts/greeting-font/build-greeting-font.mjs <ZCOOLKuaiLe-Regular.ttf>
// 需要 Python fonttools + brotli（pip install fonttools brotli）。
// 改了问候语文案后重新运行，更新 chars 文件与 woff2。
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { collectGreetingFontChars } from "./greetingFontChars.mjs";

const sourceFont = process.argv[2];
if (!sourceFont) {
  console.error("请传入站酷快乐体 TTF 路径");
  process.exit(1);
}

const charsFile = fileURLToPath(
  new URL("./greetingFontChars.txt", import.meta.url),
);
const outputFont = fileURLToPath(
  new URL("../../public/fonts/zcool-kuaile-greeting.woff2", import.meta.url),
);

writeFileSync(charsFile, collectGreetingFontChars());
execFileSync(
  "pyftsubset",
  [
    sourceFont,
    `--text-file=${charsFile}`,
    "--flavor=woff2",
    `--output-file=${outputFont}`,
  ],
  { stdio: "inherit" },
);
