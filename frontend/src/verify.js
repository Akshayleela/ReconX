export async function verifySource(file,expected,includeBytes=false){
  if(!/^[a-f0-9]{64}$/i.test(expected))throw Error('Invalid source fingerprint.')
  if(file.size>16*1024*1024)throw Error('Choose a file up to 16 MiB.')
  if(!globalThis.crypto?.subtle)throw Error('Open ReconX on localhost or HTTPS to verify files.')
  const bytes=await file.arrayBuffer()
  const digest=await crypto.subtle.digest('SHA-256',bytes)
  const hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')
  return {hash,match:hash===expected.toLowerCase(),...(includeBytes?{bytes}:{})}
}
