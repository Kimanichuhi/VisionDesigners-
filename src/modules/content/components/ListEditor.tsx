'use client';

import { useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ImagePlus, Plus, Trash2 } from 'lucide-react';
import { SafeImage } from '@/shared/components/ui/SafeImage';
import { showToast } from '@/shared/lib/toast';
import { uploadSiteImage } from '../services/content.service';

export type FieldType = 'text' | 'textarea' | 'number' | 'image' | 'select' | 'lines' | 'checkbox';

export interface FieldSpec {
  key: string;
  label: string;
  type: FieldType;
  options?: readonly string[];
  placeholder?: string;
  /** Wide fields span the whole row. */
  wide?: boolean;
  help?: string;
}

type Item = Record<string, unknown>;

export const inputCls = 'w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:border-jungle focus:outline-none';
const labelCls = 'block text-[11px] font-semibold text-slateink mb-1';

/** An image URL with preview and an "Upload photo" button (stored in Supabase Storage). */
export function ImageField({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const upload = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    const r = await uploadSiteImage(file);
    setBusy(false);
    if (r.ok) onChange(r.data);
    else showToast(r.error);
  };
  return (
    <div className="flex gap-3 items-start">
      <div className="w-20 h-20 rounded-xl overflow-hidden bg-mist shrink-0 border border-slate-200">
        {value ? <SafeImage src={value} alt="" fallbackLabel="Photo" className="w-full h-full object-cover" /> : <span className="flex h-full items-center justify-center text-[10px] text-slateink">No photo</span>}
      </div>
      <div className="flex-1 min-w-0 space-y-1.5">
        <span className={labelCls}>{label}</span>
        <input value={value} onChange={(e) => onChange(e.target.value)} placeholder="https://…" className={inputCls} aria-label={`${label} address`} />
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => void upload(e.target.files?.[0])} />
        <button type="button" disabled={busy} onClick={() => input.current?.click()} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-[11px] font-semibold text-ink hover:border-jungle/40 disabled:opacity-50">
          <ImagePlus className="w-3.5 h-3.5" aria-hidden /> {busy ? 'Uploading…' : 'Upload photo'}
        </button>
      </div>
    </div>
  );
}

function Field({ spec, value, onChange }: { spec: FieldSpec; value: unknown; onChange: (v: unknown) => void }) {
  const wrap = spec.wide || spec.type === 'textarea' || spec.type === 'image' || spec.type === 'lines' ? 'sm:col-span-2' : '';
  if (spec.type === 'image') {
    return (
      <div className={wrap}>
        <ImageField value={String(value ?? '')} onChange={onChange} label={spec.label} />
      </div>
    );
  }
  if (spec.type === 'checkbox') {
    return (
      <label className={`flex items-center gap-2 text-xs text-ink ${wrap}`}>
        <input type="checkbox" checked={value === true} onChange={(e) => onChange(e.target.checked)} className="accent-jungle" /> {spec.label}
      </label>
    );
  }
  return (
    <label className={`block ${wrap}`}>
      <span className={labelCls}>{spec.label}</span>
      {spec.type === 'textarea' || spec.type === 'lines' ? (
        <textarea
          value={spec.type === 'lines' ? (Array.isArray(value) ? value.join('\n') : String(value ?? '')) : String(value ?? '')}
          onChange={(e) => onChange(spec.type === 'lines' ? e.target.value.split('\n') : e.target.value)}
          rows={spec.type === 'lines' ? 4 : 3}
          placeholder={spec.placeholder}
          className={inputCls}
        />
      ) : spec.type === 'select' ? (
        <select value={String(value ?? '')} onChange={(e) => onChange(e.target.value)} className={inputCls}>
          {spec.options?.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      ) : (
        <input
          value={String(value ?? '')}
          onChange={(e) => onChange(spec.type === 'number' ? e.target.value.replace(/[^\d]/g, '') : e.target.value)}
          inputMode={spec.type === 'number' ? 'numeric' : undefined}
          placeholder={spec.placeholder}
          className={inputCls}
        />
      )}
      {spec.help && <span className="block text-[10px] text-slateink mt-1">{spec.help}</span>}
    </label>
  );
}

/** Edit a list of cards (services, gallery designs, articles...): add, remove, reorder. */
export function ListEditor({ items, fields, onChange, itemLabel, blank, titleKey }: { items: Item[]; fields: FieldSpec[]; onChange: (items: Item[]) => void; itemLabel: string; blank: Item; titleKey: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const update = (i: number, key: string, v: unknown) => onChange(items.map((it, j) => (j === i ? { ...it, [key]: v } : it)));
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
    setOpen(j);
  };
  return (
    <div className="space-y-2">
      {items.map((it, i) => (
        <div key={i} className="border border-slate-200 rounded-xl bg-white">
          <div className="flex items-center gap-2 px-3 py-2">
            <button type="button" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} className="flex-1 text-left text-sm font-semibold text-ink truncate">
              <span className="text-slateink font-normal tabular-nums mr-2">{i + 1}.</span>
              {String(it[titleKey] ?? '') || `New ${itemLabel.toLowerCase()}`}
            </button>
            <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="p-1 rounded text-slateink hover:text-ink disabled:opacity-30" aria-label="Move up">
              <ArrowUp className="w-3.5 h-3.5" aria-hidden />
            </button>
            <button type="button" onClick={() => move(i, 1)} disabled={i === items.length - 1} className="p-1 rounded text-slateink hover:text-ink disabled:opacity-30" aria-label="Move down">
              <ArrowDown className="w-3.5 h-3.5" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => {
                if (!window.confirm(`Remove “${String(it[titleKey] ?? itemLabel)}”?`)) return;
                onChange(items.filter((_, j) => j !== i));
                setOpen(null);
              }}
              className="p-1 rounded text-slateink hover:text-coral"
              aria-label={`Remove ${itemLabel.toLowerCase()}`}
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden />
            </button>
          </div>
          {open === i && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 px-3 pb-4 pt-1 border-t border-slate-100">
              {fields.map((f) => (
                <Field key={f.key} spec={f} value={it[f.key]} onChange={(v) => update(i, f.key, v)} />
              ))}
            </div>
          )}
        </div>
      ))}
      <button
        type="button"
        onClick={() => {
          onChange([...items, { ...blank }]);
          setOpen(items.length);
        }}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-dashed border-slate-300 text-xs font-semibold text-jungle hover:border-jungle"
      >
        <Plus className="w-3.5 h-3.5" aria-hidden /> Add {itemLabel.toLowerCase()}
      </button>
    </div>
  );
}
