const CLOUD_SYNC_ENABLED_KEY = "cloud-docs-cloud-sync-enabled";
const CLOUD_WORKSPACE_ID_KEY = "cloud-docs-cloud-workspace-id";
const CLOUD_SYNC_ERROR_KEY = "cloud-docs-cloud-sync-error";

export function isCloudSyncEnabled(): boolean {
  return (
    typeof window !== "undefined" &&
    window.localStorage.getItem(CLOUD_SYNC_ENABLED_KEY) === "true"
  );
}

export function getCloudWorkspaceId(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(CLOUD_WORKSPACE_ID_KEY);
}

export function configureCloudSync(enabled: boolean, workspaceId: string): void {
  if (typeof window === "undefined") {
    throw new Error("云端存储只能在浏览器中配置");
  }
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(workspaceId)) {
    throw new Error("工作区密钥格式无效");
  }
  window.localStorage.setItem(CLOUD_WORKSPACE_ID_KEY, workspaceId);
  window.localStorage.setItem(CLOUD_SYNC_ENABLED_KEY, String(enabled));
}

export function setCloudSyncEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(CLOUD_SYNC_ENABLED_KEY, String(enabled));
}

export function getCloudSyncError(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(CLOUD_SYNC_ERROR_KEY);
}

export function clearCloudSyncError(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(CLOUD_SYNC_ERROR_KEY);
  window.dispatchEvent(new Event("cloud-docs-sync-status"));
}

export function reportCloudSyncError(error: unknown): void {
  if (typeof window === "undefined") return;
  const message =
    error instanceof Error ? error.message : "云端同步失败";
  window.localStorage.setItem(CLOUD_SYNC_ERROR_KEY, message);
  window.dispatchEvent(new Event("cloud-docs-sync-status"));
}

export async function cloudRequest<T>(
  path: string,
  method: "GET" | "PUT" | "DELETE" = "GET",
  body?: unknown
): Promise<T> {
  const workspaceId = getCloudWorkspaceId();
  if (!workspaceId) {
    throw new Error("尚未设置 Cloudflare 工作区密钥");
  }

  const response = await fetch(path, {
    method,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      "X-Workspace-Id": workspaceId,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

  const result = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      result && typeof result.error === "string"
        ? result.error
        : `Cloudflare 请求失败 (${response.status})`;
    const error = new Error(message);
    reportCloudSyncError(error);
    throw error;
  }

  clearCloudSyncError();
  return result as T;
}
