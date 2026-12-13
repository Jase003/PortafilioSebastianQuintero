# 04 · Formulario de contacto y estados

**Producto:** Portafolio web profesional de Sebastián Quintero · **Versión:** 1.1 · **Fecha:** 2026-12-13
**Autor:** `diseno` · **Estado:** propuesto
**Fuente vinculante del contrato:** `docs/architecture/03-contratos-api.md` §4 (campos y límites), §5 (catálogo de errores), §7 (idempotencia y timeouts), §8 (rama sin JS); `shared/contact-contract.ts` es la fuente ejecutable.
**Pantalla:** `/contacto/` (H6). Página de confirmación sin JS: `/contacto/gracias/`.

> **Revisión 1.1 (2026-12-13).** Sincronización con la implementación cerrada, sin cambios de diseño: (1) una sola región `alert` activa — resumen y alerta global nunca coexisten; (2) honeypot oculto fuera de pantalla, nunca `display:none`; (3) el éxito sustituye el formulario pero conserva la cabecera y el `<h1>` de la página. El resto del documento (campos, límites y microcopy) no cambia.

> Regla de oro: el **código** es el contrato, el **mensaje** es presentación. El frontend mapea `code → microcopy` y **nunca** interpreta, compara ni muestra `error.message` del servidor. El servidor es la autoridad de validación; la validación del cliente es una ayuda (US-07).

---

## 1. Estructura del formulario

Orden de tabulación = orden visual = orden del DOM. Ningún campo oculto interrumpe el recorrido.

```text
H1: Hablemos
lead: [PENDIENTE: qué conviene contar en el mensaje]

[ texto de obligatoriedad: "Los campos con * son obligatorios" ]
[ (solo tras 422) resumen de errores — role="alert"; nunca junto a una alerta global ]

label "Nombre" *            input text      maxlength 80
label "Correo electrónico" * input email     maxlength 254

fieldset  "Motivo del mensaje" *            ← 3 radios
  ( ) Oferta de empleo o práctica
  ( ) Proyecto freelance
  ( ) Otro asunto

label "Servicio de interés"  select          (opcional)
label "Mensaje" *            textarea        160 px, contador 0/2000
[ ] Acepto la política de privacidad y el tratamiento de mis datos… *
[ Enviar mensaje ]          ← primario, 56 px en móvil
[ estado: envío / error / éxito — role="status" | role="alert" ]
```

**Orden de campos en el contrato:** `name`, `email`, `reason`, `serviceId`, `message`, `consent`. El orden visual sigue el contrato para que un error del servidor se pueda señalar sin ambigüedad.

### 1.1 Campos

| # | Campo (`name`) | Tipo | Etiqueta visible | Obligatorio | `autocomplete` | `inputmode` | `maxlength` | Atributos adicionales |
|---|---|---|---|---|---|---|---|---|
| 1 | `name` | `<input type="text">` | Nombre | Sí | `name` | `text` | 80 | `minlength` no se usa (la ayuda da el mínimo); `spellcheck="false"` |
| 2 | `email` | `<input type="email">` | Correo electrónico | Sí | `email` | `email` | 254 | `autocapitalize="none"`, `spellcheck="false"` |
| 3 | `reason` | 3 × `<input type="radio">` | Motivo del mensaje | Sí | — | — | — | `fieldset` + `legend`; valores `job`, `freelance`, `other` |
| 4 | `serviceId` | `<select>` | Servicio de interés | No | `off` | — | — | Opción vacía "No lo sé todavía"; valores = `Service.id` |
| 5 | `message` | `<textarea> rows="7"` | Mensaje | Sí | `off` | — | 2000 | `spellcheck="true"`; alto mínimo 160 px |
| 6 | `consent` | `<input type="checkbox">` | Acepto la política de privacidad y el tratamiento de mis datos | Sí | — | — | — | Sin preselección; enlace a `/privacidad/` dentro de la etiqueta |
| — | `website` | `<input type="text">` | (oculto) | No | `off` | — | 100 | Honeypot: `tabindex="-1"`, `aria-hidden`, contenedor fuera de pantalla |
| — | `policyVersion` | `<input type="hidden">` | — | Sí | — | — | — | Valor = `PrivacyPolicy.version` (`YYYY-MM-DD`) |

