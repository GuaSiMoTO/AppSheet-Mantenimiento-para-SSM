const fs = require("fs");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  WidthType, ShadingType, BorderStyle, AlignmentType, Footer,
} = require("docx");

const OUT = process.argv[2];
const AZUL = "1F4E78";
const GRIS = "F2F2F2";
const FONT = "Arial";
const W = 9638; // ancho útil A4 con márgenes de 2 cm (11906 - 2*1134)

const borde = { style: BorderStyle.SINGLE, size: 4, color: "BFBFBF" };
const bordes = { top: borde, bottom: borde, left: borde, right: borde };

const t = (text, opts = {}) => new TextRun({ text, font: FONT, size: 20, ...opts });
const p = (children, opts = {}) =>
  new Paragraph({ children: Array.isArray(children) ? children : [children], spacing: { after: 80 }, ...opts });

const seccion = (titulo) =>
  new Paragraph({
    children: [t(titulo.toUpperCase(), { bold: true, color: AZUL, size: 22 })],
    spacing: { before: 280, after: 120 },
    keepNext: true,
    border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: AZUL, space: 2 } },
  });

const celda = (children, width, opts = {}) =>
  new TableCell({
    children: Array.isArray(children) ? children : [children],
    width: { size: width, type: WidthType.DXA },
    borders: bordes,
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    ...opts,
  });

// Tabla de datos clave: etiqueta | valor | etiqueta | valor
const C1 = 1900, C2 = 2919;
const fila4 = (e1, v1, e2, v2) =>
  new TableRow({
    children: [
      celda(p(t(e1, { bold: true })), C1, { shading: { type: ShadingType.CLEAR, fill: GRIS, color: "auto" } }),
      celda(p(t(v1)), C2),
      celda(p(t(e2, { bold: true })), C1, { shading: { type: ShadingType.CLEAR, fill: GRIS, color: "auto" } }),
      celda(p(t(v2)), C2),
    ],
  });

const datos = new Table({
  width: { size: W, type: WidthType.DXA },
  columnWidths: [C1, C2, C1, C2],
  rows: [
    fila4("Equipo", "<<[ID_Equipo].[Nombre]>> (<<[ID_Equipo]>>)", "Tipo", "<<[Tipo]>>"),
    fila4("Fecha", '<<TEXT([Fecha], "DD/MM/YYYY")>>', "Técnico", "<<[Tecnico].[Nombre]>>"),
    fila4("Código", "<<[ID_Mantenimiento]>>", "Resultado", "<<[Resultado]>>"),
  ],
});

// Tabla de fallos resueltos: la fila de datos se repite con Start/End
const F = [1500, 2200, 4338, 1600];
const cab = (txt, w) =>
  celda(p(t(txt, { bold: true, color: "FFFFFF" })), w, { shading: { type: ShadingType.CLEAR, fill: AZUL, color: "auto" } });
const fallos = new Table({
  width: { size: W, type: WidthType.DXA },
  columnWidths: F,
  rows: [
    new TableRow({ tableHeader: true, children: [cab("Fecha", F[0]), cab("Subsistema", F[1]), cab("Descripción", F[2]), cab("Criticidad", F[3])] }),
    new TableRow({
      children: [
        celda(p(t('<<Start: [Fallos]>><<TEXT([Fecha], "DD/MM/YYYY")>>')), F[0]),
        celda(p(t("<<[Subsistema]>>")), F[1]),
        celda(p(t("<<[Descripcion]>>")), F[2]),
        celda(p(t("<<[Criticidad]>><<End>>")), F[3]),
      ],
    }),
  ],
});

// Fallos resueltos que tienen foto
const FOTOS_FALLOS = "SELECT(FALLOS[ID_Fallo], AND(IN([ID_Fallo], [_THISROW].[Fallos]), ISNOTBLANK([Foto])))";

// Bloque de aprobación
const A1 = 2400, A2 = W - 2400;
const filaA = (e, v) =>
  new TableRow({
    children: [
      celda(p(t(e, { bold: true })), A1, { shading: { type: ShadingType.CLEAR, fill: GRIS, color: "auto" } }),
      celda(p(t(v)), A2),
    ],
  });
const aprobacion = new Table({
  width: { size: W, type: WidthType.DXA },
  columnWidths: [A1, A2],
  rows: [
    filaA("Estado", "<<[Estado_Validacion]>>"),
    filaA("Aprobado por", "<<[Validado_Por].[Nombre]>>"),
    filaA("Fecha de aprobación", '<<TEXT([Fecha_Validacion], "DD/MM/YYYY HH:MM")>>'),
  ],
});

const doc = new Document({
  styles: { default: { document: { run: { font: FONT, size: 20 } } } },
  sections: [{
    properties: {
      page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } },
    },
    footers: {
      default: new Footer({
        children: [p(t("Documento generado automáticamente por la app Mantenimiento SSM", { size: 16, color: "808080" }), { alignment: AlignmentType.CENTER })],
      }),
    },
    children: [
      p(t("SSM · Subsea Mechatronics", { bold: true, color: "808080", size: 18 })),
      new Paragraph({
        children: [t("INFORME DE MANTENIMIENTO", { bold: true, size: 36, color: AZUL })],
        spacing: { after: 60 },
      }),
      p(t("<<[ID_Equipo].[Nombre]>> · <<[Tipo]>> · <<TEXT([Fecha], \"DD/MM/YYYY\")>>", { size: 22, color: "404040" }), { spacing: { after: 240 } }),

      seccion("Datos del mantenimiento"),
      datos,

      p(t('<<If: [Tipo] = "Preventivo">>Tarea preventiva: <<[ID_Preventivo].[Tarea]>><<EndIf>>', { italics: true }), { spacing: { before: 120, after: 80 } }),

      seccion("Trabajos realizados"),
      p(t("<<[Trabajos]>>")),

      p(t("<<If: ISNOTBLANK([Repuestos])>>", { color: "808080", size: 16 })),
      seccion("Repuestos utilizados"),
      p(t("<<[Repuestos]>>")),
      p(t("<<EndIf>>", { color: "808080", size: 16 })),

      p(t("<<If: COUNT([Fallos]) > 0>>", { color: "808080", size: 16 })),
      seccion("Fallos resueltos"),
      fallos,
      p(t("<<EndIf>>", { color: "808080", size: 16 })),

      p(t("<<If: ISNOTBLANK([Foto])>>", { color: "808080", size: 16 })),
      seccion("Evidencia fotográfica"),
      p(t("<<[Foto]>>")),
      p(t("<<EndIf>>", { color: "808080", size: 16 })),

      // Fotos de los fallos resueltos (2026-12-01)
      p(t(`<<If: COUNT(${FOTOS_FALLOS}) > 0>>`, { color: "808080", size: 16 })),
      seccion("Fotos de los fallos"),
      p(t(`<<Start: ${FOTOS_FALLOS}>>`, { color: "808080", size: 16 })),
      p(t("<<[Subsistema]>> · <<[Descripcion]>>", { bold: true })),
      p(t("<<[Foto]>>")),
      p(t("<<End>>", { color: "808080", size: 16 })),
      p(t("<<EndIf>>", { color: "808080", size: 16 })),

      seccion("Aprobación"),
      aprobacion,
    ],
  }],
});

Packer.toBuffer(doc).then((buf) => { fs.writeFileSync(OUT, buf); console.log("OK", OUT); });
