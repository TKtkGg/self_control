import type { ReactNode } from "react";
import styles from "./ProfileContentLayout.module.css";

type ProfileContentLayoutProps = {
  title: ReactNode;
  details: ReactNode;
  avatar: ReactNode;
  isBusy?: boolean;
};

export default function ProfileContentLayout({
  title,
  details,
  avatar,
  isBusy = false,
}: ProfileContentLayoutProps) {
  return (
    <section
      className={styles.page}
      aria-labelledby="profile-content-title"
      aria-busy={isBusy}
    >
      <h1 className={styles.title} id="profile-content-title">
        {title}
      </h1>

      <div className={styles.content}>
        <div className={styles.details}>{details}</div>
        <div className={styles.avatar}>{avatar}</div>
      </div>
    </section>
  );
}
