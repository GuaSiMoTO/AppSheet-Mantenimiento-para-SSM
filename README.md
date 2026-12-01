<p align="center"><img src="logo%20SSM/LOGO%20SSM.png" alt="SSM · Subsea Mechatronics" width="220"></p>

# Mantenimiento SSM — App AppSheet

App de Google AppSheet para gestionar el mantenimiento de la flota de SSM (ROV, USV y Reels): checks con checklist propio de cada tipo de equipo, fallos, mantenimientos preventivos y correctivos, intervenciones e inmersiones, estado operativo de cada equipo y PDF archivados en Drive.

Elegimos AppSheet porque la empresa ya trabaja con Google Workspace y tiene incluido el plan AppSheet Core, así que no supone un coste adicional ni una plataforma nueva que mantener. Permite construir y modificar la app sin programar, funciona sin conexión en el móvil (imprescindible a bordo y en campañas), guarda los datos en Google Sheets y los PDF en Drive, y controla el acceso con las propias cuentas de Google de cada persona.

> **Sobre este repositorio:** muestra del diseño y la construcción de la app. Contiene la documentación técnica (este README), los scripts que generan las plantillas PDF y el manual de uso con pantallas dibujadas. No incluye datos de la empresa: ni el Excel/Sheet, ni las especificaciones internas; los nombres de personas de las maquetas son ficticios.

## Qué hace la app

- **Checks** predive, postdive y de verificación con el checklist de cada equipo: punto a punto con botones OK / FA / OS / N/A. No se puede cerrar con puntos vacíos, FA/OS sin comentario o FA sin fallo.
- **Fallos** con criticidad, foto y ciclo Abierto → En reparación → Pendiente de verificación → Cerrado. Se avisa por email a los supervisores.
- **Mantenimientos** correctivos (creados desde el fallo) y preventivos (plan con periodicidad, vencidos en rojo), con aprobación del supervisor.
- **Estado operativo** de cada equipo calculado a partir de sus fallos, con historial de cambios.
- **Intervenciones e inmersiones** de cada campaña, con horas y profundidad.
- **PDF automáticos** guardados en Drive y accesibles desde la app: mantenimiento aprobado, inmersión, informe de intervención con versiones e informe mensual.
- **Sin conexión** en el móvil y **manual de uso** accesible desde el menú.

Hecho sin programación en AppSheet: 17 tablas en Google Sheets, columnas virtuales, slices, acciones encadenadas, *format rules* y bots. Solo las plantillas PDF y el manual se generan con scripts.

## Estructura del repositorio

| Carpeta / archivo | Contenido |
|---|---|
| `README.md` | Modelo de datos, fórmulas, acciones, bots, vistas y seguimiento de la construcción |
| `logo SSM/` | Logo de la empresa |
| `plantillas/` | Scripts Node (`docx`) que generan las plantillas Google Docs de los PDF (mantenimiento, inmersión, intervención, informe mensual) y los `.docx` generados |
| `manual/` | `pantallas.py` (dibuja las pantallas del móvil con HTML + Edge headless), `manual.js` (genera el manual `.docx`), `img/` (pantallas) |

Especificación de origen (documentos internos, no incluidos en el repositorio):
- `SSM_Especificacion_AppSheet_Mantenimiento_ROV.docx`: objetivos, historias de usuario US-01…US-08, pruebas T01…T15 y entregas.
- `SSM_Descripcion_Funcional_Tablas_AppSheet.docx`: para qué sirve cada tabla y orden de implementación.

---

## 1. Dónde vive

| Elemento | Ubicación |
|---|---|
| App | **Mantenimiento SSM**, en la cuenta de **empresa** (Google Workspace, plan AppSheet Core), desplegada. Se desarrolló en una cuenta personal y se pasó con *Copy app* (ver §5). |
| Datos | Google Sheets de la app (en la cuenta de empresa el archivo se llama `EQUIPOS`), una pestaña por tabla. **Está dentro de la carpeta de la app** `appsheet/data/SSM_Mantenimiento_Datos-<id>/` (movido 2026-11-24): las columnas File/Image buscan rutas relativas a la carpeta del Sheet, y los bots guardan en la carpeta de la app; si no coinciden, los PDF dan "not found". |
| Plantillas PDF | `appsheet/data/SSM_Mantenimiento_Datos-<id>/Plantillas/` (Google Docs). Fuentes: `plantillas/*.js`, que generan los `.docx`. |
| PDF generados | `…/PDF/Mantenimientos/`, `PDF/Inmersiones/`, `PDF/Intervenciones/`, `PDF/Informes/` |
| Datos iniciales | `SSM_Mantenimiento_Datos.xlsx` (no incluido en el repositorio): el Excel del que salió el Sheet. Ya no es la fuente de datos, solo sirve de copia inicial. |
| App anterior | *Mantenimiento ROV* (cuenta de empresa): modelo antiguo, no se reutiliza. |

La pestaña `LEEME` del Sheet es solo una nota y **no** se añade como tabla en la app.

---

## 2. Decisiones de diseño

1. **Checklist por tipo de equipo.** Cada tipo (`ROV`, `USV`, `Reel`) tiene una plantilla por defecto en `TIPOS_EQUIPO`. Un equipo nuevo hereda la plantilla de su tipo al darlo de alta (`EQUIPOS.ID_Plantilla`, valor inicial `[Tipo_Equipo].[ID_Plantilla_Defecto]`). Si un equipo concreto necesita un checklist distinto, se crea una plantilla con `ID_Equipo` relleno y se le asigna.
2. **Sin distinción pre/post en los puntos.** El checklist es el mismo en predive, postdive y verificación. Los puntos que no tocan se marcan **N/A**: no se puede cerrar un check con líneas vacías (T03), decidido el 2026-11-23. `CHECKS.Tipo_Check` solo deja constancia del tipo de revisión.
3. **Respuestas OK / FA / OS / N/A.** FA y OS obligan a escribir un comentario. **Todo FA debe tener un fallo** (botón 🔧) antes de cerrar el check; OS no lo necesita (decidido 2026-11-23).
4. **Histórico inmutable.** `CHECK_RESPUESTAS` copia `Orden`, `Seccion` y `Pregunta` del punto, así que cambiar una plantilla no altera los checks antiguos. Para cambios grandes se crea una plantilla nueva (`PLT-ROV-v2`) en lugar de editar la vigente.
5. **Fallos independientes de los mantenimientos.** Se relacionan a través de la tabla puente `FALLO_MANTENIMIENTO`, que admite varios fallos por mantenimiento y varios mantenimientos por fallo.
6. **IDs con `UNIQUEID()`** en todas las tablas de movimientos, para evitar choques cuando varias personas trabajan sin conexión. Las tablas maestras usan códigos legibles (`ROV-01`, `OP-01`, `PLT-ROV-v1`, `ITM-001`).
7. **`OPERARIOS` sustituye a `USUARIOS`** de la especificación. AppSheet identifica a cada usuario por su `Email` (`USEREMAIL()`); los operarios sin email pueden figurar como técnicos u operadores, pero no pueden entrar en la app.
8. **Estado operativo calculado.** No es una columna del Sheet: es una columna virtual en `EQUIPOS`, y sus cambios se guardan en `HISTORIAL_ESTADOS`.
9. **Desarrollo en la cuenta personal** y copia a la de empresa al terminar (hecho el 2026-11-30).
10. **Datos en Google Sheets, no en AppSheet Database:** con el plan Core, una base de datos de AppSheet admite 2.500 filas, y cada check crea 28 filas en `CHECK_RESPUESTAS`.

---

## 3. Esquema de relaciones

```mermaid
erDiagram
    TIPOS_EQUIPO ||--o{ EQUIPOS : "tipo"
    TIPOS_EQUIPO }o--o| CHECK_PLANTILLAS : "plantilla por defecto"
    CHECK_PLANTILLAS ||--o{ EQUIPOS : "plantilla asignada"
    CHECK_PLANTILLAS ||--|{ CHECK_ITEMS : "contiene (part of)"
    EQUIPOS ||--o{ INMERSIONES : ""
    INTERVENCIONES ||--|{ INMERSIONES : "contiene (part of)"
    EQUIPOS ||--o{ CHECKS : ""
    INMERSIONES ||--o{ CHECKS : ""
    CHECK_PLANTILLAS ||--o{ CHECKS : ""
    CHECKS ||--|{ CHECK_RESPUESTAS : "contiene (part of)"
    CHECK_ITEMS ||--o{ CHECK_RESPUESTAS : ""
    EQUIPOS ||--o{ FALLOS : ""
    CHECKS ||--o{ FALLOS : "origen"
    INMERSIONES ||--o{ FALLOS : "origen"
    FALLOS ||--o{ CHECK_RESPUESTAS : "vincula"
    EQUIPOS ||--o{ MANTENIMIENTOS : ""
    PLAN_PREVENTIVOS ||--o{ MANTENIMIENTOS : "ejecuta"
    EQUIPOS ||--o{ PLAN_PREVENTIVOS : ""
    MANTENIMIENTOS ||--o{ FALLO_MANTENIMIENTO : "contiene (part of)"
    FALLOS ||--o{ FALLO_MANTENIMIENTO : ""
    EQUIPOS ||--o{ DOCUMENTOS : ""
    EQUIPOS ||--o{ HISTORIAL_ESTADOS : ""
    OPERARIOS ||--o{ CHECKS : "técnico / validador"
```

`OPERARIOS` está referenciada además desde `INTERVENCIONES`, `INMERSIONES`, `FALLOS`, `MANTENIMIENTOS`, `PLAN_PREVENTIVOS`, `DOCUMENTOS` y `HISTORIAL_ESTADOS`. Esas líneas no se dibujan para no saturar el diagrama.

**Flujo principal:** Intervención → Inmersión (equipo) → Check (se generan sus respuestas desde la plantilla del equipo) → respuesta FA/OS → Fallo → Mantenimiento correctivo vinculado → Verificación y aprobación → Estado recalculado → PDF.

---

## 4. Tablas

Notación: 🔑 = KEY, 🏷️ = LABEL, *Ini* = Initial value, *Fórm* = App formula. **Part of** = la referencia tiene marcado *Is a part of?*: las filas hijas se crean y ven dentro del registro padre.

Fórmula estándar "usuario actual", abreviada como **`[yo]`** en las tablas de abajo:
`ANY(SELECT(OPERARIOS[ID_Operario], [Email] = USEREMAIL()))`

### 4.1 Maestras

#### EQUIPOS — inventario de la flota
Una fila por equipo físico, creada al incorporarlo al inventario (nunca una fila por uso). Es la ficha de la que cuelgan checks, fallos, mantenimientos, inmersiones, documentos e historial.

