const fs = require("fs");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  WidthType, ShadingType, BorderStyle, AlignmentType, Footer, PageOrientation,
} = require("docx");

const OUT = process.argv[2];
const AZUL = "1F4E78", GRIS = "F2F2F2", FONT = "Arial";
const W = 9638;

const borde = { style: BorderStyle.SINGLE, size: 4, color: "BFBFBF" };
const bordes = { top: borde, bottom: borde, left: borde, right: borde };
const t = (text, o = {}) => new TextRun({ text, font: FONT, size: 20, ...o });
const p = (c, o = {}) => new Paragraph({ children: Array.isArray(c) ? c : [c], spacing: { after: 80 }, ...o });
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

// Datos de la inmersión
const C1 = 1900, C2 = 2919;
const fila4 = (e1, v1, e2, v2) => new TableRow({ children: [
  celda(p(t(e1, { bold: true })), C1, gris), celda(p(t(v1)), C2),
  celda(p(t(e2, { bold: true })), C1, gris), celda(p(t(v2)), C2),
] });
const datos = new Table({
  width: { size: W, type: WidthType.DXA }, columnWidths: [C1, C2, C1, C2],
  rows: [
    fila4("Equipo", "<<[ID_Equipo].[Nombre]>> (<<[ID_Equipo]>>)", "Fecha", '<<TEXT([Fecha], "DD/MM/YYYY")>>'),
    fila4("Intervención", "<<[ID_Intervencion].[Proyecto]>>", "Cliente", "<<[ID_Intervencion].[Cliente]>>"),
    fila4("Lugar", "<<[ID_Intervencion].[Lugar]>>", "Operador", "<<[Operador].[Nombre]>>"),
    fila4("Hora de inicio", '<<TEXT([Hora_Inicio], "HH:MM")>>', "Hora de fin", '<<TEXT([Hora_Fin], "HH:MM")>>'),
    fila4("Profundidad máx.", "<<[Profundidad_Max_m]>> m", "Estado del equipo", "<<[ID_Equipo].[Estado_Operativo]>>"),
  ],
});

// Puntos de cada check (fila repetida)
const R = [600, 2300, 4138, 700, 1900];
const tablaPuntos = new Table({
  width: { size: W, type: WidthType.DXA }, columnWidths: R,
  rows: [
    new TableRow({ tableHeader: true, children: [cab("Nº", R[0]), cab("Sección", R[1]), cab("Punto", R[2]), cab("Resp.", R[3]), cab("Comentario", R[4])] }),
    new TableRow({ children: [
      celda(p(t("<<Start: ORDERBY([Related CHECK_RESPUESTASs], [Orden])>><<[Orden]>>", { size: 18 })), R[0]),
      celda(p(t("<<[Seccion]>>", { size: 18 })), R[1]),
      celda(p(t("<<[Pregunta]>>", { size: 18 })), R[2]),
      celda(p(t("<<[Respuesta]>>", { size: 18, bold: true })), R[3]),
      celda(p(t("<<[Comentario]>><<End>>", { size: 18 })), R[4]),
    ] }),
  ],
});

// Fallos de la inmersión
const F = [1400, 1300, 2100, 3338, 1500];
const tablaFallos = new Table({
  width: { size: W, type: WidthType.DXA }, columnWidths: F,
  rows: [
    new TableRow({ tableHeader: true, children: [cab("Fecha", F[0]), cab("Equipo", F[1]), cab("Subsistema", F[2]), cab("Descripción", F[3]), cab("Estado", F[4])] }),
    new TableRow({ children: [
      celda(p(t('<<Start: [Related FALLOSs]>><<TEXT([Fecha], "DD/MM/YYYY")>>', { size: 18 })), F[0]),
      celda(p(t("<<[ID_Equipo].[Nombre]>>", { size: 18 })), F[1]),
      celda(p(t("<<[Subsistema]>>", { size: 18 })), F[2]),
      celda(p(t("<<[Descripcion]>> (<<[Criticidad]>><<IF([Bloqueante], \", bloqueante\", \"\")>>)", { size: 18 })), F[3]),
      celda(p(t("<<[Estado]>><<End>>", { size: 18 })), F[4]),
    ] }),
  ],
});

