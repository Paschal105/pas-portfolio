import React from 'react'
import SingleExperience from './SingleExperience'

const experiences = [
    {
        job: "Technical Expert",
        company: "Apple, Natick, MA",
        date: "August 2025 - Present",
        responsibilities:[
            "Diagnose and resolve software, hardware, and network issues on iOS devices across 50+ daily appointments, consistently achieving under 10-minute resolutions through structured troubleshooting and root-cause analysis",
            "Use Apple diagnostic tools including MRI, GSX, and Apple Configurator, plus macOS and iOS terminal commands, to troubleshoot complex device and system-level issues",
            "Repair damaged iPhones through component-level replacements (displays, batteries, cameras), running post-repair diagnostics to verify full functionality",
        ]
    },
    {
        job: "Software Engineering Intern",
        company: "Intern Hack, Remote",
        date: "June 2021 - August 2021",
        responsibilities:[
            "Developed a full-stack financial management web app using JavaScript, HTML, CSS, Python, and FastAPI, with expense tracking, loan calculation, and investment tools that reduced manual budgeting effort by 30% and improved financial planning efficiency by 40%",
            "Delivered a fully functional product within a three-month deadline by driving Agile workflows, weekly sprint planning, progress check-ins, testing, and shared documentation, boosting overall productivity by 10%",
        ]
    },
]

const AllExperience = () => {
  return (
    <div className='flex flex-col gap-6'>
        {experiences.map((experience)=>(
            <SingleExperience key={experience.company} experience={experience}/>
        ))}
    </div>
  )
}

export default AllExperience
