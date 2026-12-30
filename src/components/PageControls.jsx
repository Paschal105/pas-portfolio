import { LuArrowLeft, LuArrowRight, LuRotateCcw } from 'react-icons/lu';

const PageControls = ({ pages, page, onBack, onNext, onReplay }) => {
  const next = pages[page + 1];
  return (
    <div className='controls'>
      <button type='button' onClick={onBack} className='button-quiet'>
        <LuArrowLeft /> Back
      </button>
      {next && (
        <button type='button' onClick={onNext} className='button-main'>
          Next: {next.title} <LuArrowRight />
        </button>
      )}
      {!next && onReplay && (
        <button type='button' onClick={onReplay} className='button-main'>
          Replay the goal <LuRotateCcw />
        </button>
      )}
    </div>
  )
}

export default PageControls
