import { minLength, object, pipe, rfcEmail, string } from "valibot";

export const LoginSchema = object({
  identifier: pipe(string("Please enter your email"), pipe(string(), rfcEmail("Please enter a valid email address"))),
  password: pipe(string("Please enter your password"), minLength(5, "Password must be at least 5 characters long")),
});
