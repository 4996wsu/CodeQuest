import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { runCode } from "@/app/dashboard/classes/[classId]/challenges/[challengeId]/actions";
import { LANGUAGES } from "@/lib/challenges/languages";
import { actAs } from "./request";
import { createUser, deleteUsers, type TestUser } from "./supabase";

let student: TestUser;

beforeAll(async () => {
	student = await createUser("student", "Test Student");
});

afterAll(deleteUsers);

beforeEach(() => {
	actAs(student.client);
});

function run(code: string, language: keyof typeof LANGUAGES = "python") {
	return runCode({ language, code, stdin: "3" });
}

describe("IT-8: Student runs code in the sandbox", () => {
	it("step 1: asks for code when the editor is empty", async () => {
		await expect(run("")).resolves.toEqual({ error: "Write some code first." });
	});

	it("step 2: shows 0, 2, and 4 for the correct solution", async () => {
		const { result } = await run("n = int(input())\nfor i in range(n): print(i * 2)");

		expect(result?.output).toBe("0\n2\n4\n");
	});

	it("step 3: shows a Python syntax error", async () => {
		const { result } = await run('print("hi"');

		expect(result?.output).toMatch(/SyntaxError/);
	});

	it("step 4: stops an infinite loop before 15 seconds", async () => {
		const start = performance.now();
		const { result } = await run("while True: pass");

		expect(result?.problem).toBe("Time limit exceeded");
		expect(performance.now() - start).toBeLessThan(15_000);
	});

	it("step 5: blocks network access", async () => {
		const { result } = await run(
			'import urllib.request; print(urllib.request.urlopen("https://example.com").status)',
		);

		expect(result?.problem).not.toBeNull();
		expect(result?.stdout).toBe("");
	});

	it("step 6: runs Java", async () => {
		const code = LANGUAGES.java.starter.replace(
			"// Write your solution here",
			'System.out.println("Hello");',
		);

		const { result } = await run(code, "java");

		expect(result?.output).toBe("Hello\n");
	});
});
