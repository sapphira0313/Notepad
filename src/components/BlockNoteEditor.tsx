"use client";

import { useEffect, useCallback, useState, useRef } from "react";
import { useTheme } from "next-themes";
import {
  DragHandleMenu,
  SideMenu,
  SideMenuController,
  TableColumnHeaderItem,
  TableRowHeaderItem,
  useCreateBlockNote,
  useEditorChange,
  type DragHandleMenuProps,
  type SideMenuProps,
} from "@blocknote/react";
import { BlockNoteView } from "@blocknote/mantine";
import { SuggestionMenuController } from "@blocknote/react";
import {
  checkBlockHasDefaultProp,
  checkBlockTypeHasDefaultProp,
  type BlockNoteEditor as BlockNoteEditorType,
} from "@blocknote/core";
import { zh } from "@blocknote/core/locales";
import "@blocknote/mantine/style.css";
import { type StoredBlock } from "../lib/storage";
import { TIcon } from "./BlockIcons";
import { SlashEmojiPicker } from "./SlashEmojiPicker";
import {
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Code,
  Quote,
  Minus,
  Link,
  SquareCheck,
  Table,
  Info,
  Highlighter,
  Calculator,
  CheckSquare,
  Superscript,
  Palette,
  Trash2,
  X,
} from "lucide-react";

const DEFAULT_BLOCK: StoredBlock = {
  id: "default-paragraph-block",
  type: "paragraph",
  props: {},
  content: [],
  children: [],
};

function getInitialContent(blocks: StoredBlock[] | undefined): StoredBlock[] {
  if (Array.isArray(blocks) && blocks.length > 0) {
    return blocks;
  }
  return [DEFAULT_BLOCK];
}

interface CustomSlashItem {
  id: string;
  title: string;
  category: string;
  subCategory: string;
  icon: React.ReactNode;
  keywords?: string[];
  action?: (editor: BlockNoteEditorType) => void;
  blockType?: string;
  blockProps?: Record<string, any>;
}

const SLASH_GROUPS = ["文本格式", "段落设置", "插入"] as const;

function getSlashGroup(item: CustomSlashItem): (typeof SLASH_GROUPS)[number] {
  if (["paragraph", "heading1", "heading2", "heading3", "link"].includes(item.id)) {
    return "文本格式";
  }
  if (
    [
      "quote",
      "numberedList",
      "bulletList",
      "task",
      "checklist",
      "highlight",
      "deleteBlock",
      "color",
    ].includes(item.id)
  ) {
    return "段落设置";
  }
  return "插入";
}

const iconSize = 18;

const SLASH_MENU_ITEMS: CustomSlashItem[] = [
  { id: "paragraph", title: "文本", category: "常用", subCategory: "文本格式", icon: <TIcon size={iconSize} />, keywords: ["文本", "段落"], blockType: "paragraph" },
  { id: "heading1", title: "一级标题", category: "常用", subCategory: "文本格式", icon: <Heading1 size={iconSize} />, keywords: ["标题", "一级"], blockType: "heading", blockProps: { level: 1 } },
  { id: "heading2", title: "二级标题", category: "常用", subCategory: "文本格式", icon: <Heading2 size={iconSize} />, keywords: ["标题", "二级"], blockType: "heading", blockProps: { level: 2 } },
  { id: "heading3", title: "三级标题", category: "常用", subCategory: "文本格式", icon: <Heading3 size={iconSize} />, keywords: ["标题", "三级"], blockType: "heading", blockProps: { level: 3 } },
  { id: "link", title: "链接", category: "常用", subCategory: "文本格式", icon: <Link size={iconSize} />, keywords: ["链接", "超链接"], blockType: "paragraph" },
  { id: "numberedList", title: "有序列表", category: "常用", subCategory: "段落设置", icon: <ListOrdered size={iconSize} />, keywords: ["列表", "有序"], blockType: "numberedListItem" },
  { id: "bulletList", title: "无序列表", category: "常用", subCategory: "段落设置", icon: <List size={iconSize} />, keywords: ["列表", "无序"], blockType: "bulletListItem" },
  { id: "task", title: "任务", category: "常用", subCategory: "段落设置", icon: <SquareCheck size={iconSize} />, keywords: ["列表", "任务", "待办"], blockType: "checkListItem", blockProps: { checked: false } },
  { id: "checklist", title: "任务清单", category: "常用", subCategory: "段落设置", icon: <CheckSquare size={iconSize} />, keywords: ["清单", "任务"] },
  { id: "quote", title: "引用", category: "常用", subCategory: "段落设置", icon: <Quote size={iconSize} />, keywords: ["引用"] },
  { id: "highlight", title: "高亮块", category: "常用", subCategory: "段落设置", icon: <Highlighter size={iconSize} />, keywords: ["高亮", "标记"] },
  { id: "deleteBlock", title: "删除当前块", category: "常用", subCategory: "段落设置", icon: <Trash2 size={iconSize} />, keywords: ["删除", "移除"] },
  { id: "color", title: "颜色", category: "常用", subCategory: "段落设置", icon: <Palette size={iconSize} />, keywords: ["颜色", "文字颜色", "背景颜色"] },
  { id: "footnote", title: "脚注", category: "常用", subCategory: "插入", icon: <Superscript size={iconSize} />, keywords: ["脚注", "注释"] },
  { id: "table", title: "表格", category: "常用", subCategory: "插入", icon: <Table size={iconSize} />, keywords: ["表格", "数据"], blockType: "table", blockProps: { columns: 3, rows: 3 } },
  { id: "callout", title: "标注", category: "常用", subCategory: "插入", icon: <Info size={iconSize} />, keywords: ["标注", "提示"], blockType: "quote" },
  { id: "divider", title: "分隔线", category: "常用", subCategory: "插入", icon: <Minus size={iconSize} />, keywords: ["分隔", "分割"] },
  { id: "codeBlock", title: "代码块", category: "常用", subCategory: "插入", icon: <Code size={iconSize} />, keywords: ["代码", "编程"], blockType: "codeBlock" },
  { id: "math", title: "数学块", category: "常用", subCategory: "插入", icon: <Calculator size={iconSize} />, keywords: ["数学", "公式", "LaTeX"] },
];

