"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import AuthenticatedPageLayout from "@/components/layout/AuthenticatedPageLayout";
import Toast from "@/components/feedback/Toast";
import PageNavigationButton from "@/components/users/PageNavigationButton";
import UserList from "@/components/users/UserList";
import UserSearchBar from "@/components/users/UserSearchBar";
import { apiGet } from "@/lib/apiClient";
import type { UsersResponse } from "@/types/user";
import styles from "./users.module.css";

type AuthStatusResponse = {
  authenticated: boolean;
};

function parseUsersResponse(value: unknown): UsersResponse {
  if (typeof value !== "object" || value === null) {
    throw new Error("ユーザー一覧の応答を確認できませんでした。");
  }

  const response = value as Partial<UsersResponse>;
  const validUsers = Array.isArray(response.users)
    && response.users.every((user) => (
      typeof user === "object"
      && user !== null
      && typeof user.id === "string"
      && typeof user.name === "string"
    ));

  if (
    !validUsers
    || !Number.isInteger(response.page)
    || !Number.isInteger(response.size)
    || typeof response.hasNext !== "boolean"
    || !Number.isInteger(response.totalPages)
    || (response.totalPages ?? -1) < 0
  ) {
    throw new Error("ユーザー一覧の応答を確認できませんでした。");
  }

  return response as UsersResponse;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof TypeError) {
    return "通信に失敗しました。時間をおいて再度お試しください。";
  }

  if (error instanceof Error && /[\u3040-\u30ff\u3400-\u9fff]/.test(error.message)) {
    return error.message;
  }

  return "ユーザー一覧を取得できませんでした。時間をおいて再度お試しください。";
}

export default function UsersScreen() {
  const [searchInput, setSearchInput] = useState("");
  const [activeUsername, setActiveUsername] = useState("");
  const [directory, setDirectory] = useState<UsersResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadError, setHasLoadError] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const isFetchingRef = useRef(false);
  const authRequestRef = useRef<Promise<unknown> | null>(null);
  const router = useRouter();

  const fetchUsers = useCallback(async (requestedPage: number, username: string) => {
    if (isFetchingRef.current) return;

    isFetchingRef.current = true;
    setIsLoading(true);
    setHasLoadError(false);
    const normalizedUsername = username.trim();

    const requestPage = async (page: number) => {
      const params = new URLSearchParams({ page: String(page), size: "10" });
      if (normalizedUsername !== "") params.set("username", normalizedUsername);
      const result: unknown = await apiGet(`/api/users?${params.toString()}`);
      return parseUsersResponse(result);
    };

    try {
      let response = await requestPage(requestedPage);

      if (response.totalPages > 0 && requestedPage >= response.totalPages) {
        response = await requestPage(response.totalPages - 1);
      } else if (response.totalPages === 0 && response.page !== 0) {
        response = { ...response, page: 0 };
      }

      setDirectory(response);
      setActiveUsername(normalizedUsername);
    } catch (error: unknown) {
      setHasLoadError(true);
      setToast(getErrorMessage(error));
    } finally {
      isFetchingRef.current = false;
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const checkAuthenticationAndLoad = async () => {
      try {
        if (!authRequestRef.current) {
          authRequestRef.current = apiGet("/api/auth/status").finally(() => {
            authRequestRef.current = null;
          });
        }

        const auth = await authRequestRef.current as AuthStatusResponse;
        if (cancelled) return;

        if (!auth.authenticated) {
          router.replace("/");
          return;
        }

        await fetchUsers(0, "");
      } catch (error: unknown) {
        if (!cancelled) {
          setHasLoadError(true);
          setToast(getErrorMessage(error));
          setIsLoading(false);
        }
      }
    };

    void checkAuthenticationAndLoad();
    return () => {
      cancelled = true;
    };
  }, [fetchUsers, router]);

  const page = directory?.page ?? 0;
  const totalPages = directory?.totalPages ?? 0;
  const hasMultiplePages = totalPages > 1;
  const previousPage = Math.max(0, page - 1);
  const nextPage = page + 1;
  const lastPage = totalPages - 1;

  return (
    <AuthenticatedPageLayout
      activeItem="users"
      mainVariant="users"
      onLogoutError={setToast}
      isBusy={isLoading}
      overlays={<Toast message={toast} onClose={() => setToast(null)} />}
    >
      <section className={styles.usersPage} aria-labelledby="users-title">
        <h1 className={styles.title} id="users-title">ユーザー一覧</h1>

        <div className={styles.stickyControls}>
          <UserSearchBar
            value={searchInput}
            onValueChange={setSearchInput}
            onSearch={() => void fetchUsers(0, searchInput)}
          />

          <nav className={styles.pagination} aria-label="ページ操作">
            <PageNavigationButton
              direction="first"
              disabled={isLoading || !hasMultiplePages || page === 0}
              onClick={() => void fetchUsers(0, activeUsername)}
            />
            <PageNavigationButton
              direction="previous"
              disabled={isLoading || !hasMultiplePages || page === 0}
              onClick={() => void fetchUsers(previousPage, activeUsername)}
            />
            <PageNavigationButton
              direction="next"
              disabled={isLoading || !hasMultiplePages || !directory?.hasNext}
              onClick={() => void fetchUsers(nextPage, activeUsername)}
            />
            <PageNavigationButton
              direction="last"
              disabled={isLoading || !hasMultiplePages || page >= lastPage}
              onClick={() => void fetchUsers(lastPage, activeUsername)}
            />
          </nav>
        </div>

        <UserList
          users={directory?.users ?? []}
          isLoading={isLoading}
          hasLoaded={directory !== null}
          hasLoadError={hasLoadError}
        />
      </section>
    </AuthenticatedPageLayout>
  );
}
