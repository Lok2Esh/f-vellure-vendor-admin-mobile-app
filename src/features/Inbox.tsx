import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { vendorApi } from '../api';
import type { ChatMessage, ServiceRequest } from '../models';
import { dateLabel, describeError, formatPrice, parsePrice, functionLabels } from '../models';
import { Action, Badge, Card, Copy, Field, Notice, Reveal } from '../components/ui';
import { color, spacing } from '../theme';

interface InboxProps {token:string;requests:ServiceRequest[];onRefresh:()=>void}
export function InboxScreen({token,requests,onRefresh}:InboxProps){
  const [selected,setSelected]=useState<string|null>(null);
  const current=requests.find(item=>item.id===selected);
  if (current) return <Reveal><RequestDetails key={current.id} token={token} item={current} onRefresh={onRefresh} onBack={()=>setSelected(null)}/></Reveal>;
  return <Reveal><View style={styles.stack}>
    <View style={styles.toolbar}><View style={styles.header}><View style={styles.copy}>
      <Copy tone="title">Service requests</Copy>
      <Copy tone="quiet">Review requests, talk through the details and track confirmed test bookings.</Copy>
    </View><Action label="Refresh requests" tone="quiet" compact onPress={onRefresh}/></View></View>
    {!requests.length ?
      <Card><Copy tone="title">You're all caught up</Copy><Copy tone="quiet">Customer requests for your approved services will appear here.</Copy></Card> :
      <View style={styles.queue}>{requests.map(item=><Pressable key={item.id} accessibilityRole="button"
        accessibilityLabel={'Open request for '+item.listing.title} onPress={()=>setSelected(item.id)}
        style={({pressed})=>[styles.requestRow,pressed&&styles.pressed]}>
        <View style={styles.copy}>
          <Copy style={styles.rowTitle}>{item.listing.title}</Copy>
          <Copy tone="quiet">{item.listing.city} · {dateLabel(item.eventDate)} · {item.guests} guests</Copy>
          {!!item.functionId&&<Copy tone="quiet">{'Wedding function: '+functionLabels[item.functionId]}</Copy>}
        </View>
        <View style={styles.rowTail}><Badge status={item.status}/><Copy style={styles.chevron}>›</Copy></View>
      </Pressable>)}</View>}
  </View></Reveal>;
}
function RequestDetails({token,item,onRefresh,onBack}:{token:string;item:ServiceRequest;onRefresh:()=>void;onBack:()=>void}){
  const wide=useWindowDimensions().width>=870;
  const [messages,setMessages]=useState<ChatMessage[]>([]);
  const [message,setMessage]=useState('');
  const [price,setPrice]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [status,setStatus]=useState('');
  const [chatError,setChatError]=useState('');
  const [leaving,setLeaving]=useState(false);
  const hasChat=item.status==='accepted'||item.status==='booked';
  useEffect(()=>{
    if(!hasChat)return;
    let live=true;let fetching=false;
    const poll=async()=>{
      if(fetching)return;
      fetching=true;
      try{const next=await vendorApi.messages(token,item.id);if(live){setMessages(next);setChatError('');}}
      catch(error:unknown){if(live)setChatError(describeError(error));} finally{fetching=false;}
    };
    void poll(); const t=setInterval(()=>void poll(),3000);
    return ()=>{live=false;clearInterval(t);};
  },[token,item.id,hasChat]);
  async function perform(action:()=>Promise<void>){
    if(busy)return;
    setBusy(true);setError('');setStatus('');
    try{await action();onRefresh();}catch(error:unknown){setError(describeError(error));}
    finally{setBusy(false);}
  }
  function closeDecision(decision:'accepted'|'declined'){
    setLeaving(false);
    void perform(async()=>{
      await vendorApi.decide(token,item.id,decision);
      setStatus(decision==='accepted'?'Request accepted. Chat is now available.':'Request declined.');
    });
  }
  function sendMessage(){
    const draft=message.trim();
    if (!draft)return;
    void perform(async()=>{
      const sent=await vendorApi.chat(token,item.id,draft);
      setMessages(old=>old.some(entry=>entry.id===sent.id)?old:[...old,sent]);setMessage('');
    });
  }
  function sendOffer(){
    const pricePaise=parsePrice(price);
    if(pricePaise===null){setError('Enter a valid amount in INR.');return;}
    void perform(async()=>{await vendorApi.offer(token,item.id,pricePaise);setPrice('');setStatus('Offer sent. The customer must accept it before checkout.');});
  }
  return <View style={styles.stack}>
    <View style={styles.header}>
      <Pressable accessibilityRole="button" accessibilityLabel="Back to requests" onPress={onBack}
        style={({pressed})=>[styles.back,pressed&&styles.pressed]}><Copy style={styles.backIcon}>←</Copy></Pressable>
      <Action label="Refresh requests" tone="quiet" compact onPress={onRefresh}/>
    </View>
    <Card><View style={styles.header}><View style={styles.copy}><Copy tone="overline">REQUEST DETAILS</Copy><Copy tone="title">{item.listing.title}</Copy></View>
      <Badge status={item.status}/></View>
      <Copy>{dateLabel(item.eventDate)} · {item.guests} guests · {item.listing.city}</Copy>
      {!!item.functionId&&<Copy tone="quiet">{'Wedding function: '+functionLabels[item.functionId]}</Copy>}
      <Copy tone="quiet">Listed price: {formatPrice(item.listedPricePaise)}</Copy>
      {!!item.note && <Copy>{item.note}</Copy>}
      {!!error&&<Notice failed message={error}/>}
      {!!status&&<Notice message={status}/>}
      {item.status==='pending' && <View style={styles.stack}>
        <View style={styles.actions}><Action label="Accept" disabled={busy} onPress={()=>closeDecision('accepted')}/>
          <Action label="Decline" tone="outline" disabled={busy} onPress={()=>setLeaving(true)}/></View>
        {leaving&&<><Notice message="Decline this request? The customer will see the decline and chat will remain unavailable."/>
          <View style={styles.actions}><Action label="Confirm decline" disabled={busy} onPress={()=>closeDecision('declined')}/>
            <Action label="Keep request" tone="quiet" onPress={()=>setLeaving(false)}/></View></>}
      </View>}
      {item.payment?.simulated && item.payment.status==='paid' && <Notice message={'Simulated payment received: '+formatPrice(item.payment.pricePaise)+' · '+item.payment.reference}/>}
      {item.payment?.simulated && item.payment.status==='failed' && <Notice message="Customer's last test payment failed. This is not a confirmed booking."/>}
    </Card>
    <View style={[styles.stack,wide&&styles.detailColumns]}>{hasChat && <Card style={wide&&styles.chatPanel}><Copy tone="overline">PRIVATE CONVERSATION</Copy><Copy tone="title">Chat with customer</Copy>
      {!!chatError&&<Notice failed message={chatError}/>}
      {!messages.length&&<Copy tone="quiet">No messages yet. Start with a short note to confirm event details.</Copy>}
      {messages.map(entry=><View key={entry.id} style={[styles.bubble,entry.sender==='vendor'&&styles.myBubble]}>
        <Copy tone="quiet">{entry.sender==='vendor'?'You':'Customer'} · {dateLabel(entry.createdAt)}</Copy>
        <Copy>{entry.text}</Copy>
      </View>)}
      <Field label="Message" value={message} onChange={setMessage} placeholder="Write a message" maxLength={1000} disabled={busy} onSubmit={sendMessage}/>
      <Action label="Send message" disabled={busy||!message.trim()} onPress={sendMessage}/>
      <Copy tone="quiet">Only share your own contact details if you choose. Nothing is shared automatically.</Copy>
    </Card>}
    {item.status==='accepted'&&<Card style={wide&&styles.offerPanel}><Copy tone="overline">UPFRONT PRICING</Copy><Copy tone="title">Offer</Copy>
      {!!item.offer&&<Copy>{formatPrice(item.offer.pricePaise)} · {item.offer.status==='agreed'?'agreed by customer':'awaiting customer agreement'}</Copy>}
      <Copy tone="quiet">Keep the listed price or propose an agreed change. A new offer needs fresh customer approval.</Copy>
      <Field label="Offer price (INR)" value={price} onChange={setPrice} placeholder="Enter final agreed amount" keyboardType="decimal-pad" maxLength={12} disabled={busy}/>
      <Action label="Send new offer" tone="outline" disabled={busy||!price.trim()} onPress={sendOffer}/>
    </Card>}</View>
  </View>;
}
const styles=StyleSheet.create({
  stack:{gap:spacing.md},toolbar:{paddingBottom:16,borderBottomWidth:1,borderColor:color.border},
  detailColumns:{flexDirection:'row',alignItems:'flex-start'},chatPanel:{flex:2,minWidth:0},offerPanel:{flex:1,minWidth:0},
  back:{width:44,height:44,borderWidth:1,borderColor:color.border,borderRadius:11,alignItems:'center',justifyContent:'center',backgroundColor:color.card},
  backIcon:{color:color.burgundy,fontSize:22,lineHeight:28},
  queue:{borderRadius:16,overflow:'hidden',borderWidth:1,borderColor:color.border},
  requestRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12,padding:15,minHeight:64,borderBottomWidth:1,borderBottomColor:color.border,backgroundColor:color.card},
  rowTitle:{fontWeight:'800',color:color.burgundy,fontSize:16,lineHeight:22},rowTail:{flexDirection:'row',alignItems:'center',gap:7},
  chevron:{fontSize:24,lineHeight:25,color:color.burgundy},pressed:{backgroundColor:color.rose},header:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:spacing.md,flexWrap:'wrap'},
  copy:{flexShrink:1,gap:spacing.xs},actions:{flexDirection:'row',flexWrap:'wrap',gap:spacing.sm},
  bubble:{alignSelf:'flex-start',maxWidth:'88%',padding:12,borderRadius:12,backgroundColor:color.paper,borderWidth:1,borderColor:color.border,gap:2},
  myBubble:{alignSelf:'flex-end',backgroundColor:color.rose},
});

