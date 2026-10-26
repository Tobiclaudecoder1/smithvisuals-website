"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import MediaPickerDialog from "./media-picker-dialog";

type OpenOptions = {
  onSelect: (url: string, path: string) => void;
  initialFolder?: string;
  mode?: "image" | "any";
};

type MediaPickerContextValue = {
  open: (options: OpenOptions) => void;
};

export const MediaPickerContext = createContext<MediaPickerContextValue | null>(null);

export function useMediaPicker(): MediaPickerContextValue {
  const ctx = useContext(MediaPickerContext);
  if (!ctx) {
    throw new Error("useMediaPicker must be used inside MediaPickerProvider");
  }
  return ctx;
}

export function MediaPickerProvider({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [options, setOptions] = useState<OpenOptions | null>(null);

  const open = useCallback((opts: OpenOptions) => {
    setOptions(opts);
    setDialogOpen(true);
  }, []);

  const handleOpenChange = useCallback((isOpen: boolean) => {
    setDialogOpen(isOpen);
    if (!isOpen) {
      setOptions(null);
    }
  }, []);

  const handleSelect = useCallback(
    (url: string, path: string) => {
      options?.onSelect(url, path);
      setDialogOpen(false);
      setOptions(null);
    },
    [options],
  );

  return (
    <MediaPickerContext.Provider value={{ open }}>
      {children}
      {options ? (
        <MediaPickerDialog
          open={dialogOpen}
          onOpenChange={handleOpenChange}
          onSelect={handleSelect}
          initialFolder={options.initialFolder}
          mode={options.mode ?? "image"}
        />
      ) : null}
    </MediaPickerContext.Provider>
  );
}
