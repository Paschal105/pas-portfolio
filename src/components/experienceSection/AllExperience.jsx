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

const education = [
    {
        job: "M.S. in Computer Science",
        company: "Georgia Institute of Technology, Atlanta, GA",
        date: "Expected May 2029",
    },
    {
        job: "B.S. in Computer Science, Minor in Mathematics",
        company: "University of Massachusetts Lowell, Lowell, MA",
        date: "May 2024",
    },
]

const leadership = [
    {
        job: "Mentor",
        company: "ACE",
        date: "October 2025 - Present",
        responsibilities:[
            "Mentor kids and young adults on technical skills, real-world problems, and career planning",
        ]
    },
    {
        job: "Academic Committee",
        company: "National Society of Black Engineers",
        date: "February 2022 - May 2024",
        responsibilities:[
            "Mentored 15 students in programming fundamentals and helped in workshops on code quality, testing, and debugging",
        ]
    },
]

const groups = [
    { title: "Work", items: experiences },
    { title: "Education", items: education },
    { title: "Leadership", items: leadership },
]

const AllExperience = () => {
  return (
    <div className='flex flex-col gap-10'>
        {groups.map(({ title, items })=>(
            <section key={title}>
                <h3 className='font-display font-bold uppercase text-3xl lg:text-4xl leading-none mb-4'>{title}</h3>
                <div className='flex flex-col gap-6'>
                    {items.map((item)=>(
                        <SingleExperience key={item.company} experience={item}/>
                    ))}
                </div>
            </section>
        ))}
    </div>
  )
}

export default AllExperience
