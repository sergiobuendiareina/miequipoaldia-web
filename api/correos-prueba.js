// Correos automáticos durante el mes de prueba (lo lanza Vercel cada mañana).
//   bienvenida  -> la primera vez que un entrenador ha entrado: cómo ponerla en la pantalla de inicio (con fotos),
//                  pasar el enlace al grupo y estrenar convocatoria/Modo partido. Solo clubes dados de alta desde el 11-11-2026.
// (La bienvenida es la invitación que ya sale al dar de alta el club.)
//   sin_uso     -> si ningún entrenador ha abierto la app en una semana: ofrecer ayuda
//   quedan7     -> cuando quedan 7 días o menos: lo que lleva hecho + cómo pagar (Bizum o transferencia, que conteste al correo)
//   ultimo_dia  -> el último día: si no paga, no podrá entrar hasta que Sergio marque el pago
//   invita      -> desde el día 10, si lo están usando: su enlace para invitar a otro míster (10 % para el
//                  invitado, 20 % para ellos por cada club que pague). Empieza el 16-11-2026.
// Nunca se manda más de un correo al mismo club en 3 días.
// Cada correo sale una sola vez por club (se apunta en clubes.correos).
// Variables de entorno en Vercel:
//   RESEND_API_KEY    -> para enviar
//   EMAIL_REMITENTE   -> p. ej. "Sergio · Mi Equipo Al Día <hola@miequipoaldia.com>" (dominio verificado en Resend).
//                        Sin ella, MODO PRUEBA: todos los correos te llegan a ti (AVISO_EMAIL) para revisarlos.
//   CRON_SECRET       -> (opcional) protege la dirección; Vercel la manda sola en el cron
const { rest, plazasFundadorLibres } = require('./_pagos')

const DIA = 86400000
const RESPONDER = 'miequipoaldia@gmail.com'
const hoy = () => new Date(new Date().toISOString().slice(0, 10))
const dias = (a, b) => Math.round((a - b) / DIA)

