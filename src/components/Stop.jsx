import React from 'react'
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';

// A page section that lines up with one stop of the 3D journey.
// The text sits on the side of the screen the 3D object leaves free.
const Stop = ({ id, right = false, wide = false, panel = false, children }) => {
  return (
    <section id={id} data-stop className='relative min-h-[150vh]'>
      <div className={`stop-inner ${right ? 'lg:justify-end' : ''}`}>
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          className={`w-full ${wide ? 'lg:w-[52%]' : 'lg:w-[44%]'} ${panel ? 'panel' : 'scrim'}`}
        >
          {children}
        </motion.div>
      </div>
    </section>
  )
}

export default Stop
