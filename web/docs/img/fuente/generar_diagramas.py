import re, html, sys
import os
# Requiere: npm i @tabler/icons@3.24.0  (o define TABLER_ICONS con la ruta a icons/outline/)
IC = os.environ.get('TABLER_ICONS', 'node_modules/@tabler/icons/icons/outline/')
FONT = "'Red Hat Text','Helvetica Neue',Arial,sans-serif"
HFONT = "'Red Hat Display','Helvetica Neue',Arial,sans-serif"
GR, TEAL, TINK, GRAY, MUTE = '#111827', '#0E9AA7', '#08747e', '#E5E7EB', '#5b6472'

def icon(name, x, y, s=28, color=TINK):
    t = open(IC + name + '.svg').read()
    inner = re.search(r'>\s*(.*)</svg>', t, re.S).group(1)
    inner = re.sub(r'<path stroke="none"[^>]*/>', '', inner)
    k = s / 24
    return f'<g transform="translate({x},{y}) scale({k})" fill="none" stroke="{color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">{inner}</g>'

E = lambda s: html.escape(s, quote=True)

def card(x, y, w, title, sub, ic, h=64, dashed=False, tone='w'):
    fill = {'w': '#ffffff', 'g': '#F9FAFB'}[tone]
    da = ' stroke-dasharray="5 4"' if dashed else ''
    return (f'<g><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="10" fill="{fill}" stroke="#D1D5DB"{da}/>'
            f'<rect x="{x+12}" y="{y+h/2-20}" width="40" height="40" rx="9" fill="#E3F5F6"/>'
            + icon(ic, x+18, y+h/2-14, 28) +
            f'<text x="{x+64}" y="{y+h/2-4}" font-family="{HFONT}" font-size="15" font-weight="700" fill="{GR}">{E(title)}</text>'
            f'<text x="{x+64}" y="{y+h/2+15}" font-family="{FONT}" font-size="12.5" fill="{MUTE}">{E(sub)}</text></g>')

def zone(x, y, w, h, title, sub='', fill='#F3F4F6', stroke='#E5E7EB', dark=False):
    tc = '#F9FAFB' if dark else GR
    sc = '#9CA3AF' if dark else MUTE
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="16" fill="{fill}" stroke="{stroke}"/>'
            f'<text x="{x+18}" y="{y+30}" font-family="{HFONT}" font-size="17" font-weight="700" fill="{tc}">{E(title)}</text>'
            + (f'<text x="{x+18}" y="{y+49}" font-family="{FONT}" font-size="12.5" fill="{sc}">{E(sub)}</text>' if sub else ''))

def arrow(x1, y1, x2, y2, label='', both=False, lx=None, ly=None, color='#6B7280'):
    ms = ' marker-start="url(#a)"' if both else ''
    s = f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{color}" stroke-width="1.6" marker-end="url(#a)"{ms}/>'
    if label:
        lx = lx if lx is not None else (x1+x2)/2
        ly = ly if ly is not None else (y1+y2)/2 - 8
        w = len(label)*6.4+14
        s += (f'<rect x="{lx-w/2}" y="{ly-12}" width="{w}" height="18" rx="9" fill="#fff" stroke="#E5E7EB"/>'
              f'<text x="{lx}" y="{ly+1}" text-anchor="middle" font-family="{FONT}" font-size="11.5" fill="{GR}">{E(label)}</text>')
    return s

def path(d, label='', lx=0, ly=0, both=False, color='#6B7280'):
    ms = ' marker-start="url(#a)"' if both else ''
    s = f'<path d="{d}" fill="none" stroke="{color}" stroke-width="1.6" marker-end="url(#a)"{ms}/>'
    if label:
        w = len(label)*6.4+14
        s += (f'<rect x="{lx-w/2}" y="{ly-12}" width="{w}" height="18" rx="9" fill="#fff" stroke="#E5E7EB"/>'
              f'<text x="{lx}" y="{ly+1}" text-anchor="middle" font-family="{FONT}" font-size="11.5" fill="{GR}">{E(label)}</text>')
    return s

DEFS = '<defs><marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#6B7280"/></marker></defs>'

def svg(w, h, body, title, desc):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img">'
            f'<title>{E(title)}</title><desc>{E(desc)}</desc>{DEFS}<rect width="{w}" height="{h}" fill="#ffffff"/>{body}</svg>')