function plantilla(tipo, c, d) {
  const url = `https://www.miequipoaldia.com/${c.slug}/`
  const quien = c.nombre_corto || c.nombre
  const firma = '\n\nUn saludo,\nSergio\nMi Equipo Al Día\n\n(Si tienes cualquier duda, responde a este correo: me llega a mí.)'
  if (tipo === 'sin_uso') {
    return {
      asunto: `¿Te ayudo a arrancar con la app de ${quien}?`,
      texto: `Hola, míster:\n\nHe visto que llevas unos días sin entrar en la app de ${c.nombre}. Es normal: al principio cuesta encontrar el momento.\n\nSi quieres, contéstame a este correo con lo que más te cueste (la plantilla, los entrenos, la convocatoria…) y te lo dejo preparado yo. Y si prefieres verlo primero, en la demo puedes tocar todo sin miedo: https://www.miequipoaldia.com/demo/\n\nTu app: ${url}${firma}`,
    }
  }
  if (tipo === 'quedan7') {
    const hecho = [
      d.entrenos && `${d.entrenos} entreno${d.entrenos > 1 ? 's' : ''} con lista`,
      d.convocatorias && `${d.convocatorias} convocatoria${d.convocatorias > 1 ? 's' : ''}`,
      d.partidos && `${d.partidos} partido${d.partidos > 1 ? 's' : ''} apuntado${d.partidos > 1 ? 's' : ''}`,
    ].filter(Boolean)
    const precio = d.precio
    return {
      asunto: `Te quedan ${d.quedan} día${d.quedan === 1 ? '' : 's'} de prueba en ${quien}`,
      texto: `Hola, míster:\n\nTu mes de prueba de ${c.nombre} termina el ${new Date(c.prueba_hasta).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}.\n\n${hecho.length ? `En este mes llevas ${hecho.join(', ')}. ` : ''}Para seguir usándola toda la temporada es un único pago de ${precio.texto} hasta el 30 de junio, sin renovaciones automáticas${precio.nota ? ` (${precio.nota})` : ''}.\n\nSe puede pagar por Bizum o por transferencia: respóndeme a este correo diciéndome cuál prefieres y te paso los datos.\n\nSi no sigues, la parte pública (inicio, liga y equipo) sigue funcionando y no se borra nada.${firma}`,
    }
  }
  if (tipo === 'ultimo_dia') {
    const cuando = d.quedan === 0 ? 'hoy' : 'mañana'
    return {
      asunto: `${cuando === 'hoy' ? 'Hoy' : 'Mañana'} termina tu prueba de ${quien}`,
      texto: `Hola, míster:\n\n${cuando === 'hoy' ? 'Hoy es el último día' : 'Mañana es el último día'} de tu mes de prueba de ${c.nombre}.\n\nSi no se ha pagado la temporada, a partir de entonces no podrás entrar a gestionar el equipo (jugadores, partidos, entrenos, convocatorias…) hasta que confirme tu pago. No se borra nada: en cuanto lo active, lo tienes todo como lo dejaste.\n\nEs un único pago de ${d.precio.texto} hasta el 30 de junio${d.precio.nota ? ` (${d.precio.nota})` : ''}. Se puede pagar por Bizum o por transferencia: respóndeme a este correo diciéndome cuál prefieres y te paso los datos.\n\nTu app: ${url}${firma}`,
    }
  }
  if (tipo === 'bienvenida') {
    const IMG = 'https://www.miequipoaldia.com/assets/correo'
    const texto = `Hola, míster:\n\n¡Bienvenido a Mi Equipo Al Día! Ya estás dentro de la app de ${c.nombre}. Te dejo tres cosas para arrancar con buen pie:\n\n1) Ponla en la pantalla de inicio de tu móvil, así la abres como una app más (con el escudo del equipo):\n   · iPhone (Safari): botón Compartir (el cuadrado con la flecha) → «Añadir a pantalla de inicio».\n   · Android (Chrome): los tres puntos ⋮ arriba a la derecha → «Añadir a pantalla de inicio» o «Instalar aplicación».\n   Te adjunto las fotos paso a paso.\n\n2) Pasa el enlace del equipo al grupo de WhatsApp: jugadores y familias ven el calendario, la clasificación y las estadísticas sin crear cuenta. ${url}\n\n3) Prueba la convocatoria del próximo partido y, el día del partido, el Modo partido: goles, tarjetas y cambios desde la banda, y los minutos se cuentan solos.${firma}`
    const p = (t) => `<p style="margin:0 0 14px">${t}</p>`
    const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#0E1B2E;max-width:620px">
${p('Hola, míster:')}
${p(`¡Bienvenido a <b>Mi Equipo Al Día</b>! Ya estás dentro de la app de <b>${c.nombre}</b>. Te dejo tres cosas para arrancar con buen pie:`)}
<h3 style="margin:22px 0 8px;font-size:19px">1. Ponla en la pantalla de inicio de tu móvil</h3>
${p('Así la abres como una app más, con el escudo del equipo. Son tres toques:')}
<p style="margin:0 0 6px"><b>📱 iPhone (Safari):</b> botón Compartir (el cuadrado con la flecha ↑) → «Añadir a pantalla de inicio».</p>
<img src="${IMG}/instalar-iphone.jpg" alt="Pasos para añadir la app a la pantalla de inicio en iPhone" width="600" style="width:100%;max-width:600px;border-radius:12px;margin:6px 0 18px;display:block">
<p style="margin:0 0 6px"><b>🤖 Android (Chrome):</b> los tres puntos ⋮ arriba a la derecha → «Añadir a pantalla de inicio» o «Instalar aplicación».</p>
<img src="${IMG}/instalar-android.jpg" alt="Pasos para añadir la app a la pantalla de inicio en Android" width="600" style="width:100%;max-width:600px;border-radius:12px;margin:6px 0 18px;display:block">
<h3 style="margin:22px 0 8px;font-size:19px">2. Pasa el enlace al grupo del equipo</h3>
${p(`Jugadores y familias ven el calendario, la clasificación y las estadísticas sin crear cuenta: <a href="${url}" style="color:#1B7A43;font-weight:bold">${url}</a>`)}
<h3 style="margin:22px 0 8px;font-size:19px">3. Estrénala este fin de semana</h3>
${p('Haz la convocatoria del próximo partido y, el día del partido, usa el Modo partido: goles, tarjetas y cambios desde la banda, y los minutos se cuentan solos.')}
${p('Un saludo,<br>Sergio<br>Mi Equipo Al Día')}
<p style="margin:18px 0 0;font-size:13px;color:#5B6B7F">Si tienes cualquier duda, responde a este correo: me llega a mí.</p></div>`
    return {
      asunto: `Bienvenido a la app de ${quien} 👋`,
      texto,
      html,
      adjuntos: [
        { path: `${IMG}/instalar-iphone.jpg`, filename: 'instalar-en-iphone.jpg' },
        { path: `${IMG}/instalar-android.jpg`, filename: 'instalar-en-android.jpg' },
      ],
    }
  }
  if (tipo === 'invita') {
    const enlace = `https://www.miequipoaldia.com/?ref=${c.slug}#probar`
    return {
      asunto: `¿Conoces a otro míster? Os ahorráis los dos`,
      texto: `Hola, míster:\n\nVeo que le estás sacando partido a la app de ${c.nombre}, ¡me alegra mucho!\n\nSi conoces a otro entrenador (de tu club o de otro) al que le pueda venir bien, pásale tu enlace:\n${enlace}\n\nÉl tiene su mes gratis y un 10 % en su primera temporada, y tú un 20 % de descuento en tu próxima temporada por cada club que se apunte y pague (con 5, te sale gratis).\n\nTambién lo tienes en la app, en el apartado «Mi club» (botón «Invita a otro club»), para mandarlo directamente por WhatsApp.${firma}`,
    }
  }
  return null
}

