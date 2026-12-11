import styles from "./PageNavigationButton.module.css";

export type PageNavigationDirection = "first" | "previous" | "next" | "last";

type PageNavigationButtonProps = {
  direction: PageNavigationDirection;
  disabled: boolean;
  onClick: () => void;
};

const BUTTON_CONTENT: Record<PageNavigationDirection, { symbol: string; label: string }> = {
  first: { symbol: "«", label: "最初のページへ" },
  previous: { symbol: "‹", label: "前のページへ" },
  next: { symbol: "›", label: "次のページへ" },
  last: { symbol: "»", label: "最後のページへ" },
};

export default function PageNavigationButton({
  direction,
  disabled,
  onClick,
}: PageNavigationButtonProps) {
  const { symbol, label } = BUTTON_CONTENT[direction];

  return (
    <button
      className={styles.button}
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      <span aria-hidden="true">{symbol}</span>
    </button>
  );
}
