import { Injectable } from '@angular/core';
import { isShopOfType } from '../config/shops.config';
import {
  ProductMatchCandidate,
  ProductPack,
  ProductPackDetails,
  ProductResultGroup,
  ProduceSizeRange,
} from '../models/product-match';
import { ProductDto } from '../models/products.dto';

@Injectable({ providedIn: 'root' })
export class ProductMatcherService {
  private readonly pack = /(?<![\p{L}\d])(?<!\d\.)(?:(\d+)\s*[x×*]\s*)?(\d+(?:\.\d+)?)\s*(kg|ml|cl|dl|g|l|gab|gb|pcs)(?![\p{L}\d])/gu;
  private readonly units = new Map([
    ['g', { base: 'g', factor: 1 }],
    ['kg', { base: 'g', factor: 1000 }],
    ['ml', { base: 'ml', factor: 1 }],
    ['cl', { base: 'ml', factor: 10 }],
    ['dl', { base: 'ml', factor: 100 }],
    ['l', { base: 'ml', factor: 1000 }],
    ['gab', { base: 'pieces', factor: 1 }],
    ['gb', { base: 'pieces', factor: 1 }],
    ['pcs', { base: 'pieces', factor: 1 }],
  ]);

  private readonly nameAliases: readonly (readonly [RegExp, string])[] = [
    [/\b(?:kaf(?:ijas)? pup(?:in|inas)?|pupinu kafija)\b/g, 'kafijas pupinas'],
    [/\bmalta kaf\b/g, 'malta kafija'],
    [/\bkaf(?:ijas)? kap(?:s(?:ul(?:as)?)?|ulas)?\b/g, 'kafijas kapsulas'],
    [/\bgaz(?:et(?:s)?)? dz(?:er(?:iens)?)?\b/g, 'gazets dzeriens'],
    [/\bolbaltumv(?:ielu)? dz(?:er(?:iens)?)?\b/g, 'olbaltumvielu dzeriens'],
    [/\braudz(?:ets)? piena pr\b/g, 'raudzets piena produkts'],
    [/\bsok(?:olad(?:es?|i))?\s+gab(?:aliniem)?\b/g, 'sokolade gabaliniem'],
    [/\bsok(?:olad(?:es?|i))?\b/g, 'sokolade'],
    [/\bbez lakt\b/g, 'bez laktozes'],
    [/\bbez kof\b/g, 'bez kofeina'],
    [/\blavazza qualita (?=oro\b|rossa\b)/g, 'lavazza '],
    [/\blavazza amm\b/g, 'lavazza a modo mio'],
    [/\blavazza decaffeinato bez kofeina\b/g, 'lavazza bez kofeina'],
    [/\blavazza tales of italy (?=napoli\b|roma\b)/g, 'lavazza tales of '],
    [/\blimbazu piens\b/g, 'limbazu'],
    [/\btalsu piensaimnieks\b/g, 'talsu'],
    [/\bpiena dzeriens (?=rasens\b)/g, 'piens '],
    [/\bpiena olbaltumvielu dzeriens (?=piena speks\b)/g, 'olbaltumvielu dzeriens '],
    [/\bcoca cola regular\b/g, 'coca cola'],
    [/\bcoca cola zero (?:zero|caffeine)\b/g, 'coca cola zero bez kofeina'],
    [/\b(coca cola zero\b.*?)\s+ar sald(?:in(?:ataju)?)?\b/g, '$1'],
    [/\bcoca cola zero laima\b/g, 'coca cola zero laims'],
    [/\bcoca cola cherry kirsu garsa\b/g, 'coca cola cherry'],
    [/\bbarilla basilico tom ar bazil\b/g, 'barilla basilico'],
    [/\b(?:piena )?sokolade milka oreo\b/g, 'sokolade milka oreo'],
    [/\bmilka happy cows\b/g, 'milka happy cow'],
    [/\bmilka choco sti(?:x|cks)(?: ar sokolade)?\b/g, 'milka choco sticks'],
    [/\bmilka choco ar sokolade gabaliniem\b/g, 'milka ar sokolade gabaliniem'],
    [/\bpiena sokolade milka bubbly white\b/g, 'balta sokolade milka bubbly'],
    [/^kuti detas olas zemnieku a kategorija$/, 'olas zemnieku a lm nr 2'],
    [/^vistu olu baltums balticovo$/, 'olu baltums balticovo premium'],
    [/^baltmaize fazer ar kefiru un kalciju$/, 'baltmaize fazer kefira'],
    [/^rudzu maize rigas klaips latvija cepts latvijas maiznieks$/, 'rupjmaize rigas klaips formas sagriezta'],
    [/^baltmaize kefira lielmaize latvijas maiznieks$/, 'kefira maize lielmaize'],
    [/^rudzu maize istena latvijas maiznieks$/, 'rudzu maize istena bez rauga'],
    [/^kliju maize druva spekavotu$/, 'kliju maize druva spekavota'],
    [/\b(latvijas graudu.*?)\s+ar sek(?:lam)?\b/g, '$1 seklu'],
    [/\b(latvijas graudu.*?)\s+ar skiedrvielam\b/g, '$1 skiedrvielu'],
    [/\blamolisana\b/g, 'la molisana'],
    [/\bspagettini\b/g, 'spaghettini'],
    [/^sald(?:ej)? (?=rujienas?\b)/, 'saldejums '],
    [/\b(saldejums|sorbets) rujienas\b/g, '$1 rujiena'],
    [/^saldejums rujiena (sokolade|plombira) vafelu glazite$/, 'saldejums rujiena $1'],
    [/\b(saldejums rujiena) ar roz\b/, '$1 ar rozinem'],
    [/^saldejums rujiena ar rozinem$/, 'plombira saldejums rujiena ar rozinem'],
    [/^(saldejums rujiena .+) (?:vaf kon|konusa)$/, '$1 konuss'],
    [/^saldejums rujiena ar dzervenem konuss$/, 'saldejums rujiena dzervenu konuss'],
    [/^saldejums rujiena iebiez piena pied$/, 'saldejums rujiena ar iebiezinato pienu konuss'],
    [/^saldejums rujiena sokolade ar bruklenu p$/, 'saldejums rujiena sokolade bruklenu konuss'],
    [/^saldejums rujiena piparmetru ar sokolade piedevu$/, 'saldejums rujiena piparmetru konuss'],
    [/^saldejums rujiena rupjmaizes kart$/, 'saldejums rujiena rupjmaizes kartojums'],
    [/^(?:sorbets rujiena lukss kirsu|saldejums rujiena kirsu sorbets)$/, 'sorbets rujiena kirsu'],
    [/^(?:saldejums karamelu tio|saldejums tio piena karameles g)$/, 'saldejums tio piena karamele'],
    [/^saldejums tio ar rozinem$/, 'saldejums tio plombira ar rozinem'],
    [/^plombira saldejums tio ar vanilas garsu$/, 'saldejums tio vanilas'],
    [/^saldejums tio (?:plombirs|vanilas plombira)$/, 'saldejums tio vanilas'],
    [/^saldejums pols klas sokolade glaz$/, 'saldejums pols klasiskais sokolade glazura'],
    [/^saldejums twister green pineapple$/, 'saldejums twister ananasu'],
    [/^(?:viskijs|stiprs alkoholiskais dzeriens) jack daniels (?:tennessee )?(apple|honey)\b/, 'viskijs jack daniels $1'],
    [/^viskijs jameson irish (?=\d)/, 'viskijs jameson '],
    [/^viskijs bushmills original (?=\d)/, 'viskijs bushmills '],
    [/^majoneze street food spilva$/, 'majoneze spilva street food provansas'],
    [/\bdan sukker\b/g, 'dansukker'],
    [/^cukurs dansukker jelgava$/, 'cukurs dansukker jelgavas'],
    [/\bgrieku jog\b/g, 'grieku jogurts'],
  ];

