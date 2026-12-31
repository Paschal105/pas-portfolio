import React from 'react'
import SingleContactSocial from './SingleContactSocial'
import { FiGithub } from "react-icons/fi";
import { FaLinkedinIn } from "react-icons/fa";
import { FaInstagram } from "react-icons/fa";


const ContactSocial = () => {
  return (
    <div className='flex gap-4'>
      <SingleContactSocial link='https://www.linkedin.com/in/paschal-ojatabu/' name='LinkedIn' Icon={FaLinkedinIn} />
      <SingleContactSocial link='https://github.com/Paschal105' name='GitHub' Icon={FiGithub} />
      <SingleContactSocial link='https://www.instagram.com/paschal.oj/' name='Instagram' Icon={FaInstagram} />

    </div>
  )
}

export default ContactSocial