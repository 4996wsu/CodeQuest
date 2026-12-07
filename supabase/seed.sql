INSERT INTO auth.users (
	instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
	raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
	confirmation_token, recovery_token, email_change_token_new, email_change
)
SELECT
	'00000000-0000-0000-0000-000000000000', id, 'authenticated', 'authenticated', email,
	extensions.crypt('password123', extensions.gen_salt('bf')), now(),
	'{"provider": "email", "providers": ["email"]}', jsonb_build_object('name', name, 'role', role),
	now(), now(), '', '', '', ''
FROM (VALUES
	('10000000-0000-0000-0000-000000000001'::uuid, 'huang@example.com', 'Jensen Huang', 'professor'),
	('10000000-0000-0000-0000-000000000002'::uuid, 'rivera@example.com', 'Alex Rivera', 'professor'),
	('20000000-0000-0000-0000-000000000001'::uuid, 'jordan@example.com', 'Jordan Lee', 'student'),
	('20000000-0000-0000-0000-000000000002'::uuid, 'bob@example.com', 'Bob Ross', 'student'),
	('20000000-0000-0000-0000-000000000003'::uuid, 'marcus@example.com', 'Marcus Brown', 'student'),
	('20000000-0000-0000-0000-000000000004'::uuid, 'sofia@example.com', 'Sofia Garcia', 'student'),
	('20000000-0000-0000-0000-000000000005'::uuid, 'ethan@example.com', 'Ethan Kim', 'student')
) AS u (id, email, name, role);

INSERT INTO auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
SELECT
	id::text, id,
	jsonb_build_object('sub', id::text, 'email', email, 'email_verified', true),
	'email', now(), now(), now()
FROM auth.users
WHERE email LIKE '%@example.com';

INSERT INTO public."Classes" ("ClassID", "ProfessorID", "ClassName", "Description", "ClassCode") VALUES
	(1, '10000000-0000-0000-0000-000000000001', 'Intro to Programming', 'Variables, loops, and functions, one campus stop at a time.', 'a1b2c3d4e5'),
	(2, '10000000-0000-0000-0000-000000000002', 'Data Structures', 'Sequences, sets, and the algorithms that walk them.', 'f6e5d4c3b2');

INSERT INTO public."Enrollment" ("StudentID", "ClassID") VALUES
	('20000000-0000-0000-0000-000000000001', 1),
	('20000000-0000-0000-0000-000000000002', 1),
	('20000000-0000-0000-0000-000000000003', 1),
	('20000000-0000-0000-0000-000000000004', 1),
	('20000000-0000-0000-0000-000000000002', 2),
	('20000000-0000-0000-0000-000000000003', 2);

INSERT INTO public."Challenges" ("ChallengeID", "ClassID", "Title", "Description", "Points", "Hidden") VALUES
	(1, 1, 'Hello, Campus', 'Print exactly: Hello, Campus!', 10, false),
	(2, 1, 'Sum to 100', 'Print the sum of every whole number from 1 to 100.', 20, false),
	(3, 1, 'FizzBuzz', 'Print the numbers 1 to 15, one per line. Print Fizz instead of multiples of 3, Buzz instead of multiples of 5, and FizzBuzz instead of multiples of both.', 30, false),
	(4, 1, 'Reverse a Word', 'Print the word codequest backwards.', 20, false),
	(5, 1, 'Binary Year', 'Print 2026 in binary, with no prefix.', 50, true),
	(6, 2, 'Fibonacci', 'Print the first 10 Fibonacci numbers, starting from 0, separated by spaces.', 30, false),
	(7, 2, 'Primes Under 30', 'Print every prime number below 30, separated by spaces.', 40, false),
	(8, 2, 'Count the Vowels', 'Print how many vowels are in the phrase: location based learning', 20, false);

INSERT INTO public."Solutions" ("ChallengeID", "Solution") VALUES
	(1, 'Hello, Campus!'),
	(2, '5050'),
	(3, E'1\n2\nFizz\n4\nBuzz\nFizz\n7\n8\nFizz\nBuzz\n11\nFizz\n13\n14\nFizzBuzz'),
	(4, 'tseuqedoc'),
	(5, '11111101010'),
	(6, '0 1 1 2 3 5 8 13 21 34'),
	(7, '2 3 5 7 11 13 17 19 23 29'),
	(8, '9');

