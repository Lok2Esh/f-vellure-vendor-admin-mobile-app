import React from 'react';
import { Image, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Action, Copy } from './ui';
import { photoUri } from '../api';
import { color, spacing } from '../theme';
export function Gallery({photos, library, onChange, onUpload, busy}: {
  photos:string[];library?:string[];onChange?:(photos:string[])=>void;onUpload?:(files:string[])=>void;busy?:boolean;
}) {
  function upload() {
    if (Platform.OS!=='web' || typeof document==='undefined') return;
    const node=document.createElement('input');
    node.type='file';node.multiple=true;node.accept='image/jpeg,image/png';
    node.onchange=()=>{
      const files=Array.from(node.files ?? []).filter(file=> file.size<=2_000_000 && ['image/jpeg','image/png'].includes(file.type)).slice(0,5);
      void Promise.all(files.map(file=>new Promise<string>(resolve=>{
        const reader=new FileReader();
        reader.onload=()=>resolve(typeof reader.result==='string'?reader.result:'');
        reader.onerror=()=>resolve('');
        reader.readAsDataURL(file);
      }))).then(results=>onUpload?.(results.filter(Boolean)));
    };
    node.click();
  }
  return <View style={styles.area}>
    <View style={styles.grid}>{photos.map((url,index)=><View key={url} style={styles.tile}>
      <Image accessibilityLabel={'Photo '+(index+1)} source={{uri:photoUri(url)}} resizeMode="cover" style={styles.image}/>
      {(onChange && <Pressable accessibilityRole="button" accessibilityLabel={'Remove photo '+(index+1)}
        disabled={busy} style={styles.remove} onPress={()=>onChange(photos.filter(entry=>entry!==url))}><Copy style={styles.removeText}>×</Copy></Pressable>) || (index===0&&!onChange && <View style={styles.cover}><Copy style={styles.coverText}>Cover</Copy></View>)}
    </View>)}</View>
    {onChange && <>
      <Copy tone="quiet">{photos.length} selected · At least 5 distinct photos required.</Copy>
      {library && library.length>=5 && <Action label="Add five sample photos" tone="outline" disabled={busy}
        onPress={()=>onChange([...new Set([...photos,...library.slice(0,5)])].slice(0,10))}/>}
      {onUpload && Platform.OS==='web' && <Action label="Upload JPEG or PNG" tone="quiet" disabled={busy} onPress={upload}/>}
      {library && library.length>0 && <Copy tone="overline">Available local photos</Copy>}
      {library && library.length>0 && <View style={styles.grid}>{library.map((url,index)=><Pressable
        key={url} accessibilityRole="button" accessibilityLabel={'Select library photo '+(index+1)} accessibilityState={{selected:photos.includes(url)}}
        disabled={busy} style={[styles.tile, photos.includes(url) && styles.selected]} onPress={()=>onChange(photos.includes(url)?photos.filter(entry=>entry!==url):[...photos,url].slice(0,10))}>
        <Image source={{uri:photoUri(url)}} resizeMode="cover" style={styles.image}/></Pressable>)}</View>}
    </>}
  </View>;
}
const styles=StyleSheet.create({
  area:{gap:spacing.sm},grid:{flexDirection:'row',flexWrap:'wrap',gap:spacing.sm},
  tile:{width:85,height:78,borderRadius:11,backgroundColor:color.rose,overflow:'hidden',borderWidth:1,borderColor:color.border},
  image:{width:'100%',height:'100%'},selected:{borderColor:color.burgundy,borderWidth:3},
  remove:{position:'absolute',right:1,top:1,backgroundColor:color.card,borderRadius:16,width:34,height:34,alignItems:'center',justifyContent:'center'},
  removeText:{fontSize:22,lineHeight:25,color:color.burgundy},
  cover:{position:'absolute',bottom:4,left:4,backgroundColor:color.burgundy,paddingHorizontal:5,borderRadius:5},
  coverText:{fontSize:9,lineHeight:15,color:color.white},
});

