import React from 'react'
import { FaDocker } from "react-icons/fa";
import { IoLogoJavascript } from "react-icons/io";
import { FaReact } from "react-icons/fa";
import { FaPython } from "react-icons/fa";
import { FaAws } from "react-icons/fa";
import { SiFastapi } from "react-icons/si";
import { DiPostgresql } from "react-icons/di";
import { FaNodeJs } from "react-icons/fa";


const skills = [
  {
    skill:'Docker',
    icon: FaDocker,
  },
  {
    skill:'Nodejs',
    icon:FaNodeJs,
  },
  {
    skill:'JavaScript',
    icon:IoLogoJavascript,
  },
  {
    skill:"ReactJS",
    icon: FaReact,
  },
  {
    skill:"Python",
    icon: FaPython,
  },
  {
    skill:"PostgreSQL",
    icon: DiPostgresql,
  },
  {
    skill:"FastAPI",
    icon:  SiFastapi,
  },
  {
    skill:"AWS",
    icon: FaAws,
  },
]; 

const AllSkills = () => {
  return (
    <ul className='grid grid-cols-2 gap-x-6 gap-y-3 mt-6'>
      {skills.map((item)=>(
        <li key={item.skill} className='flex items-center gap-3 text-white text-lg'>
          {/* The 3D scene draws its skill tokens from these icons. */}
          <span data-skill-icon className='text-3xl text-orange'><item.icon/></span>
          {item.skill}
        </li>
      ))}
    </ul>
  )
};

export default AllSkills
