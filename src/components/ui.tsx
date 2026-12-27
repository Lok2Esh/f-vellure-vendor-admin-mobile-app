import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { KeyboardTypeOptions, StyleProp, TextStyle, ViewStyle } from 'react-native';
import type { ChoiceOption, Status } from '../models';
import { labelStatus } from '../models';
import { color, spacing, text } from '../theme';

type ActionTone = 'primary' | 'outline' | 'quiet';
interface ActionProps { label: string; onPress: () => void; tone?: ActionTone; disabled?: boolean; testID?: string; compact?: boolean }
export function Action({label,onPress,tone='primary',disabled,testID,compact}: ActionProps) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{disabled}}
    testID={testID} disabled={disabled} onPress={onPress} style={({pressed})=>[style.action, compact && style.compact, style[tone], pressed && style.pressed, disabled && style.disabled]}>
    <Text style={[style.actionText, tone !== 'primary' && style.secondaryText]}>{label}</Text>
  </Pressable>;
}
export function Card({children, style: extra}: React.PropsWithChildren<{style?: StyleProp<ViewStyle>}>) {
  return <View style={[style.card,extra]}>{children}</View>;
}
export function Copy({children, tone='normal', style: extra}: React.PropsWithChildren<{tone?:'normal'|'quiet'|'overline'|'title'|'headline';style?:StyleProp<TextStyle>}>) {
  return <Text style={[style.copy, (tone==='quiet'?style.quietText:style[tone]),extra]}>{children}</Text>;
}
interface FieldProps { label:string; value:string; onChange:(value:string)=>void; placeholder?:string; multiline?:boolean; keyboardType?:KeyboardTypeOptions; maxLength?:number; disabled?:boolean; secure?:boolean; autoCapitalize?:'none'|'sentences'; onSubmit?:()=>void }
export function Field({label,value,onChange,placeholder,multiline,keyboardType,maxLength,disabled,onSubmit,secure,autoCapitalize}: FieldProps) {
  const [focused,setFocused] = useState(false);
  return <View style={style.fieldWrap}><Copy style={style.fieldLabel}>{label}</Copy>
    <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={color.quiet}
      multiline={multiline} editable={!disabled} keyboardType={keyboardType} maxLength={maxLength} secureTextEntry={secure} autoCapitalize={autoCapitalize} autoCorrect={autoCapitalize==="none"?false:undefined}
      onSubmitEditing={onSubmit} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)}
      style={[style.input, focused && style.focused, multiline && style.multiline]} />
  </View>;
}
export function ChoicePicker({label,options,value,onChange,placeholder="Choose a category",disabled}: {label:string;options:ChoiceOption[];value:string;onChange:(id:string)=>void;placeholder?:string;disabled?:boolean}) {
  const [expanded,setExpanded] = useState(false);
  const selected = options.find(option => option.id===value);
  return <View style={style.fieldWrap}>
    <Copy style={style.fieldLabel}>{label}</Copy>
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{expanded,disabled}} disabled={disabled}
      onPress={()=>setExpanded(!expanded)} style={[style.input,style.picker]}>
      <Copy tone={selected?'normal':'quiet'}>{selected?.label ?? placeholder}</Copy>
      <Copy tone="quiet">{expanded ? '−' : '+'}</Copy>
    </Pressable>
    {expanded && <View style={style.choices}>{options.map(option => <Pressable key={option.id}
      accessibilityRole="button" accessibilityLabel={option.label} accessibilityState={{selected:value===option.id}}
      disabled={disabled} onPress={()=>{onChange(option.id);setExpanded(false)}} style={[style.choice, value===option.id && style.selected]}>
      <Copy>{option.label}</Copy>{option.detail && <Copy tone="quiet">{option.detail}</Copy>}
    </Pressable>)}</View>}
  </View>;
}
export function ChoiceChips<T extends string>({label,options,values,onChange,disabled}: {label:string;options:ReadonlyArray<{id:T;label:string}>;values:readonly T[];onChange:(next:T[])=>void;disabled?:boolean}) {
  return <View style={style.fieldWrap}>
    <Copy style={style.fieldLabel}>{label}</Copy>
    <View style={style.chipGroup}>{options.map(({id,label:caption})=>{
      const checked=values.includes(id);
      return <Pressable key={id} accessibilityRole="checkbox" accessibilityLabel={caption} accessibilityState={{checked,disabled}} aria-checked={checked} disabled={disabled}
        style={[style.chip,checked&&style.selected,disabled&&style.disabled]}
        onPress={()=>onChange(checked ? values.filter(value=>value!==id) : [...values,id])}>
        <Copy>{checked?'✓  ':''}{caption}</Copy>
      </Pressable>;
    })}</View>
  </View>;
}
export function Badge({status, children}: React.PropsWithChildren<{status:Status|'local'}>) {
  const positive = status==='approved' || status==='accepted' || status==='booked';
  const negative = status==='rejected' || status==='declined';
  return <View style={[style.badge, positive && style.positive, negative && style.negative]}><Text
    style={[style.badgeText,positive && style.positiveText,negative && style.negativeText]}>
    {children ?? (status==='local' ? 'Local test' : labelStatus(status))}
  </Text></View>;
}
export function Notice({message,failed}: {message:string;failed?:boolean}) {
  return <View accessibilityRole={failed?'alert':undefined} accessibilityLiveRegion="polite"
    style={[style.notice,failed && style.negative]}><Copy style={failed ? style.negativeText : undefined}>{message}</Copy></View>;
}
export function Reveal({children}: React.PropsWithChildren) {
  const opacity = useRef(new Animated.Value(1)).current;
  const offset = useRef(new Animated.Value(0)).current;
  useEffect(()=>{
    let active=true; let animation: Animated.CompositeAnimation | undefined;
    const remove = AccessibilityInfo.addEventListener?.('reduceMotionChanged', enabled=>{
      if(enabled){animation?.stop();opacity.setValue(1);offset.setValue(0);}
    });
    void (async()=>{
      const quiet = Platform.OS==='web' ? globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches :
        await AccessibilityInfo.isReduceMotionEnabled?.().catch(()=>true);
      if (!active || quiet) return;
      opacity.setValue(.46); offset.setValue(7);
      animation=Animated.parallel([Animated.timing(opacity,{toValue:1,duration:180,useNativeDriver:Platform.OS!=='web'}),
        Animated.timing(offset,{toValue:0,duration:180,useNativeDriver:Platform.OS!=='web'})]);
      animation.start();
    })();
    return ()=>{active=false;animation?.stop(); remove?.remove();};
  },[offset,opacity]);
  return <Animated.View style={{opacity,transform:[{translateY:offset}]}}>{children}</Animated.View>;
}
const style = StyleSheet.create({
  action:{minHeight:44,borderRadius:11,paddingHorizontal:17,paddingVertical:9,alignItems:'center',justifyContent:'center',borderWidth:1},
  compact:{minHeight:40,paddingHorizontal:12,paddingVertical:6},
  primary:{backgroundColor:color.burgundy,borderColor:color.burgundy},
  outline:{backgroundColor:color.card,borderColor:color.burgundy},
  quiet:{backgroundColor:color.paper,borderColor:color.border},
  pressed:{opacity:.76},disabled:{opacity:.5},
  actionText:{fontFamily:text.body,fontSize:14,lineHeight:20,fontWeight:'700',color:color.white},
  secondaryText:{color:color.burgundy},
  card:{backgroundColor:color.card,borderRadius:16,borderWidth:1,borderColor:color.border,padding:18,gap:12},
  copy:{fontFamily:text.body,fontSize:14,lineHeight:21,color:color.ink},
  normal:{},quietText:{color:color.quiet},
  overline:{fontSize:11,letterSpacing:2,fontWeight:'800',color:color.gold,lineHeight:17},
  title:{fontFamily:text.serif,fontSize:26,lineHeight:31,color:color.plum,fontWeight:'600'},
  headline:{fontFamily:text.serif,fontSize:40,lineHeight:46,color:color.plum,fontWeight:'600'},
  fieldWrap:{gap:spacing.xs},
  fieldLabel:{fontWeight:'700'},
  input:{borderWidth:1,borderColor:color.border,backgroundColor:color.white,borderRadius:12,minHeight:47,paddingHorizontal:14,paddingVertical:11,fontSize:16,fontFamily:text.body,color:color.ink},
  focused:{borderColor:color.burgundy},
  multiline:{minHeight:86,textAlignVertical:'top'},
  picker:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:spacing.sm},
  choices:{borderWidth:1,borderColor:color.border,borderRadius:12,overflow:'hidden'},
  choice:{padding:12,minHeight:44,justifyContent:'center',borderBottomWidth:1,borderBottomColor:color.border},
  chipGroup:{flexDirection:'row',flexWrap:'wrap',gap:spacing.sm},
  chip:{minHeight:44,justifyContent:'center',paddingHorizontal:14,borderRadius:22,borderWidth:1,borderColor:color.border},
  selected:{backgroundColor:color.rose},
  badge:{alignSelf:'flex-start',backgroundColor:color.goldWash,paddingHorizontal:10,paddingVertical:5,borderRadius:20},
  badgeText:{fontSize:12,color:color.gold,fontWeight:'800',fontFamily:text.body},
  positive:{backgroundColor:color.greenWash},positiveText:{color:color.green},
  negative:{backgroundColor:color.redWash},negativeText:{color:color.red},
  notice:{backgroundColor:color.goldWash,borderRadius:12,padding:12},
});

