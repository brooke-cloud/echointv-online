"use client";

import Editor from "@monaco-editor/react";
import Link from "next/link";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import type { ImportExample, InterviewImportPayload } from "@/lib/interview-import-schema";
import { updateProblem } from "../../actions";

const control = "mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100";
const area = `${control} min-h-28 resize-y leading-6`;
const card = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6";
const splitLines = (value: string) => value.split(/\r?\n/).map((item) => item.replace(/^[-*•]\s*/, "").trim()).filter(Boolean);

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return <label className="block"><span className="text-sm font-bold text-slate-800">{label}</span>{hint && <span className="ml-2 text-xs text-slate-400">{hint}</span>}{children}</label>;
}

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return <section className={card}><div><h2 className="text-lg font-black text-slate-950">{title}</h2>{description && <p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>}</div><div className="mt-5">{children}</div></section>;
}

export default function StructuredProblemEditor({ problemId, initial, initialIsFree, legacyExample, similarProblems }: { problemId: number; initial: InterviewImportPayload; initialIsFree: boolean; legacyExample: string; similarProblems: string }) {
  const [question, setQuestion] = useState<InterviewImportPayload>(() => ({
    ...initial,
    approach: {
      ...initial.approach,
      whyWorks: [initial.approach.whyWorks, initial.approach.edgeCases && `Edge Cases:\n${initial.approach.edgeCases}`].filter(Boolean).join("\n\n"),
      edgeCases: "",
    },
  }));
  const [categoryText, setCategoryText] = useState(initial.category.join(", "));
  const [topicsText, setTopicsText] = useState(initial.topics.join(", "));
  const constraintsText = initial.constraints.join("\n");
  const [isFree, setIsFree] = useState(initialIsFree);
  const [activeLanguage, setActiveLanguage] = useState<keyof InterviewImportPayload["solution"]>("python");
  const updateBasic = (key: "title" | "company" | "role" | "difficulty" | "stage" | "problemDescription", value: string) => setQuestion((current) => ({ ...current, [key]: value }));
  const updateExample = (index: number, key: keyof ImportExample, value: string) => setQuestion((current) => ({ ...current, examples: current.examples.map((item, itemIndex) => itemIndex === index ? { ...item, [key]: value } : item) }));
  const updateApproach = (key: keyof InterviewImportPayload["approach"], value: string) => setQuestion((current) => ({ ...current, approach: { ...current.approach, [key]: value } }));
  const updateComplexity = (key: keyof InterviewImportPayload["complexity"], value: string) => setQuestion((current) => ({ ...current, complexity: { ...current.complexity, [key]: value } }));
  const updateAnalysis = (key: keyof InterviewImportPayload["aiAnalysis"], value: string) => setQuestion((current) => ({ ...current, aiAnalysis: { ...current.aiAnalysis, [key]: value } }));
  const updateSolution = (value: string) => setQuestion((current) => ({ ...current, solution: { ...current.solution, [activeLanguage]: value } }));
  const examples = question.examples;
  const parameters = question.functionDescription.parameters;
  const primary = question.solution.python || question.solution.java || question.solution.cpp || question.solution.javascript || question.solution.sql;
  const primaryLanguage = question.solution.python ? "python" : question.solution.java ? "java" : question.solution.cpp ? "cpp" : question.solution.javascript ? "javascript" : question.solution.sql ? "sql" : "python";
  const formattedExamples = examples.map((item, index) => `Example ${index + 1}\nInput:\n${item.input}\n\nOutput:\n${item.output}\n\nExplanation:\n${item.explanation}`).join("\n\n");
  const storedApproachSteps = question.approach.algorithmSteps;
  const action = updateProblem.bind(null, problemId);
  const languages = [{ key: "python", label: "Python", monaco: "python" }, { key: "java", label: "Java", monaco: "java" }, { key: "cpp", label: "C++", monaco: "cpp" }, { key: "javascript", label: "JavaScript", monaco: "javascript" }, { key: "sql", label: "SQL", monaco: "sql" }] as const;
  const activeMonacoLanguage = languages.find((item) => item.key === activeLanguage)?.monaco || "python";

  return <form action={action} className="space-y-5">
    <input type="hidden" name="title" value={question.title} /><input type="hidden" name="company" value={question.company} /><input type="hidden" name="role" value={question.role} />
    <input type="hidden" name="difficulty" value={question.difficulty} /><input type="hidden" name="stage" value={question.stage} /><input type="hidden" name="category" value={categoryText} /><input type="hidden" name="topics" value={topicsText} />
    <input type="hidden" name="isFree" value={String(isFree)} />
    <input type="hidden" name="description" value={question.problemDescription} /><input type="hidden" name="example" value={formattedExamples || legacyExample} /><input type="hidden" name="examplesJson" value={JSON.stringify(examples)} />
    <input type="hidden" name="functionName" value={question.functionDescription.functionName} /><input type="hidden" name="functionParameters" value={parameters.map((parameter) => [parameter.name, parameter.type, parameter.description].join(" | ")).join("\n")} /><input type="hidden" name="returnDescription" value={question.functionDescription.returnDescription} />
    <input type="hidden" name="constraintsText" value={splitLines(constraintsText).join("\n")} /><input type="hidden" name="approach" value={storedApproachSteps} /><input type="hidden" name="approachHowToThink" value={question.approach.coreIdea} /><input type="hidden" name="approachObservations" value={question.approach.whyWorks} /><input type="hidden" name="approachSteps" value={storedApproachSteps} />
    <input type="hidden" name="solution" value={primary} /><input type="hidden" name="solutionLanguage" value={primaryLanguage} /><input type="hidden" name="solutionPython" value={question.solution.python} /><input type="hidden" name="solutionJava" value={question.solution.java} /><input type="hidden" name="solutionCpp" value={question.solution.cpp} /><input type="hidden" name="solutionJavascript" value={question.solution.javascript} /><input type="hidden" name="solutionSql" value={question.solution.sql} />
    <input type="hidden" name="timeComplexity" value={question.complexity.time} /><input type="hidden" name="spaceComplexity" value={question.complexity.space} /><input type="hidden" name="aiInterviewFocus" value={question.aiAnalysis.interviewIntent} /><input type="hidden" name="aiKeyConcepts" value={question.aiAnalysis.keyConcepts} /><input type="hidden" name="aiCommonMistakes" value={question.aiAnalysis.commonMistakes} /><input type="hidden" name="aiFollowUpQuestions" value={question.aiAnalysis.followUpQuestions} /><input type="hidden" name="aiBetterStrategy" value={question.aiAnalysis.betterStrategy} /><input type="hidden" name="similarProblems" value={similarProblems} />

    <Section title="Basic Information" description="These values map directly to the Interview Question header and filters."><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"><Field label="Title "><input value={question.title} onChange={(event) => updateBasic("title", event.target.value)} className={control} /></Field><Field label="Company *"><input value={question.company} onChange={(event) => updateBasic("company", event.target.value)} className={control} /></Field><Field label="Role"><input value={question.role} onChange={(event) => updateBasic("role", event.target.value)} className={control} /></Field><Field label="Difficulty"><input value={question.difficulty} onChange={(event) => updateBasic("difficulty", event.target.value)} className={control} /></Field><Field label="Stage"><input value={question.stage} onChange={(event) => updateBasic("stage", event.target.value)} className={control} /></Field><Field label="Access"><select value={isFree ? "true" : "false"} onChange={(event) => setIsFree(event.target.value === "true")} className={control}><option value="false">Paid (Pro)</option><option value="true">Free</option></select></Field><Field label="Category" hint="Comma separated"><input value={categoryText} onChange={(event) => setCategoryText(event.target.value)} className={control} /></Field></div><div className="mt-4"><Field label="Topics" hint="Comma separated"><input value={topicsText} onChange={(event) => setTopicsText(event.target.value)} className={control} /></Field></div></Section>
    <Section title="Problem Description" description="Markdown content shown in the Problem tab."><textarea value={question.problemDescription} onChange={(event) => updateBasic("problemDescription", event.target.value)} rows={10} className={`${area} font-mono text-[13px]`} /></Section>
    <Section title="Examples" description="Each example has its own input, output, and explanation."><div className="flex justify-end"><button type="button" onClick={() => setQuestion((current) => ({ ...current, examples: [...current.examples, { input: "", output: "", explanation: "" }] }))} className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700"><Plus className="h-3.5 w-3.5" />Add Example</button></div><div className="mt-4 space-y-4">{examples.map((example, index) => <div key={index} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"><div className="flex items-center justify-between"><h3 className="text-sm font-black">Example {index + 1}</h3><button type="button" onClick={() => setQuestion((current) => ({ ...current, examples: current.examples.filter((_, itemIndex) => itemIndex !== index) }))} className="p-2 text-slate-400 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button></div><div className="mt-3 grid gap-3 sm:grid-cols-2"><Field label="Input"><textarea value={example.input} onChange={(event) => updateExample(index, "input", event.target.value)} rows={4} className={`${control} font-mono text-xs`} /></Field><Field label="Output"><textarea value={example.output} onChange={(event) => updateExample(index, "output", event.target.value)} rows={4} className={`${control} font-mono text-xs`} /></Field></div><div className="mt-3"><Field label="Explanation"><textarea value={example.explanation} onChange={(event) => updateExample(index, "explanation", event.target.value)} rows={3} className={control} /></Field></div></div>)}</div></Section>
    <Section title="Follow-up Questions" description="Questions an interviewer may ask after the primary solution."><textarea value={question.aiAnalysis.followUpQuestions} onChange={(event) => updateAnalysis("followUpQuestions", event.target.value)} rows={6} className={area} /></Section>
    <Section title="Approach" description="Explain the reasoning path before showing code."><div className="grid gap-4"><Field label="How to Think"><textarea value={question.approach.coreIdea} onChange={(event) => updateApproach("coreIdea", event.target.value)} rows={3} className={area} /></Field><Field label="Key Observations"><textarea value={question.approach.whyWorks} onChange={(event) => updateApproach("whyWorks", event.target.value)} rows={3} className={area} /></Field><Field label="Step-by-step Approach"><textarea value={question.approach.algorithmSteps} onChange={(event) => updateApproach("algorithmSteps", event.target.value)} rows={5} className={area} /></Field></div></Section>
    <Section title="Solution" description="Reference implementations are stored independently for each language."><div className="flex w-fit rounded-lg bg-slate-100 p-1">{languages.map((language) => <button type="button" key={language.key} onClick={() => setActiveLanguage(language.key)} className={`rounded-md px-4 py-2 text-xs font-bold ${activeLanguage === language.key ? "bg-white text-blue-700 shadow-sm" : "text-slate-500"}`}>{language.label}</button>)}</div><div className="mt-4 overflow-hidden rounded-xl border border-slate-200"><Editor height="420px" language={activeMonacoLanguage} value={question.solution[activeLanguage]} onChange={(value) => updateSolution(value || "")} theme="vs-light" options={{ minimap: { enabled: false }, fontSize: 13, automaticLayout: true, wordWrap: "on", scrollBeyondLastLine: false }} /></div></Section>
    <Section title="Complexity"><div className="grid gap-4 sm:grid-cols-2"><Field label="Time Complexity"><textarea value={question.complexity.time} onChange={(event) => updateComplexity("time", event.target.value)} rows={4} className={area} /></Field><Field label="Space Complexity"><textarea value={question.complexity.space} onChange={(event) => updateComplexity("space", event.target.value)} rows={4} className={area} /></Field></div></Section>
    <Section title="AI Analysis" description="Interview-focused insights shown in the AI Analysis tab."><div className="grid gap-4"><Field label="Interview Intent"><textarea value={question.aiAnalysis.interviewIntent} onChange={(event) => updateAnalysis("interviewIntent", event.target.value)} className={area} /></Field><Field label="Key Concepts"><textarea value={question.aiAnalysis.keyConcepts} onChange={(event) => updateAnalysis("keyConcepts", event.target.value)} className={area} /></Field><Field label="Common Mistakes"><textarea value={question.aiAnalysis.commonMistakes} onChange={(event) => updateAnalysis("commonMistakes", event.target.value)} className={area} /></Field><Field label="Better Strategy"><textarea value={question.aiAnalysis.betterStrategy} onChange={(event) => updateAnalysis("betterStrategy", event.target.value)} className={area} /></Field></div></Section>
    <div className="sticky bottom-4 z-10 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-xl backdrop-blur"><button type="submit" className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white hover:bg-blue-700">Save Changes</button><Link href="/admin/problems" className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50">Cancel</Link></div>
  </form>;
}
