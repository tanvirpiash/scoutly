import { forward, InferOutput, minLength, object, partialCheck, pipe, rfcEmail, string } from "valibot";

export const registrationSchema = pipe(
  object({
    name: pipe(string("Please enter your name"), minLength(5, "Name must be at least 5 characters long")),
    email: pipe(string("Email field cant be empty"), rfcEmail("Input must be a valid email")),
    password: pipe(string("Please enter your password"), minLength(8, "Password must be at least 8 characters long")),
    confirm_password: pipe(
      string("Please enter your password"),
      minLength(8, "Password must be at least 8 characters long"),
    ),
  }),
  forward(
    partialCheck(
      [["password"], ["confirm_password"]],
      (input) => input.password === input.confirm_password,
      "Passwords do not match",
    ),
    ["confirm_password"],
  ),
);

export type registrationType = InferOutput<typeof registrationSchema>;
