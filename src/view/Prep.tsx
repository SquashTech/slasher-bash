import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CAST } from '../data/cast';
import { ITEMS } from '../data/items';
import { apply, canHold, clock, film, isLive, member, placedAt, preview, tileAt, weightOf } from '../engine/run';
import type { Command, GameEvent, Pos, Preview, RunState } from '../engine/types';
import { art } from './art';
import { sfx } from './audio';
import { MuteButton } from './Front';
import { ItemIcon } from './ItemIcon';

const CELL = 64;
const TOP = 32;
const TAG_CAP = 4;
const STEP_MS = 130;

type Ready = Extract<Preview, { ok: true }>;
interface Toast { id: number; text: string; item?: string }

const TILE_ART: Record<string, string> = { grass: 'tile_grass', dirt: 'tile_dirt', floor: 'tile_cabin_floor_clean', lake: 'tile_lake', pine: 'tile_grass' };

function damageOf(run: RunState, id: string): number {
  const m = member(run, id);
  if (!m) return 0;
  let d = m.damage;
  for (const i of m.items) for (const h of ITEMS[i].hooks) if (h.on === 'carried' && h.effect.kind === 'addDamage') d += h.effect.amount;
  return d;
}

function Meter({ used, max }: { used: number; max: number }) {
  return <div className="meter">{Array.from({ length: max }, (_, i) => <i key={i} className={i < used ? 'full' : ''} />)}</div>;
}

let toastId = 0;

