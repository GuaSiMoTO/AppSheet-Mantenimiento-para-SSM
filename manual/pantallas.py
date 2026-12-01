# Genera las pantallas de ejemplo del manual (maquetas HTML que imitan la app)
# y las convierte a PNG con Microsoft Edge en modo headless.
# Uso: python pantallas.py <carpeta_salida>
import os, sys, subprocess, html

OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else "img")
os.makedirs(OUT, exist_ok=True)
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
W, H = 360, 740

# ---------- iconos (trazos estilo Feather, MIT) ----------
I = {
 "check_circle": '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
 "ban": '<circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/>',
 "warn": '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
 "comment": '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
 "wrench": '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
 "menu": '<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="15" y2="12"/><line x1="3" y1="18" x2="18" y2="18"/>',
 "search": '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
 "sync": '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
 "back": '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
 "plus": '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
 "pencil": '<path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>',
 "lock": '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
 "check": '<polyline points="20 6 9 17 4 12"/>',
 "check2": '<polyline points="17 6 7 16 3 12"/><polyline points="23 6 13 16 11.5 14.5"/>',
 "up": '<path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/>',
 "down": '<path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17"/>',
 "flag": '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>',
 "pdf": '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/>',
 "clipboard": '<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/><polyline points="9 14 11 16 15 12"/>',
 "calendar": '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><polyline points="9 16 11 18 15 14"/>',
 "alert": '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>',
 "clock": '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
 "ship": '<circle cx="12" cy="5" r="3"/><line x1="12" y1="22" x2="12" y2="8"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/>',
 "robot": '<rect x="4" y="8" width="16" height="12" rx="2"/><line x1="12" y1="4" x2="12" y2="8"/><circle cx="9" cy="14" r="1.2"/><circle cx="15" cy="14" r="1.2"/>',
 "inbox": '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
 "users": '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
 "layers": '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
 "list": '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><polyline points="2 6 3 7 5 5"/><polyline points="2 12 3 13 5 11"/><polyline points="2 18 3 19 5 17"/>',
 "folder": '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
 "history": '<polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/><polyline points="12 7 12 12 15 14"/>',
 "book": '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
 "camera": '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
 "chev": '<polyline points="10 8 14 12 10 16"/>',
 "down_tri": '<polyline points="7 10 12 15 17 10"/>',
 "open": '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
}
def ic(name, size=20, color="currentColor", sw=2):
    return (f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="{color}" '
            f'stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round">{I[name]}</svg>')

RED, ORANGE, YELLOW, BLUE_ST, GREEN, GREY = "#D32F2F", "#EF6C00", "#F9A825", "#5B8DEF", "#43A047", "#9E9E9E"
CRIT, ALTA, MEDIA = "#E53935", "#EF6C00", "#F9A825"
ACC = "#4A90E2"

