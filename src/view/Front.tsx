import { useEffect, useRef, useState } from 'react';
import { FILMS, SHELF_EXTRAS } from '../data/films';
import { KILLERS } from '../data/killers';
import { clock } from '../engine/run';
import { art } from './art';
import { Rain, SoundIcon, Static } from './Atmosphere';
import { bed, isMuted, setMuted, sfx, unlock } from './audio';

export function MuteButton() {
  const [m, setM] = useState(isMuted());
  return (
    <button className="iconbtn" aria-label={m ? 'Sound on' : 'Sound off'} onClick={() => { setMuted(!m); setM(!m); }}>
      <SoundIcon muted={m} />
    </button>
  );
}

export function Menu({ onEnter }: { onEnter: () => void }) {
  return (
    <div className="screen menu" onPointerDown={() => { unlock(); bed('store'); }}>
      <Rain />
      <div className="title">
        <h1>SLASHER<br />BASH</h1>
      </div>
      <div className="storefront">
        <div className="neon">REEL TIME VIDEO</div>
        <div className="window">
          <img className="px" src={art('store_backdrop')} alt="" />
          <span className="open">OPEN</span>
        </div>
      </div>
      <div className="sidewalk"><div className="puddle" /></div>
      <div className="actions">
        <button className="btn primary" onClick={() => { sfx.confirm(); onEnter(); }}>Walk in</button>
        <MuteButton />
      </div>
      <div className="credit">Be kind, rewind</div>
    </div>
  );
}

const BLURBS: Record<string, string> = {
  camp_bloodlake: 'Summer camp. A black lake. A man in a sack mask who mows the lawn after midnight.',
};

export function Shelf({ onBack, onRent }: { onBack: () => void; onRent: (film: string) => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  const films = Object.values(FILMS);
  const f = picked ? FILMS[picked] : null;
  const plank = { backgroundImage: `url(${art('shelf_plank')})` };
  return (
    <div className="screen shelf">
      <div className="sign">
        <div className="a">REEL TIME</div>
        <div className="b">VIDEO</div>
      </div>
      <div className="wall">
        <img className="bg px" src={art('store_backdrop')} alt="" />
        <button className="btn ghost small leave" onClick={() => { sfx.cancel(); onBack(); }}>Outside</button>
        <div className="aisle">HORROR</div>
        <div className="shelfrow">
          <div className="tapes">
            {films.map((film) => (
              <button key={film.id} className="tape rentable" aria-label={film.title} onClick={() => { sfx.click(); setPicked(film.id); }}>
                <img className="px" src={art(film.cover)} alt="" />
              </button>
            ))}
            {SHELF_EXTRAS.slice(0, 2).map((c) => (
              <div key={c} className="tape out"><img className="px" src={art(c)} alt="" /><span className="sticker">CHECKED OUT</span></div>
            ))}
          </div>
          <div className="plank" style={plank} />
        </div>
        <div className="shelfrow">
          <div className="tapes">
            {SHELF_EXTRAS.slice(2).map((c) => (
              <div key={c} className="tape out"><img className="px" src={art(c)} alt="" /><span className="sticker">CHECKED OUT</span></div>
            ))}
          </div>
          <div className="plank" style={plank} />
        </div>
      </div>
      {f && (
        <>
          <div className="scrim" onClick={() => setPicked(null)} />
          <div className="sheet">
            <div className="rent">
              <img className="px" src={art(f.cover)} alt="" />
              <div>
                <h2>{f.title.toUpperCase()}</h2>
                <div className="runtime">{clock(f.runtime)}</div>
                <p>{BLURBS[f.id]}</p>
                <p>{KILLERS[f.killer].name} comes {f.marks.length} times.</p>
              </div>
            </div>
            <div className="row">
              <button className="btn" onClick={() => setPicked(null)}>Put it back</button>
              <button className="btn primary" onClick={() => { sfx.vcr(); onRent(f.id); }}>Rent it</button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function Insert({ film, onDone }: { film: string; onDone: () => void }) {
  const done = useRef(false);
  const finish = useRef(onDone);
  finish.current = onDone;
  const once = () => {
    if (done.current) return;
    done.current = true;
    finish.current();
  };
  useEffect(() => {
    const id = window.setTimeout(once, 2800);
    return () => window.clearTimeout(id);
  }, []);
  return (
    <div className="screen insert" onClick={once}>
      <Static />
      <div className="osd">PLAY ▶</div>
      <h1>{FILMS[film].title.toUpperCase()}</h1>
    </div>
  );
}
