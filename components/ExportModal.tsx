'use client';

import { useState } from 'react';
import { Check, Clipboard, Download, FileJson, FileText, X } from 'lucide-react';
import { exportScheduleAsJson, exportScheduleAsMarkdown } from '../lib/exportReport';
import type { SimulationState } from '../types/festival';

type ExportFormat = 'markdown' | 'json';

export function ExportModal({ state }: { state: SimulationState }) {
  const [isOpen, setIsOpen] = useState(false);
  const [format, setFormat] = useState<ExportFormat>('markdown');
  const [copyMessage, setCopyMessage] = useState('');
  const content =
    format === 'markdown' ? exportScheduleAsMarkdown(state) : exportScheduleAsJson(state);

  async function copyReport(): Promise<void> {
    setCopyMessage('');
    if (!navigator.clipboard?.writeText) {
      setCopyMessage('Clipboard access is unavailable in this browser.');
      return;
    }
    try {
      await navigator.clipboard.writeText(content);
      setCopyMessage('Copied to clipboard.');
    } catch (error: unknown) {
      setCopyMessage(error instanceof Error ? `Copy failed: ${error.message}` : 'Copy failed.');
    }
  }

  function downloadReport(): void {
    const extension = format === 'markdown' ? 'md' : 'json';
    const mimeType = format === 'markdown' ? 'text/markdown' : 'application/json';
    const url = URL.createObjectURL(new Blob([content], { type: `${mimeType};charset=utf-8` }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `crisis-manager-step-${state.step}.${extension}`;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 rounded-xl border border-line bg-panel-strong px-4 py-2.5 text-sm font-semibold text-ink-soft transition hover:border-line-strong hover:text-ink"
      >
        <Download aria-hidden="true" className="size-4" /> Export
      </button>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-ink/50 p-4 backdrop-blur-sm"
          onClick={(event) => {
            if (event.target === event.currentTarget) setIsOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="export-title"
            className="panel w-full max-w-3xl rounded-2xl p-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted">
                  Step {state.step} snapshot
                </p>
                <h2 id="export-title" className="mt-1 font-display text-2xl font-bold text-ink">
                  Export report
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close export dialog"
                onClick={() => setIsOpen(false)}
                className="rounded-lg p-2 text-muted hover:bg-paper hover:text-ink"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2" aria-label="Export format">
                <button
                  type="button"
                  aria-pressed={format === 'markdown'}
                  onClick={() => {
                    setFormat('markdown');
                    setCopyMessage('');
                  }}
                  className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${
                    format === 'markdown' ? 'bg-saved-soft text-saved' : 'bg-paper text-muted'
                  }`}
                >
                  <FileText aria-hidden="true" className="size-4" /> Markdown
                </button>
                <button
                  type="button"
                  aria-pressed={format === 'json'}
                  onClick={() => {
                    setFormat('json');
                    setCopyMessage('');
                  }}
                  className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${
                    format === 'json' ? 'bg-info-soft text-info' : 'bg-paper text-muted'
                  }`}
                >
                  <FileJson aria-hidden="true" className="size-4" /> JSON
                </button>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={copyReport}
                  className="inline-flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm font-semibold text-ink-soft hover:bg-paper"
                >
                  {copyMessage === 'Copied to clipboard.' ? (
                    <Check aria-hidden="true" className="size-4" />
                  ) : (
                    <Clipboard aria-hidden="true" className="size-4" />
                  )}{' '}
                  Copy
                </button>
                <button
                  type="button"
                  onClick={downloadReport}
                  className="inline-flex items-center gap-2 rounded-lg bg-ink px-3 py-2 text-sm font-bold text-white hover:brightness-110"
                >
                  <Download aria-hidden="true" className="size-4" /> Download
                </button>
              </div>
            </div>
            <textarea
              readOnly
              aria-label={`${format} report preview`}
              value={content}
              className="mt-4 h-[min(55vh,480px)] w-full resize-y rounded-xl border border-line bg-paper p-4 font-mono text-xs leading-relaxed text-ink-soft outline-none focus:border-info"
            />
            <p
              aria-live="polite"
              className={`mt-2 min-h-5 text-xs ${
                copyMessage.startsWith('Copy failed') || copyMessage.startsWith('Clipboard')
                  ? 'text-signal'
                  : 'text-saved'
              }`}
            >
              {copyMessage}
            </p>
          </section>
        </div>
      )}
    </>
  );
}
