import Link from "next/link";
import { Zen_Kaku_Gothic_New } from "next/font/google";
import styles from "./page.module.css";

const zenKakuGothicNew = Zen_Kaku_Gothic_New({
  weight: "700",
  subsets: ["latin"],
  display: "swap",
});

export default function TitlePage() {
  return (
    <main className={`${styles.page} ${zenKakuGothicNew.className}`}>
      <div className={styles.content}>
        <h1 className={styles.title}>Self Control</h1>
        <nav className={styles.actions} aria-label="アカウント操作">
          <Link className={styles.actionLink} href="/signup">
            新規アカウント登録
          </Link>
          <Link className={styles.actionLink} href="/login">
            ログイン
          </Link>
        </nav>
      </div>
    </main>
  );
}
