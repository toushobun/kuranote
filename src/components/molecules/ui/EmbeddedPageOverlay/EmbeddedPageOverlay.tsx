"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import { useRouter } from "next/navigation";
import { useBackLayer } from "molecules/ui/UnsavedChangesDialog/BackLayerScope";
import { managementPageOverlayZIndex } from "theme/zIndex";
import { isEmbeddedPageCloseMessage } from "utils/embeddedPage";

/**
 * 把应用里的另一个页面（如商家管理）全屏叠在当前页面上面打开，当前页面不卸载，
 * 只在打开期间挂载（调用方按开关条件渲染），
 * 填到一半的内容原样保留。页面在同源 iframe 里打开，返回「我的」的返回键、
 * 浏览器后退和 Esc 都会关闭叠层；关闭后刷新当前页面的服务端数据，让叠层里的修改立刻反映出来。
 */
export function EmbeddedPageOverlay({
  href,
  loadingLabel,
  onClose,
  title,
}: {
  href: string;
  loadingLabel: string;
  onClose: () => void;
  title: string;
}) {
  const router = useRouter();
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [loaded, setLoaded] = useState(false);
  const close = () => {
    onClose();
    router.refresh();
  };
  // 菜单所在抽屉之上再叠一层：浏览器后退先关叠层，再关抽屉。
  useBackLayer(true, close, 1);
  const closeFromFrame = useEffectEvent(close);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (
        event.source === frameRef.current?.contentWindow &&
        isEmbeddedPageCloseMessage(event)
      ) {
        closeFromFrame();
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  return (
    <Dialog
      fullScreen
      open
      onClose={close}
      sx={{ zIndex: managementPageOverlayZIndex }}
      slotProps={{
        paper: {
          "aria-label": title,
          sx: {
            bgcolor: "background.default",
            // iframe 内拿不到安全区，由叠层自己避开状态栏与 home indicator。
            pt: "var(--app-safe-area-inset-top)",
            pb: "env(safe-area-inset-bottom)",
            position: "relative",
          },
        },
      }}
    >
      {!loaded && (
        <Box
          role="status"
          aria-label={loadingLabel}
          sx={{
            alignItems: "center",
            display: "flex",
            inset: 0,
            justifyContent: "center",
            position: "absolute",
          }}
        >
          <CircularProgress size={28} />
        </Box>
      )}
      <Box
        ref={frameRef}
        component="iframe"
        src={href}
        title={title}
        onLoad={() => setLoaded(true)}
        sx={{
          border: 0,
          display: "block",
          flex: 1,
          opacity: loaded ? 1 : 0,
          width: "100%",
        }}
      />
    </Dialog>
  );
}
