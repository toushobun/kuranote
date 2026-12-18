"use client";

import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useEffect, useState } from "react";

import { merchantText } from "config/merchantText";
import type { MerchantTag } from "types/merchants";
import { KuraItemIcon } from "atoms/icons";

type MerchantTagsFieldProps = {
  initialTagIds?: string[];
  tags: MerchantTag[];
  onSelectionChange?: (ids: string[]) => void;
};

export function MerchantTagsField({
  initialTagIds = [],
  tags,
  onSelectionChange,
}: MerchantTagsFieldProps) {
  const [selectedIds, setSelectedIds] = useState(() => new Set(initialTagIds));

  useEffect(() => {
    onSelectionChange?.([...selectedIds].sort());
  }, [selectedIds, onSelectionChange]);

  function toggleTag(tagId: string) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(tagId)) next.delete(tagId);
      else next.add(tagId);
      return next;
    });
  }

  return (
    <Stack spacing={1}>
      <Typography component="span" sx={{ fontWeight: 700 }}>
        {merchantText.tagsLabel}
      </Typography>
      <Typography color="textSecondary" variant="body2">
        {merchantText.tagsHelper}
      </Typography>
      {tags.length > 0 ? (
        <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1 }}>
          {tags.map((tag) => {
            const selected = selectedIds.has(tag.id);
            return (
              <Chip
                aria-pressed={selected}
                color={selected ? "primary" : "default"}
                key={tag.id}
                label={
                  <>
                    <KuraItemIcon fallback="tag-default" name={tag.icon} />{" "}
                    {tag.name}
                  </>
                }
                onClick={() => toggleTag(tag.id)}
                sx={
                  selected
                    ? {
                        "&:active": { bgcolor: "primary.dark" },
                        "@media (hover: hover)": {
                          "&&.MuiChip-clickable:hover": {
                            bgcolor: "primary.main",
                          },
                        },
                        "@media (hover: none)": {
                          "&&.MuiChip-clickable": { bgcolor: "primary.main" },
                        },
                      }
                    : {
                        "@media (hover: hover)": {
                          "&&.MuiChip-clickable:hover": {
                            bgcolor: "action.hover",
                          },
                        },
                        "@media (hover: none)": {
                          "&&.MuiChip-clickable": { bgcolor: "transparent" },
                        },
                      }
                }
                variant={selected ? "filled" : "outlined"}
              />
            );
          })}
        </Stack>
      ) : (
        <Typography color="textSecondary" variant="body2">
          {merchantText.tagsEmpty}
        </Typography>
      )}
      {[...selectedIds].map((tagId) => (
        <input key={tagId} name="tagIds" type="hidden" value={tagId} />
      ))}
    </Stack>
  );
}
