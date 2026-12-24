import { Hono } from 'hono';
import type { Env } from './sessions';
import { cloudflareMailer, RECOVERY_CODE_SECONDS, type RecoveryMailer } from './email';
import { canonicalEmail, digest, token, validEmail } from './security';
import { withinLimit } from './rate-limit';
export const adminEmail = (email: string) => validEmail(email) && email.endsWith('@ethosailsolutions.org');
export function adminEnrollment(mailer?: RecoveryMailer) {
  const app = new Hono<Env>();
  app.post('/start', async c => {
    const data = await c.req.json<{email?:unknown}>().catch(()=>null);
    const email = canonicalEmail(typeof data?.email === 'string' ? data.email : '');
    if (!adminEmail(email)) return c.json({message:'This email is not eligible for administrator signup.'},403);
    const db=c.env.DB!; const active=await db.prepare('SELECT id FROM accounts WHERE email=? AND state=\'active\'').bind(email).first();
    if(active)return c.json({message:'You already have an account. Please log in.'},409);
    const delivery=mailer??cloudflareMailer(c.env);if(!delivery)return c.json({message:'Email delivery is not connected yet. Please try again later.'},503);
    if(!await withinLimit(db,`admin-code:${email}`,1,60)||!await withinLimit(db,`admin-code-day:${email}`,10,86400))return c.json({message:'Please wait before requesting another code.'},429);
    const id=token(),code=String(crypto.getRandomValues(new Uint32Array(1))[0]%1000000).padStart(6,'0');
    await db.batch([
      db.prepare('UPDATE admin_enrollments SET consumed=1 WHERE email=?').bind(email),
      db.prepare('INSERT INTO admin_enrollments(id,email,code_hash,expires_at) VALUES(?,?,?,?)').bind(id,email,await digest(`${id}:${code}`),Math.floor(Date.now()/1000)+RECOVERY_CODE_SECONDS),
    ]);
    try{await delivery.sendCode(email,code,'admin_signup');}catch{await db.prepare('UPDATE admin_enrollments SET consumed=1 WHERE id=?').bind(id).run();return c.json({message:'Unable to send the verification code. Please try again later.'},503);}
    return c.json({challengeId:id});
  });
  app.post('/verify',async c=>{
    const data=await c.req.json<{challengeId?:unknown;code?:unknown}>().catch(()=>null);
    if(typeof data?.challengeId!=='string'||data.challengeId.length!==64||typeof data.code!=='string')return c.json({message:'Incorrect or expired code. Try again or request a new code.'},400);
    const db=c.env.DB!,time=Math.floor(Date.now()/1000),id=data.challengeId;
    const attempt=await db.prepare('UPDATE admin_enrollments SET attempts=attempts+1 WHERE id=? AND consumed=0 AND verified=0 AND attempts<5 AND expires_at>? RETURNING code_hash').bind(id,time).first<{code_hash:string}>();
    if(!attempt||attempt.code_hash!==await digest(`${id}:${data.code}`))return c.json({message:'Incorrect or expired code. Try again or request a new code.'},400);
    const signupToken=token();const result=await db.prepare('UPDATE admin_enrollments SET verified=1,token_hash=?,expires_at=? WHERE id=? AND verified=0 AND consumed=0 AND expires_at>?').bind(await digest(signupToken),time+RECOVERY_CODE_SECONDS,id,time).run();
    if(result.meta.changes!==1)return c.json({message:'Incorrect or expired code. Try again or request a new code.'},400);
    return c.json({signupToken});
  });
  return app;
}
