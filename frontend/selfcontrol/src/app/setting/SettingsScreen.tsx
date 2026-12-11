"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useAlarmRefresh } from "@/components/alarm/AlarmProvider";
import Toast from "@/components/feedback/Toast";
import SaveConfirmDialog from "@/components/feedback/SaveConfirmDialog";
import AuthenticatedPageLayout, {
  type NavigationAttemptHandler,
} from "@/components/layout/AuthenticatedPageLayout";
import SettingList from "@/components/settings/SettingList";
import Button from "@/components/ui/buttons/Button";
import { apiGet, apiPatch } from "@/lib/apiClient";
import styles from "./settings.module.css";

type SettingsRecord = {
  isPublic: boolean;
  isAuthorizeNotification: boolean;
  version: number;
};

type SettingsDraft = Pick<SettingsRecord, "isPublic" | "isAuthorizeNotification">;
type DialogIntent = "save" | "navigation" | null;

type PendingNavigation = {
  href: string;
  continueNavigation: () => void;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseSettings(value: unknown): SettingsRecord {
  if (
    !isRecord(value)
    || typeof value.isPublic !== "boolean"
    || typeof value.isAuthorizeNotification !== "boolean"
    || !Number.isInteger(value.version)
    || (value.version as number) < 0
  ) {
    throw new Error("設定の応答を確認できませんでした。");
  }

  return {
    isPublic: value.isPublic,
    isAuthorizeNotification: value.isAuthorizeNotification,
    version: value.version as number,
  };
}

function toDraft(settings: SettingsRecord): SettingsDraft {
  return {
    isPublic: settings.isPublic,
    isAuthorizeNotification: settings.isAuthorizeNotification,
  };
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof TypeError) {
    return "通信に失敗しました。時間をおいて再度お試しください。";
  }

  if (error instanceof Error) {
    if (/version|changed|conflict|RESOURCE_VERSION_CONFLICT/i.test(error.message)) {
      return "設定が別の操作で更新されています。最新の設定を読み込み直してください。";
    }
    if (/[\u3040-\u30ff\u3400-\u9fff]/.test(error.message)) {
      return error.message;
    }
  }

  return fallback;
}

