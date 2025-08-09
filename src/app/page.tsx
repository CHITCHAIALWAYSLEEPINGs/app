"use client"

import { useMemo, useState } from "react";
import { Button } from "@/app/components/ui/button";
import { Card } from "@/app/components/ui/card";
import { Textarea } from "@/app/components/ui/textarea";
import { Separator } from "@/app/components/ui/separator";
import { Progress } from "@/app/components/ui/progress";
import Dropzone from "@/app/components/Dropzone";
import { ResultViewer } from "@/app/components/ResutlViewer";
import { QARecord, parseCSV, parseJSON, parseTXT } from "@/app/lib/parse";
import { toast } from "sonner";
import { Sparkles, Play, ClipboardPaste, Eraser } from "lucide-react";

const SAMPLE = `[
{
    question: "Can you explain the difference between synchronous and asynchronous programming in JavaScript?",
    answer: "Synchronous runs line by line, asynchronous runs in parallel.",
    expected: "Synchronous code executes sequentially, blocking the thread until completion. Asynchronous code uses callbacks, promises, or async/await to allow other tasks to run without blocking the main thread."
  },
  {
    question: "What is a REST API?",
    answer: "It's a web service.",
    expected: "A REST API is an architectural style for designing networked applications that use HTTP requests to perform CRUD operations, following REST principles like statelessness and resource-based URLs."
  },
  {
    question: "How would you improve the performance of a React app?",
    answer: "Use hooks.",
    expected: "Techniques include memoization (React.memo, useMemo), code splitting, lazy loading, avoiding unnecessary re-renders, optimizing state management, and using the React Profiler."
  },
  {
    question: "What is the difference between SQL and NoSQL databases?",
    answer: "SQL is tables, NoSQL is JSON.",
    expected: "SQL databases are relational, structured, and use fixed schemas with SQL queries. NoSQL databases are non-relational, can be schema-less, and store data in formats like key-value, document, column, or graph."
  },
  {
    question: "Can you describe the event loop in JavaScript?",
    answer: "It's the thing that runs async code.",
    expected: "The event loop is part of the JavaScript runtime that manages execution of code, handling the call stack, callback queue, and microtask queue to process asynchronous events without blocking."
  },
  {
    question: "What is the purpose of Git branching?",
    answer: "To work on code.",
    expected: "Git branching allows developers to create isolated environments for features, bug fixes, or experiments, enabling parallel development without affecting the main codebase."
  },
  {
    question: "How do you prevent SQL injection attacks?",
    answer: "By checking inputs.",
    expected: "By using prepared statements, parameterized queries, stored procedures, and proper input validation to avoid executing malicious SQL commands."
  },
  {
    question: "What is the difference between HTTP and HTTPS?",
    answer: "HTTPS is secure.",
    expected: "HTTP is the standard protocol for data transfer, while HTTPS adds SSL/TLS encryption for secure communication, ensuring data integrity and confidentiality."
  },
  {
    question: "What is CORS and why is it important?",
    answer: "It's about cross-domain.",
    expected: "CORS (Cross-Origin Resource Sharing) is a security feature in browsers that controls how web pages from one origin can request resources from another origin, preventing malicious cross-site requests."
  },
  {
    question: "Explain the concept of 'this' in JavaScript.",
    answer: "It refers to the object.",
    expected: "'this' refers to the context in which a function is executed. Its value depends on how the function is called — in a method, it’s the object; in a standalone function, it’s undefined in strict mode or the global object otherwise."
  }
]`;

function analyze(data: QARecord[]) {
  // Requirement: response must be an array of { Q, A, expected }
  return data.map((r) => ({
    Q: String(r.Q ?? ""),
    A: String(r.A ?? ""),
    expected: String((r as any).expected ?? ""),
  }));
}

