import { useMessages } from "../../i18n/client";

export type AuthError = { code?: string; message?: string } | null;

/** Turns a Better Auth error code into a Parent-facing sentence in the UI language. */
export function useAuthErrorMessage() {
  const { errors } = useMessages().auth;
  return (error: AuthError): string => {
    if (!error) return "";
    const known = error.code && Object.hasOwn(errors, error.code);
    return known ? errors[error.code as keyof typeof errors] : errors.fallback;
  };
}
