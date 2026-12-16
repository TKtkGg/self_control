const MAX_PROFILE_ICON_BYTES = 2 * 1024 * 1024;
const MAX_PROFILE_ICON_DIMENSION = 512;

export async function resizeProfileImage(file: File): Promise<string> {
    if (!file.type.startsWith("image/")) {
        throw new Error("画像ファイルを選択してください。");
    }

    if (file.size > MAX_PROFILE_ICON_BYTES) {
        throw new Error("画像ファイルは2MiB以下を選択してください。");
    }

    const bitmap = await createImageBitmap(file);

    try {
        const scale = Math.min(
            1,
            MAX_PROFILE_ICON_DIMENSION / bitmap.width,
            MAX_PROFILE_ICON_DIMENSION / bitmap.height,
        );

        const width = Math.max(1, Math.round(bitmap.width * scale));
        const height = Math.max(1, Math.round(bitmap.height * scale));

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;

        const context = canvas.getContext("2d");
        if (!context) {
            throw new Error("画像を処理できませんでした。");
        }

        context.drawImage(bitmap, 0, 0, width, height);

        const blob = await new Promise<Blob | null>((resolve) => {
            canvas.toBlob(resolve, "image/webp", 0.85);
        });

        if (!blob) {
            throw new Error("画像を変換できませんでした。");
        }

        if (blob.size > MAX_PROFILE_ICON_BYTES) {
            throw new Error("変換後の画像が2 MiBを超えています。");
        }

        return await readAsDataURL(blob);
    } finally {
        bitmap.close();
    }
}

function readAsDataURL(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => {
            if (typeof reader.result === "string") {
                resolve(reader.result);
            } else {
                reject(new Error("画像を読み込めませんでした。"));
            }
        };

        reader.onerror = () => {
            reject(new Error("画像を読み込めませんでした。"));
        };

        reader.readAsDataURL(blob);
    });
}