"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useDropzone } from "react-dropzone";
import imageCompression from "browser-image-compression";
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Check, GripVertical, ImagePlus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

const acceptedTypes = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
];

export type ImageUploadItem = {
  id: string;
  file: File;
  previewUrl: string;
  status: "pending" | "processing" | "ready" | "error";
  progress: number;
  error?: string;
  isPrimary: boolean;
  fingerprint: string;
};

type ImageUploadProps = {
  items: ImageUploadItem[];
  onChange: (items: ImageUploadItem[]) => void;
  maxCount?: number;
  maxFileSizeMB?: number;
  disabled?: boolean;
};

function sortById(items: ImageUploadItem[]) {
  return items.map((item) => item.id);
}

function getFingerprint(file: File) {
  return `${file.name}:${file.size}:${file.lastModified}`;
}

function SortableImageCard({
  item,
  onRemove,
  onPrimary,
}: {
  item: ImageUploadItem;
  onRemove: (id: string) => void;
  onPrimary: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
  });

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      className={cn(
        "relative overflow-hidden rounded-3xl border border-border bg-card shadow-sm",
        isDragging && "ring-2 ring-primary/50",
      )}
    >
      <div className="relative aspect-square overflow-hidden bg-slate-950">
        <img
          src={item.previewUrl}
          alt={item.file.name}
          className="h-full w-full object-cover"
          loading="lazy"
        />
        <button
          type="button"
          className="absolute right-2 top-2 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white transition hover:bg-black"
          onClick={() => onRemove(item.id)}
        >
          <Trash2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          className="absolute left-2 top-2 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white transition hover:bg-black"
          onClick={() => onPrimary(item.id)}
        >
          {item.isPrimary ? <Check className="h-4 w-4" /> : <span className="text-[11px] font-black">Əsas</span>}
        </button>
        <span
          className={cn(
            "absolute bottom-2 left-2 rounded-full px-2 py-1 text-[11px] font-semibold",
            item.status === "error"
              ? "bg-red-500 text-white"
              : item.status === "processing"
              ? "bg-yellow-500 text-slate-950"
              : "bg-black/60 text-white",
          )}
        >
          {item.status === "processing"
            ? "Emal olunur"
            : item.status === "ready"
            ? "Hazırdır"
            : item.status === "error"
            ? "Xəta"
            : "Gözləyir"}
        </span>
        <div
          className="absolute left-2 top-14 flex h-9 w-9 cursor-grab items-center justify-center rounded-full bg-black/40 text-white"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-4 w-4" />
        </div>
      </div>
      <div className="space-y-2 p-3">
        <p className="truncate text-sm font-semibold">{item.file.name}</p>
        <Progress value={item.progress} label={item.status === "ready" ? "Hazır" : item.status === "processing" ? "Yüklənir" : item.status === "error" ? "Xəta" : "Gözləyir"} />
        {item.error ? <p className="text-xs text-danger">{item.error}</p> : null}
      </div>
    </div>
  );
}