Cabecera `Idempotency-Key`: generada en el cliente al montar (`crypto.randomUUID()`), **no** es un campo del formulario y **no** se prerenderiza (contrato §4, nota 3).

### 1.2 Etiquetas, ayudas y límites visibles

| Campo | Texto de ayuda (`aria-describedby`) | Límite visible |
|---|---|---|
| `name` | "Como quieres que te llame." | `maxlength=80` (sin contador: no se alcanza en uso real) |
| `email` | "Ahí te responderé." | `maxlength=254` (sin contador) |
| `reason` | "Elige la opción que mejor describa tu mensaje." | — |
| `serviceId` | "Opcional. Solo aplica a proyectos freelance." | — |
| `message` | "Cuéntame qué necesitas, para cuándo y qué has intentado. Mínimo 20 caracteres." | Contador "0 / 2000" alineado a la derecha, `--text-xs`, `--text-secondary`, `aria-hidden="true"` (no genera ruido en lector) |
| `consent` | "Puedes leer qué hago con tus datos antes de enviar." | Enlace "política de privacidad" con aviso "(se abre en una nueva pestaña)" |

Regla: el contador del mensaje se actualiza en cada pulsación pero **no** es una región viva. Solo se anuncia cuando queda a menos de 100 caracteres del máximo: `role="status"` con "Quedan 100 caracteres" (una vez por umbral, no en cada tecla).

### 1.3 Honeypot (invisible, sin fricción)

```html
<div class="hp" aria-hidden="true">
  <label for="website">No completes este campo</label>
  <input id="website" name="website" type="text" tabindex="-1" autocomplete="off" maxlength="100" />
</div>
```

- Técnica de ocultación: contenedor `position:absolute` desplazado fuera de pantalla (por ejemplo `left:-9999px`), `width:1px; height:1px; overflow:hidden; white-space:nowrap;`. `clip-path:inset(50%)` es una alternativa equivalente. **Prohibido** `display:none`/`visibility:hidden` (los bots suelen saltarlos).
- No es enfocable, no se anuncia (`aria-hidden="true"` en el contenedor), no recibe foco por clic.
- Si llega relleno, el servidor responde `200` sintético: el usuario (bot) ve el mismo éxito. El frontend **no** hace nada especial: trata el `200` como éxito.
- `formElapsedMs`: se calcula en el envío (`performance.now()` − instante de montaje, redondeado a entero) y se envía como número. No se muestra ni se valida en cliente. Si el servidor descarta silenciosamente por `< 2500 ms`, el visitante ve éxito: comportamiento aceptado por contrato.

---

## 2. Validación en el cliente (ayuda, no autoridad)

| Momento | Qué ocurre |
|---|---|
| Al escribir | Solo el contador del mensaje. Sin errores en caliente |
| Al salir del campo (`blur`, si fue tocado) | Se valida **ese** campo con el esquema compartido (`ContactRequestSchema`); si falla, aparece su mensaje y `aria-invalid="true"` |
| Al corregir un campo con error | El error se retira en cuanto el valor vuelve a ser válido, sin esperar al `blur` |
| Al enviar | Se validan todos los campos visibles. Si hay errores: resumen + foco al primero. Si todo es válido: se envía |
| Nunca | No se deshabilita el botón "Enviar" por datos incompletos (el usuario debe poder enviar y entender qué falta) |

**Precedencia de códigos por campo** (si concurren): `required` → `too_short` → `too_long` → `invalid_characters` → `invalid_format` → `invalid_value` → `consent_required`. Un campo muestra **un** mensaje a la vez (el primero según esta precedencia).

El formulario lleva `novalidate`: los mensajes nativos del navegador son inconsistentes entre navegadores y no se pueden asociar con `aria-describedby`. Los atributos `required`, `type`, `maxlength` y `pattern` se mantienen por semántica y por el caso sin JS, donde el servidor es la autoridad.

**Sin duplicar reglas:** los límites y el patrón de `serviceId` provienen de `CONTACT_LIMITS` y del esquema compartido. El frontend no redefine números.

---

## 3. Microcopy de error por código de campo