CSS = f"""
*{{box-sizing:border-box;margin:0;padding:0}}
html,body{{width:{W}px;height:{H}px;background:#121212;overflow:hidden}}
body{{font-family:Roboto,'Segoe UI',Arial,sans-serif;color:#EDEDED;font-size:14px}}
.ph{{position:relative;width:{W}px;height:{H}px;background:#1C1C1C;display:flex;flex-direction:column}}
.hd{{height:56px;background:#262626;display:flex;align-items:center;padding:0 14px;gap:16px;color:#E0E0E0;flex:none}}
.hd .t{{flex:1;font-size:17px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}}
.bd{{flex:1;overflow:hidden;position:relative}}
.nav{{height:62px;background:#262626;display:flex;flex:none;border-top:1px solid #333}}
.nav div{{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-size:11px;color:#A8A8A8}}
.nav div.on{{color:{ACC};box-shadow:inset 0 -3px 0 {ACC}}}
.gh{{background:#151515;padding:9px 14px;font-size:16px;font-weight:500;color:#F2F2F2;border-bottom:1px solid #2E2E2E}}
.row{{padding:10px 14px;border-bottom:1px solid #2E2E2E;display:flex;gap:10px;align-items:flex-start}}
.row .m{{flex:1;min-width:0}}
.p{{font-weight:600;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}}
.s{{font-size:12.5px;color:#BDBDBD;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}}
.sum{{font-size:12.5px;font-weight:600;white-space:nowrap;display:flex;align-items:center;gap:4px}}
.acts{{display:flex;justify-content:flex-end;gap:18px;padding:0 14px 9px;color:#D0D0D0;border-bottom:1px solid #2E2E2E;margin-top:-4px}}
.row.nb{{border-bottom:none}}
.fld{{padding:9px 16px 7px}}
.lb{{font-size:11.5px;color:#A0A0A0;margin-bottom:3px}}
.vl{{font-size:16px;display:flex;align-items:center;justify-content:space-between;gap:8px}}
.chev{{width:20px;height:20px;border-radius:50%;background:#D8D8D8;color:#1C1C1C;display:flex;align-items:center;justify-content:center;flex:none}}
.sec{{padding:10px 16px 6px;font-size:11.5px;color:#A0A0A0;display:flex;align-items:center;gap:6px;border-top:1px solid #333;margin-top:4px}}
.cnt{{background:#555;color:#fff;border-radius:3px;padding:0 5px;font-size:11px}}
.pa{{display:flex;gap:14px;padding:14px 16px 6px;flex-wrap:wrap}}
.pa div{{display:flex;flex-direction:column;align-items:center;gap:5px;width:74px;text-align:center;font-size:9.5px;font-weight:600;letter-spacing:.3px;color:#E0E0E0}}
.pa span.c{{width:40px;height:40px;border-radius:50%;background:{ACC};display:flex;align-items:center;justify-content:center;color:#fff}}
.fab{{position:absolute;right:16px;bottom:16px;width:54px;height:54px;border-radius:50%;background:{ACC};display:flex;align-items:center;justify-content:center;color:#fff;box-shadow:0 3px 8px rgba(0,0,0,.5)}}
.ff{{padding:8px 16px 6px}}
.ff .lb{{font-size:13px;color:#D6D6D6;margin-bottom:5px}}
.req{{color:{ACC}}}
.in{{border:1px solid #5A5A5A;border-radius:4px;min-height:40px;padding:9px 11px;font-size:14.5px;display:flex;justify-content:space-between;align-items:center;gap:6px;color:#F0F0F0}}
.in.ph2{{color:#777}}
.in.ta{{min-height:56px;align-items:flex-start}}
.seg{{display:flex;gap:6px}}
.seg span{{flex:1;border:1px solid #5A5A5A;border-radius:4px;text-align:center;padding:9px 0;font-size:14px;color:#E0E0E0}}
.seg span.on{{background:{ACC};border-color:{ACC};color:#fff;font-weight:600}}
.ft{{height:54px;display:flex;flex:none;border-top:1px solid #333;background:#1C1C1C}}
.ft div{{flex:1;display:flex;align-items:center;justify-content:center;font-size:16px}}
.ft .sv{{color:{ACC};font-weight:600}}
.bdg{{position:absolute;width:24px;height:24px;border-radius:50%;background:#FF3D3D;color:#fff;font-size:13px;font-weight:700;
     display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 2px #fff;z-index:9}}
.ring{{position:absolute;border:2.5px solid #FF3D3D;border-radius:8px;z-index:8}}
.drawer{{position:absolute;inset:0;background:rgba(0,0,0,.55)}}
.drawer .pn{{position:absolute;left:0;top:0;bottom:0;width:270px;background:#242424;padding-top:10px}}
.drawer .ap{{padding:14px 18px 16px;border-bottom:1px solid #383838;margin-bottom:6px}}
.drawer .ap b{{font-size:17px}} .drawer .ap div{{font-size:12px;color:#AAA;margin-top:3px}}
.drawer .it{{display:flex;align-items:center;gap:16px;padding:12px 20px;font-size:15px;color:#E6E6E6}}
.drawer .sep{{font-size:11px;color:#8A8A8A;padding:12px 20px 4px;letter-spacing:.5px}}
.dlg{{position:absolute;left:24px;right:24px;top:230px;background:#2C2C2C;border-radius:6px;padding:20px 20px 10px;box-shadow:0 6px 20px rgba(0,0,0,.6)}}
.dlg p{{font-size:15px;line-height:1.4}} .dlg .b{{display:flex;justify-content:flex-end;gap:26px;margin-top:20px;color:{ACC};font-weight:600;font-size:14px}}
.tabs{{display:flex;background:#262626;border-bottom:1px solid #333}}
.tabs div{{flex:1;text-align:center;padding:11px 0;font-size:13px;color:#AAA;font-weight:600;letter-spacing:.4px}}
.tabs div.on{{color:{ACC};box-shadow:inset 0 -3px 0 {ACC}}}
"""

