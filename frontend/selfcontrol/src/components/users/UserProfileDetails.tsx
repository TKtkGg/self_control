import Button from "@/components/ui/buttons/Button";
import ProfileField from "@/components/profile/ProfileField";
import styles from "./UserProfileDetails.module.css";

export type UserProfileDetailsData = {
  username: string;
  selfIntroduce: string | null;
  likeCount: number;
  isLiked: boolean | null;
};

type UserProfileDetailsProps = {
  profile: UserProfileDetailsData;
  isLikePending: boolean;
  onToggleLike: () => void;
  onShowSchedule: () => void;
};

export default function UserProfileDetails({
  profile,
  isLikePending,
  onToggleLike,
  onShowSchedule,
}: UserProfileDetailsProps) {
  return (
    <>
      <ProfileField label="名前" variant="single">
        <p>{profile.username}</p>
      </ProfileField>

      <ProfileField label="自己紹介" variant="multiline">
        {profile.selfIntroduce ? (
          <p>{profile.selfIntroduce}</p>
        ) : (
          <p className={styles.emptyIntroduction}>自己紹介はありません</p>
        )}
      </ProfileField>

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
    </>
  );
}