Todos los mensajes están en `es-CO`, tutean, empiezan por mayúscula y terminan en punto. No repiten el valor enviado (el contrato prohíbe reflejar entrada).

### 3.1 `name` — Nombre

| Código | Texto exacto |
|---|---|
| `required` | "Escribe tu nombre." |
| `too_short` | "El nombre debe tener al menos 2 caracteres." |
| `too_long` | "El nombre no puede superar los 80 caracteres." |
| `invalid_characters` | "El nombre no puede incluir los símbolos < ni >." |
| `invalid_format` | "Revisa el nombre: hay caracteres que no se pueden usar." (caso defensivo: el contrato no lo emite para este campo) |
| `invalid_value` | "Revisa el nombre." |
| `consent_required` | — (no aplica) |

### 3.2 `email` — Correo electrónico

| Código | Texto exacto |
|---|---|
| `required` | "Escribe tu correo electrónico." |
| `invalid_format` | "Escribe un correo válido, por ejemplo nombre@dominio.com." |
| `too_long` | "El correo no puede superar los 254 caracteres." |
| `too_short` | "Escribe un correo válido." (defensivo) |
| `invalid_characters` | "Revisa el correo: hay caracteres que no se pueden usar." (defensivo) |
| `invalid_value` | "Revisa el correo." (defensivo) |
| `consent_required` | — |

### 3.3 `reason` — Motivo del mensaje

| Código | Texto exacto |
|---|---|
| `required` | "Elige el motivo de tu mensaje." |
| `invalid_value` | "Elige una de las opciones disponibles." |
| Resto de códigos | "Revisa el motivo del mensaje." (defensivo) |

El error del grupo se asocia al `fieldset` con `aria-describedby` y se muestra a continuación del último radio.

### 3.4 `serviceId` — Servicio de interés

| Código | Texto exacto |
|---|---|
| `invalid_format` | "El servicio seleccionado no es válido. Elige uno de la lista." |
| `too_long` | "El servicio seleccionado no es válido. Elige uno de la lista." |
| `required` | — (el campo es opcional) |
| Resto | "Revisa el servicio seleccionado." (defensivo) |

### 3.5 `message` — Mensaje

| Código | Texto exacto |
|---|---|
| `required` | "Escribe tu mensaje." |
| `too_short` | "El mensaje debe tener al menos 20 caracteres." |
| `too_long` | "El mensaje no puede superar los 2000 caracteres." |
| `invalid_characters` | "Revisa el mensaje: hay caracteres que no se pueden usar." (defensivo) |
| `invalid_format` | "Revisa el mensaje." (defensivo) |
| `invalid_value` | "Revisa el mensaje." (defensivo) |
| `consent_required` | — |

### 3.6 `consent` — Consentimiento

| Código | Texto exacto |
|---|---|
| `consent_required` | "Marca esta casilla para que podamos tratar tus datos y responderte." |
| Resto | "Revisa el consentimiento." (defensivo) |

Nota: si el servidor devuelve `consent: "consent_required"` **dentro de `422 validation_error`**, se muestra junto a la casilla y también en el resumen. Si el servidor devuelve `422 consent_required` como `error.code` global, se usa el mismo texto junto a la casilla (ver §3.7).

### 3.7 Códigos globales (nivel de formulario)