INSERT INTO public."Locations" ("ChallengeID", "Latitude", "Longitude", "Radius") VALUES
	(1, 42.359400, -83.071700, 300),
	(2, 42.360300, -83.070900, 150),
	(3, 42.358600, -83.072800, 150),
	(4, 42.361100, -83.073400, 75),
	(5, 42.357900, -83.069800, 75),
	(6, 42.360800, -83.069500, 150),
	(7, 42.358200, -83.074100, 150),
	(8, 42.362000, -83.071200, 300);

INSERT INTO public."TestCase" ("ChallengeID", "Input", "ExpectedOutput", "Score") VALUES
	(2, NULL, '5050', 20),
	(3, NULL, E'1\n2\nFizz\n4\nBuzz\nFizz\n7\n8\nFizz\nBuzz\n11\nFizz\n13\n14\nFizzBuzz', 30),
	(7, NULL, '2 3 5 7 11 13 17 19 23 29', 40);

INSERT INTO public."Submission" ("StudentID", "ChallengeID", "Language", "Code", "Output", "Score", "Status", "SubmittedAt", "Feedback") VALUES
	('20000000-0000-0000-0000-000000000001', 1, 'python',
		$code$print("Hello, Campus!")$code$,
		'Hello, Campus!', 10, 'correct', now() - interval '6 days', NULL),
	('20000000-0000-0000-0000-000000000001', 2, 'python',
		$code$print(sum(range(1, 101)))$code$,
		'5050', 20, 'correct', now() - interval '5 days', NULL),
	('20000000-0000-0000-0000-000000000001', 3, 'python',
		$code$for i in range(1, 16):
    if i % 15 == 0:
        print("FizzBuzz")
    elif i % 3 == 0:
        print("Fizz")
    elif i % 5 == 0:
        print("Buzz")
    else:
        print(i)$code$,
		E'1\n2\nFizz\n4\nBuzz\nFizz\n7\n8\nFizz\nBuzz\n11\nFizz\n13\n14\nFizzBuzz', 30, 'correct', now() - interval '4 days' + interval '20 minutes',
		'Nice fix. Checking 15 first is exactly why the order of the branches matters.'),
	('20000000-0000-0000-0000-000000000002', 1, 'java',
		$code$public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, Campus!");
    }
}$code$,
		'Hello, Campus!', 10, 'correct', now() - interval '6 days', NULL),
	('20000000-0000-0000-0000-000000000002', 4, 'javascript',
		$code$console.log("codequest".split("").reverse().join(""));$code$,
		'tseuqedoc', 20, 'correct', now() - interval '3 days', NULL),
	('20000000-0000-0000-0000-000000000002', 6, 'python',
		$code$a, b = 0, 1
nums = []
for _ in range(10):
    nums.append(a)
    a, b = b, a + b
print(*nums)$code$,
		'0 1 1 2 3 5 8 13 21 34', 30, 'correct', now() - interval '2 days', NULL),
	('20000000-0000-0000-0000-000000000002', 7, 'cpp',
		$code$#include <iostream>

int main() {
    for (int n = 1; n < 30; n++) {
        bool prime = true;
        for (int d = 2; d < n; d++) {
            if (n % d == 0) prime = false;
        }
        if (prime) std::cout << n << " ";
    }
    return 0;
}$code$,
		'1 2 3 5 7 11 13 17 19 23 29 ', 0, 'incorrect', now() - interval '1 day', NULL),
	('20000000-0000-0000-0000-000000000003', 1, 'python',
		$code$print("Hello, Campus!")$code$,
		'Hello, Campus!', 10, 'correct', now() - interval '5 days' + interval '5 minutes', NULL),
	('20000000-0000-0000-0000-000000000003', 8, 'python',
		$code$print(sum(c in "aeiou" for c in "location based learning"))$code$,
		'9', 20, 'correct', now() - interval '2 days', NULL);

SELECT setval(pg_get_serial_sequence('public."Classes"', 'ClassID'), max("ClassID")) FROM public."Classes";
SELECT setval(pg_get_serial_sequence('public."Challenges"', 'ChallengeID'), max("ChallengeID")) FROM public."Challenges";
SELECT setval(pg_get_serial_sequence('public."Solutions"', 'ChallengeID'), max("ChallengeID")) FROM public."Solutions";
