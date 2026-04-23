'use client';

import { useState } from 'react';
import { useUser } from '@/context/user-context';
import { useRouter } from 'next/navigation';
import { Loader2, Sparkles, ArrowLeft, Copy, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';

export default function NewDigestPage() {
  const { currentUser } = useUser();
  const router = useRouter();
  const [generating, setGenerating] = useState(false);
  const [digest, setDigest] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!currentUser) return;
    setGenerating(true);
    setError(null);

    try {
      const res = await fetch('/api/digest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ generatedById: currentUser.id }),
      });

      if (!res.ok) throw new Error('Generation failed');

      const data = await res.json();
      setDigest(data.bodyMd);
    } catch {
      setError('Failed to generate digest. Make sure ANTHROPIC_API_KEY is configured, or the fallback digest will be used.');
      // Try again — the fallback should work
      try {
        const res = await fetch('/api/digest', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ generatedById: currentUser.id }),
        });
        const data = await res.json();
        if (data.bodyMd) {
          setDigest(data.bodyMd);
          setError(null);
        }
      } catch {
        // Fallback also failed
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = () => {
    if (digest) {
      navigator.clipboard.writeText(digest);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl mx-auto">
      <div className="flex items-center gap-4">
        <Link href="/digest" className="text-gray-400 hover:text-white transition-colors">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-white">Generate Weekly Digest</h1>
          <p className="text-sm text-gray-400 mt-1">
            AI-powered summary of this week&apos;s operations
          </p>
        </div>
      </div>

      {!digest ? (
        <div className="glass-card p-8 text-center space-y-6">
          <div className="flex justify-center">
            <div className="h-20 w-20 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/25">
              <Sparkles className="h-10 w-10 text-white" />
            </div>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">
              Ready to Generate
            </h2>
            <p className="text-sm text-gray-400 mt-2 max-w-md mx-auto">
              This will analyze the past 7 days of operations data across all 5
              departments and generate a plain-English summary ready to share
              with co-founders.
            </p>
          </div>
          {error && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 text-sm text-red-400">
              {error}
            </div>
          )}
          <button
            onClick={handleGenerate}
            disabled={generating || !currentUser}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-50 text-white px-6 py-3 rounded-xl transition-all shadow-lg shadow-violet-500/25 hover:shadow-violet-500/40"
          >
            {generating ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="h-5 w-5" />
                Generate Weekly Digest
              </>
            )}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">
              ✅ Digest Generated
            </h2>
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopy}
                className="flex items-center gap-2 text-sm bg-white/5 hover:bg-white/10 text-gray-300 px-4 py-2 rounded-lg transition-colors"
              >
                {copied ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    Copy to Clipboard
                  </>
                )}
              </button>
              <Link
                href="/digest"
                className="text-sm bg-violet-600 hover:bg-violet-500 text-white px-4 py-2 rounded-lg transition-colors"
              >
                View Archive
              </Link>
            </div>
          </div>
          <div className="glass-card p-6">
            <div className="prose prose-invert prose-sm max-w-none whitespace-pre-wrap text-gray-300 leading-relaxed">
              {digest}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
