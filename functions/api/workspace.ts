import {
  getWorkspaceId,
  json,
  readJsonBody,
  requireDatabase,
  type CloudStorageEnv,
} from "../_shared/cloud-storage";

interface WorkspaceRecord {
  data: string;
}

export async function onRequestGet({
  request,
  env,
}: {
  request: Request;
  env: CloudStorageEnv;
}): Promise<Response> {
  const unavailable = requireDatabase(env);
  if (unavailable) return unavailable;
  const workspaceId = getWorkspaceId(request);
  if (!workspaceId) {
    return json({ error: "缺少有效的工作区密钥" }, 401);
  }

  try {
    const row = await env.DB!.prepare(
      "SELECT data FROM workspaces WHERE id = ?"
    )
      .bind(workspaceId)
      .first<WorkspaceRecord>();
    return json({ data: row ? JSON.parse(row.data) : null });
  } catch {
    return json({ error: "读取 Cloudflare 工作区失败" }, 500);
  }
}

export async function onRequestPut({
  request,
  env,
}: {
  request: Request;
  env: CloudStorageEnv;
}): Promise<Response> {
  const unavailable = requireDatabase(env);
  if (unavailable) return unavailable;
  const workspaceId = getWorkspaceId(request);
  if (!workspaceId) {
    return json({ error: "缺少有效的工作区密钥" }, 401);
  }

  const data = await readJsonBody<Record<string, unknown>>(request);
  if (data instanceof Response) return data;
  if (
    !data ||
    !Array.isArray(data.rootPageIds) ||
    !data.pageTree ||
    typeof data.pageTree !== "object"
  ) {
    return json({ error: "工作区数据格式无效" }, 400);
  }

  try {
    await env.DB!.prepare(
      `INSERT INTO workspaces (id, data, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`
    )
      .bind(workspaceId, JSON.stringify(data), Date.now())
      .run();
    return json({ ok: true });
  } catch {
    return json({ error: "保存 Cloudflare 工作区失败" }, 500);
  }
}
