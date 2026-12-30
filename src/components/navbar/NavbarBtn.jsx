import React from 'react'
import { LuArrowDownRight } from "react-icons/lu";

const NavbarBtn = () => {
  return (
    <a
      href="#contact"
      className='px-4 py-2 rounded-full text-xl font-bold text-black border-cyan border flex items-center gap-1 bg-gradient-to-r from-cyan to-orange hover:border-orange hover:scale-105 transition-all duration-500 hover:shadow-cyanShadow'
    >
      Hire Me
      <LuArrowDownRight className='sm:hidden md:block' />
    </a>
  );
};

export default NavbarBtn
