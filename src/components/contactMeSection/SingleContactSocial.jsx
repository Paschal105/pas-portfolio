import React from 'react'

// eslint-disable-next-line no-unused-vars
const SingleContactSocial = ({Icon, link, name}) => {
  return (
    <a
      href={link}
      target='_blank'
      rel='noreferrer'
      aria-label={name}
      className='text-2xl h-12 w-12 border border-orange text-orange rounded-full flex items-center justify-center hover:bg-orange hover:text-black transition-colors duration-300'
    >
      <Icon/>
    </a>
  )
}

export default SingleContactSocial
