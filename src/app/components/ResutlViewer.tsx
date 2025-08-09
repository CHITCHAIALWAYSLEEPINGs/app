import React from "react";
import { Card } from "@/app/components/ui/card";
import { Button } from "@/app/components/ui/button";
import { Separator } from "@/app/components/ui/separator";
import { QARecord, toCSV } from "@/app/lib/parse";
import { Download } from "lucide-react";

interface ResultViewerProps {
  data: any[] | null;
  label?: string;
}

function download(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const ResultViewer: React.FC<ResultViewerProps> = ({ data, label = "Result" }) => {
  if (!data) return null;
  const jsonStr = JSON.stringify(data, null, 2);
  const csvStr = toCSV(data as QARecord[]);

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">{label}</h3>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            className="gap-2 hover:scale-105 duration-300 transition-all"
            onClick={() => download("result.json", jsonStr, "application/json")}
          >
            <Download className="h-4 w-4" /> JSON
          </Button>
          <Button
            variant="default"
            className="gap-2 hover:scale-105 duration-300 transition-all"
            onClick={() => download("result.csv", csvStr, "text/csv")}
          >
            <Download className="h-4 w-4" /> CSV
          </Button>
        </div>
      </div>
      <Separator className="my-4" />
      <pre className="max-h-[420px] overflow-auto text-sm bg-muted/30 p-4 rounded-md">
        {jsonStr}
      </pre>
    </Card>
  );
};

export default ResultViewer;