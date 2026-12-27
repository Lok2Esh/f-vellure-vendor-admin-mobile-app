import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { vendorApi } from './api';
import type { Category, Listing, Section, ServiceRequest } from './models';
import { describeError } from './models';
import { Action, Badge, Copy, Notice } from './components/ui';
import { ListingsScreen } from './features/Listings';
import { AuthScreen } from './features/Auth';
import type { Entry } from './features/Auth';
import { InboxScreen } from './features/Inbox';
import { color, spacing } from './theme';

export default function App(){
  const wide = useWindowDimensions().width >= 800;
  const scrollRef=useRef<ScrollView>(null);
  const [section,setSection]=useState<Section>('listings');
  const [token,setToken]=useState('');
  const [vendorName,setVendorName]=useState('');
  const [listings,setListings]=useState<Listing[]>([]);
  const [library,setLibrary]=useState<string[]>([]);
  const [categories,setCategories]=useState<Category[]>([]);
  const [requests,setRequests]=useState<ServiceRequest[]>([]);
  const [error,setError]=useState('');
  const [feedError,setFeedError]=useState('');
  const [loading,setLoading]=useState(false);
  const generation=useRef(0);
  const requestGeneration=useRef(0);

  const enter=useCallback(async(intent:Entry)=>{
    const cycle=++generation.current;
    setLoading(true);setError('');
    try{
      const session=intent.kind==='demo' ? await vendorApi.demo() :
        intent.kind==='register' ? await vendorApi.register(intent.body) : await vendorApi.login(intent.body);
      const [categoriesResult, listingsResult, photosResult, requestResult]=await Promise.all([
        vendorApi.categories(),vendorApi.listings(session.token),vendorApi.library(session.token),vendorApi.requests(session.token)]);
      if(cycle===generation.current){
        setCategories(categoriesResult);setListings(listingsResult);setLibrary(photosResult);setRequests(requestResult);
        setVendorName(intent.kind==='demo' ? 'Legacy demo vendor' : (session.vendorName ?? 'Vendor'));
        setSection('listings');setToken(session.token);setFeedError('');
      }
    }catch(error:unknown){if(cycle===generation.current){setToken('');setError(describeError(error));}}
    finally{if(cycle===generation.current)setLoading(false);}
  },[]);
  useEffect(()=>()=>{generation.current++;requestGeneration.current++;},[]);
  function signOut(){
    generation.current++;requestGeneration.current++;
    setSection('listings');setToken('');setVendorName('');setListings([]);
    setLibrary([]);setCategories([]);setRequests([]);setError('');setFeedError('');setLoading(false);
  }

  const refreshInbox=useCallback(async()=>{
    if(!token)return;
    const cycle=++requestGeneration.current;
    try{const next=await vendorApi.requests(token);if(cycle===requestGeneration.current){setRequests(next);setFeedError('');}}
    catch(error:unknown){if(cycle===requestGeneration.current)setFeedError(describeError(error));}
  },[token]);
  useEffect(()=>{
    if(!token)return;
    const t=setInterval(()=>void refreshInbox(),3000);
    return ()=>{requestGeneration.current++;clearInterval(t);};
  },[token,refreshInbox]);

  const refreshListings=useCallback(async()=>{
    if(!token)return;
    const cycle=generation.current;
    try{const next=await vendorApi.listings(token);if(cycle===generation.current){setListings(next);setFeedError('');}}
    catch(error:unknown){if(cycle===generation.current)setFeedError(describeError(error));}
  },[token]);
  const pendingCount=requests.filter(item=>item.status==='pending').length;
  const approvedCount=listings.filter(item=>item.status==='approved').length;
  const reviewCount=listings.filter(item=>item.status==='pending').length;
  useEffect(()=>{scrollRef.current?.scrollTo({ y:0, animated:false });},[token,section]);
  function go(next:Section){setSection(next); if(next==='listings')void refreshListings(); else void refreshInbox();}
  return <View style={styles.canvas}><StatusBar style="dark"/>
    <View style={styles.top}><View style={styles.topInner}>
      <View style={styles.brand}><Copy tone="title" style={styles.brandName}>Vellure</Copy><View style={styles.brandLine}/>
        <Copy style={styles.brandTag}>Partner Studio</Copy></View>
      {token?<Action label="Sign out" tone="quiet" compact onPress={signOut}/>:<View><Badge status="local">Local preview</Badge></View>}
    </View></View>
    {!!token && <View style={styles.navigation}><View style={styles.navInner} accessibilityLabel="Vendor navigation">
      {([{id:'listings',name:'Listings'},{id:'inbox',name:'Requests'}] as const).map(tab=><Pressable key={tab.id}
        accessibilityRole="button" accessibilityLabel={tab.name} accessibilityState={{selected:section===tab.id}}
        style={({pressed})=>[styles.navItem,section===tab.id&&styles.navSelected,pressed&&styles.pressed]} onPress={()=>go(tab.id)}>
          <Copy style={section===tab.id?styles.navEmphasis:styles.navCopy}>{tab.name}</Copy>
          {tab.id==='inbox'&&pendingCount>0&&<View><Badge status="pending">{String(pendingCount)}</Badge></View>}
        </Pressable>)}
    </View></View>}
    <ScrollView ref={scrollRef} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.scroll,wide&&styles.scrollWide]}>
      <View style={[styles.bound,!token&&styles.authBound]}>
        {!token?<AuthScreen enter={enter} busy={loading} error={error} clearError={()=>setError('')}/>:
          <View style={styles.account}>
            <View style={styles.accountName}><Copy tone="overline">YOUR WORKSPACE</Copy><Copy tone="headline" style={styles.greeting}>{vendorName}</Copy></View>
            <View style={styles.metrics}>
              <View style={styles.metric}><Copy style={styles.metricNumber}>{approvedCount}</Copy><Copy tone="quiet">Live</Copy></View>
              <View style={styles.metric}><Copy style={styles.metricNumber}>{reviewCount}</Copy><Copy tone="quiet">In review</Copy></View>
              <View style={styles.metric}><Copy style={styles.metricNumber}>{pendingCount}</Copy><Copy tone="quiet">New requests</Copy></View>
            </View>
          </View>}
        {loading?<View style={styles.loading}><ActivityIndicator color={color.burgundy}/><Copy tone="quiet">Connecting to the local workspace.</Copy></View>:null}
        {!!feedError&&<Notice failed message={feedError}/>}
        {!!token && (section==='listings' ?
          <ListingsScreen token={token} categories={categories} listings={listings} library={library} onSaved={()=>void refreshListings()}/> :
          <InboxScreen token={token} requests={requests} onRefresh={()=>void refreshInbox()}/>)}
      </View>
    </ScrollView></View>;
}
const styles=StyleSheet.create({
  canvas:{flex:1,backgroundColor:color.paper},scroll:{flexGrow:1,paddingVertical:24,paddingHorizontal:18},
  scrollWide:{paddingVertical:34,paddingHorizontal:32},
  top:{backgroundColor:color.card,borderBottomWidth:1,borderBottomColor:color.border,paddingHorizontal:18},
  topInner:{width:'100%',maxWidth:1120,alignSelf:'center',minHeight:67,flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:12},
  brand:{flexDirection:'row',alignItems:'center',gap:9,flexShrink:1},
  brandName:{fontSize:27,lineHeight:34},brandLine:{height:22,width:1,backgroundColor:color.border},
  brandTag:{fontSize:12,color:color.quiet,fontWeight:'700',flexShrink:1},
  navigation:{backgroundColor:color.card,borderBottomWidth:1,borderBottomColor:color.border,paddingHorizontal:18},
  navInner:{width:'100%',maxWidth:1120,alignSelf:'center',flexDirection:'row',gap:24},
  navItem:{minHeight:47,borderBottomWidth:2,borderBottomColor:'transparent',flexDirection:'row',alignItems:'center',gap:6,paddingHorizontal:3},
  navSelected:{borderBottomColor:color.burgundy},navCopy:{color:color.quiet,fontWeight:'600'},
  navEmphasis:{color:color.burgundy,fontWeight:'800'},pressed:{opacity:.76},
  bound:{width:'100%',maxWidth:1120,alignSelf:'center',gap:spacing.lg},authBound:{maxWidth:940},
  account:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',alignItems:'center',columnGap:22,rowGap:13},
  accountName:{flexShrink:1,gap:4},greeting:{fontSize:32,lineHeight:37},
  metrics:{flexDirection:'row',alignItems:'center',borderWidth:1,borderColor:color.border,borderRadius:14,backgroundColor:color.card},
  metric:{paddingHorizontal:12,paddingVertical:8,alignItems:'center',minWidth:64},
  metricNumber:{fontWeight:'800',fontSize:16,color:color.burgundy},
  loading:{flexDirection:'row',alignItems:'center',gap:spacing.sm,paddingVertical:spacing.lg},
});
