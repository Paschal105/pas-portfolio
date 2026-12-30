import React from 'react'
import { LuArrowDown } from "react-icons/lu";

const HeroText = () => {
  return (
    <div className='flex flex-col gap-3 lg:gap-4'>
        <p className='text-xl lg:text-3xl text-cyan'>Hi there, I am</p>
        <h1 className='text-6xl md:text-7xl xl:text-8xl font-bold font-special text-orange'>Paschal</h1>
        <p className='text-lg lg:text-xl text-white'>Full-Stack Developer building applications that solve real problems.</p>
        <p className='text-white font-bold'>React, Next.js, Python, AI</p>
        <a href='#about' className='flex items-center gap-2 text-cyan hover:text-orange transition-colors duration-300 mt-2 lg:mt-6 py-2'>
          Scroll to follow the ball <LuArrowDown className='scroll-hint' />
        </a>
    </div>
  )
}

export default HeroText
