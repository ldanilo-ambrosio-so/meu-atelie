import cake from "./assets/artes/bolo-cabecalho.png?inline";
import bowl from "./assets/artes/tigela.png?inline";
import whisk from "./assets/artes/fouet-coracao.png?inline";
import ingredients from "./assets/artes/ingredientes.png?inline";
import sprig from "./assets/artes/ramo.png?inline";
import reference from "./assets/artes/referencia.png?inline";

/** Artes fornecidas pelo proprietário, incorporadas sem modificar os arquivos. */
export function BakingIllustration() {
  return (
    <img className="baking-illustration" src={cake} alt="" aria-hidden="true" />
  );
}
export function BowlIllustration() {
  return (
    <img className="bowl-decoration" src={bowl} alt="" aria-hidden="true" />
  );
}
export function WhiskIllustration() {
  return (
    <img className="whisk-decoration" src={whisk} alt="" aria-hidden="true" />
  );
}
export function IngredientsIllustration() {
  return (
    <img
      className="ingredients-decoration"
      src={ingredients}
      alt=""
      aria-hidden="true"
    />
  );
}
export function SprigIllustration() {
  return (
    <img className="sprig-decoration" src={sprig} alt="" aria-hidden="true" />
  );
}
/** Recorte visual do logotipo original; a imagem de referência permanece intacta. */
export function BrandMark() {
  return (
    <svg
      className="brand-mark"
      viewBox="18 20 230 158"
      role="img"
      aria-label="Meu Ateliê · Gestão para bolos, doces e salgados"
    >
      <image href={reference} width="1672" height="941" />
    </svg>
  );
}
export function AccentMarks() {
  return (
    <svg
      className="accent-marks"
      viewBox="0 0 48 44"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="m10 17 5-12m6 19 13-13m-8 23 16-4"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
