type CsrfTokenResponse = {
    headerName: string;
    token: string;
};

export type ApiValidationError = {
    field: string | null;
    message: string;
};

export class ApiClientError extends Error {
    readonly status: number;
    readonly code: string | undefined;
    readonly errors: ApiValidationError[];

    constructor(
        message: string,
        status: number,
        code: string | undefined,
        errors: ApiValidationError[]
    ) {
        super(message);
        this.name = "ApiClientError";
        this.status = status;
        this.code = code;
        this.errors = errors;
    }
}

let csrfToken: CsrfTokenResponse | null = null;
let csrfTokenRequest: Promise<void> | null = null;

export const refreshCsrfToken = async () => {
    const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/auth/csrf`,
        {
            method: "GET",
            credentials: "include",
        }
    );

    if (!response.ok) {
        throw new Error("CSRFトークンを取得できませんでした。")
    }

    csrfToken = await response.json();
}

const ensureCsrfToken = async () => {
    if (csrfToken) return;

    if (!csrfTokenRequest) {
        csrfTokenRequest = refreshCsrfToken().finally(() => {
            csrfTokenRequest = null;
        });
    }

    await csrfTokenRequest;
}

const getMutationHeaders = async () => {
    await ensureCsrfToken();

    if (!csrfToken) {
        throw new Error("CSRFトークンを先に取得してください。");
    }

    return {
        "Content-Type": "application/json",
        [csrfToken.headerName]: csrfToken.token,
    };
}

export const apiAuthPost = async (
    path: string,
    body?: Record<string, unknown>
) => {
    await refreshCsrfToken();

    const result = await apiPost(path, body);

    await refreshCsrfToken();

    return result;
}

const handleError = async (response: Response): Promise<never> => {
    const error = await response.json().catch(() => null) as {
        detail?: unknown;
        message?: unknown;
        code?: unknown;
        errors?: unknown;
    } | null;

    const detail = typeof error?.detail === "string"
        ? error.detail
        : typeof error?.message === "string"
            ? error.message
            : null;

    const validationErrors: ApiValidationError[] = Array.isArray(error?.errors)
        ? error.errors
            .flatMap((item): ApiValidationError[] => {
                if (typeof item !== "object" || item === null) return [];

                const field = "field" in item && typeof item.field === "string"
                    ? item.field
                    : null;
                const message = "message" in item && typeof item.message === "string"
                    ? item.message
                    : null;

                return message ? [{ field, message }] : [];
            })
        : [];
    const validationMessages = validationErrors.map(({ field, message }) =>
        field ? `${field}: ${message}` : message
    );
    const code = typeof error?.code === "string" ? error.code : undefined;

    let errorMessage: string;

    if (detail && validationMessages.length > 0) {
        errorMessage = `${detail} (${validationMessages.join(", ")})`;
    } else if (detail) {
        errorMessage = detail;
    } else if (validationMessages.length > 0) {
        errorMessage = validationMessages.join(", ");
    } else {
        errorMessage = "通信に失敗しました。";
    }

    throw new ApiClientError(errorMessage, response.status, code, validationErrors);
}

export const apiGet = async(path: string) => {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${path}`, {
        method: "GET",
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
        },
    });
    if(!response.ok) {
        await handleError(response);
    }
    return response.json();
}

export const apiPost = async(path: string, body?: Record<string, unknown>) => {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${path}`, {
        method: "POST",
        credentials: "include",
        headers: await getMutationHeaders(),
        body: body ? JSON.stringify(body) : undefined,
    });
    if(!response.ok) {
        await handleError(response);
    }
    return response.json();
}

export const apiPatch = async(path: string, body?: Record<string, unknown>) => {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${path}`, {
        method: "PATCH",
        credentials: "include",
        headers: await getMutationHeaders(),
        body: body ? JSON.stringify(body) : undefined,
    });

    if(!response.ok) {
        await handleError(response);
    }
    return response.json();
}

export const apiDelete = async(path: string) => {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${path}`, {
        method: "DELETE",
        credentials: "include",
        headers: await getMutationHeaders(),
    });

    if(!response.ok) {
        await handleError(response);
    }
    return response.json();
}
