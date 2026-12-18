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
  const content = format === 'markdown'
    ? exportScheduleAsMarkdown(state)
    : exportScheduleAsJson(state);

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
    link.download = `festival-schedule-step-${state.step}.${extension}`;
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
        className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-300 transition hover:border-slate-500 hover:text-white"
      >
        <Download aria-hidden="true" className="size-4" /> Export Report
      </button>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-slate-950/80 p-4 backdrop-blur-sm"
          onClick={(event) => {
            if (event.target === event.currentTarget) setIsOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="export-title"
            className="w-full max-w-3xl rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl shadow-black/50"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-400">Step {state.step} snapshot</p>
                <h2 id="export-title" className="mt-1 text-lg font-semibold text-white">Export Report</h2>
              </div>
              <button type="button" aria-label="Close export dialog" onClick={() => setIsOpen(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white">
                <X aria-hidden="true" className="size-4" />
              </button>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2" aria-label="Export format">
                <button type="button" aria-pressed={format === 'markdown'} onClick={() => { setFormat('markdown'); setCopyMessage(''); }}
                  className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${format === 'markdown' ? 'bg-emerald-400/15 text-emerald-200' : 'bg-slate-800 text-slate-400'}`}>
                  <FileText aria-hidden="true" className="size-4" /> Markdown
                </button>
                <button type="button" aria-pressed={format === 'json'} onClick={() => { setFormat('json'); setCopyMessage(''); }}
                  className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${format === 'json' ? 'bg-sky-400/15 text-sky-200' : 'bg-slate-800 text-slate-400'}`}>
                  <FileJson aria-hidden="true" className="size-4" /> JSON
                </button>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={copyReport} className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-200 hover:bg-slate-800">
                  {copyMessage === 'Copied to clipboard.' ? <Check aria-hidden="true" className="size-4" /> : <Clipboard aria-hidden="true" className="size-4" />} Copy
                </button>
                <button type="button" onClick={downloadReport} className="inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-3 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-300">
                  <Download aria-hidden="true" className="size-4" /> Download
                </button>
              </div>
            </div>
            <textarea readOnly aria-label={`${format} report preview`} value={content}
              className="mt-4 h-[min(55vh,480px)] w-full resize-y rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-300 outline-none focus:border-sky-500" />
            <p aria-live="polite" className={`mt-2 min-h-5 text-xs ${copyMessage.startsWith('Copy failed') || copyMessage.startsWith('Clipboard') ? 'text-rose-300' : 'text-emerald-300'}`}>
              {copyMessage}
            </p>
          </section>
        </div>
      )}
    </>
  );
}
