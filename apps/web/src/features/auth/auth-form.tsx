"use client";

import { useActionState, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  loginFormAction,
  registerFormAction,
  resetPasswordFormAction,
  updatePasswordFormAction,
  type AuthResult,
} from "./actions";

export type AuthMode = "login" | "register" | "reset" | "updatePassword";

type RegCatalog = {
  universities: { id: string; name_sl: string; name_en: string }[];
  faculties: { id: string; name_sl: string; name_en: string; university_id: string }[];
  programs: {
    id: string;
    name_sl: string;
    name_en: string;
    faculty_id: string;
    code: string | null;
  }[];
  offers: {
    id: string;
    program_id: string;
    subject_id: string;
    study_year: number;
    semester: string;
    kind: string;
    track_code: string | null;
    subject: { name_sl: string; name_en: string; code: string | null };
  }[];
};

export function AuthForm({
  mode,
  initialError,
  nextPath,
  catalog,
}: {
  mode: AuthMode;
  initialError?: string;
  nextPath?: string;
  catalog?: RegCatalog;
}) {
  const t = useTranslations("Auth");
  const ct = useTranslations("Catalog");
  const pt = useTranslations("Profile");
  const locale = useLocale();
  const [university, setUniversity] = useState("");
  const [faculty, setFaculty] = useState("");
  const [program, setProgram] = useState("");
  const [search, setSearch] = useState("");
  const [registerStep, setRegisterStep] = useState(0);
  const [displayName, setDisplayName] = useState("");
  const displayNameRef = useRef<HTMLInputElement>(null);

  const name = (item: { name_sl: string; name_en: string }) =>
    locale === "sl" ? item.name_sl : item.name_en;
  const offers = (catalog?.offers ?? []).filter((item) => item.program_id === program);
  const action =
    mode === "login"
      ? loginFormAction.bind(null, locale, nextPath)
      : mode === "register"
        ? registerFormAction.bind(null, locale, nextPath)
        : mode === "reset"
          ? resetPasswordFormAction.bind(null, locale)
          : updatePasswordFormAction;
  const [result, formAction, pending] = useActionState(action, {
    error: initialError,
  } as AuthResult);

  return (
    <form action={formAction} className="grid gap-5">
      {mode === "register" && (
        <p className="text-sm font-semibold text-primary">
          {t(registerStep === 0 ? "registrationStep1" : "registrationStep2")}
        </p>
      )}

      {mode === "register" && registerStep === 0 && (
        <>
          <div className="field">
            <Label htmlFor="displayName">{t("name")}</Label>
            <Input
              ref={displayNameRef}
              id="displayName"
              name="displayName"
              autoComplete="name"
              minLength={2}
              maxLength={80}
              required
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
            />
          </div>
          <Button
            size="lg"
            type="button"
            onClick={() => {
              if (displayNameRef.current?.reportValidity()) setRegisterStep(1);
            }}
          >
            {t("continue")}
          </Button>
        </>
      )}

      {mode === "register" && registerStep === 1 && (
        <>
          <input type="hidden" name="displayName" value={displayName} />
          {catalog && (
            <fieldset className="grid gap-4 rounded-2xl border p-4">
              <legend className="px-2 text-sm font-semibold">{ct("studyInfo")}</legend>
              <div className="field">
                <Label htmlFor="reg-university">{ct("university")}</Label>
                <select
                  id="reg-university"
                  className="select"
                  name="universityId"
                  required
                  value={university}
                  onChange={(event) => {
                    setUniversity(event.target.value);
                    setFaculty("");
                    setProgram("");
                  }}
                >
                  <option value="">{ct("choose")}</option>
                  {catalog.universities.map((item) => (
                    <option key={item.id} value={item.id}>
                      {name(item)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <Label htmlFor="reg-faculty">{ct("faculty")}</Label>
                <select
                  id="reg-faculty"
                  className="select"
                  name="facultyId"
                  required
                  value={faculty}
                  onChange={(event) => {
                    setFaculty(event.target.value);
                    setProgram("");
                  }}
                  disabled={!university}
                >
                  <option value="">{ct("choose")}</option>
                  {catalog.faculties
                    .filter((item) => item.university_id === university)
                    .map((item) => (
                      <option key={item.id} value={item.id}>
                        {name(item)}
                      </option>
                    ))}
                </select>
              </div>
              <div className="field">
                <Label htmlFor="reg-program">{ct("program")}</Label>
                <select
                  id="reg-program"
                  className="select"
                  name="programId"
                  required
                  value={program}
                  onChange={(event) => setProgram(event.target.value)}
                  disabled={!faculty}
                >
                  <option value="">{ct("choose")}</option>
                  {catalog.programs
                    .filter((item) => item.faculty_id === faculty)
                    .map((item) => (
                      <option key={item.id} value={item.id}>
                        {name(item)}{item.code ? ` (${item.code})` : ""}
                      </option>
                    ))}
                </select>
              </div>

              {!!offers.length && (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="field text-sm">
                      {ct("currentYear")}
                      <select className="select" name="studyYear" defaultValue="">
                        <option value="">{pt("year")}</option>
                        {[1, 2, 3].map((year) => (
                          <option key={year} value={year}>
                            {pt("yearOption", { year })}
                          </option>
                        ))}
                      </select>
                    </label>
                    {catalog.programs.find((item) => item.id === program)?.code === "BU80" && (
                      <label className="field text-sm">
                        {pt("track")}
                        <select className="select" name="studyTrack" defaultValue="">
                          <option value="">{pt("allTracks")}</option>
                          <option value="BU81">{pt("informationSystems")}</option>
                          <option value="BU82">{pt("informationSecurity")}</option>
                        </select>
                      </label>
                    )}
                  </div>
                  <div className="field">
                    <Label htmlFor="reg-subject-search">{ct("chooseSubjects")}</Label>
                    <Input
                      id="reg-subject-search"
                      placeholder={pt("subjectSearch")}
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                    />
                  </div>
                  {[1, 2, 3].map((year) => (
                    <details
                      key={year}
                      open={search.trim().length > 0}
                      className="rounded-xl border p-3"
                    >
                      <summary className="cursor-pointer font-semibold">
                        {pt("yearOption", { year })}
                      </summary>
                      <div className="mt-3 grid gap-2">
                      {[
                        ...new Map(
                          offers
                            .filter(
                              (item) =>
                                item.study_year === year &&
                                name(item.subject)
                                  .toLocaleLowerCase(locale)
                                  .includes(search.toLocaleLowerCase(locale)),
                            )
                            .map((item) => [item.subject_id, item]),
                        ).values(),
                      ].map((item) => (
                        <label
                          key={item.subject_id}
                          className="flex items-center gap-3 rounded-xl border p-3 text-sm"
                        >
                          <input
                            className="size-4 accent-primary"
                            type="checkbox"
                            name="subjectIds"
                            value={item.subject_id}
                          />
                          <span>
                            {name(item.subject)}{" "}
                            <span className="text-xs text-muted-foreground">
                              {item.subject.code} ·{" "}
                              {item.kind === "elective"
                                ? pt("elective")
                                : item.kind === "track"
                                  ? pt("trackSpecific")
                                  : pt("required")}
                            </span>
                          </span>
                        </label>
                      ))}
                      </div>
                    </details>
                  ))}
                  <p className="text-xs text-muted-foreground">{ct("allYearsHelp")}</p>
                </>
              )}
              {!offers.length && program && (
                <p className="text-sm text-muted-foreground">{ct("noSubjectList")}</p>
              )}
            </fieldset>
          )}

          <div className="field">
            <Label htmlFor="email">{t("email")}</Label>
            <Input id="email" name="email" type="email" autoComplete="email" required />
          </div>
          <div className="field">
            <Label htmlFor="password">{t("password")}</Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
            />
            <p className="text-sm text-muted-foreground">{t("passwordHint")}</p>
          </div>

          {result.error && (
            <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
              {t(result.error)}
            </p>
          )}
          {result.success && (
            <p role="status" className="rounded-xl bg-primary/10 p-3 text-sm">
              {t(result.success)}
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setRegisterStep(0)}
              disabled={pending}
            >
              {t("back")}
            </Button>
            <Button size="lg" type="submit" disabled={pending}>
              {t(pending ? "busy" : mode)}
            </Button>
          </div>
        </>
      )}

      {mode !== "register" && (
        <>
          {mode !== "updatePassword" && (
            <div className="field">
              <Label htmlFor="email">{t("email")}</Label>
              <Input id="email" name="email" type="email" autoComplete="email" required />
            </div>
          )}
          {mode !== "reset" && (
            <div className="field">
              <Label htmlFor="password">
                {t(mode === "updatePassword" ? "newPassword" : "password")}
              </Label>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                minLength={mode === "login" ? undefined : 8}
                required
              />
              {mode !== "login" && (
                <p className="text-sm text-muted-foreground">{t("passwordHint")}</p>
              )}
            </div>
          )}
          {result.error && (
            <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
              {t(result.error)}
            </p>
          )}
          {result.success && (
            <p role="status" className="rounded-xl bg-primary/10 p-3 text-sm">
              {t(result.success)}
            </p>
          )}
          <Button size="lg" type="submit" disabled={pending}>
            {t(pending ? "busy" : mode)}
          </Button>
        </>
      )}

      {mode === "login" && (
        <>
          <Link className="text-center text-sm underline underline-offset-4" href="/reset-password">
            {t("forgot")}
          </Link>
          <p className="text-center text-sm text-muted-foreground">
            {t("noAccount")} {" "}
            <Link
              href={nextPath ? `/register?next=${encodeURIComponent(nextPath)}` : "/register"}
              className="font-semibold text-primary"
            >
              {t("register")}
            </Link>
          </p>
        </>
      )}
      {mode === "register" && (
        <p className="text-center text-sm text-muted-foreground">
          {t("hasAccount")} {" "}
          <Link
            href={nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login"}
            className="font-semibold text-primary"
          >
            {t("login")}
          </Link>
        </p>
      )}
      {mode === "reset" && (
        <Link className="text-center text-sm underline" href="/login">
          {t("login")}
        </Link>
      )}
      {result.success && mode === "updatePassword" && (
        <Link href="/dashboard">{t("continue")}</Link>
      )}
    </form>
  );
}
