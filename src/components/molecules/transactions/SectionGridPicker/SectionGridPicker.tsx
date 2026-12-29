"use client";

import { pickerGridMetrics } from "./PickerGridCell";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { defaultPickerColumns, type PickerColumns } from "internal/user";
import { designTokens } from "theme/theme";

export type PickerSection = {
  key: string;
  label: string;
  title: ReactNode;
  content: ReactNode;
};

export function getActiveSectionIndex(
  offsets: readonly number[],
  scrollTop: number,
) {
  let index = 0;
  for (let i = 0; i < offsets.length; i += 1) {
    if (offsets[i] > scrollTop + 1) break;
    index = i;
  }
  return index;
}

export function SectionGridPicker({
  sections,
  hideSidebar = false,
  initialSectionKey,
  columns = defaultPickerColumns,
  onActiveChange,
}: {
  sections: PickerSection[];
  hideSidebar?: boolean;
  initialSectionKey?: string;
  columns?: PickerColumns;
  onActiveChange?: (key: string | undefined) => void;
}) {
  const [startingKey] = useState(() =>
    sections.some((section) => section.key === initialSectionKey)
      ? initialSectionKey
      : sections[0]?.key,
  );
  const [activeKey, setActiveKey] = useState(startingKey);
  const active = sections.some((section) => section.key === activeKey)
    ? activeKey
    : sections[0]?.key;
  useLayoutEffect(() => {
    onActiveChange?.(active);
  }, [active, onActiveChange]);

  const sidebar = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef(new Map<string, HTMLDivElement>());
  const buttonRefs = useRef(new Map<string, HTMLButtonElement>());

  useLayoutEffect(() => {
    if (!startingKey) return;
    const scroll = panel.current;
    const node = sectionRefs.current.get(startingKey);
    if (scroll && node) {
      scroll.scrollTop = offset(node, scroll);
      // 段内已选的格子在可视范围下方时，再往下滚到它完整露出。
      const selected = node.querySelector<HTMLElement>(
        '[aria-pressed="true"], [aria-checked="true"]',
      );
      if (selected) {
        const hiddenBelow =
          selected.getBoundingClientRect().bottom -
          scroll.getBoundingClientRect().bottom;
        if (hiddenBelow > 0) scroll.scrollTop += hiddenBelow;
      }
    }
    const nav = sidebar.current;
    const button = buttonRefs.current.get(startingKey);
    if (nav && button) nav.scrollTop = button.offsetTop;
  }, [startingKey]);

  function activate(key: string) {
    setActiveKey(key);
    const nav = sidebar.current;
    const button = buttonRefs.current.get(key);
    if (!nav || !button) return;
    const bounds = nav.getBoundingClientRect();
    const item = button.getBoundingClientRect();
    if (item.top < bounds.top) nav.scrollTop += item.top - bounds.top;
    else if (item.bottom > bounds.bottom)
      nav.scrollTop += item.bottom - bounds.bottom;
  }

  function offset(node: HTMLDivElement, scroll: HTMLDivElement) {
    return (
      node.getBoundingClientRect().top -
      scroll.getBoundingClientRect().top +
      scroll.scrollTop
    );
  }

  function jump(key: string) {
    const scroll = panel.current;
    const node = sectionRefs.current.get(key);
    if (!scroll || !node) return;
    activate(key);
    // 直接定位，避免平滑滚动经过中间段时高亮来回变化。
    scroll.scrollTop = offset(node, scroll);
  }

  function handleScroll() {
    const scroll = panel.current;
    if (!scroll || sections.length === 0) return;
    const offsets = sections.map((section) => {
      const node = sectionRefs.current.get(section.key);
      return node ? offset(node, scroll) : Infinity;
    });
    activate(sections[getActiveSectionIndex(offsets, scroll.scrollTop)].key);
  }

  return (
    <Box sx={{ display: "flex", flex: 1, minHeight: 0, overflow: "hidden" }}>
      {!hideSidebar && (
        <Box
          ref={sidebar}
          sx={{
            position: "relative",
            width: 84,
            flexShrink: 0,
            overflowY: "auto",
            overscrollBehaviorY: "contain",
            bgcolor: "action.hover",
            borderRadius: `${designTokens.radius.md}px`,
          }}
        >
          {sections.map((section) => (
            <ButtonBase
              key={section.key}
              ref={(node) => {
                if (node) buttonRefs.current.set(section.key, node);
                else buttonRefs.current.delete(section.key);
              }}
              aria-pressed={section.key === active}
              onClick={() => jump(section.key)}
              sx={{
                width: "100%",
                minHeight: 42,
                justifyContent: "flex-start",
                textAlign: "left",
                px: 1,
                py: 1,
                borderLeft: 3,
                borderColor:
                  section.key === active ? "primary.main" : "transparent",
                bgcolor:
                  section.key === active ? "background.paper" : "transparent",
                color:
                  section.key === active ? "text.primary" : "text.secondary",
                typography: "body2",
                fontWeight: section.key === active ? 700 : 400,
              }}
            >
              {section.label}
            </ButtonBase>
          ))}
        </Box>
      )}
      <Box
        ref={panel}
        onScroll={handleScroll}
        sx={{
          flex: 1,
          minWidth: 0,
          overflowY: "auto",
          overscrollBehaviorY: "contain",
          pl: hideSidebar ? 0 : 1.5,
        }}
      >
        {sections.map((section, index) => (
          <Box
            key={section.key}
            ref={(node: HTMLDivElement | null) => {
              if (node) sectionRefs.current.set(section.key, node);
              else sectionRefs.current.delete(section.key);
            }}
            role="group"
            aria-label={section.label}
            sx={{
              pb: 2,
              minHeight:
                !hideSidebar && index === sections.length - 1 ? "100%" : 0,
              boxSizing: "border-box",
            }}
          >
            <Typography
              variant="body2"
              color="textSecondary"
              sx={{ fontWeight: 700, mb: 1 }}
            >
              {section.title}
            </Typography>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                gap: pickerGridMetrics(columns).gap,
              }}
            >
              {section.content}
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