| Columna | Tipo | Notas |
|---|---|---|
| `ID_Equipo` 🔑 | Text | `ROV-01`, `USV-01`, `REEL-01`… |
| `Tipo_Equipo` | Ref → TIPOS_EQUIPO | |
| `Nombre` 🏷️ | Text | FULA, MERO, BLUEBOAT… |
| `Codigo_Historico` | Text | |
| `ID_Plantilla` | Ref → CHECK_PLANTILLAS | **App formula** (sin Initial value): checklist propio activo del equipo si existe; si no, el defecto de su tipo: `IF(ISNOTBLANK(ANY(SELECT(CHECK_PLANTILLAS[ID_Plantilla], AND([ID_Equipo] = [_THISROW].[ID_Equipo], [Activa])))), ANY(SELECT(CHECK_PLANTILLAS[ID_Plantilla], AND([ID_Equipo] = [_THISROW].[ID_Equipo], [Activa]))), [Tipo_Equipo].[ID_Plantilla_Defecto])`. USV/Reel quedan vacíos (sin checklist). Ojo: si se crea una versión nueva de un checklist, los equipos existentes no se recalculan hasta que se editan. |
| `Fecha_Alta` | Date | Ini `TODAY()` |
| `Activo` | Yes/No | Ini `TRUE` |
| `Observaciones` | LongText | |
| `Estado_Operativo` *(virtual)* | Text | Ver fórmula abajo |

**Estado operativo** (solo cuentan los fallos no cerrados del equipo):

| Condición | Estado |
|---|---|
| Fallo bloqueante *Abierto* | NO OPERATIVO |
| Fallo bloqueante *En reparación* | EN MANTENIMIENTO |
| Fallo bloqueante *Pendiente de verificación* | PENDIENTE DE VERIFICACIÓN |
| Solo fallos no bloqueantes sin cerrar | OPERATIVO CON OBSERVACIONES |
| Ningún fallo sin cerrar | OPERATIVO |

```
IFS(
  COUNT(SELECT([Related FALLOSs][ID_Fallo], AND([Bloqueante], [Estado] = "Abierto"))) > 0, "NO OPERATIVO",
  COUNT(SELECT([Related FALLOSs][ID_Fallo], AND([Bloqueante], [Estado] = "En reparación"))) > 0, "EN MANTENIMIENTO",
  COUNT(SELECT([Related FALLOSs][ID_Fallo], AND([Bloqueante], [Estado] = "Pendiente de verificación"))) > 0, "PENDIENTE DE VERIFICACIÓN",
  COUNT(SELECT([Related FALLOSs][ID_Fallo], [Estado] <> "Cerrado")) > 0, "OPERATIVO CON OBSERVACIONES",
  TRUE, "OPERATIVO"
)
```
Reglas propuestas: pendientes de acordar con el supervisor (es solo cambiar la fórmula).

**Registro en el historial.** `Estado_Registrado` *(virtual, Text)* = último `Estado_Nuevo` del historial del equipo (o `OPERATIVO` si no hay):
```
IF(ISBLANK(MAXROW("HISTORIAL_ESTADOS", "Fecha", [ID_Equipo] = [_THISROW].[ID_Equipo])), "OPERATIVO", LOOKUP(MAXROW("HISTORIAL_ESTADOS", "Fecha", [ID_Equipo] = [_THISROW].[ID_Equipo]), "HISTORIAL_ESTADOS", "ID_Historial", "Estado_Nuevo"))
```
- Acción `Registrar cambio estado` (EQUIPOS, Hide): add row a `HISTORIAL_ESTADOS` con `ID_Equipo`, `Estado_Anterior` = `[Estado_Registrado]`, `Estado_Nuevo` = `[Estado_Operativo]`, `Evento_Origen` = `"Cambio en fallos"`, `Autorizado_Por` = `[yo]`. Only if `[Estado_Operativo] <> [Estado_Registrado]`.
- Acción `Actualizar historial` (FALLOS, Hide): execute on set of rows → `EQUIPOS`, `LIST([ID_Equipo])`, `Registrar cambio estado`.
- `FALLOS_Form` → Form Saved → `Actualizar historial`.
- Toda acción que cambie el estado de un fallo sin pasar por el formulario debe terminar llamando a `Actualizar historial`.

`EQUIPOS_Detail` (system view), Column order manual: `Nombre`, `Tipo_Equipo`, `Estado_Operativo`, `ID_Plantilla`, `Codigo_Historico`, `Fecha_Alta`, `Activo`, `Observaciones` y todas las `Related …`. **Ojo:** con orden manual, las columnas no listadas no se muestran.

Datos: 14 equipos (ROV-01…05 FULA, FULA XL, BICUDA, MERO, TOYO · USV-01…02 BLUEBOAT, PIPEYE · REEL-01…07).

#### TIPOS_EQUIPO — tipos y su checklist por defecto
| Columna | Tipo | Notas |
|---|---|---|
| `Tipo_Equipo` 🔑🏷️ | Text | `ROV`, `USV`, `Reel` |
| `Descripcion` | Text | |
| `ID_Plantilla_Defecto` | Ref → CHECK_PLANTILLAS | Solo `ROV` tiene plantilla de momento |

#### OPERARIOS — personas
Personas que usan la app o figuran en los registros. Controla permisos y autoría.

| Columna | Tipo | Notas |
|---|---|---|
| `ID_Operario` 🔑 | Text | `OP-01`… |
| `Nombre` 🏷️ | Text | |
| `Iniciales` | Text | |
| `Email` | Email | Necesario para entrar en la app. Faltan algunos por completar. |
| `Rol` | Enum | `Operario`, `Supervisor`, `Admin` |
| `Activo` | Yes/No | |

Datos: 8 personas (5 operarios, 2 supervisores y 1 admin).

#### CHECK_PLANTILLAS — checklists por tipo y versión
| Columna | Tipo | Notas |
|---|---|---|
| `ID_Plantilla` 🔑 | Text | `PLT-ROV-v1` |
| `Nombre` 🏷️ | Text | "Checklist ROV (genérico)" |
| `Tipo_Equipo` | Ref → TIPOS_EQUIPO | |
| `ID_Equipo` | Ref → EQUIPOS | Vacío = genérica del tipo. No requerido. |
| `Version` | Number | Ini `1` |
| `Fecha_Vigencia` | Date | Ini `TODAY()` |
| `Activa` | Yes/No | Ini `TRUE` |
| `Observaciones` | LongText | |

#### CHECK_ITEMS — puntos de cada plantilla
No guarda resultados: define las preguntas que se copian a `CHECK_RESPUESTAS`.

| Columna | Tipo | Notas |
|---|---|---|
| `ID_Item` 🔑 | Text | `ITM-001`… · Ini `UNIQUEID()` para los nuevos |
| `ID_Plantilla` | Ref → CHECK_PLANTILLAS | **Part of** |
| `Orden` | Number | 10, 20, 30… |
| `Grupo` | Text | `ROV_TMS`, `CONTROL`, `WINCH`, `OTRAS_POST` |
| `Grupo_Nombre` | Text | ROV / TMS, Puesto de control, Chigre, Otras comprobaciones post-inmersión |
| `Seccion` | Text | En español |
| `Pregunta` 🏷️ | LongText | En español |
| `Texto_Original_EN` | LongText | Texto original del procedimiento |
| `Obligatorio` | Yes/No | Ini `TRUE` |
| `Tipo_Respuesta` | Text | Ini `"OK/FA/OS/N/A"` |

Datos: 28 puntos de `PLT-ROV-v1` (ITM-001…028). USV y Reel aún sin checklist.

### 4.2 Operaciones

#### INTERVENCIONES — campañas o trabajos
Una fila por campaña. Puede usar varios equipos y agrupa sus inmersiones.

| Columna | Tipo | Notas |
|---|---|---|
| `ID_Intervencion` 🔑 | Text | Ini `UNIQUEID()` |
| `Proyecto` 🏷️ | Text | |
| `Cliente` | Text | |
| `Lugar` | Text | |
| `Fecha_Inicio` | Date | Ini `TODAY()` |
| `Fecha_Fin` | Date | |
| `Responsable` | Ref → OPERARIOS | Ini `[yo]` |
| `Estado` | Enum | `Planificada`, `En curso`, `Finalizada` · Ini `"Planificada"` |
| `Observaciones` | LongText | |

#### INMERSIONES — cada salida al agua de un equipo
| Columna | Tipo | Notas |
|---|---|---|
| `ID_Inmersion` 🔑 | Text | Ini `UNIQUEID()` |
| `ID_Intervencion` | Ref → INTERVENCIONES | **Part of** |
| `ID_Equipo` | Ref → EQUIPOS | |
| `Fecha` | Date | Ini `TODAY()` |
| `Operador` | Ref → OPERARIOS | Ini `[yo]` |
| `Hora_Inicio` / `Hora_Fin` | Time | |
| `Profundidad_Max_m` | Decimal | |
| `Observaciones` | LongText | |
| `Titulo` 🏷️ *(virtual)* | Text | Fórm `CONCATENATE([ID_Equipo].[Nombre], " · ", TEXT([Fecha], "DD/MM/YYYY"))` |

### 4.3 Checks

#### CHECKS — cabecera de cada checklist ejecutado
| Columna | Tipo | Notas |
|---|---|---|
| `ID_Check` 🔑 | Text | Ini `UNIQUEID()` |
| `ID_Equipo` | Ref → EQUIPOS | Requerido · Valid If `SELECT(EQUIPOS[ID_Equipo], AND([Activo], ISNOTBLANK([ID_Plantilla])))` ("Este equipo todavía no tiene checklist") |
| `ID_Inmersion` | Ref → INMERSIONES | No *part of* (una verificación puede no tener inmersión). Valid If `SELECT(INMERSIONES[ID_Inmersion], [ID_Equipo] = [_THISROW].[ID_Equipo])` |
| `ID_Plantilla` | Ref → CHECK_PLANTILLAS | Ini `[ID_Equipo].[ID_Plantilla]` |
| `Tipo_Check` | Enum | `Predive`, `Postdive`, `Verificación` · Ini `"Predive"` |
| `Fecha` | DateTime | Ini `NOW()` |
| `Tecnico` | Ref → OPERARIOS | Ini `[yo]` |
| `Resultado` | Enum | `OK`, `OS`, `FA` (pendiente de automatizar) |
| `Estado` | Enum | `Abierto`, `Cerrado`, `Validado` · Ini `"Abierto"` |
| `Validado_Por` | Ref → OPERARIOS | |
| `Fecha_Validacion` | DateTime | |
| `Observaciones` | LongText | |
| `Titulo` 🏷️ *(virtual)* | Text | Fórm `CONCATENATE([ID_Equipo].[Nombre], " · ", [Tipo_Check], " · ", TEXT([Fecha], "DD/MM/YYYY"))` |
| `Sin_Marcar` *(virtual)* | Number | Fórm `COUNT(SELECT([Related CHECK_RESPUESTASs][ID_Respuesta], AND([Obligatorio], ISBLANK([Respuesta]))))` |
| `Sin_Comentario` *(virtual)* | Number | Fórm `COUNT(SELECT([Related CHECK_RESPUESTASs][ID_Respuesta], AND(IN([Respuesta], LIST("FA", "OS")), ISBLANK([Comentario]))))` |
| `Sin_Fallo` *(virtual)* | Number | Fórm `COUNT(SELECT([Related CHECK_RESPUESTASs][ID_Respuesta], AND([Respuesta] = "FA", ISBLANK([ID_Fallo]))))` |
| `Aviso_Cierre` *(virtual)* | Text | Fórm `IF(AND([Sin_Marcar] = 0, [Sin_Comentario] = 0, [Sin_Fallo] = 0), "Listo para cerrar", CONCATENATE("Faltan: ", [Sin_Marcar], " puntos por marcar · ", [Sin_Comentario], " FA/OS sin comentario · ", [Sin_Fallo], " FA sin fallo"))` · **Show If** `[Estado] = "Abierto"` (no en Valid If: bloquearía el cierre) |