export function ImageUpload({
  items,
  onChange,
  maxCount = 12,
  maxFileSizeMB = 8,
  disabled = false,
}: ImageUploadProps) {
  const [errors, setErrors] = useState<string[]>([]);
  const [localItems, setLocalItems] = useState<ImageUploadItem[]>(items);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  useEffect(() => {
    setLocalItems(items);
  }, [items]);

  useEffect(() => {
    return () => {
      localItems.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
  }, [localItems]);

  const updateItem = useCallback(
    (id: string, next: Partial<ImageUploadItem>) => {
      setLocalItems((current) => {
        const updated = current.map((item) => (item.id === id ? { ...item, ...next } : item));
        onChange(updated);
        return updated;
      });
    },
    [onChange],
  );

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      setErrors([]);
      const nextItems: ImageUploadItem[] = [];
      const existingFingerprints = new Set(localItems.map((item) => item.fingerprint));

      for (const file of acceptedFiles) {
        if (localItems.length + nextItems.length >= maxCount) {
          setErrors([`Maksimum ${maxCount} şəkil əlavə oluna bilər.`]);
          break;
        }

        const fingerprint = getFingerprint(file);
        if (existingFingerprints.has(fingerprint)) {
          continue;
        }

        if (!acceptedTypes.includes(file.type)) {
          setErrors(["Yalnız JPG, JPEG, PNG, WEBP və AVIF şəkillər qəbul olunur."]);
          continue;
        }

        if (file.size > maxFileSizeMB * 1024 * 1024) {
          setErrors([`Hər şəkil maksimum ${maxFileSizeMB} MB ola bilər.`]);
          continue;
        }

        const newItem: ImageUploadItem = {
          id: crypto.randomUUID(),
          file,
          previewUrl: URL.createObjectURL(file),
          status: "processing",
          progress: 10,
          fingerprint,
          isPrimary: localItems.length + nextItems.length === 0,
        };
        nextItems.push(newItem);
      }

      if (!nextItems.length) return;

      setLocalItems((current) => {
        const updated = [...current, ...nextItems];
        onChange(updated);
        return updated;
      });

      for (const nextItem of nextItems) {
        try {
          const compressed = await imageCompression(nextItem.file, {
            maxWidthOrHeight: 2000,
            initialQuality: 0.82,
            maxSizeMB: 2,
            fileType: "image/webp",
            useWebWorker: true,
            alwaysKeepResolution: true,
          });

          const finalFile = new File([compressed], `${crypto.randomUUID()}.webp`, {
            type: "image/webp",
          });
          const previewUrl = URL.createObjectURL(finalFile);

          updateItem(nextItem.id, {
            file: finalFile,
            previewUrl,
            status: "ready",
            progress: 100,
          });
        } catch (error) {
          const message = error instanceof Error ? error.message : "Şəkil işlənmədi.";
          updateItem(nextItem.id, {
            status: "error",
            progress: 0,
            error: message,
          });
        }
      }
    },
    [localItems, maxCount, maxFileSizeMB, onChange, updateItem],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "image/jpeg": [],
      "image/jpg": [],
      "image/png": [],
      "image/webp": [],
      "image/avif": [],
    },
    maxFiles: maxCount - localItems.length,
    disabled,
  });

  const handleRemove = useCallback(
    (id: string) => {
      const updated = localItems.filter((item) => item.id !== id);
      setLocalItems(updated);
      onChange(updated);
    },
    [localItems, onChange],
  );

  const handlePrimary = useCallback(
    (id: string) => {
      const updated = localItems.map((item) => ({
        ...item,
        isPrimary: item.id === id,
      }));
      setLocalItems(updated);
      onChange(updated);
    },
    [localItems, onChange],
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over || active.id === over.id) return;
      const oldIndex = localItems.findIndex((item) => item.id === active.id);
      const newIndex = localItems.findIndex((item) => item.id === over.id);
      if (oldIndex !== -1 && newIndex !== -1) {
        const updated = arrayMove(localItems, oldIndex, newIndex);
        setLocalItems(updated);
        onChange(updated);
      }
    },
    [localItems, onChange],
  );

  const remaining = maxCount - localItems.length;
  const fileCountLabel = remaining > 0 ? `${remaining} şəkil əlavə edə bilərsiniz` : "Maksimum şəkil yüklənib";

  return (
    <div className="space-y-4">
      <div
        {...getRootProps()}
        className={cn(
          "rounded-4xl border-2 border-dashed p-8 text-center transition",
          isDragActive ? "border-primary bg-primary-soft/30" : "border-border bg-card/80",
          disabled && "cursor-not-allowed opacity-70",
        )}
      >
        <input {...getInputProps()} />
        <div className="mx-auto flex max-w-xl flex-col items-center gap-3 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-primary/10 text-primary">
            <ImagePlus className="h-7 w-7" />
          </div>
          <div>
            <p className="text-lg font-black">Şəkilləri buraya sürükləyin və ya klikləyin</p>
            <p className="mt-2 text-sm text-muted">JPG, JPEG, PNG, WEBP, AVIF. Maksimum {maxFileSizeMB} MB, maksimum {maxCount} şəkil.</p>
          </div>
          <Button variant="secondary" type="button" disabled={disabled}>Şəkil seç</Button>
        </div>
      </div>

      {errors.length ? (
        <div className="rounded-3xl border border-danger/20 bg-danger/10 p-3 text-sm text-danger">
          {errors.map((error, index) => (
            <p key={index}>{error}</p>
          ))}
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={sortById(localItems)} strategy={rectSortingStrategy}>
            {localItems.map((item) => (
              <SortableImageCard key={item.id} item={item} onRemove={handleRemove} onPrimary={handlePrimary} />
            ))}
          </SortableContext>
        </DndContext>
      </div>

      <div className="rounded-3xl border border-border bg-background p-4 text-sm text-muted">
        <p>{fileCountLabel}</p>
      </div>
    </div>
  );
}
