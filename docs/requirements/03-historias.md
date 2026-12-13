# 03 · Historias de usuario y criterios de aceptación

**Versión:** 1.0 · **Fecha:** 2026-12-13 · **Autor:** `producto`
Complementa `02-alcance.md` (REQ-01 a REQ-19) y `04-trazabilidad.md`.

---

## Definition of Ready

Una historia entra a implementación solo si:

- [ ] Tiene valor de usuario explícito y requisito asociado (REQ-xx).
- [ ] Sus criterios de aceptación son observables y ejecutables por `qa` sin interpretación.
- [ ] El contenido que necesita existe o está marcado `[PENDIENTE]` con responsable.
- [ ] Sus dependencias (DEP-xx) están resueltas o planificadas.
- [ ] Existe referencia de diseño (`docs/design/`) para la pantalla implicada.
- [ ] No contradice `docs/architecture/`.

## Definition of Done

- [ ] Criterios de aceptación verificados con evidencia.
- [ ] Build, lint, typecheck y tests en verde.
- [ ] WCAG 2.2 AA y Core Web Vitals en verde en la pantalla afectada.
- [ ] Sin contenido de relleno; textos revisados.
- [ ] Metadatos SEO de la página completos.
- [ ] Trazabilidad actualizada en `04-trazabilidad.md`.

---

# MVP (Fase 1)

## US-01 · Página de inicio con propuesta de valor

**Requisito:** REQ-01 · **Prioridad:** Must
**Como** visitante (reclutador o cliente), **quiero** entender en menos de 10 segundos quién es el autor y qué ofrece, **para** decidir si sigo explorando o contacto.

**Criterios de aceptación**

```gherkin
Escenario: El hero comunica identidad y propósito
  Dado que visito la ruta "/"
  Cuando la página termina de cargar
  Entonces veo el nombre del autor, su rol ("desarrollador web" / "estudiante de ingeniería") y una propuesta de valor de una línea
  Y veo exactamente dos llamados a la acción: "Ver proyectos" y "Hablemos"

Escenario: Los llamados a la acción llevan al destino correcto
  Dado que estoy en el inicio
  Cuando activo "Ver proyectos"
  Entonces navego a "/proyectos"
  Y cuando activo "Hablemos"
  Entonces navego a "/contacto"

Escenario: El contenido principal existe sin JavaScript
  Dado que accedo al inicio con JavaScript deshabilitado
  Cuando se renderiza el documento
  Entonces el nombre, el rol, la propuesta de valor y los enlaces principales están presentes en el HTML inicial

Escenario: No hay contenido ficticio
  Dado que reviso los textos del inicio
  Cuando un dato no está disponible
  Entonces aparece marcado como "[PENDIENTE]" y no se sustituye por texto inventado (sin lorem ipsum)
```

**Notas:** los textos reales dependen de P-01. La foto profesional se muestra con texto alternativo descriptivo, no decorativo.

---

## US-02 · Navegación global y pie de página

**Requisito:** REQ-02 · **Prioridad:** Must
**Como** visitante, **quiero** navegar por todo el sitio y llegar a los perfiles profesionales, **para** moverme sin perderme ni volver al inicio.

**Criterios de aceptación**

```gherkin
Escenario: Navegación principal completa
  Dado que estoy en cualquier página pública
  Entonces el encabezado muestra: Inicio, Proyectos, Sobre mí, Servicios, Contacto y un enlace de descarga de CV
  Y la página actual está marcada con aria-current="page"

Escenario: Navegación por teclado en móvil
  Dado que uso un viewport de 320 px
  Cuando abro el menú con teclado
  Entonces recibo el foco dentro del menú
  Y puedo recorrer y cerrar el menú con Escape sin quedar atrapado
  Y al cerrarlo el foco vuelve al botón que lo abrió

Escenario: Enlaces profesionales reales
  Dado que reviso el pie de página
  Entonces cada enlace (GitHub, LinkedIn, email, WhatsApp, Instagram) apunta a un destino real configurado
  Y los enlaces externos abren en pestaña nueva con rel="noopener noreferrer"
  Y ningún enlace usa "#" como destino provisional

Escenario: Salto al contenido
  Dado que navego con teclado desde el inicio del documento
  Cuando pulso Tab por primera vez
  Entonces el primer elemento enfocable es "Saltar al contenido" y al activarlo el foco va al contenido principal
```

---

## US-03 · Listado de proyectos