#### CHECK_RESPUESTAS — una fila por punto de un check
| Columna | Tipo | Notas |
|---|---|---|
| `ID_Respuesta` 🔑 | Text | Ini `UNIQUEID()` |
| `ID_Check` | Ref → CHECKS | **Part of** |
| `ID_Item` | Ref → CHECK_ITEMS | |
| `Orden` / `Seccion` | Number / Text | Copia del punto |
| `Pregunta` 🏷️ | LongText | Copia del punto. **Editable** (la acción `Crear Respuesta` debe poder escribirla). En el formulario se muestra la virtual `Punto` = `[Pregunta]` (solo lectura) |
| `Obligatorio` | Yes/No | Copia del punto |
| `Respuesta` | Enum (Buttons) | `OK`, `FA`, `OS`, `N/A` |
| `Comentario` | LongText | Required? `AND(IN([Respuesta], LIST("FA", "OS")), CONTEXT("ViewType") = "form")`. Solo se exige en el formulario: si se exigiera siempre, los botones FA/OS fallarían al marcar antes de abrir el formulario. |
| `Medida` | Text | |
| `Foto` | Image | |
| `ID_Fallo` | Ref → FALLOS | Fallo creado o vinculado desde este punto |

### 4.4 Fallos y mantenimiento

#### FALLOS — anomalías detectadas
Permanece abierto hasta su resolución y validación. Afecta al estado operativo del equipo.

| Columna | Tipo | Notas |
|---|---|---|
| `ID_Fallo` 🔑 | Text | Ini `UNIQUEID()` · Show? desactivado |
| `ID_Equipo` | Ref → EQUIPOS | |
| `ID_Check` | Ref → CHECKS | Valid If `SELECT(CHECKS[ID_Check], [ID_Equipo] = [_THISROW].[ID_Equipo])` |
| `ID_Inmersion` | Ref → INMERSIONES | Valid If `SELECT(INMERSIONES[ID_Inmersion], [ID_Equipo] = [_THISROW].[ID_Equipo])` |
| `Fecha` | DateTime | Ini `NOW()` |
| `Subsistema` | Enum (+ otros valores) | Propulsión, Cámaras / Pan&Tilt, Iluminación, Comunicaciones, Umbilical / Tether, Estanqueidad / POD, Manipulador, Consola / Control, Chigre, Baterías, Estructura / Flotación, Otro |
| `Descripcion` | LongText | Requerido |
| `Criticidad` | Enum | `Baja`, `Media`, `Alta`, `Crítica` · Ini `"Media"` |
| `Bloqueante` | Yes/No | Ini `FALSE` · Valid If `OR([Bloqueante], [Criticidad] <> "Crítica")` (un fallo crítico debe ser bloqueante). Es la única marca de bloqueo: un fallo no crítico también puede ser bloqueante. |
| `Foto` | Image | |
| `Detectado_Por` | Ref → OPERARIOS | Ini `[yo]` |
| `Responsable` | Ref → OPERARIOS | |
| `Estado` | Enum | `Abierto`, `En reparación`, `Pendiente de verificación`, `Cerrado` · Ini `"Abierto"` · Editable If `NOT(IN([ID_Fallo], FALLOS[ID_Fallo]))` (solo al crear; después lo mueven los botones) · Valid If `IF(NOT(IN([ID_Fallo], FALLOS[ID_Fallo])), LIST("Abierto", "Cerrado"), LIST("Abierto", "En reparación", "Pendiente de verificación", "Cerrado"))` (permite registrar un fallo ya arreglado) |
| `Fecha_Cierre` | DateTime | Show If `[Estado] = "Cerrado"` · Ini `IF([Estado] = "Cerrado", NOW(), "")` · Required If `[Estado] = "Cerrado"` · editable |
| `Validado_Por` | Ref → OPERARIOS | |
| `Titulo` 🏷️ *(virtual)* | Text | Fórm `CONCATENATE([ID_Equipo].[Nombre], " · ", [Subsistema], " · ", TEXT([Fecha], "DD/MM/YYYY"))` |
| `Grupo_Estado` *(virtual)* | Text | Display name "Estado" · Fórm `SWITCH([Estado], "Abierto", "1 · Abierto", "En reparación", "2 · En reparación", "Pendiente de verificación", "3 · Pendiente de verificación", "Cerrado", "4 · Cerrado", [Estado])` (ordena los grupos de la vista Fallos) |
| `Correctivos` *(virtual)* | List de Ref → MANTENIMIENTOS | Fórm `[Related FALLO_MANTENIMIENTOs][ID_Mantenimiento]` (muestra los correctivos dentro del fallo) |

> Subsistemas y criticidad son una propuesta: la especificación pide acordar las reglas de criticidad con el supervisor.

#### MANTENIMIENTOS — actuaciones preventivas y correctivas
| Columna | Tipo | Notas |
|---|---|---|
| `ID_Mantenimiento` 🔑 | Text | Ini `UNIQUEID()` |
| `ID_Equipo` | Ref → EQUIPOS | |
| `Tipo` | Enum | `Preventivo`, `Correctivo` · Ini `"Correctivo"` |
| `ID_Preventivo` | Ref → PLAN_PREVENTIVOS | Valid If `SELECT(PLAN_PREVENTIVOS[ID_Preventivo], [ID_Equipo] = [_THISROW].[ID_Equipo])` · Show If `[Tipo] = "Preventivo"` |
| `Fecha` | Date | Ini `TODAY()` |
| `Tecnico` | Ref → OPERARIOS | Ini `[yo]` |
| `Trabajos` | LongText | Required? `CONTEXT("ViewType") = "form"` (solo en el formulario, para que la acción *Crear correctivo* pueda crear el registro) |
| `Repuestos` | LongText | |
| `Foto` | Image | |
| `Resultado` | Enum | `Reparado`, `Reparado parcialmente`, `No reparado`, `Realizado`, `Realizado parcialmente`, `No realizado` · Valid If `IF([Tipo] = "Preventivo", LIST("Realizado", "Realizado parcialmente", "No realizado"), LIST("Reparado", "Reparado parcialmente", "No reparado"))` |
| `Estado_Validacion` | Enum | `Pendiente`, `Aprobado`, `Rechazado` · Ini `"Pendiente"` |
| `Validado_Por` | Ref → OPERARIOS | |
| `Fecha_Validacion` | DateTime | |
| `PDF` | File | |
| `Titulo` 🏷️ *(virtual)* | Text | Fórm `CONCATENATE([ID_Equipo].[Nombre], " · ", [Tipo], " · ", TEXT([Fecha], "DD/MM/YYYY"))` |

#### FALLO_MANTENIMIENTO — puente fallo ↔ mantenimiento
| Columna | Tipo | Notas |
|---|---|---|
| `ID_Relacion` 🔑 | Text | Ini `UNIQUEID()` |
| `ID_Fallo` 🏷️ | Ref → FALLOS | Valid If `SELECT(FALLOS[ID_Fallo], AND([ID_Equipo] = [_THISROW].[ID_Mantenimiento].[ID_Equipo], [Estado] <> "Cerrado"))` |
| `ID_Mantenimiento` | Ref → MANTENIMIENTOS | **Part of** |

#### PLAN_PREVENTIVOS — tareas programadas
La planificación no sustituye al registro: al ejecutarla se crea un `MANTENIMIENTO` tipo Preventivo.

| Columna | Tipo | Notas |
|---|---|---|
| `ID_Preventivo` 🔑 | Text | Ini `UNIQUEID()` |
| `ID_Equipo` | Ref → EQUIPOS | |
| `Tarea` | Text | Requerido |
| `Periodicidad_Dias` | Number | Requerido |
| `Ultima_Ejecucion` | Date | Ini `TODAY()` · se actualiza al **aprobar** un mantenimiento Preventivo de la tarea (acción `Registrar ejecución`, ver 4.6) |
| `Proximo_Vencimiento` | Date | Fórm `[Ultima_Ejecucion] + [Periodicidad_Dias]` |
| `Responsable` | Ref → OPERARIOS | |
| `Estado` | Enum | `Activo`, `Suspendido` · Ini `"Activo"` |
| `Titulo` 🏷️ *(virtual)* | Text | Fórm `CONCATENATE([ID_Equipo].[Nombre], " · ", [Tarea])` |
| `Situacion` *(virtual)* | Text | Fórm `IF([Estado] = "Suspendido", "Suspendido", IF([Proximo_Vencimiento] < TODAY(), "Vencido", IF([Proximo_Vencimiento] <= TODAY() + 7, "Próximo", "Al día")))` |

### 4.5 Documentación y trazabilidad

#### DOCUMENTOS — PDF generados
Lo rellenan los bots al emitir cada PDF.

| Columna | Tipo | Notas |
|---|---|---|
| `ID_Documento` 🔑 | Text | Ini `UNIQUEID()` |
| `Tipo_Documento` | **Text** | `Mantenimiento`, `Inmersión`, `Intervención`. Era Enum y el bot fallaba con "Value 'Mantenimiento' … cannot be converted to type 'Enum'" (2026-11-24); como solo la rellena el bot, pasa a Text. |
| `Tabla_Origen` / `ID_Origen` | Text | Registro del que sale el PDF |
| `ID_Equipo` | Ref → EQUIPOS | No requerido (una intervención abarca varios) |
| `Fecha` | DateTime | Ini `NOW()` |
| `Version` | Number | Ini `1` |
| `Archivo` | File | |
| `Generado_Por` | Ref → OPERARIOS | Ini `[yo]` |
| `Titulo` 🏷️ *(virtual)* | Text | Fórm `CONCATENATE([Tipo_Documento], " · ", [ID_Equipo].[Nombre], " · ", TEXT([Fecha], "DD/MM/YYYY"))` |
| `Equipos` *(virtual)* | Text | Fórm `IF([Tabla_Origen] = "INTERVENCIONES", SUBSTITUTE(CONCATENATE(SELECT(EQUIPOS[Nombre], IN([ID_Equipo], SELECT(INMERSIONES[ID_Equipo], [ID_Intervencion] = [_THISROW].[ID_Origen])))), " , ", ", "), [ID_Equipo].[Nombre])` (en los informes de intervención, los ROV de sus inmersiones) |

