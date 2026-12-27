import React, { useState } from 'react';
import { Image, StyleSheet, View, useWindowDimensions } from 'react-native';
import { vendorApi, photoUri } from '../api';
import type { Category, Listing, ListingForm } from '../models';
import { categoryPath, dateLabel, describeError, emptyListing, formatPrice, parsePrice, serviceOptions, functionOptions, serviceLabels, functionLabels } from '../models';
import { Action, Badge, Card, ChoiceChips, ChoicePicker, Copy, Field, Notice, Reveal } from '../components/ui';
import { Gallery } from '../components/Gallery';
import { color, spacing } from '../theme';

interface ListingsProps {
  token:string;categories:Category[];listings:Listing[];library:string[];onSaved:()=>void;
}
export function ListingsScreen({token,categories,listings,library,onSaved}: ListingsProps) {
  const wide=useWindowDimensions().width>=800;
  const [adding,setAdding]=useState(false);
  const [form,setForm]=useState<ListingForm>(emptyListing);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [confirmation,setConfirmation]=useState('');
  const [expanded,setExpanded]=useState<string|null>(null);
  const set = <K extends keyof ListingForm,>(key:K,value:ListingForm[K])=>setForm(old=>({...old,[key]:value}));
  async function submit(){
    if(busy)return;
    setError('');
    const pricePaise=parsePrice(form.price);
    if (!form.title.trim() || !form.description.trim() || !form.city.trim() || !form.categoryId || pricePaise===null || form.photos.length<5) {
      setError('Enter the service name, description, city, category and a positive fixed price. Select at least five photos.');
      return;
    }
    setBusy(true);
    try {
      await vendorApi.submit(token,{title:form.title.trim(),description:form.description.trim(),city:form.city.trim(),categoryId:form.categoryId,pricePaise,photos:form.photos,...(form.categoryId==='wedding'&&form.serviceType?{serviceType:form.serviceType}:{}),...(form.categoryId==='wedding'&&form.functionIds.length?{functionIds:form.functionIds}:{})});
      setForm(emptyListing());setAdding(false);setConfirmation('Listing submitted for review. It stays private until approved.');onSaved();
    } catch (error:unknown) { setError(describeError(error)); }
    finally {setBusy(false);}
  }
  async function upload(files:string[]){
    if(busy)return;
    if(!files.length){setError('Choose JPEG or PNG files, up to 2 MB each.');return;}
    setError('');setBusy(true);
    try {
      const added:string[]=[];
      for (const file of files) {
        const uploaded=await vendorApi.photo(token,file);
        added.push(uploaded.url);
        setForm(old=>({...old,photos:[...new Set([...old.photos,uploaded.url])].slice(0,10)}));
      }
      setConfirmation(added.length+' photo(s) added to this draft.');
    } catch (error:unknown) { setError(describeError(error)); }
    finally {setBusy(false);}
  }
  if(adding)return <Reveal key="editor"><Card style={styles.editor}>
    <Copy tone="overline">CATALOGUE WORKSPACE</Copy><Copy tone="title">Add a service</Copy>
    <Copy tone="quiet">Add what is included, set an upfront price, and select the gallery your customers will see.</Copy>
    <Field label="Service name" value={form.title} onChange={v=>set('title',v)} placeholder="e.g. Havan at home" maxLength={120} disabled={busy}/>
    <Field label="Description" value={form.description} onChange={v=>set('description',v)} placeholder="Describe the service and what is included" multiline maxLength={600} disabled={busy}/>
    <Field label="City" value={form.city} onChange={v=>set('city',v)} placeholder="e.g. Patiala" maxLength={80} disabled={busy}/>
    <ChoicePicker label="Category" options={categories.filter(c=>c.selectable&&c.status==='active').map(c=>({id:c.id,label:categoryPath(c,categories)}))} value={form.categoryId} onChange={categoryId=>setForm(old=>({...old,categoryId,serviceType:'',functionIds:[]}))} disabled={busy}/>
    {form.categoryId==='wedding'&&<>
      <Copy tone="overline">WEDDING MATCHING</Copy>
      <Copy tone="quiet">Add optional details so the planner can match your service to the right wedding function.</Copy>
      <ChoicePicker label="Wedding service type" placeholder="Choose a service type (optional)" options={[{id:'',label:'Not specified'},...serviceOptions]} value={form.serviceType}
        onChange={id=>set('serviceType',serviceOptions.find(option=>option.id===id)?.id??'')} disabled={busy}/>
      <ChoiceChips label="Wedding functions (optional)" options={functionOptions} values={form.functionIds} onChange={ids=>set('functionIds',ids)} disabled={busy}/>
    </>}
    <Field label="Fixed price (INR)" value={form.price} onChange={v=>set('price',v)} placeholder="e.g. 12000" keyboardType="decimal-pad" maxLength={12} disabled={busy}/>
    <Copy tone="overline">SERVICE GALLERY</Copy>
    <Gallery photos={form.photos} library={library} onChange={v=>set('photos',v)} onUpload={files=>void upload(files)} busy={busy}/>
    {!!error&&<Notice failed message={error}/>}
    {!!confirmation&&<Notice message={confirmation}/>}
    <View style={styles.actions}><Action label={busy?'Saving…':'Submit for review'} onPress={()=>void submit()} disabled={busy}/>
    <Action label="Cancel" tone="quiet" disabled={busy} onPress={()=>{setAdding(false);setForm(emptyListing());setError('');setConfirmation('');}}/></View>
  </Card></Reveal>;
  return <Reveal key="list"><View style={styles.stack}>
    <View style={styles.toolbar}><View style={styles.header}><View style={styles.copy}>
      <Copy tone="title">My listings</Copy>
      <Copy tone="quiet">Publish offers customers can discover and book.</Copy></View>
      <View style={styles.actions}><Action label="Refresh listings" tone="quiet" compact onPress={onSaved}/><Action label="Add service" compact onPress={()=>{setError('');setConfirmation('');setAdding(true);}}/></View></View></View>
    {!!confirmation&&<Notice message={confirmation}/>}
    {!listings.length&&<Card><Copy tone="title">No listings yet</Copy><Copy tone="quiet">Add your first service and submit it to the admin for approval.</Copy></Card>}
    <View style={[styles.stack,wide&&styles.columns]}>{listings.map(listing=>{
      const category=categories.find(c=>c.id===listing.categoryId);
      const cover=listing.photos[0];
      return <Card key={listing.id} style={wide&&styles.tile}>
        {!!cover && <Image accessibilityLabel={'Cover photo for '+listing.title} style={styles.cover} source={{uri:photoUri(cover)}} resizeMode="cover"/>}
        <View style={styles.header}><View style={styles.copy}><Copy tone="overline">{category?categoryPath(category,categories):listing.categoryId} · {listing.city}</Copy>
          <Copy tone="title" style={styles.tileTitle}>{listing.title}</Copy><Copy tone="quiet">{listing.vendorName} · {dateLabel(listing.createdAt)}</Copy></View>
          <Badge status={listing.status}>{listing.status==='pending'?'Under review':undefined}</Badge></View>
        <Copy>{listing.description}</Copy>
        {listing.serviceType&&<Copy tone="quiet">{'Service type: '+serviceLabels[listing.serviceType]}</Copy>}
        {!!listing.functionIds?.length&&<Copy tone="quiet">{'Wedding functions: '+listing.functionIds.map(id=>functionLabels[id]).join(', ')}</Copy>}
        <Copy style={styles.price}>{formatPrice(listing.pricePaise)} · fixed listed price</Copy>
        <Action compact label={(expanded===listing.id?'Hide gallery for ':'View gallery for ')+listing.title} tone="outline" onPress={()=>setExpanded(expanded===listing.id?null:listing.id)}/>
        {expanded===listing.id&&<Gallery photos={listing.photos}/>}
      </Card>;
    })}</View>
  </View></Reveal>;
}
const styles=StyleSheet.create({
  stack:{gap:spacing.md},toolbar:{paddingBottom:16,borderBottomWidth:1,borderColor:color.border},editor:{width:'100%',maxWidth:760,alignSelf:'center'},
  columns:{flexDirection:'row',flexWrap:'wrap',alignItems:'flex-start'},tile:{width:'48.9%'},tileTitle:{fontSize:23,lineHeight:28},
  header:{flexDirection:'row',justifyContent:'space-between',gap:spacing.md,alignItems:'center',flexWrap:'wrap'},
  copy:{flexShrink:1,gap:spacing.xs},actions:{flexDirection:'row',flexWrap:'wrap',gap:spacing.sm},
  price:{fontSize:16,color:color.burgundy,fontWeight:'800'},
  cover:{width:'100%',height:168,borderRadius:13,backgroundColor:color.rose},
});

