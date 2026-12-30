import React from 'react'
import Stop from '../Stop'
import ContactForm from './ContactForm'
import ContactInfo from './ContactInfo'
import ContactSocial from './ContactSocial'

const ContactMeMain = () => {
  return (
    <Stop id='contact' panel>
      <h2 className='section-title mb-3'>Contact Me</h2>
      <p className='text-white mb-5'>Feel free to reach out if you'd like to collaborate, you are just a few clicks away!</p>
      <ContactForm />
      <div className='flex flex-wrap items-end justify-between gap-5 mt-4'>
        <ContactInfo />
        <ContactSocial />
      </div>
    </Stop>
  )
}

export default ContactMeMain
