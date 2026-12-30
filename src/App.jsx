import { useCallback, useEffect, useRef, useState } from 'react';
import AboutMeMain from './components/aboutMeSection/AboutMeMain';
import ContactMeMain from './components/contactMeSection/ContactMeMain';
import ExperienceMain from './components/experienceSection/ExperienceMain';
import HeroMain from './components/heroSection/HeroMain';
import NavbarMain from './components/navbar/NavbarMain';
import PageControls from './components/PageControls';
import SoundButton from './components/SoundButton';
import ProjectsMain from './components/projectsSection/ProjectsMain';
import SkillsMain from './components/skillsSection/SkillsMain';
import Match from './match/Match';
import { cutSound, followSound, setSound, settleSound, soundOn, startSound, wakeSound } from './match/sound';
import { cutTo, match, play, playIdle } from './match/state';

// Page order is also the order of the moves in match/moves.js
const PAGES = [
  { id: 'home', title: 'Home', Page: HeroMain },
  { id: 'about', title: 'About Me', Page: AboutMeMain },
  { id: 'skills', title: 'Skills', Page: SkillsMain },
  { id: 'experience', title: 'Experience', Page: ExperienceMain },
  { id: 'projects', title: 'Projects', Page: ProjectsMain },
  { id: 'contact', title: 'Contact', Page: ContactMeMain },
];
const LAST = PAGES.length - 1;
const COVERED = 420; // ms until the wipe hides the whole screen
const WIPE = 950;
// How long someone reads a page before he starts doing his own thing, and the
// pause before the next one. TODO: 5 minutes for the real site; 2 while testing.
const RESTLESS = 2 * 60 * 1000;
const PAUSE = 30 * 1000;

const pageFromHash = () => Math.max(0, PAGES.findIndex((p) => p.id === window.location.hash.slice(1)));
const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function App() {
  const [page, setPage] = useState(pageFromHash);
  const [playing, setPlaying] = useState(false);
  const [wiping, setWiping] = useState(false);
  const [caption, setCaption] = useState(null);
  const [sound, setSoundState] = useState(soundOn);
  const busy = useRef(false);
  const timers = useRef([]);
  const pages = useRef(null);

  const show = useCallback((next, { history = true } = {}) => {
    setPage(next);
    setPlaying(false);
    setCaption(null);
    if (history) window.history.pushState(null, '', `#${PAGES[next].id}`);
  }, []);

  // Cuts to a page behind the wipe.
  const wipeTo = useCallback((next, options) => {
    if (still) {
      cutTo(next);
      show(next, options);
      return;
    }
    timers.current.forEach(clearTimeout);
    busy.current = true;
    setWiping(true);
    timers.current = [
      setTimeout(() => {
        cutTo(next);
        settleSound();
        show(next, options);
      }, COVERED),
      setTimeout(() => {
        setWiping(false);
        busy.current = false;
      }, WIPE),
    ];
  }, [show]);

  const toggleSound = () => {
    setSound(!sound);
    setSoundState(!sound);
  };

  const goTo = (next) => {
    if (!busy.current && next !== page) wipeTo(next);
  };

  // Plays the move that leads out of a page, and lands on the page after it.
  const playFrom = (from) => {
    if (busy.current) return;
    if (still || !match.ready) {
      wipeTo(from + 1);
      return;
    }
    busy.current = true;
    wakeSound();
    startSound(from);
    let wiped = false;
    match.onProgress = (t, move) => {
      followSound(t, move);
      const within = ([a, b]) => t >= a && t < b;
      setCaption(move.captions?.find(within)?.[2] ?? null);
      if (move.wipeAt && t >= move.wipeAt && !wiped) {
        wiped = true;
        wipeTo(from + 1);
      }
    };
    match.onDone = () => {
      busy.current = false;
      settleSound();
      show(from + 1);
    };
    setPlaying(true);
    play(from);
  };

  const skip = () => {
    const next = match.index + 1;
    if (wiping) return;
    cutSound();
    cutTo(next, match.move?.after);
    busy.current = false;
    show(next);
  };

  const replayGoal = () => {
    if (busy.current) return;
    cutTo(LAST - 1);
    playFrom(LAST - 1);
  };

  // Someone staying on a page gets a show, without anything covering the text.
  useEffect(() => {
    if (still || playing) return;
    let timer;
    const wait = (ms) => {
      timer = setTimeout(() => {
        if (busy.current || match.move || !match.ready || document.hidden) {
          wait(PAUSE);
          return;
        }
        startSound();
        match.onProgress = (t, move) => followSound(t, move, true);
        match.onDone = () => {
          settleSound();
          wait(PAUSE);
        };
        playIdle();
      }, ms);
    };
    wait(RESTLESS);
    return () => clearTimeout(timer);
  }, [page, playing]);

  // A new page starts at its top, with its heading read out to screen readers.
  const shown = useRef(page);
  useEffect(() => {
    if (shown.current === page || playing) return;
    shown.current = page;
    const current = pages.current.querySelector('[data-page]:not([hidden])');
    current.scrollTo(0, 0);
    current.querySelector('h1, h2').focus({ preventScroll: true });
  }, [page, playing]);

  useEffect(() => {
    cutTo(pageFromHash());
    const back = () => wipeTo(pageFromHash(), { history: false });
    window.addEventListener('popstate', back);
    return () => {
      window.removeEventListener('popstate', back);
      timers.current.forEach(clearTimeout);
      busy.current = false;
    };
  }, [wipeTo]);

  return (
    <div className="font-body text-white">
      <Match still={still} />
      <div inert={playing} className={`transition-opacity duration-300 ${playing ? 'opacity-0' : ''}`}>
        <NavbarMain pages={PAGES} page={page} goTo={goTo}>
          {!still && <SoundButton on={sound} onClick={toggleSound} />}
        </NavbarMain>
        <main ref={pages}>
          {/* eslint-disable-next-line no-unused-vars */}
          {PAGES.map(({ id, Page }, i) => (
            <section key={id} data-page={id} hidden={i !== page} className="page">
              <Page onKickOff={() => playFrom(0)} />
            </section>
          ))}
        </main>
        {page > 0 && (
          <PageControls
            pages={PAGES}
            page={page}
            onBack={() => goTo(page - 1)}
            onNext={() => playFrom(page)}
            onReplay={!still && replayGoal}
          />
        )}
      </div>
      {playing && (
        <>
          <p key={caption} className={`caption ${caption?.endsWith('!') ? 'caption-goal' : ''}`} aria-live="polite">{caption}</p>
          <div className="fixed right-4 bottom-4 z-40 flex items-center gap-2">
            <SoundButton on={sound} onClick={toggleSound} />
            <button type="button" onClick={skip} className="button-quiet">Skip</button>
          </div>
        </>
      )}
      {wiping && (
        <div className="wipe" aria-hidden="true"><i /><i /><i /><i /></div>
      )}
    </div>
  );
}

export default App