# ---------------- Producción ----------------
def mini(x, y, w, title, ic):
    return (f'<g><rect x="{x}" y="{y}" width="{w}" height="74" rx="10" fill="#fff" stroke="#D1D5DB"/>'
            + icon(ic, x+w/2-13, y+10, 26) +
            f'<text x="{x+w/2}" y="{y+60}" text-anchor="middle" font-family="{HFONT}" font-size="13" font-weight="700" fill="{GR}">{E(title)}</text></g>')
def lab(x, y, t):
    w = len(t)*6.4+14
    return (f'<rect x="{x-w/2}" y="{y-12}" width="{w}" height="18" rx="9" fill="#fff" stroke="#E5E7EB"/>'
            f'<text x="{x}" y="{y+1}" text-anchor="middle" font-family="{FONT}" font-size="11.5" fill="{GR}">{E(t)}</text>')
W, H = 1620, 1000
b = []
b.append(f'<text x="40" y="52" font-family="{HFONT}" font-size="28" font-weight="700" fill="{GR}">Enkil POS · arquitectura técnica objetivo (producción)</text>')
b.append(f'<text x="40" y="78" font-family="{FONT}" font-size="15" fill="{MUTE}">Sucursales que venden sin internet, API transaccional, Postgres con seguridad por sucursal, IA en el servidor e integraciones fiscales</text>')
# Sucursal
b.append(zone(40, 104, 340, 700, 'Sucursal (×N)', 'Opera aunque se caiga el internet', fill='#E9F7F8', stroke='#BFE6E9'))
b.append(f'<g><rect x="60" y="168" width="300" height="442" rx="10" fill="#fff" stroke="#D1D5DB"/>'
         f'<rect x="72" y="180" width="40" height="40" rx="9" fill="#E3F5F6"/>' + icon('cash-register', 78, 186, 28) +
         f'<text x="124" y="206" font-family="{HFONT}" font-size="16" font-weight="700" fill="{GR}">Caja POS (PWA)</text>')
for i, t in enumerate(['SPA en navegador o app instalada', 'Catálogo y existencias en IndexedDB', 'Cola de ventas pendientes de sync', 'Folios por caja: MAT-C1-000123', 'Vende sin internet y concilia al volver', 'Cachea la última lista de precios']):
    yy = 252 + i*30
    b.append(f'<circle cx="80" cy="{yy-4}" r="3" fill="{TEAL}"/><text x="92" y="{yy}" font-family="{FONT}" font-size="13" fill="{GR}">{E(t)}</text>')
b.append(icon('wifi-off', 76, 452, 22, MUTE) + f'<text x="106" y="468" font-family="{FONT}" font-size="12.5" fill="{MUTE}">Modo sin conexión</text>')
b.append(icon('refresh', 76, 488, 22, MUTE) + f'<text x="106" y="504" font-family="{FONT}" font-size="12.5" fill="{MUTE}">Sincronización en segundo plano</text>')
b.append('</g>')
b.append(card(60, 634, 300, 'Agente local', 'Puente a periféricos', 'plug', h=56))
b.append(arrow(210, 632, 210, 612))
b.append(mini(60, 712, 94, 'Lector', 'barcode'))
b.append(mini(163, 712, 94, 'Impresora', 'printer'))
b.append(mini(266, 712, 94, 'Terminal', 'credit-card'))
for xx in (107, 210, 313):
    b.append(f'<line x1="{xx}" y1="710" x2="{xx}" y2="692" stroke="#6B7280" stroke-width="1.6"/>')
