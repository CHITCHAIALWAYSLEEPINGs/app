import React, { useCallback, useRef, useState } from "react";
import { Card } from "@/app/components/ui/card";
import { Button } from "@/app/components/ui/button";
import { Badge } from "@/app/components/ui/badge";
import { UploadCloud, FileText, CheckCircle2 } from "lucide-react";
import { QARecord, tryParseAny } from "@/app/lib/parse";
import { toast } from "sonner";

interface DropZone {
  onParsed: (records: QARecord[], files: string[]) => void;
  accept?: string[]; // extensions without dot
}

export const UploadDropzone: React.FC<DropZone> = ({
  onParsed,
  accept = ["json", "csv", "txt"],
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [fileNames, setFileNames] = useState<string[]>([]);

  const onFiles = useCallback(
    async (files: FileList | File[]) => {
      const list = Array.from(files);
      if (!list.length) return;
      const acc: QARecord[] = [];
      const names: string[] = [];
      for (const f of list) {
        const ext = f.name.split(".").pop()?.toLowerCase();
        if (ext && !accept.includes(ext)) {
          toast.warning(`Skipping ${f.name} (unsupported type)`);
          continue;
        }
        const text = await f.text();
        try {
          const parsed = tryParseAny(f.name, text);
          acc.push(...parsed);
          names.push(f.name);
        } catch (e) {
          toast.error((e as Error).message);
        }
      }
      if (acc.length) {
        setFileNames(names);
        onParsed(acc, names);
        toast.success(`Imported ${acc.length} record(s) from ${names.length} file(s).`);
      }
    },
    [accept, onParsed]
  );

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer?.files) onFiles(e.dataTransfer.files);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
  };

  const handleBrowse = () => inputRef.current?.click();

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept={accept.map((a) => "." + a).join(",")}
        multiple
        className="hidden"
        onChange={(e) => e.target.files && onFiles(e.target.files)}
      />
      <Card
        role="region"
        aria-label="Upload files"
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`relative flex flex-col items-center justify-center p-8 border-dashed transition-all duration-300 ${
          dragActive ? "border-ring/80 bg-accent/40" : "bg-card/60"
        }`}
      >
        <UploadCloud className="h-10 w-10 text-muted-foreground mb-3" />
        <p className="text-sm text-muted-foreground mb-2">
          Drag & drop files here or
        </p>
        <Button variant="secondary" className="hover:bg-base-200 hover:text-base-content transition-all duration-300" onClick={handleBrowse}>
          Browse Files
        </Button>
        <p className="text-xs text-muted-foreground mt-3">
          Accepted: {accept.map((e) => e.toUpperCase()).join(", ")}
        </p>
        {fileNames.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {fileNames.map((n) => (
              <Badge key={n} variant="secondary" className="gap-1">
                <FileText className="h-3 w-3" /> {n}
              </Badge>
            ))}
            <Badge className="gap-1">
              <CheckCircle2 className="h-3 w-3" /> Imported
            </Badge>
          </div>
        )}
      </Card>
    </div>
  );
};

export default UploadDropzone;