| HTTP | `error.code` | Dónde se muestra | Texto exacto | Acción ofrecida |
|---|---|---|---|---|
| 400 | `malformed_body` | Alerta sobre el botón | "No pudimos leer el formulario. Recarga la página e inténtalo de nuevo." | "Recargar" (enlace a la misma ruta) |
| 400 | `invalid_format` de `Idempotency-Key` | Alerta sobre el botón | "No pudimos procesar el envío. Recarga la página e inténtalo de nuevo." (mensaje genérico; el detalle técnico no se muestra) | "Recargar" |
| 403 | `forbidden_origin` | Alerta | "Este formulario no puede enviarse desde esta página. Escríbeme a [correo]." | `mailto` |
| 404 | `not_found` | Alerta | "El formulario no está disponible. Escríbeme a [correo]." | `mailto` |
| 405 | `method_not_allowed` | Alerta | "No pudimos procesar el envío. Recarga la página e inténtalo de nuevo." | "Recargar" |
| 413 | `payload_too_large` | Alerta | "El contenido enviado es demasiado grande. Revisa que no hayas pegado texto muy largo." | "Revisar mensaje" (foco al campo) |
| 415 | `unsupported_media_type` | Alerta | "No pudimos procesar el envío. Recarga la página e inténtalo de nuevo." | "Recargar" |
| 422 | `validation_error` | Resumen + campos | "Revisa los campos marcados." (título del resumen: "Revisa estos campos") | Enlaces a cada campo |
| 422 | `consent_required` | Casilla + resumen | "Marca esta casilla para que podamos tratar tus datos y responderte." | Foco a la casilla |
| 429 | `rate_limited` | Alerta | "Recibí varios envíos seguidos. Espera {n} segundos antes de volver a intentarlo." (o "{n} minutos" si n ≥ 60) | Botón con `aria-disabled` y cuenta atrás |
| 500 | `internal_error` | Alerta | "Algo falló de nuestro lado. Escríbeme directamente a [correo]." | `mailto` + "Reintentar" |
| 503 | `service_unavailable` | Alerta | "El formulario no está disponible ahora mismo. Escríbeme directamente a [correo]." | `mailto` + "Reintentar" |
| — | Error de red o timeout (10 s) | Alerta | "No pudimos conectar con el servidor. Revisa tu conexión y vuelve a intentarlo." | "Reintentar" |
| 401 | `unauthorized` | No aplica al público | — | — |

El `[correo]` se sustituye por `Profile.publicEmail` como enlace `mailto:` con texto visible del correo (nunca "haz clic aquí").

**Referencia de error (opcional, solo 500/503):** línea `--text-xs` `--text-secondary` con "Referencia: {requestId}". Permite al visitante reportar el fallo sin exponer datos. No se muestra en 4xx de validación.

---

## 4. Resumen de errores y foco

Al recibir `422` (o al detectar errores en cliente antes de enviar):

1. Se renderiza `ErrorSummary` **encima del formulario** (después del `lead`, antes del primer campo), con:
   - `<h2>` "Revisa estos campos" y `tabindex="-1"`;
   - `<p>` "Hay {n} campos que necesitan corrección." (singular: "Hay 1 campo que necesita corrección.");
   - `<ul>` de enlaces `#campo` con "Etiqueta del campo: mensaje exacto del campo".
2. El contenedor tiene `role="alert"` para que se anuncie en el momento en que aparece.
3. **El foco va al primer campo inválido**, no al resumen (US-07). Al recibir el foco, el lector anuncia etiqueta + mensaje por `aria-describedby`. Es una decisión consciente: se acepta el posible doble anuncio a cambio de cumplir el criterio literal y dejar al usuario en el campo que debe corregir.
4. Los valores introducidos se conservan íntegros (incluidos los que el servidor rechazó).
5. Los mensajes por campo **no** son regiones vivas: se anuncian al enfocar el campo. Solo el resumen y la alerta global son `role="alert"`, y **nunca se renderizan a la vez** (§8).
6. Si el usuario corrige todos los campos, el resumen se retira al siguiente envío correcto o al primer cambio que deje cero errores visibles.

Sin errores, no se renderiza resumen ni espacio reservado: el formulario no "salta".

---

## 5. Estados de envío

```text
        ┌────────────── 422 ──────────────┐
        │                                 ▼
idle ──submit──▶ submitting ──200──▶ success
        ▲            │  │
        │            │  ├─429──▶ throttled ──(espera)──▶ idle
        │            │  ├─5xx/red──▶ failed ──(reintentar)──▶ submitting
        │            │  └─400/403/404/405/413/415──▶ failed (sin reintento útil)
        └──(editar)──┴──── invalid ◀──422──┘
```

