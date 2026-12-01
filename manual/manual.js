// Genera el Manual de uso de la app Mantenimiento SSM (.docx, para convertir a Google Docs).
// Uso: node manual.js <carpeta_img> <salida.docx>   (requiere el paquete npm "docx")
const fs = require("fs");
const path = require("path");
const DOCX = process.env.DOCX_PATH || "docx";
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, ImageRun,
  WidthType, ShadingType, BorderStyle, AlignmentType, HeadingLevel, LevelFormat,
  Footer, PageNumber, PageBreak,
} = require(DOCX);

const IMG = process.argv[2];
const OUT = process.argv[3];
const FONT = "Arial";
const AZUL = "1F4E78";
const W = 9638; // ancho útil A4 con márgenes de 2 cm

// ---------- utilidades de texto ----------
// "**negrita**" dentro de una cadena
const runs = (s, o = {}) => s.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((t) =>
  t.startsWith("**") ? new TextRun({ text: t.slice(2, -2), bold: true, font: FONT, ...o })
                     : new TextRun({ text: t, font: FONT, ...o }));
const P = (s, o = {}) => new Paragraph({ children: runs(s, o.run || {}), spacing: { after: 120, line: 290 }, ...o.par });
const H1 = (s) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: s, font: FONT })], pageBreakBefore: true });
const H2 = (s) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: s, font: FONT })] });

let lista = 0;
const pasos = (items) => { lista++; const inst = lista; return items.map((s) => new Paragraph({
  children: runs(s), numbering: { reference: "pasos", level: 0, instance: inst }, spacing: { after: 80, line: 280 } })); };
const vinetas = (items) => items.map((s) => new Paragraph({
  children: runs(s), numbering: { reference: "vinetas", level: 0 }, spacing: { after: 60, line: 280 } }));

// ---------- tablas ----------
const sinBorde = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const sinBordes = { top: sinBorde, bottom: sinBorde, left: sinBorde, right: sinBorde };
const borde = { style: BorderStyle.SINGLE, size: 4, color: "BFBFBF" };
const bordes = { top: borde, bottom: borde, left: borde, right: borde };

function tabla(cab, filas, anchos) {
  const celda = (contenido, w, o = {}) => new TableCell({
    width: { size: w, type: WidthType.DXA }, borders: bordes,
    margins: { top: 70, bottom: 70, left: 110, right: 110 }, ...o,
    children: [new Paragraph({ children: Array.isArray(contenido) ? contenido : runs(contenido, o.run || {}) })],
  });
  return new Table({
    width: { size: W, type: WidthType.DXA }, columnWidths: anchos,
    rows: [
      new TableRow({ tableHeader: true, children: cab.map((c, i) => celda(c, anchos[i], {
        shading: { type: ShadingType.CLEAR, fill: AZUL, color: "auto" }, run: { bold: true, color: "FFFFFF" } })) }),
      ...filas.map((f) => new TableRow({ cantSplit: true, children: f.map((c, i) => celda(c, anchos[i])) })),
    ],
  });
}

function nota(s, fill = "EAF2FB", linea = "4A90E2") {
  return new Table({
    width: { size: W, type: WidthType.DXA }, columnWidths: [W],
    rows: [new TableRow({ children: [new TableCell({
      width: { size: W, type: WidthType.DXA },
      borders: { top: sinBorde, bottom: sinBorde, right: sinBorde, left: { style: BorderStyle.SINGLE, size: 24, color: linea } },
      shading: { type: ShadingType.CLEAR, fill, color: "auto" },
      margins: { top: 100, bottom: 100, left: 180, right: 140 },
      children: [new Paragraph({ children: runs(s) })],
    })] })],
  });
}
const aviso = (s) => nota(s, "FFF4E5", "EF6C00");
const hueco = () => new Paragraph({ children: [], spacing: { after: 60 } });

