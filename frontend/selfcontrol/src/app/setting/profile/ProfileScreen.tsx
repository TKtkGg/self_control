"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import { useRouter } from "next/navigation";
import AuthenticatedPageLayout, {
  type NavigationAttemptHandler,
} from "@/components/layout/AuthenticatedPageLayout";
import ProfileAvatar from "@/components/profile/ProfileAvatar";
import ProfileContentLayout from "@/components/profile/ProfileContentLayout";
import ProfileField from "@/components/profile/ProfileField";
import SaveConfirmDialog from "@/components/feedback/SaveConfirmDialog";
import Toast from "@/components/feedback/Toast";
import Button from "@/components/ui/buttons/Button";
import { apiGet, apiPatch } from "@/lib/apiClient";
import { resizeProfileImage } from "@/lib/profileImage";
import styles from "./profile.module.css";

type ProfileRecord = {
  username: string;
  selfIntroduce: string;
  icon: string | null;
  likeCount: number;
  userVersion: number;
  profileVersion: number;
};

type ProfileDraft = Pick<ProfileRecord, "username" | "selfIntroduce" | "icon">;

type DialogIntent = "save" | "navigation" | null;

type PendingNavigation = {
  href: string;
  continueNavigation: () => void;
};

const EMPTY_DRAFT: ProfileDraft = {
  username: "",
  selfIntroduce: "",
  icon: null,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseProfile(value: unknown): ProfileRecord {
  if (
    !isRecord(value)
    || typeof value.username !== "string"
    || !(typeof value.selfIntroduce === "string" || value.selfIntroduce === null)
    || !(typeof value.icon === "string" || value.icon === null)
    || !Number.isInteger(value.likeCount)
    || (value.likeCount as number) < 0
    || !Number.isInteger(value.userVersion)
    || !Number.isInteger(value.profileVersion)
  ) {
    throw new Error("プロフィールの応答を確認できませんでした。");
  }

  return {
    username: value.username,
    selfIntroduce: value.selfIntroduce ?? "",
    icon: value.icon || null,
    likeCount: value.likeCount as number,
    userVersion: value.userVersion as number,
    profileVersion: value.profileVersion as number,
  };
}

function getImageMimeType(base64: string): string {
  if (base64.startsWith("/9j/")) return "image/jpeg";
  if (base64.startsWith("iVBORw0KGgo")) return "image/png";
  if (base64.startsWith("R0lGOD")) return "image/gif";
  if (base64.startsWith("UklGR")) return "image/webp";
  if (base64.startsWith("Qk")) return "image/bmp";
  if (base64.startsWith("PHN2Zy") || base64.startsWith("PD94")) return "image/svg+xml";
  return "image/jpeg";
}

function getIconSource(icon: string | null): string | null {
  return icon ? `data:${getImageMimeType(icon)};base64,${icon}` : null;
}

function toDraft(profile: ProfileRecord): ProfileDraft {
  return {
    username: profile.username,
    selfIntroduce: profile.selfIntroduce,
    icon: profile.icon,
  };
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof TypeError) {
    return "通信に失敗しました。時間をおいて再度お試しください。";
  }

  if (error instanceof Error) {
    if (/version|changed|conflict|RESOURCE_VERSION_CONFLICT/i.test(error.message)) {
      return "プロフィールが別の操作で更新されています。最新の状態を読み込み直してください。";
    }
    if (/username.*(already|exist|use)|duplicate/i.test(error.message)) {
      return "この名前は使用できません。別の名前を入力してください。";
    }
    if (/[\u3040-\u30ff\u3400-\u9fff]/.test(error.message)) {
      return error.message;
    }
  }

  return fallback;
}

