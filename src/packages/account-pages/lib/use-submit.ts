import { type FormEvent, useState } from "react";
import { type AuthError, useAuthErrorMessage } from "./auth-error";

type AuthResult = { error: AuthError };

/**
 * Form submit state for one auth call: reads the form fields, shows a busy state and turns a
 * Better Auth error into a Parent-facing sentence.
 */
export function useSubmit(
  action: (fields: Record<string, string>) => Promise<AuthResult>,
  onSuccess: (fields: Record<string, string>) => void,
) {
  const authErrorMessage = useAuthErrorMessage();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const fields = Object.fromEntries([...data].map(([key, value]) => [key, String(value)]));
    setBusy(true);
    setError("");
    try {
      const result = await action(fields);
      if (result.error) setError(authErrorMessage(result.error));
      else onSuccess(fields);
    } catch {
      setError(authErrorMessage({}));
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, setError, onSubmit };
}