#### HISTORIAL_ESTADOS — auditoría de cambios de estado
Tabla en modo **solo Adds**: nadie puede editar ni borrar filas desde la app; solo las añaden las acciones.
| Columna | Tipo | Notas |
|---|---|---|
| `ID_Historial` 🔑 | Text | Ini `UNIQUEID()` |
| `ID_Equipo` | Ref → EQUIPOS | |
| `Fecha` | DateTime | Ini `NOW()` |
| `Estado_Anterior` / `Estado_Nuevo` | **Text** | Valores: `OPERATIVO`, `OPERATIVO CON OBSERVACIONES`, `NO OPERATIVO`, `EN MANTENIMIENTO`, `PENDIENTE DE VERIFICACIÓN`. Eran Enum, pero el 2026-11-24 el Enum rechazó "OPERATIVO" y bloqueó la sincronización; como solo las rellenan fórmulas, pasan a Text. |
| `Motivo` | LongText | |
| `Evento_Origen` | Text | Qué lo provocó |
| `Autorizado_Por` | Ref → OPERARIOS | |
| `Titulo` 🏷️ *(virtual)* | Text | Fórm `CONCATENATE([ID_Equipo].[Nombre], " · ", [Estado_Nuevo], " · ", TEXT([Fecha], "DD/MM/YYYY"))` |

#### AYUDA y AJUSTES — tablas auxiliares
- `AYUDA` (`ID_Ayuda` · `Titulo` · `Enlace` Url): entrada de menú **Manual**, que abre el manual de uso (Google Doc).
- `AJUSTES` (una fila `CFG`: `ID_Ajuste` · `Dias_Sin_Check`): parámetros y fila de anclaje de los bots programados (informe mensual).

### 4.6 Acciones y eventos

| Acción | Tabla | Tipo (*Do this*) | Configuración | Position |
|---|---|---|---|---|
| `Crear Respuesta` | CHECK_ITEMS | Data: add a new row to another table using values from this row | Tabla destino `CHECK_RESPUESTAS`. Columnas: `ID_Check` = `MAXROW("CHECKS", "Fecha", [ID_Plantilla] = [_THISROW].[ID_Plantilla])`; `ID_Item`, `Orden`, `Seccion`, `Pregunta`, `Obligatorio` = la misma columna del punto | Hide |
| `Generar checklist` | CHECKS | Data: execute an action on a set of rows | Referenced Table `CHECK_ITEMS`; Referenced Rows `SELECT(CHECK_ITEMS[ID_Item], [ID_Plantilla] = [_THISROW].[ID_Plantilla])`; Referenced Action `Crear Respuesta`; Only if `ISBLANK([Related CHECK_RESPUESTASs])` (no duplica) | Hide |

| Vista | Evento | Acción |
|---|---|---|
| `CHECKS_Form` (system view) | Form Saved | `Generar checklist` |

**Cómo funciona:** al guardar un check nuevo, `Generar checklist` recorre los puntos de la plantilla del check y, para cada uno, `Crear Respuesta` añade una línea en `CHECK_RESPUESTAS`. Funciona sin conexión porque son acciones de la app, no bots.

> **Limitación conocida:** `Crear Respuesta` no recibe el ID del check que la lanzó (AppSheet solo permite pasar valores con `INPUT()` a acciones de tipo *set values*), así que localiza el check con `MAXROW`: el más reciente de esa plantilla. Solo fallaría si, justo durante el guardado, entrara por sincronización un check más nuevo de la misma plantilla.

Probado (2026-11-23): check nuevo de FULA → 28 líneas generadas, sin duplicados.

**Botones de respuesta** (tabla `CHECK_RESPUESTAS`, Position *Inline*, Only if `[ID_Check].[Estado] = "Abierto"`):

| Acción | Tipo | Configuración | Icono |
|---|---|---|---|
| `OK` | Data: set the values | `Respuesta` = `"OK"` | `check` |
| `N/A` | Data: set the values | `Respuesta` = `"N/A"` | `ban` |
| `Marcar FA` *(Hide)* | Data: set the values | `Respuesta` = `"FA"` | |
| `FA` | Grouped | `Marcar FA` → `Edit` (abre la línea para el comentario obligatorio) | `exclamation-triangle` |
| `Marcar OS` *(Hide)* | Data: set the values | `Respuesta` = `"OS"` | |
| `OS` | Grouped | `Marcar OS` → `Edit` | `comment` |

`CHECKS_Detail` (system view): **Max nested rows = 50**, para que se vean todas las líneas del check.

`CHECK_RESPUESTAS_Inline` (system view, Deck): Sort by `Orden` ascendente · Primary header `Pregunta` · Secondary header `Respuesta` · Summary `Comentario` · Main image None · Actions: solo `OK`, `N/A`, `FA`, `OS`.

**Crear fallo desde una línea** (tabla `CHECK_RESPUESTAS`):

| Acción | Tipo | Configuración | Position |
|---|---|---|---|
| `Asignar ID fallo` | Data: set the values | `ID_Fallo` = `UNIQUEID()` | Hide |
| `Registrar fallo` | Data: add a new row to another table | Tabla `FALLOS`: `ID_Fallo` = `[ID_Fallo]`, `ID_Equipo` = `[ID_Check].[ID_Equipo]`, `ID_Check` = `[ID_Check]`, `ID_Inmersion` = `[ID_Check].[ID_Inmersion]`, `Descripcion` = `CONCATENATE([Pregunta], ": ", [Comentario])`, `Foto` = `[Foto]` | Hide |
| `Abrir fallo` | App: go to another view | `LINKTOROW([ID_Fallo], "FALLOS_Form")` | Hide |
| `Crear fallo` | Grouped | `Asignar ID fallo` → `Registrar fallo` → `Abrir fallo`. Only if `AND(IN([Respuesta], LIST("FA", "OS")), ISNOTBLANK([Comentario]), ISBLANK([ID_Fallo]), [ID_Check].[Estado] = "Abierto")` · icono `wrench` | Inline (añadida a `CHECK_RESPUESTAS_Inline`) |

El ID del fallo se genera primero en la línea y después se crea el fallo con ese mismo ID: así la línea queda vinculada a su fallo.

**Cerrar check** (tabla `CHECKS`): Data: set the values → `Estado` = `"Cerrado"`, `Resultado` = `IF(IN("FA", [Related CHECK_RESPUESTASs][Respuesta]), "FA", IF(IN("OS", [Related CHECK_RESPUESTASs][Respuesta]), "OS", "OK"))` · Position Prominent · icono `lock` · Only if `AND([Estado] = "Abierto", [Sin_Marcar] = 0, [Sin_Comentario] = 0, [Sin_Fallo] = 0)` · con confirmación "¿Cerrar el check? Después no se podrán cambiar las respuestas."

**Validar** (tabla `CHECKS`): Data: set the values → `Estado` = `"Validado"`, `Validado_Por` = `[yo]`, `Fecha_Validacion` = `NOW()` · Position Prominent · icono `check-double` · Only if `AND([Estado] = "Cerrado", IN(ANY(SELECT(OPERARIOS[Rol], [Email] = USEREMAIL())), LIST("Supervisor", "Admin")))` · con confirmación.

> Para probar como otro usuario: en el editor, **Preview app as** → email del operario (p. ej. el de un Supervisor) → Apply.

**Crear correctivo desde un fallo** (tabla `FALLOS`). Ciclo del fallo: Abierto → **En reparación** → Pendiente de verificación → Cerrado.

| Acción | Tipo | Configuración |
|---|---|---|
| `Registrar correctivo` *(Hide)* | Add row → `MANTENIMIENTOS` | `ID_Mantenimiento` = `CONCATENATE([ID_Fallo], "-C", COUNT([Related FALLO_MANTENIMIENTOs]) + 1)`, `ID_Equipo` = `[ID_Equipo]`, `Tipo` = `"Correctivo"` |
| `Vincular correctivo` *(Hide)* | Add row → `FALLO_MANTENIMIENTO` | `ID_Fallo` = `[ID_Fallo]`, `ID_Mantenimiento` = misma fórmula (+ 1) |
| `Fallo en reparación` *(Hide)* | Set values | `Estado` = `"En reparación"` |
| `Abrir correctivo` *(Hide)* | Go to view | `LINKTOROW(CONCATENATE([ID_Fallo], "-C", COUNT([Related FALLO_MANTENIMIENTOs])), "MANTENIMIENTOS_Form")` (sin + 1: el vínculo ya existe) |
| `Crear correctivo` | Grouped | `Registrar correctivo` → `Vincular correctivo` → `Fallo en reparación` → `Actualizar historial` → `Abrir correctivo` · Prominent · icono `tools` · Only if `AND([Estado] <> "Cerrado", COUNT(SELECT([Related FALLO_MANTENIMIENTOs][ID_Relacion], [ID_Mantenimiento].[Estado_Validacion] = "Pendiente")) = 0)` (no deja crear otro mientras haya uno pendiente: evita correctivos vacíos si se cancela el formulario) |

El ID del correctivo es `<ID_Fallo>-C1`, `-C2`…: así varias acciones calculan el mismo ID sin guardarlo. Probado 2026-11-23 con BICUDA (T07).

**Terminar reparación y aprobar** (ciclo completo probado 2026-11-23 con BICUDA: T07, T08, T09).

