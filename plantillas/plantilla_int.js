// Genera la plantilla del PDF de intervención (AppSheet, Google Docs).
// El bot se ejecuta sobre la fila de DOCUMENTOS, por eso los datos de la intervención van con [Intervencion] (columna virtual Ref de DOCUMENTOS calculada desde ID_Origen).
// Uso: node plantilla_int.js <salida.docx>   (requiere el paquete npm "docx")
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

// Datos de la intervención
const C1 = 1900, C2 = 2919;
const fila4 = (e1, v1, e2, v2) => new TableRow({ children: [
  celda(p(t(e1, { bold: true })), C1, gris), celda(p(t(v1)), C2),
  celda(p(t(e2, { bold: true })), C1, gris), celda(p(t(v2)), C2),
] });
const datos = new Table({
  width: { size: W, type: WidthType.DXA }, columnWidths: [C1, C2, C1, C2],
  rows: [
    fila4("Proyecto", "<<[Intervencion].[Proyecto]>>", "Cliente", "<<[Intervencion].[Cliente]>>"),
    fila4("Lugar", "<<[Intervencion].[Lugar]>>", "Estado", "<<[Intervencion].[Estado]>>"),
    fila4("Fecha de inicio", '<<TEXT([Intervencion].[Fecha_Inicio], "DD/MM/YYYY")>>', "Fecha de fin", '<<TEXT([Intervencion].[Fecha_Fin], "DD/MM/YYYY")>>'),
    fila4("Responsable", "<<[Intervencion].[Responsable].[Nombre]>>", "Nº de inmersiones", "<<COUNT([Intervencion].[Related INMERSIONESs])>>"),
    fila4("Versión del informe", "<<[Version]>>", "Emitido", '<<TEXT([Fecha], "DD/MM/YYYY HH:MM")>>'),
  ],
});

// Inmersiones
const I = [1200, 1500, 1800, 1500, 1000, 2638];
const inmersiones = new Table({
  width: { size: W, type: WidthType.DXA }, columnWidths: I,
  rows: [
    new TableRow({ tableHeader: true, children: [cab("Fecha", I[0]), cab("Equipo", I[1]), cab("Operador", I[2]), cab("Horario", I[3]), cab("Prof. (m)", I[4]), cab("Checks", I[5])] }),
    new TableRow({ children: [
      c18('<<Start: ORDERBY([Intervencion].[Related INMERSIONESs], [Fecha])>><<TEXT([Fecha], "DD/MM/YYYY")>>', I[0]),
      c18("<<[ID_Equipo].[Nombre]>>", I[1], { bold: true }),
      c18("<<[Operador].[Nombre]>>", I[2]),
      c18('<<TEXT([Hora_Inicio], "HH:MM")>> – <<TEXT([Hora_Fin], "HH:MM")>>', I[3]),
      c18("<<[Profundidad_Max_m]>>", I[4]),
      c18('<<COUNT([Related CHECKSs])>> checks · <<COUNT(SELECT([Related CHECKSs][ID_Check], [Estado] = "Validado"))>> validados · <<COUNT(SELECT([Related CHECKSs][ID_Check], [Resultado] = "FA"))>> con FA<<End>>', I[5]),
    ] }),
  ],
});

// Fallos de todas las inmersiones de la intervención
const LISTA_FALLOS = "SELECT(FALLOS[ID_Fallo], IN([ID_Inmersion], [_THISROW].[Intervencion].[Related INMERSIONESs]))";
const F = [1300, 1300, 1900, 3638, 1500];
const fallos = new Table({
  width: { size: W, type: WidthType.DXA }, columnWidths: F,
  rows: [
    new TableRow({ tableHeader: true, children: [cab("Fecha", F[0]), cab("Equipo", F[1]), cab("Subsistema", F[2]), cab("Descripción", F[3]), cab("Estado", F[4])] }),
    new TableRow({ children: [
      c18(`<<Start: ${LISTA_FALLOS}>><<TEXT([Fecha], "DD/MM/YYYY")>>`, F[0]),
      c18("<<[ID_Equipo].[Nombre]>>", F[1]),
      c18("<<[Subsistema]>>", F[2]),
      c18('<<[Descripcion]>> (<<[Criticidad]>><<IF([Bloqueante], ", bloqueante", "")>>)', F[3]),
      c18("<<[Estado]>><<End>>", F[4]),
    ] }),
  ],
});

const doc = new Document({
  styles: { default: { document: { run: { font: FONT, size: 20 } } } },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
    footers: { default: new Footer({ children: [p(t("Documento generado automáticamente por la app Mantenimiento SSM", { size: 16, color: "808080" }), { alignment: AlignmentType.CENTER })] }) },
    children: [
      p(t("SSM · Subsea Mechatronics", { bold: true, color: "808080", size: 18 })),
      new Paragraph({ children: [t("INFORME DE INTERVENCIÓN", { bold: true, size: 36, color: AZUL })], spacing: { after: 60 } }),
      p(t('<<[Intervencion].[Proyecto]>> · <<[Intervencion].[Cliente]>> · <<[Intervencion].[Lugar]>> · versión <<[Version]>>', { size: 22, color: "404040" }), { spacing: { after: 240 } }),

      seccion("Datos de la intervención"),
      datos,
      p([t("<<If: ISNOTBLANK([Intervencion].[Observaciones])>>"), t("Observaciones: ", { bold: true }), t("<<[Intervencion].[Observaciones]>><<EndIf>>")], { spacing: { before: 120, after: 80 } }),

      seccion("Inmersiones realizadas"),
      inmersiones,

      marca(`<<If: COUNT(${LISTA_FALLOS}) > 0>>`),
      seccion("Fallos detectados durante la intervención"),
      fallos,
      marca("<<EndIf>>"),
      p(t(`<<If: COUNT(${LISTA_FALLOS}) = 0>>No se registraron fallos durante la intervención.<<EndIf>>`, { italics: true, color: "404040" }), { spacing: { before: 200 } }),

      p([t("Informe emitido el ", { color: "404040" }), t('<<TEXT([Fecha], "DD/MM/YYYY")>>', { color: "404040" }), t(" por ", { color: "404040" }), t("<<[Generado_Por].[Nombre]>>", { bold: true }), t(" · Responsable de la intervención: ", { color: "404040" }), t("<<[Intervencion].[Responsable].[Nombre]>>", { bold: true })], { spacing: { before: 400 } }),
    ],
  }],
});

Packer.toBuffer(doc).then((b) => { fs.writeFileSync(OUT, b); console.log("OK", OUT); });