# Dueño
b.append(zone(40, 826, 340, 142, 'Dueño y encargados', '', fill='#F3F4F6'))
b.append(card(60, 878, 300, 'Panel · cierres · IA', 'Web/móvil vía API Gateway', 'layout-dashboard', h=64))
# Borde
b.append(zone(470, 104, 240, 864, 'Borde', 'Entrada única y segura', fill='#F3F4F6'))
b.append(card(486, 168, 208, 'Hosting estático', 'CDN · front PWA', 'world'))
b.append(card(486, 294, 208, 'API Gateway', 'HTTPS · JWT · límites', 'api'))
b.append(card(486, 420, 208, 'Autenticación', 'Roles · sucursal', 'shield-lock'))
b.append(card(486, 546, 208, 'Realtime', 'Existencias en vivo', 'bolt'))
b.append(arrow(590, 360, 590, 418, 'valida', lx=630, ly=392))
b.append(arrow(362, 200, 484, 200)); b.append(lab(424, 188, 'HTTPS'))
b.append(arrow(362, 326, 484, 326)); b.append(lab(424, 314, 'REST + JWT'))
b.append(arrow(362, 578, 484, 578, both=True)); b.append(lab(424, 566, 'WebSocket'))
# Backend
b.append(zone(760, 104, 540, 400, 'Backend (servicios)', 'Reglas de negocio · transacciones ACID', fill=GR, stroke=GR, dark=True))
b.append(card(778, 168, 250, 'Cierres', 'Día · sem · quincena · mes', 'receipt'))
b.append(card(778, 294, 250, 'API de negocio', 'Venta · traspaso · abono', 'stack-2'))
b.append(card(778, 420, 250, 'Inventario', 'Movimientos por SKU', 'arrows-exchange'))
b.append(card(1040, 168, 244, 'Servicio IA', 'Tools SQL solo lectura', 'sparkles'))
b.append(card(1040, 294, 244, 'Facturación', 'CFDI 4.0', 'file-invoice'))
b.append(card(1040, 420, 244, 'Jobs', 'Respaldos · alertas · listas', 'clock-hour-4'))
b.append(arrow(696, 326, 776, 326)); b.append(lab(736, 314, 'API'))
# Datos
b.append(zone(760, 540, 540, 428, 'Datos', 'Postgres administrado', fill='#E9F7F8', stroke='#BFE6E9'))
b.append(card(778, 604, 250, 'Postgres', 'RLS por sucursal', 'database'))
b.append(card(1040, 604, 244, 'Libro de inventario', 'stock_movements', 'arrows-exchange'))
b.append(card(778, 694, 250, 'Archivos', 'XML/PDF CFDI', 'cloud-upload'))
b.append(card(1040, 694, 244, 'Auditoría', 'Quién hizo qué', 'lock-access'))
b.append(card(778, 784, 506, 'Réplica de lectura', 'Reportes, cierres e IA sin cargar la operación', 'server-2'))
b.append(card(778, 874, 506, 'Respaldos', 'Diarios con restauración a un punto en el tiempo', 'cloud-computing'))
b.append(arrow(1030, 506, 1030, 538, both=True)); b.append(lab(1110, 522, 'SQL transaccional'))
b.append(path('M758 636 L736 636 L736 578 L696 578', color=TEAL)); b.append(lab(736, 660, 'cambios'))
# Externos
b.append(zone(1360, 104, 240, 470, 'Servicios externos', '', fill='#ffffff', stroke='#D1D5DB'))
b.append(card(1376, 168, 208, 'Claude API', 'Anthropic', 'robot', dashed=True))
b.append(card(1376, 294, 208, 'PAC', 'Timbrado SAT', 'certificate', dashed=True))
b.append(card(1376, 420, 208, 'Proveedores', 'Listas de precio', 'truck', dashed=True))
b.append(card(1376, 496, 208, 'Banco / TPV', 'Conciliación', 'credit-card', dashed=True, h=60))
b.append(arrow(1286, 200, 1374, 200, both=True)); b.append(lab(1330, 188, 'tools'))
b.append(arrow(1286, 326, 1374, 326)); b.append(lab(1330, 314, 'timbrar'))
b.append(arrow(1374, 452, 1286, 452)); b.append(lab(1330, 440, 'listas'))
# DevOps
b.append(zone(1360, 600, 240, 368, 'Operación', '', fill='#F3F4F6'))
b.append(card(1376, 646, 208, 'GitHub', 'Repo · PR · versiones', 'git-branch'))
b.append(card(1376, 726, 208, 'CI/CD', 'Actions · pruebas', 'refresh'))
b.append(card(1376, 806, 208, 'Observabilidad', 'Logs · métricas', 'chart-line'))
b.append(card(1376, 886, 208, 'Secretos', 'Fuera del código', 'key', h=64))
open('produccion.svg', 'w').write(svg(W, H, ''.join(b), 'Arquitectura técnica objetivo de Enkil POS',
     'Sucursales con caja PWA offline y periféricos vía agente local; borde con hosting, gateway, autenticación y realtime; backend de servicios; Postgres con RLS, libro de inventario, réplica y respaldos; servicios externos Claude, PAC, proveedores y banco; operación con GitHub, CI/CD, observabilidad y secretos.'))

