"use client";

import { useState } from "react";
import Image from "next/image";
import styles from "./ProfileAvatar.module.css";

type ProfileAvatarProps = {
  src: string | null;
  alt: string;
  fallbackAlt?: string;
  fallbackLabel: string;
  sizes?: string;
  onSelect?: () => void;
  actionLabel?: string;
  disabled?: boolean;
};

export default function ProfileAvatar({
  src,
  alt,
  fallbackAlt,
  fallbackLabel,
  sizes = "(max-width: 760px) 58vw, 330px",
  onSelect,
  actionLabel,
  disabled = false,
}: ProfileAvatarProps) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const canDisplayImage = src !== null && failedSource !== src;

  const contents = canDisplayImage ? (
    <Image
      className={styles.image}
      src={src}
      alt=""
      aria-hidden="true"
      fill
      sizes={sizes}
      unoptimized
      onError={() => setFailedSource(src)}
    />
  ) : (
    <span className={styles.fallback}>{fallbackLabel}</span>
  );

  if (onSelect) {
    return (
      <button
        className={styles.avatar}
        type="button"
        aria-label={actionLabel ?? alt}
        disabled={disabled}
        onClick={onSelect}
      >
        {contents}
      </button>
    );
  }

  return (
    <div
      className={styles.avatar}
      role="img"
      aria-label={canDisplayImage ? alt : fallbackAlt ?? alt}
    >
      {contents}
    </div>
  );
}
