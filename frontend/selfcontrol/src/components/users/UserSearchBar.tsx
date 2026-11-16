import type { KeyboardEvent } from "react";
import styles from "./UserSearchBar.module.css";

type UserSearchBarProps = {
  value: string;
  onValueChange: (value: string) => void;
  onSearch: () => void;
};

export default function UserSearchBar({
  value,
  onValueChange,
  onSearch,
}: UserSearchBarProps) {
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    onSearch();
  };

  return (
    <div className={styles.searchBar}>
      <label className={styles.label} htmlFor="username-search">検索</label>
      <input
        className={styles.input}
        id="username-search"
        type="search"
        placeholder="ユーザーネームを入力"
        value={value}
        autoComplete="off"
        onChange={(event) => onValueChange(event.target.value)}
        onKeyDown={handleKeyDown}
      />
    </div>
  );
}