**Requisito:** REQ-03 · **Prioridad:** Must
**Como** reclutador, **quiero** ver todos los proyectos con contexto suficiente, **para** elegir cuáles revisar en profundidad.

**Criterios de aceptación**

```gherkin
Escenario: Cada proyecto muestra información mínima
  Dado que visito "/proyectos"
  Entonces cada tarjeta muestra título, resumen de máximo 160 caracteres, tecnologías y enlace "Ver caso de estudio"
  Y enlaces a repositorio y demo solo si el proyecto los tiene declarados

Escenario: Filtro por tecnología o tipo
  Dado que estoy en el listado
  Cuando selecciono un filtro
  Entonces se muestran solo los proyectos coincidentes, sin recargar la página
  Y el filtro activo es perceptible por lector de pantalla

Escenario: Estado sin resultados
  Dado que el filtro no coincide con ningún proyecto
  Entonces veo un mensaje claro y una acción para limpiar el filtro

Escenario: Orden y responsive
  Dado que existen varios proyectos
  Entonces se ordenan por proyecto destacado y luego por fecha descendente
  Y en 320 px se muestran en una columna sin desbordamiento horizontal

Escenario: Inventario insuficiente
  Dado que existen menos de 2 proyectos publicables
  Entonces el listado muestra los disponibles y un mensaje honesto de "portafolio en construcción"
  Y no se rellenan tarjetas vacías ni proyectos ficticios
```

---

## US-04 · Caso de estudio de proyecto

**Requisito:** REQ-04 · **Prioridad:** Must
**Como** reclutador técnico, **quiero** leer cómo se abordó un proyecto real, **para** evaluar criterio, comunicación y autonomía.

**Criterios de aceptación**

```gherkin
Escenario: Estructura del caso de estudio
  Dado que abro "/proyectos/<slug>"
  Entonces encuentro las secciones: contexto y problema, mi rol y responsabilidad, decisiones y alternativas descartadas, stack, resultado y aprendizajes
  Y un bloque de enlaces a repositorio y demo cuando existan

Escenario: Verificabilidad de las afirmaciones
  Dado que leo resultados o impacto
  Entonces cada afirmación es comprobable por el autor (enlace, captura o métrica obtenida)
  Y no se incluyen clientes, testimonios ni cifras no verificables

Escenario: Navegación entre casos
  Dado que estoy en un caso de estudio
  Entonces puedo volver al listado y avanzar al proyecto siguiente o anterior

Escenario: Metadatos propios
  Dado que la página existe
  Entonces tiene title, description y Open Graph específicos del proyecto
  Y el HTML contiene un único H1

Escenario: Slug inexistente
  Dado que visito "/proyectos/<slug-inexistente>"
  Entonces recibo una página 404 con estado HTTP 404
```

---

## US-05 · Sobre mí

**Requisito:** REQ-05 · **Prioridad:** Must
**Como** reclutador o cliente, **quiero** conocer la formación, habilidades y enfoque del autor, **para** decidir si su perfil encaja.

**Criterios de aceptación**

```gherkin
Escenario: Contenido del perfil
  Dado que visito "/sobre-mi"
  Entonces veo biografía, formación (programa y semestre o "en curso"), habilidades agrupadas por área y enfoque de trabajo
  Y la foto tiene texto alternativo descriptivo

Escenario: Honestidad del perfil
  Dado que reviso la descripción de experiencia
  Entonces se indica explícitamente que es estudiante si no hay experiencia laboral formal
  Y no se declaran años de experiencia, cargos ni empresas inexistentes

Escenario: Datos faltantes
  Dado que algún dato de formación no está confirmado
  Entonces aparece marcado "[PENDIENTE]" y se lista en la entrega de contenido
```

---

## US-06 · Servicios freelance

**Requisito:** REQ-06 · **Prioridad:** Must
**Como** cliente freelance, **quiero** saber qué puede hacer el autor y cómo empezar, **para** evaluar si me sirve antes de escribir.

**Criterios de aceptación**

```gherkin
Escenario: Catálogo acotado y realista
  Dado que visito "/servicios"
  Entonces veo entre 3 y 4 servicios
  Y cada uno indica a quién va dirigido, qué incluye, qué no incluye, proceso en pasos y plazo estimado
  Y ninguno de los servicios exige capacidades que el autor no pueda entregar hoy

Escenario: Continuidad hacia el contacto
  Dado que me interesa un servicio
  Cuando activo su llamado a la acción
  Entonces llego a "/contacto" con el motivo "Freelance" y el servicio preseleccionados

Escenario: Transparencia de precio
  Dado que reviso un servicio
  Entonces veo el criterio de precio definido ("cotización por proyecto" o rango declarado)
  Y no se muestran precios ficticios ni descuentos inexistentes
```

