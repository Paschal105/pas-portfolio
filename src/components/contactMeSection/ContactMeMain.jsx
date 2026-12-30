import React from 'react'
import ContactForm from './ContactForm'
import ContactInfo from './ContactInfo'
import ContactSocial from './ContactSocial'

const ContactMeMain = () => {
  return (
    <div className='page-inner'><div className='panel'>
      <h2 tabIndex={-1} className='section-title mb-3'>Contact Me</h2>
      <p className='text-white mb-5'>Feel free to reach out if you'd like to collaborate, you are just a few clicks away!</p>
      <ContactForm />
      <div className='flex flex-wrap items-end justify-between gap-5 mt-4'>
        <ContactInfo />
        <ContactSocial />
      </div>
      <p className='mt-6 text-sm text-white/70'>© {new Date().getFullYear()} Paschal | All rights reserved.</p>
    </div></div>
  )
}

export default ContactMeMain
