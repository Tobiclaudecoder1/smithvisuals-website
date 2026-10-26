"use client";

import { useState } from "react";

const SPACING_TOKENS = [
  { label: "—", value: "" },
  { label: "4px", value: "4" },
  { label: "8px", value: "8" },
  { label: "12px", value: "12" },
  { label: "16px", value: "16" },
  { label: "24px", value: "24" },
  { label: "32px", value: "32" },
  { label: "48px", value: "48" },
  { label: "64px", value: "64" },
  { label: "80px", value: "80" },
  { label: "96px", value: "96" },
  { label: "128px", value: "128" },
];

const TOKEN_VALUES = new Set(SPACING_TOKENS.map((t) => t.value));

type SpacingTokenSelectProps = {
  value: string | number | null | undefined;
  onChange: (val: string) => void;
  label?: string;
  placeholder?: string;
};

export function SpacingTokenSelect({
  value,
  onChange,
  label,
  placeholder = "px",
}: SpacingTokenSelectProps) {
  const strValue = value == null ? "" : String(value);
  const isToken = TOKEN_VALUES.has(strValue);

  // "custom" means user typed something not in the token list
  const [mode, setMode] = useState<"token" | "custom">(isToken ? "token" : "custom");
  const [customInput, setCustomInput] = useState(isToken ? "" : strValue);

  // Keep custom input in sync when value changes externally (e.g. section
  // switch) by deriving during render instead of in an effect.
  const [prevValue, setPrevValue] = useState(value);
  if (value !== prevValue) {
    setPrevValue(value);
    if (isToken) {
      setMode("token");
      setCustomInput("");
    } else {
      setMode("custom");
      setCustomInput(strValue);
    }
  }

  const selectValue = mode === "custom" ? "__custom__" : strValue;

  function handleSelectChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const selected = e.target.value;
    if (selected === "__custom__") {
      setMode("custom");
      setCustomInput("");
      onChange("");
    } else {
      setMode("token");
      setCustomInput("");
      onChange(selected);
    }
  }

  function handleCustomChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value;
    setCustomInput(raw);
    onChange(raw);
  }

  return (
    <div className="grid gap-1 text-xs">
      {label && <span>{label}</span>}
      <div className="flex gap-1">
        <select
          className="h-9 flex-1 rounded-md border border-input bg-background px-2 text-xs"
          value={selectValue}
          onChange={handleSelectChange}
        >
          {SPACING_TOKENS.map((token) => (
            <option key={token.value} value={token.value}>
              {token.label}
            </option>
          ))}
          <option value="__custom__">Benutzerdefiniert…</option>
        </select>
        {mode === "custom" && (
          <input
            className="h-9 w-20 rounded-md border border-input bg-background px-2 text-xs"
            type="number"
            value={customInput}
            onChange={handleCustomChange}
            placeholder={placeholder}
          />
        )}
      </div>
    </div>
  );
}