// Puntos FA/OS con foto de los checks de la inmersión
const FOTOS_PUNTOS = 'SELECT(CHECK_RESPUESTAS[ID_Respuesta], AND(IN([ID_Check], [_THISROW].[Related CHECKSs]), IN([Respuesta], LIST("FA", "OS")), ISNOTBLANK([Foto])))';

const doc = new Document({
  styles: { default: { document: { run: { font: FONT, size: 20 } } } },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
    footers: { default: new Footer({ children: [p(t("Documento generado automáticamente por la app Mantenimiento SSM", { size: 16, color: "808080" }), { alignment: AlignmentType.CENTER })] }) },
    children: [
      p(t("SSM · Subsea Mechatronics", { bold: true, color: "808080", size: 18 })),
      new Paragraph({ children: [t("INFORME DE INMERSIÓN", { bold: true, size: 36, color: AZUL })], spacing: { after: 60 } }),
      p(t('<<[ID_Equipo].[Nombre]>> · <<[ID_Intervencion].[Proyecto]>> · <<TEXT([Fecha], "DD/MM/YYYY")>>', { size: 22, color: "404040" }), { spacing: { after: 240 } }),

      seccion("Datos de la inmersión"),
      datos,
      p([t("<<If: ISNOTBLANK([Observaciones])>>"), t("Observaciones: ", { bold: true }), t("<<[Observaciones]>><<EndIf>>")], { spacing: { before: 120, after: 80 } }),

      seccion("Checklists"),
      p(t("<<Start: ORDERBY([Related CHECKSs], [Fecha])>>", { color: "808080", size: 16 })),
      new Paragraph({ children: [t("<<[Tipo_Check]>>", { bold: true, size: 24, color: AZUL }), t('  ·  <<TEXT([Fecha], "DD/MM/YYYY HH:MM")>>', { size: 20 })], spacing: { before: 200, after: 60 }, keepNext: true }),
      p([t("Técnico: ", { bold: true }), t("<<[Tecnico].[Nombre]>>    "), t("Resultado: ", { bold: true }), t("<<[Resultado]>>    "), t("Estado: ", { bold: true }), t("<<[Estado]>>")]),
      p([t("<<If: ISNOTBLANK([Validado_Por])>>"), t("Validado por: ", { bold: true }), t('<<[Validado_Por].[Nombre]>>  <<TEXT([Fecha_Validacion], "DD/MM/YYYY HH:MM")>><<EndIf>>')], { spacing: { after: 120 } }),
      tablaPuntos,
      p(t("<<End>>", { color: "808080", size: 16 }), { spacing: { before: 120 } }),

      p(t("<<If: COUNT([Related FALLOSs]) > 0>>", { color: "808080", size: 16 })),
      seccion("Fallos detectados"),
      tablaFallos,
      p(t("<<EndIf>>", { color: "808080", size: 16 })),
      p(t("<<If: COUNT([Related FALLOSs]) = 0>>No se detectaron fallos en esta inmersión.<<EndIf>>", { italics: true, color: "404040" }), { spacing: { before: 200 } }),

      // Fotos de los puntos FA/OS de los checks (2026-12-01)
      p(t(`<<If: COUNT(${FOTOS_PUNTOS}) > 0>>`, { color: "808080", size: 16 })),
      seccion("Fotos de los puntos FA / OS"),
      p(t(`<<Start: ${FOTOS_PUNTOS}>>`, { color: "808080", size: 16 })),
      p(t("<<[ID_Check].[Tipo_Check]>> · <<[Punto]>> (<<[Respuesta]>>): <<[Comentario]>>", { bold: true })),
      p(t("<<[Foto]>>")),
      p(t("<<End>>", { color: "808080", size: 16 })),
      p(t("<<EndIf>>", { color: "808080", size: 16 })),
    ],
  }],
});

Packer.toBuffer(doc).then((b) => { fs.writeFileSync(OUT, b); console.log("OK", OUT); });
