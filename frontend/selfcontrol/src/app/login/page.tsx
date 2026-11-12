import { Zen_Kaku_Gothic_New } from "next/font/google";
import styles from "./page.module.css";
import LoginForm from "./LoginForm";

const zenKakuGothicNew = Zen_Kaku_Gothic_New({
  weight: "700",
  subsets: ["latin"],
  display: "swap",
});

export default function LoginPage() {
  return (
    <main className={`${styles.page} ${zenKakuGothicNew.className}`}>
      <h1 className={styles.appTitle}>Self Control</h1>

      <section className={styles.panel} aria-labelledby="login-title">
        <h2 className={styles.panelTitle} id="login-title">
          ログイン
        </h2>
        <LoginForm />
      </section>
    </main>
  );
}
