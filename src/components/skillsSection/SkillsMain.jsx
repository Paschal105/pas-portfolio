import React from 'react'
import AllSkills from './AllSkills';

const SkillsMain = () => {
  return (
    <div className='page-inner'><div className='panel'>
      <h2 tabIndex={-1} className='section-title mb-4'>My Skills</h2>
      <p className='text-white'>
        These are the core tools I use to build fast, secure, and scalable applications across the stack.
        They're not just on my resume, I’ve applied them in real projects with clean architecture, deployment workflows, and real user feedback in mind.
        Always learning, I keep my stack lean, modern, and industry-relevant.
      </p>
      <AllSkills />
    </div></div>
  );
};

export default SkillsMain
