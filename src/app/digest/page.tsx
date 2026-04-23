'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FileText, Plus, Calendar, User, Clock } from 'lucide-react';

interface DigestData {
  id: string;
  digestType: string;
  periodStart: string;
  periodEnd: string;
  bodyMd: string;
  modelUsed: string | null;
  tokenUsage: number | null;
  createdAt: string;
  generatedBy: { id: string; name: string };
  department: { id: string; name: string } | null;
}

export default function DigestPage() {
  const [digests, setDigests] = useState<DigestData[]>([]);
  const [selected, setSelected] = useState<DigestData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/digest')
      .then((r) => r.json())
      .then((data) => {
        setDigests(data);
        if (data.length > 0) setSelected(data[0]);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-8 w-48 rounded-lg" />
        <div className="skeleton h-96 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Weekly Digest</h1>
          <p className="text-sm text-gray-400 mt-1">
            AI-generated operations summaries
          </p>
        </div>
        <Link
          href="/digest/new"
          className="flex items-center gap-2 bg-violet-600 hover:bg-violet-500 text-white text-sm px-4 py-2 rounded-lg transition-colors"
        >
          <Plus className="h-4 w-4" />
          Generate New
        </Link>
      </div>

      {digests.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <FileText className="h-10 w-10 text-gray-600 mx-auto mb-3" />
          <p className="text-gray-400 mb-4">No digests generated yet</p>
          <Link
            href="/digest/new"
            className="inline-flex items-center gap-2 bg-violet-600 hover:bg-violet-500 text-white text-sm px-4 py-2 rounded-lg transition-colors"
          >
            <Plus className="h-4 w-4" />
            Generate Your First Digest
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Digest list */}
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-gray-400 mb-3">Archive</h3>
            {digests.map((digest) => (
              <button
                key={digest.id}
                onClick={() => setSelected(digest)}
                className={`w-full text-left glass-card p-4 transition-all ${
                  selected?.id === digest.id
                    ? 'border-violet-500/50 bg-violet-500/10'
                    : ''
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <Calendar className="h-3.5 w-3.5 text-gray-500" />
                  <span className="text-xs text-gray-400">
                    {new Date(digest.periodStart).toLocaleDateString('en-GB', {
                      day: 'numeric',
                      month: 'short',
                    })}{' '}
                    –{' '}
                    {new Date(digest.periodEnd).toLocaleDateString('en-GB', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <User className="h-3 w-3 text-gray-600" />
                  <span className="text-[10px] text-gray-500">
                    {digest.generatedBy.name}
                  </span>
                  <Clock className="h-3 w-3 text-gray-600 ml-auto" />
                  <span className="text-[10px] text-gray-500">
                    {new Date(digest.createdAt).toLocaleDateString('en-GB', {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              </button>
            ))}
          </div>

          {/* Digest content */}
          <div className="lg:col-span-2">
            {selected ? (
              <div className="glass-card p-6">
                <div className="flex items-center justify-between mb-4 pb-4 border-b border-white/10">
                  <div>
                    <h3 className="text-lg font-semibold text-white">
                      Weekly Digest
                    </h3>
                    <p className="text-xs text-gray-400 mt-1">
                      {new Date(selected.periodStart).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'long',
                      })}{' '}
                      –{' '}
                      {new Date(selected.periodEnd).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(selected.bodyMd);
                      alert('Digest copied to clipboard!');
                    }}
                    className="text-xs bg-white/5 hover:bg-white/10 text-gray-300 px-3 py-1.5 rounded-lg transition-colors"
                  >
                    Copy to Clipboard
                  </button>
                </div>
                <div className="prose prose-invert prose-sm max-w-none whitespace-pre-wrap text-gray-300 leading-relaxed">
                  {selected.bodyMd}
                </div>
                {selected.modelUsed && (
                  <div className="mt-6 pt-4 border-t border-white/10 text-[10px] text-gray-600">
                    Generated by {selected.modelUsed}
                    {selected.tokenUsage
                      ? ` · ${selected.tokenUsage} tokens`
                      : ''}
                  </div>
                )}
              </div>
            ) : (
              <div className="glass-card p-12 text-center">
                <p className="text-gray-400">
                  Select a digest from the archive
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
