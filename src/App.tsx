import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { checkAll, toCSV, toJSON, Result } from './rules';
import './styles.css';

const SAMPLE = `U72900MH2015PTC123456
U62011UW2026PTC200001
aab-1234
U72900XX2015PTC123456
U7290OMH2015PTC123456
U72900MH2015PTC12345
U72900MH2035PTC123456
AB-1234
F04662
AAB1234`;
const MAX = 10000, PAGE = 50;
const NAMES = { valid: 'Valid', warning: 'Valid, with warnings', invalid: 'Invalid', unchecked: 'Not checked' };

const Icon = ({ name, size = 18 }: { name: 'check' | 'copy' | 'download' | 'trash' | 'spark'; size?: number }) => {
  const paths = {
    check: <><path d="M20 6 9 17l-5-5" /></>,
    copy: <><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3" /></>,
    download: <><path d="M12 3v12m0 0 5-5m-5 5-5-5" /><path d="M5 21h14" /></>,
    trash: <><path d="M3 6h18M8 6V3h8v3m3 0-1 15H6L5 6m4 4v7m6-7v7" /></>,
    spark: <><path d="m12 3-1.7 4.3L6 9l4.3 1.7L12 15l1.7-4.3L18 9l-4.3-1.7L12 3Z" /><path d="m5 14-.8 2.2L2 17l2.2.8L5 20l.8-2.2L8 17l-2.2-.8L5 14Z" /></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
};

function Row({ r }: { r: Result }) {
  return (
    <details className="row">
      <summary>
        <span className="line-number">{String(r.line).padStart(2, '0')}</span>
        <span className="row-id">
          <span className="id">{r.id}</span>
          <span className="type-label">{r.type}</span>
        </span>
        <span className={'pill ' + r.status}><span className="status-dot" />{NAMES[r.status]}</span>
        {(r.errors.length + r.warnings.length > 0 || r.duplicateOf) && <span className="notes">
          {[...r.errors, ...r.warnings, r.duplicateOf ? `Repeat of line ${r.duplicateOf}.` : ''].join(' ')}
        </span>}
      </summary>
      {r.parts.length > 0 ? <div className="ruler">
        {r.parts.map(p => <div key={p.label}>
          <div className="chars">{[...p.value].map((c, i) => <b key={i} className={r.bad.includes(p.start + i) ? 'bad' : ''}>{c}</b>)}</div>
          <strong>{p.label}</strong><small>{p.meaning}</small>
          <small className="muted">{p.value.length > 1 ? `${p.start + 1}–${p.start + p.value.length}` : p.start + 1}</small>
        </div>)}
      </div> : <p>Entered as <code>{r.input}</code>.{r.type === 'LLPIN' && !r.errors.length && ' An LLPIN is a serial number; it carries no state or year.'}</p>}
    </details>
  );
}

function App() {
  const [text, setText] = useState('');
  const [run, setRun] = useState<{ text: string; strict: boolean; rows: Result[] } | null>(null);
  const [strict, setStrict] = useState(false);
  const [tab, setTab] = useState('All');
  const [hide, setHide] = useState(false);
  const [page, setPage] = useState(0);
  const [msg, setMsg] = useState('');

  const go = (value = text) => {
    const lines = value.split(/\r\n|\r|\n|[,;]/).filter(s => s.trim()).length;
    if (lines > MAX) { setMsg(`${lines} entries found. The limit is ${MAX}; split the list and check it in parts.`); return; }
    setRun({ text: value, strict, rows: checkAll(value, strict) }); setTab('All'); setPage(0); setMsg('');
  };
  const all = run?.rows ?? [];
  const dups = all.filter(r => r.duplicateOf).length;
  const base = hide ? all.filter(r => !r.duplicateOf) : all;
  const tabs: Record<string, (r: Result) => boolean> = {
    All: () => true, Valid: r => r.status === 'valid' || r.status === 'warning',
    Warnings: r => r.status === 'warning', Invalid: r => r.status === 'invalid', 'Not checked': r => r.status === 'unchecked',
  };
  const shown = base.filter(tabs[tab]);
  const pages = Math.max(1, Math.ceil(shown.length / PAGE));
  const at = Math.min(page, pages - 1);
  const ok = base.filter(tabs.Valid);
  const kpis = [['Total', base.length], ['Valid', ok.length], ['Invalid', base.filter(tabs.Invalid).length],
    ['Companies', ok.filter(r => r.type === 'CIN').length], ['LLPs', ok.filter(r => r.type === 'LLPIN').length]];
  const copy = async (s: string, what: string) => {
    try { await navigator.clipboard.writeText(s); setMsg(`Copied ${what}.`); }
    catch { setMsg('Copy was blocked by the browser. Use download instead.'); }
  };
  const save = (s: string, name: string) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([s])); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <img className="brand-logo" src="/filesure-logo.png" alt="FileSure" />
          <span className="brand-divider" aria-hidden="true" />
          <span className="brand-product">CIN &amp; LLPIN <span>Checker</span></span>
        </div>
        <div className="privacy-badge"><span className="privacy-dot" />Browser-only processing</div>
      </header>

      <main className="workspace">
        <section className="intro">
          <p className="eyebrow">FILESURE TOOLKIT <span>·</span> CORPORATE IDENTIFIERS</p>
          <h1>CIN &amp; LLPIN checker</h1>
          <p>Validate identifier formats in seconds. Your data stays in this browser.</p>
        </section>

        <section className="checker-card">
          <div className="input-heading">
            <div>
              <label htmlFor="ids">Identifiers</label>
              <p>Enter one ID per line, or paste a comma-separated list.</p>
            </div>
            <span className="limit">Up to {MAX.toLocaleString()} entries</span>
          </div>
          <textarea id="ids" rows={7} spellCheck={false} value={text} onChange={e => setText(e.target.value)} placeholder={'U72900MH2015PTC123456\nAAB-1234'} />
          <div className="action-row">
            <div className="primary-actions">
              <button className="primary" onClick={() => go()} disabled={!text.trim()}><Icon name="check" />Check identifiers</button>
              <button className="secondary" onClick={() => { setText(SAMPLE); go(SAMPLE); }}><Icon name="spark" />Try sample</button>
              <button className="icon-button" onClick={() => { setText(''); setRun(null); setMsg(''); }} title="Clear all" aria-label="Clear all"><Icon name="trash" /></button>
            </div>
            <label className="toggle-label"><input type="checkbox" checked={strict} onChange={e => setStrict(e.target.checked)} /><span className="toggle" />Unknown codes as errors</label>
          </div>
          {msg && <p className="toast" role="status">{msg}</p>}
          {run && (run.text !== text || run.strict !== strict) && <p className="stale"><span>●</span> Results changed. Check again to refresh.</p>}
        </section>

        {!run || !all.length ? <section className="guide">
          <div className="guide-heading"><p className="eyebrow">FORMAT GUIDE</p><h2>What a valid ID looks like</h2></div>
          <div className="guide-grid">
            <article>
              <div className="guide-meta"><span>CIN</span><b>21 characters</b></div>
              <code>U 72900 MH 2015 PTC 123456</code>
              <p>Listing · NIC code · State · Year · Company class · Serial</p>
            </article>
            <article>
              <div className="guide-meta"><span>LLPIN</span><b>7 characters</b></div>
              <code>AAB-1234</code>
              <p>Three letters followed by four digits. The hyphen is optional.</p>
            </article>
          </div>
        </section> : <>
          <section className="results">
            <dl className="kpis">{kpis.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            {dups > 0 && <div className="duplicate-row">
              <span><b>{dups}</b> repeated {dups === 1 ? 'entry' : 'entries'} found</span>
              <label className="check-label"><input type="checkbox" checked={hide} onChange={e => { setHide(e.target.checked); setPage(0); }} />Hide repeats</label>
            </div>}
            <div className="results-toolbar">
              <nav className="tabs">{Object.keys(tabs).map(t => <button key={t} aria-pressed={t === tab} onClick={() => { setTab(t); setPage(0); }}>{t}<span>{base.filter(tabs[t]).length}</span></button>)}</nav>
              <div className="export-menu">
                <button onClick={() => copy(toCSV(shown), 'CSV')} title="Copy CSV"><Icon name="copy" /><span>Copy CSV</span></button>
                <button onClick={() => copy(toJSON(shown), 'JSON')} title="Copy JSON"><Icon name="copy" /><span>Copy JSON</span></button>
                <button onClick={() => save(toCSV(shown), 'ids.csv')} title="Download CSV"><Icon name="download" /></button>
                <button onClick={() => save(toJSON(shown), 'ids.json')} title="Download JSON"><Icon name="download" /></button>
              </div>
            </div>
            <div className="result-list">
              {shown.length ? shown.slice(at * PAGE, (at + 1) * PAGE).map((r, i) => <Row key={`${r.line}-${i}-${r.id}`} r={r} />) : <p className="empty-state">No entries in this tab.</p>}
            </div>
            {pages > 1 && <div className="pagination">
              <button disabled={at === 0} onClick={() => setPage(at - 1)}>Previous</button>
              <span>Page <b>{at + 1}</b> of {pages}</span>
              <button disabled={at === pages - 1} onClick={() => setPage(at + 1)}>Next</button>
            </div>}
          </section>
        </>}
      </main>
      <footer className="site-footer">
        <span>A FileSure utility</span>
        <span>Format validation only · Not confirmation of legal status</span>
      </footer>
    </div>
  );
}
createRoot(document.getElementById('root')!).render(<App />);
