import { useCallback, useEffect, useRef, useState } from 'react';
import AboutMeMain from './components/aboutMeSection/AboutMeMain';
import ContactMeMain from './components/contactMeSection/ContactMeMain';
import ExperienceMain from './components/experienceSection/ExperienceMain';
import HeroMain from './components/heroSection/HeroMain';
import NavbarMain from './components/navbar/NavbarMain';
import PageControls from './components/PageControls';
import ProjectsMain from './components/projectsSection/ProjectsMain';
import SkillsMain from './components/skillsSection/SkillsMain';
import Match from './match/Match';
import { cutTo, match, play } from './match/state';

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

const pageFromHash = () => Math.max(0, PAGES.findIndex((p) => p.id === window.location.hash.slice(1)));
const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function App() {
  const [page, setPage] = useState(pageFromHash);
  const [playing, setPlaying] = useState(false);
  const [wiping, setWiping] = useState(false);
  const [caption, setCaption] = useState(null);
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
        show(next, options);
      }, COVERED),
      setTimeout(() => {
        setWiping(false);
        busy.current = false;
      }, WIPE),
    ];
  }, [show]);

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
    let wiped = false;
    match.onProgress = (t, move) => {
      const within = (range) => range && t >= range[0] && t < range[1];
      setCaption(within(move.goalCaption) ? 'GOAL!' : within(move.caption) ? move.name : null);
      if (move.wipeAt && t >= move.wipeAt && !wiped) {
        wiped = true;
        wipeTo(from + 1);
      }
    };
    match.onDone = () => {
      busy.current = false;
      show(from + 1);
    };
    setPlaying(true);
    play(from);
  };

  const skip = () => {
    const next = match.index + 1;
    if (wiping) return;
    cutTo(next);
    busy.current = false;
    show(next);
  };

  const replayGoal = () => {
    if (busy.current) return;
    cutTo(LAST - 1);
    playFrom(LAST - 1);
  };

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
        <NavbarMain pages={PAGES} page={page} goTo={goTo} />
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
          <p key={caption} className={`caption ${caption === 'GOAL!' ? 'caption-goal' : ''}`} aria-live="polite">{caption}</p>
          <button type="button" onClick={skip} className="button-quiet fixed right-4 bottom-4 z-40">Skip</button>
        </>
      )}
      {wiping && (
        <div className="wipe" aria-hidden="true"><i /><i /><i /><i /></div>
      )}
    </div>
  );
}

export default App