export function Prep({ run, onResult }: { run: RunState; onResult: (s: RunState, e: GameEvent[]) => void }) {
  const f = film(run);
  const cols = f.map[0].length;
  const rows = f.map.length;
  const [focusId, setFocus] = useState(f.lead);
  const focus = member(run, focusId) ?? member(run, f.lead)!;
  const [pending, setPending] = useState<{ cmd: Command; pv: Ready } | null>(null);
  const [sheet, setSheet] = useState<{ from: 'hands' | 'pack'; index: number } | null>(null);
  const [walk, setWalk] = useState<{ who: string; pos: Pos } | null>(null);
  const [busy, setBusy] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [tick, setTick] = useState(0);
  const [alarm, setAlarm] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const fit = () => setScale(Math.min(el.clientWidth / (cols * CELL), el.clientHeight / (rows * CELL + TOP)));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [cols, rows]);

  const toast = (text: string, item?: string) => {
    const id = ++toastId;
    setToasts((t) => [...t.slice(-2), { id, text, item }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2700);
  };

  const tags = useMemo(() => {
    const out: { id: string; at: Pos; cost: number; warn: boolean }[] = [];
    for (const o of f.objects) {
      if (!isLive(run, o)) continue;
      const pv = preview(run, { t: 'interact', who: focus.id, object: o.id });
      if (pv.ok) out.push({ id: o.id, at: o.at, cost: pv.cost, warn: pv.attackAfter });
    }
    return out.sort((a, b) => a.cost - b.cost).slice(0, TAG_CAP);
  }, [run, focus.id, f.objects]);

  const ask = (cmd: Command) => {
    const pv = preview(run, cmd);
    if (!pv.ok) {
      sfx.cancel();
      toast(pv.reason);
      setPending(null);
      return;
    }
    sfx.click();
    setPending({ cmd, pv });
  };

  const announce = (events: GameEvent[]) => {
    for (const e of events) {
      const name = (id: string) => CAST[id].name;
      if (e.t === 'searched' || e.t === 'took') {
        const spot = f.objects.find((o) => o.id === e.object);
        const where = spot && spot.kind !== 'friend' ? spot.name.toLowerCase() : 'spot';
        if (!e.item) { sfx.nothing(); toast(`Nothing in the ${where}.`); continue; }
        sfx.find();
        const n = ITEMS[e.item].name.toLowerCase();
        if (e.to === 'pack') toast(`Found a ${n}. No room, so it went in the Pack.`, e.item);
        else if (e.to === 'floor') toast(`Found a ${n}, but nobody can carry it. It stays here.`, e.item);
        else toast(`${name(e.who)} found a ${n}.`, e.item);
      }
      if (e.t === 'grew') toast(e.effect.kind === 'gainPack' ? 'The Pack holds more now.' : `${name(e.who)} can carry more now.`, e.item);
      if (e.t === 'recruited') { sfx.recruit(); toast(`${name(e.friend)} sticks with you.`); }
      if (e.t === 'used') { sfx.heal(); toast(`${name(e.who)} feels better.`, e.item); }
      if (e.t === 'handed') sfx.click();
      if (e.t === 'sent' || e.t === 'retrieved') sfx.click();
    }
  };

  const perform = (cmd: Command) => {
    const r = apply(run, cmd);
    setPending(null);
    setSheet(null);
    if (!r.events.length) return;
    sfx.confirm();
    setBusy(true);
    const attack = r.events.some((e) => e.t === 'battleStart');
    const finish = () => {
      setWalk(null);
      announce(r.events);
      if (r.events.some((e) => e.t === 'spent')) setTick((t) => t + 1);
      if (attack) {
        sfx.stinger();
        setAlarm(true);
        window.setTimeout(() => { setAlarm(false); setBusy(false); onResult(r.state, r.events); }, 1100);
      } else {
        setBusy(false);
        onResult(r.state, r.events);
      }
    };
    const moved = r.events.find((e): e is Extract<GameEvent, { t: 'moved' }> => e.t === 'moved');
    if (!moved) return finish();
    let i = 0;
    const step = () => {
      if (i >= moved.path.length) return finish();
      setWalk({ who: moved.who, pos: moved.path[i] });
      sfx.step();
      i += 1;
      window.setTimeout(step, STEP_MS);
    };
    step();
  };

  const onBoard = (e: React.PointerEvent) => {
    if (busy || !boardRef.current) return;
    const rect = boardRef.current.getBoundingClientRect();
    const bx = (e.clientX - rect.left) / scale;
    const by = (e.clientY - rect.top) / scale - TOP;
    // Sprites stand taller than their cell, so a tap on a body counts for the cell under its feet.
    const bodies: Pos[] = [...run.cast.filter((m) => m.alive).map((m) => m.pos), ...f.objects.filter((o) => placedAt(run, o.at) === o).map((o) => o.at)];
    const hit = bodies
      .filter((p) => bx >= p.x * CELL + 6 && bx < p.x * CELL + CELL - 6 && by >= p.y * CELL - 24 && by < (p.y + 1) * CELL)
      .sort((a, b) => b.y - a.y)[0];
    const x = hit ? hit.x : Math.floor(bx / CELL);
    const y = hit ? hit.y : Math.floor(by / CELL);
    if (x < 0 || y < 0 || x >= cols || y >= rows) return;
    const p = { x, y };
    const who = run.cast.find((m) => m.alive && m.pos.x === x && m.pos.y === y);
    if (who) {
      sfx.click();
      setFocus(who.id);
      setPending(null);
      return;
    }
    const o = placedAt(run, p);
    if (o) return ask({ t: 'interact', who: focus.id, object: o.id });
    const t = tileAt(f, p);
    if (t === 'grass' || t === 'dirt' || t === 'floor') return ask({ t: 'move', who: focus.id, to: p });
    setPending(null);
  };

  useEffect(() => { setPending(null); }, [focus.id]);

  const posOf = (id: string, p: Pos) => (walk && walk.who === id ? walk.pos : p);
  const lit = posOf(focus.id, focus.pos);
  const played = (f.runtime - run.time) / f.runtime;

  const sprites: React.JSX.Element[] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (tileAt(f, { x, y }) === 'pine') {
        sprites.push(<div key={`pine${x},${y}`} className="sprite" style={{ left: x * CELL - 16, top: y * CELL + TOP - 64, width: 96, height: 128, zIndex: y * 10 + 4 }}><img className="px" src={art('pine')} alt="" style={{ width: 96, height: 128 }} /></div>);
      }
    }
  }
  for (const o of f.objects) {
    if (o.kind === 'friend') {
      if (run.objects[o.id].recruited) continue;
      sprites.push(<div key={o.id} className="sprite" style={{ left: o.at.x * CELL - 16, top: o.at.y * CELL + TOP - 32, zIndex: o.at.y * 10 + 5 }}><img className="px" src={art(CAST[o.character].sprite)} alt={CAST[o.character].name} /></div>);
    } else {
      sprites.push(<div key={o.id} className={`sprite${isLive(run, o) ? '' : ' dim'}`} style={{ left: o.at.x * CELL - 16, top: o.at.y * CELL + TOP - 32, zIndex: o.at.y * 10 + 5 }}><img className="px" src={art(o.sprite)} alt={o.name} /></div>);
    }
  }
  for (const m of run.cast) {
    if (!m.alive) continue;
    const p = posOf(m.id, m.pos);
    sprites.push(<div key={`m-${m.id}`} className="sprite walking" style={{ left: p.x * CELL - 16, top: p.y * CELL + TOP - 32, zIndex: p.y * 10 + 6 }}><img className="px" src={art(CAST[m.id].sprite)} alt={CAST[m.id].name} /></div>);
  }

  const pv = pending?.pv;
  const targetObj = pending?.cmd.t === 'interact' ? f.objects.find((o) => pending.cmd.t === 'interact' && o.id === pending.cmd.object) : null;

  const sheetItem = sheet ? (sheet.from === 'hands' ? focus.items[sheet.index] : run.pack[sheet.index]) : null;
  const neighbours = run.cast.filter((m) => m.alive && m.id !== focus.id && Math.abs(m.pos.x - focus.pos.x) + Math.abs(m.pos.y - focus.pos.y) === 1);

  return (
    <div className={`screen prep${alarm ? ' battle shake' : ''}`}>
      <div className="hud">
        <div key={tick} className={`counter${tick ? ' tick' : ''}`} aria-label="Time left">{clock(run.time)}</div>
        <div className="scrub" aria-hidden="true">
          <div className="played" style={{ width: `${played * 100}%` }} />
          {f.marks.map((mk, i) => (
            <div key={i} className={`mark${i < run.attack ? ' past' : ''}`} style={{ left: `${((f.runtime - mk) / f.runtime) * 100}%` }} />
          ))}
          <div className="head" style={{ left: `${played * 100}%` }} />
        </div>
        <button className="btn small danger" disabled={busy} onClick={() => ask({ t: 'wait' })}>Wait</button>
        <MuteButton />
      </div>

      <div className="boardwrap" ref={wrap}>
        <div
          ref={boardRef}
          className="board"
          style={{ width: cols * CELL, height: rows * CELL + TOP, transform: `scale(${scale})` }}
          onPointerUp={onBoard}
        >
          {f.map.map((row, y) =>
            row.split('').map((_, x) => {
              const t = tileAt(f, { x, y })!;
              return t === 'wall'
                ? <div key={`${x},${y}`} className="cell wallcell" style={{ left: x * CELL, top: y * CELL + TOP }} />
                : <div key={`${x},${y}`} className="cell" style={{ left: x * CELL, top: y * CELL + TOP }}><img className="px" src={art(TILE_ART[t])} alt="" /></div>;
            }),
          )}
          <div className="darkness" style={{ ['--lx' as string]: `${lit.x * CELL + 32}px`, ['--ly' as string]: `${lit.y * CELL + TOP + 32}px` }} />
          <div className="fog" />
          <div className="ring" style={{ left: lit.x * CELL + 4, top: lit.y * CELL + TOP + 44, zIndex: lit.y * 10 + 5 }} />
          {sprites}
          {pv && pv.path.map((p, i) => <div key={i} className="dot" style={{ left: p.x * CELL, top: p.y * CELL + TOP, zIndex: 500 }} />)}
          {pv && pv.end && (
            <div className="sprite ghost" style={{ left: pv.end.x * CELL - 16, top: pv.end.y * CELL + TOP - 32, zIndex: 501 }}><img className="px" src={art(CAST[focus.id].sprite)} alt="" /></div>
          )}
          {targetObj && <div className="target" style={{ left: targetObj.at.x * CELL, top: targetObj.at.y * CELL + TOP, zIndex: 502 }} />}
          {!busy && !pending && tags.map((t) => (
            <div key={t.id} className={`tag${t.warn ? ' warn' : ''}`} style={{ left: t.at.x * CELL + 32, top: t.at.y * CELL + TOP - 18, zIndex: 600 }}>{clock(t.cost)}</div>
          ))}
        </div>

        <div className="toasts">
          {toasts.map((t) => <div key={t.id} className="toast">{t.item && <ItemIcon id={t.item} />}{t.text}</div>)}
        </div>

      </div>

      <div className="tray">
        <div className="caststrip">
          {run.cast.map((m) => (
            <button
              key={m.id}
              className={`face${m.id === focus.id ? ' on' : ''}${m.alive ? '' : ' gone'}${m.id === f.lead ? ' lead' : ''}`}
              disabled={!m.alive || busy}
              aria-label={CAST[m.id].name}
              onClick={() => { sfx.click(); setFocus(m.id); }}
            >
              <img className="px" src={art(CAST[m.id].sprite)} alt="" />
              <span className="hp"><i style={{ width: `${(m.hp / m.maxHp) * 100}%` }} /></span>
            </button>
          ))}
        </div>
        <div className="focusrow">
          <div className="who">
            <div className="name">{CAST[focus.id].name.toUpperCase()}</div>
            <div className="stats">HP {focus.hp}/{focus.maxHp}<br />HIT {damageOf(run, focus.id)}</div>
          </div>
          <div style={{ flex: 1 }}>
            <div className="slots">
              {Array.from({ length: f.slotCap }, (_, i) => {
                const id = focus.items[i];
                return id ? (
                  <button key={i} className="slot" disabled={busy} onClick={() => { sfx.click(); setSheet({ from: 'hands', index: i }); }}>
                    <ItemIcon id={id} /><span className="w">{ITEMS[id].weight}</span>
                  </button>
                ) : <div key={i} className="slot empty" />;
              })}
            </div>
            <Meter used={weightOf(focus.items)} max={focus.carry} />
          </div>
        </div>
        <div className="packrow">
          <div className="label">PACK</div>
          <div className="slots">
            {run.pack.map((id, i) => (
              <button key={i} className="slot" disabled={busy} onClick={() => { sfx.click(); setSheet({ from: 'pack', index: i }); }}>
                <ItemIcon id={id} /><span className="w">{ITEMS[id].weight}</span>
              </button>
            ))}
            {weightOf(run.pack) < run.packLimit && <div className="slot empty" />}
          </div>
          <div className="meterwrap"><Meter used={weightOf(run.pack)} max={run.packLimit} /></div>
        </div>
      </div>

      {pending && pv && (
        <div className="confirm">
          <div className="what">{pv.label}</div>
          <div className="times">{clock(pv.timeBefore)} <b>→</b> {clock(pv.timeAfter)}</div>
          {pv.attackAfter && <div className="warn">He comes for you once this is done.</div>}
          <div className="row">
            <button className="btn" onClick={() => { sfx.cancel(); setPending(null); }}>Cancel</button>
            <button className={`btn ${pv.attackAfter ? 'danger' : 'primary'}`} onClick={() => perform(pending.cmd)}>Confirm</button>
          </div>
        </div>
      )}

      {sheet && sheetItem && (
        <>
          <div className="scrim" onClick={() => setSheet(null)} />
          <div className="sheet itemsheet">
            <div className="head">
              <ItemIcon id={sheetItem} />
              <div>
                <h3>{ITEMS[sheetItem].name}</h3>
                <div className="weight">Weight {ITEMS[sheetItem].weight}</div>
              </div>
            </div>
            <p>{ITEMS[sheetItem].blurb}</p>
            <div className="acts">
              {sheet.from === 'hands' && (
                <>
                  <button className="btn" disabled={!preview(run, { t: 'send', who: focus.id, slot: sheet.index }).ok} onClick={() => perform({ t: 'send', who: focus.id, slot: sheet.index })}>
                    Put it in the Pack
                  </button>
                  {neighbours.map((n) => (
                    <button key={n.id} className="btn" disabled={!canHold(run, n, sheetItem)} onClick={() => perform({ t: 'hand', who: focus.id, slot: sheet.index, to: n.id })}>
                      Hand it to {CAST[n.id].name}
                    </button>
                  ))}
                </>
              )}
              {sheet.from === 'pack' && (
                <>
                  <button className="btn primary" onClick={() => { setSheet(null); ask({ t: 'retrieve', who: focus.id, index: sheet.index }); }}>
                    {CAST[focus.id].name} takes it · {clock(f.costs.retrieve)}
                  </button>
                  {ITEMS[sheetItem].hooks.some((h) => h.on === 'use') && (
                    <button className="btn" onClick={() => { setSheet(null); ask({ t: 'use', who: focus.id, index: sheet.index }); }}>
                      {CAST[focus.id].name} uses it · {clock(f.costs.use)}
                    </button>
                  )}
                </>
              )}
              <button className="btn ghost" onClick={() => setSheet(null)}>Close</button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
