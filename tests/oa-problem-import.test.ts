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
assert.match(String(values.get("solutionJava")), /class Solution/);
assert.equal(values.get("approachSteps"), "Use addition.");
assert.ok(!result.candidates.some((candidate) => /complexity|analysis|follow/i.test(candidate.key)));
assert.equal(analyzeOAProblemImport("Time Complexity: O(n)\nAI Analysis: test").candidates.length, 0);
assert.ok(analyzeOAProblemImport("Stage: VO").warnings.some((warning) => warning.includes("not OA")));
assert.ok(parseProblemImportTextWithDiagnostics("Time Complexity: O(n)").diagnostics.recognizedFields.includes("Time Complexity"));
