import React from 'react'
import Stop from '../Stop'
import AllSkills from './AllSkills';

const SkillsMain = () => {
  return (
    <Stop id='skills' panel>
      <h2 className='section-title mb-4'>My Skills</h2>
      <p className='text-white'>
        These are the core tools I use to build fast, secure, and scalable applications across the stack.
        They're not just on my resume, I’ve applied them in real projects with clean architecture, deployment workflows, and real user feedback in mind.
        Always learning, I keep my stack lean, modern, and industry-relevant.
      </p>
      <AllSkills />
    </Stop>
  );
};

export default SkillsMain
