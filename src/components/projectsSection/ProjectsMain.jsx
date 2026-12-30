import React from 'react'
import SingleProject from './SingleProject'

const projects = [
    {
        name:"Code Buddy",
        year:"Feb 2025",
        link:"https://github.com/Paschal105/Code_Buddy",
    },
    {
        name:"Plannar",
        year:"Jan 2025",
        link:"https://paschal105.github.io/Student_Plannar/",
    },
    {
        name:"Planet simulation",
        year:"Mar 2024",
        link:"https://github.com/Paschal105/Planet-simulation-",
    },
    {
        name:"Scrabble Game",
        year:"May 2023",
        link:"https://paschal105.github.io/Scrabble_game/landingPage.html",
    },
];

const ProjectsMain = () => {
  return (
    <div className='page-inner'>
      <div className='panel'>
        <h2 tabIndex={-1} className='section-title mb-5'>Projects</h2>
        <ul>
          {projects.map((project)=>(
            <SingleProject key={project.name} {...project}/>
          ))}
        </ul>
      </div>
    </div>
  )
}

export default ProjectsMain
