-- ============================================================
-- 018 · Plantillas de documentos que faltaban
--       FOCINE Postproducción · FOCINE Acervos · EFICINE Postproducción
--
-- Fuente: "Reporte SIPROFILM - proyectos a convocatoria 2027" (8 dic 2026),
-- sección 5. Los códigos (A1, B6, E2…) son los mismos de las carpetas de
-- los zips que se suben a Drive.
--
-- Todo está basado en las reglas 2026. Revisar cada lista contra las
-- convocatorias 2027 cuando se publiquen.
--
-- "Lo que pide" trae por ahora el tipo de archivo del reporte (PDF que se
-- sube, Word para escribir, formato oficial…). El detalle de las bases se
-- completa a mano en cada documento.
--
-- Acervos: solo trae la sección A de persona moral (así viene en el
-- reporte). Si se presenta como persona física, la sección A se llena a mano.
--
-- Requiere el 012. Se puede correr más de una vez: reemplaza la plantilla
-- de estas tres modalidades y no toca los documentos de ningún proyecto.
-- Correr en: Supabase → SQL Editor
-- ============================================================

begin;

delete from public.plantilla_documentos
where modalidad_id in (select id from public.convocatoria_modalidades
                       where clave in ('focine_postproduccion', 'focine_acervos', 'eficine_postproduccion'));

-- ------------------------------------------------------------
-- FOCINE · Postproducción
-- ------------------------------------------------------------
insert into public.plantilla_documentos
  (modalidad_id, grupo, grupo_nombre, codigo, nombre, especificacion, aplica_si, responsable_sugerido, dias_antes_cierre, orden)
