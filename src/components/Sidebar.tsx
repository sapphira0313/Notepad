/**
 * Sidebar.tsx — 侧边栏组件
 *
 * 功能：
 * - 文档列表（虚拟滚动）
 * - 搜索过滤
 * - 新建文档
 * - 标签切换（全部/最近/收藏）
 * - 表格视图入口
 *
 * 对应原 16n_7288zoqtd.js 中的 nb 组件。
 */

"use client";

import React, { useMemo, useCallback } from "react";
import { useEditorStore } from "../store/editorStore";
import { useSidebarStore } from "../store/sidebarStore";
import { PageTreeItem } from "./PageTreeItem";
import {
  FileTextIcon,
  ClockIcon,
  StarIcon,
  PlusIcon,
  SearchIcon,
} from "./ColorfulIcons";

// ─── 主组件 ─────────────────────────────────────────────────────────

export function Sidebar() {
  const rootPageIds = useEditorStore((s) => s.rootPageIds);
  const pages = useEditorStore((s) => s.pages);
  const currentPageId = useEditorStore((s) => s.currentPageId);
  const loadPage = useEditorStore((s) => s.loadPage);
  const createPage = useEditorStore((s) => s.createPage);

  const {
    sidebarOpen,
    activeTab,
    mainView,
    searchQuery,
    setActiveTab,
    setMainView,
    setSearchQuery,
  } = useSidebarStore();

  // ── 搜索过滤 ──
  const filteredIds = useMemo(() => {
    let ids = rootPageIds;
    
    if (activeTab === "starred") {
      ids = Object.values(pages)
        .filter((p) => p.isStarred)
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
        .map((p) => p.id);
    } else if (activeTab === "recent") {
      ids = Object.values(pages)
        .filter((p) => p.lastOpenedAt > 0)
        .sort((a, b) => (b.lastOpenedAt || 0) - (a.lastOpenedAt || 0))
        .slice(0, 20)
        .map((p) => p.id);
    }

    if (!searchQuery.trim()) return ids;
    const q = searchQuery.toLowerCase();
    return ids.filter((id) =>
      pages[id]?.title.toLowerCase().includes(q)
    );
  }, [rootPageIds, pages, searchQuery, activeTab]);

  // ── 处理函数 ──
  const handleCreate = useCallback(
    async (parentId: string | null = null) => {
      const newId = await createPage(parentId);
      await loadPage(newId);
    },
    [createPage, loadPage]
  );

  const handleSelect = useCallback(
    async (id: string) => {
      await loadPage(id);
    },
    [loadPage]
  );

  if (!sidebarOpen) return null;

  return (
    <aside className="w-[250px] max-md:w-[220px] h-full bg-sidebar border-r border-sidebar-border/70 flex flex-col overflow-hidden shrink-0">
      <div className="px-3 pt-3 pb-2">
        <div className="w-full flex items-center gap-2.5 px-2 py-2 rounded-md text-left">
          <span className="w-7 h-7 rounded-md bg-foreground text-background flex items-center justify-center text-sm font-semibold">
            N
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-sidebar-foreground truncate">
              我的工作区
            </span>
            <span className="block text-[11px] text-muted-foreground">
              个人空间
            </span>
          </span>
          <span className="text-xs text-muted-foreground">⌄</span>
        </div>
      </div>

      <div className="px-3 pb-3">
        <div className="relative">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
          <input
            type="text"
            name="sidebar-search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜索"
            className="w-full pl-9 pr-3 py-2 bg-sidebar-accent/60 border border-transparent rounded-md text-sm outline-none placeholder:text-muted-foreground focus:bg-background focus:border-border focus:ring-1 focus:ring-ring/20 transition-all"
          />
        </div>
      </div>

      <nav className="px-2 space-y-0.5">
        <TabButton
          active={activeTab === "all"}
          onClick={() => setActiveTab("all")}
          icon={<FileTextIcon size={16} />}
          label="所有页面"
        />
        <TabButton
          active={activeTab === "recent"}
          onClick={() => setActiveTab("recent")}
          icon={<ClockIcon size={16} />}
          label="最近访问"
        />
        <TabButton
          active={activeTab === "starred"}
          onClick={() => setActiveTab("starred")}
          icon={<StarIcon size={16} />}
          label="收藏"
        />
      </nav>

      <div className="mt-5 px-3 flex items-center justify-between">
        <span className="text-[11px] font-semibold tracking-wide text-muted-foreground">
          {activeTab === "starred"
            ? "收藏夹"
            : activeTab === "recent"
              ? "最近访问"
              : "私人页面"}
        </span>
        <button
          onClick={() => handleCreate(null)}
          className="flex items-center gap-1 rounded px-2 py-1 text-xs text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground transition-colors"
          title="新增页面"
        >
          <PlusIcon size={16} />
          <span>新增页面</span>
        </button>
      </div>

      {/* ── 页面树 ── */}
      <div className="flex-1 min-h-0 overflow-hidden">
        <nav className="h-full overflow-y-auto px-1.5 pt-1">
          {filteredIds.length === 0 ? (
            <div className="px-3 py-6 text-center">
              <p className="text-sm text-muted-foreground">
                {searchQuery ? "没有找到匹配的页面" : "暂无页面"}
              </p>
              {!searchQuery && (
                <button
                  onClick={() => handleCreate(null)}
                  className="mt-2 text-sm text-primary hover:underline"
                >
                  创建第一个页面
                </button>
              )}
            </div>
          ) : (
            filteredIds.map((id) => (
              <PageTreeItem
                key={id}
                pageId={id}
                depth={0}
              />
            ))
          )}
        </nav>
      </div>

      <div className="border-t border-sidebar-border/70 p-2">
        <div className="flex rounded-md bg-sidebar-accent/70 p-0.5">
          <button
            onClick={() => setMainView("editor")}
            className={`flex-1 rounded px-2 py-1.5 text-xs transition-colors ${
              mainView === "editor"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            页面
          </button>
          <button
            onClick={() => setMainView("table")}
            className={`flex-1 rounded px-2 py-1.5 text-xs transition-colors ${
              mainView === "table"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            表格视图
          </button>
        </div>
      </div>
    </aside>
  );
}

// ─── Tab 按钮 ───────────────────────────────────────────────────────

function TabButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center justify-start gap-2.5 px-2.5 py-2 rounded-md text-sm transition-colors ${
        active
          ? "font-medium text-sidebar-foreground bg-sidebar-accent"
          : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/70"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}
