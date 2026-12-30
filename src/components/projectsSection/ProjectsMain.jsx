import React from 'react'
import SingleProject from './SingleProject'

const projects = [
    {
        name:"Nesci",
        type:"Web app",
        year:"2026",
        description:"Location-based event discovery with Next.js, TypeScript and PostgreSQL. It pulls 100+ real-time events from the Ticketmaster API onto an interactive Google Map, with live search.",
        link:"https://github.com/Paschal105/Nesci_start",
    },
    {
        name:"AI Customer Service Chatbot",
        type:"Web app",
        year:"2026",
        description:"Customer service assistant built with the Claude API and Next.js. It answers in under 2 seconds, around the clock.",
        link:"https://github.com/Paschal105/AI-CHatBot",
    },
    {
        name:"Code Buddy",
        type:"VS Code extension",
        year:"2025",
        description:"Developer productivity extension in TypeScript, with modular UI components for routine tasks.",
        link:"https://github.com/Paschal105/Code_Buddy",
    },
    {
        name:"Sokoban Game",
        type:"Unity",
        year:"2024",
        description:"Four-level puzzle game in C# with grid-based movement, box-pushing logic and win detection.",
        // Add link:"https://github.com/..." once the code is on GitHub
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