// ---------- pantallas ----------
const IW = 190, IH = Math.round(190 * 1480 / 720);
function pantallas(lst) {
  const n = 3, cw = Math.floor(W / n);
  const celdas = lst.map(([f, pie]) => new TableCell({
    width: { size: cw, type: WidthType.DXA }, borders: sinBordes, margins: { top: 60, bottom: 60, left: 60, right: 60 },
    children: [
      new Paragraph({ alignment: AlignmentType.CENTER, children: [new ImageRun({
        type: "png", data: fs.readFileSync(path.join(IMG, f + ".png")), transformation: { width: IW, height: IH },
        altText: { title: pie, description: pie, name: f } })] }),
      new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 60 }, children: runs(pie, { size: 17, color: "555555", italics: true }) }),
    ],
  }));
  while (celdas.length < n) celdas.push(new TableCell({ width: { size: cw, type: WidthType.DXA }, borders: sinBordes, children: [new Paragraph("")] }));
  return new Table({ width: { size: cw * n, type: WidthType.DXA }, columnWidths: Array(n).fill(cw),
    rows: [new TableRow({ cantSplit: true, children: celdas })] });
}

// ---------- contenido ----------
const C = [];
const add = (...x) => x.flat().forEach((e) => C.push(e));

// Portada
add(
  new Paragraph({ spacing: { before: 2400 }, children: [new TextRun({ text: "SSM · Subsea Mechatronics", font: FONT, size: 22, bold: true, color: "808080" })] }),
  new Paragraph({ spacing: { before: 200, after: 120 }, children: [new TextRun({ text: "Manual de uso", font: FONT, size: 64, bold: true, color: AZUL })] }),
  new Paragraph({ spacing: { after: 600 }, children: [new TextRun({ text: "App Mantenimiento SSM · flota ROV, USV y Reel", font: FONT, size: 30, color: "404040" })] }),
  P("Esta guía explica cómo usar la app en el día a día: hacer checks, registrar fallos, repararlos, llevar los preventivos, documentar intervenciones e inmersiones y sacar los informes en PDF."),
  P("Las pantallas de ejemplo son dibujos de la app con datos inventados. Los números rojos (**1**, **2**, **3**) señalan los botones o campos que se explican en el texto."),
  new Paragraph({ spacing: { before: 400 }, children: [new TextRun({ text: "Versión 1.0 · noviembre de 2026", font: FONT, size: 20, color: "808080" })] }),
);

// Índice simple
add(
  new Paragraph({ pageBreakBefore: true, spacing: { after: 200 }, children: [new TextRun({ text: "Contenido", font: FONT, size: 32, bold: true, color: AZUL })] }),
  ...[
    "1. Antes de empezar", "2. Moverse por la app", "3. Hacer un check", "4. Registrar un fallo",
    "5. Reparar un fallo (correctivo)", "6. Revisión del supervisor: validar y aprobar", "7. Mantenimientos preventivos",
    "8. Intervenciones e inmersiones", "9. Documentos e informes PDF", "10. Administración", "11. Problemas frecuentes",
  ].map((t) => P(t, { par: { spacing: { after: 90 } } })),
  P("En Google Docs, el panel **Esquema del documento** (icono de lista a la izquierda) permite saltar a cada apartado.", { run: { color: "666666", size: 19 } }),
);

