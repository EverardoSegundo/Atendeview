import Link from "next/link";
const S = ({ t, children }: { t: string; children: React.ReactNode }) => <section className="space-y-1"><h2 className="text-2xl">{t}</h2>{children}</section>;
export default function Page() {
  return (
    <main className="mx-auto max-w-2xl p-6 space-y-6 leading-relaxed">
      <Link href="/login" className="label hover:underline">← Voltar</Link>
      <h1>Privacidade e LGPD</h1>
      <p className="rounded-xl bg-sand p-3 text-sm">Modelo de texto. Antes do uso com clientes reais, a Ianny Imóveis deve revisá-lo com assessoria jurídica e preencher os dados do controlador.</p>
      <S t="Quem trata seus dados"><p>A Ianny Imóveis (controladora; CNPJ e endereço a preencher) trata os dados pessoais de clientes, proprietários, inquilinos e fiadores para atender e administrar negócios imobiliários. Contato do encarregado (DPO): a preencher.</p></S>
      <S t="Dados e finalidades"><p>Nome, telefones, e-mail, CPF/CNPJ, documentos e histórico de atendimento, usados para atendimento, visitas, análise cadastral, elaboração de propostas e contratos, e segurança do sistema.</p></S>
      <S t="Bases legais (Lei 13.709/2018, art. 7º)"><p>Procedimentos preliminares e execução de contrato; cumprimento de obrigação legal; exercício regular de direitos; legítimo interesse, para organizar o atendimento. O consentimento é usado apenas onde necessário, como no envio de mensagens promocionais, e pode ser retirado a qualquer momento.</p></S>
      <S t="Compartilhamento e segurança"><p>Os dados ficam restritos à equipe autorizada, por perfil de acesso, com registro de ações. O telefone do cliente pode ficar oculto aos corretores após o fechamento do negócio.</p></S>
      <S t="Retenção"><p>Os dados são mantidos pelo tempo necessário às finalidades e a obrigações legais, e depois eliminados ou anonimizados quando a lei permitir.</p></S>
      <S t="Seus direitos (art. 18)"><p>Você pode pedir confirmação do tratamento, acesso, correção, anonimização ou eliminação, portabilidade, informação sobre compartilhamento e revogação de consentimento, falando com a imobiliária pelo contato do encarregado.</p></S>
    </main>
  );
}