def page(body):
    return f'<!doctype html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body><div class="ph">{body}</div></body></html>'

def hd(kind="list", title=""):
    if kind == "list":
        return f'<div class="hd">{ic("menu",22)}<div class="t">{title}</div>{ic("search",20)}{ic("sync",20)}</div>'
    if kind == "form":
        return f'<div class="hd">{ic("back",22)}<div class="t">{title}</div></div>'
    return f'<div class="hd">{ic("back",22)}<div class="t">{title}</div>{ic("sync",20)}</div>'

TABS = [("Checks", "clipboard"), ("Fallos", "warn"), ("Intervenciones", "ship"), ("Preventivos", "calendar")]
def nav(on=None):
    return '<div class="nav">' + "".join(
        f'<div class="{"on" if n == on else ""}">{ic(i,21)}{n}</div>' for n, i in TABS) + "</div>"

def gh(t): return f'<div class="gh">{html.escape(t)}</div>'

def row(p, s="", sm="", smc="#E0E0E0", smi=None, acts=None, pc="#F2F2F2", nb=False):
    smh = f'<div class="sum" style="color:{smc}">{ic(smi,15,smc) if smi else ""}{html.escape(sm)}</div>' if sm else ""
    r = (f'<div class="row{" nb" if acts else ""}"><div class="m"><div class="p" style="color:{pc}">{html.escape(p)}</div>'
         + (f'<div class="s">{html.escape(s)}</div>' if s else "") + f'</div>{smh}</div>')
    if acts:
        r += '<div class="acts">' + "".join(ic(a, 21) for a in acts) + "</div>"
    return r

def fld(lb, vl, color=None, chev=False, bold=False, icon=None):
    st = f'color:{color};' if color else ""
    st += "font-weight:600;" if bold else ""
    ich = ic(icon, 17, color or "#EEE") + " " if icon else ""
    return (f'<div class="fld"><div class="lb">{lb}</div><div class="vl"><span style="{st}display:flex;align-items:center;gap:6px">{ich}{html.escape(vl)}</span>'
            + (f'<span class="chev">{ic("chev",16,"#1C1C1C",2.6)}</span>' if chev else "") + "</div></div>")

def sec(t, n=None): return f'<div class="sec">{t}' + (f' <span class="cnt">{n}</span>' if n is not None else "") + "</div>"

def pa(items):
    return '<div class="pa">' + "".join(f'<div><span class="c">{ic(i,20,"#fff")}</span>{t}</div>' for t, i in items) + "</div>"

def ff(lb, vl="", kind="sel", req=False, opts=None, on=None, ph=False):
    star = '<span class="req">*</span>' if req else ""
    if kind == "seg":
        inner = '<div class="seg">' + "".join(f'<span class="{"on" if o == on else ""}">{o}</span>' for o in opts) + "</div>"
    elif kind == "sel":
        inner = f'<div class="in{" ph2" if ph else ""}"><span>{html.escape(vl)}</span>{ic("down_tri",18)}</div>'
    elif kind == "date":
        inner = f'<div class="in"><span>{vl}</span>{ic("calendar",17)}</div>'
    elif kind == "ta":
        inner = f'<div class="in ta"><span>{html.escape(vl)}</span></div>'
    elif kind == "photo":
        inner = f'<div class="in" style="justify-content:center;min-height:52px">{ic("camera",22,"#AAA")}</div>'
    elif kind == "ro":
        inner = f'<div style="font-size:15.5px;line-height:1.35;color:#F0F0F0">{html.escape(vl)}</div>'
    else:
        inner = f'<div class="in"><span>{html.escape(vl)}</span></div>'
    return f'<div class="ff"><div class="lb">{lb}{star}</div>{inner}</div>'

