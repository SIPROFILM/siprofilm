-- ============================================================
-- 013 · Plantilla de documentos: FOCINE Largometrajes de ficción y documentales
--
-- Fuente: Anexo 2, Bases de participación FOCINE 2026 de cada modalidad (imcine.gob.mx).
-- Las especificaciones están resumidas; ante la duda manda el documento oficial.
-- Revisar contra las bases 2027 cuando se publiquen.
--
-- Los códigos A1…A7 y B1…B19 siguen el checklist de producción.
-- La sección A cambia según presente una persona física o una moral.
-- "días antes del cierre" es solo una fecha sugerida; se ajusta en cada proyecto.
--
-- Requiere el 012. Se puede correr más de una vez: reemplaza la plantilla de
-- estas dos modalidades (no toca los documentos de ningún proyecto).
-- ============================================================

begin;

delete from public.plantilla_documentos
where modalidad_id in (select id from public.convocatoria_modalidades
                       where clave in ('focine_largo_ficcion', 'focine_largo_documental'));

insert into public.plantilla_documentos
  (modalidad_id, grupo, grupo_nombre, codigo, nombre, especificacion, aplica_si, responsable_sugerido, dias_antes_cierre, orden)
select m.id, v.* from public.convocatoria_modalidades m,
(values
  ('A', 'Quien presenta', 'A1', 'Identificación oficial vigente', 'Con fotografía: credencial para votar, cédula profesional o pasaporte.', 'persona_fisica', 'Persona responsable', 37, 1),
  ('A', 'Quien presenta', 'A1b', 'Carta de naturalización o documento migratorio', 'Solo en su caso. Debe acreditar residencia permanente en México.', 'persona_fisica', 'Persona responsable', 37, 2),
  ('A', 'Quien presenta', 'A2', 'CURP certificada', 'Certificada por RENAPO.', 'persona_fisica', 'Persona responsable', 37, 3),
  ('A', 'Quien presenta', 'A3', 'Constancia de situación fiscal con código QR', 'No mayor a 3 meses. Régimen de actividades empresariales y profesionales, RESICO o RIF.', 'persona_fisica', 'Persona responsable', 21, 4),
  ('A', 'Quien presenta', 'A4', 'Opinión de cumplimiento 32-D', 'En sentido positivo y no mayor a 3 meses al cierre del registro.', 'persona_fisica', 'Persona responsable', 21, 5),
  ('A', 'Quien presenta', 'A5', 'Comprobante de domicilio fiscal', 'No mayor a 3 meses (agua, luz, predial).', 'persona_fisica', 'Persona responsable', 21, 6),
  ('A', 'Quien presenta', 'A6', 'Currículum vitae', 'Debe acreditar trayectoria en cine o audiovisual.', 'persona_fisica', 'Persona responsable', 28, 7),
  ('A', 'Quien presenta', 'A7', 'Carta compromiso y manifiesto (Anexo 3)', 'Firmada por la persona responsable.', 'persona_fisica', 'Persona responsable', 14, 8),
  ('A', 'Quien presenta', 'A1', 'Acta constitutiva con portada', 'Inscrita en el Registro Público, con todas sus protocolizaciones. Poder del representante legal si el acta no lo incluye. Portada con las páginas del objeto social, poder, socios e inscripción. CLUNI vigente si es A.C. o S.C.', 'persona_moral', 'Empresa', 37, 9),
  ('A', 'Quien presenta', 'A2', 'Identificación del representante legal', 'Vigente, con fotografía.', 'persona_moral', 'Empresa', 37, 10),
  ('A', 'Quien presenta', 'A3', 'Constancia de situación fiscal con código QR', 'No mayor a 3 meses.', 'persona_moral', 'Empresa', 21, 11),
  ('A', 'Quien presenta', 'A4', 'Opinión de cumplimiento 32-D', 'En sentido positivo y no mayor a 3 meses al cierre del registro.', 'persona_moral', 'Empresa', 21, 12),
  ('A', 'Quien presenta', 'A5', 'Comprobante de domicilio fiscal', 'No mayor a 3 meses (agua, luz, predial).', 'persona_moral', 'Empresa', 21, 13),
  ('A', 'Quien presenta', 'A6', 'Currículum de la persona moral', 'Debe acreditar trayectoria en cine o audiovisual. Si es de creación reciente, currículums de los socios.', 'persona_moral', 'Empresa', 28, 14),
  ('A', 'Quien presenta', 'A7', 'Carta compromiso y manifiesto (Anexo 3)', 'Firmada por el representante legal.', 'persona_moral', 'Empresa', 14, 15),
  ('B', 'Proyecto', 'B1', 'Resumen ejecutivo (Anexo 4)', 'Formato FOCINE. Carta de autoadscripción si la dirección es indígena o afromexicana.', null, 'Producción', 14, 16),
  ('B', 'Proyecto', 'B2', 'Sinopsis desarrollada', 'Máximo 6,200 caracteres. Se captura en la plataforma.', null, 'Dirección', 21, 17),
  ('B', 'Proyecto', 'B3', 'Guion', 'Formato profesional, numerado, en español. Mínimo 60 cuartillas. Traducción si hay diálogos en otra lengua.', null, 'Guion', 42, 18),
  ('B', 'Proyecto', 'B4', 'Registro ante INDAUTOR', 'Certificado, o constancia de inicio de trámite con comprobante de pago (no mayor a 2 años y anterior al cierre). Legible, con título y autores. No se aceptan registros extranjeros ni con seudónimo.', null, 'Guion', 49, 19),
  ('B', 'Proyecto', 'B5', 'Contrato de cesión de derechos patrimoniales', 'Cesión onerosa y por tiempo determinado a favor de quien presenta. Comprobante de pago de al menos 10% antes del cierre, o contraprestación en derechos escrita en el contrato.', null, 'Producción', 37, 20),
  ('B', 'Proyecto', 'B6', 'Propuesta creativa de la dirección', 'Máximo 5 cuartillas.', null, 'Dirección', 21, 21),
  ('B', 'Proyecto', 'B7', 'Visión técnica y creativa de la producción', 'Máximo 9,300 caracteres. Se captura en la plataforma.', null, 'Producción', 21, 22),
  ('B', 'Proyecto', 'B8', 'Lista del equipo técnico y creativo', 'Con el currículum de cada integrante. Cartas de intención opcionales.', null, 'Producción', 28, 23),
  ('B', 'Proyecto', 'B9', 'Propuesta de reparto', 'Lista de personajes por actor o ternas por personaje. Cartas de intención opcionales.', null, 'Dirección', 21, 24),
  ('B', 'Proyecto', 'B10', 'Propuesta de locaciones', 'Fotografías, dibujos o ilustraciones opcionales.', null, 'Dirección', 21, 25),
  ('B', 'Proyecto', 'B11', 'Ruta crítica general', 'Etapas: desarrollo, preproducción, rodaje, edición y postproducción, separadas por año fiscal.', null, 'Producción', 28, 26),
  ('B', 'Proyecto', 'B12', 'Ruta crítica del proceso', 'Actividades del año. Debe mostrar el fin del ejercicio del recurso (30 de noviembre) y la entrega final (10 días hábiles después).', null, 'Producción', 28, 27),
  ('B', 'Proyecto', 'B13', 'Reportes de avances', 'Solo con rodaje inconcluso: reportes de avance, hojas de llamado, reportes de producción de los días filmados y reporte del gasto ejercido.', 'rodaje_inconcluso', 'Producción', 21, 28),
  ('B', 'Proyecto', 'B14', 'Plan de rodaje', 'Por días y agrupado por semanas, con escenas o secuencias y personajes por día.', null, 'Producción', 21, 29),
  ('B', 'Proyecto', 'B15', 'Resumen de presupuesto general firmado', 'En pesos, firmado por quien presenta. Muestra el costo total y el monto solicitado por año.', null, 'Producción', 14, 30),
  ('B', 'Proyecto', 'B16', 'Presupuesto general desglosado', 'Por cuenta y subcuenta, en pesos. Incluye póliza de seguro, revisión contable (hasta 1.5% con IVA) y materiales de resguardo y promoción. Gastos administrativos: máximo 10% con IVA.', null, 'Producción', 21, 31),
  ('B', 'Proyecto', 'B17', 'Enlace al demo reel', 'Vimeo o YouTube, de dirección y fotografía. Si no existe, enlaces a trabajos anteriores.', null, 'Dirección', 28, 32),
  ('B', 'Proyecto', 'B18', 'Esquema financiero (Anexo 5)', 'Firmado por quien presenta. Por etapa: aportación obligatoria, de terceros y monto FOCINE, con porcentajes.', null, 'Producción', 14, 33),
  ('B', 'Proyecto', 'B19', 'Ratificación de aportaciones', 'Un solo PDF. Carta firmada dirigida a la DAPC más los contratos que avalen aportaciones de terceros, en efectivo o especie.', null, 'Producción', 14, 34)
) as v(grupo, grupo_nombre, codigo, nombre, especificacion, aplica_si, responsable_sugerido, dias_antes_cierre, orden)
where m.clave = 'focine_largo_ficcion';

