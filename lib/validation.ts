import * as v from "valibot";

// Parses input and keeps the first message for each field that fails
export function parseFields<T extends v.GenericSchema>(schema: T, input: unknown) {
	const parsed = v.safeParse(schema, input);

	if (parsed.success) {
		return { success: true, output: parsed.output } as const;
	}

	const nested: Partial<Record<string, [string, ...string[]]>> =
		v.flatten<T>(parsed.issues).nested ?? {};

	const fieldErrors = Object.fromEntries(
		Object.entries(nested).flatMap(([field, messages]) =>
			messages ? [[field, messages[0]]] : [],
		),
	) as Partial<Record<v.IssueDotPath<T>, string>>;

	return { success: false, fieldErrors } as const;
}
