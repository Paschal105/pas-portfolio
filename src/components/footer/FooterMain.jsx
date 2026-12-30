import React from 'react'

const links = [
    { link: "About Me", section: "about" },
    { link: "Skills", section: "skills" },
    { link: "Experience", section: "experience" },
    { link: "Projects", section: "projects" },
    { link: "Contact", section: "contact" },
];

const FooterMain = () => {
  return (
    <footer className='relative z-10 px-4 bg-black pt-8'>
        <div className='flex flex-wrap gap-4 justify-between max-w-[1200px] mx-auto'>
            <p className='text-3xl text-lightGrey'>Paschal Ojatabu</p>
            <ul className='flex flex-wrap gap-4 text-lightGrey text-xl'>
                {links.map((item, index)=>{
                    return (
                        <li key={index}> 
                            <a href={`#${item.section}`} className='hover:text-white transition-all duration-500 cursor-pointer'>{item.link}</a> 
                        </li>
                        );
                })}
            </ul>
        </div>
        <p className='max-w-[1200px] mx-auto text-right mt-2 pb-8 text-sm text-lightGrey'> © {new Date().getFullYear()} Paschal | All rights reserved.</p>
    </footer>
  )
}

export default FooterMain