| Estado | Cambios en la UI | Anuncio | Foco |
|---|---|---|---|
| `idle` | Formulario habilitado, botón "Enviar mensaje" | — | Donde el usuario esté |
| `validating` | Mensaje por campo tras `blur` | `aria-describedby` al enfocar | No se mueve |
| `submitting` | Botón "Enviando…" con indicador de 16 px `aria-hidden`, `aria-disabled="true"` (**no** `disabled`: mantiene el foco y el anuncio), `aria-busy="true"` en `<form>`; los campos de texto pasan a `readonly` (no `disabled`, para no perder el foco ni los valores); select y checkbox se dejan como están | `role="status"` "Enviando mensaje…" | Permanece en el botón (que ahora muestra "Enviando…") |
| `invalid` | Resumen `role="alert"` + mensajes por campo | Alerta automática | Al **primer campo inválido** |
| `throttled` | Alerta `role="alert"`; botón con `aria-disabled="true"` y cuenta atrás visible en su etiqueta ("Espera 00:42"); ignora activaciones sin perder el foco | Alerta + un único `role="status"` cuando se habilita de nuevo: "Ya puedes volver a enviar el mensaje." | Se queda donde está |
| `failed` | Alerta `role="alert"` con canal alternativo; botón vuelve a "Enviar mensaje"; aparece "Reintentar" (usa la **misma** `Idempotency-Key`) | Alerta automática | No se mueve |
| `success` | El formulario se sustituye por el bloque de confirmación; **la cabecera y el `<h1>` de la página permanecen** | `role="status"` en el bloque de confirmación | Al `<h2>` de confirmación (`tabindex="-1"`) |

**Detalles de `submitting`**

- Se bloquea el doble envío con `aria-disabled` (ignorando la segunda activación) y con la `Idempotency-Key` (el servidor deduplica si se repite).
- Timeout del cliente: 10 s (`AbortController`). Al vencer → `failed` con el texto de red.
- No se vacía ningún campo durante el envío.
- No se usa un `overlay` bloqueante ni un diálogo: el formulario sigue legible.

**Detalles de `throttled`**

- `retryAfterSeconds` se formatea en `es-CO`: "42 segundos" / "1 minuto y 5 segundos" (máximo, dos unidades). La cuenta atrás visible usa `mm:ss`.
- La cuenta atrás es visual; **no** se anuncia cada segundo. Solo el mensaje inicial (`role="alert"`) y el aviso final (`role="status"`).
- El botón se habilita automáticamente al llegar a cero; no se exige recargar.

**Detalles de `failed`**

- El mensaje del usuario nunca se pierde: los campos se conservan tal cual.
- "Reintentar" es un botón secundario (no un segundo botón primario).
- En 500/503 el canal alternativo (`mailto`) es un enlace de texto, no un botón de acento.
- Un error de validación **no** es un fallo de servicio: no se ofrece correo alternativo, se ofrece corregir.

---

## 6. Éxito

### 6.1 Éxito con JS (bloque en la página)

El bloque se renderiza **en el lugar del formulario**, dentro del contenedor de la página: la cabecera y el `<h1>` no se desmontan ni cambian. El formulario desaparece; la página sigue siendo la misma.

```text
[H2 "Mensaje enviado"]  (foco al recibirlo)
▸ role="status": "Tu mensaje se guardó correctamente."
▸ "Gracias, {name}. Recibí tu mensaje el {13 de diciembre de 2026, 13:04} y te responderé a {email} [PENDIENTE: plazo]."
▸ (si duplicate=true) "Ya tenía registrado este mismo mensaje, así que no se envió dos veces."
[ Ver proyectos ]  ← primario
[ Volver al inicio ] · [ Escribir otro mensaje ]   ← enlaces secundarios
```

- El bloque sustituye **únicamente al formulario**, nunca a la página, y solo si se recibió `200`, es decir, después de `COMMIT` en el servidor (ADR-011). Nunca se confirma antes.
- Fecha y hora con `Intl.DateTimeFormat('es-CO', { dateStyle:'long', timeStyle:'short' })` y `<time datetime="…">`.
- No se muestra `submissionId` (opaco y sin utilidad para el visitante).
- "Escribir otro mensaje" remonta el formulario con una `Idempotency-Key` nueva.
- El plazo de respuesta es un dato real del autor: `[PENDIENTE]` hasta que se defina. Prohibido inventar "24 horas" o "2 días hábiles".

### 6.2 `/contacto/gracias/` (rama sin JS)

