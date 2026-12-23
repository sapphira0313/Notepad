import {
  getWorkspaceId,
  json,
  readJsonBody,
  requireDatabase,
  type CloudStorageEnv,
} from "../../_shared/cloud-storage";

interface PageRecord {
  data: string;
}

interface StoredPage {
  id: string;
  meta: {
    updatedAt?: number;
  };
  blocks: unknown[];
}

interface PageRequestContext {
  request: Request;
  env: CloudStorageEnv;
}

function getPageId(request: Request): string | null {
  const prefix = "/api/pages/";
  const pathname = new URL(request.url).pathname;
  if (!pathname.startsWith(prefix)) return null;
  const encodedId = pathname.slice(prefix.length).replace(/\/+$/, "");
  return encodedId ? decodeURIComponent(encodedId) : null;
}

export async function onRequestGet({
  request,
  env,
}: PageRequestContext): Promise<Response> {
  const unavailable = requireDatabase(env);
  if (unavailable) return unavailable;
  const workspaceId = getWorkspaceId(request);
  if (!workspaceId) {
    return json({ error: "缺少有效的工作区密钥" }, 401);
  }

  try {
    const pageId = getPageId(request);
    if (pageId) {
      const row = await env.DB!.prepare(
        "SELECT data FROM pages WHERE workspace_id = ? AND id = ?"
      )
        .bind(workspaceId, pageId)
        .first<PageRecord>();
      return json({ data: row ? JSON.parse(row.data) : null });
    }

    const result = await env.DB!.prepare(
      "SELECT data FROM pages WHERE workspace_id = ? ORDER BY updated_at DESC"
    )
      .bind(workspaceId)
      .all<PageRecord>();
    return json({ data: result.results.map((row) => JSON.parse(row.data)) });
  } catch {
    return json({ error: "读取 Cloudflare 页面失败" }, 500);
  }
}

export async function onRequestPut({
  request,
  env,
}: PageRequestContext): Promise<Response> {
  const unavailable = requireDatabase(env);
  if (unavailable) return unavailable;
  const workspaceId = getWorkspaceId(request);
  if (!workspaceId) {
    return json({ error: "缺少有效的工作区密钥" }, 401);
  }
  const pageId = getPageId(request);
  if (!pageId) {
    return json({ error: "页面 ID 不能为空" }, 400);
  }

  const page = await readJsonBody<StoredPage>(request);
  if (page instanceof Response) return page;
  if (
    !page ||
    page.id !== pageId ||
    !page.meta ||
    !Array.isArray(page.blocks)
  ) {
    return json({ error: "页面数据格式无效" }, 400);
  }

  try {
    await env.DB!.prepare(
      `INSERT INTO pages (workspace_id, id, data, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(workspace_id, id)
       DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`
    )
      .bind(
        workspaceId,
        page.id,
        JSON.stringify(page),
        page.meta.updatedAt ?? Date.now()
      )
      .run();
    return json({ ok: true });
  } catch {
    return json({ error: "保存 Cloudflare 页面失败" }, 500);
  }
}

export async function onRequestDelete({
  request,
  env,
}: PageRequestContext): Promise<Response> {
  const unavailable = requireDatabase(env);
  if (unavailable) return unavailable;
  const workspaceId = getWorkspaceId(request);
  if (!workspaceId) {
    return json({ error: "缺少有效的工作区密钥" }, 401);
  }
  const pageId = getPageId(request);
  if (!pageId) {
    return json({ error: "页面 ID 不能为空" }, 400);
  }

  try {
    await env.DB!.prepare(
      "DELETE FROM pages WHERE workspace_id = ? AND id = ?"
    )
      .bind(workspaceId, pageId)
      .run();
    return json({ ok: true });
  } catch {
    return json({ error: "删除 Cloudflare 页面失败" }, 500);
  }
}