---

## US-07 · Formulario de contacto funcional

**Requisito:** REQ-07 · **Prioridad:** Must
**Como** visitante interesado, **quiero** enviar un mensaje y saber que se recibió, **para** iniciar una conversación profesional.

**Criterios de aceptación**

```gherkin
Escenario: Envío exitoso
  Dado que completo nombre, email, motivo y mensaje con datos válidos y acepto la política de privacidad
  Cuando envío el formulario
  Entonces recibo una confirmación visible y anunciada a lectores de pantalla
  Y el mensaje queda persistido con fecha y hora
  Y el responsable recibe una notificación por correo

Escenario: Validación en servidor
  Dado que envío un email con formato inválido o un mensaje de menos de 20 caracteres
  Cuando el servidor procesa la petición
  Entonces responde con error de validación
  Y el campo afectado muestra un mensaje asociado mediante aria-describedby
  Y el foco se mueve al primer campo con error
  Y ningún dato se pierde del formulario

Escenario: Validación del cliente como ayuda, no como autoridad
  Dado que desactivo JavaScript
  Cuando envío el formulario
  Entonces la validación del servidor sigue impidiendo datos inválidos

Escenario: Consentimiento obligatorio
  Dado que no marco la casilla de consentimiento
  Cuando intento enviar
  Entonces el envío se bloquea y se explica por qué es necesario el consentimiento

Escenario: Antispam sin fricción
  Dado que un bot completa el campo oculto del formulario
  Cuando se envía
  Entonces la petición se rechaza silenciosamente
  Y un humano que envía varias veces en un minuto recibe un mensaje de "espera un momento" en lugar de un error genérico

Escenario: Fallo de correo no pierde el mensaje
  Dado que el proveedor de correo falla
  Cuando se envía un mensaje válido
  Entonces el registro se conserva en la base de datos
  Y el error se registra sin incluir datos personales en el log

Escenario: Accesibilidad del formulario
  Dado que uso lector de pantalla
  Entonces cada campo tiene etiqueta asociada, los obligatorios se anuncian como tal
  Y los mensajes de error se anuncian sin depender solo del color
```

**Notas:** mecanismo decidido = backend propio con base de datos (D-07). Retención y borrado: P-05. Protección antispam concreta: P-04.

---

## US-08 · Descarga de CV

**Requisito:** REQ-08 · **Prioridad:** Must
**Como** reclutador, **quiero** descargar el CV en PDF, **para** compartirlo internamente o imprimirlo.

**Criterios de aceptación**

```gherkin
Escenario: Descarga disponible
  Dado que estoy en el inicio, en "Sobre mí" o en "Contacto"
  Entonces encuentro un enlace de descarga de CV
  Y al activarlo se descarga un PDF con nombre de archivo legible

Escenario: Enlace estable
  Dado que el CV se actualiza
  Cuando reemplazo el archivo
  Entonces la URL de descarga no cambia y los enlaces existentes siguen funcionando

Escenario: Accesibilidad del enlace
  Dado que uso teclado o lector de pantalla
  Entonces el enlace se anuncia como "Descargar CV en PDF"
```

---

## US-09 · Tema claro y oscuro

**Requisito:** REQ-09 · **Prioridad:** Must
**Como** visitante, **quiero** elegir el tema visual, **para** leer cómodamente según mi entorno.

**Criterios de aceptación**

```gherkin
Escenario: Preferencia del sistema por defecto
  Dado que no he elegido tema antes
  Cuando visito el sitio con el sistema en modo oscuro
  Entonces el sitio se muestra en tema oscuro sin parpadeo de tema claro al cargar

Escenario: Conmutación y persistencia
  Dado que cambio el tema con el control visible
  Cuando recargo la página o navego a otra sección
  Entonces se mantiene mi elección

Escenario: Contraste en ambos temas
  Dado que uso cualquier tema
  Entonces todo texto cumple contraste mínimo 4,5:1 y los componentes de interfaz 3:1
  Y el estado de foco es visible en ambos temas

Escenario: Control accesible
  Dado que uso lector de pantalla
  Entonces el control anuncia su estado actual y su acción
```

---

## US-10 · SEO técnico y metadatos