select m.id, v.* from public.convocatoria_modalidades m,
(values
  -- Persona física (códigos del reporte: A1 a A8)
  ('A', 'Quien presenta', 'A1', 'Identificación oficial', 'PDF que se sube.', 'persona_fisica', 'Legal y fiscal', 37, 1),
  ('A', 'Quien presenta', 'A2', 'Carta de naturalización o documento migratorio', 'Solo en su caso. PDF que se sube.', 'persona_fisica', 'Legal y fiscal', 37, 2),
  ('A', 'Quien presenta', 'A3', 'CURP certificada', 'PDF que se sube.', 'persona_fisica', 'Legal y fiscal', 37, 3),
  ('A', 'Quien presenta', 'A4', 'Constancia de situación fiscal', 'PDF que se sube. No más de tres meses de antigüedad al cierre del registro.', 'persona_fisica', 'Legal y fiscal', 21, 4),
  ('A', 'Quien presenta', 'A5', 'Opinión de cumplimiento de obligaciones fiscales (32-D)', 'PDF que se sube. No más de tres meses de antigüedad al cierre del registro.', 'persona_fisica', 'Legal y fiscal', 21, 5),
  ('A', 'Quien presenta', 'A6', 'Comprobante de domicilio fiscal', 'PDF que se sube. No más de tres meses de antigüedad al cierre del registro.', 'persona_fisica', 'Legal y fiscal', 21, 6),
  ('A', 'Quien presenta', 'A7', 'Currículum de la persona responsable', 'Word para escribir.', 'persona_fisica', 'Producción', 28, 7),
  ('A', 'Quien presenta', 'A8', 'Carta de compromiso y manifiesto (Anexo 3)', 'Formato oficial (editable 2026 incluido).', 'persona_fisica', 'Legal y fiscal', 14, 8),
  -- Persona moral
  ('A', 'Quien presenta', 'A1', 'Acta constitutiva', 'PDF que se sube.', 'persona_moral', 'Legal y fiscal', 37, 9),
  ('A', 'Quien presenta', 'A2', 'Identificación oficial del representante legal', 'PDF que se sube.', 'persona_moral', 'Legal y fiscal', 37, 10),
  ('A', 'Quien presenta', 'A3', 'Constancia de situación fiscal', 'PDF que se sube. No más de tres meses de antigüedad al cierre del registro.', 'persona_moral', 'Legal y fiscal', 21, 11),
  ('A', 'Quien presenta', 'A4', 'Opinión de cumplimiento de obligaciones fiscales (32-D)', 'PDF que se sube. No más de tres meses de antigüedad al cierre del registro.', 'persona_moral', 'Legal y fiscal', 21, 12),
  ('A', 'Quien presenta', 'A5', 'Comprobante de domicilio fiscal', 'PDF que se sube. No más de tres meses de antigüedad al cierre del registro.', 'persona_moral', 'Legal y fiscal', 21, 13),
  ('A', 'Quien presenta', 'A6', 'Currículum de la persona moral', 'Word para escribir.', 'persona_moral', 'Producción', 28, 14),
  ('A', 'Quien presenta', 'A7', 'Carta de compromiso y manifiesto (Anexo 3)', 'Formato oficial (editable 2026 incluido).', 'persona_moral', 'Legal y fiscal', 14, 15),
  -- Proyecto
  ('B', 'Proyecto', 'B1',  'Resumen ejecutivo (Anexo 4)', 'Formato oficial (editable 2026 incluido).', null, 'Producción', 14, 16),
  ('B', 'Proyecto', 'B2',  'Sinopsis desarrollada', 'Word para escribir.', null, 'Dirección', 21, 17),
  ('B', 'Proyecto', 'B3',  'Guion', 'Word para escribir.', null, 'Dirección', 42, 18),
  ('B', 'Proyecto', 'B4',  'Registro ante INDAUTOR', 'PDF que se sube.', null, 'Legal y fiscal', 49, 19),
  ('B', 'Proyecto', 'B5',  'Contrato de cesión de derechos patrimoniales', 'PDF que se sube.', null, 'Legal y fiscal', 37, 20),
  ('B', 'Proyecto', 'B6',  'Propuesta creativa de dirección', 'Word para escribir.', null, 'Dirección', 21, 21),
  ('B', 'Proyecto', 'B7',  'Lista del personal de postproducción', 'Word para escribir.', null, 'Producción', 28, 22),
  ('B', 'Proyecto', 'B8',  'Reporte pormenorizado del estado actual', 'Word para escribir.', null, 'Producción', 21, 23),
  ('B', 'Proyecto', 'B9',  'Ruta crítica general del proyecto', 'Excel.', null, 'Producción', 28, 24),
  ('B', 'Proyecto', 'B10', 'Ruta crítica del proceso de postproducción', 'Excel.', null, 'Producción', 28, 25),
  ('B', 'Proyecto', 'B11', 'Reporte de costos', 'Excel. Lleva columna por fuente (FOCINE, EFICINE, ECAMC) si se ejercieron esos recursos.', null, 'Producción', 21, 26),
  ('B', 'Proyecto', 'B12', 'Presupuesto desglosado del proceso', 'Excel sobre guía oficial 2026.', null, 'Producción', 21, 27),
  ('B', 'Proyecto', 'B13', 'Esquema financiero (Anexo 5)', 'Excel, Anexo 5 (editable 2026 incluido).', null, 'Producción', 14, 28),
  ('B', 'Proyecto', 'B14', 'Ratificación de aportaciones', 'Word para escribir.', null, 'Producción', 14, 29),
  ('B', 'Proyecto', 'B15', 'Enlace al corte de la película', 'Word para escribir. El corte se entrega como enlace de Vimeo o YouTube.', null, 'Dirección', 14, 30)
) as v(grupo, grupo_nombre, codigo, nombre, especificacion, aplica_si, responsable_sugerido, dias_antes_cierre, orden)
where m.clave = 'focine_postproduccion';

-- ------------------------------------------------------------
-- FOCINE · Acervos (rescate y preservación)
-- ------------------------------------------------------------
insert into public.plantilla_documentos
  (modalidad_id, grupo, grupo_nombre, codigo, nombre, especificacion, aplica_si, responsable_sugerido, dias_antes_cierre, orden)
