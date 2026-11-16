"use client";

import { useState } from "react";
import Image from "next/image";
import Button from "@/components/ui/buttons/Button";
import styles from "./UserProfileCard.module.css";

export type UserProfileCardData = {
  username: string;
  selfIntroduce: string | null;
  icon: string | null;
  likeCount: number;
  isLiked: boolean | null;
};

type UserProfileCardProps = {
  profile: UserProfileCardData;
  isLikePending: boolean;
  onToggleLike: () => void;
  onShowSchedule: () => void;
};

export default function UserProfileCard({
  profile,
  isLikePending,
  onToggleLike,
  onShowSchedule,
}: UserProfileCardProps) {
  const [hasImageError, setHasImageError] = useState(false);
  const iconSrc = profile.icon ? `data:image/jpeg;base64,${profile.icon}` : null;

  return (
    <div className={styles.profileGrid}>
      <div className={styles.details}>
        <section className={styles.field} aria-labelledby="profile-name-label">
          <h2 className={styles.label} id="profile-name-label">名前</h2>
          <div className={styles.valueBox}>
            <p className={styles.nameValue}>{profile.username}</p>
          </div>
        </section>

        <section className={styles.field} aria-labelledby="profile-introduction-label">
          <h2 className={styles.label} id="profile-introduction-label">自己紹介</h2>
          <div className={styles.introductionBox}>
            {profile.selfIntroduce ? (
              <p>{profile.selfIntroduce}</p>
            ) : (
              <p className={styles.emptyIntroduction}>自己紹介はありません</p>
            )}
          </div>
        </section>

        <div className={styles.actions}>
          <div className={styles.likeGroup}>
            <p className={styles.likeCount}>いいね数：{profile.likeCount}</p>
            {profile.isLiked !== null && (
              <Button
                type="button"
                className={styles.likeButton}
                onClick={onToggleLike}
                disabled={isLikePending}
                aria-busy={isLikePending}
              >
                {isLikePending ? "更新中…" : profile.isLiked ? "いいね解除" : "いいね"}
              </Button>
            )}
          </div>

          <Button
            type="button"
            className={styles.scheduleButton}
            onClick={onShowSchedule}
          >
            スケジュールを表示
          </Button>
        </div>
      </div>

      <div className={styles.avatarColumn}>
        {iconSrc && !hasImageError ? (
          <div className={styles.avatar}>
            <Image
              className={styles.avatarImage}
              src={iconSrc}
              alt={`${profile.username}のプロフィール画像`}
              fill
              sizes="(max-width: 760px) 220px, 320px"
              unoptimized
              onError={() => setHasImageError(true)}
            />
          </div>
        ) : (
          <div
            className={`${styles.avatar} ${styles.avatarFallback}`}
            role="img"
            aria-label={`${profile.username}のプロフィール画像はありません`}
          >
            画像
          </div>
        )}
      </div>
    </div>
  );
}