insert into public.plantilla_documentos
  (modalidad_id, grupo, grupo_nombre, codigo, nombre, especificacion, aplica_si, responsable_sugerido, dias_antes_cierre, orden)
select m.id, v.* from public.convocatoria_modalidades m,
(values
  ('A', 'Quien presenta', 'A1', 'Identificación oficial vigente', 'Con fotografía: credencial para votar, cédula profesional o pasaporte.', 'persona_fisica', 'Persona responsable', 37, 1),
  ('A', 'Quien presenta', 'A1b', 'Carta de naturalización o documento migratorio', 'Solo en su caso. Debe acreditar residencia permanente en México.', 'persona_fisica', 'Persona responsable', 37, 2),
  ('A', 'Quien presenta', 'A2', 'CURP certificada', 'Certificada por RENAPO.', 'persona_fisica', 'Persona responsable', 37, 3),
  ('A', 'Quien presenta', 'A3', 'Constancia de situación fiscal con código QR', 'No mayor a 3 meses. Régimen de actividades empresariales y profesionales, RESICO o RIF.', 'persona_fisica', 'Persona responsable', 21, 4),
  ('A', 'Quien presenta', 'A4', 'Opinión de cumplimiento 32-D', 'En sentido positivo y no mayor a 3 meses al cierre del registro.', 'persona_fisica', 'Persona responsable', 21, 5),
  ('A', 'Quien presenta', 'A5', 'Comprobante de domicilio fiscal', 'No mayor a 3 meses (agua, luz, predial).', 'persona_fisica', 'Persona responsable', 21, 6),
  ('A', 'Quien presenta', 'A6', 'Currículum vitae', 'Debe acreditar trayectoria en cine o audiovisual.', 'persona_fisica', 'Persona responsable', 28, 7),
  ('A', 'Quien presenta', 'A7', 'Carta compromiso y manifiesto (Anexo 3)', 'Firmada por la persona responsable.', 'persona_fisica', 'Persona responsable', 14, 8),
  ('A', 'Quien presenta', 'A1', 'Acta constitutiva con portada', 'Inscrita en el Registro Público, con todas sus protocolizaciones. Poder del representante legal si el acta no lo incluye. Portada con las páginas del objeto social, poder, socios e inscripción. CLUNI vigente si es A.C. o S.C.', 'persona_moral', 'Empresa', 37, 9),
  ('A', 'Quien presenta', 'A2', 'Identificación del representante legal', 'Vigente, con fotografía.', 'persona_moral', 'Empresa', 37, 10),
  ('A', 'Quien presenta', 'A3', 'Constancia de situación fiscal con código QR', 'No mayor a 3 meses.', 'persona_moral', 'Empresa', 21, 11),
  ('A', 'Quien presenta', 'A4', 'Opinión de cumplimiento 32-D', 'En sentido positivo y no mayor a 3 meses al cierre del registro.', 'persona_moral', 'Empresa', 21, 12),
  ('A', 'Quien presenta', 'A5', 'Comprobante de domicilio fiscal', 'No mayor a 3 meses (agua, luz, predial).', 'persona_moral', 'Empresa', 21, 13),
  ('A', 'Quien presenta', 'A6', 'Currículum de la persona moral', 'Debe acreditar trayectoria en cine o audiovisual. Si es de creación reciente, currículums de los socios.', 'persona_moral', 'Empresa', 28, 14),
  ('A', 'Quien presenta', 'A7', 'Carta compromiso y manifiesto (Anexo 3)', 'Firmada por el representante legal.', 'persona_moral', 'Empresa', 14, 15),
  ('B', 'Proyecto', 'B1', 'Resumen ejecutivo (Anexo 4)', 'Formato FOCINE. Carta de autoadscripción si la dirección es indígena o afromexicana.', null, 'Producción', 14, 16),
  ('B', 'Proyecto', 'B2', 'Sinopsis desarrollada', 'Máximo 6,200 caracteres. Se captura en la plataforma.', null, 'Dirección', 21, 17),
  ('B', 'Proyecto', 'B3', 'Argumento documental', 'Mínimo 10 cuartillas, en español. Traducción si hay textos en otra lengua.', null, 'Guion', 42, 18),
  ('B', 'Proyecto', 'B4', 'Registro ante INDAUTOR', 'Certificado, o constancia de inicio de trámite con comprobante de pago (no mayor a 2 años y anterior al cierre). Legible, con título y autores. No se aceptan registros extranjeros ni con seudónimo.', null, 'Guion', 49, 19),
  ('B', 'Proyecto', 'B5', 'Contrato de cesión de derechos patrimoniales', 'Cesión onerosa y por tiempo determinado a favor de quien presenta. Comprobante de pago de al menos 10% antes del cierre, o contraprestación en derechos escrita en el contrato.', null, 'Producción', 37, 20),
  ('B', 'Proyecto', 'B6', 'Propuesta creativa de la dirección', 'Máximo 5 cuartillas.', null, 'Dirección', 21, 21),
  ('B', 'Proyecto', 'B7', 'Visión técnica y creativa de la producción', 'Máximo 9,300 caracteres. Se captura en la plataforma.', null, 'Producción', 21, 22),
  ('B', 'Proyecto', 'B8', 'Lista del equipo técnico y creativo', 'Con el currículum de cada integrante. Cartas de intención opcionales.', null, 'Producción', 28, 23),
  ('B', 'Proyecto', 'B9', 'Propuesta de personajes', 'Descripción de personajes principales y secundarios. Fotografías y cartas de intención opcionales.', null, 'Dirección', 21, 24),
  ('B', 'Proyecto', 'B10', 'Propuesta de locaciones', 'Fotografías, dibujos o ilustraciones opcionales.', null, 'Dirección', 21, 25),
  ('B', 'Proyecto', 'B11', 'Ruta crítica general', 'Etapas: desarrollo, preproducción, rodaje, edición y postproducción, separadas por año fiscal.', null, 'Producción', 28, 26),
  ('B', 'Proyecto', 'B12', 'Ruta crítica del proceso', 'Actividades del año. Debe mostrar el fin del ejercicio del recurso (30 de noviembre) y la entrega final (10 días hábiles después).', null, 'Producción', 28, 27),
  ('B', 'Proyecto', 'B13', 'Reportes de avances', 'Solo con rodaje inconcluso: reportes de avance, hojas de llamado, reportes de producción de los días filmados y reporte del gasto ejercido.', 'rodaje_inconcluso', 'Producción', 21, 28),
  ('B', 'Proyecto', 'B14', 'Plan de rodaje', 'Por días y agrupado por semanas, con escenas o secuencias y personajes por día.', null, 'Producción', 21, 29),
  ('B', 'Proyecto', 'B15', 'Resumen de presupuesto general firmado', 'En pesos, firmado por quien presenta. Muestra el costo total y el monto solicitado por año.', null, 'Producción', 14, 30),
  ('B', 'Proyecto', 'B16', 'Presupuesto general desglosado', 'Por cuenta y subcuenta, en pesos. Incluye póliza de seguro, revisión contable (hasta 1.5% con IVA) y materiales de resguardo y promoción. Gastos administrativos: máximo 10% con IVA.', null, 'Producción', 21, 31),
  ('B', 'Proyecto', 'B17', 'Enlace al demo reel', 'Vimeo o YouTube, de dirección y fotografía. Si no existe, enlaces a trabajos anteriores.', null, 'Dirección', 28, 32),
  ('B', 'Proyecto', 'B18', 'Esquema financiero (Anexo 5)', 'Firmado por quien presenta. Por etapa: aportación obligatoria, de terceros y monto FOCINE, con porcentajes.', null, 'Producción', 14, 33),
  ('B', 'Proyecto', 'B19', 'Ratificación de aportaciones', 'Un solo PDF. Carta firmada dirigida a la DAPC más los contratos que avalen aportaciones de terceros, en efectivo o especie.', null, 'Producción', 14, 34)
) as v(grupo, grupo_nombre, codigo, nombre, especificacion, aplica_si, responsable_sugerido, dias_antes_cierre, orden)
where m.clave = 'focine_largo_documental';

commit;
