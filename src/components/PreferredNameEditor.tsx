"use client";

import { FormEvent, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

export function PreferredNameEditor({
  initialDisplayName,
}: {
  initialDisplayName: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(initialDisplayName);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSaved(false);
    startTransition(async () => {
      const res = await fetch("/api/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName: value }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save preferred name");
        return;
      }
      setSaved(true);
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={onSubmit}
      className="rise rise-delay-2 mt-8 max-w-md border-y border-[var(--line)] py-6"
    >
      <label className="label" htmlFor="preferred-first-name">
        Preferred first name
      </label>
      <p className="mb-3 text-sm text-[var(--ink-soft)]">
        Used in the greeting and bot hellos. Change this if it still shows the
        first word of your full name.
      </p>
      <div className="flex flex-wrap gap-2">
        <input
          id="preferred-first-name"
          className="input max-w-[16rem]"
          value={value}
          maxLength={64}
          onChange={(e) => {
            setValue(e.target.value);
            setSaved(false);
          }}
          disabled={pending}
        />
        <button type="submit" className="btn-primary" disabled={pending || !value.trim()}>
          {pending ? "Saving…" : "Save"}
        </button>
      </div>
      {error ? (
        <p className="mt-2 text-sm text-[var(--warn)]" role="alert">
          {error}
        </p>
      ) : null}
      {saved ? (
        <p className="mt-2 text-sm text-[var(--teal-deep)]" role="status">
          Saved. Refresh shows the new greeting.
        </p>
      ) : null}
    </form>
  );
}
