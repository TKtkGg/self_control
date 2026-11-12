import { Zen_Kaku_Gothic_New } from "next/font/google";
import SignUpForm from "./SignUpForm";
import styles from "./page.module.css";

const zenKakuGothicNew = Zen_Kaku_Gothic_New({
  weight: "700",
  subsets: ["latin"],
  display: "swap",
});

export default function SignUpPage() {
  return (
    <main className={`${styles.page} ${zenKakuGothicNew.className}`}>
      <h1 className={styles.appTitle}>Self Control</h1>

      <section className={styles.panel} aria-labelledby="signup-title">
        <h2 className={styles.panelTitle} id="signup-title">
          新規アカウント登録
        </h2>
        <SignUpForm />
      </section>
    </main>
  );
}
