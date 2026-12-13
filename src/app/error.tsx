"use client";
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  // Intentionally generic: no error details are rendered to visitors.
  return (<div className="container-x flex min-h-[70vh] flex-col items-start justify-center"><h1 className="font-heading text-4xl font-extrabold">Something went wrong</h1><p className="mt-3 text-muted">Please try again in a moment.</p><button onClick={reset} className="btn btn-primary mt-6">Try again</button></div>);
}