def ft(): return '<div class="ft"><div>Cancel</div><div class="sv">Save</div></div>'
def fab(i="plus"): return f'<div class="fab">{ic(i,26,"#fff",2.4)}</div>'
def bdg(n, x, y): return f'<div class="bdg" style="left:{x}px;top:{y}px">{n}</div>'
def ring(x, y, w, h): return f'<div class="ring" style="left:{x}px;top:{y}px;width:{w}px;height:{h}px"></div>'

S = {}

# 01 Navegación: menú lateral abierto
S["01_menu"] = (hd("list", "Checks") + '<div class="bd">'
    + gh("Abierto") + row("FULA · Predive · 26/11/2026", "Ana Pérez", "Abierto")
    + gh("Cerrado") + row("MERO · Postdive · 25/11/2026", "Ana Pérez", "Cerrado")
    + '<div class="drawer"><div class="pn"><div class="ap"><b>Mantenimiento SSM</b><div>Flota ROV · USV · Reel</div></div>'
    + "".join(f'<div class="it">{ic(i,20)}{t}</div>' for t, i in [("Equipos","robot"),("Pendientes","inbox")])
    + '<div class="sep">ADMINISTRACIÓN</div>'
    + "".join(f'<div class="it">{ic(i,20)}{t}</div>' for t, i in [("Checklists","list"),("Operarios","users"),("Tipos de equipo","layers"),("Documentos","folder"),("Historial de estados","history"),("Manual","book")])
    + "</div></div></div>" + nav("Checks"))

# 02 Equipos por tipo con colores
S["02_equipos"] = (hd("list", "Equipos") + '<div class="bd">' + gh("ROV")
    + row("FULA", "OPERATIVO") + row("FULA XL", "NO OPERATIVO", pc=RED).replace('class="s">NO', f'class="s" style="color:{RED};font-weight:700">NO')
    + row("BICUDA", "EN MANTENIMIENTO").replace('class="s">EN', f'class="s" style="color:{ORANGE};font-weight:700">EN')
    + row("MERO", "PENDIENTE DE VERIFICACIÓN").replace('class="s">PEN', f'class="s" style="color:{YELLOW};font-weight:700">PEN')
    + row("TOYO", "OPERATIVO CON OBSERVACIONES").replace('class="s">OPE', f'class="s" style="color:{BLUE_ST};font-weight:600">OPE')
    + gh("USV") + row("BLUEBOAT", "OPERATIVO") + row("PIPEYE", "OPERATIVO")
    + gh("Reel") + row("SSM-REEL-SLIM-001", "OPERATIVO")
    + "</div>" + nav())
S["02_equipos"] = S["02_equipos"].replace(f'<div class="p" style="color:{RED}">FULA XL', f'<div class="p" style="color:{RED}">FULA XL')

# 03 Formulario de check nuevo
S["03_check_form"] = (hd("form", "Nuevo check") + '<div class="bd">'
    + ff("Equipo", "FULA", req=True) + ff("Inmersión", "FULA · 26/11/2026")
    + ff("Checklist", "Checklist ROV (genérico)") + ff("Tipo", kind="seg", opts=["Predive", "Postdive", "Verificación"], on="Predive")
    + ff("Fecha", "26/11/2026  08:15", kind="date") + ff("Técnico", "Ana Pérez") + ff("Observaciones", "", kind="ta")
    + bdg(1, 300, 10) + bdg(2, 300, 152) + "</div>" + ft())

# 04 Ficha del check con puntos
S["04_check"] = (hd("detail", "FULA · Predive · 26/11/2026") + '<div class="bd">'
    + fld("Equipo", "FULA", chev=True) + fld("Tipo", "Predive") + fld("Estado", "Abierto")
    + fld("Aviso", "Faltan: 25 puntos por marcar · 0 FA/OS sin comentario · 1 FA sin fallo", color="#FFB74D")
    + sec("Puntos del checklist", 28)
    + row("10. Alimentación apagada", "OK", acts=["check_circle", "ban", "warn", "comment"])
    + row("20. Sistema de comunicaciones operativo", "FA", "Sin vídeo cámara 2", "#BDBDBD", acts=["check_circle", "ban", "warn", "comment", "wrench"])
    + row("30. Estado y fijación de bastidor, flotación…", "", acts=["check_circle", "ban", "warn", "comment"])
    + bdg(1, 318, 168) + bdg(2, 186, 313) + bdg(3, 334, 384) + "</div>" + nav())

