/**
 * Dados do negócio — fonte única para o HTML, o JSON-LD, o llms.txt e o rodapé.
 * Mudou telefone, endereço ou regra da casa? Edite só aqui.
 */
export const site = {
  name: 'Sítio do Boris',
  url: 'https://sitiodoboris.com.br',
  lang: 'pt-BR',
  locale: 'pt_BR',
  description:
    'Sítio de 3.200 m² para famílias em Pinhalzinho – SP, a 1h20 de São Paulo, com piscina com cascata, campo de futebol, cama elástica, brinquedão e viveiro. Recebe até 14 pessoas.',
  host: 'Wajdi Takieddine',
  phone: { e164: '+5511992127031', display: '(11) 99212-7031', wa: '5511992127031' },
  address: {
    street: 'Rodovia Capitão Barduíno, km 117',
    district: 'Bairro da Cachoeirinha',
    city: 'Pinhalzinho',
    region: 'SP',
    postal: '12995-000',
    country: 'BR',
  },
  geo: { lat: -22.7508659, lng: -46.5596466 },
  instagram: 'https://www.instagram.com/sitiodoboris/',
  instagramHandle: '@sitiodoboris',
  area: '3.200 m²',
  capacity: 14,
  distanceKm: 113,
  driveTime: '1h20',
  credit: { name: 'P12 Digital', url: 'https://p12digital.com.br/' },
} as const;

export const links = {
  maps: `https://www.google.com/maps/search/?api=1&query=${site.geo.lat}%2C${site.geo.lng}`,
  waze: `https://waze.com/ul?ll=${site.geo.lat}%2C${site.geo.lng}&navigate=yes`,
  routeFrom: (dest: string) =>
    `https://www.google.com/maps/dir/?api=1&origin=${site.geo.lat}%2C${site.geo.lng}&destination=${encodeURIComponent(dest)}`,
  wa: (text = 'Olá! Vim pelo site do Sítio do Boris e gostaria de consultar datas.') =>
    `https://wa.me/${site.phone.wa}?text=${encodeURIComponent(text)}`,
};

export const fullAddress = `${site.address.street}, ${site.address.district}, ${site.address.city}/${site.address.region}, CEP ${site.address.postal}`;

export const nav = [
  { href: '/#sobre', label: 'O sítio' },
  { href: '/#acomodacoes', label: 'Acomodações' },
  { href: '/#lazer', label: 'Lazer' },
  { href: '/galeria/', label: 'Fotos' },
  { href: '/pinhalzinho/', label: 'Pinhalzinho' },
  { href: '/#duvidas', label: 'Dúvidas' },
];

export type Room = {
  name: string;
  kind: string;
  where: string;
  size?: string;
  photo: string;
  alt: string;
  gallery: string; // categoria da galeria
  beds: string[];
  extras: string[];
  sleeps: number;
};

export const rooms: Room[] = [
  {
    name: 'Suíte Master', kind: 'Suíte principal', where: 'Externa', size: '40 m²',
    photo: 'quartos/suite-master.jpg', alt: 'Suíte Master do Sítio do Boris com cama de casal e cama de solteiro',
    gallery: 'suite-externa-master', beds: ['1 cama de casal box', '1 cama de solteiro'],
    extras: ['Banheiro com jardim de inverno', 'Guarda-roupas'], sleeps: 3,
  },
  {
    name: 'Suíte Casal 1', kind: 'Casal', where: 'Interna',
    photo: 'quartos/suite-casal-1.jpg', alt: 'Suíte Casal 1, interna, com cama de casal e banheiro',
    gallery: 'suite-interna', beds: ['1 cama de casal'], extras: ['Banheiro na suíte', 'Guarda-roupas'], sleeps: 2,
  },
  {
    name: 'Suíte Casal 2', kind: 'Casal com criança', where: 'Externa',
    photo: 'quartos/suite-casal-2.jpg', alt: 'Suíte Casal 2, externa, com cama de casal e cama de solteiro',
    gallery: 'suite-externa', beds: ['1 cama de casal', '1 cama de solteiro'], extras: ['Banheiro na suíte', 'Guarda-roupas'], sleeps: 3,
  },
  {
    name: 'Quarto de Solteiro 1', kind: 'Crianças', where: 'Interno',
    photo: 'quartos/quarto-solteiro-1.jpg', alt: 'Quarto de Solteiro 1 com duas camas de solteiro',
    gallery: 'quarto-interno-1', beds: ['2 camas de solteiro'], extras: ['Guarda-roupas'], sleeps: 2,
  },
  {
    name: 'Quarto de Solteiro 2', kind: 'Crianças', where: 'Interno',
    photo: 'quartos/quarto-solteiro-2.jpg', alt: 'Quarto de Solteiro 2 com beliche e bicama',
    gallery: 'quarto-interno-2', beds: ['1 beliche', '1 bicama'], extras: ['Guarda-roupas'], sleeps: 4,
  },
  {
    name: 'Quarto de Solteiro 3', kind: 'Crianças', where: 'Externo, com vista para o jardim',
    photo: 'quartos/quarto-solteiro-3-jardim.jpg', alt: 'Quarto de Solteiro 3, externo, com vista para o jardim',
    gallery: 'quarto-externo', beds: ['2 beliches'], extras: ['Vista para o jardim'], sleeps: 4,
  },
];