| Acción | Tabla | Tipo | Configuración |
|---|---|---|---|
| `Marcar pendiente verificación` *(Hide)* | FALLOS | Set values | `Estado` = `"Pendiente de verificación"` |
| `Fallo a verificación` *(Hide)* | FALLOS | Grouped | `Marcar pendiente verificación` → `Actualizar historial` |
| `Terminar reparación` | MANTENIMIENTOS | Execute on set of rows | `FALLOS`, `[Related FALLO_MANTENIMIENTOs][ID_Fallo]`, `Fallo a verificación` · Prominent · icono `flag-checkered` · Only if `AND([Tipo] = "Correctivo", [Resultado] = "Reparado", [Estado_Validacion] = "Pendiente", COUNT(SELECT([Related FALLO_MANTENIMIENTOs][ID_Relacion], [ID_Fallo].[Estado] = "En reparación")) > 0)` · con confirmación |
| `Marcar cerrado` *(Hide)* | FALLOS | Set values | `Estado` = `"Cerrado"`, `Fecha_Cierre` = `NOW()`, `Validado_Por` = `[yo]` |
| `Cerrar fallo` *(Hide)* | FALLOS | Grouped | `Marcar cerrado` → `Actualizar historial` |
| `Marcar aprobado` *(Hide)* | MANTENIMIENTOS | Set values | `Estado_Validacion` = `"Aprobado"`, `Validado_Por` = `[yo]`, `Fecha_Validacion` = `NOW()` |
| `Cerrar fallos vinculados` *(Hide)* | MANTENIMIENTOS | Execute on set of rows | `FALLOS`, `SELECT([Related FALLO_MANTENIMIENTOs][ID_Fallo], [ID_Fallo].[Estado] = "Pendiente de verificación")`, `Cerrar fallo` |
| `Aprobar` | MANTENIMIENTOS | Grouped | `Cerrar fallos vinculados` → `Marcar aprobado` · Prominent · icono `thumbs-up` · Only if `AND([Estado_Validacion] = "Pendiente", ISNOTBLANK([Resultado]), IN(ANY(SELECT(OPERARIOS[Rol], [Email] = USEREMAIL())), LIST("Supervisor", "Admin")), COUNT(SELECT([Related FALLO_MANTENIMIENTOs][ID_Relacion], [ID_Fallo].[Estado] = "En reparación")) = 0)` · con confirmación |
| `Volver a reparación` *(Hide)* | FALLOS | Grouped | `Fallo en reparación` → `Actualizar historial` |
| `Devolver fallos a reparación` *(Hide)* | MANTENIMIENTOS | Execute on set of rows | `FALLOS`, `SELECT([Related FALLO_MANTENIMIENTOs][ID_Fallo], [ID_Fallo].[Estado] = "Pendiente de verificación")`, `Volver a reparación` |
| `Marcar rechazado` *(Hide)* | MANTENIMIENTOS | Set values | `Estado_Validacion` = `"Rechazado"`, `Validado_Por` = `[yo]`, `Fecha_Validacion` = `NOW()` |
| `Rechazar` | MANTENIMIENTOS | Grouped | `Devolver fallos a reparación` → `Marcar rechazado` · Prominent · icono `thumbs-down` · mismo Only if que `Aprobar` · con confirmación. Tras rechazar, el técnico crea otro correctivo desde el fallo (`-C2`). |


**PDF de mantenimiento** (probado 2026-11-24: T10, T11).

| Elemento | Configuración |
|---|---|
| `Guardar ruta PDF` *(Hide, MANTENIMIENTOS)* | Set values: `PDF` = `CONCATENATE("PDF/Mantenimientos/MANT_", [ID_Mantenimiento], ".pdf")` |
| `Registrar documento PDF` *(Hide, MANTENIMIENTOS)* | Add row → `DOCUMENTOS`: `Tipo_Documento` = `"Mantenimiento"`, `Tabla_Origen` = `"MANTENIMIENTOS"`, `ID_Origen` = `[ID_Mantenimiento]`, `ID_Equipo` = `[ID_Equipo]`, `Archivo` = misma ruta, `Generado_Por` = `[Validado_Por]` (en un bot `USEREMAIL()` no es quien pulsó) |
| `Registrar PDF` *(Hide)* | Grouped: `Registrar documento PDF` → `Guardar ruta PDF` (si falla el registro, tampoco se guarda la ruta y se nota enseguida) |
| `Abrir PDF` | External: open a file, File `[PDF]` · Prominent · icono `file-pdf` · Only if `ISNOTBLANK([PDF])` |
| Bot `PDF mantenimiento aprobado` | Evento *Mantenimiento aprobado*: source App, tabla `MANTENIMIENTOS`, solo Updates, Condition `AND([_THISROW_BEFORE].[Estado_Validacion] <> "Aprobado", [_THISROW_AFTER].[Estado_Validacion] = "Aprobado")`. Paso 1 `Crear PDF`: Create a new file, PDF, plantilla Google Doc, Folder `"PDF/Mantenimientos"`, Prefix `CONCATENATE("MANT_", [ID_Mantenimiento])`, **Disable Timestamp activado**. Paso 2 `Guardar ruta`: Run a data action → `Registrar PDF` |

Plantilla con formato: `plantillas/Plantilla_PDF_Mantenimiento.docx` (subida a Drive, guardada como Google Docs en la carpeta `Plantillas` de la app y elegida en *Template*). Usa `<<Start: [Fallos]>>…<<End>>` para la tabla de fallos resueltos y `[ID_Preventivo].[Tarea]`, que exige que `MANTENIMIENTOS.ID_Preventivo` sea **Ref** (si es Text, el bot falla con "Column ID_Preventivo is not a Ref"). Los errores del bot se ven en **Monitor → Automation Monitor**.


**Aviso de fallo por email** (probado 2026-11-24: T15). Bot `Aviso de fallo`:
- Evento *Fallo registrado*: source App, tabla `FALLOS`, **Adds y Updates**, Condition `AND(ISNOTBLANK([_THISROW_AFTER].[Subsistema]), ISBLANK([_THISROW_BEFORE].[Subsistema]))` → un solo email por fallo, cuando ya tiene subsistema (los fallos creados desde una línea nacen vacíos y se completan en el formulario).
- Paso `Enviar aviso` (Send an email): **To** como *expresión* (matraz) `SELECT(OPERARIOS[Email], AND(IN([Rol], LIST("Supervisor", "Admin")), [Activo], ISNOTBLANK([Email])))` · **Subject** (texto con variables, las fórmulas entre `<< >>`): `<<IF([Bloqueante], "🔴 FALLO BLOQUEANTE", "Nuevo fallo")>>: <<[ID_Equipo].[Nombre]>> · <<[Subsistema]>>` · **Body**: equipo, subsistema, descripción, criticidad, bloqueante, detectado por, fecha y `<<[ID_Equipo].[Estado_Operativo]>>`.
- Con la app sin desplegar (o cuenta gratuita) los emails llegan **solo al creador de la app**.

**Preventivos** (probado 2026-11-26 con MERO, tarea "Revisión de propulsores": pasó de Vencido a Al día al aprobar).

| Acción | Tabla | Tipo | Configuración |
|---|---|---|---|
| `Registrar ejecución` *(Hide)* | PLAN_PREVENTIVOS | Set values | `Ultima_Ejecucion` = `MAX(LIST([Ultima_Ejecucion]) + SELECT([Related MANTENIMIENTOSs][Fecha], AND([Tipo] = "Preventivo", [Estado_Validacion] = "Aprobado")))` (nunca retrocede si se aprueba tarde un preventivo antiguo) |
| `Actualizar preventivo` *(Hide)* | MANTENIMIENTOS | Execute on set of rows | `PLAN_PREVENTIVOS`, `IF(AND([Tipo] = "Preventivo", ISNOTBLANK([ID_Preventivo])), LIST([ID_Preventivo]), LIST())`, `Registrar ejecución` |
| `Aprobar` | MANTENIMIENTOS | Grouped | ahora: `Cerrar fallos vinculados` → `Marcar aprobado` → `Actualizar preventivo` (debe ir después de `Marcar aprobado`) |
| `Hacer preventivo` | PLAN_PREVENTIVOS | Go to view | `LINKTOFORM("MANTENIMIENTOS_Form", "ID_Equipo", [ID_Equipo], "Tipo", "Preventivo", "ID_Preventivo", [ID_Preventivo])` · Prominent · icono `clipboard-check` · Only if `AND([Estado] = "Activo", COUNT(SELECT([Related MANTENIMIENTOSs][ID_Mantenimiento], [Estado_Validacion] = "Pendiente")) = 0)` |

Vista **Preventivos** (pestaña, icono `calendar-check`): deck sobre el slice `PREVENTIVOS_ACTIVOS` (`[Estado] = "Activo"`, Updates + Adds, sin Deletes), orden `Proximo_Vencimiento` ascendente (vencidas arriba), Primary `Titulo`, Secondary `Proximo_Vencimiento`, Summary `Situacion`, sin acciones en la lista. Format rules sobre `PLAN_PREVENTIVOS`: Vencido rojo `#D32F2F` `exclamation-circle` (Situacion + Proximo_Vencimiento, negrita) · Próximo ámbar `#F57C00` `clock` (ídem) · Al día verde `#388E3C` `check-circle` (Situacion).

**PDF de inmersión** (probado 2026-11-25). Columna física `INMERSIONES.PDF` (File), añadida en el Sheet + *Regenerate structure*.

| Elemento | Configuración |
|---|---|
| `Generar PDF` (INMERSIONES, Prominent, `file-pdf`, con confirmación) | Set values: `PDF` = `CONCATENATE("PDF/Inmersiones/INM_", [ID_Inmersion], "_", TEXT(NOW(), "YYYYMMDD_HHMMSS"), ".pdf")` · Only if `AND(ISBLANK([PDF]), ISNOTBLANK([Hora_Fin]), COUNT([Related CHECKSs]) > 0, COUNT(SELECT([Related CHECKSs][ID_Check], [Estado] = "Abierto")) = 0)` (propuesto exigir checks **validados**: `[Estado] <> "Validado"`) |
| `Registrar documento inmersión` *(Hide)* | Add row → DOCUMENTOS: `"Inmersión"`, `"INMERSIONES"`, `[ID_Inmersion]`, `[ID_Equipo]`, `Archivo` = `[PDF]`, `Generado_Por` = `[Operador]` |
| `Abrir PDF inmersión` (Prominent) | External: open a file `[PDF]` · Only if `ISNOTBLANK([PDF])` |
| Bot `PDF inmersión` | INMERSIONES, Updates, Condition `AND(ISBLANK([_THISROW_BEFORE].[PDF]), ISNOTBLANK([_THISROW_AFTER].[PDF]))` → Create a new file (plantilla `Plantilla_PDF_Inmersion`, Folder `"PDF/Inmersiones"`, Prefix `SUBSTITUTE(SUBSTITUTE([PDF], "PDF/Inmersiones/", ""), ".pdf", "")`, Disable Timestamp) → Run data action `Registrar documento inmersión` |

> **Nombres únicos:** si un PDF se regenera con el mismo nombre, Drive guarda varios archivos iguales y la app puede abrir el antiguo (y el navegador lo cachea). Por eso el nombre lleva fecha y hora. Para regenerar: borrar la celda `PDF` en el Sheet (y su fila en DOCUMENTOS) y pulsar *Generar PDF*.
> Las plantillas ocultan con `<<If: …>>…<<EndIf>>` lo que está vacío (Validado por, Observaciones, Fallos, Repuestos, Foto). Al sustituir una plantilla en Drive hay que volver a elegirla en el bot y volver a poner el logo.

**Formulario de línea** `CHECK_RESPUESTAS_Form` (system view): Column order manual = `Punto` (virtual, solo lectura), `Respuesta`, `Comentario`, `Medida`, `Foto`. `Pregunta` sigue editable para que la escriba `Crear Respuesta`.

> Limitación: si en el formulario de FA/OS se pulsa *Cancel*, la línea queda marcada sin comentario. Lo bloqueará la acción *Cerrar check*.

