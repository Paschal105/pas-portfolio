import React from 'react'
import Stop from '../Stop'
import AllExperience from './AllExperience'

const stats = [
  { number: '1+', text: 'Years' },
  { number: '10+', text: 'Projects' },
  { number: '100+', text: 'Users' },
];

const ExperienceMain = () => {
  return (
    <Stop id='experience' right panel>
      <h2 className='section-title mb-4'>Experience</h2>
      <p className='text-white'>
        I approach development with a <span className='font-bold'>ship-fast, iterate-often mindset</span>—I
        build MVPs, get them in users' hands, and improve based on real feedback rather than waiting for perfection.
        Technically, I handle everything from database design and backend APIs to responsive frontends and CI/CD deployment,
        always writing <span className='font-bold'>production-quality code</span> with proper error handling
        and documentation. What drives me isn't just writing code—it's <span className='font-bold'>solving
        real problems</span> and seeing people actually use what I build, whether that's helping someone discover events
        in their city or saving a business owner hours on repetitive tasks.
      </p>
      <p className='text-orange font-bold text-xl mt-6'>Since 2022</p>
      <ul className='flex gap-8 mt-2 mb-8'>
        {stats.map((stat)=>(
          <li key={stat.text} className='text-white'>
            <span className='block text-4xl font-bold text-cyan'>{stat.number}</span>
            {stat.text}
          </li>
        ))}
      </ul>
      <AllExperience />
    </Stop>
  )
}

export default ExperienceMain
