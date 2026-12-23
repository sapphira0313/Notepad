export interface D1Result<T> {
  results: T[];
}

export interface D1Statement {
  bind(...values: (string | number | null)[]): D1Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<D1Result<T>>;
  run(): Promise<unknown>;
}

export interface CloudStorageEnv {
  DB?: {
    prepare(query: string): D1Statement;
  };
}

export interface PagesFunctionContext {
  request: Request;
  env: CloudStorageEnv;
  params: Record<string, string>;
}

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

export function getWorkspaceId(request: Request): string | null {
  const workspaceId = request.headers.get("X-Workspace-Id");
  return workspaceId &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      workspaceId
    )
    ? workspaceId
    : null;
}

export function requireDatabase(env: CloudStorageEnv): Response | null {
  return env.DB
    ? null
    : json(
        {
          error:
            "Cloudflare D1 尚未配置。请在 wrangler.toml 绑定数据库并应用 migrations。",
        },
        503
      );
}

export async function readJsonBody<T>(request: Request): Promise<T | Response> {
  const text = await request.text();
  if (text.length > 1_000_000) {
    return json({ error: "请求内容超过 1 MB 限制" }, 413);
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    return json({ error: "请求内容不是有效的 JSON" }, 400);
  }
}
