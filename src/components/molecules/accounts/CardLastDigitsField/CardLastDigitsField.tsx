"use client";

import Autocomplete from "@mui/material/Autocomplete";
import Chip from "@mui/material/Chip";
import TextField from "@mui/material/TextField";
import { useState } from "react";

import { translate } from "i18n/translate";
import {
  cardLastDigitsLength,
  maxCardLastDigitsCount,
  normalizeCardLastDigitsInput,
} from "utils/cardLastDigits";

type CardLastDigitsFieldProps = {
  name: string;
  onChange: (values: string[]) => void;
  values: readonly string[];
};

/**
 * 卡号后四位（可填多个：实体卡、Apple Pay 等号码不同）。输满 4 位自动变成一枚标签，
 * 提交时每个值一个同名隐藏字段。
 */
export function CardLastDigitsField({
  name,
  onChange,
  values,
}: CardLastDigitsFieldProps) {
  const [draft, setDraft] = useState("");
  const full = values.length >= maxCardLastDigitsCount;

  function add(digits: string) {
    setDraft("");
    if (values.includes(digits)) return;
    onChange([...values, digits]);
  }

  return (
    <>
      {values.map((value) => (
        <input key={value} name={name} readOnly type="hidden" value={value} />
      ))}
      <Autocomplete<string, true, true, true>
        disableClearable
        freeSolo
        inputValue={draft}
        multiple
        onChange={(_, next) =>
          onChange(next.filter((value) => values.includes(value)))
        }
        onInputChange={(_, input, reason) => {
          if (reason !== "input") return;
          const digits = normalizeCardLastDigitsInput(input);
          if (digits.length === cardLastDigitsLength) add(digits);
          else setDraft(digits);
        }}
        open={false}
        options={[]}
        renderInput={(params) => (
          <TextField
            {...params}
            label={translate("account.form.cardLastDigitsLabel")}
            slotProps={{
              ...params.slotProps,
              htmlInput: {
                ...params.slotProps.htmlInput,
                autoComplete: "off",
                disabled: full,
                enterKeyHint: "done",
                inputMode: "numeric",
                maxLength: cardLastDigitsLength,
              },
            }}
          />
        )}
        renderValue={(selected, getItemProps) =>
          selected.map((value, index) => {
            const { key, ...itemProps } = getItemProps({ index });
            return (
              <Chip
                key={key}
                {...itemProps}
                label={translate("account.form.cardLastDigitsChip", {
                  digits: value,
                })}
                size="small"
              />
            );
          })
        }
        value={[...values]}
      />
    </>
  );
}
