"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAlarmRefresh } from "@/components/alarm/AlarmProvider";
import FormField from "@/components/forms/FormField";
import PasswordField from "@/components/forms/PasswordField";
import Toast from "@/components/feedback/Toast";
import Button from "@/components/ui/buttons/Button";
import ButtonLink from "@/components/ui/buttons/ButtonLink";
import { ApiClientError, apiAuthPost } from "@/lib/apiClient";
import styles from "./page.module.css";

const genericSignupError = "登録に失敗しました。入力内容を確認して、再度お試しください。";

const getSignupErrorMessage = (error: unknown) => {
  if (error instanceof TypeError) {
    return "通信に失敗しました。時間をおいて再度お試しください。";
  }

  if (!(error instanceof ApiClientError)) {
    return genericSignupError;
  }

  if (error.code === "PASSWORD_CONFIRMATION_MISMATCH") {
    return "パスワードが一致しません。";
  }

  if (error.code === "VALIDATION_ERROR") {
    const invalidFields = new Set(error.errors.map(({ field }) => field));

    if (invalidFields.has("password")) {
      return "パスワードは8〜64文字で、英字と数字をそれぞれ1文字以上含めてください。";
    }
    if (invalidFields.has("email")) {
      return "メールアドレスの形式を確認してください。";
    }
    if (invalidFields.has("username")) {
      return "名前は20文字以内で入力してください。";
    }
    if (invalidFields.has("passwordConfirm")) {
      return "確認用パスワードを入力してください。";
    }
  }

  // Duplicate-email and unexpected server errors intentionally use the same
  // generic message so backend details are not exposed in the UI.
  return genericSignupError;
};

export default function SignUpForm() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const submittingRef = useRef(false);
  const router = useRouter();
  const { refreshAlarm } = useAlarmRefresh();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submittingRef.current) return;

    setToast(null);

    if (!username.trim() || !email.trim() || !password || !passwordConfirm) {
      setToast("すべての項目を入力してください。");
      return;
    }

    if (!emailInputRef.current?.validity.valid) {
      setToast("メールアドレスの形式を確認してください。");
      emailInputRef.current?.focus();
      return;
    }

    if (password !== passwordConfirm) {
      setToast("パスワードが一致しません。");
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      await apiAuthPost("/api/auth/signup", {
        username: username.trim(),
        email: email.trim(),
        password,
        passwordConfirm,
      });
      refreshAlarm();
      router.push("/home");
    } catch (error: unknown) {
      setToast(getSignupErrorMessage(error));
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Toast message={toast} onClose={() => setToast(null)} />

      <form
        className={styles.form}
        onSubmit={handleSubmit}
        aria-busy={isSubmitting}
        noValidate
      >
        <FormField className={styles.fieldGroup} id="signup-username" label="名前">
          <div className={styles.inputFrame}>
            <input
              className={styles.input}
              id="signup-username"
              name="username"
              type="text"
              autoComplete="username"
              placeholder="名前を入力"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              required
            />
          </div>
        </FormField>

        <FormField
          className={`${styles.fieldGroup} ${styles.emailGroup}`}
          id="signup-email"
          label="メールアドレス"
        >
          <div className={styles.inputFrame}>
            <input
              ref={emailInputRef}
              className={styles.input}
              id="signup-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="メールアドレスを入力"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>
        </FormField>

        <div className={`${styles.fieldGroup} ${styles.passwordGroup}`}>
          <PasswordField
            id="signup-password"
            name="password"
            label="パスワード"
            autoComplete="new-password"
            placeholder="パスワードを入力"
            value={password}
            onChange={setPassword}
            required
            variant="signup"
          />
        </div>

        <div className={`${styles.fieldGroup} ${styles.confirmGroup}`}>
          <PasswordField
            id="signup-password-confirm"
            name="passwordConfirm"
            label="パスワード（確認用）"
            autoComplete="new-password"
            placeholder="パスワードを入力"
            value={passwordConfirm}
            onChange={setPasswordConfirm}
            required
            variant="signup"
          />
        </div>

        <div className={styles.actions}>
          <Button
            className={styles.signupButton}
            type="submit"
            disabled={isSubmitting}
            aria-live="polite"
            variant="primary"
          >
            {isSubmitting ? "登録中..." : "登録"}
          </Button>
          <ButtonLink className={styles.cancelButton} href="/" variant="cancel">
            キャンセル
          </ButtonLink>
        </div>
      </form>
    </>
  );
}
