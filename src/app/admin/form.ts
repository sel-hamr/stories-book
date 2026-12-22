/** A trimmed text field of a submitted form; empty when absent. */
export const field = (formData: FormData, name: string) => String(formData.get(name) ?? "").trim();