// 1
add(H1("1. Antes de empezar"), H2("Qué se registra en la app"),
  tabla(["Elemento", "Qué es"], [
    ["**Equipo**", "Cada ROV, USV o reel de la flota. Tiene un estado (operativo, no operativo…) que la app calcula sola."],
    ["**Check**", "Revisión de un equipo con su checklist. Tipos: **Predive** (antes de la inmersión), **Postdive** (después) y **Verificación** (comprobación en cualquier otro momento)."],
    ["**Fallo**", "Una anomalía detectada en un equipo. Sigue abierto hasta que se repara y el supervisor lo da por bueno."],
    ["**Mantenimiento**", "Trabajo hecho sobre un equipo: **correctivo** (repara un fallo) o **preventivo** (tarea programada)."],
    ["**Preventivo**", "Tarea que se repite cada cierto número de días (por ejemplo, revisar propulsores cada 30 días)."],
    ["**Intervención**", "Una campaña o trabajo para un cliente. Agrupa las inmersiones que se hacen en ella."],
    ["**Inmersión**", "Cada salida al agua de un equipo, con sus horas, profundidad y checks."],
    ["**Documento**", "Los informes en PDF que genera la app (mantenimiento, inmersión e intervención)."],
  ], [2300, W - 2300]),
  H2("Las respuestas del checklist"),
  tabla(["Respuesta", "Significado", "Qué pide la app"], [
    ["**OK**", "Correcto.", "Nada más."],
    ["**FA**", "Fallo: el punto no está bien.", "Un comentario y **crear el fallo** desde esa línea antes de cerrar el check."],
    ["**OS**", "Observación: funciona, pero hay algo que anotar.", "Un comentario. Si hace falta, también se puede crear un fallo."],
    ["**N/A**", "No aplica a este equipo o a este check.", "Nada más."],
  ], [1500, 3800, W - 5300]),
  hueco(),
  nota("**Todos los puntos se marcan.** Lo que no toca revisar se marca como **N/A**. Un check no se puede cerrar con puntos vacíos."),
  H2("El estado del equipo"),
  P("La app calcula el estado de cada equipo a partir de sus fallos **sin cerrar**. No se cambia a mano. Un fallo es **bloqueante** cuando impide usar el equipo (todo fallo de criticidad Crítica es bloqueante)."),
  tabla(["Estado", "Cuándo aparece"], [
    [[new TextRun({ text: "NO OPERATIVO", bold: true, color: "D32F2F", font: FONT })], "Hay un fallo bloqueante **Abierto**. No se debe usar el equipo."],
    [[new TextRun({ text: "EN MANTENIMIENTO", bold: true, color: "EF6C00", font: FONT })], "Un fallo bloqueante está **En reparación**."],
    [[new TextRun({ text: "PENDIENTE DE VERIFICACIÓN", bold: true, color: "C49000", font: FONT })], "La reparación está terminada y espera la aprobación del supervisor."],
    [[new TextRun({ text: "OPERATIVO CON OBSERVACIONES", bold: true, color: "1565C0", font: FONT })], "Solo hay fallos **no bloqueantes** sin cerrar. Se puede usar con precaución."],
    [[new TextRun({ text: "OPERATIVO", bold: true, font: FONT })], "No hay ningún fallo sin cerrar."],
  ], [3600, W - 3600]),
  H2("Quién hace qué"),
  tabla(["Tarea", "Técnico", "Supervisor"], [
    ["Hacer checks y marcar los puntos", "✔", "✔"],
    ["Registrar fallos y hacer correctivos y preventivos", "✔", "✔"],
    ["Crear intervenciones e inmersiones y generar sus PDF", "✔", "✔"],
    ["**Validar** checks cerrados", "", "✔"],
    ["**Aprobar o rechazar** mantenimientos", "", "✔"],
    ["Ver la pantalla **Pendientes**", "", "✔"],
    ["Recibir el email de aviso de cada fallo nuevo", "", "✔"],
  ], [5600, 2000, W - 7600]),
);

// 2
add(H1("2. Moverse por la app"),
  P("Abajo hay una barra con las cuatro pantallas de uso diario: **Checks**, **Fallos**, **Intervenciones** y **Preventivos**. El resto está en el **menú ☰** de arriba a la izquierda."),
  pantallas([["01_menu", "Menú ☰ abierto"], ["02_equipos", "Equipos, agrupados por tipo y con su estado en color"]]),
  H2("Lo que hay en el menú ☰"),
  ...vinetas([
    "**Equipos**: la flota completa, agrupada en ROV, USV y Reel. Al entrar en un equipo se ven sus checks, fallos, mantenimientos, preventivos, inmersiones y documentos.",
    "**Pendientes**: solo para supervisores (ver apartado 6).",
    "**Administración**: Checklists, Operarios, Tipos de equipo, Documentos e Historial de estados (ver apartado 10).",
    "**Manual**: abre este documento.",
  ]),
  H2("Botones que se repiten en toda la app"),
  tabla(["Botón", "Para qué sirve"], [
    ["**+** (círculo azul abajo a la derecha)", "Crear un registro nuevo en la lista en la que estás."],
    ["**Lápiz** (círculo azul en una ficha)", "Editar la ficha que estás viendo."],
    ["**Flecha atrás** (arriba a la izquierda)", "Volver a la pantalla anterior."],
    ["**Flechas en círculo** (arriba a la derecha)", "Sincronizar: enviar tus cambios y recibir los de los demás."],
    ["**Lupa**", "Buscar dentro de la lista."],
    ["**Círculos azules con texto** (arriba de una ficha)", "Acciones de esa ficha: Cerrar check, Crear correctivo, Aprobar, Generar PDF… Solo aparecen cuando se pueden usar."],
  ], [3800, W - 3800]),
  hueco(),
  nota("**Sin cobertura también funciona.** Todo lo que hagas se guarda en el móvil y se envía al sincronizar. Mientras haya cambios sin enviar, el icono de sincronizar muestra un número. Los **PDF** y los **emails** se generan cuando los cambios llegan al servidor, así que pueden tardar hasta que haya conexión."),
);