select m.id, v.* from public.convocatoria_modalidades m,
(values
  ('A', 'Quien presenta', 'A1', 'Acta constitutiva', 'PDF que se sube.', 'persona_moral', 'Legal y fiscal', 37, 1),
  ('A', 'Quien presenta', 'A2', 'Carta de designación de responsable ejecutiva', 'Word para escribir.', 'persona_moral', 'Legal y fiscal', 28, 2),
  ('A', 'Quien presenta', 'A3', 'Identificación del representante legal', 'PDF que se sube.', 'persona_moral', 'Legal y fiscal', 37, 3),
  ('A', 'Quien presenta', 'A4', 'Constancia de situación fiscal', 'PDF que se sube. No más de tres meses de antigüedad al cierre del registro.', 'persona_moral', 'Legal y fiscal', 21, 4),
  ('A', 'Quien presenta', 'A5', 'Opinión de cumplimiento de obligaciones fiscales (32-D)', 'PDF que se sube. No más de tres meses de antigüedad al cierre del registro.', 'persona_moral', 'Legal y fiscal', 21, 5),
  ('A', 'Quien presenta', 'A6', 'Comprobante de domicilio fiscal', 'PDF que se sube. No más de tres meses de antigüedad al cierre del registro.', 'persona_moral', 'Legal y fiscal', 21, 6),
  ('A', 'Quien presenta', 'A7', 'Currículum', 'Word para escribir.', 'persona_moral', 'Producción', 28, 7),
  ('B', 'Proyecto', 'B1', 'Carta manifiesto de derechos de intervención (Anexo 3)', 'Formato oficial (editable 2026 incluido). Exige documentos que prueben quién es titular o quién autoriza.', null, 'Legal y fiscal', 28, 8),
  ('B', 'Proyecto', 'B2', 'Resumen ejecutivo (Anexo 4)', 'Formato oficial (editable 2026 incluido).', null, 'Producción', 14, 9),
  ('B', 'Proyecto', 'B3', 'Presupuesto FOCINE y presupuesto global (Anexo 5)', 'Excel, Anexo 5 original de IMCINE.', null, 'Producción', 21, 10),
  ('B', 'Proyecto', 'B4', 'Ratificación de aportaciones', 'Word para escribir.', null, 'Producción', 14, 11),
  ('B', 'Proyecto', 'B5', 'Descripción del proyecto (Anexo 6)', 'Formato oficial (editable 2026 incluido).', null, 'Producción', 21, 12),
  ('B', 'Proyecto', 'B6', 'Carta de compromiso y manifiesto (Anexo 7)', 'Formato oficial (editable 2026 incluido).', null, 'Legal y fiscal', 14, 13)
) as v(grupo, grupo_nombre, codigo, nombre, especificacion, aplica_si, responsable_sugerido, dias_antes_cierre, orden)
where m.clave = 'focine_acervos';

-- ------------------------------------------------------------
-- EFICINE · Postproducción (proyecto de inversión en la postproducción)
-- ------------------------------------------------------------
insert into public.plantilla_documentos
  (modalidad_id, grupo, grupo_nombre, codigo, nombre, especificacion, aplica_si, responsable_sugerido, dias_antes_cierre, orden)
