"use client";
import { useState } from "react";

export default function CopyEmail({ email, label, done, className }: { email: string; label: string; done: string; className?: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(email);
          setOk(true);
          setTimeout(() => setOk(false), 2200);
        } catch {
          window.getSelection()?.selectAllChildren(document.getElementById("email") as Node);
        }
      }}
    >
      <span aria-live="polite">{ok ? done : label}</span>
    </button>
  );
}