// 3
add(H1("3. Hacer un check"),
  P("Se hace antes y después de cada inmersión (Predive y Postdive) o cuando haga falta revisar un equipo (Verificación)."),
  H2("Crear el check"),
  ...pasos([
    "En la pestaña **Checks**, pulsa **+**.",
    "Elige el **Equipo** (1). Solo salen los equipos que tienen checklist.",
    "Si el check es de una inmersión, elige la **Inmersión**. Si no, déjalo vacío.",
    "El **Checklist** (2) se rellena solo con el del equipo. No hace falta tocarlo.",
    "Elige el **Tipo** (Predive, Postdive o Verificación). La fecha y el técnico ya vienen puestos.",
    "Pulsa **Save**. La app abre el check con todos sus puntos listos para marcar.",
  ]),
  pantallas([["03_check_form", "Formulario de check nuevo"], ["04_check", "Check abierto con sus puntos"], ["05_linea", "Comentario de un punto FA"]]),
  H2("Marcar los puntos"),
  P("Cada punto tiene sus botones debajo (2): **✓ OK**, **⊘ N/A**, **⚠ FA** y **💬 OS**. Basta con pulsar el que corresponda."),
  ...vinetas([
    "Con **OK** o **N/A** se marca y ya está.",
    "Con **FA** u **OS** se abre la ficha del punto para escribir el **comentario**, que es obligatorio. Si hace falta, añade una medida o una foto y pulsa **Save**.",
    "Si te equivocas, pulsa el botón correcto: mientras el check esté abierto, la respuesta se puede cambiar.",
  ]),
  H2("Puntos con FA: crear el fallo"),
  P("Cuando un punto está en **FA** y tiene comentario, aparece en esa línea la **llave 🔧** (3). Púlsala para crear el fallo: se abre el formulario del fallo con el equipo, el check y la descripción ya rellenos. Completa el **Subsistema**, la **Criticidad** y si es **Bloqueante**, y guarda (ver apartado 4)."),
  H2("Cerrar el check"),
  P("El campo **Aviso** (1) dice lo que falta: puntos sin marcar, FA u OS sin comentario y FA sin fallo. Cuando dice **Listo para cerrar**, arriba aparece el botón **CERRAR CHECK**."),
  pantallas([["06_cerrar", "Cerrar check pide confirmación"]]),
  hueco(),
  aviso("**Un check cerrado ya no se puede cambiar.** El resultado (OK, OS o FA) se calcula solo con las respuestas. Después, el supervisor lo **valida**."),
);

// 4
add(H1("4. Registrar un fallo"),
  P("Hay tres formas de registrar un fallo:"),
  tabla(["Caso", "Cómo se hace"], [
    ["Se detecta durante un check", "Desde el punto marcado como **FA**, con la **llave 🔧** (apartado 3). Es la forma recomendada: el fallo queda vinculado a ese punto y aparece en su ficha como «Punto del checklist»."],
    ["Se detecta fuera de un check", "Pestaña **Fallos** → **+**. Se puede indicar el check, pero no un punto concreto."],
    ["Ya estaba arreglado (para dejar constancia)", "Pestaña **Fallos** → **+** y en **Estado** elige **Cerrado**. Aparece la **Fecha de cierre** con la hora actual, que se puede cambiar."],
  ], [3000, W - 3000]),
  hueco(),
  pantallas([["07_fallo_form", "Formulario del fallo"], ["08_fallos", "Lista de fallos por estado"]]),
  H2("Campos importantes"),
  ...vinetas([
    "**Subsistema**: la parte del equipo afectada (propulsión, cámaras, umbilical, POD…).",
    "**Criticidad**: Baja, Media (amarillo), Alta (naranja) o Crítica (rojo). Un fallo **Crítico** tiene que ser **Bloqueante**.",
    "**Bloqueante**: márcalo si el equipo no debe usarse. El equipo pasa a **NO OPERATIVO**.",
    "**Responsable**: quién se encarga de repararlo.",
  ]),
  P("Al guardar el fallo, los supervisores reciben un **email de aviso**. Si el fallo es bloqueante, el asunto empieza por 🔴 FALLO BLOQUEANTE."),
  P("La lista de **Fallos** se agrupa por estado: Abierto, En reparación, Pendiente de verificación y Cerrado. Los cerrados salen en gris al final."),
);

