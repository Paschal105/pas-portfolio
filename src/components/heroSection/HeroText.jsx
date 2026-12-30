import React from 'react'

const HeroText = ({ onKickOff }) => {
  return (
    <div className='hero'>
        <div className='flex items-center gap-5 lg:block'>
          <img src={`${import.meta.env.BASE_URL}images/paschal-portrait.webp`} alt='Paschal Ojatabu' className='w-24 lg:w-52 rounded-full border-4 border-orange shrink-0' />
          <div>
            <h1 tabIndex={-1} className='font-display font-bold uppercase leading-[0.9] text-6xl lg:text-9xl lg:mt-5'>Paschal</h1>
            <p className='font-display font-bold uppercase text-orange text-2xl lg:text-4xl mt-1'>Software Engineer</p>
          </div>
        </div>
        <p className='text-lg lg:text-xl mt-4 max-w-md'>I build full-stack applications that solve real problems, with React, Next.js, Python and AI.</p>
        <button type='button' onClick={onKickOff} className='kick-off'>Kick off</button>
    </div>
  )
}

export default HeroText
