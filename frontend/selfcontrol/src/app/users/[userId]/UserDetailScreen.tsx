"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import ButtonLink from "@/components/ui/buttons/ButtonLink";
import Toast from "@/components/feedback/Toast";
import AuthenticatedPageLayout from "@/components/layout/AuthenticatedPageLayout";
import ProfileAvatar from "@/components/profile/ProfileAvatar";
import ProfileContentLayout from "@/components/profile/ProfileContentLayout";
import UserProfileDetails from "@/components/users/UserProfileDetails";
import { apiDelete, apiGet, apiPost } from "@/lib/apiClient";
import styles from "./user-detail.module.css";

type UserProfile = {
  id: string;
  username: string;
  selfIntroduce: string | null;
  icon: string | null;
  likeCount: number;
  isLiked: boolean | null;
};

type LikeResponse = {
  likeCount: number;
  isLiked: boolean;
};

type UserDetailScreenProps = {
  userId: string;
};

function parseUserProfile(value: unknown): UserProfile {
  if (typeof value !== "object" || value === null) {
    throw new Error("プロフィールの応答を確認できませんでした。");
  }

  const profile = value as Partial<UserProfile>;
  if (
    typeof profile.id !== "string"
    || typeof profile.username !== "string"
    || !(typeof profile.selfIntroduce === "string" || profile.selfIntroduce === null)
    || !(typeof profile.icon === "string" || profile.icon === null)
    || !Number.isInteger(profile.likeCount)
    || (profile.likeCount ?? -1) < 0
    || !(typeof profile.isLiked === "boolean" || profile.isLiked === null)
  ) {
    throw new Error("プロフィールの応答を確認できませんでした。");
  }

  return profile as UserProfile;
}

function parseLikeResponse(value: unknown): LikeResponse {
  if (typeof value !== "object" || value === null) {
    throw new Error("いいねの応答を確認できませんでした。");
  }

  const response = value as Partial<LikeResponse>;
  if (
    !Number.isInteger(response.likeCount)
    || (response.likeCount ?? -1) < 0
    || typeof response.isLiked !== "boolean"
  ) {
    throw new Error("いいねの応答を確認できませんでした。");
  }

  return response as LikeResponse;
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof TypeError) {
    return "通信に失敗しました。時間をおいて再度お試しください。";
  }

  if (error instanceof Error && /[\u3040-\u30ff\u3400-\u9fff]/.test(error.message)) {
    return error.message;
  }

  return fallback;
}

export default function UserDetailScreen({ userId }: UserDetailScreenProps) {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadError, setHasLoadError] = useState(false);
  const [isLikePending, setIsLikePending] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const isLikePendingRef = useRef(false);
  const activeUserIdRef = useRef(userId);

  useEffect(() => {
    activeUserIdRef.current = userId;
    let cancelled = false;

    const loadProfile = async () => {
      setProfile(null);
      setHasLoadError(false);
      setIsLoading(true);

      try {
        const auth: unknown = await apiGet("/api/auth/status");
        if (
          typeof auth !== "object"
          || auth === null
          || !("authenticated" in auth)
          || typeof (auth as { authenticated: unknown }).authenticated !== "boolean"
        ) {
          throw new Error("ログイン状態を確認できませんでした。");
        }

        if (!(auth as { authenticated: boolean }).authenticated) {
          if (!cancelled) router.replace("/");
          return;
        }

        const result: unknown = await apiGet(`/api/users/${userId}/profile`);
        const loadedProfile = parseUserProfile(result);
        if (cancelled) return;

        setProfile(loadedProfile);
      } catch (error: unknown) {
        if (!cancelled) {
          setHasLoadError(true);
          setToast(getErrorMessage(
            error,
            "プロフィールを取得できませんでした。ユーザーが存在しないか、閲覧できない可能性があります。",
          ));
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void loadProfile();
    return () => {
      cancelled = true;
    };
  }, [router, userId]);

  const handleToggleLike = useCallback(async () => {
    const currentProfile = profile;
    if (!currentProfile || currentProfile.isLiked === null || isLikePendingRef.current) return;

    const requestUserId = userId;
    isLikePendingRef.current = true;
    setIsLikePending(true);

    try {
      const result: unknown = currentProfile.isLiked
        ? await apiDelete(`/api/users/${requestUserId}/like`)
        : await apiPost(`/api/users/${requestUserId}/like`, {});
      const response = parseLikeResponse(result);

      if (activeUserIdRef.current === requestUserId) {
        setProfile((current) => current?.id.toLowerCase() === requestUserId.toLowerCase()
          ? { ...current, likeCount: response.likeCount, isLiked: response.isLiked }
          : current);
      }
    } catch (error: unknown) {
      if (activeUserIdRef.current === requestUserId) {
        setToast(getErrorMessage(error, "いいねの状態を更新できませんでした。時間をおいて再度お試しください。"));
      }
    } finally {
      isLikePendingRef.current = false;
      setIsLikePending(false);
    }
  }, [profile, userId]);

  const handleShowSchedule = useCallback(() => {
    router.push(`/users/${userId}/schedule`);
  }, [router, userId]);

  return (
    <AuthenticatedPageLayout
      activeItem="users"
      mainVariant="users"
      onLogoutError={setToast}
      isBusy={isLoading || isLikePending}
      overlays={<Toast message={toast} onClose={() => setToast(null)} />}
    >
      {profile && (
        <ProfileContentLayout
          key={profile.id}
          title={(
            <>
              <span className={styles.username}>{profile.username}</span>
              {" さんのプロフィール"}
            </>
          )}
          details={(
            <UserProfileDetails
              profile={profile}
              isLikePending={isLikePending}
              onToggleLike={() => void handleToggleLike()}
              onShowSchedule={handleShowSchedule}
            />
          )}
          avatar={(
            <ProfileAvatar
              src={profile.icon ? `data:image/jpeg;base64,${profile.icon}` : null}
              alt={`${profile.username}のプロフィール画像`}
              fallbackAlt={`${profile.username}のプロフィール画像はありません`}
              fallbackLabel="画像"
            />
          )}
          isBusy={isLikePending}
        />
      )}

      {isLoading && (
        <div className={styles.loading} role="status" aria-live="polite" aria-busy="true">
          <div className={styles.loadingTitle} />
          <div className={styles.loadingContent}>
            <div className={styles.loadingFields}>
              <div className={styles.loadingField} />
              <div className={styles.loadingFieldLarge} />
            </div>
            <div className={styles.loadingAvatar} />
          </div>
          <span className={styles.loadingText}>プロフィールを読み込み中です…</span>
        </div>
      )}

      {hasLoadError && !isLoading && (
        <div className={styles.errorPanel} role="status">
          <h2>プロフィールを表示できません</h2>
          <p>ユーザー一覧に戻って、もう一度お試しください。</p>
          <ButtonLink href="/users" variant="cancel" className={styles.returnButton}>
            ユーザー一覧へ戻る
          </ButtonLink>
        </div>
      )}
    </AuthenticatedPageLayout>
  );
}