- Destino del `303 See Other` del contrato §8. Página estática, `noindex`, fuera del sitemap.
- Contenido: H1 "Mensaje recibido", "Gracias. Guardé tu mensaje y te responderé a la dirección que indicaste.", "Te responderé [PENDIENTE: plazo].", enlaces "Ver proyectos" (primario), "Volver al inicio", correo directo.
- No conoce el nombre ni el contenido (no hay estado): redacción neutra.
- Si se entra directamente sin envío previo, el texto sigue siendo correcto (no afirma que se envió algo en esta sesión).

---

## 7. Rama sin JavaScript

| Caso | Respuesta del servidor | Lo que ve el visitante |
|---|---|---|
| Envío válido | `303` → `/contacto/gracias/` | Página de confirmación |
| Error de validación | `422` + HTML mínimo | Título "No pudimos enviar tu mensaje", lista de errores del catálogo y enlace "Volver al formulario" (`javascript:history.back()` no se usa: es un enlace a `/contacto/`) |
| Honeypot rellenado | `303` → gracias | Igual que un envío válido (descarte silencioso) |
| Rate limit | `429` + HTML mínimo | "Recibí varios envíos seguidos. Espera {n} segundos…" |
| Servicio caído | `503` + HTML mínimo | "El formulario no está disponible…" + correo alternativo |

Requisitos del formulario sin JS:

- `<form method="post" action="https://api.[DOMINIO]/api/contact" enctype="application/x-www-form-urlencoded" novalidate>`.
- Todos los campos con `name` correcto; los radios usan el mismo `name="reason"` con `value` del enum; `consent` con `value="on"`; `policyVersion` como `<input type="hidden">`.
- El botón es `<button type="submit">`, no un enlace.
- No hay campos generados solo por JS: el formulario prerenderizado contiene todo lo necesario.
- El HTML de error del servidor no incluye valores enviados; el navegador conserva los del usuario al volver atrás.
- `form-action` de la CSP incluye el origen del API y `'self'` (contrato §8).

---

## 8. Mapa de anuncios (ARIA)

| Región | Rol | Cuándo | Contenido |
|---|---|---|---|
| Resumen de errores | `role="alert"` + `tabindex="-1"` | Tras `422` con campos | "Revisa estos campos" + lista |
| Alerta global del formulario | `role="alert"` | 429, 5xx, red, 400/403/404/413/415 | Un párrafo con el texto de §3.7 |
| Estado de envío | `role="status"` (`aria-live="polite"`) | `submitting`, éxito, fin de espera 429 | "Enviando mensaje…", "Tu mensaje se guardó correctamente.", "Ya puedes volver a enviar el mensaje." |
| Mensaje por campo | Sin región viva | Al aparecer | Se anuncia vía `aria-describedby` al enfocar el campo |
| Contador del mensaje | `role="status"` solo en el umbral de 100 restantes | Al cruzar el umbral | "Quedan 100 caracteres" |
| `aria-busy` | En `<form>` | Durante `submitting` | `true` |

Reglas: **una sola región `alert` activa a la vez**. Si hay errores de campo, se renderiza únicamente el resumen (la alerta global no aparece); la alerta global solo se usa cuando no hay errores de campo que listar. Las regiones se vacían al reintentar para que el lector vuelva a anunciar; no se usa `aria-live="assertive"` manual (se usa `role="alert"`).

---

## 9. Señales que no dependen del color

| Estado | Señal textual | Señal de forma | Señal de icono | Señal ARIA |
|---|---|---|---|---|
| Campo con error | Mensaje bajo el campo | Borde 2 px + fondo `--bg-surface` | `alert` 16 px | `aria-invalid="true"`, `aria-describedby` |
| Error global | Alerta con título y párrafo | Barra izquierda de 4 px | `alert` | `role="alert"` |
| Éxito | "Tu mensaje se guardó correctamente." | Barra izquierda de 4 px | `check` | `role="status"` |
| Envío en curso | "Enviando…" en el botón | Botón con `aria-disabled` | Indicador 16 px (decorativo) | `aria-busy` |
| Campo obligatorio | Asterisco + leyenda previa | — | — | `required`, `aria-required` |
| Espera 429 | Cuenta atrás en texto | Botón con `aria-disabled` | — | `role="alert"` |

Ningún estado se comunica solo con color: siempre hay texto como mínimo, y en los estados de campo también icono y borde.

---

## 10. Preselección por URL

