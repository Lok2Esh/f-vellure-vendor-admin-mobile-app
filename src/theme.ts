import { Platform } from 'react-native';
export const color = {
  paper: '#FBF7F2', card: '#FFFCF9', white: '#FFFFFF', burgundy: '#5B263E', ink: '#311826',
  plum: '#52213C', quiet: '#6F5661', border: '#E8DCCE', gold: '#916124',
  goldWash: '#F5E8D3', rose: '#F5E4E9', green: '#385943', greenWash: '#E5F0E5',
  red: '#8B2638', redWash: '#FAE6E9', veil: '#30172570',
} as const;
export const text = { serif: Platform.OS === 'ios' ? 'Georgia' : Platform.OS === 'web' ? 'Georgia, serif' : 'serif', body: Platform.OS === 'web' ? 'Segoe UI, system-ui, sans-serif' : undefined };
export const spacing = { xs: 6, sm: 10, md: 16, lg: 24, xl: 36 } as const;

