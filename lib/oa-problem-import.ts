// OA import is intentionally independent of the VO interview import parser.
export type OAImportKey = "title" | "company" | "role" | "difficulty" | "isFree" | "category" | "stage" | "topics" | "description" | "examples" | "functionName" | "parameters" | "returnDescription" | "constraintsText" | "solutionPython" | "solutionJava" | "solutionCpp" | "solutionJavascript" | "solutionSql" | "approachSteps";
import type { ImportValidationIssue } from "@/lib/problem-import-validation";
export type OAImportCandidate = { key: OAImportKey; label: string; value: unknown; confidence: "high" | "medium" | "low"; source: string; sourceLine?: number; warning?: string };
export type OAImportPreview = { candidates: OAImportCandidate[]; warnings: string[]; issues: ImportValidationIssue[] };

const headings: Record<string, string> = {
  title: "title", company: "company", role: "role", difficulty: "difficulty", access: "access",
  category: "category", stage: "stage", topics: "topics",
  "problem description": "description", example: "examples",
  "function description": "function", constraints: "constraintsText", solutions: "solutions",
  approach: "approachSteps",
};
const languageKeys: Record<string, OAImportKey> = { python: "solutionPython", java: "solutionJava", "c++": "solutionCpp", cpp: "solutionCpp", javascript: "solutionJavascript", js: "solutionJavascript", sql: "solutionSql" };
const labels: Partial<Record<OAImportKey, string>> = { isFree: "Access", description: "Problem Description", examples: "Example", functionName: "Function Name", parameters: "Parameters", returnDescription: "Return Description", constraintsText: "Constraints", approachSteps: "Approach" };
const supportedImportKeys = new Set<OAImportKey>(["title", "company", "role", "difficulty", "isFree", "category", "stage", "topics", "description", "examples", "functionName", "parameters", "returnDescription", "constraintsText", "solutionPython", "approachSteps"]);
const cleanLabel = (line: string) => line.trim()
  .replace(/^#{1,6}\s*/, "")
  .replace(/^\*\*(.*?)\*\*(.*)$/, "$1$2")
  .replace(/^\d+\s*[.)、]\s*/, "")
  .trim();
const splitHeading = (line: string) => {
  const cleaned = cleanLabel(line);
  const separator = cleaned.search(/[:\uFF1A]/);
  const name = (separator >= 0 ? cleaned.slice(0, separator) : cleaned).trim().replace(/\s*\([^)]*\)$/, "").toLowerCase();
  const key = headings[name];
  if (key) return { key, inline: separator >= 0 ? cleaned.slice(separator + 1).trim() : "" };
  return null;
};
const isHeading = (line: string) => /^\s*#{1,6}\s|^\s*\*\*[^*]+\*\*\s*$/.test(line);
const stripFence = (value: string) => value.trim().replace(/^\s*(```|~~~)[^\n]*\n/, "").replace(/\n\s*(```|~~~)\s*$/, "").trim();