| Parámetro | Efecto | Validación |
|---|---|---|
| `?motivo=job\|freelance\|other` | Marca el radio correspondiente | Fuera del enum → se ignora (nadie ve un error por una URL) |
| `?servicio=<id>` | Selecciona el `<option>` si `motivo=freelance` **y** el id existe en el catálogo | Formato inválido o id desconocido → se ignora |
| Ambos | Se aplican juntos | — |

- La preselección no marca la casilla de consentimiento (nunca se preselecciona, US-12).
- La preselección no dispara validación ni muestra errores.
- Los parámetros se limpian de la URL tras aplicarlos (`history.replaceState`), para que recargar no repita la preselección ni se comparta una URL "a medias".
- CTA de servicios: `/contacto/?motivo=freelance&servicio=<serviceId>`, exactamente como define `02-modelo-datos.md` §10.3.

---

## 11. Contrato de accesibilidad del formulario

| Requisito | Implementación | Verificación |
|---|---|---|
| Etiqueta visible por campo | `<label for="…">` siempre; el placeholder no sustituye | axe: `label` |
| Obligatoriedad | `required` + `aria-required="true"` + leyenda "Los campos con * son obligatorios" | Lectura con NVDA/VoiceOver |
| Error asociado | `aria-describedby="ayuda-campo error-campo"` (solo incluye el id de error cuando existe) | Inspección + axe |
| Estado inválido | `aria-invalid="true"` solo en el campo con error | axe |
| Grupo de radios | `fieldset` + `legend`; error referenciado desde el `fieldset` | Teclado con flechas |
| Foco al primer error | Tras `422`, foco al primer campo inválido en orden del DOM | Prueba manual |
| Valores conservados | React controlled form; nunca `reset()` en error | Prueba manual |
| Consentimiento | Sin preselección; enlace a privacidad junto a la casilla | Inspección |
| Objetivos táctiles | Campos 44 px de alto; checkbox con etiqueta de ≥44 px; botón 56 px en móvil | Medición en DevTools |
| Zoom 200 % | Sin scroll horizontal; el textarea crece con el texto | Prueba a 200 % |
| Sin color como única señal | Ver §9 | Revisión visual en ambos temas |
| Anti-spam invisible | Honeypot no enfocable ni anunciado | Teclado: nunca recibe foco |

---

## 12. Checklist de verificación (para `qa`)

1. Con JS: envío válido → bloque de éxito con `role="status"` y foco en el H2; fila persistida.
2. Doble clic rápido → un solo mensaje (idempotencia + botón con `aria-disabled` que ignora la segunda activación).
3. Envío con nombre de 1 carácter → error `too_short`, foco al campo, valor conservado.
4. Mensaje de 19 caracteres → `too_short` con el texto exacto.
5. Mensaje de 2001 caracteres → bloqueado por `maxlength`; pegando por consola → `too_long` del servidor.
6. Email sin dominio → `invalid_format` con el ejemplo.
7. Sin motivo → `required` del grupo; el error se anuncia al entrar al `fieldset`.
8. Sin consentimiento → `consent_required` junto a la casilla y en el resumen; no se envía.
9. 6 envíos en 10 minutos → `429` con cuenta atrás, sin error genérico; el botón se rehabilita solo.
10. API caída (bloqueo de red) → alerta con `mailto` visible y datos intactos.
11. Timeout de 10 s → mensaje de red + "Reintentar" con la misma clave.
12. Sin JS: válido → 303 a `/contacto/gracias/`; inválido → HTML con la lista de errores; sin pérdida de datos al volver.
13. Honeypot relleno por script → 200 y ninguna fila nueva.
14. Ambos temas: contraste de borde de error (5,63:1 en oscuro), icono y texto visibles; anillo de foco visible en todos los controles.
15. Lector de pantalla: no se anuncia el campo trampa; el resumen se anuncia una sola vez; el contador no interrumpe la escritura.
16. `?motivo=freelance&servicio=landing-page` → motivo y servicio preseleccionados, casilla vacía, sin errores.
17. `?servicio=<id-inexistente>` → sin preselección y sin mensaje de error.
18. Los textos de esta especificación coinciden literalmente con los implementados (comparación uno a uno).