// 5
add(H1("5. Reparar un fallo (correctivo)"),
  P("El ciclo de un fallo es: **Abierto → En reparación → Pendiente de verificación → Cerrado**. La app lo va moviendo con los botones."),
  ...pasos([
    "Abre el fallo y pulsa **CREAR CORRECTIVO** (1). El fallo pasa a **En reparación** y se abre el formulario del mantenimiento.",
    "Escribe los **Trabajos realizados** y los **Repuestos utilizados**. Añade una foto si sirve.",
    "Cuando esté reparado, elige **Resultado = Reparado** y guarda. Si todavía no está terminado, guarda sin resultado y vuelve después con el lápiz.",
    "En la ficha del mantenimiento pulsa **TERMINAR REPARACIÓN** (1). El fallo pasa a **Pendiente de verificación** y el supervisor lo verá en **Pendientes**.",
  ]),
  pantallas([["09_fallo", "Fallo con el botón Crear correctivo"], ["10_mant_form", "Formulario del correctivo"], ["11_mant", "Terminar reparación"]]),
  hueco(),
  nota("Mientras un correctivo esté pendiente de aprobar, el fallo no deja crear otro. Si el supervisor **rechaza** la reparación, el fallo vuelve a **En reparación** y se crea un correctivo nuevo desde el fallo."),
);

// 6
add(H1("6. Revisión del supervisor: validar y aprobar"),
  P("Los supervisores tienen en el menú ☰ la pantalla **Pendientes**, con dos pestañas:"),
  ...vinetas([
    "**Por validar**: checks cerrados que esperan visto bueno.",
    "**Por aprobar**: mantenimientos terminados que esperan aprobación.",
  ]),
  pantallas([["12_pendientes", "Pendientes del supervisor"], ["14_validar", "Validar un check cerrado"], ["13_aprobar", "Aprobar o rechazar un mantenimiento"]]),
  H2("Validar un check"),
  P("Abre el check desde **Por validar**, revisa las respuestas y pulsa **VALIDAR**. Queda registrado quién y cuándo lo validó."),
  H2("Aprobar o rechazar un mantenimiento"),
  ...vinetas([
    "**APROBAR**: los fallos vinculados pasan a **Cerrado**, el estado del equipo se recalcula y se genera el **PDF del mantenimiento**. En la ficha aparece el botón **Abrir PDF**. Si es un preventivo, se actualiza la fecha de la tarea.",
    "**RECHAZAR**: los fallos vuelven a **En reparación** para que el técnico haga un correctivo nuevo.",
  ]),
);

