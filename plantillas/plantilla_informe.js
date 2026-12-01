// Genera la plantilla del informe mensual (AppSheet, Google Docs).
// El bot "Informe mensual" se ejecuta el día 1 sobre la única fila de AJUSTES: todos los datos salen de SELECT sobre las tablas.
// Periodo = mes anterior a la fecha de ejecución: del EOMONTH(TODAY(), -2) + 1 al EOMONTH(TODAY(), -1).
// Uso: node plantilla_informe.js <salida.docx>   (requiere el paquete npm "docx")
const fs = require("fs");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  WidthType, ShadingType, BorderStyle, AlignmentType, Footer,
} = require("docx");

const OUT = process.argv[2];
const AZUL = "1F4E78", GRIS = "F2F2F2", FONT = "Arial";
const W = 9638;

const borde = { style: BorderStyle.SINGLE, size: 4, color: "BFBFBF" };
const bordes = { top: borde, bottom: borde, left: borde, right: borde };
const t = (text, o = {}) => new TextRun({ text, font: FONT, size: 20, ...o });
const p = (c, o = {}) => new Paragraph({ children: Array.isArray(c) ? c : [c], spacing: { after: 80 }, ...o });
const marca = (txt) => p(t(txt, { color: "808080", size: 16 }));
const vacio = (txt) => p(t(txt, { italics: true, color: "404040" }), { spacing: { before: 80, after: 80 } });
const seccion = (titulo) => new Paragraph({
  children: [t(titulo.toUpperCase(), { bold: true, color: AZUL, size: 22 })],
  spacing: { before: 280, after: 120 }, keepNext: true,
  border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: AZUL, space: 2 } },
});
const celda = (c, w, o = {}) => new TableCell({
  children: Array.isArray(c) ? c : [c], width: { size: w, type: WidthType.DXA },
  borders: bordes, margins: { top: 50, bottom: 50, left: 90, right: 90 }, ...o,
});
const gris = { shading: { type: ShadingType.CLEAR, fill: GRIS, color: "auto" } };
const azul = { shading: { type: ShadingType.CLEAR, fill: AZUL, color: "auto" } };
const cab = (txt, w) => celda(p(t(txt, { bold: true, color: "FFFFFF", size: 18 })), w, azul);
const c18 = (txt, w, o = {}) => celda(p(t(txt, { size: 18, ...o })), w);

// Periodo del informe
const D = "(EOMONTH(TODAY(), -2) + 1)";
const H = "EOMONTH(TODAY(), -1)";
const enMes = (col) => `DATE(${col}) >= ${D}, DATE(${col}) <= ${H}`;
const MES = `INDEX(LIST("enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"), MONTH(${H}))`;

// Listas
const CHECKS_MES = `SELECT(CHECKS[ID_Check], AND(${enMes("[Fecha]")}))`;
const FALLOS_MES = `ORDERBY(SELECT(FALLOS[ID_Fallo], AND(${enMes("[Fecha]")})), [Fecha])`;
const FALLOS_CERRADOS = `SELECT(FALLOS[ID_Fallo], AND([Estado] = "Cerrado", ISNOTBLANK([Fecha_Cierre]), ${enMes("[Fecha_Cierre]")}))`;
const MANT_MES = `ORDERBY(SELECT(MANTENIMIENTOS[ID_Mantenimiento], AND([Estado_Validacion] = "Aprobado", ISNOTBLANK([Fecha_Validacion]), ${enMes("[Fecha_Validacion]")})), [Fecha_Validacion])`;
const CORR_MES = `SELECT(MANTENIMIENTOS[ID_Mantenimiento], AND([Tipo] = "Correctivo", [Estado_Validacion] = "Aprobado", ISNOTBLANK([Fecha_Validacion]), ${enMes("[Fecha_Validacion]")}))`;
const PREV_MES = `SELECT(MANTENIMIENTOS[ID_Mantenimiento], AND([Tipo] = "Preventivo", [Estado_Validacion] = "Aprobado", ISNOTBLANK([Fecha_Validacion]), ${enMes("[Fecha_Validacion]")}))`;
const INM_MES = `ORDERBY(SELECT(INMERSIONES[ID_Inmersion], AND(${enMes("[Fecha]")})), [Fecha])`;
const HORAS_MES = `ROUND(SUM(SELECT(INMERSIONES[Duracion_h], AND(${enMes("[Fecha]")}))) * 10) / 10.0`;
const FLOTA = `ORDERBY(SELECT(EQUIPOS[ID_Equipo], [Activo]), [ID_Equipo])`;
const PREV_VENCIDOS = `ORDERBY(SELECT(PLAN_PREVENTIVOS[ID_Preventivo], AND([Estado] = "Activo", [Proximo_Vencimiento] < TODAY())), [Proximo_Vencimiento])`;