  // Fat or juice content that only some shops put in the name ("Sviests Cesvaine 82% 180g").
  private readonly percentage = /(?<!\S)(\d+(?:\.\d+)?)%(?:\s+tauku)?(?=\s|$)/g;
  // A product number that only some shops give ("Spaghetti Nr.15"); egg housing codes stay in the name.
  private readonly productNumber = /\bnr (\d+)\b/g;
  private readonly greekYogurtIngredients = new Map([
    ['auz', 'auzam'], ['auzu', 'auzam'],
    ['abol', 'aboliem'], ['abolu', 'aboliem'],
    ['kanel', 'kaneli'], ['kanela', 'kaneli'],
    ['zemen', 'zemenem'], ['zemenu', 'zemenem'],
  ]);

  // These listings omit the brand or variant shown on the verified pack.
  private readonly verifiedListingNames = new Map([
    ['1:948041', { listed: 'seklu tostermaize bagatiga', canonical: 'tostermaize fazer seklu bagatiga' }],
    ['1:926952', { listed: 'maize garda mella ar saulespuku seklam', canonical: 'maize fazer garda mella ar saulespuku seklam' }],
    ['2:olas-oluksne-a-lm-10-gab', { listed: 'olas oluksne a lm', canonical: 'olas oluksne kuti detas a lm nr 2' }],
    ['2:makaroni-dobele-fusilli-500-g', { listed: 'makaroni dobele fusilli', canonical: 'makaroni dobele nr 133 fusilli' }],
    ['2:makaroni-dobele-cornetti-rigati-500-g', { listed: 'makaroni dobele cornetti rigati', canonical: 'makaroni dobele nr 150 cornetti rigati' }],
    ['2:makaroni-dobele-penne-rigate-500-g', { listed: 'makaroni dobele penne rigate', canonical: 'makaroni dobele nr 122 penne rigate' }],
  ]);

  private readonly produceKinds = new Set([
    'aboli', 'ananasi', 'apelsini', 'arbuzi', 'avenes', 'avokado', 'baklazani', 'banani',
    'bietes', 'brokoli', 'bumbieri', 'burkani', 'citroni', 'cukini', 'dateles', 'dzervenes',
    'feihoja', 'fizali', 'granadilla', 'granataboli', 'greipfruti', 'gurki', 'hurma', 'kabaci',
    'kaposti', 'karambola', 'kartupeli', 'kazenes', 'kirbis', 'kirbji', 'kivano', 'kivi',
    'kokosrieksts', 'kumkvati', 'laimi', 'mandarini', 'mango', 'mellenes', 'melones',
    'nektarini', 'paprika', 'pasiflora',
    'persiki', 'pitaija', 'plumes', 'pomelo', 'puravi', 'redisi', 'rutki', 'selerijas',
    'sipoli', 'tomati', 'vinogas', 'zemenes', 'ziedkaposti',
  ]);

