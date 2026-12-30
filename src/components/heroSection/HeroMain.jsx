import React from 'react'
import HeroText from './HeroText'

const HeroMain = ({ onKickOff }) => {
  return (
    <div className='page-inner'>
      <HeroText onKickOff={onKickOff}/>
    </div>
  )
}

export default HeroMain
