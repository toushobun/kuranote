// For more info, see https://github.com/storybookjs/eslint-plugin-storybook#configuration-flat-config-format
import storybook from "eslint-plugin-storybook";

import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// MUI 9 已移除 Typography 的 system props，点路径 color 不生成任何颜色（#894）。
const typographyDotColorRestriction = {
  selector:
    "JSXOpeningElement[name.name='Typography'] > JSXAttribute[name.name='color'] Literal[value=/\\./]",
  message:
    'Typography 的 color 不支持点路径（如 "text.secondary"），请改用 "textSecondary" / "error" 等，或 sx={{ color: "..." }}。',
};

// 多语言（#1148）：已提取文案的代码里不能再直接写中文，文案放进 src/i18n/messages/ 的字典、用 translate() 取。
// Swagger 文档的 summary / description 不是界面文案，不受限制。
const hanPattern = "/[\\u4e00-\\u9fff]/";
const swaggerDocProperty = "Property[key.name=/^(summary|description)$/]";
const hardcodedChineseMessage =
  "界面文案不要直接写中文：放进 src/i18n/messages/zh-CN/ 的字典，用 translate() 取。";
const hardcodedChineseRestrictions = [
  {
    selector: `Literal[value=${hanPattern}]:not(${swaggerDocProperty} > Literal)`,
    message: hardcodedChineseMessage,
  },
  {
    selector: `TemplateElement[value.raw=${hanPattern}]:not(${swaggerDocProperty} > TemplateLiteral > TemplateElement)`,
    message: hardcodedChineseMessage,
  },
  {
    selector: `JSXText[value=${hanPattern}]`,
    message: hardcodedChineseMessage,
  },
];

// 已完成文案提取的范围，提取一批就加一批，全部完成后改为整个 src / app。
const i18nExtractedFiles = [
  "app/(protected)/settings/api-tokens/**",
  "src/components/organisms/settings/ApiTokenCreateDialog/**",
  "src/components/organisms/settings/ApiTokenList/**",
  "src/components/templates/settings/SettingsApiTokens.tsx",
  "src/internal/apiToken/**",
  "src/utils/apiTokenDisplay.ts",
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    "**/.next/**",
    "out/**",
    "build/**",
    "**/next-env.d.ts",
    // Storybook build output:
    "storybook-static/**",
    // Supabase CLI generated runtime files:
    "supabase/.temp/**",
  ]),
  ...storybook.configs["flat/recommended"],
  {
    rules: {
      "no-restricted-syntax": ["error", typographyDotColorRestriction],
    },
  },
  {
    files: i18nExtractedFiles,
    ignores: ["**/*.test.{ts,tsx}", "**/*.stories.tsx"],
    rules: {
      "no-restricted-syntax": [
        "error",
        typographyDotColorRestriction,
        ...hardcodedChineseRestrictions,
      ],
    },
  },
]);

export default eslintConfig;