  private readonly produceDescriptors = new Set([
    'balti', 'bezkauliniem', 'bezseklam', 'bio', 'black', 'cara', 'cavendish', 'celebration',
    'champion', 'chief', 'clementines', 'clemenules', 'conference', 'crisp', 'delicious', 'dew',
    'dzelteni', 'eureka', 'faseti', 'gaisi', 'gala', 'galia', 'garie', 'globe', 'golden',
    'granny', 'hass', 'honey', 'isie', 'jaunie', 'jonaprince', 'kantalupe', 'kanzi', 'kaste',
    'kekaros', 'kirsu', 'krasainie', 'lielogu', 'lucas', 'mayer', 'mazgati', 'medjool', 'midi',
    'migo', 'mini', 'mix', 'navel', 'navelina', 'nemazgati', 'nenogatavinats', 'nogatavinats',
    'oranzi', 'owari', 'persimon', 'piel', 'plakana', 'pleve', 'plumju', 'red', 'riekstu',
    'royal', 'salda', 'saldie', 'sapo', 'sarkani', 'smith', 'snowball', 'spainiti', 'stars',
    'sugar', 'sulai', 'sweet', 'sweetie', 'tumsi', 'violeti', 'zali',
  ]);

  private readonly produceOrigins = /\b(?:latvija|igaunija|lietuva|spanija|niderlande|polija|italija|moldova|francija|belgija|turcija|maroka|ekvadora|kolumbija|peru)s?\b/g;
  private readonly produceGrade = /\b([12])\s+(?:sk(?:ira)?|kl(?:ase)?)\b/g;
  private readonly produceSizeLabel = /\b(?:liel(?:ie|as|i|s)|videj(?:ie|as|i|s))\b/g;
  private readonly produceDimension = /(?<![\p{L}\d.])(\d+(?:\.\d+)?)\s*(?:[-–—]\s*(\d+(?:\.\d+)?)\s*|(\+)\s*)?(mm|cm)(?![\p{L}\d])/gu;
  // Some loose produce listings give a minimum size like 75+ with the millimetres implied.
  private readonly produceMinimum = /(?<![\p{L}\d.])(\d{2,3})\s*\+(?![\p{L}\d]|\s*(?:mm|cm)\b)/gu;
  private readonly produceSizeCode = /\bc\s*\/?\s*(\d{1,3}(?:\s*[-–—/]\s*\d{1,3}){0,2})(?![\p{L}\d]|\s*[-–—/]\s*\d)/gu;

  private readonly packagingAliases: readonly (readonly [RegExp, string])[] = [
    [/\b(?:stikla pud(?:ele)?|stikls)\b/g, 'glass'],
    [/\b(?:met(?:ala)? karba|bundza)\b/g, 'tin'],
    [/\b(?:vak|vakuuma)\b/g, 'vacuum'],
    [/\bpleve\b/g, 'film'],
    [/\bpudele\b/g, 'bottle'],
  ];

  private readonly descriptiveWords = new Set([
    'ar', 'bez', 'balta', 'baltais', 'bio', 'bruns', 'cukurs', 'dabigs', 'dzeriens', 'eko',
    'gazets', 'glazite', 'grauzdets', 'kafija', 'kafijas', 'kapsulas', 'karamele', 'karamelu',
    'kefirs', 'klases', 'klasisks', 'konuss', 'krejums', 'liels', 'makaroni', 'malta', 'mazs',
    'olas', 'originals', 'pasterizets', 'piena', 'piens', 'pilnpiens', 'plombira', 'plombirs',
    'pupinas', 'risi', 'saldais', 'saldejuma', 'saldejums', 'siers', 'sokolade', 'sorbets',
    'sula', 'sviests', 'tumsa', 'uht', 'vafelu', 'vanilas', 'viskijs',
  ]);

  private readonly alcoholStrength = /(?<!\S)(\d+(?:\.\d+)?)%(?!\s+(?:agave[sn]?|malt|iesala)\b)(?=\s|$)/g;

  private readonly drinkTypes: readonly (readonly [RegExp, string])[] = [
    [/\b(?:alk )?kokt(?:eil(?:is|i)?)?\b|\bcocktails?\b/g, 'cocktail'],
    [/\b(?:visk(?:ijs|iji)?|whisk(?:e)?ys?)\b/g, 'whisky'],
    [/\b(?:degv(?:in(?:s|i))?|vodka)\b/g, 'vodka'],
    [/\b(?:dzin[si]|gin)\b/g, 'gin'],
    [/\b(?:rum[si]|rum)\b/g, 'rum'],
    [/\b(?:tekil[ae]|tequila)\b/g, 'tequila'],
    [/\b(?:brendij[si]|brandy)\b/g, 'brandy'],
    [/\b(?:konjak[si]|cognac)\b/g, 'cognac'],
    [/\b(?:likier(?:is|i)|liqueur)\b/g, 'liqueur'],
    [/\b(?:vermut[si]|vermouth)\b/g, 'vermouth'],
    [/\b(?:aperitiv[si]|aperitif)\b/g, 'aperitif'],
    [/\b(?:sampanietis|champagne)\b/g, 'champagne'],
    [/\b(?:dzirkst(?:osais)? vins|dzirkstvins|sparkling wine)\b/g, 'sparkling wine'],
    [/\b(?:baltais vins|baltvins|white wine)\b/g, 'white wine'],
    [/\b(?:sarkanais vins|sarkanvins|red wine)\b/g, 'red wine'],
    [/\b(?:roza vins|sartvins|rose wine)\b/g, 'rose wine'],
    [/\b(?:sidrs|cider)\b/g, 'cider'],
    [/\b(?:alus|beer)\b/g, 'beer'],
  ];

