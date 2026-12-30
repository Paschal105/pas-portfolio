import React from 'react'
import SingleExperience from './SingleExperience'

const experiences = [
    {
        job:"Technical Specialist",
        company: "Apple",
        date: "August 2025 - Present",
        responsibilities:[
            "Diagnose and resolve complex technical issues for 30+ customers daily",
            "Communicate technical concepts effectively to non-technical users", 
            "Collaborate with cross-functional teams in a fast-paced retail environment",
        ]
    },
    {
        job:"Freelance Software Engineer",
        company: "Self-Employed",
        date: "August 2024 - Present",
        responsibilities:[
            "Developed AI-powered tools integrating Claude API for automated content analysis",
            "Built custom web applications for small business clients using React and Next.js",
            "Implemented responsive, mobile-first designs with Tailwind CSS",
            "Delivered production-ready solutions deployed on Vercel with CI/CD pipelines",
        ]
    },
    {
        job: "Software Engineering",
        company: "Intern Hack",
        date: "Jun 2021 - Aug 2021",
        responsibilities:[
            "Improved UI usability by 30% through user testing and iterative feedback",
            "Developed responsive web application frontend using JavaScript, HTML, and CSS",
            "Collaborated in Agile team environment with weekly sprints and code reviews",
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
