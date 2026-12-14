import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
  Image,
} from "@react-pdf/renderer";
import path from "path";
import * as fontkit from "fontkit";

// ── Fontes ──────────────────────────────────────────────────────────────────
Font.register({
  family: "Helvetica",
  fonts: [
    { src: "Helvetica" },
    { src: "Helvetica-Bold", fontWeight: "bold" },
  ],
});

const GREAT_VIBES = path.join(process.cwd(), "public", "fonts", "GreatVibes-Regular.ttf");
Font.register({ family: "GreatVibes", src: GREAT_VIBES });

// ── Tamanho do nome ─────────────────────────────────────────────────────────
// O nome cabe numa linha só, na largura do traço dourado: nomes curtos ficam
// em 44 pt e os longos diminuem até 24 pt. Só abaixo disso quebra a linha.
const NOME_MAX = 44;
const NOME_MIN = 24;
// Coluna esquerda: 65% da página A4 deitada (841,89 pt) menos o recuo
// (48 + 28); o traço tem 90% disso. Folga de 3% para não encostar na borda.
const LARGURA_NOME = (841.89 * 0.65 - 76) * 0.9 * 0.97;
let fonteNome: fontkit.Font | null = null;
function tamanhoDoNome(nome: string): number {
  try {
    fonteNome ??= fontkit.openSync(GREAT_VIBES) as fontkit.Font;
    const unidades = fonteNome.layout(nome).glyphs.reduce((t, g) => t + g.advanceWidth, 0);
    const larguraEm1pt = unidades / fonteNome.unitsPerEm;
    if (larguraEm1pt <= 0) return NOME_MAX;
    return Math.max(NOME_MIN, Math.min(NOME_MAX, Math.floor((LARGURA_NOME / larguraEm1pt) * 2) / 2));
  } catch {
    return nome.length > 22 ? 36 : NOME_MAX;
  }
}

// Sem hifenização automática: ela partia palavras em português no meio
// ("inter-pretação") ao justificar o texto.
Font.registerHyphenationCallback((word) => [word]);

// ── Paleta ───────────────────────────────────────────────────────────────────
const C = {
  teal:     "#00475e",
  tealMid:  "#1a6a7a",
  gold:     "#c49a28",
  offwhite: "#f5f3ec",
  gray:     "#5a5a5a",
  dark:     "#1a1a1a",
};

// ── Estilos ──────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  page: {
    backgroundColor: C.offwhite,
    fontFamily: "Helvetica",
    width: 841,
    height: 595,
    padding: 0,
    flexDirection: "column",
  },

  // Fundo padrão da NU.V.E.M Ensino (degradê névoa, nuvem e faixa dourada)
  background: {
    position: "absolute",
    top: 0,
    left: 0,
    width: 842,
    height: 596,
  },

  // Layout principal: duas colunas
  mainRow: {
    flexDirection: "row",
    flex: 1,
  },

  // ── Coluna esquerda ──────────────────────────────────────────────────────
  leftCol: {
    width: "65%",
    paddingLeft: 48,
    paddingRight: 28,
    paddingTop: 38,
    paddingBottom: 36,
    flexDirection: "column",
  },

  certHeader: {
    fontFamily: "Helvetica",
    fontWeight: "bold",
    fontSize: 16,
    color: C.teal,
    letterSpacing: 1.2,
    lineHeight: 1.4,
    marginBottom: 14,
  },

  studentName: {
    fontFamily: "GreatVibes",
    fontSize: NOME_MAX,
    color: C.dark,
    marginBottom: 4,
  },

  nameUnderline: {
    width: "90%",
    height: 1.5,
    backgroundColor: C.gold,
    marginBottom: 18,
  },

  // Largura do traço dourado: o texto começa e termina junto com ele
  textBlock: {
    width: "90%",
    textAlign: "justify",
  },

  bodyNormal: {
    fontFamily: "Helvetica",
    fontSize: 11,
    color: C.tealMid,
    lineHeight: 1.65,
  },
  bodyBold: {
    fontFamily: "Helvetica",
    fontWeight: "bold",
    fontSize: 11,
    color: C.tealMid,
  },

  descText: {
    fontFamily: "Helvetica",
    fontSize: 8.5,
    color: C.gray,
    lineHeight: 1.6,
    marginTop: 10,
  },

  // ── Rodapé ───────────────────────────────────────────────────────────────
  footer: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginTop: "auto",
  },

  // QR Code
  qrBlock: {
    alignItems: "center",
    width: 72,
    marginRight: 16,
  },
  qrLabel: {
    fontFamily: "Helvetica",
    fontWeight: "bold",
    fontSize: 5.5,
    color: C.teal,
    letterSpacing: 0.4,
    textAlign: "center",
    marginTop: 3,
  },
  qrSub: {
    fontFamily: "Helvetica",
    fontSize: 5,
    color: C.gray,
    textAlign: "center",
  },

  // Assinatura
  sigBlock: {
    alignItems: "flex-start",
    marginRight: 20,
  },
  sigLine: {
    width: 130,
    height: 0.75,
    backgroundColor: C.dark,
    marginBottom: 3,
  },
  sigCompany: {
    fontFamily: "Helvetica",
    fontSize: 6.5,
    color: C.teal,
    marginBottom: 1,
  },
  sigName: {
    fontFamily: "Helvetica",
    fontWeight: "bold",
    fontSize: 6.5,
    color: C.dark,
  },

  // Data — alinhada ao fundo junto com as assinaturas
  dateBlock: {
    alignItems: "center",
  },
  dateValue: {
    fontFamily: "Helvetica",
    fontSize: 7.5,
    color: C.dark,
    textAlign: "center",
    marginBottom: 3,
  },
  dateLine: {
    width: 110,
    height: 0.75,
    backgroundColor: C.dark,
    marginBottom: 3,
  },
  dateLabel: {
    fontFamily: "Helvetica",
    fontSize: 6.5,
    color: C.gray,
    letterSpacing: 1,
    textAlign: "center",
    marginBottom: 1, // igual ao sigCompany
  },
  // Ocupa o lugar do nome do assinante, para o traço da data ficar na
  // mesma altura dos traços das assinaturas (o rodapé alinha pela base)
  dateSpacer: {
    fontFamily: "Helvetica",
    fontWeight: "bold",
    fontSize: 6.5,
    color: C.offwhite,
    opacity: 0,
  },

  // ── Coluna direita ───────────────────────────────────────────────────────
  rightCol: {
    width: "35%",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 38,
    paddingBottom: 40,
    paddingRight: 30,
    paddingLeft: 10,
  },

  // Separador vertical dourado
  divider: {
    position: "absolute",
    left: 0,
    top: 30,
    bottom: 30,
    width: 1,
    backgroundColor: C.gold,
    opacity: 0.35,
  },
});

