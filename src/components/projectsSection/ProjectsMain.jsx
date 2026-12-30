import React from 'react'
import Stop from '../Stop'
import SingleProject from './SingleProject'

// Each project has a matching 3D scene, in the same order, in src/journey/Stations.jsx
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
    <div id='projects'>
        {projects.map((project, index)=>(
            <Stop key={project.name} right={index % 2 === 1}>
                {index === 0 && <h2 className='section-title mb-6'>Projects</h2>}
                <SingleProject {...project}/>
            </Stop>
        ))}
    </div>
  )
}

export default ProjectsMain
