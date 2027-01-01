import Backdrop from "@mui/material/Backdrop";
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { loadingFadeSx } from "atoms/ui/LoadingFade/LoadingFade";
import { LoadingInert } from "atoms/ui/LoadingInert/LoadingInert";
import { translate } from "i18n/translate";
import {
  wizardDialogHeaderSx,
  wizardDialogPaperSx,
  wizardDialogTitleOnlyHeaderSx,
  wizardDialogTitleOnlyRowSx,
  wizardDialogTitleRowSx,
  wizardDialogTitleSx,
} from "molecules/ui/WizardDialog/wizardDialogStyles";
import { WizardDialogCloseButton } from "molecules/ui/WizardDialog/WizardDialog";
import { EntryMethodSwitchButton } from "organisms/transactions/EntryMethodDrawer/EntryMethodSwitchButton";
import { coverBottomNavigationAttribute } from "organisms/navigation/bottomNavigationLayout";
import { navigationRevealLayerAttribute } from "providers/NavigationTransitionProvider/NavigationTransitionProvider";
import {
  pageBackgroundAttribute,
  transactionEntryPageBackground,
} from "templates/layout/pageBackground";
import { ReceiptPaper } from "organisms/transactions/ReceiptParts/ReceiptPaper";
import { theme } from "theme/theme";

/**
 * 记一笔的加载骨架：标题栏（关闭、切换方式直接显示，读取完成前不能点）和空小票。
 *
 * 骨架必须在服务端渲染的第一帧就盖住底部导航（任务 11），所以不用只在客户端渲染的 Portal：
 * 直接渲染 fixed 全屏遮罩，并标记 `coverBottomNavigationAttribute`，由 AppShell 把 main 的层级
 * 抬到底部导航之上；遮罩不使用淡入动画，避免开头半透明时底部导航透出来。
 */
export function TransactionStepFlowSkeleton() {
  return (
    <Backdrop
      open
      transitionDuration={0}
      slotProps={{ transition: { appear: false } }}
      sx={backdropSx}
      {...{
        [coverBottomNavigationAttribute]: true,
        [navigationRevealLayerAttribute]: true,
        [pageBackgroundAttribute]: transactionEntryPageBackground,
      }}
    >
      <Box
        role="status"
        aria-label={translate(
          "transactionUi.TransactionStepFlowSkeleton.loading",
        )}
        aria-busy="true"
        sx={[paperSx, loadingFadeSx]}
      >
        <Box sx={[wizardDialogHeaderSx, wizardDialogTitleOnlyHeaderSx]}>
          <Box
            sx={[
              wizardDialogTitleRowSx,
              wizardDialogTitleOnlyRowSx,
              titleRowSx,
            ]}
          >
            <LoadingInert>
              <WizardDialogCloseButton
                label={translate("transactionStepFlow.flow.close")}
              />
            </LoadingInert>
            <Typography component="h2" sx={wizardDialogTitleSx}>
              {translate("transactionStepFlow.flow.title")}
            </Typography>
            <LoadingInert>
              <EntryMethodSwitchButton />
            </LoadingInert>
          </Box>
        </Box>
        <Stack sx={{ p: 2.5 }}>
          <ReceiptPaper>
            <Stack spacing={1} sx={{ alignItems: "center", pb: 2 }}>
              <Skeleton variant="circular" width={48} height={48} />
              <Skeleton width={96} />
              <Skeleton width={140} />
            </Stack>
            <Stack spacing={1.5}>
              {[96, 120, 108, 80].map((width) => (
                <Box
                  key={width}
                  sx={{
                    borderTop: "1px dashed",
                    borderColor: "divider",
                    py: 1,
                  }}
                >
                  <Skeleton width={width} />
                </Box>
              ))}
            </Stack>
          </ReceiptPaper>
        </Stack>
      </Box>
    </Backdrop>
  );
}

// 真实记账画面的全屏 Dialog 纸面固定为基础 paper（见 DynamicMuiThemeProvider），骨架同色。
const fullScreenPaperBackground = theme.palette.background.paper;

// 手机上与 WizardDialog 一样全屏，桌面端居中。服务端组件的 sx 不能传函数，层级用 theme key。
// 手机上遮罩改为不透明纸面色：iOS 26 状态栏取贴顶 fixed 元素的颜色，半透明遮罩会退回页面背景渐变（#1204）。
const backdropSx = {
  zIndex: "modal",
  [theme.breakpoints.down("sm")]: { bgcolor: fullScreenPaperBackground },
};

const paperSx = {
  bgcolor: fullScreenPaperBackground,
  display: "flex",
  flexDirection: "column",
  width: "100%",
  height: { xs: "100%", sm: wizardDialogPaperSx.height },
  maxWidth: { xs: "none", sm: wizardDialogPaperSx.maxWidth },
  borderRadius: { xs: 0, sm: wizardDialogPaperSx.borderRadius },
  overflow: wizardDialogPaperSx.overflow,
} as const;

const titleRowSx = { gridTemplateColumns: "40px 1fr auto" };
