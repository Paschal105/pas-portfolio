import React from 'react';

// eslint-disable-next-line no-unused-vars
const SingleInfo = ({text, Image}) => {
  return (
    <div className='flex gap-4 items-center justify-start'>
        <Image className='text-2xl shrink-0' />
        <p>{text}</p>   
        
    </div>
  );
};

export default SingleInfo