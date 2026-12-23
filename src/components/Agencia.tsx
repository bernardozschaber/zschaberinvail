/** Quem me atendeu: agência, consultor e link de indicação (sempre identificado). */
const ZAP = "https://wa.me/553187890100";
const INDICACAO =
  "https://intercambio.travelmate.com.br/indicatm-indicado?bid=NEYBZEJ";

export default function Agencia() {
  return (
    <section className="agencia" aria-labelledby="agencia">
      <p className="agencia__tag">A agência que eu usei</p>
      <h2 id="agencia">Travel Mate</h2>
      <p>
        Meu consultor foi o <strong>Luiz</strong>. Chame no WhatsApp e diga que
        veio pelo zschaberinvail.
      </p>
      <p className="agencia__fone">+55 31 8789-0100</p>
      <div className="agencia__acoes">
        <a className="menu__btn" href={ZAP} target="_blank" rel="noreferrer">
          Falar com o Luiz
        </a>
        <a
          className="menu__btn"
          href={INDICACAO}
          target="_blank"
          rel="sponsored noreferrer"
        >
          Conhecer a Travel Mate
        </a>
      </div>
      <p className="agencia__aviso">
        O segundo botão é meu link de indicação: posso ganhar um benefício se
        você fechar por ele. Compare com outras agências antes de decidir.
      </p>
    </section>
  );
}
