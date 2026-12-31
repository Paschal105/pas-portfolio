import { LuVolume2, LuVolumeX } from 'react-icons/lu';

const SoundButton = ({ on, onClick }) => (
  <button
    type='button'
    onClick={onClick}
    aria-label={on ? 'Turn stadium sound off' : 'Turn stadium sound on'}
    className='text-2xl w-11 h-11 grid place-items-center rounded-full bg-night/70 hover:text-orange'
  >
    {on ? <LuVolume2 /> : <LuVolumeX />}
  </button>
)

export default SoundButton
