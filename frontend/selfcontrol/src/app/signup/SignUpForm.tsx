"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAlarmRefresh } from "@/components/AlarmProvider";
import { apiAuthPost } from "@/lib/apiClient";
import styles from "./page.module.css";

type SignUpToast = {
  message: string;
};

export default function SignUpForm() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isPasswordConfirmVisible, setIsPasswordConfirmVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState<SignUpToast | null>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const submittingRef = useRef(false);
  const router = useRouter();
  const { refreshAlarm } = useAlarmRefresh();

  useEffect(() => {
    if (!toast) return;

    const timerId = window.setTimeout(() => {
      setToast(null);
    }, 5000);

    return () => window.clearTimeout(timerId);
  }, [toast]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submittingRef.current) return;

    setToast(null);

    if (!username.trim() || !email.trim() || !password || !passwordConfirm) {
      setToast({ message: "すべての項目を入力してください。" });
      return;
    }

    if (!emailInputRef.current?.validity.valid) {
      setToast({ message: "メールアドレスの形式を確認してください。" });
      emailInputRef.current?.focus();
      return;
    }

    if (password !== passwordConfirm) {
      setToast({ message: "パスワードが一致しません。" });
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
      const message = error instanceof TypeError
        ? "通信に失敗しました。時間をおいて再度お試しください。"
        : error instanceof Error && /[\u3040-\u30ff\u3400-\u9fff]/.test(error.message)
          ? error.message
          : "登録に失敗しました。入力内容を確認して、再度お試しください。";

      setToast({ message });
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {toast && (
        <div className={styles.toast} role="alert" aria-live="assertive">
          <p>{toast.message}</p>
          <button
            className={styles.toastClose}
            type="button"
            aria-label="通知を閉じる"
            onClick={() => setToast(null)}
          >
            ×
          </button>
        </div>
      )}

      <form
        className={styles.form}
        onSubmit={handleSubmit}
        aria-busy={isSubmitting}
        noValidate
      >
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel} htmlFor="signup-username">
            名前
          </label>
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
        </div>

        <div className={`${styles.fieldGroup} ${styles.emailGroup}`}>
          <label className={styles.fieldLabel} htmlFor="signup-email">
            メールアドレス
          </label>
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
        </div>

        <div className={`${styles.fieldGroup} ${styles.passwordGroup}`}>
          <label className={styles.fieldLabel} htmlFor="signup-password">
            パスワード
          </label>
          <div className={styles.inputFrame}>
            <input
              className={`${styles.input} ${styles.passwordInput}`}
              id="signup-password"
              name="password"
              type={isPasswordVisible ? "text" : "password"}
              autoComplete="new-password"
              placeholder="パスワードを入力"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            <button
              className={styles.visibilityToggle}
              type="button"
              aria-label={isPasswordVisible ? "パスワードを隠す" : "パスワードを表示"}
              aria-pressed={isPasswordVisible}
              onClick={() => setIsPasswordVisible((visible) => !visible)}
            >
              <span
                className={`${styles.eyeIcon} ${
                  isPasswordVisible ? styles.eyeOpenIcon : styles.eyeClosedIcon
                }`}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        <div className={`${styles.fieldGroup} ${styles.confirmGroup}`}>
          <label className={styles.fieldLabel} htmlFor="signup-password-confirm">
            パスワード（確認用）
          </label>
          <div className={styles.inputFrame}>
            <input
              className={`${styles.input} ${styles.passwordInput}`}
              id="signup-password-confirm"
              name="passwordConfirm"
              type={isPasswordConfirmVisible ? "text" : "password"}
              autoComplete="new-password"
              placeholder="パスワードを入力"
              value={passwordConfirm}
              onChange={(event) => setPasswordConfirm(event.target.value)}
              required
            />
            <button
              className={styles.visibilityToggle}
              type="button"
              aria-label={isPasswordConfirmVisible ? "パスワードを隠す" : "パスワードを表示"}
              aria-pressed={isPasswordConfirmVisible}
              onClick={() => setIsPasswordConfirmVisible((visible) => !visible)}
            >
              <span
                className={`${styles.eyeIcon} ${
                  isPasswordConfirmVisible ? styles.eyeOpenIcon : styles.eyeClosedIcon
                }`}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        <div className={styles.actions}>
          <button
            className={styles.signupButton}
            type="submit"
            disabled={isSubmitting}
            aria-live="polite"
          >
            {isSubmitting ? "登録中..." : "登録"}
          </button>
          <Link className={styles.cancelButton} href="/">
            キャンセル
          </Link>
        </div>
      </form>
    </>
  );
}