export const commonAreas = [
  { icon: 'flame', label: 'Sala de estar com TV e lareira' },
  { icon: 'utensils', label: 'Sala de jantar' },
  { icon: 'gamepad-2', label: 'Sala de TV e games' },
  { icon: 'layers', label: 'Mezanino' },
  { icon: 'chef-hat', label: 'Cozinha gourmet' },
  { icon: 'coffee', label: 'Copa integrada' },
  { icon: 'sun', label: 'Amplas varandas' },
  { icon: 'bath', label: 'Banheiro interno' },
  { icon: 'shower-head', label: 'Banheiro externo' },
  { icon: 'car', label: 'Garagem' },
];

export const leisure = [
  { icon: 'waves', label: 'Piscina com cascata e spa' },
  { icon: 'beef', label: 'Duas churrasqueiras' },
  { icon: 'pizza', label: 'Forno de pizza' },
  { icon: 'goal', label: 'Campo de futebol' },
  { icon: 'circle-dot', label: 'Cama elástica' },
  { icon: 'castle', label: 'Brinquedão' },
  { icon: 'table-2', label: 'Salão com ping-pong' },
  { icon: 'flame-kindling', label: 'Fire pit' },
  { icon: 'apple', label: 'Pomar' },
  { icon: 'bird', label: 'Viveiro de bichinhos' },
];

export const animals = ['calopsitas', 'agapórnis', 'coelho', 'galinhas', 'pavões', 'codornas'];

export const rules = [
  { icon: 'users', title: 'Só para famílias', text: 'Não alugamos para grupos de jovens nem para casais sem filhos.' },
  { icon: 'party-popper', title: 'Sem festas', text: 'Não é permitido fazer festas ou eventos no sítio.' },
  { icon: 'bed-double', title: 'Até 14 pessoas', text: 'O limite máximo conta adultos e crianças.' },
  { icon: 'shirt', title: 'Roupa de cama e banho', text: 'Disponível por uma taxa de lavanderia, informada no orçamento.' },
];

export const destinations = [
  {
    name: 'Monte Alegre do Sul', km: 18, photo: 'regiao/monte-alegre-do-sul.jpg',
    short: 'Estância hidromineral com fontes, alambiques e o balneário municipal. Em agosto, a Festa do Morango.',
  },
  {
    name: 'Pedra Bela', km: 20, photo: 'regiao/pedra-bela.jpg',
    short: 'Cachoeiras, escalada e a maior tirolesa das Américas, com 1.900 m de extensão.',
  },
  {
    name: 'Socorro', km: 28, photo: 'regiao/socorro.jpg',
    short: 'Feira de malhas e parques de aventura com rafting, boia-cross, trilhas e muito mais.',
  },
  {
    name: 'Serra Negra', km: 28, photo: 'regiao/serra-negra.jpg',
    short: 'Teleférico até o Cristo Redentor, trenzinho Maria Fumaça e balneário com banhos termais.',
  },
];

