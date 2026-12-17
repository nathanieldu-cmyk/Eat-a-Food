import {createHash,createCipheriv,randomBytes} from 'node:crypto';
export function encodeDaily(value){
  const nonce=randomBytes(12),key=createHash('sha256').update('eaf-client-daily-v1').digest();
  const cipher=createCipheriv('aes-256-gcm',key,nonce);
  const data=Buffer.concat([nonce,cipher.update(JSON.stringify(value),'utf8'),cipher.final(),cipher.getAuthTag()]);
  return new Response(data,{headers:{'Content-Type':'application/octet-stream'}});
}
