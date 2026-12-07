// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CodeWorkspace } from "@/components/challenge/code-workspace";
import { execute } from "@/lib/piston";

const mocks = vi.hoisted(() => ({ runCode: vi.fn() }));

vi.mock("@/app/dashboard/classes/[classId]/challenges/[challengeId]/actions", () => ({
	runCode: mocks.runCode,
	submitSolution: vi.fn(),
}));

vi.mock("@/components/challenge/code-editor", () => ({
	CodeEditor: ({ value, onChange }: { value: string; onChange: (value: string) => void }) => (
		<textarea aria-label="Code" value={value} onChange={(e) => onChange(e.target.value)} />
	),
}));

// missing jsdom implementation
Element.prototype.scrollIntoView = vi.fn();

function mockPiston(body: unknown) {
	const fetch = vi.fn(async () => Response.json(body));

	vi.stubGlobal("fetch", fetch);

	return fetch;
}

function pistonStage(overrides: Record<string, unknown>) {
	return {
		stdout: "",
		stderr: "",
		output: "",
		code: 0,
		signal: null,
		status: null,
		...overrides,
	};
}

afterEach(() => {
	vi.unstubAllGlobals();
});

describe("UT-10: Run code button to Piston", () => {
	it("sends the code to Piston and returns its output", async () => {
		const fetch = mockPiston({
			run: pistonStage({ stdout: "0\n2\n4\n", output: "0\n2\n4\n" }),
		});

		const result = await execute("python", "print(0)", "3");

		expect(
			JSON.parse((fetch.mock.calls[0] as unknown as [string, RequestInit])[1].body as string),
		).toEqual({
			language: "python",
			version: "3.12.0",
			files: [{ name: "main", content: "print(0)" }],
			stdin: "3",
		});

		expect(result).toEqual({
			output: "0\n2\n4\n",
			stdout: "0\n2\n4\n",
			failed: false,
			problem: null,
		});
	});

	it("returns compile errors", async () => {
		mockPiston({
			compile: pistonStage({ code: 1, output: "main.cpp:1: error: expected ';'\n" }),
			run: pistonStage({}),
		});

		await expect(execute("cpp", "int main() {")).resolves.toMatchObject({
			failed: true,
			problem: "Compilation failed",
			output: "main.cpp:1: error: expected ';'\n",
		});
	});

	it("shows the output under the editor after clicking Run", async () => {
		mocks.runCode.mockResolvedValue({
			result: { output: "0\n2\n4\n", stdout: "0\n2\n4\n", failed: false, problem: null },
		});

		render(
			<CodeWorkspace
				challengeId={1}
				initialLanguage="python"
				initialCode="print(0)"
				solved={false}
				exampleInput="3"
			/>,
		);

		await userEvent.click(screen.getByRole("button", { name: "Run" }));

		expect(mocks.runCode).toHaveBeenCalledWith({
			language: "python",
			code: "print(0)",
			stdin: "3",
		});

		expect((await screen.findByRole("status")).querySelector("pre")?.textContent).toBe(
			"0\n2\n4\n",
		);
	});
});