export default function SettingsScreen() {
  const router = useRouter();
  const { refreshAlarm } = useAlarmRefresh();
  const [savedSettings, setSavedSettings] = useState<SettingsRecord | null>(null);
  const [draft, setDraft] = useState<SettingsDraft>({
    isPublic: false,
    isAuthorizeNotification: false,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isRequestingPermission, setIsRequestingPermission] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [dialogIntent, setDialogIntent] = useState<DialogIntent>(null);
  const [pendingNavigation, setPendingNavigation] = useState<PendingNavigation | null>(null);

  const hasUnsavedChanges = useMemo(() => (
    savedSettings !== null
    && (
      draft.isPublic !== savedSettings.isPublic
      || draft.isAuthorizeNotification !== savedSettings.isAuthorizeNotification
    )
  ), [draft, savedSettings]);

  useEffect(() => {
    let active = true;

    const loadSettings = async () => {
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

        const settings = parseSettings(await apiGet("/api/settings"));
        if (!active) return;

        setSavedSettings(settings);
        setDraft(toDraft(settings));
      } catch (error: unknown) {
        if (active) {
          setToast(getErrorMessage(error, "設定を取得できませんでした。"));
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void loadSettings();
    return () => {
      active = false;
    };
  }, [router]);

  const requestNavigation: NavigationAttemptHandler = useCallback((href, continueNavigation) => {
    if (!hasUnsavedChanges) {
      continueNavigation();
      return;
    }

    setPendingNavigation({ href, continueNavigation });
    setDialogIntent("navigation");
  }, [hasUnsavedChanges]);

  const handleNotificationSettingChange = async (shouldEnable: boolean) => {
    if (!shouldEnable) {
      setDraft((current) => ({ ...current, isAuthorizeNotification: false }));
      return;
    }

    if (!("Notification" in window) || !window.isSecureContext) {
      setToast("このブラウザまたは接続環境では通知を利用できません。");
      return;
    }

    setIsRequestingPermission(true);

    try {
      let permission = Notification.permission;

      if (permission === "default") {
        permission = await Notification.requestPermission();
      }

      if (permission === "granted") {
        setDraft((current) => ({ ...current, isAuthorizeNotification: true }));
      } else if (permission === "denied") {
        setToast("ブラウザで通知が拒否されています。ブラウザのサイト設定を確認してください。");
      } else {
        setToast("通知が許可されませんでした。");
      }
    } catch {
      setToast("通知許可の取得に失敗しました。");
    } finally {
      setIsRequestingPermission(false);
    }
  };

  const openSaveDialog = () => {
    if (!savedSettings || isLoading || isSaving || isRequestingPermission) return;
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
      if (savedSettings) setDraft(toDraft(savedSettings));
      setDialogIntent(null);
      setPendingNavigation(null);
      navigation.continueNavigation();
      return;
    }

    setDialogIntent(null);
    setPendingNavigation(null);
  };

  const confirmSave = async () => {
    if (!savedSettings || isSaving || !dialogIntent) return;

    if (!hasUnsavedChanges) {
      const navigation = dialogIntent === "navigation" ? pendingNavigation : null;
      setDialogIntent(null);
      setPendingNavigation(null);
      navigation?.continueNavigation();
      return;
    }

    setIsSaving(true);

    try {
      const latestSettings = parseSettings(await apiPatch("/api/settings", {
        isPublic: draft.isPublic,
        isAuthorizeNotification: draft.isAuthorizeNotification,
        expectedVersion: savedSettings.version,
      }));
      const navigation = dialogIntent === "navigation" ? pendingNavigation : null;

      setSavedSettings(latestSettings);
      setDraft(toDraft(latestSettings));
      refreshAlarm();
      setToast("設定を保存しました。");
      setDialogIntent(null);
      setPendingNavigation(null);
      navigation?.continueNavigation();
    } catch (error: unknown) {
      setToast(getErrorMessage(error, "設定を保存できませんでした。"));
    } finally {
      setIsSaving(false);
    }
  };

  const isBusy = isLoading || isSaving || isRequestingPermission;

  return (
    <AuthenticatedPageLayout
      activeItem="settings"
      mainVariant="settings"
      onLogoutError={setToast}
      onNavigationAttempt={requestNavigation}
      isBusy={isBusy}
      isContentInert={dialogIntent !== null}
      overlays={(
        <>
          <Toast message={toast} onClose={() => setToast(null)} />
          {dialogIntent && (
            <SaveConfirmDialog
              title="設定を保存しますか？"
              isSaving={isSaving}
              onConfirm={() => void confirmSave()}
              onCancel={cancelDialog}
              onDismiss={dismissDialog}
            />
          )}
        </>
      )}
    >
      <section className={styles.page} aria-labelledby="settings-title" aria-busy={isBusy}>
        <h1 className={styles.title} id="settings-title">設定</h1>

        {isLoading ? (
          <div className={styles.loading} role="status" aria-live="polite">
            設定を読み込み中です…
          </div>
        ) : savedSettings === null ? (
          <p className={styles.loadError} role="status">
            設定を読み込めませんでした。ページを再読み込みしてください。
          </p>
        ) : (
          <>
            <SettingList
              isPublic={draft.isPublic}
              isAuthorizeNotification={draft.isAuthorizeNotification}
              disabled={isSaving || isRequestingPermission}
              onPublicChange={(isPublic) => setDraft((current) => ({ ...current, isPublic }))}
              onNotificationChange={(shouldEnable) => {
                void handleNotificationSettingChange(shouldEnable);
              }}
            />

            <div className={styles.actions}>
              <Button
                type="button"
                className={styles.actionButton}
                disabled={isSaving || isRequestingPermission}
                aria-busy={isSaving}
                onClick={openSaveDialog}
              >
                保存
              </Button>
            </div>
          </>
        )}
      </section>
    </AuthenticatedPageLayout>
  );
}
