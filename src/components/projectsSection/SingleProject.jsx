import React from 'react'
import { FiGithub } from "react-icons/fi";

const SingleProject = ({name, type, year, description, link}) => {
  return (
    <li className='border-t border-white/20 py-4'>
      <div className='flex items-start justify-between gap-4'>
        <h3 className='font-display font-bold uppercase text-2xl lg:text-3xl leading-none'>{name}</h3>
        {link && (
          <a
            href={link}
            target="_blank"
            rel="noreferrer"
            aria-label={`${name} on GitHub`}
            className='flex items-center gap-2 -my-2 py-2 text-orange text-lg shrink-0 hover:text-white transition-colors duration-300'
          >
            <FiGithub /> GitHub
          </a>
        )}
      </div>
      <p className='mt-1 text-orange'>{type}, {year}</p>
      <p className='mt-1'>{description}</p>
    </li>
  )
}

export default SingleProject