export const faq = [
  {
    q: 'Onde fica o Sítio do Boris?',
    a: `Em Pinhalzinho – SP, na ${site.address.street}, ${site.address.district}, CEP ${site.address.postal}. São cerca de ${site.driveTime} de São Paulo (${site.distanceKm} km).`,
  },
  {
    q: 'Como chegar de São Paulo?',
    a: 'Pela Rodovia Fernão Dias até Bragança Paulista e, de lá, pela Rodovia Capitão Barduíno (SP-008) até o km 117. O trajeto tem cerca de 113 km e leva aproximadamente 1h20. Os botões de Waze e Google Maps do site levam direto ao portão.',
  },
  { q: 'Qual o tamanho do espaço?', a: 'O sítio tem 3.200 m², com áreas verdes, lazer completo e vista panorâmica.' },
  { q: 'Quantas pessoas o sítio acomoda?', a: 'No máximo 14 pessoas, contando as crianças. São seis ambientes de descanso: três suítes e três quartos.' },
  {
    q: 'Pode fazer festa ou evento?',
    a: 'Não. O sítio não permite festas e não é alugado para grupos de jovens nem para casais sem filhos. O espaço é para famílias que buscam descanso.',
  },
  {
    q: 'Como é a cozinha?',
    a: 'A cozinha gourmet tem geladeira, freezer, fogão industrial, micro-ondas e copa integrada. Também há duas churrasqueiras e forno de pizza.',
  },
  { q: 'Tem estacionamento?', a: 'Sim, há garagem para os hóspedes.' },
  { q: 'Vocês oferecem roupa de cama e banho?', a: 'Sim, mediante taxa de lavanderia. O valor é informado junto com o orçamento.' },
  {
    q: 'Como faço para reservar?',
    a: `Envie pelo WhatsApp ${site.phone.display} as datas de entrada e saída e quantos adultos e crianças vão. O anfitrião responde com os valores e a disponibilidade.`,
  },
  {
    q: 'O que fazer perto do sítio?',
    a: 'Monte Alegre do Sul fica a 18 km, Pedra Bela a 20 km, e Socorro e Serra Negra a 28 km. Há cachoeiras, tirolesa, rafting, teleférico, balneários e feiras.',
  },
];

/** Rótulos e descrições (alt) das categorias da galeria — slugs vêm de src/data/galeria.json */
export const galleryLabels: Record<string, { label: string; alt: string; group: 'Áreas externas' | 'Lazer' | 'Casa' | 'Quartos' }> = {
  aerea: { label: 'Vista aérea', alt: 'Vista aérea do Sítio do Boris com piscina, jardim e casa', group: 'Áreas externas' },
  externas: { label: 'Áreas externas', alt: 'Área externa do Sítio do Boris com varandas e jardim', group: 'Áreas externas' },
  entrada: { label: 'Entrada', alt: 'Entrada do Sítio do Boris com placa de madeira e vegetação', group: 'Áreas externas' },
  sala: { label: 'Salas', alt: 'Sala de estar do Sítio do Boris', group: 'Casa' },
  cozinha: { label: 'Cozinha', alt: 'Cozinha gourmet do Sítio do Boris com fogão industrial', group: 'Casa' },
  piscina: { label: 'Piscina', alt: 'Piscina com cascata do Sítio do Boris', group: 'Lazer' },
  'churrasqueira-piscina': { label: 'Churrasqueira da piscina', alt: 'Churrasqueira e forno de pizza ao lado da piscina', group: 'Lazer' },
  'churrasqueira-superior': { label: 'Churrasqueira de cima', alt: 'Churrasqueira coberta com redes e mesa', group: 'Lazer' },
  brinquedao: { label: 'Brinquedão', alt: 'Brinquedão de madeira com escorregador e balanço', group: 'Lazer' },
  campo: { label: 'Campo de futebol', alt: 'Campo de futebol gramado do Sítio do Boris', group: 'Lazer' },
  'cama-elastica': { label: 'Cama elástica', alt: 'Cama elástica no gramado do Sítio do Boris', group: 'Lazer' },
  viveiro: { label: 'Viveiro', alt: 'Viveiro de aves e bichinhos do Sítio do Boris', group: 'Lazer' },
  'hall-quartos': { label: 'Hall dos quartos', alt: 'Corredor de acesso aos quartos', group: 'Quartos' },
  'quarto-externo': { label: 'Quarto de Solteiro 3', alt: 'Quarto de solteiro externo com beliches', group: 'Quartos' },
  'quarto-interno-1': { label: 'Quarto de Solteiro 1', alt: 'Quarto de solteiro interno com duas camas', group: 'Quartos' },
  'quarto-interno-2': { label: 'Quarto de Solteiro 2', alt: 'Quarto de solteiro interno com beliche e bicama', group: 'Quartos' },
  'suite-interna': { label: 'Suíte Casal 1', alt: 'Suíte de casal interna com banheiro', group: 'Quartos' },
  'suite-externa': { label: 'Suíte Casal 2', alt: 'Suíte de casal externa com cama de solteiro', group: 'Quartos' },
  'suite-externa-master': { label: 'Suíte Master', alt: 'Suíte Master externa com banheiro e jardim de inverno', group: 'Quartos' },
  'banheiro-interno': { label: 'Banheiro', alt: 'Banheiro interno do Sítio do Boris', group: 'Casa' },
};