### 4.7 Nombres visibles (Display name)

Lo que ve el usuario; las fórmulas siguen usando el nombre interno. *(igual)* = no se cambia. Para las listas `Related …` que no estén aquí: el nombre de la tabla en español (si hay dos de la misma tabla, AppSheet añade "By <columna>": p. ej. `Related CHECKSs By Validado_Por` → *Checks validados*).

| Tabla | Columna → Display name |
|---|---|
| **EQUIPOS** | `ID_Equipo` → Código · `Tipo_Equipo` → Tipo · `Nombre` (igual) · `Codigo_Historico` → Código histórico · `ID_Plantilla` → Checklist · `Fecha_Alta` → Fecha de alta · `Activo` (igual) · `Observaciones` (igual) · `Estado_Operativo` → Estado · `Estado_Registrado` → Último estado registrado · `Related FALLOSs` → Fallos · `Related CHECKSs` → Checks · `Related MANTENIMIENTOSs` → Mantenimientos · `Related PLAN_PREVENTIVOSs` → Preventivos · `Related INMERSIONESs` → Inmersiones · `Related DOCUMENTOSs` → Documentos · `Related HISTORIAL_ESTADOSs` → Historial de estados · `Related CHECK_PLANTILLASs` → Checklists propios |
| **TIPOS_EQUIPO** | `Tipo_Equipo` → Tipo · `Descripcion` → Descripción · `ID_Plantilla_Defecto` → Checklist por defecto · `Related EQUIPOSs` → Equipos · `Related CHECK_PLANTILLASs` → Checklists |
| **OPERARIOS** | `ID_Operario` → Código · `Nombre` (igual) · `Iniciales` (igual) · `Email` (igual) · `Rol` (igual) · `Activo` (igual) · `Related …` → nombre de la tabla en español |
| **CHECK_PLANTILLAS** | `ID_Plantilla` → Código · `Nombre` (igual) · `Tipo_Equipo` → Tipo de equipo · `ID_Equipo` → Equipo (si es propia) · `Version` → Versión · `Fecha_Vigencia` → En vigor desde · `Activa` (igual) · `Observaciones` (igual) · `Related CHECK_ITEMs` → Puntos · `Related EQUIPOSs` → Equipos que la usan · `Related TIPOS_EQUIPOs` → Tipos que la usan por defecto · `Related CHECKSs` → Checks realizados |
| **CHECK_ITEMS** | `ID_Item` → Código · `ID_Plantilla` → Checklist · `Orden` (igual) · `Grupo` (igual) · `Grupo_Nombre` → Nombre del grupo · `Seccion` → Sección · `Pregunta` (igual) · `Texto_Original_EN` → Texto original (inglés) · `Obligatorio` (igual) · `Tipo_Respuesta` → Tipo de respuesta · `Related CHECK_RESPUESTASs` → Respuestas |
| **INTERVENCIONES** | `ID_Intervencion` → Código · `Proyecto` (igual) · `Cliente` (igual) · `Lugar` (igual) · `Fecha_Inicio` → Fecha de inicio · `Fecha_Fin` → Fecha de fin · `Responsable` (igual) · `Estado` (igual) · `Observaciones` (igual) · `Related INMERSIONESs` → Inmersiones |
| **INMERSIONES** | `ID_Inmersion` → Código · `ID_Intervencion` → Intervención · `ID_Equipo` → Equipo · `Fecha` (igual) · `Operador` (igual) · `Hora_Inicio` → Hora de inicio · `Hora_Fin` → Hora de fin · `Profundidad_Max_m` → Profundidad máx. (m) · `Observaciones` (igual) · `Titulo` → Título · `Related CHECKSs` → Checks · `Related FALLOSs` → Fallos |
| **CHECKS** | `ID_Check` → Código · `ID_Equipo` → Equipo · `ID_Inmersion` → Inmersión · `ID_Plantilla` → Checklist · `Tipo_Check` → Tipo · `Fecha` (igual) · `Tecnico` → Técnico · `Resultado` (igual) · `Estado` (igual) · `Validado_Por` → Validado por · `Fecha_Validacion` → Fecha de validación · `Observaciones` (igual) · `Titulo` → Título · `Sin_Marcar` → Puntos sin marcar · `Sin_Comentario` → FA/OS sin comentario · `Sin_Fallo` → FA sin fallo · `Aviso_Cierre` → Aviso · `Related FALLOSs` → Fallos · `Related CHECK_RESPUESTASs` → Puntos del checklist |
| **CHECK_RESPUESTAS** | `ID_Respuesta` → Código · `ID_Check` → Check · `ID_Item` → Punto · `Orden` (igual) · `Seccion` → Sección · `Pregunta` (igual) · `Obligatorio` (igual) · `Respuesta` (igual) · `Comentario` (igual) · `Medida` (igual) · `Foto` (igual) · `ID_Fallo` → Fallo |
| **FALLOS** | `ID_Fallo` → Código · `ID_Equipo` → Equipo · `ID_Check` → Check · `ID_Inmersion` → Inmersión · `Fecha` (igual) · `Subsistema` (igual) · `Descripcion` → Descripción · `Criticidad` (igual) · `Bloqueante` (igual) · `Foto` (igual) · `Detectado_Por` → Detectado por · `Responsable` (igual) · `Estado` (igual) · `Fecha_Cierre` → Fecha de cierre · `Validado_Por` → Validado por · `Titulo` → Título · `Correctivos` (igual) · `Related CHECK_RESPUESTASs` → Puntos del checklist · `Related FALLO_MANTENIMIENTOs` → Vínculos con mantenimientos |
| **MANTENIMIENTOS** | `ID_Mantenimiento` → Código · `ID_Equipo` → Equipo · `Tipo` (igual) · `ID_Preventivo` → Tarea preventiva · `Fecha` (igual) · `Tecnico` → Técnico · `Trabajos` → Trabajos realizados · `Repuestos` → Repuestos utilizados · `Foto` (igual) · `Resultado` (igual) · `Estado_Validacion` → Validación · `Validado_Por` → Validado por · `Fecha_Validacion` → Fecha de validación · `PDF` (igual) · `Titulo` → Título · `Fallos` (igual) · `Related FALLO_MANTENIMIENTOs` → Vínculos con fallos |
| **FALLO_MANTENIMIENTO** | `ID_Relacion` → Código · `ID_Fallo` → Fallo · `ID_Mantenimiento` → Mantenimiento |
| **PLAN_PREVENTIVOS** | `ID_Preventivo` → Código · `ID_Equipo` → Equipo · `Tarea` (igual) · `Periodicidad_Dias` → Cada (días) · `Ultima_Ejecucion` → Última ejecución · `Proximo_Vencimiento` → Próximo vencimiento · `Responsable` (igual) · `Estado` (igual) · `Titulo` → Título · `Situacion` → Situación · `Related MANTENIMIENTOSs` → Ejecuciones |
| **DOCUMENTOS** | `ID_Documento` → Código · `Tipo_Documento` → Tipo · `Tabla_Origen` → Tabla de origen · `ID_Origen` → Registro de origen · `ID_Equipo` → Equipo · `Fecha` (igual) · `Version` → Versión · `Archivo` (igual) · `Generado_Por` → Generado por · `Titulo` → Título |
| **HISTORIAL_ESTADOS** | `ID_Historial` → Código · `ID_Equipo` → Equipo · `Fecha` (igual) · `Estado_Anterior` → Estado anterior · `Estado_Nuevo` → Estado nuevo · `Motivo` (igual) · `Evento_Origen` → Origen · `Autorizado_Por` → Registrado por · `Titulo` → Título |

---

## 5. Seguimiento de la construcción