  private readonly alcoholPackaging: readonly (readonly [RegExp, string])[] = [
    [/\b(?:skard(?:a|ene)|can)\b/g, 'tin'],
    [/\b(?:stikla pud(?:ele)?|stikls|pud(?:ele)?)\b/g, 'glass'],
    [/\bpet\b/g, 'pet'],
  ];

  private readonly alcoholNameAliases: readonly (readonly [RegExp, string])[] = [
    [/\b(?:(?:stiprs|stiprais) )?alk(?:oholiskais)? (?:dz|dzer|dzeriens)\b/g, ' '],
    // "Alus dz." (alus dzēriens): the drink type is already read.
    [/\bdz(?:er(?:iens|ieni)?)?\b/g, ' '],
    // Every Jack Daniel's is a Tennessee whiskey, so only some shops say so.
    [/(?<=\bjack daniels\b.*)\btennessee\b/g, ' '],
    [/\bsuven(?:irs|iri)\b/g, ' '],
    [/\bd o c g\b/g, 'docg'],
    [/\bd o c\b/g, 'doc'],
    [/\b(\d+) (?:y o|years? old|gadi|gadus)\b/g, '$1 yo'],
    [/^jack daniels (?:black(?: label)?(?: tennessee)?|tennessee|(?:old )?(?:no|nr) 7(?: brand)?(?: tennessee)?)$/, 'jack daniels'],
    [/\bjack daniels (?:tennessee|ten) (apple|honey|fire)\b/g, 'jack daniels $1'],
    [/^jack daniels (?:ar kolu|ar coca cola|cola)\b/, 'jack daniels coca cola'],
    [/\bbacardi caribean spiced\b/g, 'bacardi caribbean spiced'],
    [/^bacardi superior blanco$/, 'bacardi carta blanca'],
    [/^jameson irish$/, 'jameson'],
    [/^proper (?:no )?(?:12|twelve)(?: irish)?$/, 'proper twelve'],
    [/^glenfiddich (?:solera (?:reserva|reserve) 15 yo|15 yo solera(?: (?:reserva|reserve))?)$/, 'glenfiddich 15 yo'],
    [/^monkey shoulder blended malt$/, 'monkey shoulder'],
    [/^monkey shoulder smoke monkey$/, 'monkey shoulder smokey monkey'],
    [/^saaremaa yuz$/, 'saaremaa yuzu'],
  ];

  private readonly alcoholDescriptiveWords = new Set([
    'aged', 'alkoholisks', 'balts', 'baltais', 'bezalkoholisks', 'blended', 'dark', 'dry',
    'extra', 'gaiss', 'gaisais', 'izturets', 'malt', 'original', 'originalais', 'premium', 'red',
    'sauss', 'salds', 'saldais', 'single', 'standard', 'sweet', 'tumss', 'tumsais', 'white',
    'wine', 'vins',
  ]);

  supportsShop(id: number): boolean {
    return isShopOfType(id, 'grocery') || isShopOfType(id, 'spirit');
  }

  group(
    products: readonly ProductDto[],
    visible: readonly ProductDto[] = products,
  ): ProductResultGroup[] {
    const candidates = new Map<string, ProductMatchCandidate[]>();
    for (const product of products) {
      const candidate = this.identify(product);
      if (candidate) {
        const bucket = candidates.get(candidate.key) ?? [];
        bucket.push(candidate);
        candidates.set(candidate.key, bucket);
      }
    }

    const matches = new Map<ProductDto, ProductMatchCandidate[]>();
    for (const bucket of candidates.values()) {
      this.matchBucket(bucket, matches);
    }
    const similarBuckets = new Map<string, ProductMatchCandidate[]>();
    for (const bucket of candidates.values()) {
      for (const candidate of bucket) {
        if (candidate.similarityKey) {
          const similar = similarBuckets.get(candidate.similarityKey) ?? [];
          similar.push(candidate);
          similarBuckets.set(candidate.similarityKey, similar);
        }
      }
    }
    for (const bucket of similarBuckets.values()) {
      this.matchSimilarNames(bucket, matches);
    }

    const groups: ProductResultGroup[] = [];
    const visibleMatches = new Map<ProductMatchCandidate[], ProductResultGroup>();
    for (const product of visible) {
      const match = matches.get(product);
      const group = match && visibleMatches.get(match);
      if (group) {
        group.offers.push(product);
      } else {
        const newGroup: ProductResultGroup = { offers: [product], kind: match?.[0].kind ?? 'product' };
        groups.push(newGroup);
        if (match) {
          visibleMatches.set(match, newGroup);
        }
      }
    }
    return groups;
  }

