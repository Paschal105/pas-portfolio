import { Component, lazy, Suspense, useState } from 'react';

const fonts = () =>
  Promise.race([
    Promise.all(['700', 'italic 700'].map((style) => document.fonts.load(`${style} 40px "Barlow Condensed"`))).catch(() => {}),
    new Promise((done) => setTimeout(done, 2000)),
  ]);

// Loaded after the page itself, once the fonts for the shirts and captions are ready.
const Scene = lazy(() => Promise.all([import('./MatchScene'), fonts()]).then(([scene]) => scene));

const hasWebGL = () => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
};

// If the 3D view fails, the pages still work without it.
class Guard extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const Match = ({ still }) => {
  const [webgl] = useState(hasWebGL);
  return (
    <div className="night fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
      {webgl && (
        <Guard>
          <Suspense fallback={null}>
            <Scene still={still} />
          </Suspense>
        </Guard>
      )}
    </div>
  );
};

export default Match;
