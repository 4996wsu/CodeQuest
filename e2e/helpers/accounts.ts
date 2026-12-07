import type { Role } from "@/lib/auth/roles";

export interface TestAccount {
	email: string;
	password: string;
	name: string;
	role: Role;
}

const password = "Quest!2026";

export const accounts = {
	professor: {
		email: "e2e-professor@codequest.test",
		password,
		name: "Test Instructor",
		role: "professor",
	},
	student: {
		email: "e2e-student@codequest.test",
		password,
		name: "Test Student",
		role: "student",
	},
	newPassword: {
		email: "e2e-new-password@codequest.test",
		password,
		name: "UT-4 Student",
		role: "student",
	},
	passwordReset: {
		email: "e2e-password-reset@codequest.test",
		password,
		name: "IT-3 Student",
		role: "student",
	},
} satisfies Record<string, TestAccount>;