// Resumen en cifras: 2 parejas etiqueta | valor por fila
const R1 = 3300, R2 = 1519;
const filaR = (e1, v1, e2, v2) => new TableRow({ children: [
  celda(p(t(e1, { bold: true })), R1, gris), celda(p(t(v1, { bold: true, color: AZUL }), { alignment: AlignmentType.CENTER }), R2),
  celda(p(t(e2, { bold: true })), R1, gris), celda(p(t(v2, { bold: true, color: AZUL }), { alignment: AlignmentType.CENTER }), R2),
] });
const resumen = new Table({
  width: { size: W, type: WidthType.DXA }, columnWidths: [R1, R2, R1, R2],
  rows: [
    filaR("Checks realizados", `<<COUNT(${CHECKS_MES})>>`, "Inmersiones", `<<COUNT(${INM_MES})>>`),
    filaR("Fallos nuevos", `<<COUNT(${FALLOS_MES})>>`, "Horas de inmersión", `<<${HORAS_MES}>>`),
    filaR("Fallos cerrados", `<<COUNT(${FALLOS_CERRADOS})>>`, "Correctivos aprobados", `<<COUNT(${CORR_MES})>>`),
    filaR("Fallos sin cerrar (hoy)", '<<COUNT(SELECT(FALLOS[ID_Fallo], [Estado] <> "Cerrado"))>>', "Preventivos realizados", `<<COUNT(${PREV_MES})>>`),
  ],
});

// Estado de la flota
const E = [2600, 1300, 3538, 2200];
const flota = new Table({
  width: { size: W, type: WidthType.DXA }, columnWidths: E,
  rows: [
    new TableRow({ tableHeader: true, children: [cab("Equipo", E[0]), cab("Tipo", E[1]), cab("Estado", E[2]), cab("Fallos sin cerrar", E[3])] }),
    new TableRow({ children: [
      c18(`<<Start: ${FLOTA}>><<[Nombre]>>`, E[0], { bold: true }),
      c18("<<[Tipo_Equipo]>>", E[1]),
      c18("<<[Estado_Operativo]>>", E[2]),
      c18('<<COUNT(SELECT([Related FALLOSs][ID_Fallo], [Estado] <> "Cerrado"))>><<End>>', E[3]),
    ] }),
  ],
});

// Fallos del mes
const F = [1200, 1400, 1900, 3438, 1700];
const fallos = new Table({
  width: { size: W, type: WidthType.DXA }, columnWidths: F,
  rows: [
    new TableRow({ tableHeader: true, children: [cab("Fecha", F[0]), cab("Equipo", F[1]), cab("Subsistema", F[2]), cab("Descripción", F[3]), cab("Estado", F[4])] }),
    new TableRow({ children: [
      c18(`<<Start: ${FALLOS_MES}>><<TEXT([Fecha], "DD/MM/YYYY")>>`, F[0]),
      c18("<<[ID_Equipo].[Nombre]>>", F[1]),
      c18("<<[Subsistema]>>", F[2]),
      c18('<<[Descripcion]>> (<<[Criticidad]>><<IF([Bloqueante], ", bloqueante", "")>>)', F[3]),
      c18("<<[Estado]>><<End>>", F[4]),
    ] }),
  ],
});

// Mantenimientos aprobados en el mes
const M = [1200, 1400, 1300, 4138, 1600];
const mant = new Table({
  width: { size: W, type: WidthType.DXA }, columnWidths: M,
  rows: [
    new TableRow({ tableHeader: true, children: [cab("Aprobado", M[0]), cab("Equipo", M[1]), cab("Tipo", M[2]), cab("Trabajos", M[3]), cab("Resultado", M[4])] }),
    new TableRow({ children: [
      c18(`<<Start: ${MANT_MES}>><<TEXT([Fecha_Validacion], "DD/MM/YYYY")>>`, M[0]),
      c18("<<[ID_Equipo].[Nombre]>>", M[1]),
      c18("<<[Tipo]>>", M[2]),
      c18('<<IF([Tipo] = "Preventivo", CONCATENATE([ID_Preventivo].[Tarea], ". "), "")>><<[Trabajos]>>', M[3]),
      c18("<<[Resultado]>><<End>>", M[4]),
    ] }),
  ],
});