select m.id, v.* from public.convocatoria_modalidades m,
(values
  ('0', 'ERPI · Requisitos generales', '1', 'Acta constitutiva de la ERPI', 'PDF que se sube.', null, 'Legal y fiscal', 37, 1),
  ('0', 'ERPI · Requisitos generales', '2', 'Poder notarial del representante legal', 'PDF que se sube.', null, 'Legal y fiscal', 37, 2),
  ('0', 'ERPI · Requisitos generales', '3', 'Identificación oficial del representante legal', 'PDF que se sube.', null, 'Legal y fiscal', 37, 3),
  ('0', 'ERPI · Requisitos generales', '4', 'Constancia de situación fiscal de la ERPI', 'PDF que se sube.', null, 'Legal y fiscal', 21, 4),

  ('A', 'Propuesta cinematográfica', 'A1',  'Material filmado: enlace al corte y manifestación', 'Word para escribir. El corte va en H264, con sello de agua de EFICINE y enlace con contraseña. Es un enlace distinto al de FOCINE.', null, 'Dirección', 21, 5),
  ('A', 'Propuesta cinematográfica', 'A2',  'Solidez y experiencia del equipo creativo (Formato 2)', 'Formato 2 oficial (Word).', null, 'Producción', 21, 6),
  ('A', 'Propuesta cinematográfica', 'A3',  'Escrito libre de postproducción', 'Word para escribir.', null, 'Producción', 21, 7),
  ('A', 'Propuesta cinematográfica', 'A3a', 'Resumen ejecutivo (Formato 1)', 'Formato 1 oficial (Word).', null, 'Producción', 14, 8),
  ('A', 'Propuesta cinematográfica', 'A3b', 'Sinopsis', 'Word para escribir.', null, 'Dirección', 21, 9),
  ('A', 'Propuesta cinematográfica', 'A4',  'Ruta crítica', 'Excel.', null, 'Producción', 28, 10),
  ('A', 'Propuesta cinematográfica', 'A5a', 'Resumen de presupuesto', 'Excel.', null, 'Producción', 14, 11),
  ('A', 'Propuesta cinematográfica', 'A5b', 'Presupuesto desglosado', 'Excel.', null, 'Producción', 21, 12),
  ('A', 'Propuesta cinematográfica', 'A5c', 'Cotizaciones de rubros estratégicos', 'PDF que se sube.', null, 'Producción', 21, 13),
  ('A', 'Propuesta cinematográfica', 'A5e', 'Flujo de efectivo (Formato 3)', 'Formato 3 oficial (Excel).', null, 'Producción', 14, 14),
  ('A', 'Propuesta cinematográfica', 'A6',  'Propuesta de exhibición', 'Word para escribir.', null, 'Producción', 21, 15),
  ('A', 'Propuesta cinematográfica', 'A7',  'Puntos adicionales', 'PDF que se sube.', null, 'Producción', 21, 16),

  ('B', 'Personal creativo', 'B1', 'Experiencia de la persona responsable de la producción', 'Word para escribir.', null, 'Producción', 28, 17),
  ('B', 'Personal creativo', 'B2', 'Acreditación de nacionalidad del personal creativo', 'PDF que se sube.', null, 'Producción', 28, 18),
  ('B', 'Personal creativo', 'B3', 'Contratos de producción y dirección', 'PDF que se sube.', null, 'Legal y fiscal', 28, 19),

  ('C', 'ERPI', 'C1', 'Estatus de proyectos EFICINE (Formato 4)', 'Formato 4 oficial (Word).', null, 'Legal y fiscal', 21, 20),
  ('C', 'ERPI', 'C2', 'Derechos de autor', 'PDF que se sube. Incluye la cesión de derechos a favor de la ERPI.', null, 'Legal y fiscal', 37, 21),
  ('C', 'ERPI', 'C3', 'Carta compromiso del Programa de Interacción Cultural y Social (Formato 7)', 'Formato 7 oficial (Word).', null, 'Legal y fiscal', 14, 22),
  ('C', 'ERPI', 'C4', 'Ficha técnica (Formato 8)', 'Formato 8 oficial (Word).', null, 'Producción', 14, 23),

  ('D', 'Cotizaciones', 'D1', 'Cotizaciones del seguro y del informe de contador', 'PDF que se sube.', null, 'Producción', 21, 24),

  ('E', 'Esquema financiero', 'E1', 'Esquema financiero (Formato 9)', 'Formato 9 oficial (Word).', null, 'Producción', 14, 25),
  ('E', 'Esquema financiero', 'E2', 'Carta de aportación exclusiva de la ERPI (Formato 10)', 'Formato 10 oficial (Word).', null, 'Producción', 14, 26),
  ('E', 'Esquema financiero', 'E3', 'Donativos', 'PDF que se sube.', null, 'Producción', 14, 27),
  ('E', 'Esquema financiero', 'E4', 'Coproductores, anticipos y aportaciones de terceros', 'PDF que se sube.', null, 'Producción', 14, 28),
  ('E', 'Esquema financiero', 'E5', 'Gastos en efectivo anteriores a la solicitud (Formato 11)', 'Formato 11 oficial (Word).', null, 'Producción', 14, 29)
) as v(grupo, grupo_nombre, codigo, nombre, especificacion, aplica_si, responsable_sugerido, dias_antes_cierre, orden)
where m.clave = 'eficine_postproduccion';

commit;

-- Comprobación: cuántos documentos tiene cada plantilla
select m.programa, m.nombre as modalidad, count(p.id) as documentos
from public.convocatoria_modalidades m
left join public.plantilla_documentos p on p.modalidad_id = m.id
group by m.programa, m.nombre, m.orden
order by m.orden;
