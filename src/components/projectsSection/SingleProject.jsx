import React from 'react'
import { BiSolidRightTopArrowCircle } from "react-icons/bi";

const SingleProject = ({name, year, link}) => {
  return (
    <li className='border-t border-white/20'>
      <a href={link} target="_blank" rel="noreferrer" className='group flex items-center justify-between gap-4 py-4'>
        <span>
          <span className='block font-display font-bold uppercase text-3xl lg:text-4xl leading-none group-hover:text-orange transition-colors duration-300'>{name}</span>
          <span className='block mt-1 text-white/80'>{year}</span>
        </span>
        <span className='flex items-center gap-2 text-orange text-lg shrink-0'>View <BiSolidRightTopArrowCircle className='text-2xl' /></span>
      </a>
    </li>
  )
}

export default SingleProject