| # | Paso | Estado |
|---|---|---|
| 1 | Excel subido a Drive (cuenta personal) y convertido a Google Sheets | ✅ Hecho |
| 2 | App creada desde el Sheet (Extensiones → AppSheet) | ✅ Hecho |
| 3–4 | Añadidas las 15 tablas (sin `LEEME`) | ✅ Hecho |
| 5–19 | Columnas configuradas en las 15 tablas (sección 4) | ✅ Hecho |
| 20 | Generar `CHECK_RESPUESTAS` al crear un check, desde la plantilla del equipo (sección 4.6) | ✅ Hecho y probado |
| 21 | Botones para marcar cada punto: OK / FA / OS / N/A, y lista de líneas limpia (sección 4.6) | ✅ Hecho y probado |
| 22 | Crear fallo desde una línea FA/OS, vinculado a la línea (T04) (sección 4.6) | ✅ Hecho y probado |
| 23-0 | Vista **Checks** (Deck, CHECKS, position middle): Sort `Fecha` desc · Group by `Estado` · Primary `Titulo` · Secondary `Tecnico` · Summary `Resultado` · icono `clipboard-check` | ✅ Hecho |
| 23 | Cerrar check: bloquea si falta marcar un punto, un FA/OS sin comentario o un FA sin fallo (T03, T04) | ✅ Hecho y probado |
| 23e | Validar check (supervisor/admin) | ✅ Hecho y probado (con *Preview app as*) |
| 23b | Estado operativo calculado en `EQUIPOS` + registro en `HISTORIAL_ESTADOS` (T05, T06) | ✅ Hecho y probado |
| 23c | Correctivo creado desde el fallo (T07) | ✅ Hecho y probado |
| 23h | Terminar reparación → fallos *Pendiente de verificación* (T08) | ✅ Hecho y probado |
| 23i | Aprobar mantenimiento (supervisor) → fallos *Cerrado* (T09) | ✅ Hecho y probado |
| 23i-b | Rechazar mantenimiento (supervisor) → fallos vuelven a *En reparación* | ✅ Hecho y probado |
| 23k | Formularios limpios (Column order manual; estados y validaciones solo cambian con botones): `CHECKS_Form` = ID_Equipo, ID_Inmersion, ID_Plantilla, Tipo_Check, Fecha, Tecnico, Observaciones · `FALLOS_Form` = ID_Equipo, ID_Check, ID_Inmersion, Fecha, Subsistema, Descripcion, Criticidad, Bloqueante, Foto, Detectado_Por, Responsable · `MANTENIMIENTOS_Form` = ID_Equipo, Tipo, ID_Preventivo, Fecha, Tecnico, Trabajos, Repuestos, Foto, Resultado | ✅ Hecho (2026-11-24) |
| 23l | Arreglos: `Trabajos` sin *Initial value*; *Only if* de `Crear correctivo` sin duplicados; columna virtual `FALLOS.Correctivos`; `HISTORIAL_ESTADOS` solo *Adds*; `PLT-ROV-v1` sin `ID_Equipo` | ✅ Hecho y probado (2026-11-24) |
| 24a | Vista **Fallos** (Deck, slice `Fallos_Abiertos` = `[Estado] <> "Cerrado"`, middle): Sort `Fecha` desc · Group by `Estado` · Primary `Titulo` · Secondary `Descripcion` · Summary `Criticidad` · Actions vacío · icono `exclamation-triangle` | ✅ Hecho y probado |
| 24b | Vista **Pendientes** (Dashboard, middle, icono `inbox`, tabs en móvil) con `Por validar` (Deck ref sobre slice `Checks_Por_Validar` = `[Estado] = "Cerrado"`; Primary `Titulo`, Secondary `Tecnico`, Summary `Resultado`) y `Por aprobar` (Deck ref sobre slice `Mant_Por_Aprobar` = `AND([Estado_Validacion] = "Pendiente", ISNOTBLANK([Resultado]), COUNT(SELECT([Related FALLO_MANTENIMIENTOs][ID_Relacion], [ID_Fallo].[Estado] = "En reparación")) = 0)`; Primary `Titulo`, Secondary `Trabajos`, Summary `Tecnico`). Show if `IN(ANY(SELECT(OPERARIOS[Rol], [Email] = USEREMAIL())), LIST("Supervisor", "Admin"))` | ✅ Hecho y probado |
| 24d | Vista **Equipos** (Deck, Group by `Tipo_Equipo`, Sort `ID_Equipo` asc, Primary `Nombre`, Secondary `Estado_Operativo`, Actions vacío, icono `robot`); borrada *Statistics*. Format rules sobre `EQUIPOS` (columnas `Nombre`, `Estado_Operativo`): NO OPERATIVO `#D32F2F` negrita · EN MANTENIMIENTO `#EF6C00` negrita · PENDIENTE DE VERIFICACIÓN `#F9A825` negrita · OPERATIVO CON OBSERVACIONES `#1565C0` | ✅ Hecho |
| 24e | Listas dentro de las fichas (Deck, Actions vacío, Main image None): `FALLOS_Inline` (Fecha desc; `Titulo` / `Descripcion` / `Estado`) · `CHECKS_Inline` (Fecha desc; `Titulo` / `Tecnico` / `Estado`) · `MANTENIMIENTOS_Inline` (Fecha desc; `Titulo` / `Trabajos` / `Estado_Validacion`) · `HISTORIAL_ESTADOS_Inline` (de tabla a Deck; Fecha desc; `Titulo` / `Estado_Anterior` / `Evento_Origen`) | ✅ Hecho |
| 24f | Fichas ordenadas (Column order manual): `FALLOS_Detail`, `MANTENIMIENTOS_Detail` (con virtual `Fallos` = `[Related FALLO_MANTENIMIENTOs][ID_Fallo]`), `CHECKS_Detail` | ✅ Hecho |
| 24g | Fichas ordenadas: `CHECK_RESPUESTAS_Detail` (Pregunta, Respuesta, Comentario, Medida, Foto, ID_Fallo, Seccion), `HISTORIAL_ESTADOS_Detail`, `DOCUMENTOS_Detail`; `DOCUMENTOS_Inline` (Deck, Titulo / Generado_Por). Nota: las fichas no muestran los campos vacíos | ✅ Hecho |
| 24h | Nombres visibles en todas las tablas (sección 4.7) | ✅ Hecho |
| 27a | Vista **Intervenciones** (Deck, middle, icono `ship`; Sort `Fecha_Inicio` desc, Group `Estado`, Primary `Proyecto`, Secondary `Lugar`, Summary `Cliente`). `INTERVENCIONES_Detail` / `_Form` ordenados. `INMERSIONES_Inline` (Deck, `Titulo` / `Operador` / `Profundidad_Max_m`) | ✅ Hecho y probado |
| 27b | Inmersión: `INMERSIONES_Form` y `_Detail` ordenados; `ID_Equipo` requerido con Valid If `SELECT(EQUIPOS[ID_Equipo], [Activo])`. Acciones Prominent en INMERSIONES: `Nuevo predive` / `Nuevo postdive` = `LINKTOFORM("CHECKS_Form", "ID_Equipo", [ID_Equipo], "ID_Inmersion", [ID_Inmersion], "ID_Plantilla", [ID_Equipo].[ID_Plantilla], "Tipo_Check", "Predive"/"Postdive")` (Only if no existe ya ese tipo de check en la inmersión) · `Iniciar inmersión` (`Hora_Inicio` = `TIMENOW()`) · `Terminar inmersión` (`Hora_Fin` = `TIMENOW()`) | ✅ Hecho y probado (T12) |
| 24i | Vistas restantes: `EQUIPOS_Form`, `CHECK_PLANTILLAS_Form/_Detail/_Inline`, `CHECK_ITEMS_Form/_Detail`, `CHECK_ITEMS_Inline` (Sort `Orden`, Group `Seccion`), `EQUIPOS_Inline` | ✅ Hecho |
| 24j | Checklist del equipo calculado (App formula) y checks solo para equipos con checklist | ✅ Hecho |
| 27c | PDF de inmersión (ver sección 4.6) | ✅ Hecho y probado |
| 27d | PDF de intervención con **versiones**: sin columna PDF en INTERVENCIONES; cada informe es una fila de DOCUMENTOS vinculada por `ID_Origen` (+ `Tabla_Origen` = "INTERVENCIONES"), `Version` = nº de informe. Virtuales: `DOCUMENTOS.Intervencion` (Ref) = `IF([Tabla_Origen] = "INTERVENCIONES", [ID_Origen], "")` y `INTERVENCIONES.Informes` (List de Ref DOCUMENTOS). El botón añade la fila; el bot (DOCUMENTOS, Adds, Tipo "Intervención") crea `PDF/Intervenciones/INT_<ID>_v<n>.pdf` con plantilla que usa `[Intervencion].[…]`. *Abrir último informe* abre la versión mayor (virtual File `INTERVENCIONES.Ultimo_Informe`). Bot `PDF intervención`: Prefix `SUBSTITUTE(SUBSTITUTE([Archivo], "PDF/Intervenciones/", ""), ".pdf", "")` con **Disable Timestamp encendido** | ✅ Hecho y probado 2026-11-25 |
| 27e | Preventivos: `Última ejecución` se actualiza al aprobar un mantenimiento Preventivo (ver 4.6) | ✅ Hecho y probado 2026-11-26 |
| 27f | `MANTENIMIENTOS.Resultado` según el tipo (Realizado… en preventivos, Reparado… en correctivos) | ✅ Hecho y probado 2026-11-26 |
| 27g | Vista Preventivos (slice de activas, vencidas arriba, colores), Situación con Próximo (≤ 7 días) y Suspendido, botón *Hacer preventivo* | ✅ Hecho y probado 2026-11-26 |
| 28a | Barra de abajo: Checks, Fallos, Intervenciones, Preventivos. **Equipos** y **Pendientes** pasan al menú. Menú de administración (visible para todos; permisos en T14): `Adm_Operarios` (table, group `Rol`), `Adm_Tipos` (table), `Adm_Checklists` (deck, group `Tipo_Equipo`), `Adm_Documentos` (deck, Fecha desc, group `Tipo_Documento`), `Adm_Historial` (table, Fecha desc) | ✅ Hecho 2026-11-26 |
| 28b | Vista **Fallos** sobre la tabla `FALLOS` (incluye cerrados; el slice `Fallos_Abiertos` ya no se usa en la pestaña), Group by `Grupo_Estado`, Primary `ID_Equipo`, Secondary `Descripcion`, Summary `Criticidad`. `FALLOS_Form` + `Estado`, `Fecha_Cierre` | ✅ Hecho y probado 2026-11-26 |
| 28c | Format rules sobre `FALLOS` (solo no cerrados, columna `Criticidad`): Crítica `#B71C1C` negrita `exclamation-circle` · Alta `#EF6C00` negrita `exclamation-triangle` · Media `#F9A825` negrita · Cerrado: `ID_Equipo`, `Descripcion`, `Criticidad` en gris `#9E9E9E` con `check` | ✅ Hecho 2026-11-26 |
| 28d | Virtual `CHECK_RESPUESTAS.Punto` = `CONCATENATE([Orden], ". ", [Pregunta])` (Label; `ID_Item` pasa a "Punto de plantilla"; `Pregunta` editable) en `CHECK_RESPUESTAS_Inline` (Primary), `_Detail` y `_Form` | ✅ Hecho 2026-11-26 |
| 28e | `FALLOS_Detail`: añadir `Related CHECK_RESPUESTASs` ("Punto del checklist") tras `ID_Check`. **Decisión (2026-11-26):** el vínculo fallo ↔ punto solo se crea con *Crear fallo* desde la línea FA/OS; un fallo creado con **+** puede indicar el Check pero no el punto | ✅ Hecho y probado 2026-11-26 |
| 28f | DOCUMENTOS sin edición: tabla con Adds + Deletes (sin Updates); acción de sistema **Add** con Only if `FALSE` (oculta + / Add; las acciones que añaden filas siguen funcionando) | ✅ Hecho y probado 2026-11-26 (Generar PDF intervención sigue funcionando) |
| 28g | `Adm_Documentos`: Group by `Tipo_Documento`, Primary `Titulo`, Secondary `Generado_Por`, Summary `Equipos` (virtual) | ✅ Hecho 2026-11-26 |
| 24 | ✅ Navegación base terminada (falta Intervenciones/Inmersiones y Preventivos cuando se monten). Vistas (navegación, el usuario lo encuentra "un lío"): pestañas Equipos (agrupados por tipo, estado en color), Checks, Fallos (no cerrados, agrupados por estado), Pendientes (supervisor: checks por validar y mantenimientos por aprobar); fichas sin códigos; quitar botones sobrantes en listas; format rules por estado | ✅ Hecho (completado en 27a, 27g y 28a) |
| 25 | Permisos por rol (Operario / Supervisor / Admin) | ⏸️ Aplazado por decisión del usuario (2026-11-26): la usarán 4 personas que conocen el proceso. Solo hay controles en botones (Validar/Aprobar por rol, acciones por estado) y DOCUMENTOS sin edición. Matriz propuesta en la conversación del 2026-11-26 si se retoma |
| 26 | Bots: PDF de mantenimiento ✅ · aviso por email de fallos ✅ · PDF de inmersión ✅ · PDF de intervención con versiones ✅ | ✅ Hecho |
| 27 | Pruebas T01–T15 (sección 6) | ✅ 14 de 15 PASS; T14 aplazada |
| 27z | Limpieza de datos de prueba (2026-11-26): vaciadas CHECKS, CHECK_RESPUESTAS, FALLOS, FALLO_MANTENIMIENTO, MANTENIMIENTOS, PLAN_PREVENTIVOS, INTERVENCIONES, INMERSIONES, DOCUMENTOS, HISTORIAL_ESTADOS (eliminando filas); `EQUIPOS.Estado_Registrado` = OPERATIVO; PDF de prueba borrados de Drive | ✅ Hecho |
| 27y | **Manual de uso** para los usuarios (11 apartados, 21 pantallas dibujadas): fuente en `manual/` (`pantallas.py` dibuja las pantallas con Edge headless → `manual/img/`; `manual.js` genera `Manual_App_Mantenimiento_SSM.docx`). Google Doc definitivo en el Drive de empresa (con logo; maquetación retocada a mano: sin salto de página por apartado). Entrada de menú **Manual** en la app (tabla `AYUDA`: `ID_Ayuda` · `Titulo` · `Enlace` tipo Url; vista deck `Manual`; acción *Abrir manual* = External: go to a website `[Enlace]` en Row Selected). Si se regenera el docx, rehacer esos retoques | ✅ Hecho 2026-11-30 |
| 29a | Tabla **AJUSTES** (una fila `CFG`; `ID_Ajuste` Key, `Dias_Sin_Check` = 60; solo Updates): ancla de los bots programados. En el Sheet de empresa (el archivo se llama *EQUIPOS*) | ✅ Hecho 2026-12-01 |
| 29b | **Fotos en los PDF.** Plantilla de mantenimiento: bloque *Fotos de los fallos*, después de *Evidencia fotográfica*: `<<If: COUNT(SELECT(FALLOS[ID_Fallo], AND(IN([ID_Fallo], [_THISROW].[Fallos]), ISNOTBLANK([Foto])))) > 0>>` · `<<Start: …mismo SELECT…>>` · `<<[Subsistema]>> · <<[Descripcion]>>` · `<<[Foto]>>` · `<<End>><<EndIf>>`. Pegado a mano en el Google Doc de empresa (y en `plantilla_mant.js`). Plantilla de inmersión: bloque *Fotos de los puntos FA / OS* (`SELECT(CHECK_RESPUESTAS[ID_Respuesta], AND(IN([ID_Check], [_THISROW].[Related CHECKSs]), IN([Respuesta], LIST("FA", "OS")), ISNOTBLANK([Foto])))`), igual, y en `plantilla_inm.js` | ⏳ Montado 2026-12-01, falta probarlo |
| 29c | **Informe mensual.** Virtual `INMERSIONES.Duracion_h` (Decimal, 1 decimal) = `IF(AND(ISNOTBLANK([Hora_Inicio]), ISNOTBLANK([Hora_Fin])), TOTALHOURS([Hora_Fin] - [Hora_Inicio]), 0)`. Acción `Registrar informe mensual` (AJUSTES, Hide): add row → DOCUMENTOS con `Tipo_Documento` "Informe mensual", `Tabla_Origen` "INFORMES", `ID_Origen` = `TEXT(EOMONTH(TODAY(), -1), "YYYY-MM")`, `Archivo` = `CONCATENATE("PDF/Informes/INFORME_", TEXT(EOMONTH(TODAY(), -1), "YYYY-MM"), ".pdf")`. Only if: ese mes aún no está en DOCUMENTOS. Bot `Informe mensual`: Schedule Monthly día 1 08:30, For each row AJUSTES, Filter `[ID_Ajuste] = "CFG"` (obligatorio con For each row) → Create file (`Plantilla_PDF_Informe_Mensual`, generada con `plantillas/plantilla_informe.js`; Folder `"PDF/Informes"`; Prefix `CONCATENATE("INFORME_", TEXT(EOMONTH(TODAY(), -1), "YYYY-MM"))`; Disable Timestamp) → Run data action `Registrar informe mensual` → Send email a Supervisor/Admin con el PDF adjunto. Periodo = mes anterior | ⏳ Montado 2026-12-01; probar con **Run** cuando haya datos de un mes completo |
| 29d | **Resumen semanal** por email (lunes 08:30, Supervisor/Admin): preventivos vencidos y próximos + equipos con checklist sin check en `AJUSTES.Dias_Sin_Check` días. Plan en la conversación del 2026-12-01 (virtuales `EQUIPOS.Ultimo_Check`, `Dias_Sin_Check`, `Sin_Check_Reciente`) | ⏸️ Aplazado por el usuario hasta que la app se use |
| 28 | Copiar app a la cuenta de empresa: co-autor + *Copy app* con datos, revisión de bots y Deploy (ver *Paso a la cuenta de empresa*) | ✅ Desplegada 2026-11-30 · faltan emails/roles y compartir |