/**
 * Perfil do sítio no Google: nota e total usados no selo do hero, na seção #avaliacoes e no llms.txt.
 * Fonte única: atualize aqui quando o total mudar. Conferido no perfil em 08/12/2026.
 */
const placeId = 'ChIJXwW0qM02yZQR3EU-UkA0eK0';
export const google = {
  rating: '4,7',
  count: 69,
  checked: '2026-12-08',
  placeId,
  /** Abre a lista de avaliações do perfil */
  reviewsUrl: `https://search.google.com/local/reviews?placeid=${placeId}`,
  /** Abre a janela para escrever uma avaliação */
  writeUrl: `https://search.google.com/local/writereview?placeid=${placeId}`,
};

/**
 * Relatos na home (nesta ordem). Copiados do perfil no Google e conferidos em 08/12/2026.
 * - text: avaliação completa, sem edição (vai para o llms-full.txt)
 * - excerpt: trecho exibido no card; cortes marcados com (…)
 * - photos: fotos que a própria pessoa publicou na avaliação (arquivos em src/assets/img/avaliacoes).
 *   Para incluir uma foto: { src: 'avaliacoes/nome-01.jpg', alt: 'descrição da cena' }.
 * Não vão para o JSON-LD: o Google não aceita marcação de avaliações vindas de outra plataforma.
 */
export type ReviewPhoto = { src: string; alt: string };
export type Review = { name: string; stars: number; text: string; excerpt: string; photos: ReviewPhoto[] };
export const reviews: Review[] = [
  {
    name: 'Karinny Tezolin',
    stars: 5,
    text: 'Estar neste lugar para mim é incrível. É uma mistura de aconchego, rústico, bom gosto e natureza. Tomamos café assistindo o nascer do Sol da cozinha, então não precisa mas falar nada, né?! Rsrsrs O Bóris nós faz nós sentir em casa, mesmo. É uma simpatia em pessoa. Só tenho a agradecer, por ter um lugar tão maravilhoso, para recarregar as energias 🤗',
    excerpt: 'Estar neste lugar para mim é incrível. É uma mistura de aconchego, rústico, bom gosto e natureza. Tomamos café assistindo o nascer do Sol da cozinha (…) Só tenho a agradecer, por ter um lugar tão maravilhoso, para recarregar as energias 🤗',
    photos: [
      { src: 'avaliacoes/karinny-03.jpg', alt: 'Sol nascendo atrás dos morros, visto do gramado do Sítio do Boris' },
      { src: 'avaliacoes/karinny-02.jpg', alt: 'Céu laranja do amanhecer atrás das palmeiras e dos telhados do sítio' },
      { src: 'avaliacoes/karinny-01.jpg', alt: 'Hóspede contra a luz diante das janelas de vidro, com vista para o jardim pela manhã' },
      { src: 'avaliacoes/karinny-05.jpg', alt: 'Placa de madeira com o nome Sítio do Boris entre flores' },
    ],
  },
  {
    name: 'Sara Porto',
    stars: 5,
    text: 'O sítio é perfeito! Eu e minha família alugamos com frequência já faz uns 8 anos. A vista é incrível, quartos bons, sempre muito limpa, organizada e segura, a casa é equipada com bons itens de cozinha eles sempre estão fazendo melhorias e a cada reserva que fazemos está cada vez melhor. O proprietário é super simpático e educado. O melhor lugar para passar com a família e amigos',
    excerpt: 'O sítio é perfeito! Eu e minha família alugamos com frequência já faz uns 8 anos. A vista é incrível, quartos bons, sempre muito limpa, organizada e segura (…) O proprietário é super simpático e educado.',
    photos: [],
  },
  {
    name: 'Fabiana Giovanetti',
    stars: 5,
    text: 'Local ótimo, casa super bonita e arrumada! Tudo estava bem limpo quando chegamos! Anfitrião super atencioso, nos deu dicas de onde comprar coisas na região e tirou todas as nossas dúvidas durante a estadia! Já estou com a volta confirmada rsrs! Super indico.',
    excerpt: 'Local ótimo, casa super bonita e arrumada! Tudo estava bem limpo quando chegamos! Anfitrião super atencioso, nos deu dicas de onde comprar coisas na região e tirou todas as nossas dúvidas durante a estadia! (…) Super indico.',
    photos: [],
  },
];
