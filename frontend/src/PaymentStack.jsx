import React from 'react'
import {Landmark,Waypoints,Globe2} from 'lucide-react'

export default function PaymentStack(){
  const face='M-174 -7 L-15 -87 Q0 -94 15 -87 L174 -7 Q188 0 174 7 L15 87 Q0 94 -15 87 L-174 7 Q-188 0 -174 -7Z'
  return <svg className="paymentStack" viewBox="0 0 600 510" role="img" aria-label="Ledger, switch and network records aligned in a three-layer payment stack">
    <defs>
      <linearGradient id="glass" x1="0" y1="0" x2=".8" y2="1">
        <stop stopColor="#60ffda" stopOpacity=".64"/><stop offset=".3" stopColor="#0c594d" stopOpacity=".89"/>
        <stop offset=".66" stopColor="#093d3c" stopOpacity=".96"/><stop offset="1" stopColor="#38e4b7" stopOpacity=".6"/>
      </linearGradient>
      <linearGradient id="edge">
        {['#83ffe7','#188a71','#183f3e','#67ffda','#106453','#34e8ae','#abffea'].map((c,i)=><stop key={i} offset={i/6} stopColor={c}/>)}
      </linearGradient>
      <filter id="bloom" x="-60%" y="-100%" width="220%" height="300%"><feGaussianBlur stdDeviation="7"/></filter>
      <pattern id="etch" width="30" height="15" patternUnits="userSpaceOnUse"><path d="M0 0L30 15M0 15L30 0" stroke="#95ffef" strokeOpacity=".15" fill="none"/></pattern>
    </defs>
    <g transform="translate(278 390)" fill="none" stroke="#53dabc">
      {[1.1,1.28,1.48,1.7].map((k,i)=><path key={i} d={face} transform={'scale('+k+')'} opacity={.34-i*.08} strokeDasharray={i%2?'3 5':undefined}/>)}
    </g>
    {Array.from({length:36},(_,i)=><circle key={i} cx={40+i*83%510} cy={35+i*i*3%420} r={i%3===0?1.7:1} fill="#72ffde" opacity={.2+i%5*.14}/>)}
    <g stroke="#34f1bf" opacity=".48" strokeDasharray="4 6">{[118,278,438].map(x=><path key={x} d={'M'+x+' 98v300'}/>)}</g>
    {[2,1,0].map(i=><g key={i} transform={'translate(278 '+(133+102*i)+')'}>
      <path d={face} fill="none" stroke="#28ffc3" strokeWidth="10" filter="url(#bloom)" transform="translate(0 20)"/>
      <path d="M-181 0V19Q-182 23 -174 27L-15 107Q0 114 15 107L174 27Q182 23 181 19V0L0 86Z" fill="url(#edge)" stroke="#70fdd5"/>
      <path d={face} transform="translate(0 13)" stroke="#072c2b" fill="#0c423c" opacity=".8"/>
      <path d={face} fill="url(#glass)" stroke="#a8ffec" strokeWidth="1.6"/>
      <path d={face} fill="url(#etch)"/>
      <path d={face} transform="scale(.91)" fill="none" stroke="#8fffe4" opacity=".65"/>
      {[0,1,2,3].map(j=><circle key={j} cx={-151+11*j} cy={27+5.5*j} r="2" fill="#caffee"/>)}
      {i===0?<g transform="matrix(1.95 .97 -1.95 .97 0 -35)" fill="#8fffe0">
        <path d="M0 4h10l9 13-9 13H0l9-13zM22 4h11l-9 12-5-7zM19 25l5-7 9 12H22z"/>
      </g>:<path d="M-90 10L0 55L90 10" fill="none" stroke="#7bffde" strokeWidth="2"/>}
    </g>)}
    {['Ledger','Switch','Network'].map((name,i)=>{
      const Icon=[Landmark,Waypoints,Globe2][i]
      return <g key={name} transform={'translate(0 '+(122+i*102)+')'}>
        <path d="M385 47h35l38-38h22" fill="none" stroke="#8afadb"/>
        <circle cx="385" cy="47" r="4" fill="#a0ffdc"/>
        <rect x="462" y="-12" width="128" height="42" rx="11" fill="#0a2226" stroke="#357565"/>
        <Icon x={475} y={-1} size={20} color="#63efc6"/>
        <text x="505" y="15" fill="#e3fcf4" fontSize="16" fontWeight="600">{name}</text>
      </g>
    })}
  </svg>
}