async function contar(tabla, clubId, columna) {
  // Número de filas distintas por columna (partido_id, entreno_id…) de un club
  const r = await rest(`/rest/v1/${tabla}?select=${columna}&club_id=eq.${clubId}&limit=1000`)
  return Array.isArray(r.datos) ? new Set(r.datos.map((x) => x[columna])).size : 0
}

module.exports = async (req, res) => {
  const secreto = (process.env.CRON_SECRET || '').trim()
  if (secreto && req.headers.authorization !== `Bearer ${secreto}`) return res.status(401).json({ ok: false })

  const real = !!(process.env.EMAIL_REMITENTE || '').trim()
  const remitente = real ? process.env.EMAIL_REMITENTE.trim() : 'Mi Equipo Al Día <onboarding@resend.dev>'
  const aviso = (process.env.AVISO_EMAIL || RESPONDER).trim()

  const r = await rest('/rest/v1/clubes?select=id,slug,nombre,nombre_corto,estado,plan,prueba_hasta,created_at,contacto_email,correos,referido_por&estado=eq.prueba')
  if (!r.ok) return res.status(500).json({ ok: false, error: r.datos })
  const libres = await plazasFundadorLibres().catch(() => 0)
  const base = libres > 0 ? 25 : 39

  const enviados = []
  for (const c of r.datos || []) {
    if (!c.contacto_email || !c.prueba_hasta || c.slug === 'demo' || c.slug === 'prueba') continue
    const desdeAlta = dias(hoy(), new Date(c.created_at.slice(0, 10)))
    const quedan = dias(new Date(c.prueba_hasta), hoy())
    const ya = c.correos || {}
    const clave = (t) => (real ? t : `prueba_${t}`)

    let tipo = null
    let d = {}
    if (!ya[clave('bienvenida')] && c.created_at >= '2026-11-11' && quedan > 1) {
      // Bienvenida: en cuanto algún entrenador del club ha entrado por primera vez
      const st = await rest(`/rest/v1/staff?select=ultima_visita&club_id=eq.${c.id}`)
      if (st.ok && (Array.isArray(st.datos) ? st.datos : []).some((x) => x.ultima_visita)) tipo = 'bienvenida'
    }
    if (tipo) { /* la bienvenida va primero */ } else if (quedan >= 0 && quedan <= 1 && !ya[clave('ultimo_dia')]) tipo = 'ultimo_dia'
    else if (quedan >= 2 && quedan <= 7 && !ya[clave('quedan7')]) tipo = 'quedan7'
    else if (desdeAlta >= 7 && quedan > 7 && !ya[clave('sin_uso')]) {
      // Las visitas se apuntan desde el 7-11-2026: antes del 14 solo cuentan los clubes nuevos
      const fiable = hoy() >= new Date('2026-11-14') || c.created_at >= '2026-11-07'
      const st = await rest(`/rest/v1/staff?select=ultima_visita&club_id=eq.${c.id}`)
      const ultima = (Array.isArray(st.datos) ? st.datos : []).map((x) => x.ultima_visita).filter(Boolean).sort().pop()
      if (fiable && st.ok && (!ultima || dias(hoy(), new Date(ultima.slice(0, 10))) >= 7)) tipo = 'sin_uso'
    }
    else if (desdeAlta >= 10 && quedan > 7 && !ya[clave('invita')] && hoy() >= new Date('2026-11-16')) {
      // Solo a quien la está usando (algún entrenador ha entrado en los últimos 5 días)
      const st = await rest(`/rest/v1/staff?select=ultima_visita&club_id=eq.${c.id}`)
      const ultima = (Array.isArray(st.datos) ? st.datos : []).map((x) => x.ultima_visita).filter(Boolean).sort().pop()
      if (st.ok && ultima && dias(hoy(), new Date(ultima.slice(0, 10))) <= 5) tipo = 'invita'
    }
    if (!tipo) continue
    // No atosigar: si ya le llegó otro correo hace menos de 3 días, se deja para otro día (salvo el último día)
    const ultimoEnvio = Object.values(ya).filter((x) => typeof x === 'string').sort().pop()
    if (tipo !== 'ultimo_dia' && tipo !== 'bienvenida' && ultimoEnvio && dias(hoy(), new Date(ultimoEnvio.slice(0, 10))) < 3) continue

    if (tipo === 'quedan7' || tipo === 'ultimo_dia') {
      const pct = c.referido_por ? 10 : 0
      const final = Math.round(base * (100 - pct)) / 100
      d = {
        quedan,
        entrenos: await contar('asistencia_entrenos', c.id, 'entreno_id'),
        convocatorias: await contar('convocatorias', c.id, 'partido_id'),
        partidos: await contar('minutos_jugados', c.id, 'partido_id'),
        precio: { texto: `${String(final).replace('.', ',')} €`, nota: [libres > 0 && 'precio de club fundador', pct && '10% por venir invitado'].filter(Boolean).join(' y ') },
      }
    }
    const m = plantilla(tipo, c, d)
    const para = real ? c.contacto_email : aviso
    const asunto = real ? m.asunto : `[PRUEBA → ${c.contacto_email}] ${m.asunto}`
    const envio = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${(process.env.RESEND_API_KEY || '').trim()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: remitente, to: [para], reply_to: RESPONDER, subject: asunto, text: m.texto, ...(m.html ? { html: m.html } : {}), ...(m.adjuntos ? { attachments: m.adjuntos } : {}) }),
    })
    if (!envio.ok) {
      enviados.push({ club: c.slug, tipo, error: `${envio.status} ${(await envio.text()).slice(0, 120)}` })
      continue
    }
    await rest(`/rest/v1/clubes?id=eq.${c.id}`, { method: 'PATCH', body: JSON.stringify({ correos: { ...ya, [clave(tipo)]: new Date().toISOString() } }) })
    enviados.push({ club: c.slug, tipo, para })
  }
  return res.status(200).json({ ok: true, modo: real ? 'real' : 'prueba (todo a ti)', enviados })
}
