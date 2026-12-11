import Link from "next/link";
import type { ListedUser } from "@/types/user";
import styles from "./UserList.module.css";

type UserListProps = {
  users: ListedUser[];
  isLoading: boolean;
  hasLoaded: boolean;
  hasLoadError: boolean;
};

export default function UserList({
  users,
  isLoading,
  hasLoaded,
  hasLoadError,
}: UserListProps) {
  const emptyMessage = hasLoadError
    ? "ユーザー一覧を読み込めませんでした。検索を再実行してください。"
    : hasLoaded
      ? "該当するユーザーはいません。"
      : "ユーザーを読み込んでいます...";

  return (
    <div
      className={styles.scrollRegion}
      role="region"
      aria-label="ユーザー一覧"
      aria-busy={isLoading}
      tabIndex={0}
    >
      {users.length === 0 ? (
        <p className={styles.status} role="status">
          {emptyMessage}
        </p>
      ) : (
        <ul className={styles.list}>
          {users.map((user) => (
            <li className={styles.listItem} key={user.id}>
              <Link className={styles.userLink} href={`/users/${encodeURIComponent(user.id)}`}>
                {user.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