export function analyzeOAProblemImport(raw: string): OAImportPreview {
  const candidates: OAImportCandidate[] = [];
  const warnings: string[] = [];
  const sections: { key: string; lines: string[]; line: number }[] = [];
  let current: typeof sections[number] | null = null;
  let fence: string | null = null;
  for (const [index, line] of raw.replace(/\r\n/g, "\n").split("\n").entries()) {
    const marker = line.trim().match(/^(```|~~~)/)?.[1];
    if (marker) { if (!fence) fence = marker; else if (fence === marker) fence = null; }
    // A missing closing solution fence must not swallow the following OA section.
    const sectionHeading = !marker && /^\s*#{1,6}\s/.test(line) ? splitHeading(line) : null;
    if (fence && sectionHeading) fence = null;
    const heading = !fence && !marker ? splitHeading(line) : null;
    if (heading && (isHeading(line) || /[:\uFF1A]/.test(line) || line.trim().toLowerCase() === heading.key || headings[line.trim().toLowerCase()])) {
      current = { key: heading.key, lines: heading.inline ? [heading.inline] : [], line: index + 1 };
      sections.push(current);
      continue;
    }
    // An unrecognized top-level Markdown heading ends the current OA section.
    // Subheadings and bold text remain part of the section's content.
    if (!fence && !marker && /^\s*#{1,2}\s/.test(line)) {
      if (current?.key === "approachSteps" && /^complexity analysis$/i.test(cleanLabel(line))) {
        current.lines.push(line);
        continue;
      }
      current = null;
      continue;
    }
    if (current) current.lines.push(line);
  }
  const add = (key: OAImportKey, value: unknown, line: number, warning?: string) => {
    if (!supportedImportKeys.has(key)) return;
    if (typeof value === "string" && !value.trim()) return;
    if (Array.isArray(value) && !value.length) return;
    candidates.push({ key, label: labels[key] || key.charAt(0).toUpperCase() + key.slice(1), value, confidence: warning ? "low" : "high", source: "OA template section", sourceLine: line, warning });
  };
  for (const section of sections) {
    const value = section.lines.join("\n").trim();
    switch (section.key) {
      case "title": add("title", value.replace(/^\*\*(.+)\*\*$/, "$1"), section.line); break;
      case "company": case "role": case "category": case "description": case "constraintsText": case "approachSteps":
        add(section.key, value, section.line); break;
      case "difficulty": {
        const match = /^(easy|medium|hard)$/i.exec(value);
        if (match) add("difficulty", match[1][0].toUpperCase() + match[1].slice(1).toLowerCase(), section.line);
        else if (value) warnings.push(`Unknown difficulty at line ${section.line}: ${value}.`);
        break;
      }
      case "access": {
        if (/^(free|public)$/i.test(value)) add("isFree", "true", section.line);
        else if (/^(paid|pro|paid\s*\(pro\))$/i.test(value)) add("isFree", "false", section.line);
        else if (value) warnings.push(`Unknown access at line ${section.line}: ${value}.`);
        break;
      }
      case "stage":
        if (value && !/^oa(?:\s*\(.*\))?$/i.test(value)) warnings.push(`Stage at line ${section.line} is not OA; this page always creates OA problems.`);
        else if (value) add("stage", "OA", section.line);
        break;
      case "topics": add("topics", value.split(/[,，\n]/).map((item) => item.trim()).filter(Boolean).join(", "), section.line); break;
      case "examples": {
        const examples: { input: string; output: string; explanation: string }[] = [];
        let example: { input: string; output: string; explanation: string } | null = null;
        let field: "input" | "output" | "explanation" | null = null;
        let fenced = false;
        for (const line of section.lines) {
          const marker = line.trim().match(/^(```|~~~)/);
          if (marker) { fenced = !fenced; continue; }
          if (!fenced && /^\s*(?:#{1,6}\s*)?(?:\*\*)?example\s*\d+\b/i.test(line)) { example = { input: "", output: "", explanation: "" }; examples.push(example); field = null; continue; }
          const part = !fenced && line.trim().match(/^(?:\*\*)?(input|output|explanation)\s*[:：](?:\*\*)?\s*(.*)$/i);
          if (part) { if (!example) { example = { input: "", output: "", explanation: "" }; examples.push(example); } field = part[1].toLowerCase() as "input" | "output" | "explanation"; example[field] = part[2]; continue; }
          if (example && field) example[field] = `${example[field] ? `${example[field]}\n` : ""}${line}`;
        }
        const normalized = examples.map((item) => ({ input: item.input.trim(), output: item.output.trim(), explanation: item.explanation.trim() })).filter((item) => item.input || item.output || item.explanation);
        normalized.forEach((item, index) => { if (!item.input || !item.output) warnings.push(`Example ${index + 1} is missing ${!item.input ? "input" : "output"}.`); });
        add("examples", normalized, section.line); break;
      }
      case "function": {
        let field: OAImportKey | null = null;
        const parts: Partial<Record<OAImportKey, string[]>> = {};
        for (const line of section.lines) {
          const part = line.trim().match(/^(?:#{1,6}\s*)?(?:\*\*)?(function name|parameters|return description)(?:\*\*)?\s*[:：]?\s*(.*)$/i);
          if (part) { field = ({ "function name": "functionName", parameters: "parameters", "return description": "returnDescription" } as const)[part[1].toLowerCase() as "function name" | "parameters" | "return description"]; parts[field] ??= []; if (part[2]) parts[field]?.push(part[2]); }
          else if (field) parts[field]?.push(line);
        }
        add("functionName", (parts.functionName || []).join("\n").trim(), section.line);
        const parameters = (parts.parameters || []).join("\n").split("\n").map((line) => line.trim().replace(/^[-*]\s*/, "").replace(/^\|\s*|\s*\|$/g, "")).filter((line) => line && !/^[-:|\s]+$/.test(line)).map((line) => { const [name = "", type = "", ...description] = line.split(/\s*\|\s*/); return { name, type, description: description.join(" | ") }; }).filter((item) => item.name && !/^(name|parameter)$/i.test(item.name));
        add("parameters", parameters, section.line);
        add("returnDescription", (parts.returnDescription || []).join("\n").trim(), section.line);
        break;
      }
      case "solutions": {
        let language: OAImportKey | null = null;
        let buffer: string[] = [];
        const flush = () => { if (language === "solutionPython") add(language, stripFence(buffer.join("\n")), section.line); buffer = []; };
        let fenced = false;
        for (const line of section.lines) {
          const marker = line.trim().match(/^(```|~~~)\s*([\w+#+-]*)/);
          if (marker) {
            if (!fenced && marker[2] && languageKeys[marker[2].toLowerCase()]) { flush(); language = languageKeys[marker[2].toLowerCase()]; }
            fenced = !fenced; buffer.push(line); continue;
          }
          const named = !fenced && cleanLabel(line).replace(/[:：]\s*$/, "").toLowerCase();
          if (named && languageKeys[named]) { flush(); language = languageKeys[named]; continue; }
          if (language) buffer.push(line);
        }
        flush(); break;
      }
    }
  }
  if (!candidates.length) warnings.push("No supported OA template sections were recognized.");
  return { candidates, warnings, issues: [] };
}
