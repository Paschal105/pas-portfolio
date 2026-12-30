import React from 'react'

const SingleExperience  = ({ experience }) => {
  return (
    <div className='border-t border-orange pt-4'>
        <h3 className='font-bold text-cyan text-xl'>{experience.job}</h3>
        <p className='text-orange'>{experience.company}</p>
        <p className='text-white/80'>{experience.date}</p>
        <ul className='list-disc mt-2 pl-5 text-white'>{experience.responsibilities.map((resp)=>(
            <li key={resp}>{resp}</li>
        ))}</ul>
    </div>
  )
}

export default SingleExperience
