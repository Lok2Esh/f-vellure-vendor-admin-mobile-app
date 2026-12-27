import React,{useRef,useState} from 'react';
import { StyleSheet,View,useWindowDimensions } from 'react-native';
import { Action,Card,Copy,Field,Notice,Reveal } from '../components/ui';
import type { VendorCredentials,VendorRegistration } from '../models';
import { color, spacing } from '../theme';

export type Entry = {kind:'demo'} | {kind:'login';body:VendorCredentials} | {kind:'register';body:VendorRegistration};
interface AuthProps { enter:(intent:Entry)=>Promise<void>; busy:boolean; error:string; clearError:()=>void }
export function AuthScreen({enter,busy,error,clearError}:AuthProps) {
  const wide=useWindowDimensions().width>=800;
  const [mode,setMode]=useState<'login'|'register'>('login');
  const [displayName,setDisplayName]=useState('');
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [validation,setValidation]=useState('');
  const submitting=useRef(false);
  async function start(intent:Entry) {
    if (busy || submitting.current) return;
    submitting.current=true;
    try { await enter(intent); }
    finally { submitting.current=false; }
  }
  function select(next:'login'|'register') {
    setMode(next); setDisplayName(''); setPassword(''); setValidation(''); clearError();
  }
  function submit() {
    const address=email.trim().toLowerCase();
    const name=displayName.trim();
    if (!/^[^\s@]+@[^\s@]+\.(?:test|example)$/.test(address) || address.length>254) {
      clearError();setValidation('Use a made-up email ending in .test or .example.');return;
    }
    if (password.length<8 || password.length>128) {
      clearError();setValidation('Enter a test password of 8 to 128 characters.');return;
    }
    if (mode==='register' && name.length<2) {
      clearError();setValidation('Enter a vendor display name of at least two characters.');return;
    }
    setValidation('');
    void start(mode==='register'?{kind:'register',body:{displayName:name,email:address,password}}:{kind:'login',body:{email:address,password}});
  }
  return <Reveal><View style={[styles.stack,wide&&styles.wide]}>
    <View style={[styles.welcome,wide&&styles.welcomeWide]}>
      <Copy tone="overline" style={styles.gold}>VELLURE FOR VENDORS</Copy>
      <Copy tone="headline" style={styles.welcomeTitle}>Manage your services.</Copy>
      <Copy style={styles.welcomeCopy}>Publish listings, respond to event requests, and work out the details with customers.</Copy>
      <View style={styles.demo}><Copy style={styles.welcomeCopy}>This workspace uses test accounts and simulated payments.</Copy>
        <Action label="Enter legacy demo" tone="quiet" onPress={()=>{setValidation('');void start({kind:'demo'});}} disabled={busy}/>
      </View>
    </View>
    <Card style={styles.form}>
      <Copy tone="overline">PARTNER ACCESS</Copy>
      <Copy tone="title">{mode==='login'?'Welcome back':'Open your vendor workspace'}</Copy>
      <Copy tone="quiet">Use a made-up .test or .example email, not real credentials.</Copy>
      {mode==='register'&&<Field label="Vendor display name" value={displayName} onChange={setDisplayName} maxLength={100} placeholder="e.g. Marigold Test Studio" disabled={busy}/>}
      <Field label="Email" value={email} onChange={setEmail} keyboardType="email-address" autoCapitalize="none" maxLength={254} placeholder="vendor@vellure.test" disabled={busy}/>
      <Field label="Password" value={password} onChange={setPassword} secure autoCapitalize="none" maxLength={128} disabled={busy} onSubmit={submit}/>
      {!!(validation||error)&&<Notice failed message={validation||error}/>}
      <View style={styles.actions}>
        <Action label={mode==='login'?'Sign in':'Register vendor'} onPress={submit} disabled={busy}/>
        <Action label={mode==='login'?'Create vendor account':'Back to sign in'} tone="outline" onPress={()=>select(mode==='login'?'register':'login')} disabled={busy}/>
      </View>
    </Card>
  </View></Reveal>;
}
const styles=StyleSheet.create({
  stack:{gap:spacing.md},wide:{flexDirection:'row',alignItems:'stretch'},
  welcome:{backgroundColor:color.burgundy,borderRadius:16,padding:20,gap:9},welcomeWide:{flex:1,padding:30},
  gold:{color:'#F0D5A9'},welcomeTitle:{color:color.white,fontSize:32,lineHeight:37},
  welcomeCopy:{color:'#FFF1F6'},demo:{marginTop:10,gap:10,borderTopColor:'#FFFFFF45',borderTopWidth:1,paddingTop:12,alignItems:'flex-start'},
  form:{flex:1,padding:22},actions:{flexDirection:'row',flexWrap:'wrap',gap:spacing.sm},
});