  private identify(product: ProductDto): ProductMatchCandidate | null {
    if (!this.supportsShop(product.id) || typeof product.name !== 'string') {
      return null;
    }

    const title = product.name
      // Apostrophes come in many forms ("Daniel's", "Daniel’s", "Daniel´s", "Daniel‘s").
      // Drop them before NFKD, which would turn the acute accent ´ into a space.
      .replace(/(?<=\p{L})['’ʼ`´‘′](?=\p{L})/gu, '')
      .normalize('NFKD')
      .toLowerCase()
      .replace(/\p{M}/gu, '')
      // An egg housing code can appear directly before the carton count.
      .replace(/\b(?:nr|no)\.?\s*([0-3]),(?=\s*\d+\s*(?:gab|gb)\b)/g, 'nr $1 ')
      .replace(/(?<=\d),(?=\d)/g, '.');
    const packs = Array.from(title.matchAll(this.pack));
    if (packs.length > 2) {
      return null;
    }
    const pack = packs[0] && this.readPack(packs[0]);
    if (packs.length && !pack) {
      return null;
    }

    const unpackedTitle = title.replace(this.pack, ' ');
    let name = this.normalizeNameWords(unpackedTitle);
    if (isShopOfType(product.id, 'spirit')) {
      return packs.length === 1 && pack?.unit === 'ml'
        ? this.identifyAlcohol(product, name, pack)
        : null;
    }
    if (pack?.unit === 'pieces' && /\bolas\b/.test(name)) {
      name = name.replace(/\ba (?:ml|m l|l m)\b/g, 'a lm').replace(/\bno (?=[0-3]\b)/g, 'nr ');
    }
    const verified = this.verifiedListingNames.get(`${product.id}:${product.productCode}`);
    if (verified?.listed === name) {
      name = verified.canonical;
    }
    for (const [pattern, replacement] of this.nameAliases) {
      name = name.replace(pattern, replacement);
    }
    if (/\bgrieku\b/.test(name) && /\bjogurts\b/.test(name)) {
      name = this.normalizeGreekYogurt(name);
    }

    const additional = packs.length === 2 && pack
      ? this.readAdditionalMeasure(title, name, pack, packs)
      : undefined;
    if (packs.length === 2 && !additional) {
      return null;
    }
    if (packs.length < 2) {
      const produce = this.identifyProduce(product, unpackedTitle, pack);
      if (produce) {
        return produce;
      }
    }
    if (!pack) {
      return null;
    }

    const packaging = new Set<string>();
    if (pack.unit === 'ml' && /\bdzeriens\b/.test(name)) {
      name = name
        .replace(/\s+d$/, '')
        .replace(/\b(?:sk|skd|skard(?:a|ene)?)\b/g, () => {
          packaging.add('tin');
          return ' ';
        })
        .replace(/\bpet\b/g, () => {
          packaging.add('pet');
          return ' ';
        });
    }
    for (const [pattern, value] of this.packagingAliases) {
      name = name.replace(pattern, () => {
        packaging.add(value);
        return ' ';
      });
    }
    if (packaging.size > 1) {
      return null;
    }

    const percentages = Array.from(name.matchAll(this.percentage));
    const percentage = percentages.length === 1 ? percentages[0][1] : undefined;
    if (percentage !== undefined) {
      name = name.replace(this.percentage, ' ');
    }
    const numbers = /\bolas\b/.test(name) ? [] : Array.from(name.matchAll(this.productNumber));
    const productNumber = numbers.length === 1 ? numbers[0][1] : undefined;
    if (productNumber !== undefined) {
      name = name.replace(this.productNumber, ' ');
    }

    const nameWords: string[] = name.match(/\p{L}+/gu) ?? [];
    const hasSpecificName = nameWords.some((word) => word.length > 2 && !this.descriptiveWords.has(word))
      || (nameWords.includes('piens') && nameWords.includes('baltais'));
    if (nameWords.length < 2 || !hasSpecificName) {
      return null;
    }
    const tokens = this.nameTokens(name);
    return {
      product,
      key: JSON.stringify(['product', tokens, additional?.pack ?? pack]),
      kind: 'product',
      tokens,
      similarityKey: JSON.stringify(['product', additional?.pack ?? pack]),
      variant: {
        packaging: packaging.values().next().value,
        volume: additional?.volume,
        drainedWeight: additional?.drainedWeight,
        percentage,
        productNumber,
      },
    };
  }

  private identifyAlcohol(product: ProductDto, name: string, pack: ProductPack): ProductMatchCandidate | null {
    const strengths = new Set(Array.from(name.matchAll(this.alcoholStrength), ([, strength]) => Number(strength)));
    const [strength] = strengths;
    if (strengths.size !== 1 || strength <= 0 || strength >= 100) {
      return null;
    }
    name = name.replace(this.alcoholStrength, ' ');

    const types = new Set<string>();
    for (const [pattern, type] of this.drinkTypes) {
      name = name.replace(pattern, () => {
        types.add(type);
        return ' ';
      });
    }
    const packages = new Set<string>();
    for (const [pattern, format] of this.alcoholPackaging) {
      name = name.replace(pattern, () => {
        packages.add(format);
        return ' ';
      });
    }
    if (types.size > 1 || packages.size > 1) {
      return null;
    }

    name = name.trim().replace(/\s+/g, ' ');
    for (const [pattern, replacement] of this.alcoholNameAliases) {
      name = name.replace(pattern, replacement).trim();
    }
    const words = name.match(/\p{L}+/gu) ?? [];
    if (!words.some(word => word.length > 2 && !this.descriptiveWords.has(word) && !this.alcoholDescriptiveWords.has(word))) {
      return null;
    }

    const tokens = this.nameTokens(name);
    return {
      product,
      key: JSON.stringify(['alcohol', tokens, pack, strength]),
      kind: 'alcohol',
      tokens,
      similarityKey: JSON.stringify(['alcohol', pack]),
      strength,
      variant: { drinkType: types.values().next().value, packaging: packages.values().next().value },
    };
  }

  private nameTokens(name: string): string[] {
    // Keep qualifiers attached to their ingredients when sorting name tokens.
    const tokens = name.trim()
      .replace(/\b(ar|bez)\s+(\p{L}+)/gu, '$1_$2')
      .split(/\s+/)
      .filter(Boolean);
    return [...new Set(tokens)].sort();
  }

  private normalizeNameWords(title: string): string {
    const words = title.match(/\p{L}+|\d+(?:\.\d+)?(?:\s*%)?/gu) ?? [];
    return words
      .map((word) => word.endsWith('%') ? `${Number(word.slice(0, -1))}%` : word)
      .join(' ');
  }

  private normalizeGreekYogurt(name: string): string {
    const hasExclusions = /\bbez\b/.test(name);
    return name.split(/\s+/)
      .filter((word) => hasExclusions || (word !== 'ar' && word !== 'un'))
      .map((word) => this.greekYogurtIngredients.get(word) ?? word)
      .join(' ');
  }

  private readPack(match: RegExpMatchArray): ProductPack | undefined {
    const [, countText, amountText, unitText] = match;
    const unit = this.units.get(unitText);
    if (!unit) {
      return undefined;
    }
    const count = countText === undefined ? 1 : Number(countText);
    const amount = Math.round(Number(amountText) * unit.factor * 1000);
    if (!Number.isSafeInteger(count) || count < 1 || !Number.isSafeInteger(amount) || amount < 1) {
      return undefined;
    }
    return { unit: unit.base, count, amount };
  }

  private readAdditionalMeasure(
    title: string,
    name: string,
    first: ProductPack,
    packs: RegExpMatchArray[],
  ): ProductPackDetails | undefined {
    const [firstMatch, secondMatch] = packs;
    const second = this.readPack(secondMatch);
    if (!second || first.count !== 1 || second.count !== 1) {
      return undefined;
    }
    const separator = title.slice((firstMatch.index ?? 0) + firstMatch[0].length, secondMatch.index).trim();
    // Ice cream listings often give net weight and volume for the same pack.
    if (/\b(?:saldejums|saldejuma|sorbets)\b/.test(name) && ['', '/', ',', '('].includes(separator)) {
      const mass = first.unit === 'g' ? first : second;
      const volume = first.unit === 'ml' ? first : second;
      if (mass.unit === 'g' && volume.unit === 'ml') {
        return { pack: mass, volume: volume.amount };
      }
    }

    const preservedVegetable = /\b(?:gurki|gurkisi|tomati|kaposti|bietes|olivas|pupinas)\b/.test(name)
      && /\b(?:marineti|marinetas|skabeti|saliti|konserveti)\b/.test(name);
    if (preservedVegetable && separator === '/' && first.unit === 'g' && second.unit === 'g'
      && second.amount < first.amount) {
      return { pack: first, drainedWeight: second.amount };
    }
    return undefined;
  }

  private identifyProduce(product: ProductDto, title: string, pack?: ProductPack): ProductMatchCandidate | null {
    const unitPrice = typeof product.pricePerUnit === 'string' ? product.pricePerUnit.trim() : '';
    const loose = !pack && /\bkg\b/.test(title) && (!unitPrice || /\/\s*kg\s*$/i.test(unitPrice));
    const each = !pack && /\b(?:gab|gb)\b/.test(title) && (!unitPrice || /\/\s*(?:gab|gb)\.?\s*$/i.test(unitPrice));
    if ((loose && each) || (!loose && !each && pack?.unit !== 'g' && pack?.unit !== 'pieces')) {
      return null;
    }

    const measures = Array.from(title.matchAll(this.produceDimension));
    const minimums = Array.from(title.matchAll(this.produceMinimum));
    if (measures.length + minimums.length > 1) {
      return null;
    }
    const sizeRange = this.readProduceSize(measures[0], minimums[0]);
    if (sizeRange && (!Number.isFinite(sizeRange.minimum) || sizeRange.minimum <= 0
      || (sizeRange.maximum !== null && (!Number.isFinite(sizeRange.maximum) || sizeRange.maximum < sizeRange.minimum)))) {
      return null;
    }
    const sizeCodes = new Set(Array.from(title.matchAll(this.produceSizeCode), ([, code]) => code.replace(/\s+/g, '').replace(/[/–—]/g, '-')));
    const wordsWithoutSizes = title
      .replace(this.produceDimension, ' ')
      .replace(this.produceMinimum, ' ')
      .replace(this.produceSizeCode, ' ');
    const name = this.normalizeNameWords(wordsWithoutSizes).replace(/\b(?:tomatu|tomats)\b/g, 'tomati');
    const origins = new Set(Array.from(name.matchAll(this.produceOrigins), ([origin]) => origin.replace(/s$/, '')));
    const grades = new Set(Array.from(name.matchAll(this.produceGrade), ([, grade]) => grade));
    const sizeLabels = new Set(Array.from(name.matchAll(this.produceSizeLabel), ([label]) => label.startsWith('liel') ? 'large' : 'medium'));
    if (origins.size > 1 || grades.size > 1 || sizeCodes.size > 1 || sizeLabels.size > 1) {
      return null;
    }

    const produceName = /\btomati\b/.test(name) ? name.replace(/\bplumes\b/g, 'plumju') : name;
    const words = produceName
      .replace(this.produceOrigins, ' ')
      .replace(this.produceGrade, ' ')
      .replace(this.produceSizeLabel, ' ')
      .replace(/\bgurkis\b/g, 'gurki')
      .replace(/\blaims\b/g, 'laimi')
      .replace(/\bmelone\b/g, 'melones')
      .replace(/\bananass\b/g, 'ananasi')
      .replace(/\bfizalis\b/g, 'fizali')
      .replace(/\bkumkvats\b/g, 'kumkvati')
      .replace(/\bvinog\b/g, 'vinogas')
      .replace(/\b(?:mazie|mazas|mazs)\b/g, 'mini')
      .replace(/\b(?:asorti|maisijums)\b/g, 'mix')
      .replace(/\b(?:eco|eko|biologiski|biologiskie)\b/g, 'bio')
      .replace(/\bcherry\b/g, 'kirsu')
      .replace(/\b(sarkan|dzelten|zal|oranz|violet|tums|gais|balt)(?:ais|ie|a|as)\b/g, '$1i')
      .replace(/\bsark\b/g, 'sarkani')
      .replace(/\bnogatavinati\b/g, 'nogatavinats')
      .replace(/\b(?:b k|bez kauliniem)\b/g, 'bezkauliniem')
      .replace(/\bbez seklam\b/g, 'bezseklam')
      .replace(/\bkivi gold\b/g, 'kivi dzelteni')
      .replace(/\baboli golden delicious\b/g, 'aboli golden')
      .replace(/\baboli red prince\b/g, 'aboli red jonaprince')
      .replace(/\bmelones canta loupe\b/g, 'melones kantalupe')
      .replace(/\bmelones piel de sapo\b/g, 'melones piel sapo')
      .replace(/\bvinogas red globe sarkani\b/g, 'vinogas red globe')
      .replace(/\b(?:rimi|well done|extra line|kg|gab|gb|sveram(?:i|ie)|sver|kalibrs)\b/g, ' ')
      .trim()
      .split(/\s+/);
    if (words.filter(word => this.produceKinds.has(word)).length !== 1
      || words.some(word => !this.produceKinds.has(word) && !this.produceDescriptors.has(word))) {
      return null;
    }

    const basis = loose ? 'perKg' : each ? 'perPiece' : pack;
    return {
      product,
      key: JSON.stringify(['produce', words.sort(), basis]),
      kind: 'produce',
      sizeRange,
      variant: {
        origin: origins.values().next().value,
        grade: grades.values().next().value,
        sizeLabel: sizeLabels.values().next().value,
        sizeCode: sizeCodes.values().next().value,
      },
    };
  }

  private readProduceSize(measure?: RegExpMatchArray, minimum?: RegExpMatchArray): ProduceSizeRange | undefined {
    if (measure) {
      const [, lower, upper, openEnded, unit] = measure;
      const factor = unit === 'cm' ? 10 : 1;
      return {
        minimum: Number(lower) * factor,
        maximum: openEnded ? null : Number(upper ?? lower) * factor,
      };
    }
    return minimum ? { minimum: Number(minimum[1]), maximum: null } : undefined;
  }

  private matchBucket(
    bucket: ProductMatchCandidate[],
    matches: Map<ProductDto, ProductMatchCandidate[]>,
  ): void {
    if (bucket.length < 2) {
      return;
    }

    const byVariant = new Map<string, ProductMatchCandidate[]>();
    const knownDetails = new Map<string, string | number>();
    let detailsAgree = true;
    let minimumSize = 0;
    let maximumSize = Infinity;
    for (const candidate of bucket) {
      if (candidate.sizeRange) {
        minimumSize = Math.max(minimumSize, candidate.sizeRange.minimum);
        maximumSize = Math.min(maximumSize, candidate.sizeRange.maximum ?? Infinity);
      }
      const details = Object.entries(candidate.variant).filter(([, value]) => value !== undefined);
      if (details.length === 0 && !candidate.sizeRange) {
        continue;
      }
      for (const [attribute, value] of details) {
        const previous = knownDetails.get(attribute);
        if (previous !== undefined && previous !== value) {
          detailsAgree = false;
        }
        knownDetails.set(attribute, value);
      }
      const key = JSON.stringify([details, candidate.sizeRange]);
      const sameVariant = byVariant.get(key) ?? [];
      sameVariant.push(candidate);
      byVariant.set(key, sameVariant);
    }

    // Missing details can match only when every shop has one candidate and the
    // details that are present agree.
    if (detailsAgree && minimumSize <= maximumSize && this.linkOffers(bucket, matches)) {
      return;
    }
    for (const sameVariant of byVariant.values()) {
      this.linkOffers(sameVariant, matches);
    }
  }

  private linkOffers(
    offers: ProductMatchCandidate[],
    matches: Map<ProductDto, ProductMatchCandidate[]>,
  ): boolean {
    if (offers.length < 2 || new Set(offers.map(({ product }) => product.id)).size !== offers.length) {
      return false;
    }
    for (const { product } of offers) {
      matches.set(product, offers);
    }
    return true;
  }

  /**
   * Second pass over listings with the same pack whose names differ only by
   * abbreviations or word endings ("Raudzēts piena prod." / "produkts",
   * "Valmiermuižas" / "Valmiermuiža"), or for alcohol by a rounded strength
   * (10.5% / 11%). An offer is linked only when it has exactly one such
   * counterpart in the other shop and that counterpart has only it, so an
   * unclear listing stays on its own.
   */
  private matchSimilarNames(
    bucket: ProductMatchCandidate[],
    matches: Map<ProductDto, ProductMatchCandidate[]>,
  ): void {
    if (bucket.length < 2) {
      return;
    }
    const similar = new Map(bucket.map((candidate) => [
      candidate,
      bucket.filter((other) => other.product.id !== candidate.product.id && this.isSimilar(candidate, other)),
    ]));
    const inShop = (candidate: ProductMatchCandidate, shop: number) =>
      similar.get(candidate)!.filter((other) => other.product.id === shop);
    const unmatched = () => bucket.filter((candidate) => !matches.has(candidate.product));

    // New groups among offers the first pass left on their own.
    const linked = new Map<ProductMatchCandidate, ProductMatchCandidate[]>();
    for (const candidate of unmatched()) {
      for (const other of similar.get(candidate)!) {
        const onlyEachOther = !matches.has(other.product)
          && inShop(candidate, other.product.id).length === 1
          && inShop(other, candidate.product.id).length === 1;
        if (onlyEachOther) {
          const group = [...new Set([
            ...(linked.get(candidate) ?? [candidate]),
            ...(linked.get(other) ?? [other]),
          ])];
          for (const member of group) {
            linked.set(member, group);
          }
        }
      }
    }
    for (const group of new Set(linked.values())) {
      const allSimilar = group.every((a) => group.every((b) => a === b || similar.get(a)!.includes(b)));
      if (allSimilar) {
        this.linkOffers(group, matches);
      }
    }

    // An offer that only one existing group fits joins it (a third shop with a rounded strength).
    for (const candidate of unmatched()) {
      const fits = similar.get(candidate)!;
      const group = fits.length ? matches.get(fits[0].product) : undefined;
      const joins = !!group
        && fits.every((other) => group.includes(other))
        && group.every((member) => fits.includes(member))
        && !unmatched().some((rival) => rival !== candidate
          && rival.product.id === candidate.product.id
          && group.some((member) => similar.get(rival)!.includes(member)));
      if (group && joins) {
        group.push(candidate);
        matches.set(candidate.product, group);
      }
    }
  }

  private isSimilar(a: ProductMatchCandidate, b: ProductMatchCandidate): boolean {
    if (a.kind !== b.kind || !a.tokens || !b.tokens) {
      return false;
    }
    if (a.strength !== undefined || b.strength !== undefined) {
      if (a.strength === undefined || b.strength === undefined) {
        return false;
      }
      // Shops round wine to the half percent and beer to a few tenths.
      const tolerance = Math.min(a.strength, b.strength) >= 8 ? 0.5 : 0.3;
      if (Math.abs(a.strength - b.strength) > tolerance + 1e-9) {
        return false;
      }
    }
    const variant = b.variant as Record<string, unknown>;
    for (const [attribute, value] of Object.entries(a.variant)) {
      if (value !== undefined && variant[attribute] !== undefined && variant[attribute] !== value) {
        return false;
      }
    }
    return this.sameNameWords(a.tokens, b.tokens);
  }

  /**
   * True when every word pairs up with one word of the other name, either
   * equal or one starting with the other ("prod" / "produkts"). Numbers and
   * words under three letters must be equal, and at least one brand-like
   * word must be spelled the same in both.
   */
  private sameNameWords(a: readonly string[], b: readonly string[]): boolean {
    if (a.length !== b.length) {
      return false;
    }
    const sharesSpecificWord = a.some((word) => b.includes(word) && word.length > 2
      && !this.descriptiveWords.has(word) && !this.alcoholDescriptiveWords.has(word) && !/\d/.test(word));
    if (!sharesSpecificWord) {
      return false;
    }
    const pairs = (x: string, y: string) => {
      if (x === y) {
        return true;
      }
      const [qualifierX, wordX] = x.includes('_') ? x.split('_') : ['', x];
      const [qualifierY, wordY] = y.includes('_') ? y.split('_') : ['', y];
      const [shorter, longer] = wordX.length <= wordY.length ? [wordX, wordY] : [wordY, wordX];
      return qualifierX === qualifierY && shorter.length >= 3 && !/\d/.test(longer) && longer.startsWith(shorter);
    };
    // Pair the words one to one (a small bipartite matching).
    const partnerOf = new Map<number, number>();
    const assign = (i: number, seen: Set<number>): boolean => {
      for (let j = 0; j < b.length; j++) {
        if (!seen.has(j) && pairs(a[i], b[j])) {
          seen.add(j);
          const previous = partnerOf.get(j);
          if (previous === undefined || assign(previous, seen)) {
            partnerOf.set(j, i);
            return true;
          }
        }
      }
      return false;
    };
    return a.every((_, i) => assign(i, new Set()));
  }
}
