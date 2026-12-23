"use client";

import React, { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import {
  X,
  Sun,
  Moon,
  Monitor,
  Info,
  Download,
  Upload,
  Trash2,
  Palette,
  Cloud,
  Copy,
} from "lucide-react";
import { getStorage } from "../lib/storage";
import {
  clearCloudSyncError,
  configureCloudSync,
  getCloudSyncError,
  getCloudWorkspaceId,
  isCloudSyncEnabled,
  reportCloudSyncError,
  setCloudSyncEnabled,
} from "../lib/cloudSync";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const { theme, setTheme } = useTheme();
  const [activeTab, setActiveTab] = useState("appearance");
  const [cloudEnabled, setCloudEnabled] = useState(false);
  const [workspaceKey, setWorkspaceKey] = useState("");
  const [cloudStatus, setCloudStatus] = useState<"idle" | "syncing" | "success" | "error">("idle");
  const [cloudMessage, setCloudMessage] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setCloudEnabled(isCloudSyncEnabled());
    setWorkspaceKey(getCloudWorkspaceId() ?? "");
    const storedError = getCloudSyncError();
    setCloudStatus(storedError ? "error" : "idle");
    setCloudMessage(storedError ?? "");
    const handleCloudStatus = () => {
      const error = getCloudSyncError();
      if (error) {
        setCloudStatus("error");
        setCloudMessage(error);
      }
    };
    window.addEventListener("cloud-docs-sync-status", handleCloudStatus);
    return () =>
      window.removeEventListener("cloud-docs-sync-status", handleCloudStatus);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCloudConnect = async () => {
    setCloudStatus("syncing");
    setCloudMessage("");
    try {
      const key = workspaceKey.trim() || crypto.randomUUID();
      configureCloudSync(true, key);
      setWorkspaceKey(key);
      await (await getStorage()).syncWithCloudflare();
      setCloudEnabled(true);
      setCloudStatus("success");
      setCloudMessage("同步完成。重新载入页面后将应用合并后的云端数据。");
    } catch (error) {
      setCloudSyncEnabled(false);
      setCloudEnabled(false);
      setCloudStatus("error");
      reportCloudSyncError(error);
      setCloudMessage(
        error instanceof Error ? error.message : "连接 Cloudflare 失败"
      );
    }
  };

  const handleCloudDisconnect = () => {
    setCloudSyncEnabled(false);
    setCloudEnabled(false);
    setCloudStatus("idle");
    clearCloudSyncError();
    setCloudMessage("云端同步已关闭；本地 IndexedDB 数据不受影响。");
  };

  const handleCopyWorkspaceKey = async () => {
    if (!workspaceKey) return;
    try {
      await navigator.clipboard.writeText(workspaceKey);
      setCloudMessage("工作区密钥已复制。请妥善保管，拥有此密钥即可访问云端数据。");
    } catch (error) {
      setCloudStatus("error");
      setCloudMessage(
        error instanceof Error ? error.message : "复制工作区密钥失败"
      );
    }
  };

  const handleExportAll = () => {
    alert("导出所有数据功能开发中...");
  };

  const handleImportAll = () => {
    alert("导入数据功能开发中...");
  };

  const handleClearData = () => {
    if (confirm("确定要清空所有数据吗？此操作不可恢复！")) {
      indexedDB.deleteDatabase("notion-local-db");
      window.location.reload();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-2xl bg-popover border border-border rounded-xl shadow-2xl overflow-hidden max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-lg font-semibold">设置</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden">
          <div className="w-48 border-r border-border p-2 space-y-1 shrink-0">
            <button
              onClick={() => setActiveTab("appearance")}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                activeTab === "appearance"
                  ? "bg-primary/10 text-primary font-medium"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              }`}
            >
              <Palette size={16} />
              外观
            </button>
            <button
              onClick={() => setActiveTab("data")}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                activeTab === "data"
                  ? "bg-primary/10 text-primary font-medium"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              }`}
            >
              <Download size={16} />
              数据管理
            </button>
            <button
              onClick={() => setActiveTab("cloud")}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                activeTab === "cloud"
                  ? "bg-primary/10 text-primary font-medium"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              }`}
            >
              <Cloud size={16} />
              云端存储
            </button>
            <button
              onClick={() => setActiveTab("about")}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                activeTab === "about"
                  ? "bg-primary/10 text-primary font-medium"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              }`}
            >
              <Info size={16} />
              关于
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            {activeTab === "appearance" && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-sm font-semibold mb-4">主题模式</h3>
                  <div className="grid grid-cols-3 gap-3">
                    <button
                      onClick={() => setTheme("light")}
                      className={`flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all ${
                        theme === "light"
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-muted-foreground/30"
                      }`}
                    >
                      <Sun size={24} className="text-amber-500" />
                      <span className="text-sm font-medium">浅色</span>
                    </button>
                    <button
                      onClick={() => setTheme("dark")}
                      className={`flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all ${
                        theme === "dark"
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-muted-foreground/30"
                      }`}
                    >
                      <Moon size={24} className="text-indigo-500" />
                      <span className="text-sm font-medium">深色</span>
                    </button>
                    <button
                      onClick={() => setTheme("system")}
                      className={`flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all ${
                        theme === "system"
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-muted-foreground/30"
                      }`}
                    >
                      <Monitor size={24} className="text-gray-500" />
                      <span className="text-sm font-medium">跟随系统</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "data" && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-sm font-semibold mb-2">数据导出</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    将所有文档数据导出为 JSON 文件，方便备份和迁移。
                  </p>
                  <button
                    onClick={handleExportAll}
                    className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
                  >
                    <Download size={16} />
                    导出所有数据
                  </button>
                </div>

                <div className="pt-4 border-t border-border">
                  <h3 className="text-sm font-semibold mb-2">数据导入</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    从之前导出的 JSON 文件中恢复数据。
                  </p>
                  <button
                    onClick={handleImportAll}
                    className="flex items-center gap-2 px-4 py-2 bg-secondary text-secondary-foreground rounded-lg text-sm font-medium hover:bg-secondary/80 transition-colors"
                  >
                    <Upload size={16} />
                    导入数据
                  </button>
                </div>

                <div className="pt-4 border-t border-border">
                  <h3 className="text-sm font-semibold mb-2 text-destructive">
                    清空数据
                  </h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    永久删除所有文档和数据，此操作不可恢复。
                  </p>
                  <button
                    onClick={handleClearData}
                    className="flex items-center gap-2 px-4 py-2 bg-destructive text-destructive-foreground rounded-lg text-sm font-medium hover:bg-destructive/90 transition-colors"
                  >
                    <Trash2 size={16} />
                    清空所有数据
                  </button>
                </div>
              </div>
            )}

            {activeTab === "cloud" && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-sm font-semibold mb-2">
                    Cloudflare D1 云端存储
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    页面与工作区会在本地保存的同时同步到 Cloudflare D1。首次连接会合并本地和云端页面；同一页面以更新时间较新的版本为准。
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="cloud-workspace-key"
                    className="block text-sm font-medium mb-2"
                  >
                    工作区密钥
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="cloud-workspace-key"
                      type="password"
                      autoComplete="off"
                      value={workspaceKey}
                      onChange={(event) => setWorkspaceKey(event.target.value)}
                      placeholder="留空以创建新工作区"
                      className="min-w-0 flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring/30"
                    />
                    <button
                      onClick={handleCopyWorkspaceKey}
                      disabled={!workspaceKey}
                      title="复制工作区密钥"
                      aria-label="复制工作区密钥"
                      className="rounded-md border border-border p-2 text-muted-foreground hover:bg-accent disabled:opacity-40"
                    >
                      <Copy size={16} />
                    </button>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    密钥是访问云端工作区的凭证。请保密；在其他设备输入相同密钥即可连接该工作区。
                  </p>
                </div>

                {cloudMessage && (
                  <p
                    role="status"
                    className={`text-sm ${
                      cloudStatus === "error"
                        ? "text-destructive"
                        : "text-muted-foreground"
                    }`}
                  >
                    {cloudMessage}
                  </p>
                )}

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={handleCloudConnect}
                    disabled={cloudStatus === "syncing"}
                    className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
                  >
                    {cloudStatus === "syncing"
                      ? "正在同步..."
                      : cloudEnabled
                        ? "重新连接并同步"
                        : "连接并启用"}
                  </button>
                  {cloudEnabled && (
                    <button
                      onClick={handleCloudDisconnect}
                      className="rounded-md border border-border px-4 py-2 text-sm hover:bg-accent"
                    >
                      关闭云端同步
                    </button>
                  )}
                  {cloudStatus === "success" && (
                    <button
                      onClick={() => window.location.reload()}
                      className="rounded-md border border-border px-4 py-2 text-sm hover:bg-accent"
                    >
                      重新载入
                    </button>
                  )}
                </div>

                <div className="border-t border-border pt-4 text-xs text-muted-foreground">
                  首次部署前需在 Cloudflare 创建 D1 数据库、将数据库 ID 写入
                  <code className="mx-1 rounded bg-muted px-1 py-0.5">
                    wrangler.toml
                  </code>
                  ，并应用
                  <code className="mx-1 rounded bg-muted px-1 py-0.5">
                    migrations/
                  </code>
                  下的迁移脚本。详见 README。
                </div>
              </div>
            )}

            {activeTab === "about" && (
              <div className="space-y-6">
                <div className="text-center py-8">
                  <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                    <span className="text-3xl">📝</span>
                  </div>
                  <h3 className="text-xl font-bold mb-1">云文档</h3>
                  <p className="text-sm text-muted-foreground">
                    版本 1.0.0
                  </p>
                </div>
                <div className="space-y-3 text-sm text-muted-foreground">
                  <p>
                    一个本地优先的 Notion-like 富文本记事本，数据保存在浏览器中，也可选择同步到 Cloudflare D1。
                  </p>
                  <ul className="list-disc list-inside space-y-1">
                    <li>支持 Markdown / HTML 导入导出</li>
                    <li>支持多级文档嵌套</li>
                    <li>深色 / 浅色主题切换</li>
                    <li>支持本地 IndexedDB 与可选的 Cloudflare D1 云端同步</li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
