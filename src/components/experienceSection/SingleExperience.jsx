import React from 'react'

const SingleExperience  = ({ experience }) => {
  return (
    <div className='border-t border-white/20 pt-4'>
        <h4 className='font-bold text-orange text-xl'>{experience.job}</h4>
        <p className='font-bold'>{experience.company}</p>
        <p className='text-white/80'>{experience.date}</p>
        {experience.responsibilities && (
          <ul className='list-disc mt-2 pl-5 text-white'>{experience.responsibilities.map((resp)=>(
              <li key={resp}>{resp}</li>
          ))}</ul>
        )}
    </div>
  )
}

export default SingleExperience
