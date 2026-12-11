"use client";

import SettingsToggle from "./SettingsToggle";
import styles from "./SettingList.module.css";

type SettingListProps = {
  isPublic: boolean;
  isAuthorizeNotification: boolean;
  disabled?: boolean;
  onPublicChange: (isPublic: boolean) => void;
  onNotificationChange: (isAuthorized: boolean) => void;
};

export default function SettingList({
  isPublic,
  isAuthorizeNotification,
  disabled = false,
  onPublicChange,
  onNotificationChange,
}: SettingListProps) {
  const settings = [
    {
      key: "public",
      label: "プロフィール・スケジュールの公開",
      checked: isPublic,
      onChange: onPublicChange,
    },
    {
      key: "notification",
      label: "通知全般",
      checked: isAuthorizeNotification,
      onChange: onNotificationChange,
    },
  ];

  return (
    <div className={styles.list}>
      {settings.map((setting) => (
        <div className={styles.row} key={setting.key}>
          <SettingsToggle
            label={setting.label}
            checked={setting.checked}
            disabled={disabled}
            onChange={setting.onChange}
          />
        </div>
      ))}
    </div>
  );
}
