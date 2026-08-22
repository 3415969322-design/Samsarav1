"use client";

import { FileText, UploadCloud } from "lucide-react";
import { useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { uploadVocabularySourceAction } from "@/features/vocabulary/actions";
import { cn } from "@/lib/utils";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-accent px-4 text-sm font-medium text-accent-foreground transition-opacity duration-150 hover:opacity-90 active:opacity-80 disabled:cursor-wait disabled:opacity-60 sm:w-auto"
      disabled={pending}
      type="submit"
    >
      {pending ? "正在读取并识别…" : "识别文本"}
    </button>
  );
}

export function VocabularyUploadForm() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [filename, setFilename] = useState("");

  return (
    <form action={uploadVocabularySourceAction} className="space-y-4">
      <label
        className={cn(
          "flex min-h-40 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-line bg-background/55 px-5 py-8 text-center transition-colors duration-150 hover:border-accent/60 hover:bg-background",
          dragging && "border-accent bg-accent/5",
        )}
        onDragEnter={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(event) => {
          event.preventDefault();
          setDragging(false);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          const file = event.dataTransfer.files[0];
          if (!file || !inputRef.current) return;
          const transfer = new DataTransfer();
          transfer.items.add(file);
          inputRef.current.files = transfer.files;
          setFilename(file.name);
        }}
      >
        {filename ? <FileText className="h-8 w-8 text-accent" /> : <UploadCloud className="h-8 w-8 text-muted" />}
        <span className="mt-3 font-medium">{filename || "选择或拖入 TXT 文件"}</span>
        <span className="mt-1 text-sm leading-6 text-muted">最大 2 MB，支持 UTF-8 和常见中文编码</span>
        <input
          accept=".txt,text/plain"
          className="sr-only"
          name="file"
          onChange={(event) => setFilename(event.target.files?.[0]?.name ?? "")}
          ref={inputRef}
          required
          type="file"
        />
      </label>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">上传后先进入识别预览，确认选中的词才会写入词库。</p>
        <SubmitButton />
      </div>
    </form>
  );
}