const Home = () => {
  const [rawInput, setRawInput] = useState<string>(SAMPLE);
  const [parsed, setParsed] = useState<QARecord[] | null>(null);
  const [result, setResult] = useState<any[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);

  const preview = useMemo(() => (parsed ? parsed.slice(0, 5) : []), [parsed]);

  const parseFromText = () => {
    if (!rawInput.trim()) return;
    try {
      // Try JSON, then CSV, then TXT
      try {
        const d = parseJSON(rawInput);
        setParsed(d);
        toast.success(`Parsed ${d.length} record(s) from JSON`);
        return;
      } catch {}
      try {
        const d = parseCSV(rawInput);
        setParsed(d);
        toast.success(`Parsed ${d.length} record(s) from CSV`);
        return;
      } catch {}
      const d = parseTXT(rawInput);
      setParsed(d);
      toast.success(`Parsed ${d.length} record(s) from Text`);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const handleAnalyze = async () => {
    if (!parsed?.length) {
      toast.warning("Please import or paste some data first.");
      return;
    }
    setLoading(true);
    setResult(null);
    setProgress(10);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: parsed }),
      });

      setProgress(65);

      if (!response.ok) {
        const errorData = await response.json();
        toast.error("API error: " + (errorData.error || "Unknown error"));
        setLoading(false);
        return;
      }

      const json = await response.json();
      setProgress(90);
      setResult(json.result);

      toast.success(`Analyzed ${parsed.length} record(s) successfully.`);
    } catch (error) {
      console.error("API call failed:", error);
      toast.error("Failed to analyze data.");
    } finally {
      setLoading(false);
      setProgress(100);
    }
  };


  const resetAll = () => {
    setParsed(null);
    setResult(null);
    setProgress(0);
  };

  return (
    <div className="flex flex-col justify-center items-center">
        <title>Semantic Analysis Assistant | Upload CSV/JSON</title>
        <meta
          name="description"
          content="Drag-and-drop CSV, JSON, or TXT; analyze Q/A pairs; preview and download results as JSON or CSV."
        />
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            name: "Semantic Analysis Assistant",
            applicationCategory: "DeveloperApplication",
            operatingSystem: "Web",
          })}
        </script>

      <header className="container py-8">
        <div className="flex items-center gap-3">
          <Sparkles className="h-6 w-6 text-primary" />
          <h1 className="text-3xl font-bold">Semantic Analysis Assistant</h1>
        </div>
        <p className="text-muted-foreground mt-2">
          Import from your drive (CSV/JSON/TXT) or paste a snippet. Analyze and export results.
        </p>
      </header>

      <main className="container grid grid-cols-1 lg:grid-cols-2 gap-6 pb-10">
        <section>
          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4">Upload</h2>
            <Dropzone
              onParsed={(records) => {
                setParsed(records);
                setResult(null);
                setProgress(0);
              }}
            />
            <Separator className="my-6" />
            <h2 className="text-xl font-semibold mb-2">Or paste a snippet</h2>
            <Textarea
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              placeholder='[{"Q":"...","A":"..."}] or CSV rows'
              rows={8}
              className="mb-3"
            />
            <div className="flex gap-2 justify-end pt-6">
              <Button variant="secondary" className="gap-2 hover:bg-base-200 hover:text-base-content duration-300 transition-all" onClick={parseFromText}>
                <ClipboardPaste className="h-4 w-4" /> Parse Snippet
              </Button>
              <Button variant="ghost" className="gap-2 hover:bg-base-200 hover:text-base-content duration-300 transition-all" onClick={resetAll}>
                <Eraser className="h-4 w-4" /> Reset
              </Button>
            </div>
          </Card>
        </section>

        <section className="flex flex-col gap-6">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Preview</h2>
              <Button onClick={handleAnalyze} disabled={!parsed?.length || loading} className="gap-2">
                <Play className="h-4 w-4" /> {loading ? "Analyzing..." : "Analyze"}
              </Button>
            </div>
            {!parsed && (
              <p className="text-sm text-muted-foreground">No data yet. Upload files or paste a snippet to begin.</p>
            )}
            {parsed && (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">Loaded {parsed.length} record(s). Showing first {preview.length}:</p>
                <ul className="space-y-2">
                  {preview.map((r, i) => (
                    <li key={i} className="p-3 rounded-md bg-accent/40">
                      <div className="text-sm"><span className="font-medium">Q:</span> {r.Q}</div>
                      {r.A !== undefined && (
                        <div className="text-sm text-muted-foreground"><span className="font-medium text-foreground">A:</span> {r.A}</div>
                      )}
                      {"expected" in r && (
                        <div className="text-sm text-muted-foreground"><span className="font-medium text-foreground">Expected:</span> {(r as any).expected}</div>
                      )}
                    </li>
                  ))}
                </ul>
                {loading && (
                  <div className="mt-2">
                    <Progress value={progress} />
                    <p className="text-xs text-muted-foreground mt-2">Processing...</p>
                  </div>
                )}
              </div>
            )}
          </Card>

          <ResultViewer data={result} label="Analysis" />
        </section>
      </main>
    </div>
  );
};

export default Home;