// Four suits per month in the same order as game.mjs.
export const faces=Array.from({length:48},(_,id)=>
  './cards/'+String(Math.floor(id/4)+1).padStart(2,'0')+'-'+(id%4+1)+'.svg'
)
