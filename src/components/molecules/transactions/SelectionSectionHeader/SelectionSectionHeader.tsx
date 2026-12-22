import AddRoundedIcon from "@mui/icons-material/AddRounded";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

export function SelectionSectionHeader({
  title,
  addLabel,
  onAdd,
}: {
  title: string;
  addLabel: string;
  onAdd?: () => void;
}) {
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
      <Typography sx={{ flex: 1, minWidth: 0, fontWeight: "bold" }}>
        {title}
      </Typography>
      {onAdd && (
        <Button
          size="small"
          startIcon={<AddRoundedIcon />}
          onClick={onAdd}
          sx={{ flexShrink: 0 }}
        >
          {addLabel}
        </Button>
      )}
    </Stack>
  );
}
