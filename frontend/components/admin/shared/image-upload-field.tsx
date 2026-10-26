/* eslint-disable @next/next/no-img-element */
"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import MediaPickerDialog from "@/components/admin/media/media-picker-dialog";
import { ImagePlus, X } from "lucide-react";
import { useState } from "react";

type ImageUploadFieldProps = {
  value: string;
  onChange: (url: string) => void;
  label?: string;
};

export default function ImageUploadField({
  value,
  onChange,
  label = "Bild",
}: ImageUploadFieldProps) {
  const [pickerOpen, setPickerOpen] = useState(false);

  return (
    <div className="space-y-2">
      {label ? <Label>{label}</Label> : null}

      {/* Thumbnail preview */}
      {value ? (
        <div className="relative h-20 w-20 overflow-hidden rounded-md border border-border bg-muted">
          <img
            src={value}
            alt="Vorschau"
            className="h-full w-full object-cover"
          />
          <button
            type="button"
            aria-label="Bild entfernen"
            className="absolute right-0.5 top-0.5 rounded bg-black/60 p-0.5 text-white hover:bg-red-600"
            onClick={() => onChange("")}
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      ) : null}

      {/* Manual URL input */}
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="https://..."
      />

      {/* Open media picker */}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setPickerOpen(true)}
      >
        <ImagePlus className="mr-2 h-4 w-4" />
        Bild wählen / hochladen
      </Button>

      <MediaPickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        initialFolder="events"
        mode="image"
        onSelect={(publicUrl) => {
          onChange(publicUrl);
          setPickerOpen(false);
        }}
      />
    </div>
  );
}
