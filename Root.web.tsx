import '@expo/metro-runtime';
import React, { useEffect, useRef, useState } from 'react';
import { openDatabaseAsync } from 'expo-sqlite';
import { DARK_COLORS } from './src/theme/tokens';
import type {} from './src/db/connection.web';

const mode = new URLSearchParams(window.location.search).get('view');
const isPane = mode === 'desktop' || mode === 'mobile';
const showPreview = __DEV__ && window === window.top && !mode;

async function prepareDatabase() {
  if (isPane && window.parent !== window && document.referrer &&
      new URL(document.referrer).origin === window.location.origin) {
    // Both panes use the parent's worker. A second worker would compete
    // for the same browser file lock.
    if (window.parent.pbosDatabase) return window.parent.pbosDatabase;
  }
  if (!window.crossOriginIsolated) throw new Error('Open PBOS on localhost or HTTPS with SQLite isolation headers enabled.');
  return openDatabaseAsync('pbos.db');
}

const databaseReady = (window.pbosOpening ??= prepareDatabase()).then((database) => {
  window.pbosDatabase = database;
});
// Attach a handler before the first React effect can run.
databaseReady.catch(() => {});

function Pane({ mobile = false }: { mobile?: boolean }) {
  const width = mobile ? 390 : 1280;
  const height = mobile ? 844 : 800;
  const title = mobile ? 'Mobile' : 'Desktop';
  const holder = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const node = holder.current;
    if (!node) return;
    const observer = new ResizeObserver(() => setScale(Math.min(1, node.clientWidth / width)));
    observer.observe(node);
    return () => observer.disconnect();
  }, [width]);

  return <section style={{ minWidth: 0 }}>
    <header style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 10 }}>
      <h2 style={{ margin: 0, fontSize: 18 }}>{title}</h2>
      <small style={{ color: DARK_COLORS.ash }}>{width} × {height}</small>
      <button onClick={() => setRevision(n => n + 1)} aria-label={`Reload ${title} view`}>Reload</button>
    </header>
    <div ref={holder} style={{ height: height * scale, overflow: 'hidden', border: '1px solid #334155', borderRadius: 12 }}>
      <iframe key={revision} title={`${title} PBOS`} allow="cross-origin-isolated"
        src={`?view=${mobile ? 'mobile' : 'desktop'}`}
        style={{ width, height, border: 0, transformOrigin: 'top left', transform: `scale(${scale})` }} />
    </div>
  </section>;
}

function Preview() {
  return <main style={{ minHeight: '100vh', boxSizing: 'border-box', overflow: 'auto', padding: 20, fontFamily: 'system-ui', color: DARK_COLORS.ink, background: DARK_COLORS.bg }}>
    <style>{`
      .pbos-panes { display:grid; grid-template-columns:minmax(0, 1280fr) minmax(0, 390fr); gap:20px; max-width:1690px; }
      @media(max-width:760px) { .pbos-panes { grid-template-columns:minmax(0,1fr); } .pbos-panes section:last-child { max-width:390px; } }
      .pbos-panes button { margin-left:auto; background:#1e293b; border:1px solid #475569; border-radius:6px; color:#f1f5f9; padding:5px 10px; cursor:pointer; }
    `}</style>
    <h1 style={{ fontSize: 24, margin: '0 0 22px' }}>PBOS preview</h1>
    <div className="pbos-panes"><Pane /><Pane mobile /></div>
  </main>;
}

export default function WebRoot() {
  const [Screen, setScreen] = useState<React.ComponentType | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    databaseReady.then(() => {
      if (active) setScreen(() => showPreview ? Preview : require('./App').default);
    }).catch((cause) => {
      if (active) setError(String(cause));
    });
    return () => { active = false; };
  }, []);

  if (Screen) return <Screen />;
  return <div role="status" style={{ padding: 24, fontFamily: 'system-ui' }}>
    {error || 'Opening local storage…'}
    {error && <p><button onClick={() => window.location.reload()}>Retry</button></p>}
  </div>;
}
