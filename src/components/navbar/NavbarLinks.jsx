import React from 'react'

const NavbarLinks = ({ pages, page, goTo }) => {
  return (
    <ul className='flex flex-col lg:flex-row lg:gap-7 px-4 py-3 lg:p-0'>
      {pages.map(({ id, title }, index)=> index > 0 && (
        <li key={id}>
          <a
            href={`#${id}`}
            aria-current={index === page ? 'page' : undefined}
            onClick={(e)=>{ e.preventDefault(); goTo(index); }}
            className={`block py-3 lg:py-2 text-lg border-b-2 transition-colors duration-300 hover:text-orange ${index === page ? 'text-orange border-orange' : 'border-orange/0'}`}
          >
            {title}
          </a>
        </li>
      ))}
    </ul>
  )
}

export default NavbarLinks
