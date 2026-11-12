"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAlarmRefresh } from "@/components/AlarmProvider";
import { apiAuthPost } from "@/lib/apiClient";
import styles from "./page.module.css";

type LoginToast = {
  message: string;
};

export default function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState<LoginToast | null>(null);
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

    submittingRef.current = true;
    setIsSubmitting(true);
    setToast(null);

    try {
      await apiAuthPost("/api/auth/login", { email, password });
      refreshAlarm();
      router.push("/home");
    } catch (error: unknown) {
      const message = error instanceof TypeError
        ? "通信に失敗しました。時間をおいて再度お試しください。"
        : error instanceof Error
          ? error.message
          : "ログインに失敗しました。";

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

      <form className={styles.form} onSubmit={handleSubmit} aria-busy={isSubmitting}>
        <div className={styles.fieldGroup}>
          <label className={styles.fieldLabel} htmlFor="login-email">
            メールアドレス
          </label>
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
        </div>

        <div className={`${styles.fieldGroup} ${styles.passwordGroup}`}>
          <label className={styles.fieldLabel} htmlFor="login-password">
            パスワード
          </label>
          <div className={styles.inputFrame}>
            <input
              className={`${styles.input} ${styles.passwordInput}`}
              id="login-password"
              name="password"
              type={isPasswordVisible ? "text" : "password"}
              autoComplete="current-password"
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

        <div className={styles.actions}>
          <button className={styles.loginButton} type="submit" disabled={isSubmitting}>
            ログイン
          </button>
          <Link className={styles.cancelButton} href="/">
            キャンセル
          </Link>
        </div>
      </form>
    </>
  );
}
