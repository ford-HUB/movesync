import { Color } from 'three';

// three's color parser needs commas; theme tokens are CSS4 "hsl(h s% l%)".
export function themeColor(hsl: string) {
  const m = hsl.match(/hsl\(\s*([\d.]+)\s+([\d.]+)%\s+([\d.]+)%/);
  const c = new Color();
  return m ? c.setHSL(+m[1] / 360, +m[2] / 100, +m[3] / 100) : c.set(hsl);
}
