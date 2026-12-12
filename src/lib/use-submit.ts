import { useState, type FormEvent } from "react";
import { readForm, saveSubmission, type Kind } from "./submit";

async function submitRequest(kind: Kind, form: HTMLFormElement, data: Record<string, unknown>) {
  if (kind !== "booking" && kind !== "consultation") {
    await saveSubmission(kind, data);
    return;
  }

  const body = new FormData();
  body.set("kind", kind);
  body.set("data", JSON.stringify(data));
  for (const input of form.querySelectorAll<HTMLInputElement>('input[type="file"]')) {
    for (const file of Array.from(input.files ?? [])) body.append("files", file);
  }

  const response = await fetch("/api/public/attachments", { method: "POST", body });
  if (!response.ok) throw new Error("Request submission failed");
}

export function useSubmit(kind: Kind, extra?: () => Record<string, unknown>) {
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setLoading(true); setError(null);
    try {
      await submitRequest(kind, form, { ...readForm(form), ...(extra?.() ?? {}) });
      setDone(true);
    } catch (err) {
      console.error(err);
      setError("تعذر إرسال الطلب، يرجى المحاولة مرة أخرى أو التواصل عبر واتساب.");
    } finally { setLoading(false); }
  };
  return { done, loading, error, onSubmit };
}
