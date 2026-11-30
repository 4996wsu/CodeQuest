import { isValidElement, type ReactNode } from "react";
import ChallengePage from "@/app/dashboard/classes/[classId]/challenges/[challengeId]/page";
import ClassPage from "@/app/dashboard/classes/[classId]/page";
import { ChallengeList } from "@/components/class/challenge-list";
import { getDigest } from "./request";

export function findProps(tree: ReactNode, name: string) {
	const found: Record<string, unknown>[] = [];

	function walk(node: ReactNode) {
		if (Array.isArray(node)) {
			node.forEach(walk);
		} else if (isValidElement<{ children?: ReactNode }>(node)) {
			if (typeof node.type === "function" && node.type.name === name) {
				found.push(node.props);
			}

			walk(node.props.children);
		}
	}

	walk(tree);

	return found;
}

export async function loadClassPage(classId: number) {
	const tree = await ClassPage({
		params: Promise.resolve({ classId: String(classId) }),
	} as PageProps<"/dashboard/classes/[classId]">);

	const [list] = findProps(tree, ChallengeList.name);

	return { list: list as Parameters<typeof ChallengeList>[0] };
}

export async function loadChallengePage(classId: number, challengeId: number) {
	try {
		const tree = await ChallengePage({
			params: Promise.resolve({
				classId: String(classId),
				challengeId: String(challengeId),
			}),
		} as PageProps<"/dashboard/classes/[classId]/challenges/[challengeId]">);

		return { found: true as const, tree };
	} catch (error) {
		if (getDigest(error)?.startsWith("NEXT_HTTP_ERROR_FALLBACK;404")) {
			return { found: false as const };
		}

		throw error;
	}
}