export default function ProfileScreen() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const iconProcessingVersionRef = useRef(0);
  const [isProcessingIcon, setIsProcessingIcon] = useState(false);
  const [savedProfile, setSavedProfile] = useState<ProfileRecord | null>(null);
  const [draft, setDraft] = useState<ProfileDraft>(EMPTY_DRAFT);
  const [iconPreviewSrc, setIconPreviewSrc] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [dialogIntent, setDialogIntent] = useState<DialogIntent>(null);
  const [pendingNavigation, setPendingNavigation] = useState<PendingNavigation | null>(null);

  const hasUnsavedChanges = useMemo(() => (
    savedProfile !== null
    && (
      draft.username !== savedProfile.username
      || draft.selfIntroduce !== savedProfile.selfIntroduce
      || draft.icon !== savedProfile.icon
    )
  ), [draft, savedProfile]);

  useEffect(() => {
    let active = true;

    const loadProfile = async () => {
      setIsLoading(true);

      try {
        const auth = await apiGet("/api/auth/status");
        if (!isRecord(auth) || typeof auth.authenticated !== "boolean") {
          throw new Error("ログイン状態を確認できませんでした。");
        }

        if (!active) return;
        if (!auth.authenticated) {
          router.replace("/");
          return;
        }

        const profile = parseProfile(await apiGet("/api/profile"));
        if (!active) return;

        setSavedProfile(profile);
        setDraft(toDraft(profile));
        setIconPreviewSrc(getIconSource(profile.icon));
      } catch (error: unknown) {
        if (active) {
          setToast(getErrorMessage(error, "プロフィールを取得できませんでした。"));
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void loadProfile();
    return () => {
      active = false;
      iconProcessingVersionRef.current += 1;
    };
  }, [router]);

  const clearSelectedFile = useCallback(() => {
    iconProcessingVersionRef.current += 1;
    setIsProcessingIcon(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, []);

  const restoreSavedProfile = useCallback(() => {
    if (!savedProfile) return;
    clearSelectedFile();
    setDraft(toDraft(savedProfile));
    setIconPreviewSrc(getIconSource(savedProfile.icon));
  }, [clearSelectedFile, savedProfile]);

  const requestNavigation: NavigationAttemptHandler = useCallback((href, continueNavigation) => {
    if (isProcessingIcon) {
      setToast("画像を処理しています。完了後に移動してください。");
      return;
    }
    
    if (!hasUnsavedChanges) {
      continueNavigation();
      return;
    }

    setPendingNavigation({ href, continueNavigation });
    setDialogIntent("navigation");
  }, [hasUnsavedChanges, isProcessingIcon]);

  const openSaveDialog = () => {
    if (!savedProfile || isLoading || isSaving) return;

    if (isProcessingIcon) {
      setToast("画像を処理しています。完了後に移動してください。");
      return;
    }

    setPendingNavigation(null);
    setDialogIntent("save");
  };

  const dismissDialog = useCallback(() => {
    if (isSaving) return;
    setDialogIntent(null);
    setPendingNavigation(null);
  }, [isSaving]);

  const cancelDialog = () => {
    if (isSaving) return;

    if (dialogIntent === "navigation" && pendingNavigation) {
      const navigation = pendingNavigation;
      restoreSavedProfile();
      setDialogIntent(null);
      setPendingNavigation(null);
      navigation.continueNavigation();
      return;
    }

    setDialogIntent(null);
    setPendingNavigation(null);
  };

  const confirmSave = async () => {
    if (!savedProfile || isSaving || !dialogIntent) return;

    if (isProcessingIcon) {
      setToast("画像を処理しています。完了後に移動してください。");
      return;
    }

    if (draft.username.trim().length === 0) {
      setToast("名前を入力してください。");
      return;
    }

    if (draft.username.trim().length > 20) {
      setToast("名前は20文字以内で入力してください。");
      return;
    }

    if (draft.selfIntroduce.length > 500) {
      setToast("自己紹介は500文字以内で入力してください。");
      return;
    }

    if (!hasUnsavedChanges) {
      const navigation = dialogIntent === "navigation" ? pendingNavigation : null;
      setDialogIntent(null);
      setPendingNavigation(null);
      navigation?.continueNavigation();
      return;
    }

    setIsSaving(true);

    try {
      const response = await apiPatch("/api/profile", {
        username: draft.username.trim(),
        icon: draft.icon,
        selfIntroduce: draft.selfIntroduce,
        expectedUserVersion: savedProfile.userVersion,
        expectedProfileVersion: savedProfile.profileVersion,
      });
      const latestProfile = parseProfile(response);
      const navigation = dialogIntent === "navigation" ? pendingNavigation : null;

      setSavedProfile(latestProfile);
      setDraft(toDraft(latestProfile));
      setIconPreviewSrc(
        latestProfile.icon === draft.icon && iconPreviewSrc
          ? iconPreviewSrc
          : getIconSource(latestProfile.icon),
      );
      clearSelectedFile();
      setToast("プロフィールを保存しました。");
      setDialogIntent(null);
      setPendingNavigation(null);
      navigation?.continueNavigation();
    } catch (error: unknown) {
      setToast(getErrorMessage(error, "プロフィールを保存できませんでした。"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleIconChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;

    clearSelectedFile();
    const processingVersion = iconProcessingVersionRef.current;
    setIsProcessingIcon(true);

    try {
      const dataUrl = await resizeProfileImage(file);

      if (processingVersion !== iconProcessingVersionRef.current) return;

      const separatorIndex = dataUrl.indexOf(",");
      const base64 = separatorIndex >= 0
        ? dataUrl.slice(separatorIndex + 1) : "";
      
        if (!base64) {
          throw new Error("画像を読み込めませんでした。");
        }

        setDraft((current) => ({ ...current, icon: base64 }));
        setIconPreviewSrc(dataUrl);
    } catch (error: unknown) {
      if (processingVersion !== iconProcessingVersionRef.current) return;

      setToast(
        error instanceof Error
          ? error.message : "画像を処理できませんでした。",
      );
    } finally {
      if (processingVersion === iconProcessingVersionRef.current) {
        setIsProcessingIcon(false);
      }
    }

    if (!file.type.startsWith("image/")) {
      setToast("画像ファイルを選択してください。");
      return;
    }
  };

  return (
    <AuthenticatedPageLayout
      activeItem="profile"
      mainVariant="profile"
      onLogoutError={setToast}
      onNavigationAttempt={requestNavigation}
      isBusy={isLoading || isSaving || isProcessingIcon}
      isContentInert={dialogIntent !== null}
      overlays={(
        <>
          <Toast message={toast} onClose={() => setToast(null)} />
          {dialogIntent && (
            <SaveConfirmDialog
              title="プロフィールを保存しますか？"
              isSaving={isSaving}
              onConfirm={() => void confirmSave()}
              onCancel={cancelDialog}
              onDismiss={dismissDialog}
            />
          )}
        </>
      )}
    >
      <ProfileContentLayout
        title="プロフィール"
        isBusy={isLoading}
        details={(
          <>
            {isLoading && (
              <p className={styles.loadingMessage} role="status" aria-live="polite">
                プロフィールを読み込み中です…
              </p>
            )}

            <div className={styles.details}>
              <ProfileField label="名前" htmlFor="profile-username" variant="single">
                <input
                  id="profile-username"
                  type="text"
                  value={draft.username}
                  maxLength={20}
                  autoComplete="username"
                  disabled={isLoading || !savedProfile || isSaving || isProcessingIcon}
                  onChange={(event) => setDraft((current) => ({
                    ...current,
                    username: event.target.value,
                  }))}
                />
              </ProfileField>

              <ProfileField
                label="自己紹介"
                htmlFor="profile-self-introduce"
                variant="multiline"
              >
                <textarea
                  id="profile-self-introduce"
                  value={draft.selfIntroduce}
                  placeholder="自己紹介を入力"
                  maxLength={500}
                  disabled={isLoading || !savedProfile || isSaving || isProcessingIcon}
                  onChange={(event) => setDraft((current) => ({
                    ...current,
                    selfIntroduce: event.target.value,
                  }))}
                />
              </ProfileField>

              <p className={styles.likeCount}>
                いいね数：{savedProfile ? savedProfile.likeCount : "—"}
              </p>

              <div className={styles.actions}>
                <Button
                  type="button"
                  className={styles.actionButton}
                  disabled={isLoading || !savedProfile || isSaving || isProcessingIcon}
                  onClick={openSaveDialog}
                >
                  保存
                </Button>
              </div>
            </div>
          </>
        )}
        avatar={(
          <>
            <input
              ref={fileInputRef}
              className={styles.fileInput}
              type="file"
              accept="image/*"
              aria-label="プロフィールアイコン画像を選択"
              disabled={isLoading || !savedProfile || isSaving || isProcessingIcon}
              onChange={handleIconChange}
            />
            <ProfileAvatar
              src={iconPreviewSrc}
              alt="プロフィール画像"
              fallbackLabel="アイコンを選択"
              actionLabel={iconPreviewSrc ? "プロフィールアイコンを変更" : "アイコンを選択"}
              disabled={isLoading || !savedProfile || isSaving || isProcessingIcon}
              onSelect={() => fileInputRef.current?.click()}
            />
          </>
        )}
      />
    </AuthenticatedPageLayout>
  );
}
