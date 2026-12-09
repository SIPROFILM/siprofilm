/* Cuestionario "Punto de partida": lo que dirección y guion contestan al arrancar.
   Viene de la maqueta aprobada (español e inglés).
   t: text | area | number | one (una opción) | many (varias opciones)
   La clave (id) es la que se guarda en la tabla proyecto_respuestas: no cambiarla. */

const SI_NO = [['Sí', 'Yes'], ['No', 'No']]

export const SECCIONES = [
  { es: 'La película', en: 'The film', f: [
    { id: 'titulo',   t: 'text',   es: 'Título de trabajo', en: 'Working title' },
    { id: 'genero',   t: 'one',    es: '¿Ficción o documental?', en: 'Fiction or documentary?', o: [['Ficción', 'Fiction'], ['Documental', 'Documentary'], ['Híbrido', 'Hybrid']] },
    { id: 'duracion', t: 'number', es: 'Duración estimada, en minutos', en: 'Estimated running time, in minutes', hes: 'FOCINE considera largometraje a partir de 61 minutos.', hen: 'FOCINE counts a feature as 61 minutes or more.' },
    { id: 'logline',  t: 'area',   es: 'Logline', en: 'Logline', hes: 'Una o dos frases.', hen: 'One or two sentences.' },
    { id: 'sinopsis', t: 'area',   es: 'Sinopsis corta', en: 'Short synopsis', hes: 'Un párrafo.', hen: 'One paragraph.' },
    { id: 'porque',   t: 'area',   es: '¿Por qué esta película y por qué ahora?', en: 'Why this film, and why now?', hes: 'Con tus palabras. Es la base de la propuesta de dirección.', hen: 'In your own words. This becomes the base of the director’s statement.' },
  ] },
  { es: 'Dirección', en: 'Direction', f: [
    { id: 'dir',     t: 'text', es: 'Nombre completo de quien dirige', en: 'Director’s full name', hes: 'Si son dos personas, anota ambas.', hen: 'If two people direct, write both.' },
    { id: 'codir',   t: 'one',  es: '¿Es una codirección?', en: 'Is it a co-direction?', o: SI_NO },
    { id: 'previos', t: 'area', es: 'Largometrajes anteriores como directora o director', en: 'Previous feature films as director', hes: 'Título, año y duración en minutos de cada uno. Si es tu primera película, escribe "ninguno".', hen: 'Title, year and running time in minutes for each. If this is your first film, write "none".' },
    { id: 'ciudad',  t: 'text', es: 'Ciudad y país donde vives', en: 'City and country where you live' },
    { id: 'nacion',  t: 'text', es: 'Nacionalidad o residencia en México', en: 'Nationality, or residency status in Mexico', hes: 'Por ejemplo: mexicana, o francesa con residencia permanente.', hen: 'For example: Mexican, or French with permanent residency.' },
    { id: 'reel',    t: 'text', es: 'Enlace a tu reel o a trabajos anteriores', en: 'Link to your reel or previous work', hes: 'Vimeo o YouTube. Agrega la contraseña si tiene.', hen: 'Vimeo or YouTube. Add the password if there is one.' },
  ] },
  { es: 'Guion y derechos', en: 'Script and rights', f: [
    { id: 'autores',      t: 'text',   es: '¿Quién escribió el guion o el argumento?', en: 'Who wrote the script or treatment?', hes: 'Nombres completos, como aparecen en su identificación.', hen: 'Full names, as they appear on official ID.' },
    { id: 'estado_guion', t: 'one',    es: '¿En qué versión está?', en: 'What version is it at?', o: [['Idea', 'Idea'], ['Tratamiento', 'Treatment'], ['Primer borrador', 'First draft'], ['Versión avanzada', 'Advanced draft'], ['Versión final', 'Final version']] },
    { id: 'paginas',      t: 'number', es: 'Número de páginas', en: 'Number of pages', hes: 'FOCINE pide mínimo 60 en ficción y 10 en documental.', hen: 'FOCINE asks for at least 60 for fiction and 10 for documentary.' },
    { id: 'indautor',     t: 'one',    es: '¿Está registrado en INDAUTOR?', en: 'Is it registered with INDAUTOR (Mexico’s copyright office)?', o: [['Sí, con certificado', 'Yes, with certificate'], ['En trámite', 'In progress'], ['No', 'No'], ['Registrado en otro país', 'Registered in another country'], ['No sé', 'Not sure']] },
    { id: 'derechos',     t: 'one',    es: '¿Quién tiene hoy los derechos del guion y de la película?', en: 'Who holds the rights to the script and the film today?', o: [['Las personas autoras', 'The authors'], ['Una productora', 'A production company'], ['No sé', 'Not sure']] },
    { id: 'derechos_det', t: 'text',   es: 'Si los tiene una productora, ¿cuál?', en: 'If a production company holds them, which one?', opt: true },
    { id: 'permisos',     t: 'area',   es: '¿Se basa en otra obra, o en personas y hechos reales que requieran permisos?', en: 'Is it based on another work, or on real people and events that need clearances?', hes: 'Cuéntanos qué y si ya hay acuerdos.', hen: 'Tell us what, and whether agreements exist.' },
  ] },
  { es: 'Dónde está hoy', en: 'Where it stands', f: [
    { id: 'etapa',    t: 'one',    es: 'Etapa actual', en: 'Current stage', o: [['En desarrollo', 'In development'], ['Listo para filmar', 'Ready to shoot'], ['Rodaje iniciado, falta filmar', 'Shooting started, more to shoot'], ['Rodaje terminado', 'Shooting finished']] },
    { id: 'pct',      t: 'number', es: '¿Qué porcentaje del rodaje está hecho?', en: 'What percentage of the shoot is done?', hes: 'De 0 a 100.', hen: 'From 0 to 100.' },
    { id: 'dias',     t: 'text',   es: 'Días de rodaje hechos y días que faltan', en: 'Shooting days done and days still to go' },
    { id: 'material', t: 'area',   es: 'Material que ya se puede ver', en: 'Material we can already watch', hes: 'Teaser, tráiler o escenas, con enlace y contraseña.', hen: 'Teaser, trailer or scenes, with link and password.' },
    { id: 'apoyos',   t: 'area',   es: 'Fondos, laboratorios o foros donde ha estado el proyecto', en: 'Funds, labs or forums the project has been part of', hes: 'Nombre y año. Incluye apoyos de IMCINE, EFICINE o fondos internacionales.', hen: 'Name and year. Include IMCINE, EFICINE or international funds.' },
  ] },
  { es: 'Equipo y mundo', en: 'Team and world', f: [
    { id: 'productoras', t: 'area', es: 'Productoras y productores involucrados', en: 'Producers and production companies involved', hes: 'Nombre, país y papel de cada uno.', hen: 'Name, country and role of each.' },
    { id: 'foto',        t: 'text', es: 'Dirección de fotografía', en: 'Director of photography' },
    { id: 'equipo',      t: 'area', es: 'Otras cabezas de área confirmadas', en: 'Other confirmed heads of department', hes: 'Edición, sonido, arte, música.', hen: 'Editing, sound, production design, music.' },
    { id: 'personajes',  t: 'area', es: 'Personajes o reparto principal', en: 'Main characters or cast', hes: 'Indica quién ya aceptó participar.', hen: 'Say who has already agreed to take part.' },
    { id: 'locaciones',  t: 'area', es: 'Locaciones principales', en: 'Main locations', hes: 'Ciudad, estado y país.', hen: 'City, state and country.' },
  ] },
  { es: 'Lo que ya existe', en: 'What already exists', f: [
    { id: 'existe',      t: 'many', es: 'Documentos listos o en borrador', en: 'Documents ready or in draft', o: [['Sinopsis larga', 'Long synopsis'], ['Guion o argumento completo', 'Full script or treatment'], ['Propuesta de dirección', 'Director’s statement'], ['Carpeta o dossier', 'Deck or dossier'], ['Presupuesto', 'Budget'], ['Plan de rodaje', 'Shooting schedule'], ['Ruta crítica', 'Timeline'], ['Referencias visuales', 'Visual references'], ['Currículums del equipo', 'Team CVs'], ['Contratos con personajes o reparto', 'Agreements with characters or cast']] },
    { id: 'idioma_docs', t: 'one',  es: '¿En qué idioma están esos documentos?', en: 'What language are those documents in?', hes: 'FOCINE pide todo en español.', hen: 'FOCINE requires everything in Spanish.', o: [['Español', 'Spanish'], ['Inglés', 'English'], ['Ambos', 'Both'], ['Otro', 'Other']] },
    { id: 'falta',       t: 'area', es: '¿Qué sientes que le falta al proyecto?', en: 'What do you feel the project is still missing?' },
  ] },
  { es: 'Tiempo y dinero', en: 'Time and money', f: [
    { id: 'filmar',    t: 'text', es: '¿Cuándo quieren filmar?', en: 'When do you want to shoot?', hes: 'Meses y año. FOCINE entrega el recurso a mitad de año y debe gastarse antes de diciembre.', hen: 'Months and year. FOCINE pays out mid-year and the money must be spent before December.' },
    { id: 'terminar',  t: 'text', es: '¿Cuándo esperan terminar la película?', en: 'When do you expect to finish the film?' },
    { id: 'fijas',     t: 'area', es: 'Fechas fijas del proyecto', en: 'Fixed project dates', opt: true, hes: 'Lo que solo puede filmarse o pasar en ciertas fechas: temporadas, cosechas, fiestas, eventos.', hen: 'Anything that can only be shot or happen on certain dates: seasons, harvests, festivities, events.' },
    { id: 'bloqueos',  t: 'area', es: 'Fechas en que no estás disponible', en: 'Dates when you are unavailable', opt: true, hes: 'Viajes, festivales, otros rodajes. Si son varias personas, anota de quién es cada fecha.', hen: 'Travel, festivals, other shoots. If several people, note whose dates they are.' },
    { id: 'costo',     t: 'text', es: 'Costo total estimado', en: 'Estimated total cost', hes: 'Indica la moneda.', hen: 'State the currency.' },
    { id: 'asegurado', t: 'area', es: 'Dinero ya asegurado o gastado, y de quién viene', en: 'Money already secured or spent, and where it comes from', hes: 'Dinos si hay contrato o carta que lo respalde.', hen: 'Tell us whether a contract or letter backs it.' },
    { id: 'dispo',     t: 'one',  es: '¿Puedes trabajar en la carpeta en diciembre y enero?', en: 'Can you work on the application in December and January?', o: [['Sí, varias horas por semana', 'Yes, several hours a week'], ['Sí, pocas horas', 'Yes, a few hours'], ['Casi nada', 'Hardly at all']] },
  ] },
  { es: 'Algo más', en: 'Anything else', f: [
    { id: 'libre', t: 'area', es: 'Lo que quieras decirnos', en: 'Whatever you want to tell us', opt: true },
    { id: 'dudas', t: 'area', es: 'Preguntas para producción', en: 'Questions for production', opt: true, hes: 'Las respondemos en la primera reunión.', hen: 'We answer them at the first meeting.' },
  ] },
]

/* Las preguntas opcionales no cuentan para el avance. */
export const PREGUNTAS = SECCIONES.flatMap(s => s.f)
export const OBLIGATORIAS = PREGUNTAS.filter(q => !q.opt)

export function avanceCuestionario(respuestas) {
  const total = OBLIGATORIAS.length
  const done = OBLIGATORIAS.filter(q => String(respuestas[q.id] || '').trim() !== '').length
  return { done, total }
}