# 05 Formulario de línea (FA)
S["05_linea"] = (hd("form", "Punto del checklist") + '<div class="bd">'
    + ff("Punto", "20. Sistema de comunicaciones operativo (vídeo, telemetría y voz)", kind="ro")
    + ff("Respuesta", kind="seg", opts=["OK", "FA", "OS", "N/A"], on="FA")
    + ff("Comentario", "Sin vídeo en la cámara 2", kind="ta", req=True) + ff("Medida", "", kind="txt")
    + ff("Foto", kind="photo") + bdg(1, 300, 192) + "</div>" + ft())

# 06 Cerrar check: confirmación
S["06_cerrar"] = (hd("detail", "FULA · Predive · 26/11/2026") + '<div class="bd">'
    + pa([("CERRAR CHECK", "lock")]) + fld("Equipo", "FULA", chev=True) + fld("Tipo", "Predive")
    + fld("Estado", "Abierto") + fld("Aviso", "Listo para cerrar", color="#81C784")
    + '<div class="drawer" style="background:rgba(0,0,0,.6)"><div class="dlg"><p>¿Cerrar el check? Después no se podrán cambiar las respuestas.</p><div class="b"><span>CANCEL</span><span>OK</span></div></div></div>'
    + "</div>" + nav())

# 07 Formulario de fallo
S["07_fallo_form"] = (hd("form", "Fallo") + '<div class="bd">'
    + ff("Equipo", "FULA") + ff("Check", "FULA · Predive · 26/11/2026") + ff("Subsistema", "Cámaras / Pan & Tilt", req=True)
    + ff("Descripción", "Sistema de comunicaciones operativo: Sin vídeo en la cámara 2", kind="ta", req=True)
    + ff("Criticidad", "Media") + ff("Bloqueante", kind="seg", opts=["NO", "SI"], on="NO")
    + ff("Estado", "Abierto") + "</div>" + ft())
S["07_fallo_form"] = S["07_fallo_form"].replace('<span>Media</span>', f'<span style="color:{MEDIA};font-weight:700">Media</span>')

# 08 Lista de fallos
def frow(eq, desc, crit, col, icon=None, closed=False):
    if closed:
        return row(eq, desc, crit, GREY, "check", pc=GREY).replace('class="s">', f'class="s" style="color:{GREY}">')
    return row(eq, desc, crit, col, icon)
S["08_fallos"] = (hd("list", "Fallos") + '<div class="bd">'
    + gh("Abierto") + frow("FULA", "Sin vídeo en la cámara 2", "Media", MEDIA)
    + frow("FULA XL", "Fuga de agua en el POD de electrónica", "Crítica", CRIT, "alert")
    + gh("En reparación") + frow("BICUDA", "Propulsor vertical no responde", "Alta", ALTA, "warn")
    + gh("Pendiente de verificación") + frow("MERO", "Consola sin telemetría", "Alta", ALTA, "warn")
    + gh("Cerrado") + frow("BLUEBOAT", "Antena de radio suelta", "Baja", GREY, closed=True)
    + frow("TOYO", "Foco 1 parpadea", "Media", GREY, closed=True)
    + fab() + "</div>" + nav("Fallos"))

# 09 Ficha del fallo con Crear correctivo
S["09_fallo"] = (hd("detail", "FULA XL · Estanqueidad / POD") + '<div class="bd">'
    + pa([("CREAR CORRECTIVO", "wrench")]) + fld("Equipo", "FULA XL", chev=True) + fld("Estado", "Abierto")
    + fld("Subsistema", "Estanqueidad / POD") + fld("Descripción", "Fuga de agua en el POD de electrónica")
    + fld("Criticidad", "Crítica", color=CRIT, bold=True, icon="alert") + fld("Bloqueante", "SI")
    + sec("Punto del checklist", 1) + row("50. Estanqueidad del POD", "FA · Gotas dentro del POD")
    + bdg(1, 70, 12) + "</div>" + nav())

