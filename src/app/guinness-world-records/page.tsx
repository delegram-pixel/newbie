"use client";

import Link from "next/link";
import { useEffect } from "react";
import { recordAttemptHref, recordAttemptTitle } from "@/content/newbie-record-attempt";

export default function PreviousRecordAttemptPage() {
  useEffect(() => {
    window.location.replace(recordAttemptHref + window.location.search + window.location.hash);
  }, []);

  return (
    <>
      <meta name="robots" content="noindex" />
      <link rel="canonical" href={recordAttemptHref} />
      <noscript><meta httpEquiv="refresh" content={`0;url=${recordAttemptHref}`} /></noscript>
      <Link href={recordAttemptHref} prefetch={false}>{recordAttemptTitle}</Link>
    </>
  );
}