// 7
add(H1("7. Mantenimientos preventivos"),
  P("La pestaña **Preventivos** muestra las tareas activas ordenadas por fecha de vencimiento: las más urgentes, arriba."),
  tabla(["Situación", "Significado"], [
    [[new TextRun({ text: "Vencido", bold: true, color: "D32F2F", font: FONT })], "La fecha de vencimiento ya ha pasado."],
    [[new TextRun({ text: "Próximo", bold: true, color: "F57C00", font: FONT })], "Vence en los próximos 7 días."],
    [[new TextRun({ text: "Al día", bold: true, color: "388E3C", font: FONT })], "Falta más de una semana."],
  ], [2400, W - 2400]),
  hueco(),
  pantallas([["15_preventivos", "Lista de preventivos"], ["16_preventivo", "Tarea con el botón Hacer preventivo"]]),
  H2("Hacer un preventivo"),
  ...pasos([
    "Abre la tarea y pulsa **HACER PREVENTIVO** (1). Se abre el formulario del mantenimiento con el equipo, el tipo y la tarea ya puestos.",
    "Escribe los trabajos, elige el **Resultado** (Realizado, Realizado parcialmente o No realizado) y guarda.",
    "Cuando el supervisor lo **aprueba**, la tarea actualiza su **Última ejecución** y calcula el próximo vencimiento.",
  ]),
  H2("Crear o parar una tarea"),
  ...vinetas([
    "**Nueva tarea**: en Preventivos, pulsa **+** e indica el equipo, la tarea, **Cada (días)**, la última vez que se hizo y el responsable.",
    "**Parar una tarea** que ya no se hace: edítala y pon **Estado = Suspendido**. Desaparece de la lista, pero no se borra.",
  ]),
);

// 8
add(H1("8. Intervenciones e inmersiones"),
  P("Una **intervención** es una campaña o trabajo (por ejemplo, la inspección de un emisario). Dentro de ella se registra cada **inmersión** de cada equipo."),
  pantallas([["17_intervenciones", "Lista de intervenciones"], ["18_intervencion", "Ficha de una intervención"], ["19_inmersion", "Ficha de una inmersión"]]),
  H2("Registrar una campaña"),
  ...pasos([
    "En **Intervenciones**, pulsa **+** y rellena el proyecto, el cliente, el lugar y las fechas. El estado empieza en **Planificada**; cámbialo a **En curso** y a **Finalizada** cuando toque.",
    "Dentro de la intervención, en la sección **Inmersiones**, pulsa **Add** para cada inmersión: equipo, operador, horas de inicio y de fin, profundidad máxima y observaciones.",
    "Haz los checks **Predive** y **Postdive** de esa inmersión (apartado 3) eligiendo la inmersión en el formulario del check.",
  ]),
  H2("PDF de la inmersión"),
  P("En la ficha de la inmersión aparece **GENERAR PDF** cuando la inmersión tiene **hora de fin**, al menos un check y **ningún check abierto**. Una vez generado, el botón pasa a ser **Abrir PDF inmersión**."),
  H2("Informe de la intervención (con versiones)"),
  ...vinetas([
    "**GENERAR PDF INTERVENCIÓN** (1) crea un informe con todas las inmersiones, sus checks y los fallos detectados. Cada vez que se pulsa se crea una **versión nueva** (v1, v2…), sin borrar las anteriores.",
    "**ABRIR ÚLTIMO INFORME** (2) abre la versión más reciente.",
    "Todas las versiones quedan en la sección **Informes** de la intervención.",
  ]),
  hueco(),
  nota("El PDF tarda unos segundos en crearse. Si al pulsar **Abrir** todavía no está, sincroniza y vuelve a intentarlo."),
);

// 9
add(H1("9. Documentos e informes PDF"),
  P("**Menú ☰ → Documentos** reúne todos los PDF generados, agrupados por tipo: Inmersión, Intervención y Mantenimiento. A la derecha se ve el equipo, o los equipos que participaron en una intervención."),
  pantallas([["20_documentos", "Documentos agrupados por tipo"]]),
  ...vinetas([
    "Pulsa un documento y después el archivo para abrir el PDF.",
    "Los PDF también se pueden abrir desde la ficha de donde salen: mantenimiento, inmersión o intervención.",
    "En Google Drive están en la carpeta de la app, dentro de **PDF/Mantenimientos**, **PDF/Inmersiones** y **PDF/Intervenciones**.",
    "Los documentos los crea la app. No se añaden ni se editan a mano.",
  ]),
);

