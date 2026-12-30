import React from 'react'
import{ useRef } from 'react';
import emailjs from '@emailjs/browser';
import { useState } from 'react';

const ContactForm = () => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [message, setMessage] = useState('');
    const [status, setStatus] = useState('idle');

    const handleName = (e)=>{ 
        setName(e.target.value);
    };
    const handleEmail = (e)=>{
      setEmail(e.target.value);

    };
    const handleMessage = (e)=>{
      setMessage(e.target.value);

    };

    const form = useRef();

    const sendEmail = (e) => {
      e.preventDefault();
      setStatus('sending');
  
      emailjs
        .sendForm('service_skyhxhu', 'template_humg6rj', form.current, {
          publicKey: 'nL4XsH_S1VYA1kGCT',
        })
        .then(
          () => {
            setName("");
            setEmail('');
            setMessage('');
            setStatus('sent');
          },
          (error) => {
            console.error('Message not sent:', error.text);
            setStatus('failed');
          },
        );
    };

  return (
    <div>
      <form 
        className='flex flex-col gap-4 text-white' 
        ref={form} 
        onSubmit={sendEmail}
      >
        <input 
          name='from_name' 
          aria-label='Your name'
          type="text" 
          placeholder='Your Name' 
          required 
          className='h-12 rounded-lg bg-white/10 border border-white/25 w-full placeholder:text-white/70 px-2' 
          value={name} 
          onChange={handleName}
        />
        <input 
          name='from_email' 
          aria-label='Your email'
          type="email" 
          placeholder='Your Email' 
          required 
          className='h-12 rounded-lg bg-white/10 border border-white/25 w-full placeholder:text-white/70 px-2' 
          value={email} 
          onChange={handleEmail}
        />
        <textarea 
          name='message' 
          aria-label='Message'
          placeholder='Message' 
          rows='4' 
          required 
          className='rounded-lg bg-white/10 border border-white/25 w-full placeholder:text-white/70 p-2' 
          value={message} 
          onChange={handleMessage}
        />
        <button 
          type='submit' 
          disabled={status === 'sending'}
          className='w-full rounded-lg bg-orange text-night h-12 font-display font-bold uppercase text-2xl hover:bg-white transition-all duration-500'
        >
          {status === 'sending' ? 'Sending...' : 'Send'}
        </button>
        <p role='status' className={status === 'failed' ? 'text-orange' : ''}>
          {status === 'sent' && 'Message sent!'}
          {status === 'failed' && 'Your message was not sent. Please try again, or email me directly.'}
        </p>
      </form>
    </div>
  )
}

export default ContactForm