// ── Props ────────────────────────────────────────────────────────────────────
type Props = {
  studentName: string;
  courseTitle: string;
  hours: number;
  instructorName: string;
  issueDate: Date;
  code: string;
  courseDescription?: string;
  qrCodeDataUri?: string;
  instructorSignature?: string;
  directorSignature?: string;
  isInstructorDirector?: boolean;
  logoUri?: string;
  backgroundUri?: string;
};

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(date));
}

// A Helvetica do PDF não tem os números subscritos (H₂, CH₄): eles saíam
// quebrados e a vírgula seguinte encavalava no texto. Usa números normais.
function semSubscrito(texto: string): string {
  return texto.replace(/[\u2080-\u2089]/g, (c) => String(c.charCodeAt(0) - 0x2080));
}

// ── Componente principal ─────────────────────────────────────────────────────
export function CertificatePDF({
  studentName,
  courseTitle,
  hours,
  instructorName,
  issueDate,
  code,
  courseDescription,
  qrCodeDataUri,
  instructorSignature,
  directorSignature,
  isInstructorDirector,
  logoUri,
  backgroundUri,
}: Props) {
  courseTitle = semSubscrito(courseTitle);
  courseDescription = courseDescription && semSubscrito(courseDescription);
  const dateStr = formatDate(issueDate);
  const description =
    courseDescription ||
    `Este certificado atesta que ${studentName} concluiu com êxito o ${courseTitle}, ` +
    `com carga horária de ${hours} hora${hours !== 1 ? "s" : ""}, adquirindo os conhecimentos e competências ` +
    `essenciais para o exercício profissional qualificado.`;

  return (
    <Document
      title={`Certificado — ${courseTitle}`}
      author="NU.V.E.M Ensino"
      subject="Certificado de Conclusão"
    >
      <Page size="A4" orientation="landscape" style={s.page}>

        {/* Fundo padrão */}
        {backgroundUri && <Image src={backgroundUri} style={s.background} fixed />}

        <View style={s.mainRow}>

          {/* ── COLUNA ESQUERDA ──────────────────────────────────── */}
          <View style={s.leftCol}>

            <Text style={s.certHeader}>
              {"ESTE CERTIFICADO É ORGULHOSAMENTE\nAPRESENTADO A"}
            </Text>

            <Text style={[s.studentName, { fontSize: tamanhoDoNome(studentName) }]}>{studentName}</Text>
            <View style={s.nameUnderline} />

            {/* Texto principal: mesma largura do traço dourado, justificado */}
            <View style={s.textBlock}>
              <Text style={s.bodyNormal}>
                {"que concluiu com sucesso o "}
                <Text style={s.bodyBold}>{courseTitle}</Text>
                {", ministrado pela "}
                <Text style={s.bodyBold}>{instructorName}</Text>
                {"."}
              </Text>
            </View>

            {/* Descrição */}
            <Text style={[s.descText, s.textBlock]}>{description}</Text>

            {/* ── RODAPÉ ──────────────────────────────────────────── */}
            <View style={s.footer}>

              {/* QR Code */}
              <View style={s.qrBlock}>
                {qrCodeDataUri ? (
                  <Image
                    src={qrCodeDataUri}
                    style={{ width: 64, height: 64, objectFit: "contain" }}
                  />
                ) : (
                  <View style={{
                    width: 64, height: 64,
                    borderWidth: 1, borderColor: C.teal,
                    alignItems: "center", justifyContent: "center",
                  }}>
                    <Text style={{ fontSize: 6, color: C.teal }}>QR</Text>
                  </View>
                )}
                <Text style={s.qrLabel}>CERTIFICADO{"\n"}DIGITAL</Text>
                <Text style={s.qrSub}>Leia o QR CODE</Text>
              </View>

              {/* Assinaturas */}
              {isInstructorDirector ? (
                <View style={s.sigBlock}>
                  {directorSignature && (
                    <Image
                      src={directorSignature}
                      style={{ width: 110, height: 38, objectFit: "contain", marginBottom: 2 }}
                    />
                  )}
                  <View style={s.sigLine} />
                  <Text style={s.sigCompany}>NU.V.E.M ENSINO LTDA</Text>
                  <Text style={s.sigName}>{instructorName}</Text>
                </View>
              ) : (
                <>
                  <View style={s.sigBlock}>
                    {instructorSignature && (
                      <Image
                        src={instructorSignature}
                        style={{ width: 110, height: 38, objectFit: "contain", marginBottom: 2 }}
                      />
                    )}
                    <View style={s.sigLine} />
                    <Text style={s.sigCompany}>NU.V.E.M ENSINO LTDA</Text>
                    <Text style={s.sigName}>{instructorName}</Text>
                  </View>
                  <View style={s.sigBlock}>
                    {directorSignature && (
                      <Image
                        src={directorSignature}
                        style={{ width: 110, height: 38, objectFit: "contain", marginBottom: 2 }}
                      />
                    )}
                    <View style={s.sigLine} />
                    <Text style={s.sigCompany}>NU.V.E.M ENSINO LTDA</Text>
                    <Text style={s.sigName}>Dra. Vera Ângelo</Text>
                  </View>
                </>
              )}

              {/* Data */}
              <View style={s.dateBlock}>
                <Text style={s.dateValue}>{dateStr}</Text>
                <View style={s.dateLine} />
                <Text style={s.dateLabel}>DATA</Text>
                <Text style={s.dateSpacer}> </Text>
              </View>

            </View>
            {/* fim footer */}

          </View>
          {/* fim coluna esquerda */}

          {/* ── COLUNA DIREITA ──────────────────────────────────── */}
          <View style={s.rightCol}>

            {/* Linha divisória vertical dourada */}
            <View style={s.divider} />

            {/* Logo oficial */}
            {logoUri ? (
              <Image
                src={logoUri}
                style={{ width: 170, height: 118, objectFit: "contain" }}
              />
            ) : (
              <View style={{ alignItems: "center" }}>
                <Text style={{ fontFamily: "Helvetica", fontWeight: "bold", fontSize: 14, color: C.teal, letterSpacing: 2 }}>NU.V.E.M</Text>
                <Text style={{ fontFamily: "Helvetica", fontSize: 9, color: C.teal, letterSpacing: 3 }}>Ensino</Text>
              </View>
            )}

            {/* Código do certificado */}
            <View style={{ alignItems: "center" }}>
              <Text style={{
                fontFamily: "Helvetica",
                fontSize: 6,
                color: C.gray,
                letterSpacing: 0.5,
                textAlign: "center",
                marginBottom: 2,
              }}>
                CÓD. DE VERIFICAÇÃO
              </Text>
              <Text style={{
                fontFamily: "Helvetica",
                fontWeight: "bold",
                fontSize: 7,
                color: C.teal,
                letterSpacing: 1,
                textAlign: "center",
              }}>
                {code.slice(0, 16).toUpperCase()}
              </Text>
            </View>

          </View>
          {/* fim coluna direita */}

        </View>

      </Page>
    </Document>
  );
}
