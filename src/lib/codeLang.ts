import hljs from "highlight.js";

const COMMON_LANGS = [
  "tsx",
  "jsx",
  "typescript",
  "javascript",
  "python",
  "sql",
  "json",
  "css",
  "html",
  "xml",
  "java",
  "cpp",
  "c",
  "go",
  "rust",
  "bash",
  "yaml",
  "markdown",
];

const EXT_TO_LANG: Record<string, string> = {
  js: "javascript",
  mjs: "javascript",
  cjs: "javascript",
  jsx: "jsx",
  ts: "typescript",
  mts: "typescript",
  tsx: "tsx",
  py: "python",
  sql: "sql",
  json: "json",
  css: "css",
  scss: "css",
  html: "html",
  htm: "html",
  xml: "xml",
  svg: "xml",
  java: "java",
  cpp: "cpp",
  cc: "cpp",
  cxx: "cpp",
  hpp: "cpp",
  c: "c",
  h: "c",
  go: "go",
  rs: "rust",
  sh: "bash",
  bash: "bash",
  zsh: "bash",
  yml: "yaml",
  yaml: "yaml",
  md: "markdown",
  markdown: "markdown",
};

/**
 * Accurately detects a programming language from filename/title, description,
 * and content (including TSX & JSX) without guessing obscure languages like "gml".
 */
export function detectCodeLanguage(
  content = "",
  title = "",
  description = ""
): string {
  // 1. Extension in title
  const extMatch = title.trim().toLowerCase().match(/\.([a-z0-9]+)$/);
  if (extMatch && EXT_TO_LANG[extMatch[1]]) {
    return EXT_TO_LANG[extMatch[1]];
  }

  // 2. Hint in description (e.g. "Imported tsx file")
  const descLower = description.toLowerCase();
  for (const lang of COMMON_LANGS) {
    if (descLower.includes(`imported ${lang}`)) return lang;
  }

  // 3. Strong content signatures
  const trimmed = content.trim();
  if (!trimmed) return "typescript";

  if (/^<!doctype\s+html/i.test(trimmed) || /^<html[\s>]/i.test(trimmed)) return "html";
  if ((trimmed.startsWith("{") && trimmed.endsWith("}")) || (trimmed.startsWith("[") && trimmed.endsWith("]"))) {
    try {
      JSON.parse(trimmed);
      return "json";
    } catch {
      // not valid JSON
    }
  }
  if (/^#!\s*\/.*(?:bash|sh|zsh)/m.test(trimmed)) return "bash";
  if (/^\s*(?:SELECT|INSERT\s+INTO|UPDATE\s+\w+\s+SET|DELETE\s+FROM|CREATE\s+TABLE)\b/im.test(trimmed)) return "sql";
  if (/\bpackage\s+main\b|\bfunc\s+main\s*\(/.test(trimmed)) return "go";
  if (/\bfn\s+main\s*\(|\blet\s+mut\s+/.test(trimmed)) return "rust";
  if (/#include\s*<[a-z0-9_./]+>/i.test(trimmed)) return /iostream|std::/.test(trimmed) ? "cpp" : "c";
  if (/\bpublic\s+class\s+\w+|\bSystem\.out\.println/.test(trimmed)) return "java";

  // React JSX / TSX detection
  const hasJsx =
    /className=|from\s+["']react["']|<[A-Z][A-Za-z0-9]*[\s/>]|return\s*\(\s*</.test(trimmed);
  const hasTsTypes =
    /:\s*(?:string|number|boolean|unknown|any|React\.\w+|void)\b|\binterface\s+\w+|\btype\s+\w+\s*=/.test(
      trimmed
    );
  if (hasJsx && hasTsTypes) return "tsx";
  if (hasJsx) return "jsx";

  if (/^\s*def\s+\w+\s*\(.*\)\s*:/m.test(trimmed) || (/^\s*from\s+\w+\s+import\s+/m.test(trimmed) && !/from\s+["']/.test(trimmed))) return "python";
  if (hasTsTypes) return "typescript";
  if (/\b(?:const|let|var|function|console\.log|export\s+default)\b/.test(trimmed)) return "javascript";
  if (/^[.#]?[a-zA-Z0-9_-]+\s*\{[^}]*:[^}]+;[^}]*\}/m.test(trimmed)) return "css";

  // 4. Constrained highlight.js auto-detection (common languages only)
  try {
    const auto = hljs.highlightAuto(trimmed.slice(0, 4000), COMMON_LANGS);
    if (auto.language && COMMON_LANGS.includes(auto.language)) {
      return auto.language;
    }
  } catch {
    // ignore
  }

  return "javascript";
}

export function normalizeLangForCodeMirror(lang: string): string {
  const l = (lang || "").toLowerCase();
  if (l === "bash" || l === "sh" || l === "zsh") return "shell";
  return l || "javascript";
}
