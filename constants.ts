
import { TripClauses, TripDetails } from './types';

export const DEFAULT_CLAUSES: TripClauses = {
  payment: `O compromisso com a vaga se confirma com o pagamento da primeira parcela até o vencimento. Após esse prazo, a vaga fica sujeita à disponibilidade, mesmo para quem deseja pagar à vista.
Caso opte por pagamento A VISTA (valor integral) o mesmo deve ser efetuado na data de vencimento da primeira parcela.`,
  
  cancellation: `Em caso de desistência do aluno antes de 20 dias da viagem = devolução de 95% (noventa e cinco por cento) do valor pago até o momento.
- A dedução dos 5% do valor pago refere-se as taxas administrativas cobradas pelo sistema que gera as cobranças.
Em caso de desistência do aluno entre 08 e 20 dias antes da viagem = devolução de 50% (cinquenta por cento) do valor pago, pois implicará no pagamento parcial dos serviços contratados. (exceto no caso de fornecedores ainda não pagos ou se houver a possibilidade de reembolso pelos fornecedores já pagos), no prazo máximo de até 15 (quinze) dias.
Em caso de desistência do aluno no prazo de 7 dias ou menos = não haverá devolução de valores, pois implicará no pagamento total dos serviços contratados, (exceto no caso de fornecedores ainda não pagos ou se houver a possibilidade de reembolso pelos fornecedores já pagos).
Caso a desistência seja em decorrência de problemas de saúde (comprovado com atestado médico vigente no dia da viagem), será realizada a devolução de 65% (sessenta e cinco por cento) do valor pago, no prazo máximo de 15 dias.
O ATESTADO MÉDICO DEVERÁ SER ENVIADO PARA O E-MAIL INFORMADO, NO PRAZO MÁXIMO, DE 15 (QUINZE MINUTOS) APÓS O HORÁRIO DETERMINADO PARA A SAÍDA DO PASSEIO.
O pedido de cancelamento somente será considerado se formalizado por escrito (e-mail) para: financeiro@patitour.com.br`,

  pcd: `Política de Descontos e Benefícios para Pessoas com Deficiência (PCD):
A Agência informa que os valores praticados para excursões escolares já são reduzidos e exclusivos para grupos, visando possibilitar a participação do maior número de alunos.
Nos casos em que os atrativos visitados ofereçam benefícios legais (como gratuidade ou meia-entrada para Pessoas com Deficiência - PCD - e/ou seus acompanhantes), tais condições serão respeitadas e repassadas diretamente ao responsável no valor do ingresso.
Quando o atrativo não disponibilizar descontos específicos, prevalecerá a tarifa reduzida já aplicada ao grupo, não sendo possível conceder abatimentos adicionais por parte da Agência.`,

  general: `ATENÇÃO!!
- A agência NÃO assume responsabilidade por quaisquer objetos perdidos durante a viagem.
- A autorização assinada deve ser enviada para o Colégio até a data estipulada em contrato juntamente com uma cópia autentica do documento do aluno (RG, ou Certidão de Nascimento).
- As imagens feitas durante a viagem serão utilizadas em redes sociais para registro das atividades, e não serão utilizadas para fins comerciais da agência, não fazendo o aluno jus a qualquer remuneração ou compensação pela utilização das imagens e da voz conforme aqui mencionado.
- Autorização e preenchimento de cadastros, sem efetivação de pagamento dentro dos prazos estabelecidos não garantem vaga.
- Em caso de alteração de roteiro e ou, data da viagem, por motivo de força maior (local fechar sem aviso prévio, por exemplo), será feita a devolução do valor integral caso o aluno desista de ir, porém será necessário que o aluno entre em contato com a agência até 24h após a notificação da alteração do roteiro. Caso não seja realizado o contato com a agência no prazo estabelecido, será entendido que o mesmo concorda com alteração da data.
- Não é permitido bebida alcoólica, ou energética.
- O uso do uniforme é obrigatório no dia da viagem.
- Tolerância no embarque: 15 minutos após o horário marcado de saída.`,

  documentation: `Documentação necessária para o embarque: Autorização enviada pela escola, preenchida e assinada juntamente com uma cópia autentica do documento RG ou certidão de nascimento do aluno.`
};

export const DEFAULT_DETAILS: TripDetails = {
  items: `- Desenvolvimento das atividades conforme cronograma
- Monitores especializados da Patitour (2 por ônibus, com rádios comunicadores)
- Monitores com curso de Primeiros Socorros
- Kit de Primeiros socorros
- Seguro viagem
- Transporte (ônibus, 46 lugares, com ar condicionado)
- 2 professores acompanhantes por ônibus
- Atividades no local de visita, com monitoria local
- Ingressos para as atrações
- Agendamento para visita monitorada
- Alimentação (Almoço)`,
  food: '',
  activities: ''
};
