import assert from "node:assert/strict";
import { analyzeOAProblemImport } from "../lib/oa-problem-import";
import { parseProblemImportTextWithDiagnostics } from "../lib/problem-content-import";

const source = `## Title
OA sample
## Company
Amazon
## Role
Software Engineer
## Difficulty
Hard
## Access
Free
## Category
Array
## Stage (考核形式)
OA
## Topics
Array, Math
## Problem Description
Find the answer.
## Example
**Example 1**
Input: 1
Output: 2
Explanation: first
**Example 2**
Input:
~~~python
x = 3
~~~
Output: 4
Explanation: second
## Function Description
Function Name: calculate
Parameters:
x | int | input value
Return Description:
The answer.
## Constraints
x > 0
## Solutions
### Python
~~~python
def calculate(x):
    return x + 1
~~~
### Java
\`\`\`java
class Solution {}
\`\`\`
## Approach
Use addition.
## Time Complexity
O(n)
## AI Analysis
Ignore me.`;
const result = analyzeOAProblemImport(source);
const values = new Map(result.candidates.map((candidate) => [candidate.key, candidate.value]));
assert.equal(values.get("title"), "OA sample");
assert.equal(values.get("isFree"), "true");
assert.equal(values.get("stage"), "OA");
assert.equal((values.get("examples") as Array<{input: string}>).length, 2);
assert.equal((values.get("examples") as Array<{input: string}>)[1].input, "x = 3");
assert.deepEqual(values.get("parameters"), [{ name: "x", type: "int", description: "input value" }]);
assert.match(String(values.get("solutionPython")), /def calculate/);
assert.equal(values.has("solutionJava"), false);
assert.equal(values.get("approachSteps"), "Use addition.");
const structuredApproach = analyzeOAProblemImport("## Approach\n### How to Think\nReason about the recurrence.\n### Key Observations\nThe invariant holds.\n### Step-by-step Approach\n1. Iterate over items.");
assert.match(String(structuredApproach.candidates.find((candidate) => candidate.key === "approachSteps")?.value), /Iterate over items/);
const numberedApproach = analyzeOAProblemImport("## Constraints\n- 1 <= n <= 10\n**13. Approach**\n### How to Think\nUse a monotonic stack.\n### Step-by-step Approach\n1. Scan from left to right.");
assert.equal(numberedApproach.candidates.find((candidate) => candidate.key === "approachSteps")?.value, "### How to Think\nUse a monotonic stack.\n### Step-by-step Approach\n1. Scan from left to right.");
const formattedSections = analyzeOAProblemImport("## Title\n**Find Maximum K-Consistency Score**\n## Constraints\n- n > 0\n## Approach\n### Intuition\nKeep a running maximum.\n### Algorithm\nScan each price.\n## Time Complexity\nO(n)");
assert.equal(formattedSections.candidates.find((candidate) => candidate.key === "title")?.value, "Find Maximum K-Consistency Score");
assert.equal(formattedSections.candidates.find((candidate) => candidate.key === "approachSteps")?.value, "### Intuition\nKeep a running maximum.\n### Algorithm\nScan each price.");
const withComplexity = analyzeOAProblemImport("# Approach\n### Algorithm\nUse prefix sums.\n# Complexity Analysis\n### Time Complexity\nO(n sqrt n)\n### Space Complexity\nO(n)");
assert.equal(withComplexity.candidates.find((candidate) => candidate.key === "approachSteps")?.value, "### Algorithm\nUse prefix sums.\n# Complexity Analysis\n### Time Complexity\nO(n sqrt n)\n### Space Complexity\nO(n)");
assert.ok(!result.candidates.some((candidate) => /complexity|analysis|follow/i.test(candidate.key)));
assert.equal(analyzeOAProblemImport("Time Complexity: O(n)\nAI Analysis: test").candidates.length, 0);
assert.ok(analyzeOAProblemImport("Stage: VO").warnings.some((warning) => warning.includes("not OA")));
assert.ok(parseProblemImportTextWithDiagnostics("Time Complexity: O(n)").diagnostics.recognizedFields.includes("Time Complexity"));
