import React from 'react'

const AboutMeText = () => {
  return (
    <div className='flex flex-col items-start gap-4'>
        <h2 tabIndex={-1} className='section-title'>About Me</h2>
        <p className='text-xl font-bold'>
          I'm a full-stack software engineer who brings creativity to code. I have fun with programming and use it
          to solve real-world problems.
        </p>
        <p>
          Right now I'm building <strong>Nesci</strong>, an event discovery app made with Next.js, TypeScript and
          PostgreSQL that puts 100+ real-time events on an interactive map. I also built
          an <strong>AI customer service chatbot</strong> with the Claude API that answers in under 2 seconds.
        </p>
        <p>
          I have a B.S. in Computer Science from <strong>UMass Lowell</strong> and I'm working toward my M.S.
          at <strong>Georgia Tech</strong>. At <strong>Apple</strong>, I solve technical problems face to face every
          day, so I know how to find the root cause and explain it clearly.
        </p>
        <p>
          Outside of tech, I play semi-pro soccer and create media content. Both taught me to work as a team,
          sweat the details and keep improving. They're also why this portfolio is a soccer match.
        </p>
        <p className='text-lg font-bold text-orange'>I'm looking for a full-time software engineering role.</p>
        <div className='flex flex-wrap gap-3'>
          <a href='#contact' className='button-main'>Get in touch</a>
          <a href='https://www.linkedin.com/in/paschal-ojatabu/' target='_blank' rel='noreferrer' className='button-quiet'>LinkedIn</a>
        </div>
    </div>
  );
};

export default AboutMeText