### Lecciones aprendidas
- **Enum en columnas que rellenan acciones o bots:** si el valor no coincide exactamente con la lista *Values* (o la lista está vacía), la acción falla con "cannot be converted to type 'Enum'" y bloquea la sincronización o el bot. Para columnas que solo rellena la app, usar **Text** (`HISTORIAL_ESTADOS.Estado_Anterior/Estado_Nuevo`, `DOCUMENTOS.Tipo_Documento`).
- **`Require?` en columnas que rellena una acción:** usar `CONTEXT("ViewType") = "form"`, para que se exija en el formulario pero no bloquee la acción (`CHECK_RESPUESTAS.Comentario`, `MANTENIMIENTOS.Trabajos`, `FALLOS.Subsistema`). Nunca poner esa fórmula en *Initial value* ni en *App formula* (guarda "false").
- **Rutas de archivos:** el Sheet debe estar en la carpeta de la app (ver sección 1).
- **Acciones "add row" que pierden columnas:** el 2026-11-25 `Crear Respuesta` había perdido la fila `Pregunta = [Pregunta]` en *Set these columns* (las líneas se creaban sin texto desde el 23/11). Si una columna sale vacía en filas creadas por una acción, revisar primero el *Set these columns* de esa acción.
- **Editable? y acciones:** las acciones lanzadas desde *Form Saved* se evalúan en contexto "form"; una regla `CONTEXT("ViewType") <> "form"` en *Editable?* también las bloquea. Para mostrar un dato en un formulario sin que se pueda editar, usar una **columna virtual** (`CHECK_RESPUESTAS.Punto` = `[Pregunta]`) en lugar de bloquear la columna real.
- **Disable Timestamp?** es una pregunta en negativo: tiene que estar **encendido** (azul, círculo a la derecha) para que el archivo se llame exactamente como el Prefix. Apagado (gris), AppSheet añade `AAAAMMDD_HHMMSS_mmm` al nombre y la app no encuentra el PDF ("not found"). Revisarlo en los tres bots de PDF.
- **Errores de bots:** Monitor → Automation Monitor → ejecución → panel *Process* → *Error Message*.

### Paso a la cuenta de empresa
1. App personal → **Share** → correo de empresa como co-autor. Con la cuenta de empresa → **Copy app** copiando datos (AppSheet crea un Sheet nuevo en el Drive de empresa).
2. Revisar en la copia que las tablas apuntan al Sheet de empresa, y que cada bot de PDF usa una plantilla del Drive de empresa con **Disable Timestamp** encendido. Comprobar también que todos los bots están activados ✅.
3. **Deploy** (Manage → Deploy) ✅ 2026-11-30. Sin desplegar, los emails solo llegan al creador. El *deployment check* encontró una cabecera rota en el Sheet (`ID_Item` sobrescrita). Hubo que añadir descripción e industria y activar *Store content for offline use*. Los avisos de menú largo y caché en servidor se ignoraron.
4. Pendiente: emails y **roles reales** en `OPERARIOS` (ahora todos son Supervisor), compartir la app (*Use app*) con los usuarios, prueba final en empresa (PDF, aviso de fallo y fotos en PDF) y quitar a la cuenta de empresa como co-autor de la app personal.

### Pendientes y temas abiertos
- Checklists de **USV** y **Reel**: sin definir (no crear por ahora).
- **Plantillas específicas por equipo** (p. ej. ITM-023 "Motor eléctrico (chigre de fibra óptica de 3 km)" quizá no aplica a todos los ROV): no crear por ahora. Ojo, la prueba T02 pide que FULA y MERO muestren plantillas distintas.
- **Significado de los códigos:** confirmar FA y OS. Supuesto actual: OK = correcto, FA = fallo (*fault*), OS = observación, N/A = no aplica. Si OS es *Out of Service* (fuera de servicio), cambiar el icono a `power-off` y hacer que deje el equipo NO OPERATIVO.
- **Reglas de criticidad**, bloqueo y aptitud para inmersión: acordar con el supervisor antes de automatizar.
- **Resumen semanal por email** (29d) y probar el **informe mensual** (29c) cuando haya datos de un mes completo.
- **Permisos por rol** (paso 25, T14): aplazados.

---

## 6. Pruebas de aceptación (especificación §6)

| ID | Acción | Resultado esperado | Estado |
|---|---|---|---|
| T01 | Predive FULA | Plantilla FULA correcta | ✅ PASS 2026-11-26 (28 puntos del Checklist ROV genérico) |
| T02 | Predive MERO | Plantilla distinta | ✅ PASS 2026-11-26 (según el usuario). Ojo: hoy todos los ROV usan `PLT-ROV-v1`; el mecanismo de checklist propio por equipo (`EQUIPOS.ID_Plantilla`) queda por probar cuando exista uno |
| T03 | Dejar obligatorio vacío | Bloquea cierre | ✅ PASS 2026-11-26 |
| T04 | Marcar FA | Exige comentario y crea/vincula fallo | ✅ PASS 2026-11-26 |
| T05 | Abrir fallo crítico | Equipo NO OPERATIVO | ✅ PASS 2026-11-26 |
| T06 | Predive OK con fallo crítico abierto | Sigue NO OPERATIVO | ✅ PASS 2026-11-26 |
| T07 | Crear correctivo | Aparece en equipo y resumen | ✅ PASS 2026-11-23 (BICUDA; falta "resumen" = panel de flota) |
| T08 | Cerrar reparación sin verificar | No pasa a OPERATIVO | ✅ PASS 2026-11-23 (BICUDA) |
| T09 | Verificar y aprobar | Estado recalculado | ✅ PASS 2026-11-23 (BICUDA, como supervisor) |
| T10 | Aprobar mantenimiento | PDF generado | ✅ PASS 2026-11-24 (MERO: PDF con plantilla + fila en DOCUMENTOS) |
| T11 | Abrir PDF | Acceso desde AppSheet | ✅ PASS 2026-11-24 (botón Abrir PDF) |
| T12 | Intervención con 2 inmersiones | Relaciones correctas | ✅ PASS 2026-11-24 ("Prueba campaña": FULA y MERO; informe de intervención con versiones OK 2026-11-25) |
| T13 | Cambiar plantilla | Históricos intactos | ✅ PASS 2026-11-26 (texto del punto 10 cambiado y restaurado; el check antiguo conservó el texto original) |
| T14 | Técnico edita registro validado | Acceso denegado | ⏸️ Aplazada (sin permisos por ahora) |
| T15 | Crear fallo | Correo recibido por supervisor | ✅ PASS 2026-11-24 (prototipo: llega al creador; repetir tras desplegar en empresa) |

Para cada prueba hay que registrar fecha, usuario, equipo, PASS/FAIL, evidencia y defecto. Se ejecutan con perfil técnico y con perfil supervisor.
