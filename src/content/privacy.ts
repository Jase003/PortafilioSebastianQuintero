import type { PrivacyPolicy } from './types'

/**
 * Política de privacidad versionada. La versión se envía con el consentimiento
 * del formulario (policyVersion) y queda registrada junto al mensaje.
 */
export const privacyPolicy: PrivacyPolicy = {
  version: '2026-12-13',
  updatedAt: '2026-12-13',
  controller: '[PENDIENTE: nombre completo y documento de identificación del responsable]',
  purpose:
    'Atender mensajes enviados desde el formulario de contacto del sitio, responder solicitudes de empleo o de servicios y mantener el registro mínimo necesario para demostrar el consentimiento.',
  dataCollected: [
    'Nombre',
    'Correo electrónico',
    'Motivo del contacto (empleo, freelance u otro)',
    'Servicio de interés, cuando aplica',
    'Contenido del mensaje',
    'Fecha y hora de envío, versión de la política aceptada y estado de la notificación',
  ],
  legalBasis:
    'Consentimiento expreso del titular al marcar la casilla del formulario (Ley 1581 de 2012 y Decreto 1377 de 2013, Colombia).',
  retention: '12 meses desde el envío, con purga automatizada y borrado a solicitud del titular.',
  rights:
    'El titular puede conocer, actualizar, rectificar y solicitar la supresión de sus datos, así como revocar el consentimiento, escribiendo al canal de contacto indicado en esta política.',
  contactChannel: '[PENDIENTE: correo de privacidad]',
  sections: [
    {
      id: 'finalidad',
      title: 'Para qué se usan los datos',
      body: 'Los datos del formulario se usan únicamente para leer el mensaje y responderlo. No se usan para perfilamiento, publicidad ni se venden ni ceden a terceros, salvo los encargados técnicos necesarios para operar el sitio (alojamiento, base de datos y envío de correo).',
    },
    {
      id: 'almacenamiento',
      title: 'Dónde se almacenan',
      body: 'Los mensajes se guardan en una base de datos administrada por el responsable del sitio, accesible solo con credenciales privadas. El correo de notificación se envía mediante un proveedor transaccional. No se registran direcciones IP ni agentes de usuario crudos.',
    },
    {
      id: 'retencion',
      title: 'Cuánto tiempo se conservan',
      body: 'Los mensajes se conservan durante 12 meses desde su recepción. Después se eliminan de forma automática mediante un proceso programado. Si el titular solicita la supresión antes, se elimina el registro y se confirma por correo.',
    },
    {
      id: 'derechos',
      title: 'Cómo ejercer los derechos',
      body: 'El titular puede solicitar acceso, corrección o supresión de sus datos escribiendo al canal de contacto. La solicitud se atiende en los plazos legales aplicables y no requiere justificar el motivo.',
    },
    {
      id: 'cookies',
      title: 'Cookies y medición',
      body: 'El sitio no usa cookies de analítica ni rastreadores de terceros. Solo se guarda en el navegador la preferencia de tema claro u oscuro, que no identifica al visitante y puede borrarse desde la configuración del navegador.',
    },
    {
      id: 'cambios',
      title: 'Cambios en esta política',
      body: 'Si cambia la finalidad, el proveedor de datos o el plazo de conservación, se publicará una nueva versión con fecha actualizada. La versión aceptada en cada envío queda registrada junto al mensaje correspondiente.',
    },
  ],
}
