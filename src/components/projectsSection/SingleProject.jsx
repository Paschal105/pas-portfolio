import React from 'react'
import { BiSolidRightTopArrowCircle } from "react-icons/bi";

const SingleProject = ({name, year, link}) => {
  return (
    <div>
      <p className='text-xl text-white'>{year}</p>
      <h3 className='text-5xl xl:text-7xl font-bold text-orange mt-1 mb-6'>{name}</h3>
      <a href={link}
        target="_blank"
        rel="noreferrer"
        aria-label={`View ${name}`}
        className='inline-flex gap-2 items-center text-xl text-white border border-cyan rounded-full px-6 py-3 hover:bg-cyan hover:text-black transition-colors duration-300'>
        View project <BiSolidRightTopArrowCircle />
      </a>
    </div>
  )
}

export default SingleProject
