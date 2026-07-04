# Calificador de leads de WhatsApp para n8n (por rubro)

Un solo nodo **Code** de n8n que convierte cada mensaje entrante de WhatsApp en un lead
**calificado**: temperatura (caliente/tibio/frio), categoria del pedido, siguiente paso sugerido
y una respuesta base — en menos de 1 segundo, sin gastar tokens de ningun LLM.

**Caso real:** en FIBISER (venta de materiales de construccion, Peru) esto corre en produccion
conectado a Hermes Agent: el cliente escribe "urgente 1000 fierros de 1/2" y el sistema lo
registra como caliente, crea la tarjeta en el CRM y avisa al dueno por Telegram — mientras el
agente LLM responde la conversacion. **Reglas para registrar y medir; LLM para conversar.**

## Por que hibrido (regla + LLM)
- El LLM conversa mejor; pero calificar con LLM es caro, lento y no-determinista.
- Este nodo es gratis, instantaneo y auditable: mismo mensaje = misma calificacion.
- El agente LLM puede "sobreescribir" el juicio en la conversacion — pero el registro y las
  metricas siempre existen y son consistentes.

## Instalacion (3 minutos)
1. En n8n crea un workflow: **Webhook** (POST /lead-intake) → **Code** → **Respond to Webhook**.
2. Pega el contenido de `calificador.js` en el nodo Code.
3. Cambia la primera linea: `const RUBRO = 'construccion'` → tu rubro
   (`construccion`, `restaurante`, `retail`, o crea el tuyo copiando el formato: 10 lineas).
4. Activa el workflow. Prueba:

       curl -X POST https://tu-n8n/webhook/lead-intake -H "Content-Type: application/json" \
            -d '{"nombre":"Juan","telefono":"+51...","mensaje":"urgente 50 bolsas de cemento"}'

## Como califica
4 senales: **categoria detectada** + **intencion de compra** + **urgencia** + **cantidad concreta**.
3 o mas = caliente · 2 = tibio · menos = frio. Cada rubro define sus regex de categorias,
unidades y urgencia — eso es lo unico que personalizas.

## Ideas para extender (lo que hicimos en FIBISER)
- Registrar cada lead en una Data Table de n8n (historial y reporte diario).
- Crear la tarjeta en el CRM solo si NO es frio (evita spam de saludos).
- Dedupe por telefono: si el cliente ya tiene tarjeta activa, agregar nota en vez de duplicar.
- Conectarlo a tu agente de WhatsApp (Hermes, Evolution, lo que uses): el agente llama al webhook
  ANTES de responder.

## Gotchas aprendidos en produccion
- Escribe "1000fierros" pegado y sin espacio: incluye las variantes del producto en `unidades`.
- n8n: NUNCA pongas objetos JSON literales dentro de expresiones `{{ }}` — los `}}` internos
  cortan la expresion; arma payloads en un nodo Code.
- Si tu CRM es Kommo: la API no permite asignar leads a "Incoming leads" ni borrarlos (solo
  archivar en 143).

---
Compartido por **FIBISER EIRL** (Fernando) — Imperio Agentico. Licencia MIT.