# 10 Formulario de correctivo
S["10_mant_form"] = (hd("form", "Mantenimiento") + '<div class="bd">'
    + ff("Equipo", "FULA XL") + ff("Tipo", kind="seg", opts=["Preventivo", "Correctivo"], on="Correctivo")
    + ff("Fecha", "27/11/2026", kind="date") + ff("Técnico", "Ana Pérez")
    + ff("Trabajos realizados", "Cambio de juntas tóricas del POD y prueba de vacío", kind="ta", req=True)
    + ff("Repuestos utilizados", "2 juntas tóricas 120x3", kind="ta")
    + ff("Resultado", "Reparado") + "</div>" + ft())

# 11 Ficha de mantenimiento con botones
S["11_mant"] = (hd("detail", "FULA XL · Correctivo · 27/11/2026") + '<div class="bd">'
    + pa([("TERMINAR REPARACIÓN", "flag")]) + fld("Equipo", "FULA XL", chev=True) + fld("Tipo", "Correctivo")
    + fld("Resultado", "Reparado") + fld("Validación", "Pendiente")
    + fld("Trabajos realizados", "Cambio de juntas tóricas del POD y prueba de vacío")
    + sec("Fallos", 1) + row("FULA XL · Estanqueidad / POD", "En reparación", "Crítica", CRIT, "alert")
    + bdg(1, 76, 12) + "</div>" + nav())

# 12 Pendientes (supervisor)
S["12_pendientes"] = (hd("list", "Pendientes") + '<div class="tabs"><div class="on">POR VALIDAR</div><div>POR APROBAR</div></div><div class="bd">'
    + row("FULA · Predive · 26/11/2026", "Ana Pérez", "FA", "#E0E0E0")
    + row("MERO · Postdive · 26/11/2026", "Marcos R.", "OK", "#E0E0E0")
    + row("TOYO · Verificación · 25/11/2026", "Ana Pérez", "OS", "#E0E0E0")
    + "</div>" + nav())

# 13 Mantenimiento: aprobar / rechazar
S["13_aprobar"] = (hd("detail", "FULA XL · Correctivo · 27/11/2026") + '<div class="bd">'
    + pa([("APROBAR", "up"), ("RECHAZAR", "down")]) + fld("Equipo", "FULA XL", chev=True) + fld("Tipo", "Correctivo")
    + fld("Resultado", "Reparado") + fld("Validación", "Pendiente") + fld("Técnico", "Ana Pérez", chev=True)
    + sec("Fallos", 1) + row("FULA XL · Estanqueidad / POD", "Pendiente de verificación", "Crítica", CRIT, "alert")
    + "</div>" + nav())

# 14 Check cerrado: validar
S["14_validar"] = (hd("detail", "FULA · Predive · 26/11/2026") + '<div class="bd">'
    + pa([("VALIDAR", "check2")]) + fld("Equipo", "FULA", chev=True) + fld("Tipo", "Predive")
    + fld("Estado", "Cerrado") + fld("Resultado", "FA") + fld("Técnico", "Ana Pérez", chev=True)
    + sec("Puntos del checklist", 28) + row("10. Alimentación apagada", "OK") + row("20. Sistema de comunicaciones operativo", "FA", "Sin vídeo cámara 2", "#BDBDBD")
    + "</div>" + nav())

# 15 Preventivos
S["15_preventivos"] = (hd("list", "Preventivos") + '<div class="bd">'
    + row("BICUDA · Cambio de aceite de propulsores", "20/11/2026", "Vencido", RED, "alert").replace('class="s">20/11', f'class="s" style="color:{RED};font-weight:700">20/11')
    + row("MERO · Revisión de propulsores", "30/11/2026", "Próximo", "#F57C00", "clock").replace('class="s">30/11', 'class="s" style="color:#F57C00;font-weight:700">30/11')
    + row("FULA · Revisión del umbilical", "15/12/2026", "Al día", GREEN, "check_circle")
    + row("TOYO · Calibración de sensores", "10/01/2027", "Al día", GREEN, "check_circle")
    + fab() + "</div>" + nav("Preventivos"))

