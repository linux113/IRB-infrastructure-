import Link from "next/link";
export default function NotFound() {
  return (<div className="container-x flex min-h-[70vh] flex-col items-start justify-center pt-28"><p className="eyebrow">404</p><h1 className="mt-3 font-heading text-5xl font-extrabold">This road doesn&apos;t lead anywhere.</h1><p className="mt-4 text-muted">The page you were looking for doesn&apos;t exist or has moved.</p><Link href="/" className="btn btn-primary mt-8">Back to home</Link></div>);
}
