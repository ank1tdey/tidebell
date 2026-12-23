// Who everybody is: which sculpt they use, their colours, eyes and size.
//               skin       hair       A          B          trim       check      jute       gold       white      dark
const P = (sk, ha, a, b, tr, ch = '#B24A3C', wh = '#E9E1D0') => [sk, ha, a, b, tr, ch, '#A98A5E', '#E0A848', wh, '#241A18'];
export const WHO = {
  moyna: { m: 'moyna', name: 'Moyna', pal: P('#95664A', '#2A1F20', '#D8982F', '#3F7F5E', '#B24A3C') },
  thakuma: { m: 'thakuma', name: 'Thakuma', pal: P('#8E6549', '#C9C6C2', '#ECE6DA', '#D9D2C4', '#4D5C7A'), eyes: [0.86, 0.80, 0.92, 0.35], lid: 0.82, brow: 0.7, k: 0.98 },
  mashi: { m: 'mashi', name: 'Sandhya Mashi', pal: P('#8A5A3E', '#241B22', '#2F7079', '#C98B4A', '#D9B25A'), eyes: [0.95, 0.88, 0.95, 0.8], lid: 0.86, iris: '#3A4A58' },
  rahima: { m: 'cook', name: 'Rahima', pal: P('#7F5238', '#231A1C', '#B4504A', '#E0B04E', '#3F6F5C'), eyes: [0.95, 0.92, 0.95, 0.9] },
  woman1: { m: 'woman', name: 'Shefali', pal: P('#9A6A4A', '#2A1F20', '#7C6A9C', '#3F6F8C', '#D9A24C'), eyes: [0.95, 0.90, 0.95, 0.9] }, woman2: { m: 'woman', name: 'Parul', pal: P('#80543A', '#2A1F20', '#C9783F', '#5E7F4C', '#7C2E32'), eyes: [0.92, 0.90, 0.95, 0.9], k: 0.97 },
  jamini: { m: 'woman', name: 'Jamini', pal: P('#85583C', '#5E5654', '#4F6F8C', '#C9BFA8', '#E9E1D0'), eyes: [0.90, 0.82, 0.92, 0.45], brow: 0.9, k: 0.99 }, kamini: { m: 'cook', name: 'Kamini', pal: P('#85583C', '#5E5654', '#A8604C', '#C9BFA8', '#E9E1D0'), eyes: [0.90, 0.82, 0.92, 0.45], brow: 0.9, k: 0.97 },
  nobin: { m: 'fisher', name: 'Nobin', pal: P('#74492F', '#3A3230', '#8C9A72', '#D9CDB4', '#C9A23E', '#3F6F8C'), eyes: [0.86, 0.80, 0.92, 0.4], brow: 1.3 }, jolil: { m: 'fisher', name: 'Jolil', pal: P('#80543A', '#241B1C', '#8C9A72', '#D9CDB4', '#C9A23E', '#4F7F5C'), eyes: [0.88, 0.85, 0.92, 0.8], brow: 1.2, k: 1.03 },
  master: { m: 'oldman', name: 'Master Moshai', pal: P('#8A6046', '#D6D2CC', '#8C6A4C', '#E9E1D0', '#8C6A4C'), eyes: [0.82, 0.76, 0.90, 0.35], lid: 0.85, brow: 1.4 }, kanai: { m: 'honey', name: 'Kanai', pal: P('#6F452C', '#241B1C', '#5E7F4C', '#C9A05A', '#C9604A'), eyes: [0.90, 0.88, 0.95, 0.6], brow: 1.4, k: 1.02 },
  bishu: { m: 'kiteman', name: 'Bishu', pal: P('#7C5036', '#8C8480', '#B4504A', '#D9A24C', '#3F6F8C'), eyes: [0.92, 0.90, 0.95, 0.4], brow: 1.5, k: 1.02 },
  poltu: { m: 'boy', name: 'Poltu', pal: P('#80543A', '#241B1C', '#4F6F8C', '#D9B25A', '#B24A3C') }, tuni: { m: 'girl', name: 'Tuni', pal: P('#95664A', '#2A1F20', '#C9727E', '#E9E1D0', '#4C7F62') }, khoka: { m: 'boy', name: 'Khoka', pal: P('#8A5A3E', '#241B1C', '#B4504A', '#9FB8A0', '#D9B25A'), k: 0.88 },
  ogre: { m: 'ogre', name: 'Rakkhosh', pal: P('#6E8264', '#7A2E22', '#8C3A2C', '#C9A23E', '#D9B25A', '#B24A3C', '#E6DEC8'), eyes: [0.98, 0.80, 0.62, 0.5], iris: '#F0B030', brow: 2.2, k: 3.3 },
  mechho: { m: 'mechho', name: 'Mechho Bhoot', pal: P('#6FA39A', '#24454A', '#5F938C', '#38686A', '#C9D8C0'), eyes: [1.18, 1.18, 0.50, 0.2], iris: '#F2D24A', brow: 0.0, k: 0.92, ghost: 1 },
};