**Requisito:** REQ-10 · **Prioridad:** Must
**Como** autor, **quiero** que el sitio sea correctamente indexable y compartible, **para** aparecer bien en búsquedas y en enlaces compartidos.

**Criterios de aceptación**

```gherkin
Escenario: Metadatos únicos
  Dado que recorro todas las páginas públicas
  Entonces cada una tiene title único (≤ 60 caracteres) y meta description única (≤ 160 caracteres)

Escenario: Compartir en redes
  Dado que comparto una URL en una red social
  Entonces se muestra título, descripción e imagen Open Graph de 1200x630

Escenario: Indexación
  Dado que accedo a "/sitemap.xml"
  Entonces incluye todas las rutas públicas con su última modificación
  Y "/robots.txt" permite la indexación y referencia el sitemap
  Y cada página declara su canonical

Escenario: Datos estructurados
  Dado que el HTML de inicio se analiza
  Entonces contiene JSON-LD de tipo Person con nombre, rol, imagen y perfiles enlazados (sameAs)

Escenario: Idioma y estructura
  Dado que inspecciono el documento
  Entonces el atributo lang es "es-CO" y cada página tiene un único H1 con jerarquía de encabezados coherente

Escenario: Errores reales
  Dado que visito una ruta inexistente
  Entonces el servidor responde con estado HTTP 404 (no 200 con contenido de error)
```

---

## US-11 · Página 404 y estados del formulario

**Requisito:** REQ-11 · **Prioridad:** Should
**Como** visitante que llega a una URL rota, **quiero** una salida clara, **para** no abandonar el sitio.

**Criterios de aceptación**

```gherkin
Escenario: Página no encontrada
  Dado que visito una URL inexistente
  Entonces veo estado HTTP 404, un mensaje breve y enlaces a Inicio, Proyectos y Contacto
  Y la página conserva el encabezado y pie del sitio

Escenario: Error del servidor
  Dado que el backend del formulario no responde
  Cuando intento enviar
  Entonces veo un mensaje de error claro con un canal alternativo de contacto (email)

Escenario: Estados anunciados
  Dado que un estado (éxito o error) aparece dinámicamente
  Entonces se anuncia a tecnología de asistencia sin mover el foco de forma inesperada
```

---

## US-12 · Privacidad y tratamiento de datos

**Requisito:** REQ-12 · **Prioridad:** Must
**Como** visitante que envía un mensaje, **quiero** saber qué pasa con mis datos, **para** decidir con información.

**Criterios de aceptación**

```gherkin
Escenario: Política accesible antes del consentimiento
  Dado que estoy en "/contacto"
  Entonces hay un enlace visible a "/privacidad" junto a la casilla de consentimiento, antes de enviar

Escenario: Contenido mínimo de la política
  Dado que abro "/privacidad"
  Entonces se identifica el responsable del tratamiento, la finalidad, los datos recogidos, el plazo de conservación, la base legal y cómo ejercer derechos de acceso, corrección y supresión
  Y se muestra la fecha de última actualización

Escenario: Consentimiento no preseleccionado
  Dado que cargo el formulario
  Entonces la casilla de consentimiento está vacía por defecto
  Y el envío sin marcarla se bloquea con explicación

Escenario: Minimización
  Dado que reviso el formulario
  Entonces solo solicita nombre, email, motivo y mensaje
  Y no solicita documento de identidad, teléfono ni datos sensibles
```

---

# Fase 2 (Should / Could)

## US-13 · Blog / notas técnicas

**Requisito:** REQ-13 · **Prioridad:** Should (fase 2)
**Como** autor, **quiero** publicar notas técnicas en Markdown, **para** mostrar criterio y mantener el sitio actualizado.

**Criterios de aceptación**

```gherkin
Escenario: Listado de notas
  Dado que visito "/notas"
  Entonces veo las notas publicadas con título, fecha y resumen, ordenadas por fecha descendente
  Y las notas en borrador no son accesibles ni indexables

Escenario: Artículo
  Dado que abro una nota
  Entonces el contenido se renderiza desde Markdown con encabezados jerárquicos y código con contraste correcto
  Y la página tiene title, description y Open Graph propios

Escenario: Distribución
  Dado que accedo a "/notas/rss.xml"
  Entonces obtengo un feed válido con las últimas notas

Escenario: Sin promesas de cadencia
  Dado que el sitio muestra el blog
  Entonces no se anuncia una frecuencia de publicación que no se pueda sostener
```

## US-14 · Analítica respetuosa de la privacidad