const BLOCK_COLORS = [
  { value: "default", label: "默认", swatch: "#ffffff" },
  { value: "gray", label: "灰色", swatch: "#6b7280" },
  { value: "brown", label: "棕色", swatch: "#9a6b4f" },
  { value: "red", label: "红色", swatch: "#ef4444" },
  { value: "orange", label: "橙色", swatch: "#f97316" },
  { value: "yellow", label: "黄色", swatch: "#eab308" },
  { value: "green", label: "绿色", swatch: "#22c55e" },
  { value: "blue", label: "蓝色", swatch: "#3b82f6" },
  { value: "purple", label: "紫色", swatch: "#a855f7" },
  { value: "pink", label: "粉色", swatch: "#ec4899" },
] as const;

const CustomDragHandleMenu = (props: DragHandleMenuProps) => (
  <DragHandleMenu {...props}>
    <TableRowHeaderItem {...(props as any)}>标题行</TableRowHeaderItem>
    <TableColumnHeaderItem {...(props as any)}>标题列</TableColumnHeaderItem>
  </DragHandleMenu>
);

const CustomSideMenu = (props: SideMenuProps) => (
  <SideMenu {...props} dragHandleMenu={CustomDragHandleMenu} />
);

function CustomSlashMenu({ items, selectedIndex, onItemClick }: {
  items: CustomSlashItem[];
  selectedIndex: number;
  onItemClick: (item: CustomSlashItem) => void;
}) {
  const selectedItem = items[selectedIndex];

  return (
    <div className="bg-popover border border-border rounded-xl shadow-2xl w-[320px] max-w-[calc(100vw-24px)] max-h-[min(480px,70vh)] overflow-y-auto overflow-x-hidden p-1.5">
      {SLASH_GROUPS.map((group) => {
        const groupItems = items.filter((item) => getSlashGroup(item) === group);
        if (groupItems.length === 0) return null;

        return (
          <section key={group} aria-label={group}>
            <h3 className="px-2.5 pt-2.5 pb-1 text-[11px] font-medium text-muted-foreground">
              {group}
            </h3>
            {groupItems.map((item) => {
              const isSelected = selectedItem?.id === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => onItemClick(item)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-left transition-colors ${
                    isSelected
                      ? "bg-accent text-accent-foreground"
                      : "text-foreground hover:bg-accent/70"
                  }`}
                >
                  <span className="flex-shrink-0 w-5 h-5 flex items-center justify-center text-muted-foreground">
                    {item.icon}
                  </span>
                  <span className="flex-1 min-w-0 text-[13px]">{item.title}</span>
                  {isSelected && (
                    <span className="flex-shrink-0 text-[10px] text-muted-foreground">
                      Enter
                    </span>
                  )}
                </button>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}

function ColorOptions({
  title,
  onSelect,
}: {
  title: string;
  onSelect: (color: (typeof BLOCK_COLORS)[number]["value"]) => void;
}) {
  return (
    <section className="mb-3 last:mb-0">
      <h3 className="mb-2 text-xs text-muted-foreground">{title}</h3>
      <div className="grid grid-cols-5 gap-1">
        {BLOCK_COLORS.map((color) => (
          <button
            key={color.value}
            onClick={() => onSelect(color.value)}
            title={color.label}
            aria-label={`${title}：${color.label}`}
            className="flex items-center justify-center rounded-md p-1.5 hover:bg-accent"
          >
            <span
              className="h-5 w-5 rounded-full border border-border"
              style={{ backgroundColor: color.swatch }}
            />
          </button>
        ))}
      </div>
    </section>
  );
}

export function BlockNoteEditor({
  pageData,
  onEditorReady,
  onContentChange,
}: {
  pageData: {
    blocks: StoredBlock[];
  } | null;
  onEditorReady: (editor: BlockNoteEditorType) => void;
  onContentChange: () => void;
}) {
  const { resolvedTheme } = useTheme();
  const initialContent = getInitialContent(pageData?.blocks);
  const colorScheme = resolvedTheme === "dark" ? "dark" : "light";

  const editor = useCreateBlockNote({
    initialContent: initialContent as any,
    dictionary: zh,
  });

  // 自定义主题 - 移除代码块边框
  const customTheme = {
    colors: {
      editor: {
        background: colorScheme === "dark" ? "#0d1117" : "#ffffff",
        text: colorScheme === "dark" ? "#e6edf3" : "#1a1a1a",
      },
    },
  };

  useEditorChange(onContentChange, editor);

  useEffect(() => {
    if (editor) {
      onEditorReady(editor);
    }
  }, [editor, onEditorReady]);

  // 强制移除代码块边框
  useEffect(() => {
    const removeBorders = () => {
      const codeBlocks = document.querySelectorAll(
        '.bn-root pre, .bn-root .bn-code-block, .ProseMirror pre, [data-color-scheme] pre, ' +
        '.bn-block-content.language-text, .bn-block-content[data-language], .bn-cell .bn-block-content.language-text'
      );
      codeBlocks.forEach((el) => {
        (el as HTMLElement).style.border = 'none !important';
        (el as HTMLElement).style.outline = 'none !important';
        (el as HTMLElement).style.backgroundColor = '';
      });
    };

    // 初始执行
    removeBorders();

    // 设置定时器定期检查并移除边框
    const interval = setInterval(removeBorders, 500);
    return () => clearInterval(interval);
  }, []);

  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [colorPickerBlockId, setColorPickerBlockId] = useState<string | null>(null);

  const handleEmojiSelect = (emoji: string) => {
    try {
      const cursorPos = editor.getTextCursorPosition();
      if (cursorPos && cursorPos.block) {
        editor.transact((tr) => {
          tr.insertText(emoji);
        });
      } else {
        console.warn("No cursor position, inserting at start");
        const blocks = editor.document;
        if (blocks.length > 0) {
          const firstBlock = blocks[0];
          editor.insertBlocks(
            [{ type: "paragraph", content: [{ type: "text", text: emoji, styles: {} }] }],
            firstBlock,
            "after"
          );
        } else {
          editor.pasteText(emoji);
        }
      }
    } catch (e) {
      console.error("Failed to insert emoji:", e);
      const blocks = editor.document;
      if (blocks.length > 0) {
        const firstBlock = blocks[0];
        editor.insertBlocks(
          [{ type: "paragraph", content: [{ type: "text", text: emoji, styles: {} }] }],
          firstBlock,
          "after"
        );
      } else {
        editor.pasteText(emoji);
      }
    }
  };

  const handleItemClick = useCallback((item: CustomSlashItem) => {
    try {
      const cursorPos = editor.getTextCursorPosition();
      if (!cursorPos || !cursorPos.block) {
        alert("请先点击编辑区再使用此功能");
        return;
      }
      const currentBlock = cursorPos.block as any;
      
      if (item.action) {
        item.action(editor);
        return;
      }

      const getIsEmptyBlock = (block: any) => {
        const content = block.content as any[] | undefined;
        return !content || content.length === 0 ||
          (content.length === 1 && content[0].type === "text" && !content[0].text);
      };

      // 安全地替换当前块或在其后插入
      const insertOrReplace = (blocks: any[]) => {
        const isEmptyBlock = getIsEmptyBlock(currentBlock);
        if (isEmptyBlock && currentBlock.id) {
          // 先插入新块，再删除空块，避免 replaceBlocks 的 isInGroup 问题
          (editor as any).insertBlocks(blocks, currentBlock, "after");
          // 延迟删除原空块
          setTimeout(() => {
            try {
              (editor as any).removeBlocks([currentBlock]);
            } catch (e) {
              console.warn("removeBlocks failed:", e);
            }
          }, 0);
        } else {
          (editor as any).insertBlocks(blocks, currentBlock, "after");
        }
      };

      // 安全地更新当前块类型
      const updateBlockType = (type: string, props?: any) => {
        const isEmptyBlock = getIsEmptyBlock(currentBlock);
        if (isEmptyBlock) {
          // 使用 insertBlocks + removeBlocks 代替 updateBlock，避免 isInGroup 问题
          (editor as any).insertBlocks(
            [{ type, props, content: currentBlock.content || [] }],
            currentBlock,
            "after"
          );
          setTimeout(() => {
            try {
              (editor as any).removeBlocks([currentBlock]);
            } catch (e) {
              console.warn("removeBlocks failed:", e);
            }
          }, 0);
        } else {
          (editor as any).insertBlocks(
            [{ type, props }],
            currentBlock,
            "after"
          );
        }
      };

      switch (item.id) {
        case "deleteBlock": {
          editor.removeBlocks([currentBlock]);
          return;
        }

        case "color": {
          setColorPickerBlockId(currentBlock.id);
          return;
        }

        case "footnote": {
          const nextFootnoteNumber =
            editor.document.reduce((maxNumber, block: any) => {
              const blockNumber = (block.content ?? []).reduce(
                (max: number, inline: any) => {
                  const match =
                    inline.type === "text"
                      ? inline.text.match(/^\[\^(\d+)\]/)
                      : null;
                  return Math.max(max, Number(match?.[1] ?? 0));
                },
                0
              );
              return Math.max(maxNumber, blockNumber);
            }, 0) + 1;
          const marker = `[^${nextFootnoteNumber}]`;
          (editor as any).insertInlineContent([
            { type: "text", text: marker, styles: {} },
          ]);
          (editor as any).insertBlocks(
            [
              {
                type: "paragraph",
                content: [
                  {
                    type: "text",
                    text: `${marker} 脚注内容`,
                    styles: {},
                  },
                ],
              },
            ],
            currentBlock,
            "after"
          );
          return;
        }

        case "link": {
          const url = prompt("请输入链接地址：", "https://");
          if (url) {
            const selectedText = editor.getSelectedText();
            if (selectedText) {
              (editor as any).createInlineContentLink(url);
            } else {
              (editor as any).insertInlineContent([
                { type: "link", href: url, content: [{ type: "text", text: url, styles: {} }] },
              ]);
            }
          }
          return;
        }

        case "highlight": {
          updateBlockType("quote");
          return;
        }

        case "table": {
          const columns = item.blockProps?.columns || 3;
          const rows = item.blockProps?.rows || 3;
          const tableBlock = {
            type: "table" as const,
            props: { columns, rows },
            content: [],
          };
          insertOrReplace([tableBlock]);
          return;
        }

        case "toc": {
          const blocks = (editor as any).document;
          const headings = blocks.filter((b: any) => b.type === "heading");
          
          const tocBlocks: any[] = [
            {
              type: "paragraph",
              content: [{ type: "text", text: "📑 目录", styles: { bold: true } }],
            },
          ];

          if (headings.length === 0) {
            tocBlocks.push({
              type: "paragraph",
              content: [{ type: "text", text: "暂无标题，添加标题后自动生成目录", styles: { textColor: "grey" } }],
            });
          } else {
            headings.forEach((heading: any, idx: number) => {
              const level = heading.props?.level || 1;
              const text = (heading.content || [])
                .map((c: any) => c.text || "")
                .join("") || `标题 ${idx + 1}`;
              const indent = "　".repeat(level - 1);
              tocBlocks.push({
                type: "paragraph",
                content: [{ type: "text", text: `${indent}${idx + 1}. ${text}`, styles: {} }],
              });
            });
          }

          (editor as any).insertBlocks(tocBlocks, currentBlock, "after");
          return;
        }

        case "checklist": {
          const checklistBlocks = [
            { type: "checkListItem", props: { checked: false }, content: [{ type: "text", text: "任务 1", styles: {} }] },
            { type: "checkListItem", props: { checked: false }, content: [{ type: "text", text: "任务 2", styles: {} }] },
            { type: "checkListItem", props: { checked: false }, content: [{ type: "text", text: "任务 3", styles: {} }] },
          ];
          insertOrReplace(checklistBlocks);
          return;
        }

        case "template": {
          const templateBlocks = [
            {
              type: "heading",
              props: { level: 1 },
              content: [{ type: "text", text: "📋 项目计划", styles: {} }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "项目概述", styles: { bold: true, textColor: "blue" } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "在这里简要描述项目的背景和目标...", styles: {} }],
            },
            {
              type: "heading",
              props: { level: 2 },
              content: [{ type: "text", text: "任务清单", styles: {} }],
            },
            { type: "checkListItem", props: { checked: false }, content: [{ type: "text", text: "需求分析", styles: {} }] },
            { type: "checkListItem", props: { checked: false }, content: [{ type: "text", text: "方案设计", styles: {} }] },
            { type: "checkListItem", props: { checked: false }, content: [{ type: "text", text: "开发实现", styles: {} }] },
            { type: "checkListItem", props: { checked: false }, content: [{ type: "text", text: "测试验收", styles: {} }] },
            {
              type: "heading",
              props: { level: 2 },
              content: [{ type: "text", text: "时间线", styles: {} }],
            },
            {
              type: "numberedListItem",
              content: [{ type: "text", text: "第一阶段：第 1-2 周", styles: {} }],
            },
            {
              type: "numberedListItem",
              content: [{ type: "text", text: "第二阶段：第 3-4 周", styles: {} }],
            },
            {
              type: "numberedListItem",
              content: [{ type: "text", text: "第三阶段：第 5-6 周", styles: {} }],
            },
          ];
          insertOrReplace(templateBlocks);
          return;
        }

        case "divider": {
          const dividerBlock = {
            type: "paragraph",
            content: [{ type: "text", text: "――――――――――――――――", styles: { textColor: "gray" } }],
          };
          insertOrReplace([dividerBlock]);
          return;
        }

        case "timeline": {
          const timelineBlocks = [
            {
              type: "paragraph",
              content: [{ type: "text", text: "⏱️ 时间轴", styles: { bold: true } }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "第 1 阶段 - 项目启动", styles: { bold: true, textColor: "blue" } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "　　完成需求分析和方案设计", styles: { textColor: "grey" } }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "第 2 阶段 - 开发实现", styles: { bold: true, textColor: "green" } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "　　完成核心功能开发和测试", styles: { textColor: "grey" } }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "第 3 阶段 - 上线交付", styles: { bold: true, textColor: "purple" } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "　　完成部署上线和验收交付", styles: { textColor: "grey" } }],
            },
          ];
          insertOrReplace(timelineBlocks);
          return;
        }

        case "vote": {
          const voteBlocks = [
            {
              type: "paragraph",
              content: [{ type: "text", text: "📊 投票", styles: { bold: true } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "投票主题：请选择您喜欢的方案", styles: {} }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "🅰️ 方案 A - 方案描述", styles: {} }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "🅱️ 方案 B - 方案描述", styles: {} }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "🅾️ 方案 C - 方案描述", styles: {} }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "截止日期：2024-12-31", styles: { textColor: "grey", italic: true } }],
            },
          ];
          insertOrReplace(voteBlocks);
          return;
        }

        case "schedule":
        case "meeting": {
          const isMeeting = item.id === "meeting";
          const scheduleBlocks = [
            {
              type: "heading",
              props: { level: 1 },
              content: [{ type: "text", text: isMeeting ? "📅 会议议程" : "📆 日程安排", styles: {} }],
            },
            {
              type: "paragraph",
              content: [
                { type: "text", text: "时间：", styles: { bold: true } },
                { type: "text", text: isMeeting ? "2024-01-15 14:00 - 16:00" : "请填写时间", styles: {} },
              ],
            },
            {
              type: "paragraph",
              content: [
                { type: "text", text: "地点：", styles: { bold: true } },
                { type: "text", text: isMeeting ? "会议室 A / 线上会议" : "请填写地点", styles: {} },
              ],
            },
            isMeeting ? {
              type: "paragraph",
              content: [
                { type: "text", text: "参会人：", styles: { bold: true } },
                { type: "text", text: "张三、李四、王五", styles: {} },
              ],
            } : null,
            {
              type: "heading",
              props: { level: 2 },
              content: [{ type: "text", text: isMeeting ? "议程安排" : "日程列表", styles: {} }],
            },
            {
              type: "numberedListItem",
              content: [{ type: "text", text: isMeeting ? "开场介绍（10分钟）" : "上午：工作内容 1", styles: {} }],
            },
            {
              type: "numberedListItem",
              content: [{ type: "text", text: isMeeting ? "主题讨论（30分钟）" : "下午：工作内容 2", styles: {} }],
            },
            {
              type: "numberedListItem",
              content: [{ type: "text", text: isMeeting ? "总结与行动项（20分钟）" : "晚上：工作内容 3", styles: {} }],
            },
            isMeeting ? {
              type: "heading",
              props: { level: 2 },
              content: [{ type: "text", text: "行动项", styles: {} }],
            } : null,
            isMeeting ? { type: "checkListItem", props: { checked: false }, content: [{ type: "text", text: "张三 - 完成会议纪要", styles: {} }] } : null,
            isMeeting ? { type: "checkListItem", props: { checked: false }, content: [{ type: "text", text: "李四 - 跟进需求落地", styles: {} }] } : null,
          ].filter(Boolean);
          insertOrReplace(scheduleBlocks);
          return;
        }

        case "countdown": {
          const countdownBlocks = [
            {
              type: "quote",
              content: [
                { type: "text", text: "⏰ 倒计时", styles: { bold: true } },
              ],
            },
            {
              type: "paragraph",
              content: [
                { type: "text", text: "距离目标日期还有 ", styles: {} },
                { type: "text", text: "30 天", styles: { bold: true, textColor: "red" } },
                { type: "text", text: "（2024-12-31）", styles: { textColor: "grey" } },
              ],
            },
            {
              type: "numberedListItem",
              content: [{ type: "text", text: "阶段一：完成准备工作（第 1-10 天）", styles: {} }],
            },
            {
              type: "numberedListItem",
              content: [{ type: "text", text: "阶段二：核心任务执行（第 11-20 天）", styles: {} }],
            },
            {
              type: "numberedListItem",
              content: [{ type: "text", text: "阶段三：收尾与验收（第 21-30 天）", styles: {} }],
            },
          ];
          insertOrReplace(countdownBlocks);
          return;
        }

        case "webCard": {
          const url = prompt("请输入网页链接：", "https://");
          if (url) {
            const webCardBlocks = [
              {
                type: "quote",
                content: [
                  { type: "text", text: "🔗 网页卡片", styles: { bold: true } },
                ],
              },
              {
                type: "paragraph",
                content: [
                  { type: "link", href: url, content: [{ type: "text", text: url, styles: { underline: true } }] },
                ],
              },
            ];
            insertOrReplace(webCardBlocks);
          }
          return;
        }

        case "person":
        case "group": {
          const isGroup = item.id === "group";
          const personBlocks = [
            {
              type: "quote",
              content: [
                { type: "text", text: isGroup ? "👥 群名片" : "👤 人员", styles: { bold: true } },
              ],
            },
            {
              type: "paragraph",
              content: [
                { type: "text", text: isGroup ? "群名称：" : "姓名：", styles: { bold: true } },
                { type: "text", text: isGroup ? "产品研发群" : "张三", styles: {} },
              ],
            },
            {
              type: "paragraph",
              content: [
                { type: "text", text: isGroup ? "群成员：" : "职位：", styles: { bold: true } },
                { type: "text", text: isGroup ? "25人" : "产品经理", styles: {} },
              ],
            },
            {
              type: "paragraph",
              content: [
                { type: "text", text: isGroup ? "群主：" : "部门：", styles: { bold: true } },
                { type: "text", text: isGroup ? "李四" : "产品部", styles: {} },
              ],
            },
            {
              type: "paragraph",
              content: [
                { type: "text", text: "简介：", styles: { bold: true } },
                { type: "text", text: isGroup ? "负责产品研发相关讨论" : "负责产品规划和需求分析", styles: {} },
              ],
            },
          ];
          insertOrReplace(personBlocks);
          return;
        }

        case "dateReminder": {
          const dateStr = prompt("请输入提醒日期（YYYY-MM-DD）：", "2024-12-31");
          if (dateStr) {
            const reminderBlocks = [
              {
                type: "quote",
                content: [
                  { type: "text", text: "🔔 日期提醒", styles: { bold: true } },
                ],
              },
              {
                type: "paragraph",
                content: [
                  { type: "text", text: "提醒日期：", styles: { bold: true } },
                  { type: "text", text: dateStr, styles: { textColor: "red", bold: true } },
                ],
              },
              {
                type: "paragraph",
                content: [
                  { type: "text", text: "提醒事项：", styles: { bold: true } },
                  { type: "text", text: "请在此填写需要提醒的事项", styles: { textColor: "grey" } },
                ],
              },
              {
                type: "checkListItem",
                props: { checked: false },
                content: [{ type: "text", text: "准备相关材料", styles: {} }],
              },
              {
                type: "checkListItem",
                props: { checked: false },
                content: [{ type: "text", text: "确认参会人员", styles: {} }],
              },
              {
                type: "checkListItem",
                props: { checked: false },
                content: [{ type: "text", text: "提前一天复查", styles: {} }],
              },
            ];
            insertOrReplace(reminderBlocks);
          }
          return;
        }

        case "infoCollect": {
          const collectBlocks = [
            {
              type: "heading",
              props: { level: 2 },
              content: [{ type: "text", text: "📋 信息收集表", styles: {} }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "请填写以下信息：", styles: { italic: true, textColor: "grey" } }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "姓名：__________", styles: {} }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "联系方式：__________", styles: {} }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "部门/单位：__________", styles: {} }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "需求/建议：__________", styles: {} }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "提交截止日期：2024-12-31", styles: { textColor: "grey", italic: true } }],
            },
          ];
          insertOrReplace(collectBlocks);
          return;
        }

        case "emoji": {
          console.log("Emoji clicked, opening picker");
          setShowEmojiPicker(true);
          return;
        }

        case "spreadsheet": {
          const spreadsheetBlocks = [
            {
              type: "heading",
              props: { level: 2 },
              content: [{ type: "text", text: "📊 电子表格", styles: {} }],
            },
            {
              type: "table",
              props: { columns: 5, rows: 6 },
              content: [],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "提示：使用表格功能创建和管理数据", styles: { textColor: "grey" } }],
            },
          ];
          insertOrReplace(spreadsheetBlocks);
          return;
        }

        case "multiTable": {
          const multiTableBlocks = [
            {
              type: "heading",
              props: { level: 2 },
              content: [{ type: "text", text: "📈 多维表格", styles: {} }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "字段名称", styles: { bold: true, textColor: "blue" } }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "📝 单行文本 - 用于输入简短文本内容", styles: {} }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "📝 多行文本 - 用于输入较长文本内容", styles: {} }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "🔢 数字 - 用于输入数值数据", styles: {} }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "📅 日期 - 用于记录日期信息", styles: {} }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "✅ 复选框 - 用于标记完成状态", styles: {} }],
            },
            {
              type: "table",
              props: { columns: 4, rows: 4 },
              content: [],
            },
          ];
          insertOrReplace(multiTableBlocks);
          return;
        }

        case "kanban": {
          const kanbanBlocks = [
            {
              type: "heading",
              props: { level: 2 },
              content: [{ type: "text", text: "📋 看板", styles: {} }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "🚩 待办", styles: { bold: true, textColor: "blue" } }],
            },
            { type: "checkListItem", props: { checked: false }, content: [{ type: "text", text: "任务 1 - 待处理", styles: {} }] },
            { type: "checkListItem", props: { checked: false }, content: [{ type: "text", text: "任务 2 - 待处理", styles: {} }] },
            {
              type: "paragraph",
              content: [{ type: "text", text: "🔄 进行中", styles: { bold: true, textColor: "orange" } }],
            },
            { type: "checkListItem", props: { checked: false }, content: [{ type: "text", text: "任务 3 - 开发中", styles: {} }] },
            {
              type: "paragraph",
              content: [{ type: "text", text: "✅ 已完成", styles: { bold: true, textColor: "green" } }],
            },
            { type: "checkListItem", props: { checked: true }, content: [{ type: "text", text: "任务 4 - 已完成", styles: {} }] },
          ];
          insertOrReplace(kanbanBlocks);
          return;
        }

        case "gantt": {
          const ganttBlocks = [
            {
              type: "heading",
              props: { level: 2 },
              content: [{ type: "text", text: "📅 甘特图", styles: {} }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "项目时间规划表", styles: { textColor: "grey" } }],
            },
            {
              type: "table",
              props: { columns: 4, rows: 5 },
              content: [],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "第一阶段：第 1-2 周", styles: {} }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "第二阶段：第 3-4 周", styles: {} }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "第三阶段：第 5-6 周", styles: {} }],
            },
          ];
          insertOrReplace(ganttBlocks);
          return;
        }

        case "gallery": {
          const galleryBlocks = [
            {
              type: "heading",
              props: { level: 2 },
              content: [{ type: "text", text: "🖼️ 画册", styles: {} }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "图片展示区域", styles: { textColor: "grey" } }],
            },
            {
              type: "image",
              props: {},
              content: [],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "图片标题 1", styles: { textColor: "grey", italic: true } }],
            },
            {
              type: "image",
              props: {},
              content: [],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "图片标题 2", styles: { textColor: "grey", italic: true } }],
            },
          ];
          insertOrReplace(galleryBlocks);
          return;
        }

        case "linkTable": {
          const linkTableBlocks = [
            {
              type: "heading",
              props: { level: 2 },
              content: [{ type: "text", text: "🔗 关联表格", styles: {} }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "关联数据表名称：", styles: { bold: true } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "关联字段：", styles: { bold: true } }],
            },
            {
              type: "table",
              props: { columns: 3, rows: 3 },
              content: [],
            },
          ];
          insertOrReplace(linkTableBlocks);
          return;
        }

        case "sync": {
          const syncBlocks = [
            {
              type: "quote",
              content: [{ type: "text", text: "🔄 同步块", styles: { bold: true } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "此内容将自动同步到其他页面", styles: { textColor: "grey" } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "在此输入需要同步的内容...", styles: {} }],
            },
          ];
          insertOrReplace(syncBlocks);
          return;
        }

        case "math": {
          const mathBlocks = [{
            type: "codeBlock",
            content: [
              {
                type: "text",
                text: "\\text{在此输入 LaTeX 数学公式}",
                styles: {},
              },
            ],
          }];
          insertOrReplace(mathBlocks);
          return;
        }

        case "subDoc": {
          const subDocBlocks = [
            {
              type: "heading",
              props: { level: 2 },
              content: [{ type: "text", text: "📄 子文档", styles: {} }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "子文档标题", styles: { bold: true } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "子文档内容描述...", styles: {} }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "子文档项目 1", styles: {} }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "子文档项目 2", styles: {} }],
            },
          ];
          insertOrReplace(subDocBlocks);
          return;
        }

        case "canvas": {
          const canvasBlocks = [
            {
              type: "heading",
              props: { level: 2 },
              content: [{ type: "text", text: "🎨 画板", styles: {} }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "在此区域绘制图形、草图和设计方案", styles: { textColor: "grey" } }],
            },
            {
              type: "quote",
              content: [{ type: "text", text: "───────────────── 绘图区域 ─────────────────", styles: { textAlign: "center", textColor: "grey" } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "工具：画笔、橡皮擦、形状、文字", styles: { textColor: "grey" } }],
            },
          ];
          insertOrReplace(canvasBlocks);
          return;
        }

        case "mindmap": {
          const mindmapBlocks = [
            {
              type: "heading",
              props: { level: 2 },
              content: [{ type: "text", text: "🧠 思维导图", styles: {} }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "📌 中心主题", styles: { bold: true, textColor: "blue" } }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "分支主题 1", styles: {} }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "　　子主题 A", styles: { textColor: "grey" } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "　　子主题 B", styles: { textColor: "grey" } }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "分支主题 2", styles: {} }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "　　子主题 C", styles: { textColor: "grey" } }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "分支主题 3", styles: {} }],
            },
          ];
          insertOrReplace(mindmapBlocks);
          return;
        }

        case "flowchart": {
          const flowchartBlocks = [
            {
              type: "heading",
              props: { level: 2 },
              content: [{ type: "text", text: "📊 流程图", styles: {} }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "开始 ──▶ 步骤 1 ──▶ 步骤 2 ──▶ 结束", styles: {} }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "矩形：处理步骤", styles: {} }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "菱形：判断条件", styles: {} }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "圆角矩形：开始/结束", styles: {} }],
            },
          ];
          insertOrReplace(flowchartBlocks);
          return;
        }

        case "uml": {
          const umlBlocks = [
            {
              type: "heading",
              props: { level: 2 },
              content: [{ type: "text", text: "📐 UML图", styles: {} }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "类名", styles: { bold: true } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "- 属性名：类型", styles: {} }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "+ 方法名(参数)：返回类型", styles: {} }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "关系：继承(▲)、实现(◇)、关联(→)、聚合(◇)、组合(◆)", styles: { textColor: "grey" } }],
            },
          ];
          insertOrReplace(umlBlocks);
          return;
        }

        case "cloudDoc": {
          const cloudDocBlocks = [
            {
              type: "heading",
              props: { level: 2 },
              content: [{ type: "text", text: "☁️ 云文档", styles: {} }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "文档名称：", styles: { bold: true } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "最后更新：", styles: { bold: true } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "协作成员：", styles: { bold: true } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "状态：已同步", styles: { textColor: "green" } }],
            },
          ];
          insertOrReplace(cloudDocBlocks);
          return;
        }

        case "widget": {
          const widgetBlocks = [
            {
              type: "heading",
              props: { level: 2 },
              content: [{ type: "text", text: "🧩 小组件", styles: {} }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "选择要添加的小组件类型：", styles: {} }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "📊 天气组件", styles: {} }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "📅 日历组件", styles: {} }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "📈 数据统计", styles: {} }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "🎵 音乐播放器", styles: {} }],
            },
          ];
          insertOrReplace(widgetBlocks);
          return;
        }

        case "textDraw": {
          const textDrawBlocks = [
            {
              type: "heading",
              props: { level: 2 },
              content: [{ type: "text", text: "✏️ 文本绘图", styles: {} }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "在此区域创建文本艺术和图形设计", styles: { textColor: "grey" } }],
            },
            {
              type: "codeBlock",
              content: [{ type: "text", text: "  ____    ____  \n |    |  |    | \n |____|  |____| \n    |      |    \n    |      |    ", styles: {} }],
            },
          ];
          insertOrReplace(textDrawBlocks);
          return;
        }

        case "externalLink": {
          const linkUrl = prompt("请输入链接地址：");
          if (linkUrl) {
            editor.transact((tr) => {
              tr.insertText(`[链接](${linkUrl})`);
            });
          }
          return;
        }

        case "copyDoc": {
          alert("文档副本已创建！");
          return;
        }

        case "follow": {
          const followBlocks = [
            {
              type: "quote",
              content: [{ type: "text", text: "🔔 您已关注此文档的更新", styles: {} }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "当文档发生变化时，您将收到通知提醒", styles: { textColor: "grey" } }],
            },
          ];
          insertOrReplace(followBlocks);
          return;
        }

        case "highlight": {
          const highlightBlocks = [
            {
              type: "quote",
              content: [{ type: "text", text: "高亮文本内容", styles: { bold: true, textColor: "orange" } }],
            },
          ];
          insertOrReplace(highlightBlocks);
          return;
        }

        case "template": {
          const templateBlocks = [
            {
              type: "heading",
              props: { level: 2 },
              content: [{ type: "text", text: "📋 文档模板", styles: {} }],
            },
            {
              type: "heading",
              props: { level: 3 },
              content: [{ type: "text", text: "1. 项目概述", styles: {} }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "在此描述项目的背景和目标...", styles: {} }],
            },
            {
              type: "heading",
              props: { level: 3 },
              content: [{ type: "text", text: "2. 主要内容", styles: {} }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "要点一", styles: {} }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "要点二", styles: {} }],
            },
            {
              type: "heading",
              props: { level: 3 },
              content: [{ type: "text", text: "3. 结论", styles: {} }],
            },
          ];
          insertOrReplace(templateBlocks);
          return;
        }

        case "person": {
          const personBlocks = [
            {
              type: "quote",
              content: [{ type: "text", text: "👤 人员信息", styles: { bold: true } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "姓名：", styles: { bold: true } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "职位：", styles: { bold: true } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "邮箱：", styles: { bold: true } }],
            },
          ];
          insertOrReplace(personBlocks);
          return;
        }

        case "group": {
          const groupBlocks = [
            {
              type: "quote",
              content: [{ type: "text", text: "👥 群名片", styles: { bold: true } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "群名称：", styles: { bold: true } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "群成员：", styles: { bold: true } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "群用途：", styles: { bold: true } }],
            },
          ];
          insertOrReplace(groupBlocks);
          return;
        }

        case "vote": {
          const voteBlocks = [
            {
              type: "heading",
              props: { level: 2 },
              content: [{ type: "text", text: "🗳️ 投票", styles: {} }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "投票标题：", styles: { bold: true } }],
            },
            { type: "checkListItem", props: { checked: false }, content: [{ type: "text", text: "选项 A", styles: {} }] },
            { type: "checkListItem", props: { checked: false }, content: [{ type: "text", text: "选项 B", styles: {} }] },
            { type: "checkListItem", props: { checked: false }, content: [{ type: "text", text: "选项 C", styles: {} }] },
            {
              type: "paragraph",
              content: [{ type: "text", text: "投票截止时间：", styles: { bold: true } }],
            },
          ];
          insertOrReplace(voteBlocks);
          return;
        }

        case "dateReminder": {
          const reminderBlocks = [
            {
              type: "quote",
              content: [{ type: "text", text: "⏰ 日期提醒", styles: { bold: true } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "提醒日期：", styles: { bold: true } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "提醒时间：", styles: { bold: true } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "提醒内容：", styles: { bold: true } }],
            },
          ];
          insertOrReplace(reminderBlocks);
          return;
        }

        case "infoCollect": {
          const collectBlocks = [
            {
              type: "heading",
              props: { level: 2 },
              content: [{ type: "text", text: "📝 信息收集", styles: {} }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "表单标题：", styles: { bold: true } }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "姓名（必填）", styles: {} }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "邮箱（必填）", styles: {} }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "电话（选填）", styles: {} }],
            },
            {
              type: "bulletListItem",
              content: [{ type: "text", text: "留言内容", styles: {} }],
            },
          ];
          insertOrReplace(collectBlocks);
          return;
        }

        case "schedule": {
          const scheduleBlocks = [
            {
              type: "heading",
              props: { level: 2 },
              content: [{ type: "text", text: "📅 日程安排", styles: {} }],
            },
            {
              type: "table",
              props: { columns: 4, rows: 4 },
              content: [],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "列：日期、时间、事项、地点", styles: { textColor: "grey" } }],
            },
          ];
          insertOrReplace(scheduleBlocks);
          return;
        }

        case "meeting": {
          const meetingBlocks = [
            {
              type: "heading",
              props: { level: 2 },
              content: [{ type: "text", text: "📋 会议议程", styles: {} }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "会议主题：", styles: { bold: true } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "时间：", styles: { bold: true } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "地点：", styles: { bold: true } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "参会人员：", styles: { bold: true } }],
            },
            {
              type: "heading",
              props: { level: 3 },
              content: [{ type: "text", text: "议程内容", styles: {} }],
            },
            {
              type: "numberedListItem",
              content: [{ type: "text", text: "议题一", styles: {} }],
            },
            {
              type: "numberedListItem",
              content: [{ type: "text", text: "议题二", styles: {} }],
            },
          ];
          insertOrReplace(meetingBlocks);
          return;
        }

        case "webCard": {
          const webCardBlocks = [
            {
              type: "quote",
              content: [{ type: "text", text: "🌐 网页卡片", styles: { bold: true } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "网页标题：", styles: { bold: true } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "网页链接：", styles: { bold: true } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "网页描述：", styles: { bold: true } }],
            },
          ];
          insertOrReplace(webCardBlocks);
          return;
        }

        case "countdown": {
          const countdownBlocks = [
            {
              type: "quote",
              content: [{ type: "text", text: "⏱️ 倒计时", styles: { bold: true } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "目标日期：", styles: { bold: true } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "剩余时间：天 时 分 秒", styles: { textColor: "orange" } }],
            },
          ];
          insertOrReplace(countdownBlocks);
          return;
        }

        case "toc": {
          const tocBlocks = [
            {
              type: "heading",
              props: { level: 2 },
              content: [{ type: "text", text: "📚 目录导航", styles: {} }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "1. 章节一", styles: {} }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "　1.1 子章节", styles: { textColor: "grey" } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "2. 章节二", styles: {} }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "　2.1 子章节", styles: { textColor: "grey" } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "3. 章节三", styles: {} }],
            },
          ];
          insertOrReplace(tocBlocks);
          return;
        }

        case "timeline": {
          const timelineBlocks = [
            {
              type: "heading",
              props: { level: 2 },
              content: [{ type: "text", text: "📅 时间轴", styles: {} }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "2024年1月 - 项目启动", styles: { bold: true } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "2024年2月 - 需求分析", styles: { bold: true } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "2024年3月 - 开发阶段", styles: { bold: true } }],
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "2024年4月 - 测试上线", styles: { bold: true } }],
            },
          ];
          insertOrReplace(timelineBlocks);
          return;
        }

        default: {
          if (item.blockType) {
            updateBlockType(item.blockType, item.blockProps);
          } else {
            alert(`${item.title} 功能开发中...`);
          }
        }
      }
    } catch (e) {
      console.error(e);
      alert(`${item.title} 功能开发中...`);
    }
  }, [editor]);

  const getItems = useCallback(async (query: string) => {
    const items = [...SLASH_MENU_ITEMS]
      .sort(
        (a, b) =>
          SLASH_GROUPS.indexOf(getSlashGroup(a)) -
          SLASH_GROUPS.indexOf(getSlashGroup(b))
      )
      .map((item) => ({
        ...item,
        category: getSlashGroup(item),
        onItemClick: () => handleItemClick(item),
      }));
    if (!query.trim()) {
      return items;
    }
    const lowerQuery = query.toLowerCase();
    return items.filter((item) =>
      item.title.toLowerCase().includes(lowerQuery) ||
      item.keywords?.some((k) => k.toLowerCase().includes(lowerQuery)) ||
      item.category.toLowerCase().includes(lowerQuery)
    );
  }, [handleItemClick]);

  const suggestionMenuComponent = useCallback((props: any) => {
    const { items, selectedIndex, onItemClick } = props;
    return <CustomSlashMenu items={items} selectedIndex={selectedIndex ?? 0} onItemClick={onItemClick} />;
  }, []);

  const colorPickerBlock = colorPickerBlockId
    ? editor.getBlock(colorPickerBlockId)
    : undefined;
  const setTextColor = (color: (typeof BLOCK_COLORS)[number]["value"]) => {
    if (
      !colorPickerBlock ||
      !checkBlockTypeHasDefaultProp("textColor", colorPickerBlock.type, editor) ||
      !checkBlockHasDefaultProp("textColor", colorPickerBlock, editor)
    ) {
      return;
    }
    editor.updateBlock(colorPickerBlock, { props: { textColor: color } });
    setColorPickerBlockId(null);
  };
  const setBackgroundColor = (color: (typeof BLOCK_COLORS)[number]["value"]) => {
    if (
      !colorPickerBlock ||
      !checkBlockTypeHasDefaultProp("backgroundColor", colorPickerBlock.type, editor) ||
      !checkBlockHasDefaultProp("backgroundColor", colorPickerBlock, editor)
    ) {
      return;
    }
    editor.updateBlock(colorPickerBlock, { props: { backgroundColor: color } });
    setColorPickerBlockId(null);
  };

  return (
    <>
      <BlockNoteView editor={editor} theme={colorScheme} slashMenu={false} sideMenu={false}>
        <SideMenuController sideMenu={CustomSideMenu} />
        <SuggestionMenuController
          triggerCharacter="/"
          getItems={getItems}
          suggestionMenuComponent={suggestionMenuComponent}
          onItemClick={(item: any) => item.onItemClick()}
        />
      </BlockNoteView>
      {colorPickerBlockId && colorPickerBlock && (
        <div
          role="dialog"
          aria-label="颜色"
          className="fixed bottom-6 right-6 z-[70] w-72 max-w-[calc(100vw-32px)] rounded-xl border border-border bg-popover p-4 shadow-xl"
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">颜色</h2>
            <button
              onClick={() => setColorPickerBlockId(null)}
              className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
              aria-label="关闭颜色选择器"
            >
              <X size={16} />
            </button>
          </div>
          {checkBlockTypeHasDefaultProp("textColor", colorPickerBlock.type, editor) &&
            checkBlockHasDefaultProp("textColor", colorPickerBlock, editor) && (
              <ColorOptions
                title="文字颜色"
                onSelect={setTextColor}
              />
            )}
          {checkBlockTypeHasDefaultProp("backgroundColor", colorPickerBlock.type, editor) &&
            checkBlockHasDefaultProp("backgroundColor", colorPickerBlock, editor) && (
              <ColorOptions
                title="背景颜色"
                onSelect={setBackgroundColor}
              />
            )}
        </div>
      )}
      {showEmojiPicker && (
        <SlashEmojiPicker
          onSelect={handleEmojiSelect}
          onClose={() => setShowEmojiPicker(false)}
        />
      )}
    </>
  );
}