# 16 Ficha de tarea preventiva
S["16_preventivo"] = (hd("detail", "MERO · Revisión de propulsores") + '<div class="bd">'
    + pa([("HACER PREVENTIVO", "clipboard")]) + fld("Equipo", "MERO", chev=True) + fld("Tarea", "Revisión de propulsores")
    + fld("Cada (días)", "30") + fld("Última ejecución", "31/10/2026") + fld("Próximo vencimiento", "30/11/2026", color="#F57C00", bold=True, icon="clock")
    + fld("Situación", "Próximo", color="#F57C00", bold=True, icon="clock") + sec("Ejecuciones", 3)
    + bdg(1, 76, 12) + "</div>" + nav())

# 17 Intervenciones
S["17_intervenciones"] = (hd("list", "Intervenciones") + '<div class="bd">'
    + gh("En curso") + row("Inspección emisario Vigo", "Ría de Vigo", "Concello")
    + gh("Planificada") + row("Campaña puerto Marín", "Marín", "Autoridad Portuaria")
    + gh("Finalizada") + row("Revisión casco ferry", "Vilagarcía", "Naviera X")
    + fab() + "</div>" + nav("Intervenciones"))

# 18 Ficha de intervención
S["18_intervencion"] = (hd("detail", "Inspección emisario Vigo") + '<div class="bd">'
    + pa([("GENERAR PDF INTERVENCIÓN", "pdf"), ("ABRIR ÚLTIMO INFORME", "open")])
    + fld("Cliente", "Concello") + fld("Lugar", "Ría de Vigo") + fld("Estado", "En curso")
    + sec("Inmersiones", 2) + row("FULA · 26/11/2026", "Ana Pérez", "18 m") + row("MERO · 26/11/2026", "Marcos R.", "22 m")
    + sec("Informes", 2) + row("Informe v2 · 27/11/2026 10:40", "Elena Gil")
    + bdg(1, 66, 6) + bdg(2, 154, 6) + "</div>" + nav())

# 19 Ficha de inmersión
S["19_inmersion"] = (hd("detail", "FULA · 26/11/2026") + '<div class="bd">'
    + pa([("GENERAR PDF", "pdf")]) + fld("Equipo", "FULA", chev=True) + fld("Operador", "Ana Pérez", chev=True)
    + fld("Hora de inicio", "09:10") + fld("Hora de fin", "11:45") + fld("Profundidad máx.", "18")
    + sec("Checks", 2) + row("FULA · Predive · 26/11/2026", "Ana Pérez", "Cerrado") + row("FULA · Postdive · 26/11/2026", "Ana Pérez", "Cerrado")
    + "</div>" + nav())

# 20 Documentos
S["20_documentos"] = (hd("list", "Documentos") + '<div class="bd">'
    + gh("Inmersión") + row("Inmersión · FULA · 26/11/2026", "Ana Pérez", "FULA")
    + gh("Intervención") + row("Informe v2 · 27/11/2026 10:40", "Elena Gil", "FULA, MERO") + row("Informe v1 · 26/11/2026 18:05", "Elena Gil", "FULA, MERO")
    + gh("Mantenimiento") + row("Mantenimiento · FULA XL · 27/11/2026", "Elena Gil", "FULA XL")
    + "</div>" + nav())

# 21 Checklists (administración)
S["21_checklist"] = (hd("detail", "Checklist ROV (genérico)") + '<div class="bd">'
    + fld("Tipo", "ROV") + fld("Versión", "1") + fld("Activa", "Sí")
    + sec("Puntos", 28) + gh("Comprobaciones de integridad del sistema")
    + row("10. Alimentación apagada", "Obligatorio") + row("20. Sistema de comunicaciones operativo", "Obligatorio")
    + row("30. Estado y fijación de bastidor, flotación…", "Obligatorio") + row("40. Estado y fijación de sensores…", "Obligatorio")
    + "</div>" + nav())

for name, body in S.items():
    hp = os.path.join(OUT, name + ".html")
    with open(hp, "w", encoding="utf-8") as f:
        f.write(page(body))
    png = os.path.join(OUT, name + ".png")
    subprocess.run([EDGE, "--headless=new", "--disable-gpu", "--hide-scrollbars", f"--window-size={W},{H}",
                    "--force-device-scale-factor=2", f"--screenshot={png}", "file:///" + hp.replace("\\", "/")],
                   check=True, capture_output=True, timeout=60)
    os.remove(hp)
    print("OK", name)
