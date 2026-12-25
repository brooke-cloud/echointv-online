// components/MarkdownRenderer.tsx
"use client";

import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkBreaks from "remark-breaks";
import rehypeKatex from "rehype-katex";

interface Props {
  content: string;
  normalizePastedLists?: boolean;
}

function normalizePastedListMarkdown(markdown: string) {
  // Some rich-text exports escape Markdown markers and encode indentation.
  if (!/^[\t ]*(?:&#x20;|&#32;)+[\t ]*\\[-+*][\t ]/im.test(markdown)
    || !/^\d{1,9}\\\.[\t ]/m.test(markdown)) return markdown;

  let fence: string | undefined;
  return markdown.split(/\r?\n/).map((line) => {
    const fenceMatch = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (fenceMatch) {
      const [, marker, suffix] = fenceMatch;
      if (!fence) fence = marker;
      else if (marker.startsWith(fence) && !suffix.trim()) fence = undefined;
      return line;
    }
    if (fence) return line;

    return line
      .replace(/\\$/, "")
      .replace(/^\\(#{1,6})(?=[\t ])/g, "$1")
      .replace(/^(\d{1,9})\\\.(?=[\t ])/g, "$1.")
      .replace(/^((?:[\t ]|&#x20;|&#32;)+)\\([-+*])(?=[\t ])/i,
        (_, indent: string, marker: string) => indent.replace(/&#(?:x20|32);/gi, " ") + marker)
      .replace(/\\`([^\n]+?)\\`/g, (_, code: string) =>
        "`" + code.replace(/\\([\\*])/g, "$1") + "`");
  }).join("\n");
}

export function preserveAsciiTreeBlocks(markdown: string) {
  const lines = markdown.split("\n");
  const output: string[] = [];
  const isTreeLine = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed) return false;
    const nodeTokens = trimmed.split(/\s+/);
    return (nodeTokens.length <= 3 && nodeTokens.every((token) => /^[A-Za-z0-9_.-]+$/.test(token))) || /^[\/\\ \t]+$/.test(line);
  };

  for (let index = 0; index < lines.length;) {
    if (!isTreeLine(lines[index])) {
      output.push(lines[index]);
      index += 1;
      continue;
    }
    let end = index;
    let hasBranch = false;
    while (end < lines.length && isTreeLine(lines[end])) {
      if (/[\/\\]/.test(lines[end])) hasBranch = true;
      end += 1;
    }
    const block = lines.slice(index, end);
    if (hasBranch && block.length >= 3) {
      output.push("```ascii-tree", ...block, "```");
    } else {
      output.push(...block);
    }
    index = end;
  }
  return output.join("\n");
}

export function normalizeMarkdownTables(markdown: string) {
  const lines = markdown.split("\n");
  const output: string[] = [];
  let fence: string | undefined;
  const isDelimiter = (line: string) => {
    const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
    const cells = trimmed.split("|").map((cell) => cell.trim());
    return cells.length >= 2 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
  };

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
    if (fenceMatch) {
      fence = fence ? undefined : fenceMatch[1][0];
      output.push(line);
      continue;
    }
    const startsTable = !fence && line.includes("|") && isDelimiter(lines[index + 1] || "");
    if (startsTable && output.length && output[output.length - 1].trim()) output.push("");
    output.push(line);
  }
  return output.join("\n");
}

function normalizeMathDelimiters(markdown: string) {
  let inFence = false;
  return markdown
    .split("\n")
    .map((line) => {
      if (/^\s*```/.test(line)) {
        inFence = !inFence;
        return line;
      }
      if (inFence) return line;
      return line
        .replace(/\\{1,2}\[([\s\S]*?)\\{1,2}\]/g, "$$$$$1$$$$")
        .replace(/\\{1,2}\(([\s\S]*?)\\{1,2}\)/g, "$$$1$");
    })
    .join("\n");
}

export default function MarkdownRenderer({ content, normalizePastedLists }: Props) {
  if (!content) return null;
  const markdown = normalizePastedLists ? normalizePastedListMarkdown(content) : content;
  const normalizedContent = normalizeMathDelimiters(preserveAsciiTreeBlocks(normalizeMarkdownTables(markdown)));

  return (
    <div className="markdown-renderer text-gray-800">
      <ReactMarkdown
        remarkPlugins={[
          remarkGfm,
          [remarkMath, { singleDollarTextMath: true }],
          remarkBreaks,
        ]}
        rehypePlugins={[[rehypeKatex, { output: "html" }]]}
        components={{
          /* =========================
             Headings
          ========================= */

          h1: ({ children }) => (
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mt-8 mb-4 pb-2 border-b border-gray-100">
              {children}
            </h1>
          ),

          h2: ({ children }) => (
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mt-6 mb-3">
              {children}
            </h2>
          ),

          h3: ({ children }) => (
            <h3 className="text-lg sm:text-xl font-bold text-gray-900 mt-5 mb-2">
              {children}
            </h3>
          ),

          h4: ({ children }) => (
            <h4 className="text-base sm:text-lg font-bold text-gray-900 mt-5 mb-2">
              {children}
            </h4>
          ),

          h5: ({ children }) => (
            <h5 className="text-sm sm:text-base font-bold text-gray-900 mt-4 mb-1.5">
              {children}
            </h5>
          ),

          h6: ({ children }) => (
            <h6 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-gray-800 mt-3 mb-1">
              {children}
            </h6>
          ),

          /* =========================
             Text
          ========================= */

          strong: ({ children }) => (
            <strong className="font-bold text-gray-900">
              {children}
            </strong>
          ),

          em: ({ children }) => (
            <em className="italic text-gray-800">
              {children}
            </em>
          ),

          p: ({ children }) => (
            <p className="my-3 text-base leading-7 text-gray-700">
              {children}
            </p>
          ),

          /* =========================
             Lists
          ========================= */

          ul: ({ children }) => (
            <ul className="my-3 list-disc list-outside space-y-1.5 pl-5 text-gray-700">
              {children}
            </ul>
          ),

          ol: ({ children, start }) => (
            <ol start={start} className="my-3 list-decimal list-outside space-y-1.5 pl-6 text-gray-700">
              {children}
            </ol>
          ),

          li: ({ children }) => (
            <li className="leading-relaxed [&>p:first-child]:mt-0 [&>p:last-child]:mb-0">
              {children}
            </li>
          ),

          /* =========================
             Blockquote
          ========================= */

          blockquote: ({ children }) => (
            <blockquote className="my-4 border-l-4 border-blue-500 bg-blue-50/60 p-4 rounded-r-2xl text-gray-700 text-sm italic">
              {children}
            </blockquote>
          ),

          /* =========================
             CODE BLOCK
             核心修改在这里
          ========================= */

          pre: ({ children }) => {
            const child = React.Children.toArray(children)[0];
            const className = React.isValidElement<{ className?: string }>(child) ? child.props.className || "" : "";
            if (className.includes("language-ascii-tree")) {
              return (
                <pre className="my-3 overflow-x-auto whitespace-pre font-mono text-sm leading-6 text-gray-700" style={{ tabSize: 4 }}>
                  {children}
                </pre>
              );
            }
            return (
            <div
              className="
                my-4
                w-full
                overflow-x-auto
                rounded-2xl
              "
            >
              <pre
                className="
                  m-0
                  p-4
                  rounded-2xl
                  border
                  border-slate-200
                  bg-slate-100
                  text-slate-900
                  [.practice-workspace-dark_&]:border-slate-700
                  font-mono
                  text-xs
                  sm:text-sm
                  leading-relaxed
                  whitespace-pre
                  overflow-x-auto
                  break-normal
                "
                style={{
                  whiteSpace: "pre",
                  tabSize: 4,
                  WebkitFontSmoothing: "antialiased",
                }}
              >
                {children}
              </pre>
            </div>
            );
          },

          /* =========================
             INLINE CODE + CODE BLOCK
          ========================= */

          code({ className, children, ...props }: any) {
            const codeString = String(children);

            const isMultiLine =
              codeString.includes("\n");

            const hasLanguage =
              Boolean(className);

            /*
             * 普通的 inline code
             *
             * 例如：
             * `nums`
             * `O(n)`
             */
            if (!isMultiLine && !hasLanguage) {
              return (
                <code
                  className="
                    text-slate-900
                    font-mono
                    text-[0.92em]
                    font-bold
                  "
                  {...props}
                >
                  {children}
                </code>
              );
            }

            /*
             * 多行代码块
             *
             * 最重要：
             * whitespace-pre
             *
             * 保证：
             * 1. 空格不被压缩
             * 2. 换行不被压缩
             * 3. 缩进不被改变
             * 4. ASCII Tree 不被重新排版
             * 5. 文件目录结构保持原样
             */
            return (
              <code
                className={`
                  ${className || ""}
                  font-mono
                  whitespace-pre
                  break-normal
                `}
                style={{
                  whiteSpace: "pre",
                  tabSize: 4,
                }}
                {...props}
              >
                {children}
              </code>
            );
          },

          /* =========================
             Table
          ========================= */

          table: ({ children }) => (
            <div className="my-6 overflow-x-auto rounded-xl border border-gray-200 shadow-sm">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                {children}
              </table>
            </div>
          ),

          thead: ({ children }) => (
            <thead className="bg-gray-50 text-gray-700 font-semibold">
              {children}
            </thead>
          ),

          tbody: ({ children }) => (
            <tbody className="divide-y divide-gray-100 bg-white">
              {children}
            </tbody>
          ),

          th: ({ children }) => (
            <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase">
              {children}
            </th>
          ),

          td: ({ children }) => (
            <td className="px-4 py-3 text-gray-700">
              {children}
            </td>
          ),
        }}
      >
        {normalizedContent}
      </ReactMarkdown>
    </div>
  );
}