**Requisito:** REQ-14 · **Prioridad:** Should (fase 2)
**Como** autor, **quiero** medir visitas y clics en contacto, **para** validar si el sitio cumple su objetivo.

**Criterios de aceptación**

```gherkin
Escenario: Sin cookies de seguimiento
  Dado que navego por el sitio
  Entonces no se instalan cookies de analítica ni se envía identificador persistente
  Y no se muestra banner de cookies

Escenario: Eventos mínimos
  Dado que interactúo con el sitio
  Entonces se registran: visita a caso de estudio, clic en "Ver proyectos", clic en "Hablemos", descarga de CV y envío de formulario

Escenario: Transparencia
  Dado que un visitante quiere saber qué se mide
  Entonces la política de privacidad lo describe en lenguaje claro
```

## US-15 · Testimonios reales

**Requisito:** REQ-15 · **Prioridad:** Could (fase 2)
**Como** cliente potencial, **quiero** leer opiniones verificables, **para** confiar en el trabajo.

**Criterios de aceptación**

```gherkin
Escenario: Solo testimonios autorizados
  Dado que existe un testimonio publicado
  Entonces incluye cita textual autorizada, nombre, rol o contexto y relación con el proyecto
  Y no existen testimonios genéricos sin fuente ni valoraciones inventadas

Escenario: Sin testimonios disponibles
  Dado que no hay testimonios reales
  Entonces la sección no se publica
```

## US-16 · Internacionalización ES/EN

**Requisito:** REQ-16 · **Prioridad:** Could (fase 3)
**Como** visitante internacional, **quiero** leer el sitio en inglés, **para** evaluar el perfil sin barrera de idioma.

**Criterios de aceptación**

```gherkin
Escenario: Rutas por idioma
  Dado que cambio a inglés
  Entonces navego a rutas "/en/..." con contenido completamente traducido (no parcial)
  Y cada página declara hreflang recíproco entre versiones

Escenario: Idioma por defecto
  Dado que accedo sin preferencia previa
  Entonces el sitio se sirve en español
```

---

# Requisitos no funcionales

| ID | Categoría | Requisito verificable |
|---|---|---|
| NFR-01 | Rendimiento | LCP < 2,5 s, INP < 200 ms y CLS < 0,1 en móvil (p75, red 4G simulada); imágenes en formato moderno con `srcset` y dimensiones explícitas; fuentes con `font-display: swap` y subset latino |
| NFR-02 | Accesibilidad | WCAG 2.2 AA en todas las páginas: contraste 4,5:1, foco visible, navegación completa por teclado, objetivos táctiles ≥ 24×24 px, landmarks, jerarquía de encabezados, `prefers-reduced-motion`, zoom 200 % sin pérdida de contenido |
| NFR-03 | SEO | HTML semántico, títulos y descripciones únicos, canonical, sitemap, robots, datos estructurados, URLs legibles sin parámetros innecesarios |
| NFR-04 | Seguridad | HTTPS con HSTS; cabeceras CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`; validación y saneamiento en servidor; límite de peticiones por IP; token antispam; sin secretos en el repositorio; dependencias auditadas |
| NFR-05 | Privacidad | Minimización de datos, retención definida y borrado efectivo, sin rastreadores de terceros en el MVP, datos personales fuera de logs, base de datos sin acceso público |
| NFR-06 | Compatibilidad | Últimas 2 versiones de Chrome, Edge, Firefox y Safari; iOS Safari 16+; Android Chrome; viewports de 320 px a 1920 px sin scroll horizontal |
| NFR-07 | Mantenibilidad | Contenido en archivos de datos/Markdown tipados; añadir un proyecto no requiere lógica nueva; lint, typecheck y tests obligatorios en CI; edición de un proyecto en < 30 min |
| NFR-08 | Disponibilidad | Sitio estático servido desde CDN; TTFB p95 < 1 s; página de error controlada; monitoreo de disponibilidad básico |
| NFR-09 | Localización | Idioma `es-CO`; fechas y formatos localizados; precios en COP si se publican |
| NFR-10 | Legal | Cumplimiento de Ley 1581 de 2012 y Decreto 1377 de 2013 (Colombia) para los datos del formulario |

---

## Requisitos que NO se especifican aquí

Decisiones de implementación (framework, ORM, proveedor de base de datos, estructura de carpetas, tipos de componentes) pertenecen a `arquitecto`, `diseno`, `frontend` y `backend`. Este documento define **qué** debe lograrse y **cómo se verifica**, no **cómo se construye**.
