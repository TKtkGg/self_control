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

const getLoginErrorMessage = (error: unknown) => {
  if (error instanceof TypeError) {
    return "通信に失敗しました。時間をおいて再度お試しください。";
  }

  if (error instanceof ApiClientError) {
    if (error.code === "INVALID_CREDENTIALS") {
      return "メールアドレスまたはパスワードが正しくありません。";
    }
    if (error.code === "LOGIN_RATE_LIMITED") {
      return "ログイン試行が多すぎます。時間をおいて再度お試しください。";
    }
  }

  // Keep unexpected backend details out of the user-facing toast.
  return "ログインに失敗しました。入力内容を確認して、再度お試しください。";
};

export default function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const submittingRef = useRef(false);
  const router = useRouter();
  const { refreshAlarm } = useAlarmRefresh();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submittingRef.current) return;

    submittingRef.current = true;
    setIsSubmitting(true);
    setToast(null);

    try {
      await apiAuthPost("/api/auth/login", { email, password });
      refreshAlarm();
      router.push("/home");
    } catch (error: unknown) {
      setToast(getLoginErrorMessage(error));
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Toast message={toast} onClose={() => setToast(null)} />

      <form className={styles.form} onSubmit={handleSubmit} aria-busy={isSubmitting}>
        <FormField className={styles.fieldGroup} id="login-email" label="メールアドレス">
          <div className={styles.inputFrame}>
            <input
              className={styles.input}
              id="login-email"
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
            id="login-password"
            name="password"
            label="パスワード"
            autoComplete="current-password"
            placeholder="パスワードを入力"
            value={password}
            onChange={setPassword}
            required
            variant="login"
          />
        </div>

        <div className={styles.actions}>
          <Button
            className={styles.loginButton}
            type="submit"
            disabled={isSubmitting}
            variant="primary"
          >
            ログイン
          </Button>
          <ButtonLink className={styles.cancelButton} href="/" variant="cancel">
            キャンセル
          </ButtonLink>
        </div>
      </form>
    </>
  );
}
