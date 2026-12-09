import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { normalizeInterviewImportPayload } from "@/lib/interview-import-schema";
import { parseProblemImportTextWithDiagnostics } from "@/lib/problem-content-import";
import ProblemForm, { type Draft } from "../../ProblemForm";
import OAProblemForm from "../../OAProblemForm";

type Props = { params: Promise<{ id: string }> };

export default async function EditProblemPage({ params }: Props) {
  const { id } = await params;
  const problemId = Number(id);
  if (!Number.isInteger(problemId) || problemId <= 0) notFound();

  const problem = await prisma.problem.findUnique({ where: { id: problemId } });
  if (!problem) notFound();

  const content = normalizeInterviewImportPayload(problem, { alignFunctionNames: false });
  const edgeCasesMatch = content.approach.algorithmSteps.match(/(?:^|\n\n)Edge Cases:\s*\n([\s\S]*)$/i);
  if (edgeCasesMatch) {
    content.approach.algorithmSteps = content.approach.algorithmSteps.slice(0, edgeCasesMatch.index).trim();
    content.approach.edgeCases = edgeCasesMatch[1].trim();
  }
  const legacyExamples = content.examples.length || !problem.example ? [] : parseProblemImportTextWithDiagnostics(problem.example).payload.examples;
  const language = problem.solutionLanguage.toLowerCase();
  const solutionLanguage: Draft["solutionLanguage"] =
    language === "java" ? "Java" : ["cpp", "c++"].includes(language) ? "C++" :
    ["javascript", "js"].includes(language) ? "JavaScript" : language === "sql" ? "SQL" : "Python";

  const initial: Draft = {
    title: problem.title,
    company: problem.company,
    role: problem.role,
    difficulty: problem.difficulty,
    stage: problem.stage,
    category: problem.category,
    topics: problem.topics.join(", "),
    description: problem.description,
    isFree: problem.isFree,
    functionName: problem.functionName ?? "",
    parameters: content.functionDescription.parameters,
    returnDescription: problem.returnDescription ?? "",
    constraintsText: problem.constraints.join("\n"),
    approachHowToThink: problem.approachHowToThink ?? "",
    approachObservations: problem.approachObservations ?? "",
    approachSteps: problem.approachSteps ?? problem.approach,
    timeComplexity: problem.timeComplexity,
    spaceComplexity: problem.spaceComplexity,
    aiInterviewFocus: problem.aiInterviewFocus ?? "",
    aiKeyConcepts: problem.aiKeyConcepts ?? "",
    aiCommonMistakes: problem.aiCommonMistakes ?? "",
    aiFollowUpQuestions: problem.aiFollowUpQuestions ?? "",
    aiBetterStrategy: problem.aiBetterStrategy ?? "",
    solutionPython: content.solution.python,
    solutionJava: content.solution.java,
    solutionCpp: content.solution.cpp,
    solutionJavascript: content.solution.javascript,
    solutionSql: content.solution.sql,
    examples: content.examples.length ? content.examples : legacyExamples.length ? legacyExamples : [{ input: "", output: "", explanation: "" }],
    solutionLanguage,
  };
  const formProps = { mode: "edit" as const, problemId, initial, similarProblems: problem.similarProblems ?? "", initialLegacyExample: problem.example, initialFunctionParameters: problem.functionParameters ?? "" };
  return problem.stage === "OA" ? <OAProblemForm {...formProps} /> : <ProblemForm {...formProps} />;
}