// 10
add(H1("10. Administración"),
  P("Estas pantallas están en el menú ☰. Se usan poco y conviene que las toque solo la persona responsable."),
  pantallas([["21_checklist", "Checklist con sus puntos"]]),
  hueco(),
  tabla(["Pantalla", "Para qué sirve"], [
    ["**Equipos**", "Dar de alta un equipo nuevo. Al elegir su **tipo** (ROV, USV, Reel), recibe automáticamente el checklist de ese tipo. Para retirar un equipo, desmarca **Activo**."],
    ["**Operarios**", "Las personas de la app. El **email** es el que se usa para entrar. El **rol** (Operario, Supervisor, Admin) decide quién ve Pendientes y los botones Validar y Aprobar."],
    ["**Checklists**", "Los checklists y sus puntos. Cambiar el texto de un punto solo afecta a los **checks nuevos**; los antiguos conservan el texto con el que se hicieron. Para cambios grandes, mejor crear una versión nueva del checklist."],
    ["**Tipos de equipo**", "ROV, USV y Reel, y el checklist que recibe por defecto cada tipo."],
    ["**Historial de estados**", "Registro automático de cada cambio de estado de los equipos: cuándo, de qué estado a cuál y por qué. Solo se consulta."],
  ], [2600, W - 2600]),
  hueco(),
  nota("Los **USV** y los **reels** todavía no tienen checklist, así que no se pueden elegir al crear un check. Cuando se definan sus checklists, se añadirán en **Checklists** y se asignarán en **Tipos de equipo**."),
);

// 11
add(H1("11. Problemas frecuentes"),
  tabla(["Lo que pasa", "Por qué / qué hacer"], [
    ["No aparece **Cerrar check**.", "Mira el campo **Aviso** del check: faltan puntos por marcar, comentarios en FA u OS, o fallos en algún FA."],
    ["Pulsé **FA** y cancelé el formulario.", "La línea se queda en FA sin comentario. Vuelve a pulsar **FA** en esa línea y escribe el comentario."],
    ["Me equivoqué de respuesta.", "Mientras el check esté abierto, pulsa el botón correcto. Con el check cerrado ya no se puede cambiar."],
    ["No me deja elegir un equipo al crear un check.", "Ese equipo todavía no tiene checklist (ahora pasa con USV y reels)."],
    ["No aparece la **llave 🔧** en un punto FA.", "Primero hay que escribir el comentario. Si el punto ya tiene fallo creado, la llave desaparece."],
    ["No aparece **Crear correctivo**.", "Ese fallo ya tiene un correctivo pendiente de aprobar, o el fallo está cerrado."],
    ["No aparece **Terminar reparación**.", "El **Resultado** del correctivo tiene que ser **Reparado**."],
    ["No veo **Pendientes**, **Validar** ni **Aprobar**.", "Son solo para supervisores. Si deberías verlos, pide que revisen tu rol en Operarios."],
    ["No aparece **Generar PDF** en una inmersión.", "Falta la hora de fin, no tiene checks o alguno sigue abierto. Si ya se generó, el botón es **Abrir PDF inmersión**."],
    ["El PDF no se abre o sale “not found”.", "Se está generando. Espera unos segundos, sincroniza y vuelve a intentarlo."],
    ["Un fallo creado con **+** no muestra el punto del checklist.", "Es lo normal: el punto solo se vincula cuando el fallo se crea desde la línea FA con la llave 🔧."],
    ["Trabajo sin cobertura.", "No pasa nada: los cambios se guardan en el móvil y se envían al sincronizar. No desinstales la app ni borres sus datos con cambios pendientes."],
  ], [3600, W - 3600]),
);

const doc = new Document({
  creator: "SSM", title: "Manual de uso · App Mantenimiento SSM",
  styles: {
    default: { document: { run: { font: FONT, size: 21 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 34, bold: true, color: AZUL }, paragraph: { spacing: { before: 120, after: 200 }, keepNext: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 25, bold: true, color: "2E5C8A" }, paragraph: { spacing: { before: 280, after: 120 }, keepNext: true, outlineLevel: 1 } },
    ],
  },
  numbering: { config: [
    { reference: "pasos", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 500, hanging: 320 } } } }] },
    { reference: "vinetas", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 500, hanging: 300 } } } }] },
  ] },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [
      new TextRun({ text: "Manual de uso · App Mantenimiento SSM · página ", font: FONT, size: 16, color: "808080" }),
      new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 16, color: "808080" }),
    ] })] }) },
    children: C,
  }],
});

Packer.toBuffer(doc).then((b) => { fs.writeFileSync(OUT, b); console.log("OK", OUT, b.length); });
