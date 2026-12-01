// ============================================================
//  COLORES INSTITUCIONALES — The Victoria School
//  (tomados de thevictoriaschool.edu.co). Cambia solo este archivo.
// ============================================================
export const BRAND = {
  primary: '#233E6C',   // azul marino institucional
  secondary: '#1461B9', // azul
  accent: '#CB211A',    // rojo institucional (detalles y alertas)
  dark: '#13213A',      // menú lateral del panel
  // Logo: puedes descargarlo y guardarlo como public/logo.png, y luego poner '/logo.png'
  logo: 'https://thevictoriaschool.edu.co/static/pix/logo-horizontal.a36e643498d0.png',
};

export type Theme = { from: string; to: string; accent: string; stripe: string };

/** Fondo y color de botones de cada encuesta */
/** Fondo (from), color de botones (accent) y franja superior (stripe) de cada encuesta */
/** Fondo (from), color de botones (accent) y franja superior (stripe) de cada encuesta.
 *  Solo colores institucionales: azul marino, azul y rojo. */
export const THEMES: Record<'inicio' | 'preescolar' | 'primaria' | 'bachillerato', Theme> = {
  inicio:       { from: '#F6F8FB', to: '#F6F8FB', accent: BRAND.primary,   stripe: BRAND.accent },
  preescolar:   { from: '#F6F8FB', to: '#F6F8FB', accent: BRAND.primary,   stripe: BRAND.primary },
  primaria:     { from: '#F6F8FB', to: '#F6F8FB', accent: BRAND.secondary, stripe: BRAND.secondary },
  bachillerato: { from: '#F6F8FB', to: '#F6F8FB', accent: BRAND.primary,   stripe: BRAND.accent },
};

const hex = (h: string) => h.replace('#', '').match(/.{2}/g)!.map((x) => parseInt(x, 16));
const toHex = (c: number[]) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
/** Mezcla un color con blanco (t = 0 → color, t = 1 → blanco) */
export const tint = (h: string, t: number) => toHex(hex(h).map((v) => v + (255 - v) * t));
