import React from 'react'
import AllExperience from './AllExperience'

const stats = [
  { number: '1+', text: 'Years' },
  { number: '10+', text: 'Projects' },
  { number: '100+', text: 'Users' },
];

const ExperienceMain = () => {
  return (
    <div className='page-inner'><div className='panel'>
      <h2 tabIndex={-1} className='section-title mb-4'>Experience</h2>
      <p className='text-xl font-bold'>
        I'm a problem solver at heart. When something makes life harder than it should be,
        for me or for the people using it, I want to find out why and fix it.
      </p>
      <p className='mt-3'>
        That's what I've been doing for the past few years: building a finance app that made budgeting easier,
        fixing people's tech across 50+ appointments a day at Apple, and now creating Nesci to help people
        find events near them.
      </p>
      <ul className='flex gap-8 mt-6 mb-8'>
        {stats.map((stat)=>(
          <li key={stat.text} className='text-white'>
            <span className='block text-4xl font-bold text-orange'>{stat.number}</span>
            {stat.text}
          </li>
        ))}
      </ul>
      <AllExperience />
    </div></div>
  )
}

export default ExperienceMain
