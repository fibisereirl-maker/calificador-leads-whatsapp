// ============================================================
// CALIFICADOR DE LEADS DE WHATSAPP — generico por rubro
// Nodo Code para n8n (v2). Comunidad Imperio Agentico.
// Caso real: FIBISER (materiales de construccion, Peru) lo usa
// en produccion conectado a Hermes Agent (WhatsApp Baileys).
// ------------------------------------------------------------
// Entrada esperada (webhook JSON): { nombre, telefono, mensaje, fuente }
// Salida: { ...datos, temperatura, categoria, siguiente_paso, respuesta_sugerida }
// ============================================================

// 1. ELIGE TU RUBRO (o crea el tuyo copiando el formato)
const RUBRO = 'construccion'; // 'construccion' | 'restaurante' | 'retail'

const RUBROS = {
  construccion: {
    categorias: [
      { cat: 'Fierro / Acero', re: /fierro|varilla|corrugad|acero|alambr|clavo|malla|viga/ },
      { cat: 'Cemento', re: /cemento|concreto|mortero|fragua/ },
      { cat: 'Agregados', re: /arena|piedra|hormigon|confitillo|afirmado/ },
      { cat: 'Ladrillos / Bloques', re: /ladrillo|bloque|pandereta|king ?kong|bloqueta/ },
      { cat: 'Tuberia / Gasfiteria', re: /tuberia|tubo|pvc|codo|valvula|griferia/ },
      { cat: 'Acabados', re: /pintura|cable|calamina|drywall|triplay|ceramic|porcelanato/ },
    ],
    unidades: '(fierro|fierros|varilla|varillas|bolsa|bolsas|unidad|und|tonelada|ton|m3|metro|millar|saco|plancha|barra)',
    urgencia: /\bya\b|urgente|\bhoy\b|manana|esta semana|para (la|mi|esta) obra|cuanto antes|ahorita/,
    respuesta_base: 'te cotizamos {categoria}. Para pasarte precio y confirmar stock y entrega, dime: medida o especificacion, cantidad exacta y a donde seria el despacho.',
  },
  restaurante: {
    categorias: [
      { cat: 'Reserva', re: /reserva|mesa|para \d+ personas|disponibilidad/ },
      { cat: 'Delivery', re: /delivery|envio|traen|reparto|a domicilio/ },
      { cat: 'Eventos', re: /evento|cumplean|celebra|grupo|buffet|catering/ },
      { cat: 'Carta / Precios', re: /carta|menu|precio|promocion|combo/ },
    ],
    unidades: '(persona|personas|plato|platos|combo|combos|porcion)',
    urgencia: /\bhoy\b|ahorita|\bya\b|esta noche|en \d+ min|ahora/,
    respuesta_base: 'con gusto te ayudamos con {categoria}. Cuentame para cuantas personas, que dia/hora, y si es en local o delivery.',
  },
  retail: {
    categorias: [
      { cat: 'Producto especifico', re: /talla|color|modelo|stock|tienen|disponible/ },
      { cat: 'Precio / Oferta', re: /precio|cuanto|oferta|descuento|promocion/ },
      { cat: 'Envio', re: /envio|delivery|llega|provincia|courier/ },
      { cat: 'Cambio / Reclamo', re: /cambio|devolucion|reclamo|fallado|garantia/ },
    ],
    unidades: '(unidad|unidades|par|pares|caja|cajas|docena)',
    urgencia: /\bhoy\b|\bya\b|urgente|para regalo|necesito ahora/,
    respuesta_base: 'te ayudamos con {categoria}. Dime el producto exacto (modelo/talla/color) y tu zona para confirmarte stock y envio.',
  },
};

// ============================================================
// 2. LOGICA (no necesitas tocar nada de aqui hacia abajo)
// ============================================================
const cfg = RUBROS[RUBRO];
const input = $input.first().json;
const data = input.body ?? input;

const nombre = (data.nombre ?? '').toString().trim();
const telefono = (data.telefono ?? '').toString().trim();
const mensaje = (data.mensaje ?? '').toString();
const msg = mensaje.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// categoria
let categoria = '';
for (const c of cfg.categorias) { if (c.re.test(msg)) { categoria = c.cat; break; } }

// senales
const intencion = /cotiz|precio|cuanto (cuesta|sale|es|vale)|presupuesto|comprar|stock|disponible|tienen|factura|boleta|delivery|entrega|reserva|pedido/.test(msg);
const urgencia = cfg.urgencia.test(msg);
const cantidad = new RegExp('\\b\\d{1,6}\\s*' + cfg.unidades).test(msg);

// temperatura: 2+ senales fuertes = caliente; 1 = tibio; 0 = frio
const senales = [categoria !== '', intencion, urgencia, cantidad].filter(Boolean).length;
const temperatura = senales >= 3 ? 'caliente' : senales === 2 ? 'tibio' : 'frio';

const siguiente_paso =
  temperatura === 'caliente' ? 'responder YA y cerrar hoy (llamada o cotizacion inmediata)' :
  temperatura === 'tibio' ? 'responder con propuesta y hacer seguimiento en 24h' :
  'responder cordial y dejar material/carta';

const saludo = nombre && nombre.length < 30 ? 'Hola ' + nombre + ', ' : 'Hola, ';
const respuesta_sugerida = saludo + cfg.respuesta_base.replace('{categoria}',
  (categoria || 'tu consulta').toLowerCase());

return [{ json: {
  nombre, telefono, mensaje,
  fuente: (data.fuente ?? 'whatsapp'),
  temperatura, categoria: categoria || 'Consulta general',
  siguiente_paso, respuesta_sugerida,
}}];
