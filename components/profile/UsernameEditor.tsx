"use client";

import { Check, LoaderCircle, Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/lib/use-language";

export default function UsernameEditor({ initialName, fallbackName }: { initialName: string; fallbackName: string }) {
  const router = useRouter();
  const { language } = useLanguage();
  const zh = language === "zh";
  const inputRef = useRef<HTMLInputElement>(null);
  const submittingRef = useRef(false);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(initialName);
  const [savedName, setSavedName] = useState(initialName);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  function cancel() {
    if (submittingRef.current) return;
    setName(savedName);
    setEditing(false);
    setError("");
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    const trimmed = name.trim();
    if (Array.from(trimmed).length < 2 || Array.from(trimmed).length > 40 || /[\u0000-\u001f\u007f]/u.test(trimmed)) {
      setError(zh ? "用户名需为 2–40 个字符，且不能包含控制字符。" : "Username must be 2–40 characters without control characters.");
      return;
    }
    submittingRef.current = true;
    setSaving(true);
    setError("");
    setSuccess(false);
    try {
      const response = await fetch("/api/profile/name", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      if (!response.ok) throw new Error();
      setSavedName(trimmed);
      setName(trimmed);
      setEditing(false);
      setSuccess(true);
      router.refresh();
    } catch {
      setError(zh ? "保存失败，请重试。" : "Could not save your username. Please try again.");
    } finally {
      submittingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="relative min-w-0">
      {editing ? (
        <form onSubmit={save} onKeyDown={(event) => { if (event.key === "Escape") cancel(); }} className="flex flex-wrap items-center gap-2">
          <label htmlFor="profile-username" className="sr-only">{zh ? "用户名" : "Username"}</label>
          <input ref={inputRef} id="profile-username" name="username" autoComplete="nickname" value={name} onChange={(event) => { setName(event.target.value); setError(""); }} maxLength={40} aria-invalid={Boolean(error)} aria-describedby={error ? "profile-username-error" : undefined} disabled={saving} className="h-9 min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:opacity-60" />
          <button type="submit" disabled={saving} className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-600 px-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60">
            {saving && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />}
            {saving ? (zh ? "保存中…" : "Saving…") : (zh ? "保存" : "Save")}
          </button>
          <button type="button" disabled={saving} onClick={cancel} className="h-9 rounded-md border border-slate-300 px-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:opacity-50">{zh ? "取消" : "Cancel"}</button>
        </form>
      ) : (
        <div className="flex min-w-0 items-center gap-1">
          <h2 className="min-w-0 truncate text-base font-semibold">{savedName || fallbackName}</h2>
          <button type="button" title={zh ? "修改用户名" : "Edit username"} aria-label={zh ? "修改用户名" : "Edit username"} onClick={() => { setName(savedName || fallbackName); setError(""); setSuccess(false); setEditing(true); }} className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-transparent text-blue-600 transition-colors hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2">
            <Pencil aria-hidden="true" className="h-4 w-4" />
          </button>
          {success && <span role="status" className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-emerald-700"><Check aria-hidden="true" className="h-3.5 w-3.5" />{zh ? "已保存" : "Saved"}</span>}
        </div>
      )}
      {error && <p id="profile-username-error" role="alert" className="mt-1 text-sm text-red-700">{error}</p>}
    </div>
  );
}
