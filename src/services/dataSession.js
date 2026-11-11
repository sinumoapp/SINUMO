// Every application tab holds a shared lease before reading user data. Only a
// backup replacement releases its own lease and asks for exclusive access.
const NAME='sinumo-user-data-session-v1'
let session=null, release=null, leaseTask=null
export function acquireDataSession() {
  if(!navigator.locks) return Promise.resolve()
  if(!session) session=new Promise((resolve,reject)=>{
    leaseTask=navigator.locks.request(NAME,{mode:'shared'},async()=>{
      await new Promise(done=>{release=done;resolve()})
    }).catch(reject)
  })
  return session
}
async function releaseSession() { release?.();await leaseTask;release=null;session=null;leaseTask=null }
export async function withExclusiveData(task) {
  if(!navigator.locks)throw new Error('Este navegador no permite reemplazar datos con protección entre pestañas. Puedes crear un respaldo y restaurarlo en un navegador compatible.')
  await acquireDataSession();await releaseSession()
  try {
    return await navigator.locks.request(NAME,{mode:'exclusive',ifAvailable:true},lock=>{
      if(!lock)throw new Error('Cierra las otras pestañas o ventanas de SINUMO y vuelve a intentarlo.')
      return task()
    })
  } finally { await acquireDataSession() }
}
