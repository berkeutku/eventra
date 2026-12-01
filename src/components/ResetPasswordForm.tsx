"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  resetPasswordAction,
  type ResetField,
  type ResetState,
} from "@/app/parolami-unuttum/actions";

const initialState: ResetState = {};

const inputClass =
  "mt-2 w-full rounded-xl border bg-white px-4 py-3 text-base text-ink placeholder:text-muted/60";

function Field({
  id,
  label,
  type,
  autoComplete,
  placeholder,
  defaultValue,
  error,
  mono = false,
}: {
  id: ResetField;
  label: string;
  type: string;
  autoComplete: string;
  placeholder?: string;
  defaultValue?: string;
  error?: string;
  mono?: boolean;
}) {
  return (
    <div>
      <label htmlFor={`rp-${id}`} className="block text-sm font-bold text-ink">
        {label}
      </label>
      <input
        id={`rp-${id}`}
        name={id}
        type={type}
        autoComplete={autoComplete}
        placeholder={placeholder}
        defaultValue={defaultValue}
        spellCheck={false}
        aria-invalid={error ? true : undefined}
        className={`${inputClass} ${mono ? "font-mono uppercase" : ""} ${
          error ? "border-coral" : "border-line"
        }`}
      />
      {error && (
        <p role="alert" className="mt-2 text-sm font-medium text-coral-ink">
          {error}
        </p>
      )}
    </div>
  );
}

export default function ResetPasswordForm() {
  const [state, formAction, pending] = useActionState(
    resetPasswordAction,
    initialState,
  );
  const errors = state.errors ?? {};

  return (
    <form
      action={formAction}
      noValidate
      className="mt-8 space-y-5 rounded-3xl bg-white p-8 shadow-sm ring-1 ring-black/5"
    >
      {state.message && (
        <p role="alert" className="rounded-2xl bg-peach p-4 text-sm font-medium text-coral-ink">
          {state.message}
        </p>
      )}

      <Field
        id="email"
        label="E-posta"
        type="email"
        autoComplete="email"
        placeholder="ornek@eposta.com"
        defaultValue={state.values?.email}
        error={errors.email}
      />
      <Field
        id="code"
        label="Kurtarma kodu"
        type="text"
        autoComplete="off"
        placeholder="ABCD-EFGH-JKLM-NPQR"
        error={errors.code}
        mono
      />
      <Field
        id="next"
        label="Yeni parola"
        type="password"
        autoComplete="new-password"
        error={errors.next}
      />
      <Field
        id="confirm"
        label="Yeni parola (tekrar)"
        type="password"
        autoComplete="new-password"
        error={errors.confirm}
      />

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-full bg-violet px-6 py-3.5 text-base font-bold text-white transition-colors hover:bg-sky disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Kaydediliyor…" : "Yeni parolayı kaydet"}
      </button>

      <p className="text-center text-sm text-muted">
        Parolanı hatırladın mı?{" "}
        <Link href="/giris" className="font-bold text-violet hover:underline">
          Giriş yap
        </Link>
      </p>
    </form>
  );
}