// Inmersiones del mes
const I = [1200, 1400, 2738, 1900, 1200, 1200];
const inm = new Table({
  width: { size: W, type: WidthType.DXA }, columnWidths: I,
  rows: [
    new TableRow({ tableHeader: true, children: [cab("Fecha", I[0]), cab("Equipo", I[1]), cab("Intervención", I[2]), cab("Operador", I[3]), cab("Horas", I[4]), cab("Prof. (m)", I[5])] }),
    new TableRow({ children: [
      c18(`<<Start: ${INM_MES}>><<TEXT([Fecha], "DD/MM/YYYY")>>`, I[0]),
      c18("<<[ID_Equipo].[Nombre]>>", I[1]),
      c18("<<[ID_Intervencion].[Proyecto]>>", I[2]),
      c18("<<[Operador].[Nombre]>>", I[3]),
      c18("<<[Duracion_h]>>", I[4]),
      c18("<<[Profundidad_Max_m]>><<End>>", I[5]),
    ] }),
  ],
});

// Preventivos vencidos a fecha del informe
const P = [2600, 4238, 1400, 1400];
const prev = new Table({
  width: { size: W, type: WidthType.DXA }, columnWidths: P,
  rows: [
    new TableRow({ tableHeader: true, children: [cab("Equipo", P[0]), cab("Tarea", P[1]), cab("Venció", P[2]), cab("Cada (días)", P[3])] }),
    new TableRow({ children: [
      c18(`<<Start: ${PREV_VENCIDOS}>><<[ID_Equipo].[Nombre]>>`, P[0], { bold: true }),
      c18("<<[Tarea]>>", P[1]),
      c18('<<TEXT([Proximo_Vencimiento], "DD/MM/YYYY")>>', P[2]),
      c18("<<[Periodicidad_Dias]>><<End>>", P[3]),
    ] }),
  ],
});

// Bloque con tabla si hay filas, o frase si no hay ninguna
const bloque = (titulo, lista, tabla, siVacio) => [
  seccion(titulo),
  marca(`<<If: COUNT(${lista}) > 0>>`),
  tabla,
  marca("<<EndIf>>"),
  p(t(`<<If: COUNT(${lista}) = 0>>${siVacio}<<EndIf>>`, { italics: true, color: "404040" })),
];

const doc = new Document({
  styles: { default: { document: { run: { font: FONT, size: 20 } } } },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
    footers: { default: new Footer({ children: [p(t("Documento generado automáticamente por la app Mantenimiento SSM", { size: 16, color: "808080" }), { alignment: AlignmentType.CENTER })] }) },
    children: [
      p(t("SSM · Subsea Mechatronics", { bold: true, color: "808080", size: 18 })),
      new Paragraph({ children: [t("INFORME MENSUAL DE MANTENIMIENTO", { bold: true, size: 36, color: AZUL })], spacing: { after: 60 } }),
      p(t(`<<${MES}>> de <<YEAR(${H})>> · del <<TEXT(${D}, "DD/MM/YYYY")>> al <<TEXT(${H}, "DD/MM/YYYY")>>`, { size: 22, color: "404040" }), { spacing: { after: 240 } }),

      seccion("Resumen del mes"),
      resumen,

      seccion("Estado actual de la flota"),
      flota,

      ...bloque("Fallos detectados en el mes", FALLOS_MES, fallos, "No se registraron fallos en el mes."),
      ...bloque("Mantenimientos aprobados en el mes", MANT_MES, mant, "No se aprobaron mantenimientos en el mes."),
      ...bloque("Inmersiones del mes", INM_MES, inm, "No hubo inmersiones en el mes."),
      ...bloque("Preventivos vencidos", PREV_VENCIDOS, prev, "No hay preventivos vencidos."),

      p(t('Informe generado el <<TEXT(TODAY(), "DD/MM/YYYY")>>.', { color: "404040" }), { spacing: { before: 400 } }),
    ],
  }],
});

Packer.toBuffer(doc).then((b) => { fs.writeFileSync(OUT, b); console.log("OK", OUT); });
