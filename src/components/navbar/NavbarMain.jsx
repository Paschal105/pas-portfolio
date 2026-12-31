import React, { useState } from 'react'
import { GiHamburgerMenu } from "react-icons/gi";
import NavbarLogo from './NavbarLogo'
import NavbarLinks from './NavbarLinks'

const NavbarMain = ({ pages, page, goTo, children }) => {
    const [menuOpen, setMenuOpen] = useState(false);
    const open = (next) => {
        setMenuOpen(false);
        goTo(next);
    };
    return (
        <header className='fixed top-0 inset-x-0 z-30 bg-night/85 border-b border-white/15'>
            <div className='max-w-[1300px] mx-auto px-4 lg:px-10 h-16 flex items-center justify-between gap-6'>
                <NavbarLogo onClick={() => open(0)} />
                <nav id='menu' className={`${menuOpen ? 'block' : 'hidden'} lg:block lg:ml-auto absolute lg:static top-16 inset-x-0 bg-night lg:bg-night/0 border-b border-white/15 lg:border-0`}>
                    <NavbarLinks pages={pages} page={page} goTo={open} />
                </nav>
                <div className='flex items-center gap-1'>
                {children}
                <button type='button' className='lg:hidden text-2xl w-11 h-11 grid place-items-center' aria-label='Menu' aria-controls='menu' aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
                    <GiHamburgerMenu />
                </button>
                </div>
            </div>
        </header>
    );
};

export default NavbarMain
