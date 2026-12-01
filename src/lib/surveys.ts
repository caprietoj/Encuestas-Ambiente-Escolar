// Definición de las 3 encuestas (tomadas del documento "Encuesta de Ambiente escolar").
import { THEMES, type Theme } from './brand';

// Para cambiar textos, cursos u opciones basta con editar este archivo.

export type Option = { value: number; label: string; labelEn?: string; stars?: number };

export type Question = {
  id: string;
  number: string;
  text: string;
  /** Texto en inglés para el audio */
  textEn?: string;
  type: 'scale' | 'text' | 'textarea' | 'multi' | 'names3';
  /** true = estar de acuerdo es algo negativo (se invierten las caritas y el % favorable) */
  negative?: boolean;
  /** Opciones para preguntas de selección múltiple */
  options?: Option[];
  /** Preguntas que aparecen solo si se elige alguno de estos valores */
  followUps?: { when: number[]; questions: Question[] };
  /** Valores que generan una alerta para Psicología (además de activar seguimientos) */
  alertOn?: number[];
  placeholder?: string;
};

export type Survey = {
  slug: 'preescolar' | 'primaria' | 'bachillerato';
  title: string;
  shortTitle: string;
  audience: string;
  intro: string[];
  /** Introducción en inglés para el audio */
  introEn?: string[];
  courseLabel: string;
  courses: string[];
  scale: Option[];
  /** Iconografía de las opciones: caritas (pre-escolar), estrellas (primaria) o solo texto (bachillerato) */
  icons: 'faces' | 'stars' | 'none';
  /** Botón grande para escuchar la pregunta (niños que aún no leen) */
  readAloud?: boolean;
  theme: Theme;
  questions: Question[];
};

const CIERTO: Option[] = [
  { value: 4, label: 'Totalmente cierto', labelEn: 'Totally true', stars: 4 },
  { value: 3, label: 'Cierto', labelEn: 'True', stars: 3 },
  { value: 2, label: 'Poco cierto', labelEn: 'Slightly true', stars: 2 },
  { value: 1, label: 'Nada cierto', labelEn: 'Not true at all', stars: 1 },
];

const ACUERDO: Option[] = [
  { value: 4, label: 'Totalmente de acuerdo' },
  { value: 3, label: 'De acuerdo' },
  { value: 2, label: 'En desacuerdo' },
  { value: 1, label: 'Totalmente en desacuerdo' },
];

const CARITAS: Option[] = [
  { value: 3, label: 'Siempre', labelEn: 'Always' },
  { value: 2, label: 'A veces', labelEn: 'Sometimes' },
  { value: 1, label: 'Nunca', labelEn: 'Never' },
];

const INTRO = [
  'Querido estudiante, tu opinión es muy importante para nosotros.',
  'Te invitamos a contestar estas preguntas de la manera más sincera y honesta posible. Recuerda que todo lo que respondas es confidencial.',
  'Por favor no dejes ninguna pregunta sin responder.',
];