# ---------------- Actual ----------------
W2, H2 = 1640, 600
c = []
c.append(f'<text x="40" y="52" font-family="{HFONT}" font-size="28" font-weight="700" fill="{GR}">Enkil POS · arquitectura técnica actual (piloto)</text>')
c.append(f'<text x="40" y="78" font-family="{FONT}" font-size="15" fill="{MUTE}">Una página con cliente grueso sobre la plataforma de claude.ai; el código vive en GitHub</text>')
c.append(zone(40, 104, 520, 456, 'Navegador de cada sucursal', 'index.html · JavaScript puro · sin build', fill='#E9F7F8', stroke='#BFE6E9'))
for i, (t, s, ic) in enumerate([
    ('Módulos de UI', 'Vender · traspasos · inventario · cierres', 'browser'),
    ('Estado en memoria', 'Store S + índices Map + render por frame', 'stack-2'),
    ('Capa de datos', 'setDoc · getDoc · delDoc · range · adj', 'database'),
    ('Asistente IA', '6 tools de solo lectura en el navegador', 'sparkles')]):
    c.append(card(60, 168 + i*96, 480, t, s, ic, h=72))
for i in range(2):
    c.append(arrow(300, 240 + i*96, 300, 264 + i*96))
c.append(path('M60 504 L50 504 L50 300 L58 300'))
c.append(zone(700, 104, 460, 456, 'Plataforma claude.ai', 'Servicios que la página recibe', fill=GR, stroke=GR, dark=True))
c.append(card(720, 168, 420, 'Sesión y permisos', 'Usuario de claude.ai · permiso por página', 'lock', h=72))
c.append(card(720, 360, 420, 'Base de documentos', 'Realtime compartida · 25 mil docs · 100 MB', 'database', h=72))
c.append(card(720, 456, 420, 'Claude', 'Tool calling desde la página', 'robot', h=72))
c.append(zone(1240, 104, 360, 456, 'Código y documentación', '', fill='#F3F4F6'))
c.append(card(1260, 168, 320, 'GitHub · POS_Enk', 'Rama pos-web-multisucursal', 'git-branch', h=72))
c.append(card(1260, 264, 320, 'Docs', 'Arquitectura · módulos · ADR', 'file-invoice', h=72))
c.append(card(1260, 360, 320, 'Datos de ejemplo', 'semilla.json · plantillas CSV', 'cloud-upload', h=72))
c.append(arrow(540, 204, 718, 204, 'sesión'))
c.append(arrow(540, 396, 718, 396, 'onSnapshot · get · set', both=True))
c.append(arrow(540, 492, 718, 492, 'sample + tools', both=True, lx=650))
c.append(f'<line x1="1162" y1="204" x2="1258" y2="204" stroke="#6B7280" stroke-width="1.6" stroke-dasharray="5 4"/>')
c.append(f'<text x="1210" y="192" text-anchor="middle" font-family="{FONT}" font-size="11.5" fill="{MUTE}">mismo código</text>')
open('actual.svg', 'w').write(svg(W2, H2, ''.join(c), 'Arquitectura técnica actual de Enkil POS',
     'Navegador con UI, estado, capa de datos y asistente conectado a la plataforma claude.ai (sesión, base de documentos, Claude); código y docs en GitHub.'))
print('ok')
