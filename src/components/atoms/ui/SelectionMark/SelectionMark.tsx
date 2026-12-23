import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import Box from "@mui/material/Box";

/** 列表多选（#1327）每行左边的勾选圈。只负责显示，选中状态由所在行的 aria-checked 表达。 */
export function SelectionMark({ checked }: { checked: boolean }) {
  return (
    <Box
      aria-hidden="true"
      data-checked={checked || undefined}
      sx={{
        alignItems: "center",
        bgcolor: checked ? "primary.main" : "transparent",
        border: 2,
        borderColor: checked ? "primary.main" : "text.disabled",
        borderRadius: "50%",
        color: "primary.contrastText",
        display: "inline-flex",
        flexShrink: 0,
        height: 22,
        justifyContent: "center",
        transition:
          "background-color 120ms ease-out, border-color 120ms ease-out",
        width: 22,
      }}
    >
      {checked ? <CheckRoundedIcon sx={{ fontSize: 16 }} /> : null}
    </Box>
  );
}
