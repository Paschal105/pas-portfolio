import { Component, lazy, Suspense, useState } from 'react';

const fonts = () =>
  Promise.race([
    Promise.all(['600', '700'].map((w) => document.fonts.load(`${w} 40px "Josefin Sans"`))).catch(() => {}),
    new Promise((done) => setTimeout(done, 2000)),
  ]);

// Loaded after the page itself, once the fonts drawn in 3D are ready.
const Scene = lazy(() => Promise.all([import('./Scene'), fonts()]).then(([scene]) => scene));

const hasWebGL = () => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
};

// If the 3D view fails, the page stays usable without it.
class Guard extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

const Portrait = () => (
  <img
    src="/images/paschal-portrait.webp"
    alt=""
    className="absolute w-64 lg:w-96 right-[8%] top-28 lg:top-1/4 opacity-40"
  />
);

const Journey = () => {
  const [webgl] = useState(hasWebGL);
  const [still] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  return (
    <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
      {webgl ? (
        <Guard fallback={<Portrait />}>
          <Suspense fallback={null}>
            <Scene still={still} />
          </Suspense>
        </Guard>
      ) : (
        <Portrait />
      )}
    </div>
  );
};

export default Journey;