export const SURVEYS: Survey[] = [
  {
    slug: 'preescolar',
    title: 'Encuesta de Ambiente Escolar · Pre-escolar',
    shortTitle: 'Pre-escolar',
    audience: 'Early Years y Transición',
    intro: [
      '¡Hola! Queremos saber cómo te sientes en el colegio.',
      'Escucha cada pregunta y toca la carita que muestra cómo te sientes.',
    ],
    introEn: [
      'Hello! We want to know how you feel at school.',
      'Listen to each question and tap the face that shows how you feel.',
    ],
    courseLabel: 'Curso',
    courses: ['Early Years', 'Transición'],
    scale: CARITAS,
    icons: 'faces',
    readAloud: true,
    theme: THEMES.preescolar,
    questions: [
      { id: 'p1', number: '1', type: 'scale', text: 'Tengo amigos con los que comparto en las clases y descansos', textEn: 'I have friends I share with in class and during breaks.' },
      {
        id: 'p2', number: '2', type: 'scale', text: 'Mis compañeros son amables conmigo', textEn: 'My classmates are kind to me.',
        followUps: { when: [2, 1], questions: [{ id: 'p2_1', number: '2.1', type: 'textarea', text: '¿Quién no es amable conmigo?', textEn: 'Who is not kind to me?' }] },
      },
      {
        id: 'p3', number: '3', type: 'scale', text: 'Siento que los adultos del colegio me tratan con respeto', textEn: 'I feel that the adults at school treat me with respect.',
        followUps: { when: [2, 1], questions: [{ id: 'p3_1', number: '3.1', type: 'text', text: 'Escribe el nombre del adulto del colegio que no te trata con respeto', textEn: 'Write the name of the adult at school who does not treat you with respect.' }] },
      },
      { id: 'p4', number: '4', type: 'text', text: 'Mis adultos de confianza dentro del colegio con quienes puedo hablar cuando lo necesito son', textEn: 'My trusted adults at school, whom I can talk to when I need to, are:' },
      { id: 'p5', number: '5', type: 'scale', text: 'Me siento seguro y protegido en el colegio', textEn: 'I feel safe and protected at school.', alertOn: [2, 1] },
    ],
  },
  {
    slug: 'primaria',
    title: 'Encuesta de Ambiente Escolar · Primaria',
    shortTitle: 'Primaria',
    audience: 'Cursos 1A a 4B',
    intro: [
      ...INTRO,
      'A continuación encontrarás una serie de frases. Selecciona qué tan ciertas crees que son. Recuerda que no hay respuestas correctas ni incorrectas.',
    ],
    introEn: [
      'Dear student, your opinion is very important to us.',
      'We invite you to answer these questions as sincerely and honestly as possible. Remember that everything you answer is confidential.',
      'Please do not leave any question unanswered.',
      'Next, you will find a series of statements. Choose how true you think they are. Remember, there are no right or wrong answers.',
    ],
    courseLabel: 'Curso',
    courses: ['1A', '2A', '3A', '4A', '4B'],
    scale: CIERTO,
    icons: 'stars',
    readAloud: true,
    theme: THEMES.primaria,
    questions: [
      { id: 'q1', number: '1', type: 'scale', text: 'Tengo un grupo de amigos y me siento parte de él.', textEn: 'I have a group of friends and I feel I belong to it.' },
      {
        id: 'q2', number: '2', type: 'scale', text: 'Me siento respetado por mis compañeros', textEn: 'I feel respected by my classmates.',
        followUps: {
          when: [2, 1],
          questions: [
            { id: 'q2_1', number: '2.1', type: 'text', text: 'Escribe el nombre de tu(s) compañero(s) que no te han respetado', textEn: 'Write the name of the classmate or classmates who have not respected you.' },
            { id: 'q2_2', number: '2.2', type: 'textarea', text: 'Describe de qué manera te has sentido irrespetado', textEn: 'Describe how you have felt disrespected.' },
          ],
        },
      },
      {
        id: 'q3', number: '3', type: 'scale', negative: true, text: 'He visto compañeros que pasan el descanso solos', textEn: 'I have seen classmates who spend break time alone.',
        followUps: {
          when: [4, 3],
          questions: [
            { id: 'q3_1', number: '3.1', type: 'text', text: '¿Quiénes pasan el descanso solos?', textEn: 'Who spends break time alone?' },
            { id: 'q3_2', number: '3.2', type: 'textarea', text: '¿Por qué están solos?', textEn: 'Why are they alone?' },
          ],
        },
      },
      { id: 'q4', number: '4', type: 'scale', text: 'Siento que mi curso sabe solucionar los conflictos que se presentan', textEn: 'I feel that my class knows how to solve the conflicts that come up.' },
      {
        id: 'q5', number: '5', type: 'scale', text: 'Siento que los adultos del colegio me tratan con respeto', textEn: 'I feel that the adults at school treat me with respect.',
        followUps: { when: [2, 1], questions: [{ id: 'q5_1', number: '5.1', type: 'text', text: 'Escribe el nombre del adulto del colegio que no te trata con respeto', textEn: 'Write the name of the adult at school who does not treat you with respect.' }] },
      },
      { id: 'q6', number: '6', type: 'text', text: 'Mis adultos de confianza dentro del colegio con quienes puedo hablar cuando lo necesito son', textEn: 'My trusted adults at school, whom I can talk to when I need to, are:' },
      { id: 'q7', number: '7', type: 'scale', text: 'Me siento seguro y protegido en el colegio', textEn: 'I feel safe and protected at school.', alertOn: [2, 1] },
    ],
  },
  {
    slug: 'bachillerato',
    title: 'Encuesta de Ambiente Escolar · Bachillerato',
    shortTitle: 'Bachillerato',
    audience: 'Grados 5 a 11',
    intro: INTRO.map((t) => t.replace('ninguna pregunta', 'ningún ítem')),
    courseLabel: 'Grado',
    courses: ['5', '6', '7A', '7B', '8A', '8B', '9A', '9B', '10A', '10B', '11A', '11B'],
    scale: ACUERDO,
    icons: 'none',
    theme: THEMES.bachillerato,
    questions: [
      { id: 'b1', number: '1', type: 'scale', text: 'Tengo un grupo de amigos y me siento parte de él.' },
      {
        id: 'b2', number: '2', type: 'scale', negative: true, text: 'Me siento irrespetado por la forma en que uno o más compañeros se dirigen a mí.',
        followUps: { when: [4, 3], questions: [{ id: 'b2_1', number: '2.1', type: 'textarea', text: 'Escribe el nombre del compañero o los compañeros que te han irrespetado.' }] },
      },
      {
        id: 'b3', number: '3', type: 'scale', text: 'Me siento tranquil@ cuando debo trabajar colaborativamente con mis compañeros de clase.',
        followUps: { when: [2, 1], questions: [{ id: 'b3_1', number: '3.1', type: 'textarea', text: '¿Por qué no te sientes tranquil@ cuando debes trabajar colaborativamente con tus compañeros de clase?' }] },
      },
      {
        id: 'b4', number: '4', type: 'scale', negative: true, text: 'Conozco compañeros que motivan o promueven la exclusión.',
        followUps: { when: [4, 3], questions: [{ id: 'b4_1', number: '4.1', type: 'textarea', text: 'Escribe el nombre del compañero o los compañeros que promueven la exclusión.' }] },
      },
      { id: 'b5', number: '5', type: 'scale', text: 'Siento que el grupo en general resuelve los conflictos de forma asertiva.' },
      { id: 'b6', number: '6', type: 'textarea', text: 'Las fortalezas de la promoción son:' },
      { id: 'b7', number: '7', type: 'textarea', text: 'Los puntos de mejora de la promoción son:' },
      { id: 'b8', number: '8', type: 'scale', text: 'Me siento seguro y protegido en el colegio.', alertOn: [2, 1] },
      {
        id: 'b9', number: '9', type: 'scale', text: 'Siento que los adultos del colegio me tratan con respeto.',
        followUps: { when: [2, 1], questions: [{ id: 'b9_1', number: '9.1', type: 'textarea', text: 'Escribe el nombre del adulto que te ha irrespetado.' }] },
      },
      { id: 'b10', number: '10', type: 'names3', text: 'Mis adultos de confianza dentro del colegio, a los que puedo acudir en caso de tener una situación difícil son: (máximo 3)' },
      {
        id: 'b11', number: '11', type: 'scale', negative: true, text: 'Estoy pensando cambiarme de colegio.',
        followUps: {
          when: [4, 3],
          questions: [{
            id: 'b11_1', number: '11.1', type: 'multi',
            text: 'Las razones por las cuales he pensado cambiarme de colegio son (puedes marcar más de una):',
            options: [
              { value: 1, label: 'Sociales' },
              { value: 2, label: 'Familiares' },
              { value: 3, label: 'Académicos' },
              { value: 4, label: 'Administrativos (transporte - alimentación)' },
              { value: 5, label: 'Instalaciones' },
            ],
          }],
        },
      },
    ],
  },
];

export const getSurvey = (slug: string) => SURVEYS.find((s) => s.slug === slug);

/** Recorre todas las preguntas (incluidas las de seguimiento) en orden */
export function flatQuestions(s: Survey): Question[] {
  const out: Question[] = [];
  const walk = (qs: Question[]) => qs.forEach((q) => { out.push(q); if (q.followUps) walk(q.followUps.questions); });
  walk(s.questions);
  return out;
}

/** Nivel de ánimo (1 = mal … n = bien) de un valor de la escala */
export function mood(s: Survey, q: Question, value: number) {
  const n = s.scale.length;
  return q.negative ? n + 1 - value : value;
}

/** ¿El valor es favorable? (mitad superior de la escala de ánimo) */
export function isFavorable(s: Survey, q: Question, value: number) {
  return mood(s, q, value) > Math.ceil(s.scale.length / 2);
}

export function labelFor(s: Survey, q: Question, value: number) {
  const opts = q.type === 'multi' ? q.options! : s.scale;
  return opts.find((o) => o.value === value)?.label ?? String(value);
}
