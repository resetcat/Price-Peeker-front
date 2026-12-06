import { Injectable } from '@angular/core';
import { isShopOfType } from '../config/shops.config';
import {
  ProductMatchCandidate,
  ProductPack,
  ProductPackDetails,
  ProductResultGroup,
  ProductSizeRange,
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
    [/\boatly barista edition\b/g, 'oatly barista'],
    [/\b(?:irish dublin dairy|dublin dairy irish)\b/g, 'dublin dairy'],
    [/^(?:augu tauku pasta optima cardio|margarins optima cardio)\b/, 'margarins optima cardio'],
    [/\b(?:svaigais siers mozzarella mini smiltene|siers mozzarella mini smiltene)\b/g, 'siers mozzarella mini smiltene'],
    [/\bskyr islandes\b/g, 'skyr'],
    [/\b(surimi nujinas vici snow crab) dzesetas\b/g, '$1'],
    [/\bsiers latgale cedaras\b/g, 'siers latgale cedars'],
    [/\b(?:liellopu|liellopa) aknu pastete\b/g, 'liellopa aknu pastete'],
    [/^vistas pastete lido$/, 'vistas aknu pastete lido'],
    [/\b(cezara|majonezes) marin\b/g, '$1 marinade'],
    [/\b(cala gala lido) maigaja majonezes marinade\b/g, '$1 majonezes marinade'],
    [/^makaroni dobele durum fusilli triskrasu$/, 'makaroni dobele fusilli triskrasu'],
    [/^sausais maisijums dobele (atra kuka|pica)$/, 'miltu maisijums dobele $1'],
    [/^tostermaize druvas sagriezta$/, 'tostermaize druva'],
    [/\b(?:pellia|pellija) a gusto\b/g, 'pellija'],
    [/\bvaldo (basmati|brunie) karba\b/g, 'valdo $1'],
    [/\bvaldo (klasiskie|ekstra) faseti\b/g, 'valdo $1'],
    [/\bindijas basmati risi tilda\b/g, 'risi tilda basmati'],
    [/\bgarsviela piedeva (?=santa maria\b)/g, 'piedeva '],
    [/\bgarsvielu maisijums twins (?=hmeli suneli\b)/g, 'garsviela twins '],
    [/^sausais raugs rigas$/, 'sausais maizes raugs rigas'],
    [/^sausais maizes raugs rigas raugs$/, 'sausais maizes raugs rigas'],
    [/\bpartikas zelatins twins\b/g, 'zelatins twins'],
    [/\btomatu kecups spilva\b/g, 'kecups spilva'],
    [/\btomatu merce italu gaume dimdini\b/g, 'tomatu merce dimdini italu'],
    [/^marrutki spilva klasiskie$/, 'marrutki spilva'],
    [/^sinepes spilva klasiskas$/, 'sinepes spilva'],
    [/^majoneze sveiks rosola vegetara\b/, 'majoneze sveiks rosola'],
    [/^silku filejas(?: gabalini marinade)? kaija majas gaume$/, 'silku fileja kaija majas gaume'],
    [/^cala fileja rigas miesnieks vidusj gaume$/, 'cala filejas steiks vidusjuras gaume rigas miesnieks'],
    [/^cala fileja rigas miesnieks cezara marinade$/, 'cala filejas steiks cezara marinade rigas miesnieks'],
    [/^desa doktora rigas miesnieks skeles$/, 'desa doktora klasiska rigas miesnieks skeles'],
    [/^pankukas majas ar sieru$/, 'pankukas majas ar siera pildijumu'],
    [/^miltu mais(?:ijums)? city taste trad majas pank$/, 'miltu maisijums city taste majas pankukam'],
    [/^miltu maisijums dobele sokolades mafini$/, 'sokolades mafini dobele'],
    [/^miltu maisijums dobele majas kekss$/, 'kekss dobele majas'],
    [/^(?:atri pagatavojamas )?nudeles (?:santa maria paneng curry|paneng curry santa maria)$/, 'nudeles santa maria paneng curry'],
    [/^(?:nudeles|makaroni) knorr ar siera merci$/, 'makaroni knorr ar siera merci'],
    [/\bpaulig classic in cup\b/g, 'paulig classic'],
    [/\blofbergs medium (?:in cup|roast)\b/g, 'lofbergs medium'],
    [/\bloyd avenu un zemenu\b/g, 'loyd avenu zemenu'],
    [/^melna teja mabroc 1001 nights$/, 'teja mabroc 1001 nights'],
    [/^teja loyd warming ar citrona garsu$/, 'zalu teja loyd warming ar citronu'],
    [/^popkorns pophouse kar sokolades garsu$/, 'popkorns pophouse karamelu ar sokoladi'],
    [/^(?:nudeles santa maria risu|makaroni santa maria risu nudeles)$/, 'santa maria risu nudeles'],
    [/\btortilla\b/g, 'tortilja'],
    [/\bsanta maria terijaki\b/g, 'santa maria teriyaki'],
    [/^kokosriekstu piens fudo$/, 'kokosriekstu produkts fudo'],
    [/^zefirs laima maigums ar vanilas garsu$/, 'zefirs sokolade ar vanilas garsu maigums laima'],
    [/^pilngraudu cepumi selga$/, 'cepumi nature selga pilngraudu'],
    [/\bgullon fibre nature\b/g, 'gullon fibra nature'],
    [/\bgullon zero digestive bez cukura\b/g, 'gullon digestive bez cukura'],
    [/^darzenu maisijums bauer easy wok$/, 'saldetu darzenu maisijums easy wok bauer'],
    [/^darzeni hortex maisijums cepsanai$/, 'darzeni cepsanai hortex'],
    [/^darzeni hortex cepsanai austrumu garsaug$/, 'darzeni cepsanai hortex austrumu gaume'],
    [/^darzenu maisijums hortex vip mix$/, 'saldeti darzeni hortex mix vip'],
    [/^pelmeni lido ar cala galu$/, 'pelmeni ar vistas galu lido'],
    [/^maizites kanela latvijas maiznieks$/, 'kanela maizites izcep pats latvijas maiznieks'],
    [/^kalmaru gredzeni nowaco exclusive$/, 'saldeti kalmaru gredzeni nowaco exclusive'],
    [/^zivju pirkstini findus saldeti$/, 'saldeti zivju filejas pirkstini findus'],
    [/^zivju pirkstini (esva|vici) saldeti$/, 'zivju pirkstini $1'],
    [/^zivju filejas pirkstini vici saldeti$/, 'zivju filejas pirkstini vici premium'],
    [/^saldejums ekselence ar balzamu$/, 'saldejums ekselence rigas balzams'],
    [/\b(?:bezalk|bezalkoholisks)\b/g, 'bezalkoholiskais'],
    [/\benergijas dz(?:er)?\b/g, 'energijas dzeriens'],
    [/\bred bull sugar free\b/g, 'red bull sugarfree'],
    [/\bmonster juice (?=(?:bad apple|mango loco)\b)/g, 'monster '],
    [/\b(brite (?:ananasu|avenu)) un (?=(?:mango|piparmetru)\b)/g, '$1 '],
    [/\bsulas dzeriens tymbark\b/g, 'dzeriens tymbark'],
    [/^sula cido vinogu nektars$/, 'nektars cido vinogu'],
    [/^st alk dzeriens\b/, 'stiprs alkoholiskais dzeriens'],
    [/^dzins beefeater dry\b/, 'dzins beefeater'],
    [/\btrisgr putra\b/g, 'trisgraudu putra'],
    [/\bkazas piena mais kabrita\b/g, 'kazas piena maisijums kabrita'],
    [/\bnekt(?= kubus baby\b)/g, 'nektars'],
    [/\btual papirs\b/g, 'tualetes papirs'],
    [/\bkosmetiskas salvet\b/g, 'kosmetiskas salvetes'],
    [/\bvel mikst\b/g, 'velas mikstinatajs'],
    [/\bvelas kapsulas mayeri\b/g, 'velas mazgasanas kapsulas mayeri'],
    [/\bwoolite colors\b/g, 'woolite color'],
    [/^sals trauku mazg masinam tri bio$/, 'trauku mazgajamas masinas sals tri bio'],
    [/^sals finish trauku mazgajamam masinam$/, 'sals trauku mazgasanas masinam finish'],
    [/^trauku mazg masinas tab tri bio$/, 'trauku mazgasanas tabletes tri bio'],
    [/^tr mazg mas kaps somat excellence\b/, 'trauku mazgajamas masinas kapsulas somat excellence'],
    [/^kons gourmet gold liellopu pastete$/, 'kaku konservi gourmet gold pastete liellopa'],
    [/^kaku konservi felix sens\b/, 'kaku bariba felix sensations'],
    [/^kaku konservi felix fant zivju izl$/, 'konserveta kaku bariba felix fantastic zivju izlase'],
    [/^tualetes bloks domestos p 5\b/, 'tualetes atsvaidzinatajs domestos power 5'],
    [/^tualetes bloks bref svr lemon$/, 'tualetes bloks bref power active lemon'],
    [/^apavu dezodorants silver$/, 'apavu atsvaidzinatajs silver'],
    [/^speciala ella aerosols wd 40$/, 'daudzfunkcionala ella wd 40 aerosols'],
    [/\b(?:gaisa atsaidzinatajs|auto gaisa atsvaidzinatajs) wunderbaum\b/g, 'gaisa atsvaidzinatajs wunderbaum'],
    [/^lime super moment ultra gel$/, 'lime super moment gel'],
    [/^super moment superlime$/, 'universala lime super moment'],
    [/\bz birste\b/g, 'zobu birste'],
    [/^zobu birste jordan clean smile miksta$/, 'zobu birste jordan clean smile soft'],
    [/^zobu birste elmex junior 6 12 gadi$/, 'zobu birste elmex berniem 6 12 gadi'],
    [/^zobu pasta elmex junior 6 12 gadi$/, 'zobu pasta elmex junior'],
    [/^zobu diegs oral b essential waxed mint\b/, 'zobu diegs oral b essential mint'],
    [/\bdusas z\b/g, 'dusas zeleja'],
    [/\bnivea cr soft\b/g, 'nivea creme soft'],
    [/^ziepes palmolive chamomile vitamins$/, 'ziepes palmolive chamomile vitamin e'],
    [/\bsampuns elseve\b/g, 'sampuns loreal elseve'],
    [/\bkondicion(?:ieris)? (?:loreal )?elseve\b/g, 'kondicionieris loreal elseve'],
    [/\bbalzams syoss repair matiem\b/g, 'balzams syoss repair'],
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
    ['1:4000628', { listed: 'sviests ar ceptiem sipoliem', canonical: 'sviests ar ceptiem sipoliem cesvaine' }],
    ['1:927406', { listed: 'svaigais siers mozzarella mini', canonical: 'siers mozzarella mini smiltene' }],
  ]);

  private readonly produceKinds = new Set([
    'aboli', 'ananasi', 'apelsini', 'arbuzi', 'avenes', 'avokado', 'baklazani', 'banani',
    'baziliks', 'bietes', 'brokoli', 'bumbieri', 'burkani', 'citroni', 'cukini', 'dateles', 'dilles', 'dzervenes',
    'feihoja', 'fenhelis', 'fizali', 'granadilla', 'granataboli', 'greipfruti', 'gurki', 'hurma', 'kabaci', 'kali',
    'ingvers', 'kaposti', 'karambola', 'kartupeli', 'kazenes', 'kirbis', 'kivano', 'kivi', 'koriandrs',
    'kokosrieksts', 'kumkvati', 'laimi', 'mandarini', 'mango', 'maurloki', 'mellenes', 'melones', 'rukola', 'salvija',
    'nektarini', 'paprika', 'pasiflora', 'petersili',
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
    'oranzi', 'owari', 'piel', 'plakana', 'pleve', 'plumju', 'red', 'riekstu', 'kinas', 'koniskie',
    'muskata', 'podina', 'saknes', 'sviesta', 'taizemes',
    'royal', 'salda', 'saldie', 'sapo', 'sarkani', 'smith', 'snowball', 'spainiti', 'stars',
    'sugar', 'sulai', 'sweet', 'sweetie', 'tumsi', 'violeti', 'zali',
  ]);

  private readonly produceOrigins = /\b(?:latvija|igaunija|lietuva|spanija|niderlande|polija|italija|moldova|francija|belgija|turcija|maroka|ekvadora|kolumbija|peru)s?\b/g;
  private readonly produceGrade = /\b([12])\s+(?:sk(?:ira)?|kl(?:ase)?)\b/g;
  private readonly produceSizeLabel = /\b(?:liel(?:ie|as|i|s)|videj(?:ie|as|i|s))\b/g;
  private readonly produceDimension = /(?<![\p{L}\d.])(\d+(?:\.\d+)?)\s*(?:[-–—/]\s*(\d+(?:\.\d+)?)\s*|(\+)\s*)?(mm|cm)(?![\p{L}\d])/gu;
  // Some loose produce listings give a minimum size like 75+ with the millimetres implied.
  private readonly produceMinimum = /(?<![\p{L}\d.])(\d{2,3})\s*\+(?![\p{L}\d]|\s*(?:mm|cm)\b)/gu;
  private readonly produceSizeCode = /\bc\s*\/?\s*(\d{1,3}(?:\s*[-–—/]\s*\d{1,3}){0,2})(?![\p{L}\d]|\s*[-–—/]\s*\d)/gu;

  private readonly packagingAliases: readonly (readonly [RegExp, string])[] = [
    [/\bstavpak(?:a|e)\b/g, 'pouch'],
    [/\b(?:stikla pud(?:ele)?|stikls)\b/g, 'glass'],
    [/\b(?:met(?:ala)? (?:karba|bundza|kastite)|bundza)\b/g, 'tin'],
    [/\bkastite\b/g, 'box'],
    [/\b(?:vak|vakuuma)\b/g, 'vacuum'],
    [/\bpleve\b/g, 'film'],
    [/\bpudele\b/g, 'bottle'],
    // "Ievārījums PŪRE aveņu 410g spainītī", "Eļļa GOCCIA D'ORO 1L stiklā".
    [/\bspain(?:is|i|itis|iti)\b/g, 'bucket'],
    [/(?<!\bnudeles\b.*)\bstikla(?: burk\p{L}*)?\s*$/gu, 'glass'],
    [/\b(?:izsmidz\p{L}*|izsmid|izsm)\b/gu, 'spray'],
    // Deodorant sticks and roll-ons: "zīmuļveida", "zīm.", "rullītis", "rullv.".
    [/\bzim(?:ul\p{L}*)?\b/gu, 'stick'],
    [/\brull(?:v|it\p{L}*)\b/gu, 'roll-on'],
    [/\bhard pack\b/g, 'hard pack'],
    [/\bbib\b/g, 'bag-in-box'],
    [/\bgb\b/g, 'gift box'],
    [/\bburcin\p{L}*/gu, 'jar'],
  ];

  private readonly weighedGroceryBrands = /\b(?:smiltene|latgales?|jaunpils|limbazu|cesvaine|kekava|talsu|president|cantorel|lazdona|ievas|danablu|dor blu|magija|laima|pergale|roshen|skriveru|sorini|selga|rigas miesnieks|adazi|nakotne|gna)\b/;
  private readonly weighedGroceryTypes = /\b(?:siers|skinki|deserts|konfektes|ledenes|karameles|cepumi|piparkukas|zefirs|marmelade|\w*desa|cisini|sardeles)\b/;
  private readonly weighedPackaging = /\b(?:fas|faset(?:s|a|i|as))\b/;
  // Loose sweets: "Konfektes Gotiņa asorti SKRĪVERU sver." / "Konfektes Laima Sarkanā magone kg".
  private readonly weighedMarker = /\b(?:sver(?:ams|ama|ami)?|sv)\b/;
  private readonly groceryBeverages = /\b(?:dzeriens|dzer|\w*udens|ud|kvass|alus|medalus|sidrs|kokteil(?:is|i)|nektars|sula|vins|limonade|toniks|tonic|teja|zelteris)\b/;

  private readonly babyFoodBrands = /\b(?:rudolfs|semper|hipp|holle|milupa|aptamil|kabrita|kubus baby|organix|elfik|tutteli|friso|frisolac)(?!\p{L})/u;
  private readonly babyFoodTypes = /\b(?:biezen(?:is|isi)|biez|biezp|biezputra|putra|biezsula|smutijs|sula|nekt(?:ars)?|piena mais(?:ijums)?)\b/;
  // "no 4 mēn.", "1 g.+", "6+", "6m.+", "6-12 mēnešiem", "Friso Gold 2 6-12", "no 2 gadiem".
  private readonly babyFoodAge = /(?<![\p{L}\d.])(?:no\s+dz(?:imsanas)?\b\.?|no\s+(\d{1,2})\s*(?:men(?:es(?:iem|i)?)?|m)\b|([1-9])\s*g(?:ad(?:a|i|u))?\.?\s*\+|(\d{1,2})(?:\s*(?:men|m))?\s*\+(?:\s*m\b)?|(\d{1,2})(?:(?:\s*[-–]\s*\d{1,2})?\s*(?:men\p{L}*|m)\b\.?(?:\s*\+)?|\s*[-–]\s*\d{1,2}(?=\s|$))|no\s+([1-9])\s*gad\p{L}*)/gu;

  private readonly diaperBrands = /\b(?:huggies|pampers|moony|libero|sleepy|peppins|happy)\b/;
  private readonly diaperWord = /\b(?:autinb(?:iks(?:it(?:es|e|em)?)?)?|biks(?:ites)?)\b/;
  private readonly diaperWeight = /(?<![\p{L}\d.])(?:(\d+(?:\.\d+)?)\s*[-–—]\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*\+)\s*kg(?!\p{L})/gu;

  private readonly paperProducts = /\b(?:tual(?:etes)?\.?\s+papirs|papira dvieli|kabatlakatini|kosmetiskas salvet(?:es)?|papira salvetes)\b/;
  private readonly paperLayers = /(?<![\p{L}\d.])(\d{1,2})\s*(?:k(?:artas?)?|sl(?:ani)?)\b\.?/gu;
  private readonly paperRolls = /\b(\d+)\s*(?:rull(?:i|u|us)|r)\b\.?/g;
  private readonly washingProducts = /\b(?:vel(?:as)?\.?\s+(?:mazg\p{L}*|mikst\p{L}*|kapsulas|pulveris)|(?:trauku|tr)\.?\s+mazg\p{L}*)\b/u;
  private readonly washingCount = /(?<![\d.])(\d+)\s*m\.?\s*r\b\.?/g;

  private readonly grocerySingleItems = /\b(?:zobu (?:birste|diegs)|matu krasa|zurnals|gaisa atsvaidzinatajs wunderbaum)\b/;
  // Hair dye is its line and shade: "Matu krāsa Garnier Color Naturals Nr.6.34" / "GARNIER COLOR NATURALS 6.34",
  // "Matu krāsa Palette 1-0 melns (N1)" / "Palette ICC matu krāsa 1-0 melns".
  private readonly hairDyeLines: readonly (readonly [RegExp, string])[] = [
    [/\bgarnier (?:color )?naturals?\b/, 'garnier color naturals'],
    [/\bgarnier olia\b/, 'garnier olia'],
    [/\bloreal (?:paris )?excellence\b/, 'loreal excellence'],
    [/\bloreal (?:paris )?casting\b/, 'loreal casting'],
    [/\bsyoss oleo\b/, 'syoss oleo'],
    [/\bsyoss\b/, 'syoss color'],
    [/\bpalette\b/, 'palette'],
    [/\b(?:schwarzkopf|sk) creme supreme\b/, 'schwarzkopf creme supreme'],
  ];

  // Wording that one shop adds or drops around the same grocery product.
  private readonly groceryWording: readonly (readonly [RegExp, string])[] = [
    // A flavour named with "garšu" is just the flavour: "ar vaniļas garšu", "zilā siera garša", "ar čedara g.",
    // "ar liellopu gaļas garšu".
    [/\bgalas (?=gars(?:u|a|as)?\b)/g, ''],
    // "Vistas gaļas mērce" / "Vistas mērce", "ar cāļa g." / "ar cāļa gaļu".
    [/\b(vistas|vist|cala|cuku|cukas|liellopu|liellopa|titara|jera|tela|trusa|pilu|pilas|jaunlopu|jaunlopa) (?:galas|galu|g)\b/g, '$1'],
    [/(?<=\p{L}{3}) (?:garsu|garsa|garsas|gars|gar|ga)\b/gu, ''],
    [/(?<=\p{L}{3})(?<!\b(?:cala|jera|liellopa|liellopu|vistas|vistu|tela|cuku|cukas)) g\b/gu, ''],
    // Drinking yogurt: "Jogurta dzēriens", "Jog. dzēr.", "Jogu.dz." all mean "Dzeramais jogurts".
    [/\b(?:jogurta|jogu|jog) (?:dzerien(?:s|i)|dzer|dz)\b/g, 'dzeramais jogurts'],
    [/\b(?:salda|sald) (?:krejuma|krej|kr)\b/g, 'saldkrejuma'],
    // Goat and sheep cheese: "Kazas piena siers", "Aitas p. siers" and "Kazas siers" are one product.
    [/\b(kazas|aitas) (?:piena|p)\b/g, '$1'],
    // A fresh-cheese type needs no "svaigais" ("Svaigais siers mozzarella").
    [/\bsvaigais (?=siers\b.*\b(?:mozzarella|mascarpone|ricotta|burrata)\b)/g, ''],
    // Diminutives: "šķēlītēs" / "šķēlēs", "bumbiņām" / "bumbām", "graudiņi" / "graudi".
    [/\bskelites\b/g, 'skeles'],
    [/\b(bumb|graud)in(?=\p{L})/gu, '$1'],
    [/\bcedar(?:as|a|u|s)?\b/g, 'cheddar'],
    [/\biru (?=cheddar\b)|(?<=\bcheddar )iru\b/g, 'irish '],
    [/\bsn\b/g, 'siera nams'],
    [/\bmammen (?=danablu\b)|(?<=\bdanablu )mammen\b/g, ''],
    [/\bla vache qui rit\b/g, 'la vache'],
    [/\bgouda (?=old amsterdam\b)/g, ''],
    [/\b(?:aperifrais|laperitif) (?:provance|provence)\b/g, 'aperitif provence'],
    [/\blielais (?=limbazu piens\b)/g, ''],
    [/\b(?:piena )?dzeriens mullermilch(?: piena)?\b/g, 'piena dzeriens mullermilch'],
    [/\bkuko (?=latvijas maiznieks\b)/g, ''],
    // Bread: marketing lines and the half loaf, whose weight is given anyway.
    [/\blatvija cepts\b/g, ''],
    [/\bno liela kukula\b/g, ''],
    [/\b(?:1 2|puse)\b/g, ''],
    [/\bpapaij/g, 'papaj'],
    // Cheese wording.
    [/\bples(?:amas)? (?=siera nujinas\b)/g, ''],
    [/\briveta siera mais(?:ijums)? (?=dziugas\b)/g, 'rivets siers '],
    [/\b(?:bel mini baby|babybel mini original)\b/g, 'babybel mini'],
    [/\b(?:cp|cesvaines piens)\b/g, 'cesvaine'],
    [/\bievas siers\b/g, 'ievas'],
    [/\b2 4 men\b/g, ''],
    // Blue and white mould say what kind of cheese it is: "Siers ar pelējumu DOR BLU" / "Siers Dor blu".
    [/\bar (?:baltu |zilu )?pelejumu\b|\b(?:zila|balta) pelejuma\b/g, ''],
    [/\b(?:puscietais|cietais) (?=siers\b)|(?<=\bsiers\b.*)\b(?:puscietais|cietais)\b/g, ''],
    [/\b1000 dienas nogatav\p{L}*/gu, '1000 days'],
    [/\bar ekstra prot(?:eina|einu)?\b/g, 'protein'],
    [/\b(?:r|raudz) piena (?:prod|pr)\b/g, 'raudzets piena produkts'],
    // "Biskvīta batoniņi KINDER Maxi King" / "Batoniņš Kinder Maxi King".
    [/\b(?:biskvita|sokolades) (?=batonin\p{L}* kinder\b)/gu, ''],
    [/\bfazer (?=dziva\b)|(?<=\bdziva )fazer\b/g, ''],
    // "Pankūkas ar biezpiena pildījumu" / "Pankūkas ar biezpienu".
    [/\b(ar \p{L}+) (?:krema )?(?:pildijumu|pild|kremu)\b/gu, '$1'],
    [/\bcannelloni\b/g, 'canelloni'],
    // Flour mixes: "Miltu maisījums Dobele citronu kēkss" / "Citronu kēkss DOBELE".
    [/\b(?:miltu|miklas) mais(?:ijums)?\b(?=.*\b(?:dobele|herkuless)\b)|^maisijums (?=dobele\b)/g, ''],
    [/(?<=\b(?:dobele|herkuless)\b.*)\b(?:miltu|miklas) mais(?:ijums)?\b/g, ''],
    [/\bvaldo (\p{L}+ )?karba\b/gu, 'valdo $1'],
    // Chilled is how it is stored, not what it is ("Surimi nūjiņas atdzesētas").
    [/\b(?:at)?dzeset(?:as|s|a|i)?\b/g, ''],
    // Deli meat.
    [/\bgalas nams (?=adazi\b)/g, ''],
    [/\b(?:cepamas desinas|desinas cepamas)\b/g, 'cepamdesinas'],
    [/\ba k\b/g, 'auksti kupinats'],
    [/\bk k\b/g, 'karsti kupinats'],
    // Spices, baking and sauces.
    [/\bkrasviela\b/g, 'krasa'],
    [/\bcepsanas pulveris\b/g, 'cepamais pulveris'],
    [/\bpartika lietojams\b/g, ''],
    [/\bbalzamico\b/g, 'balzamiko'],
    [/\bstreet food\b/g, 'street'],
    [/\borginal/g, 'original'],
    [/\bbez piev(?:ienota)? (?=sals\b)/g, 'bez '],
    [/\b7 (?=piparu\b)/g, 'septinu '],
    [/\braudene oregano\b/g, 'raudene'],
    [/\bgallina blaca\b/g, 'gallina blanca'],
    [/\bliquid\b/g, 'skidrais'],
    [/\bcrema\b/g, 'krems'],
    [/\bvaldo (.*)maisinos\b/g, 'valdo $1'],
    // Ketchup and sauces are tomato unless they say otherwise: "Tomātu kečups Heinz" / "Kečups HEINZ".
    [/\btomatu\b(?=.*\b(?:kecups|merce)\b)|(?<=\b(?:kecups|merce)\b.*)\btomatu\b/g, ''],
    [/\badzikas merce\b/g, 'adzika'],
    // Oil and vinegar: "Olīveļļa E.V.", "Olīvu izspaidu eļļa ... Pomace", "Ābolu vīna etiķis", "baltā vīna".
    [/\be v\b(?=.*\bolivell)|(?<=\bolivell\p{L}*\b.*)\be v\b/gu, 'extra virgin'],
    [/\bpomace\b(?=.*\bizspaidu\b)|(?<=\bizspaidu\b.*)\bpomace\b/g, ''],
    [/\bthe (?=beginnings\b)/g, ''],
    [/\babolu vina (?=etik)/g, 'abolu '],
    [/\bbalta vina\b/g, 'baltvina'],
    [/\bsarkana vina\b/g, 'sarkanvina'],
    // Canned food and soups: "Zupa Harčo", "Sausā zupa", "Dažādu ziedu medus", "Augļu produkts Pūre Smēriņš".
    [/\bzupa\b(?=.*\b(?:borscs|harco|rasolniks|solanka)\b)|(?<=\b(?:borscs|harco|rasolniks|solanka)\b.*)\bzupa\b/g, ''],
    [/\bsausa (?=zupa\b)/g, ''],
    [/\bdazadu (?=ziedu\b)/g, ''],
    [/\bauglu prod(?:ukts)?\b/g, ''],
    [/\bogu\b(?=.*\bsmerins\b)|(?<=\bsmerins\b.*)\bogu\b/g, ''],
    // Instant food: "Ātri pagatav.", "Ā/p nūdeles", "ā. p.", "Kartupeļu biezputra" / "biezenis", "Nūdeļu ēdiens".
    [/\batri pag\p{L}*/gu, ''],
    [/\ba p\b(?=.*\b(?:zupa|nudeles|biezputra|biezenis)\b)|(?<=\b(?:zupa|nudeles|biezputra|biezenis|biezp|biez)\b.*)\ba p\b/g, ''],
    [/\b(kartupelu|kartup|kart) (?:biezputra|biezp)\b/g, '$1 biezenis'],
    [/\b5 minutes\b/g, ''],
    [/\bnudelu ediens\b/g, 'nudeles'],
    [/\bterijaki\b/g, 'teriyaki'],
    [/\bkimci\b/g, 'kimchi'],
    [/\b(?:asia )?korean\b/g, 'korejas'],
    // Coffee, cocoa and tea: "Kafijas pupiņas Jacobs Kronung beans", "Šķīst. kaf. dzēr.", "Nescafe" capsules.
    [/(?<=\bkafijas pupinas\b.*)\bbeans\b/g, ''],
    [/\b(?:skistos\p{L}*|skist|sk) (?=(?:\p{L}+ )?dzer)/gu, ''],
    [/\bdzeriena pulveris\b/g, 'dzeriens'],
    [/\bnescafe(?: dolce gusto)?\b(?=.*\bkaps)|(?<=\bkaps\p{L}*\b.*)\bnescafe(?: dolce gusto)?\b/gu, 'dolce gusto'],
    [/\bmezrozitem\b/g, 'mezrozem'],
    [/\blatte (?=matcha\b)/g, ''],
    [/\b(?:auglu|ziedlapu) (?=teja\b)/g, ''],
    [/\bkumelites\b/g, 'kumelisu'],
    [/\bceylon\b/g, 'ceilonas'],
    [/\byoga\b/g, 'joga'],
    [/\bekland\b/g, 'ekoland'],
    [/\bkarameliz\p{L}*/gu, 'karamelu'],
    // Flavours that one shop names in English: "LIPTON Peach Mango" / "Lipton persiku-mango".
    [/\bpeach\b/g, 'persiku'],
    [/\bcaramel\b/g, 'karamelu'],
    [/\bstrawberry\b/g, 'zemenu'],
    [/\braspberry\b/g, 'avenu'],
    // Asian and Mexican food: "Chilli" / "Chili", "Santa Marija", "Āzijas vok" / "Wok", "Fahita", tortillas.
    [/\bchilli\b/g, 'chili'],
    [/\bsanta marija\b/g, 'santa maria'],
    [/\bfahita\b/g, 'fajita'],
    [/\b(?:azijas )?(?:wok|vok)\b/g, 'vok'],
    [/\bpar (?=\d+(?:\.\d+)?% mazak\b)/g, ''],
    [/\bdip\b(?=.*\b(?:merce|salsas?)\b)|(?<=\b(?:merce|salsas?)\b.*)\bdip\b/g, ''],
    [/\bmerce\b(?=.*\bsalsas?\b)|(?<=\bsalsas?\b.*)\bmerce\b/g, ''],
    [/\bsalsas\b/g, 'salsa'],
    [/\btortil\p{L}* plaksnes\b/gu, 'tortiljas'],
    [/\btortilla(s?)\b/g, 'tortilja$1'],
    // Tortillas are wheat unless they say otherwise ("Kviešu-kukurūzas tortiljas").
    [/(?<!\bkukuruzas\b.*)(?:\bkviesu (?=tortilj)|(?<=\btortilj\p{L}*\b.*)\bkviesu\b)(?!.*\bkukuruzas\b)/gu, ''],
    [/\b(?:cipsi tortilu|tortilu cipsi)\b/g, 'kukuruzas cipsi'],
    [/\bbez glutena\b/g, 'bezglutena'],
    // Sweets: "Konfekšu kārba", "Šokolādes konfektes", "Želejas konfektes", "Batoniņš ... šokolādes", "2paka".
    [/\bkonfeksu (?:karba|kaste)\b/g, 'konfektes'],
    [/\bsokolades konfektes\b/g, 'konfektes'],
    [/\bzel(?:e|a)jas konf\p{L}*/gu, 'zelejkonfektes'],
    [/\bsokolades\b(?=.*\bbatonin)|(?<=\bbatonin\p{L}*\b.*)\bsokolades\b/gu, ''],
    [/\bsokolades tafelite\b/g, 'sokolade'],
    [/\bsokolade\b(?=.*\bmaigums\b)|(?<=\bmaigums\b.*)\bsokolade\b/g, ''],
    [/\bipasi (?=tumsa\b)/g, ''],
    [/\bar vesel\p{L}*/gu, 'ar'],
    [/\bar lazdu (?=riekst)/g, 'ar '],
    [/\bjuras s\b/g, 'juras sali'],
    [/\b\d+ ?(?:paka|pack)\b/g, ''],
    [/\bxtra\b/g, 'extra'],
    [/\bkit kat\b/g, 'kitkat'],
    [/\b(fresh|sweet|spear) mint\b/g, '$1mint'],
    [/\bsauer brenner\b/g, 'sauerbrenner'],
    [/\bpure chocolate\b/g, 'pure'],
    [/\bskriveru saldumi\b/g, 'skriveru'],
    [/\bkakao (?=cepumi oreo\b)/g, ''],
    [/\b(?:excellence|exc)\b(?=.*\blindt\b)|(?<=\blindt\b.*)\b(?:excellence|exc)\b/g, ''],
    [/\bnestle\b(?=.*\bafter eight\b)|(?<=\bafter eight\b.*)\bnestle\b/g, ''],
    [/\bcepumi (?=.*\bpiparkukas\b)|(?<=\bpiparkukas\b.*)\bcepumi\b/g, ''],
    // Nuts and dried fruit: "Rieksti Ādažu" are peanuts, "Seberger".
    [/\brieksti (?=adazu\b)/g, 'zemesrieksti '],
    [/\bseberger\b/g, 'seeberger'],
    // Frozen food: "Farmfrites" / "FARM FRITES", "Risotto", "ar salami un čorizo desu", "Dr. Oetker Grande".
    [/\bfarm frites\b/g, 'farmfrites'],
    [/\brisotto\b/g, 'risoto'],
    [/\b(corizo|salami|pepperoni) desu\b/g, '$1'],
    [/(?<=\bpica\b.*)\b(?:dr oetker )?(?:la mia )?grande\b/g, 'la mia grande'],
    // Water and soft drinks: "Dzeramais ūdens" / "Ūdens", "Avota ūdens", "Dab. minerālūdens",
    // "Gāzēts dzēriens-toniks", "Sulas dzēriens", "bezalkoholisks", "Fanta Orange", "Zero Sugar".
    [/\b(?:dz|dzer|dzeram\p{L}*) (?=ud(?:ens)?\b)/gu, ''],
    [/\bavota (?=udens\b)/g, ''],
    [/\b(?:dabig\p{L}*|dab)(?= mineralud)|(?<=\bmineralud\p{L}*\b.*)\bdabig\p{L}*/gu, 'dabigais'],
    [/\bdzeriens toniks\b/g, 'dzeriens'],
    [/\baloe vera\b/g, 'aloe'],
    [/\bbezalk\p{L}*(?=.*\b(?:dzer\p{L}*|limonade|kvas\p{L}*)\b)|(?<=\b(?:dzer\p{L}*|limonade|kvas\p{L}*)\b.*)\bbezalk\p{L}*/gu, ''],
    [/\bsulas (?=dzer)/g, ''],
    [/\bdzer\p{L}*(?=.*\blimonade\b)|(?<=\blimonade\b.*)\bdzer\p{L}*/gu, ''],
    [/\bfanta (?:orange|apelsinu)\b/g, 'fanta'],
    [/\bzero sugar\b/g, 'zero'],
    [/\bar saldin\p{L}*/gu, ''],
    [/\btonic water\b/g, 'tonic'],
    [/\blemon\b(?=.*\b(?:alus|dzeriens|sidrs|limonade|udens)\b)|(?<=\b(?:alus|dzeriens|sidrs|limonade|udens)\b.*)\blemon\b/g, 'citronu'],
    [/\bdynami t\b/g, 'dynamit'],
    [/\benergy\b(?=.*\bmonster\b)|(?<=\bmonster\b.*)\benergy\b/g, ''],
    // Beer, cider and wine: "Alus IĻĢUCIEMA Medalus" / "Medalus Iļģuciema", "Cēsu Brūža", "b/a", "Vino Verde".
    [/\balus (?=.*\bmedalus\b)|(?<=\bmedalus\b.*)\balus\b/g, ''],
    [/\balus (?:dzeriens|dzer|dz)\b/g, 'alus'],
    [/\bcesu (?=bruza\b)/g, ''],
    [/\brudzu graudu\b/g, 'rudzugraudu'],
    [/\bmeza ogu\b/g, 'mezaogu'],
    [/\bmuncher\b/g, 'munchner'],
    [/\b(?:bezalk\p{L}*|b a)(?!\p{L})/gu, 'bezalkoholiskais'],
    [/\bvino (?=verde\b)/g, ''],
    [/\b(?:le )?grand noir\b/g, 'le grand noir'],
    // Spirits: "Arsenič" / "ARSENITCH", "J.WALKER", "Tekila Sierra Tequila", "Degvīns ... Vodka", "Džins ... Gin".
    [/\barsenic\b/g, 'arsenitch'],
    [/\bmoskovskaja\b/g, 'moskovskaya'],
    [/\bosobaja\b/g, 'osobaya'],
    [/\bj walker\b/g, 'johnnie walker'],
    [/\btequila\b(?=.*\btekila\b)|(?<=\btekila\b.*)\btequila\b/g, ''],
    [/\bvodka\b(?=.*\bdegvins\b)|(?<=\bdegvins\b.*)\bvodka\b/g, ''],
    [/\bgin\b(?=.*\bdzins\b)|(?<=\bdzins\b.*)\bgin\b/g, ''],
    [/\bv s o p\b/g, 'vsop'],
    [/\bx o\b/g, 'xo'],
    [/\b(?:bl|blend) malt\b/g, 'blended'],
    [/(?<=\bviskijs\b.*)\b(?:single malt|s malt|sm|malt)\b/g, ''],
    [/\btropisk\p{L}*/gu, 'tropical'],
    [/\bkaste\b/g, 'gb'],
    // Toiletries: "Zobu p.", "Zobu b.", "Zobu suka", "Mutes skal. līdz.", "Himalaya Herbals", "Splat Pro.",
    // "Dzintars" (Maxima leaves it out), "SEAL COSMETICS", "Palmolive Naturals", "Gabaliņziepes", "OS" for Old Spice.
    [/\bzobu p\b/g, 'zobu pasta'],
    [/\bzobu (?:b|suka)\b/g, 'zobu birste'],
    [/\bmutes skal\p{L}* (?:lidz\p{L}*|l)\b/gu, 'mutes skalojamais lidzeklis'],
    [/\b(?:vid miksta|vid miks)\b/g, 'medium'],
    [/(?<=\bzobu birst\p{L}*\b.*)\bmiksta\b/gu, 'soft'],
    [/\bhimalaya herbals\b/g, 'himalaya'],
    [/\bsplat (?:pro|profes\p{L}*)\b/gu, 'splat'],
    [/\b(?:dzintars|dzin)\b/g, ''],
    [/\bseal cosmetics\b/g, 'seal'],
    [/\bseal (?=clearly\b)/g, ''],
    [/(?<=\bpalmolive\b.*)\b(?:naturals?|nat)\b/g, ''],
    [/\bgabal\p{L}*ziepes\b/gu, 'ziepes'],
    [/\bos\b(?=.*\b(?:dusas|dezodorants|antiperspirants)\b)|(?<=\b(?:dusas|dezodorants|antiperspirants)\b.*)\bos\b/g, 'old spice'],
    [/\b(?:loreal )?men expert\b/g, 'loreal men expert'],
    [/\bjohnsons baby\b/g, 'johnsons'],
    // Hair care: "Fructis" / "GARNIER FRUCTIS", "Elseve" / "L'OREAL ELSEVE", "H&S", "Maska m.", "Taft x Gliss".
    [/\b(?:garnier )?fructis\b/g, 'garnier fructis'],
    [/\b(?:loreal )?elseve\b/g, 'loreal elseve'],
    [/\bloreal (?:paris|p)\b/g, 'loreal'],
    [/\bh s\b/g, 'head shoulders'],
    [/\bhair fall\b/g, 'hairfall'],
    [/\bgood bye\b/g, 'goodbye'],
    [/\bmaska (?:m|matiem)\b/g, 'matu maska'],
    [/\bmatu veidosan\p{L}*/gu, ''],
    [/\btaft ?x ?gliss\b|\btaftxgliss\b/g, 'taft gliss'],
    [/\b7 zal\p{L}*/gu, '7 zales'],
    // Cleaning: "WC bloks" / "Tualetes bloks", "G.atsv." / "Gaisa atsvaidzinātājs".
    [/\bwc\b/g, 'tualetes'],
    [/\bg atsv\p{L}*/gu, 'gaisa atsvaidzinatajs'],
    // Laundry and dishes: "41MR" / "41m.r.", "Šķid. veļas mazg. līdz.", "Veļas mazgāšan. pulveris" / "Veļas pulveris",
    // "mazgājamais" / "mazgāšanas", "Tr.mazg.kaps.".
    [/\b(\d+) m r\b/g, '$1 mr'],
    [/\b(?:skid\p{L}*|sk) (?=vel)/gu, ''],
    [/\bmazg\p{L}* (?=pulveris\b)/gu, ''],
    [/\bmazgajam\p{L}*/gu, 'mazgasanas'],
    [/\btr (?=mazg)/g, 'trauku '],
    // Pet food: "Kaķu konservi" / "Konservēta kaķu barība", "Sausā suņu barība", "JosiDog" / "JOSI", "Kārums".
    [/\b(?:konservi|kons)\b(?=.*\b(?:kaku|kakiem|sunu|suniem)\b)|(?<=\b(?:kaku|kakiem|sunu|suniem)\b.*)\b(?:konservi|kons)\b/g, 'konserveta bariba'],
    [/\bsausa (?=(?:\p{L}+ )?barib)/gu, ''],
    [/\bjosi(?:dog|cat)\b/g, 'josi'],
    [/\bdenta stix\b/g, 'dentastix'],
    [/\bkarums\b/g, 'gardums'],
    // Batteries: "LR6" is AA, "1.5V", "CR2032" / "2032".
    [/\blr 6\b/g, 'aa'],
    [/\blr 03\b/g, 'aaa'],
    [/\b(?:1\.5|3) v\b/g, ''],
    [/\b(?:cr|lithium) (?=(?:cr )?20\d\d\b)/g, ''],
    // Shaving: "Vienr. skuvekļi" / "Vienreiz lietojamie skuvekļi", "Venus" / "GILLETTE VENUS", "pēc sk.".
    [/\bvienr\p{L}*(?: lietojam\p{L}*)?/gu, 'vienreizejie'],
    [/\b(?:gillette )?venus\b/g, 'gillette venus'],
    [/\bpec sk\b/g, 'pec skusanas'],
    [/\blady\b(?=.*\bskuv)|(?<=\bskuv\p{L}*\b.*)\blady\b/gu, 'sievietem'],
  ];
  // Type words one shop puts in front of a product: "Garšviela Santa Maria kartupeļiem" / "Piedeva kartupeļiem",
  // "Konservēti zaļie zirnīši" / "Zaļie zirnīši", "Zāļu tēja Možums liepziedu" / "Liepziedu tēja".
  // Each word says what kind of product it is, so two listings may not each drop a different kind.
  private readonly groceryFillerWords = new Map<string, string>([
    ...['garsviela', 'garsvielas', 'garsvielu', 'garsv', 'piedeva', 'garsaugu', 'maisijums', 'mais']
      .map((word): [string, string] => [word, 'seasoning']),
    ...['konserveti', 'konservetas', 'konserveta', 'konservets', 'konservetie', 'konservetais']
      .map((word): [string, string] => [word, 'canned']),
    ['zalu', 'herbal'],
    ['dabigais', 'water'],
    ['matu', 'hair'],
    ['sejas', 'face'],
    ['sejai', 'face'],
    ...['tirisanas', 'tiris', 'tir'].map((word): [string, string] => [word, 'cleaning']),
    ['vienreizejie', 'razor'],
    ...['konfektes', 'konfekte', 'konf', 'koslajamas', 'koslajama', 'koslaja', 'kosl']
      .map((word): [string, string] => [word, 'candy']),
    ...['zavetas', 'zaveti', 'zavets', 'zaveta', 'zavetu', 'zavetie']
      .map((word): [string, string] => [word, 'dried']),
    ...['saldeti', 'saldetas', 'saldets', 'saldeta', 'saldetu', 'saldetie', 'sald']
      .map((word): [string, string] => [word, 'frozen']),
    ...['gaisais', 'gaiss', 'gais', 'lageris']
      .map((word): [string, string] => [word, 'beer']),
  ]);
  // Words that one shop adds to the same product ("Šķīstošā kafija NESCAFE Classic Strong" / "Nescafe Strong").
  // A listing may leave one out, but two different ones still tell products apart.
  private readonly optionalDescriptors: readonly (readonly [RegExp, string])[] = [
    [/^(?:klasisk\p{L}*|klasik\p{L}*|classic)$/u, 'classic'],
    [/^premium$/, 'premium'],
    [/^original\p{L}*$/u, 'original'],
    [/^regular$/, 'regular'],
    [/^arabica$/, 'arabica'],
  ];
  private readonly carbonation: readonly (readonly [RegExp, string])[] = [
    [/\bviegli gaz\p{L}*/gu, 'light'],
    [/\b(?:negaz\p{L}*|neg)\b/gu, 'still'],
    [/\bgaz\p{L}*/gu, 'sparkling'],
  ];
  private readonly wineWords = /^(?:b|s|r) v\b|\b(?:vins|baltv\w*|sarkanv\w*|rozavins)\b/;
  private readonly wineColours: readonly (readonly [RegExp, string])[] = [
    [/^b v\b|\b(?:balt v|baltv|baltvins)\b|(?<=\bvins\b.*)\b(?:balts|baltais|white|wht)\b|\b(?:balts|baltais|white|wht)\b(?=.*\bvins\b)/g, 'white'],
    [/^s v\b|\b(?:sarkan v|sarkanv|sarkanvins)\b|(?<=\bvins\b.*)\b(?:sarkans|sarkanais|red)\b|\b(?:sarkans|sarkanais|red)\b(?=.*\bvins\b)/g, 'red'],
    [/^r v\b|\b(?:roza vins|rozavins)\b/g, 'rose'],
  ];
  private readonly toiletries = /\b(?:dusas|sampuns|samp|dezod\p{L}*|dez|antiperspirants|losjons|skusan\p{L}*|skus|skuv\p{L}*|ziepes|krems|zeleja|serums|balzams)\b/u;
  private readonly nutsAndSeeds = /\b(?:\p{L}*rieksti|\p{L}*rieksts|seklas|mandeles|pistacijas|kodoli)\b/u;
  // Cooking oil says whether it is refined: "Kokosr. eļļa ... rafin." / "Eļļa ... neraf." / "pirmā spieduma".
  private readonly cookingOil = /\b(?:ella|ellas|ellu|olivella|olivellas)\b/;
  private readonly oilRefinement: readonly (readonly [RegExp, 'yes' | 'no'])[] = [
    [/\b(?:nerafin\p{L}*|neraf|pirma spieduma|auksta spieduma|auksti spiest\p{L}*)\b/gu, 'no'],
    [/\b(?:rafin\p{L}*|raf)\b/gu, 'yes'],
  ];
  // Sausages are made one way, so a shop may leave out "vārīta" or "karsti kūpināta".
  private readonly sausageWords = /\b(?:\p{L}*desa|\p{L}*desinas|cisini|sardeles|salami|servelade|kabanos|fuet\p{L}*|bekons|rulete)\b/u;
  private readonly sausageProcessing: readonly (readonly [RegExp, string])[] = [
    [/\b(?:karsti|k) kup\p{L}*/gu, 'hot-smoked'],
    [/\bauksti kup\p{L}*/gu, 'cold-smoked'],
    [/\bpuskupinat\p{L}*/gu, 'semi-smoked'],
    [/\bpuszavet\p{L}*/gu, 'semi-dried'],
    [/\b(?:vitinat|zavet)\p{L}*/gu, 'dried'],
    [/\bvarit(?:a|s|i|ie|as)\b/g, 'boiled'],
    [/\bkupinat\p{L}*/gu, ''],
  ];
  // Shops' own brands are different products even when everything else matches.
  private readonly privateLabels = /\b(?:well done|farm milk|rimi|maxima|smart|extra line)\b/;
  // Producers that one shop often leaves out of the name ("Kūciņas Vēja pikas" / "... STABURADZE").
  private readonly omittedSuppliers = new Set([
    'staburadze', 'pellija', 'latvijas maiznieks', 'dimdini', 'ezerkaulini', 'garisi', 'pri', 'leafood',
    'verry berry', 'hanzas maiznica', 'hm', 'liepkalni', 'lielezers', 'flora', 'izcep pats', 'siera nams',
    'jaunpils', 'cesvaine', 'dona', 'selga', 'laima', 'loreal',
  ]);
  private readonly brandStopWords = new Set([
    'uht', 'bio', 'eco', 'eko', 'xl', 'xxl', 'xs', 'lv', 'eu', 'dop', 'igp', 'pet', 'spf', 'bbq', 'ipa', 'kg',
    'ml', 'gab', 'gb', 'vp', 'nr', 'pcs', 'mix', 'xxxl', 'led', 'usb', 'tv', 'premium', 'bib',
  ]);

  private readonly descriptiveWords = new Set([
    'ar', 'bez', 'balta', 'baltais', 'bio', 'bruns', 'cukurs', 'dabigs', 'dzeriens', 'eko',
    'gazets', 'glazite', 'grauzdets', 'kafija', 'kafijas', 'kapsulas', 'karamele', 'karamelu',
    'kefirs', 'klases', 'klasisks', 'konuss', 'krejums', 'liels', 'makaroni', 'malta', 'mazs',
    'olas', 'originals', 'pasterizets', 'piena', 'piens', 'pilnpiens', 'plombira', 'plombirs',
    'pupinas', 'risi', 'saldais', 'saldejuma', 'saldejums', 'siers', 'sokolade', 'sorbets',
    'sula', 'sviests', 'tumsa', 'uht', 'vafelu', 'vanilas', 'viskijs',
  ]);

  private readonly alcoholStrength = /(?<!\S)(\d+(?:\.\d+)?)%(?!\s+(?:(?:de\s+)?agave[sn]?|malt|iesala|straight|rye|grain)\b)(?=\s|$)/g;

  private readonly drinkTypes: readonly (readonly [RegExp, string])[] = [
    [/\b(?:alk )?kokt(?:eil(?:is|i)?)?\b|\bcocktails?\b/g, 'cocktail'],
    [/\b(?:visk(?:ijs|iji)?|whisk(?:e)?ys?)\b/g, 'whisky'],
    [/\b(?:degv(?:in(?:s|i))?|vodka)\b/g, 'vodka'],
    [/\b(?:dzin[si]|gin)\b/g, 'gin'],
    [/\b(?:rum[si]|rum)\b(?!\s+cask\b)/g, 'rum'],
    [/\b(?:tekil[ae]|tequila)\b/g, 'tequila'],
    [/\b(?:brendij[si]|brandy)\b/g, 'brandy'],
    [/\b(?:konjak[si]|cognac)\b(?!\s+cask\b)/g, 'cognac'],
    [/\b(?:likier(?:is|i)|liqueur|liquore)\b/g, 'liqueur'],
    [/\b(?:vermut[si]|vermouth)\b/g, 'vermouth'],
    [/\b(?:aperitiv[si]|aperitif)\b/g, 'aperitif'],
    [/(?<!(?:fine|grande|petite)\s)\b(?:sampanietis|samp|champagne)\b/g, 'champagne'],
    // Wine Outlet abbreviates: "Dzirkst.vīns", "Dz.vīns", "Baltv.", "B.v.", "Sarkanv.", "Sark.v.", "S.v.", "Rozā v.".
    [/\b(?:dzirkst(?:osais)? vins|dz vins|dzirkstvins|sparkling wine)\b/g, 'sparkling wine'],
    [/^b v\b|\b(?:baltais vins|baltvins|baltv|white wine|weisswein)\b/g, 'white wine'],
    [/^s v\b|\b(?:sarkanais vins|sarkanvins|sakranvins|sarkanv|sark v|red wine|rotwein)\b/g, 'red wine'],
    [/\b(?:roza vins|rozavins|roza v|sartvins|rose wine)\b/g, 'rose wine'],
    [/\b(?:sidrs|cider)\b/g, 'cider'],
    [/\b(?:alus|beer)\b/g, 'beer'],
  ];

  private readonly spiritTypes = new Set(['whisky', 'vodka', 'gin', 'rum', 'tequila', 'brandy', 'cognac']);

  private readonly alcoholPackaging: readonly (readonly [RegExp, string])[] = [
    [/\b(?:skard(?:a|ene)?|can|(?:aluminija )?bundza)\b/g, 'tin'],
    [/\b(?:stikla pud(?:ele)?|stikls|pud(?:ele)?|bot)\b/g, 'glass'],
    [/\bpet\b/g, 'pet'],
    [/\bblaske\b/g, 'flask'],
  ];

  // A gift box, box ("kārbā") or tube ("tūbā", "ar tūbu").
  private readonly alcoholGiftBox = /\b(?:ar |with )?(?:(papira|metala|koka|plastmasas)\s+)?(?:(?:davanu )?kast(?:e|i|ite)|gift ?box|hard box|box|karb(?:a|e|as)?|tub(?:a|u|e)|gb)\b/g;

  private readonly alcoholNameAliases: readonly (readonly [RegExp, string])[] = [
    // "The Balvenie Doublewood" / "Balvenie Doublewood" ("The Standard" keeps its article).
    [/^the (?=\S+ \S)/, ''],
    [/^(?:gaz vinu (?:sat|satur) dz )?cosmo(?:politan)? diva\b/, 'cosmopolitan diva'],
    [/^(cosmopolitan diva\b.*) dzirkstoss dzeri(?:ens)?$/, '$1'],
    [/^(escanza (?:secco|rose)) vina dzeriens$/, '$1'],
    [/\b(?:(?:stiprs|stiprais) )?alk(?:oholiskais)? (?:dz|dzer|dzeriens)\b/g, ' '],
    // "Alus dz." (alus dzēriens): the drink type is already read.
    [/\bdz(?:er(?:iens|ieni)?)?\b/g, ' '],
    // Every Jack Daniel's is a Tennessee whiskey, so only some shops say so.
    [/(?<=\bjack daniels\b.*)\btennessee\b/g, ' '],
    [/\bsuven(?:irs|iri)\b/g, ' '],
    [/\bd o c g\b/g, 'docg'],
    [/\bd o c\b/g, 'doc'],
    [/\b(\d+) (?:y o|y|years? old|gadi|gadus|anos)\b/g, '$1 yo'],
    [/\b(\d+) (?:glass(?:es)?|glazes?|gl)\b/g, '$1glazes'],
    [/\bv s o p\b/g, 'vsop'],
    [/\bv s\b/g, 'vs'],
    [/\bx x o\b/g, 'xxo'],
    [/\bx o\b/g, 'xo'],
    [/\b(?:j p|jp) chenet\b/g, 'jp chenet'],
    [/\bgin (?:ar|un|and) tonic\b/g, 'gin tonic'],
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
    [/^grangestone rum cask finish$/, 'grangestone rum cask'],
    [/^hine rare fine champagne$/, 'hine rare vsop'],
    [/^24 herbs botanic(?:al)? cucumber mint$/, '24 herbs cucumber mint'],
    [/^pampero selection$/, 'pampero seleccion'],
    [/^distillers rep contraband navy s$/, 'distillers republic contraband navy strength'],
    // Both producers use 100% agave throughout these tequila lines.
    [/^((?:campo azul selecto|rooster rojo)\b.*?) 100% (?:de )?agave\b/, '$1'],
    [/^tinner bros viskija\b/, 'tinner bros'],
    [/^(tinner bros .+) viskija$/, '$1'],
    [/^dalkowski duo ar mango un marakujas garsu$/, 'dalkowski duo mango marakujas'],
    [/^cesu (?=bruza\b)/, ''],
    [/^magners original irish$/, 'magners original'],
    [/^rekorderlig waterlemon citrus$/, 'rekorderlig watermelon citrus'],
    [/^abavas abols ar greipfrutu$/, 'abavas ziemelu abols ar greipfrutu'],
    [/^abavas ziemelu abolu (?:un )?greipf(?:rutu)?$/, 'abavas ziemelu abols ar greipfrutu'],
    [/^hartwall original long drink gin orange$/, 'hartwall original long drink orange'],
    // Tequila: a 100% agave tequila is made from blue agave, and shops say it or not.
    [/\b100% (?:de )?agave(?: azul)?\b/g, ' '],
    // Gin.
    [/\bhedonya london dry xx (green|blue)\b/g, 'hedonya $1 london dry'],
    [/^strange luve london pink$/, 'strange luve london dry pink'],
    [/^gordons (?:premium |london dry )?pink$/, 'gordons pink'],
    [/^gordons passionfruit$/, 'gordons tropical passionfruit'],
    [/\bquince\b/g, 'cidonija'],
    // Cognac and brandy: "Very Special", stars, "Saint Remy Authentic", "Askaneli 8yo Aged".
    [/^remy martin xo excellence$/, 'remy martin xo'],
    [/\bvery special\b/g, 'vs'],
    [/\b(\d+) (?:zv|zvaigznes|zvaigznu)\b/g, '$1 zv'],
    [/^ararat (\d) yo$/, 'ararat $1 zv'],
    [/^saint remy authentic\b/, 'saint remy'],
    [/\b(\d+ yo) aged\b|\baged (\d+ yo)\b/g, '$1$2'],
    [/\bhonney\b/g, 'honey'],
    // Cognac grades already say Fine Champagne ("De Luze VSOP Fine Champagne" / "De Luze VSOP").
    [/(?<!\b(?:grande|petite) )\b(?:fine )?champ(?:agne)?\b(?=.*\b(?:vs|vsop|xo)\b)|(?<=\b(?:vs|vsop|xo)\b.*)(?<!\b(?:grande|petite) )\b(?:fine )?champ(?:agne)?\b/g, ' '],
    // Rum: Plantation is now Planteray, and shops word its lines differently.
    [/\bplantation\b/g, 'planteray'],
    [/^artisanal (?=planteray\b)/, ''],
    [/^planteray (?:double aged )?original dark(?: double aged)?$/, 'planteray original dark'],
    [/^(?=.*\bplanteray\b)(?=.*\breserv)(?:(?:planteray|barbados|grande?|reserv[ae]|5|yo|years?)(?: |$))+$/, 'planteray grande reserve'],
    [/^diplomatico reserva excl\p{L}*$/u, 'diplomatico reserva exclusiva'],
    [/^captain morgan black label$/, 'captain morgan black'],
    [/^flor de cana (\d+) (?!yo\b)/, 'flor de cana $1 yo '],
    [/^(?=.*\bzacapa\b)(?=.*\breserva\b)(?:(?:ron|zacapa|centenario|sistema|solera|23|yo|gran|grand|reserva)(?: |$))+$/, 'zacapa 23 solera gran reserva'],
    [/\bkokosriekstu\b/g, 'coconut'],
    // Cider and cocktails: "Fizz Strawbery", "Fizz Pear Taste", "Zelta C!DER", "Jack Daniel's and Coca-Cola",
    // "Cēsu G&Grapefruit", "Porn Star", "GARAGE H", "Jim Beam White".
    [/\bstrawbery\b/g, 'strawberry'],
    [/\bhenry weston\b/g, 'henry westons'],
    [/\b(fizz \p{L}+) taste\b/gu, '$1'],
    [/\bc der\b/g, ' '],
    [/\band\b/g, ' '],
    [/\bg (?=grapefruit\b)/g, 'gin '],
    [/\bporn star\b/g, 'pornstar'],
    [/\b(?:gazets|alkoholiskais)\b/g, ' '],
    [/\bjim beam white\b/g, 'jim beam'],
    [/\blingoberry\b/g, 'lingonberry'],
    [/\bgarage h\b/g, 'garage hard'],
    // Beer: "Pilsener", "Spaten Muncher Hell", "Velkopopovicky Kozel", "Pint Can".
    [/\bpilsener\b/g, 'pilsner'],
    [/^spaten munch(?:er|ner|en)(?: hell)?$/, 'spaten munchen hell'],
    [/^naburgs gaisais brangais$/, 'naburgs brangais'],
    [/\bvelkopopovicky (?=kozel\b)/g, ''],
    [/^bruzis manufaktura (?=lutausis\b)/, ''],
    [/^piebalgas gaujas$/, 'piebalgas gaujas gaisais'],
    [/^tuborg original green$/, 'tuborg green'],
    [/^schofferhofer juicy\b/, 'schofferhofer'],
    [/^estrella barcelona$/, 'estrella damm barcelona'],
    [/^ilguciema kraft porter$/, 'ilguciema porter'],
    [/\bpint\b/g, ' '],
    [/\bgreipfrutu\b/g, 'grapefruit'],
    // Liqueurs: "Perfekt Pour", "Ice Cream" / "Icecream", "ar tiramisu garšu", "Tatratea ... Tea Liqueur".
    [/\bperfekt pour\b/g, 'perfect pour'],
    [/\bice cream\b/g, 'icecream'],
    [/\bar (\p{L}+) garsu\b/gu, '$1'],
    [/^tatratea (.+?)(?: white)? tea$/, 'tatratea $1'],
    [/^amaretto venice originale$/, 'amaretto venice'],
    [/^koskenkorva minttu original$/, 'koskenkorva minttu'],
    [/^malibu ruma$/, 'malibu'],
    [/^baileys (?:original )?irish cream$/, 'baileys'],
    // Whisky: an aged malt is a malt whether or not the shop says "Single Malt" ("Old Pulteney 15YO"),
    // "Blended Scotch", "81 Proof", "J.Walker", "Black Label 12YO", "Isle of Skye 10YO", "Sherry C.".
    [/(?<!\bblended )\b(?:single )?malt\b(?=.*\b\d+ yo\b)|(?<=\b\d+ yo\b.*)(?<!\bblended )\b(?:single )?malt\b/g, ' '],
    [/\bblended\b(?! malt\b)/g, ' '],
    [/\b(\d+) proof\b/g, '$1'],
    [/\bmini\b/g, ' '],
    [/\bj walker\b/g, 'johnnie walker'],
    [/^johnnie walker black label 12 yo$/, 'johnnie walker black label'],
    [/^talisker isle (?:of skye )?(?=10 yo$)/, 'talisker '],
    [/\bbourbon sherry c\b/g, 'bourbon sherry cask'],
    [/^grants dessert$/, 'grants winter dessert'],
    [/^scottish leader original$/, 'scottish leader'],
    [/^mackmyra series\b/, 'mackmyra'],
    [/^black velvet canadian\b/, 'black velvet'],
    [/(?<!\S)100% (?=(?:straight|rye|grain)\b)/g, ''],
    [/^teeling irish small batch$/, 'teeling small batch'],
    [/^sexton single malt irish$/, 'sexton single malt'],
    [/^william peel finest scotch$/, 'william peel finest'],
    [/^glen angel (?:blended )?scotch$/, 'glen angel'],
    // Vodka: transliterations ("Arsenitch" / "Arsenič", "Mernaya" / "Mernaja") and a glass in the box.
    [/\barsenitch\b/g, 'arsenic'],
    [/\bblack currant\b/g, 'blackcurrant'],
    [/\bmernaya\b/g, 'mernaja'],
    [/\bpeper\b/g, 'pepper'],
    [/ (?:gl|glaze)$/, ' 1glazes'],
    [/^smirnoff (?:no 21 )?red(?: label)?$/, 'smirnoff red'],
    [/^belvedere$/, 'belvedere pure'],
    [/^stoli premium$/, 'stoli'],
    [/^citylife regular$/, 'citylife'],
    // Wine: appellation marks only some shops print, abbreviated grapes and producers' short names.
    [/\b(?:doc|docg|doca|igt|igp|aoc|aop|dop)\b/g, ' '],
    [/\briseva\b/g, 'riserva'],
    [/\bcab sauv\b/g, 'cabernet sauvignon'],
    [/\bsem dry\b/g, 'semi dry'],
    [/\bsun day\b/g, 'sunday'],
    [/^chill out australia\b/, 'chill out'],
    [/^carlo rossi california\b/, 'carlo rossi'],
    [/^(?:e )?guigal cotes du rhone(?: rouge)?$/, 'guigal cotes du rhone'],
    [/^vigneti del salento\b/, 'vigneti salento'],
    [/^teliani valley\b/, 'teliani'],
    [/\bamarone (?:della )?valpolicella\b/g, 'amarone'],
    [/^campo viejo (?:cava )?brut(?: reserva)?$/, 'campo viejo cava brut reserva'],
    [/^moet chandon imperial\b/, 'moet chandon brut imperial'],
    [/^(piper heidsieck rose sauvage) brut$/, '$1'],
    [/\bcatarratto\b/g, 'cataratto'],
    [/\bsemillion\b/g, 'semillon'],
    [/\bsemiseco\b/g, 'semi seco'],
    [/^jacobs creek classic\b/, 'jacobs creek'],
    [/^rioja (?=el coto\b)/, ''],
    [/^grand noir\b/, 'le grand noir'],
  ];

  private readonly alcoholDescriptiveWords = new Set([
    'aged', 'alkoholisks', 'balts', 'baltais', 'bezalkoholisks', 'blended', 'dark', 'dry',
    'extra', 'gaiss', 'gaisais', 'giftbox', 'izturets', 'malt', 'original', 'originalais', 'premium', 'red',
    'sauss', 'salds', 'saldais', 'single', 'standard', 'sweet', 'tumss', 'tumsais', 'white',
    'wine', 'vins',
  ]);

  // Pharmacy listings name the same pack in several ways:
  // "kapsulas N60", "kapsulas, 60 gab.", "60 mīkstās kapsulas", "125ml N4" / "4 gab., 125 ml".
  private readonly pharmacyCount = /(?<![\p{L}\d.])(?:n\s?(\d+)|(\d+)\s*(?:gab|gb))(?![\p{L}\d])/gu;
  // "60 kapsulas" counts only when the listing has no "N60" or "60 gab." ("Daleron Cold 3 tabletes, 12 gab.").
  // "Omega 3 kapsulas" and "Omega 3-6-9 kapsulas" name the fatty acids, not the count.
  private readonly pharmacyItemCount = /(?<![\p{L}\d.])(?<!omega\s*-?\s*)(?<!\d\s*-\s*)(\d+)\s+((?:(?:mikstas|koslajamas|cietas|apvalkotas|putojosas|sukajamas)\s+)*(?:kapsulas|kaps|capsules|tabletes|tabl|pastilas|zelejkonfektes|gumijas konfektes|supozitoriji|pacinas|maisini|ampulas|plaksteri|salvetes|prezervativi))(?![\p{L}\d])/gu;
  private readonly pharmacyDevice = /^(?:b[.\s]*well|evolu|omron|microlife)\b.*\b(?:termometrs|tonometrs|asinsspiediena meritajs)\b/;
  private readonly pharmacyDeviceModel = /\b(?:med|pro|wf|wt|th|dmt|bp|m)[\p{Pd}\s]*\d+\b|^evolu\b.*\b(?:soft|simple|livo|automatic)\b/u;
  private readonly pharmacyContainer = /\b(ampul(?:as|a|u)|pudelit(?:es|e|u))\b/g;
  private readonly pharmacyForms: readonly (readonly [RegExp, string])[] = [
    [/\b(?:kapsul(?:as|a|u)|kaps|capsules?)\b/g, 'capsule'],
    [/\b(?:tablet(?:es|e|u)|tabl)\b/g, 'tablet'],
    [/\bpastil(?:as|a|u)\b/g, 'pastille'],
    [/\b(?:zelejkonfektes|gumijas konfektes|zelejas zivtinas)\b/g, 'gummy'],
    [/\bpulveris\b/g, 'powder'],
    [/\bsuspensij(?:a|as)\b/g, 'suspension'],
    [/\bsirups\b/g, 'syrup'],
    [/\bpilieni\b/g, 'drops'],
    [/\b(?:sprejs|spray|aerosols)\b/g, 'spray'],
    [/\bgels\b/g, 'gel'],
    [/\bkrems\b/g, 'cream'],
    [/\bziede\b/g, 'ointment'],
    [/\bplaksteri?s?\b/g, 'plaster'],
    [/\bsupozitoriji\b/g, 'suppository'],
    [/\bgranulas\b/g, 'granules'],
  ];
  // A strength per millilitre or gram ("200 mg/5 ml", "50mg/g"), not a pack size.
  private readonly pharmacyConcentration = /(?<![\p{L}\d.])(\d+(?:\.\d+)?)\s*(mg|mcg|μg|ug|g)\s*\/\s*(\d+(?:\.\d+)?)?\s*(ml|g)(?![\p{L}\d])/gu;
  // A dose only some shops give ("1000mg", "500mg EPA/250mg DHA").
  private readonly pharmacyDose = /(?<![\p{L}\d.])(\d+(?:\.\d+)?)\s*(mg|mcg|μg|ug)(?:\s+(epa|dha))?(?![\p{L}\d])/gu;
  private readonly pharmacyStrength = new RegExp(`${this.pharmacyConcentration.source}|${this.pharmacyDose.source}`, 'gu');
  // "Ar augļu garšu", "(dabīga garša)", "persiku-mango garšu", "Ar Apelsīnu un Citrona Garšu".
  private readonly pharmacyFlavor = /(?:\bar\s+)?(\p{L}+(?:\s*-\s*\p{L}+|\s+un\s+\p{L}+)?)\s+gars(?:u|a|as)\b/gu;
  // English flavour words some brands keep in the product name ("Lysi Omega-3 Lemon").
  private readonly pharmacyEnglishFlavors = new Map([['lemon', 'citron'], ['orange', 'apelsin']]);
  // Flavours named without "garšu" ("apelsīnu suspensija").
  private readonly pharmacyFlavorWords = /\b(?:apelsinu|citronu|zemenu|avenu|kirsu|mellenu)\b/g;
  private readonly pharmacyFishOil = /\b(?:zivju ell(?:a|as|u)|fish oil)\b/g;
  private readonly pharmacyNoise = /\b(?:mikstas|koslajamas|cietas|apvalkotas|arstnieciskais|iekskigai lietosanai|iekskigi lietojama skiduma pagatavosanai|izsmidzinams (?:lidzeklis|skidrums)|pacin(?:as|a)|taukskab(?:es|em)|uztura bagatinataj(?:s|i)|vit(?:amin(?:s|i|u|iem)?)?)\b/g;
  private readonly pharmacyTitleAliases: readonly (readonly [RegExp, string])[] = [
    // The percentage-to-strength conversions apply to the named formulations.
    [/^(fluditec(?: sirups)?)\s+2\s*%/, '$1 20 mg/ml'],
    [/^(fluditec(?: sirups)?)\s+5\s*%/, '$1 50 mg/ml'],
    [/^fenistil gels\s+0\.1\s*%/, 'fenistil gels 1 mg/g'],
    [/^fenistil\s+0\.1\s*%(?=[\s,]+gels\b)/, 'fenistil 1 mg/g'],
    [/^(otrivin(?: menthol)?(?: deguna (?:aerosols|pilieni))?)\s+0\.1\s*%/, '$1 1 mg/ml'],
    [/^(otrivin(?: deguna (?:aerosols|pilieni))?)\s+0\.05\s*%/, '$1 0.5 mg/ml'],
    [/^otrivin menthol deguna aerosols(?=,?\s+\d+(?:\.\d+)?\s*ml\b)/, 'otrivin menthol 1 mg/ml deguna aerosols'],
    [/^acc (100|200)(?=\s+pulveris\b)/, 'acc $1 mg'],
    [/^(acc (?:100|200)\s*mg)\s+pacinas\b/, '$1 pulveris pacinas'],
    [/^(flavamed (?:15|30)\s*mg\s*\/\s*5\s*ml)\s+skidums iekskigai lietosanai\b/, '$1 sirups'],
    [/^((?:kreon|mezym)\s+\d{1,2})\s+(\d{3})(?=\s*v\b)/, '$1$2'],
    [/^((?:kreon|mezym) \d{4,5}) v\b/, '$1'],
    [/^(magnesium diasporal) (295\.7|400)(?!\s*mg\b)(?=\s|\()/, '$1 $2 mg'],
    [/^(magnesium diasporal extra direkt) 400(?=\s+\(magnijs\)|\s+apelsinu|[,\s]+n\d)/, '$1 400 mg'],
    [/^(formula vitale c(?: vitamins)?) 1000(?=\s+prolong\b)/, '$1 1000 mg'],
    [/^nateo d forte(?=\s+pilieni\b)/, 'nateo d forte 1000 sv'],
    [/^(liveo pilieni (?:pienskabo un bifidobakteriju )?)suspensija ella\b/, '$1ella'],
  ];
  private readonly pharmacyNeedsStrength = /^(?:fluditec|otrivin(?: menthol)?(?: deguna)?)$/;
  private readonly pharmacyNameAliases: readonly (readonly [RegExp, string])[] = [
    [/\bolimplabs\b/g, 'olimp labs'],
    [/^ap\b/, 'aptiekas produkcija'],
    [/\bztv\b/g, 'zentiva'],
    [/\bmoller\b/g, 'mollers'],
    [/\bvp ?lab(?:oratory)?\b/g, 'vplab'],
    [/\bnutricia (?=nutridrink\b)/g, ''],
    // Plain Möller's fish oil is their Omega-3 oil, which some shops name in full.
    [/^mollers$/, 'mollers omega 3'],
    [/^ibumax ibuprofens?$/, 'ibumax'],
    [/^neo angin (?:sukajamas )?bez cukura(?: sukajamas)?$/, 'neo angin bez cukura'],
    [/^deep relief gel$/, 'deep relief'],
    [/^livol multi (?:family )?visai gimenei$/, 'livol multi family'],
    [/^liveo kids maisini$/, 'liveo kids'],
    [/^bioderma atoderm nutritive(?: (?:barojoss|sejas))?$/, 'bioderma atoderm nutritive'],
    [/^bioderma sebium hydra(?: sejas)?$/, 'bioderma sebium hydra'],
    [/^eucerin (?:attiros[as]? )?(?:sejas )?toniks dermatoclean$/, 'eucerin dermatoclean toniks'],
    [/^eucerin dermatoclean sejas toniks$/, 'eucerin dermatoclean toniks'],
    [/\bcumlaude lab\b/g, 'cumlaude'],
    [/\blifestyles? (?=(?:prezervativi )?skyn\b)/g, ''],
    [/\bskyn original\b/g, 'skyn'],
    [/^bioderma (?:(?:dusas|attirosa) ella(?: loti sausai adai)? )?atoderm huile de douche(?: (?:attirosa|dusas) ella)?$/, 'bioderma atoderm huile de douche'],
    [/^bioderma atoderm gel douche dusas zeleja$/, 'bioderma atoderm dusas zeleja'],
    [/^bioderma (?:saules aizsargkrems )?photoderm spot age spf50\+(?: saules aizsarglidzeklis)?$/, 'bioderma photoderm spot age spf50+'],
    [/^la roche posay (?:atjaunojoss )?(?:roku )?cicaplast mains(?: roku)?$/, 'la roche posay cicaplast mains'],
    [/^la roche posay mitrinoss sejas jutigai adai toleriane sensitive$/, 'la roche posay toleriane sensitive sejas'],
    [/^(placenta xivitae\b.*?)\bar (?:biotehnologisko )?placentu (?=(?:matu izkrisanas noversanai|pret matu izkrisanu)\b)/, '$1'],
    [/^(babe (?=.*\bpediatric\b).*?)\s+(?:bernu|berniem)\b/, '$1'],
    [/^bubchen bernu sliktiem laika apstakliem$/, 'bubchen sliktiem laika apstakliem'],
    [/\brepair and protect\b/g, 'repair protect'],
    [/^aptamil pepti syneo piena maisijums no dzimsanas$/, 'aptamil pepti syneo no dzimsanas'],
    [/^(testera\b.*?)\b(?:atrai noteiksanai|atrais noteiksanas|noteiksanas)\b/, '$1'],
    [/^lauma medical saturosa josta mugurai(?: mod 111)? (xs|s|m|l|xl|xxl)(?: izmers)?$/, 'lauma medical saturosa josta mugurai mod 111 $1'],
  ];
  // Words that do not tell one product from another on their own, including
  // active substances that several makers sell ("Paracetamol 500 mg N20").
  private readonly pharmacyDescriptiveWords = new Set([
    'omega', 'ar', 'un', 'premium', 'forte', 'strong', 'extra', 'plus', 'max', 'super',
    'paracetamol', 'paracetamols', 'paracetamolum', 'ibuprofen', 'ibuprofens', 'ibuprofenum',
    'magnijs', 'magnija', 'cinks', 'cinka', 'kalcijs', 'kalcija', 'dzelzs', 'melatonins', 'kolagens',
  ]);

  supportsShop(id: number): boolean {
    return isShopOfType(id, 'grocery') || isShopOfType(id, 'spirit') || isShopOfType(id, 'pharmacy');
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
    for (const bucket of similarBuckets.values()) {
      this.matchMissingBrand(bucket, matches);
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

    const spirit = isShopOfType(product.id, 'spirit');
    // Alcohol shops use uppercase GB for gift box, including after an age ("Torres 10 GB"),
    // and stars for brandy grades ("Metaxa 5*" / "Metaxa 5 zv.", not a multipack "4*0,5 L").
    const sourceTitle = spirit
      ? product.name.replace(/\bGB\b/g, 'giftbox').replace(/(\d)\s*\*+(?!\s*\d+(?:[.,]\d+)?\s*(?:l|ml|cl)\b)/gi, '$1 zv ')
      : product.name;
    const title = sourceTitle
      // Apostrophes come in many forms ("Daniel's", "Daniel’s", "Daniel´s", "Daniel‘s").
      // Drop them before NFKD, which would turn the acute accent ´ into a space.
      .replace(/(?<=\p{L})['’ʼ`´‘′](?=\p{L})/gu, '')
      .normalize('NFKD')
      .toLowerCase()
      .replace(/\p{M}/gu, '')
      // An egg housing code can appear directly before the carton count.
      .replace(/\b(?:nr|no)\.?\s*([0-3]),(?=\s*\d+\s*(?:gab|gb)\b)/g, 'nr $1 ')
      .replace(/(?<=\d),(?=\d)/g, '.');
    if (isShopOfType(product.id, 'pharmacy')) {
      return this.identifyPharmacy(product, title);
    }
    const grocery = isShopOfType(product.id, 'grocery');
    if (grocery && this.diaperBrands.test(title) && this.diaperWord.test(title)) {
      return this.identifyDiaper(product, title);
    }
    const babyFood = grocery && this.babyFoodBrands.test(title) && this.babyFoodTypes.test(title);
    // An age glued to a word: "TUTTELI 4 Junior24+", "Frisolac Gold Pep Ac0-12 mēn.", "gran.6m.+".
    const babyTitle = babyFood
      ? title.replace(/(?<=[\p{L}.,])(?=\d{1,2}\s*(?:\+|[-–]\s*\d|m\b|men))/gu, ' ')
      : title;
    const ages = babyFood ? new Set(Array.from(babyTitle.matchAll(this.babyFoodAge),
      ([, fromMonths, years, months, startMonths, fromYears]) => years || fromYears
        ? Number(years ?? fromYears) * 12
        : Number(fromMonths ?? months ?? startMonths ?? 0))) : undefined;
    if (ages && ages.size > 1) {
      return null;
    }
    const household = grocery ? this.readHouseholdPack(title) : undefined;
    if (household === null) {
      return null;
    }
    let packTitle = babyFood ? babyTitle.replace(this.babyFoodAge, ' ') : household?.title ?? title;
    if (grocery) {
      // "Kafijas krējums 10gx10gab." is "10x10g".
      packTitle = packTitle.replace(/(\d+(?:\.\d+)?)\s*(g|ml)\s*x\s*(\d+)\s*(?:gab|gb)\b\.?/g, '$3x$1$2')
        // "Ievārījums Spilva apelsīnu 380gr".
        .replace(/(?<=\d)\s*gr\b\.?/g, 'g')
        // A deposit or can mark glued to the volume: "0,5LD", "0,568Lsk.D"; a wine vintage: "Pinot Grigio '19".
        .replace(/(\d\s*(?:ml|l))(?=(?:sk|st|d)\b)/g, '$1 ')
        .replace(/(?<!\S)['’`]\d{2}\b/g, ' ')
        // Net and drained weight without the second unit: "Marinēti pipari 330g/150".
        .replace(/(\d+(?:\.\d+)?\s*g)\s*\/\s*(\d+(?:\.\d+)?)(?![\d.]|\s*(?:g|kg|ml|l)\b)/g, '$1/$2g')
        // A count after the weight: "Suņu konservi Pedigree junior 100gx4".
        .replace(/(\d+(?:\.\d+)?)\s*(g|ml)\s*x\s*(\d+)\b(?!\s*(?:g|ml|kg|l|gab|gb)\b)/g, '$3x$1$2')
        // A pack written onto the last word: "Sarkanā samta kūka400g".
        .replace(/(?<=\p{L}{3})(?=\d+(?:\.\d+)?(?:kg|g|ml|l)\b)/gu, ' ');
    }
    const packs = Array.from(packTitle.matchAll(this.pack));
    if (packs.length > 2) {
      return null;
    }
    const pack = packs[0] && this.readPack(packs[0]);
    if (packs.length && !pack) {
      return null;
    }

    const unpackedTitle = packTitle.replace(this.pack, ' ');
    let name = this.normalizeNameWords(unpackedTitle);
    if (spirit) {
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
    if (babyFood) {
      name = this.normalizeBabyFood(name);
    }
    for (const [pattern, replacement] of this.groceryWording) {
      name = name.replace(pattern, replacement);
    }
    if (/\bmatu kr(?:asa)?\b/.test(name)) {
      const line = this.hairDyeLines.find(([pattern]) => pattern.test(name))?.[1];
      const shade = name.replace(/\bnr (?=\d)/g, '')
        .match(/(?<![\d.])\d{1,3}(?:\.\d{1,2})?(?: \d{1,3}(?:\.\d{1,2})?){0,2}(?![\d.])/);
      if (line && shade) {
        name = `matu krasa ${line} ${shade[0]}`;
      }
    }
    // Details only one shop may mention: sliced bread, UHT milk, drinking yogurt.
    const details: {
      sliced?: 'yes';
      uht?: 'yes';
      drinkable?: 'yes';
      processing?: string;
      refined?: 'yes' | 'no';
      roasted?: 'yes';
      carbonation?: string;
      wineColour?: string;
      gender?: string;
    } = {};
    name = name
      .replace(/\b(?:sagriezt(?:a|s|i)|sagriez|sagr)\b/g, () => {
        details.sliced = 'yes';
        return ' ';
      })
      .replace(/\buht\b/g, () => {
        details.uht = 'yes';
        return ' ';
      })
      .replace(/\bdzeramais (?=jogurts\b)/g, () => {
        details.drinkable = 'yes';
        return ' ';
      });
    if (pack?.unit === 'g') {
      name = name.replace(/\bsk\b/g, 'skeles');
    }
    // Nuts and seeds: "Saulespuķu sēklas Fishka grauzd. ar sāli" / "FISHKA ar sāli", "sālīti" / "ar sāli".
    if (this.nutsAndSeeds.test(name)) {
      name = name
        .replace(/\b(?:krasni )?(?:grauzdet\p{L}*|grauzd|grauz|gr|cept(?:i|as|s|a|ie))\b/gu, () => {
          details.roasted = 'yes';
          return ' ';
        })
        .replace(/\b(?:ar )?salit(?:i|as|s|a|ie)\b/g, 'ar sali');
    }
    // Drinks: "Gāzēts dzēriens 7UP" / "Gāz.dzēriens 7UP", "Avota ūdens LIELBĀTA negāzēts" / "Avota ūdens Lielbāta".
    if (pack?.unit === 'ml') {
      const carbonation = new Set<string>();
      for (const [pattern, kind] of this.carbonation) {
        name = name.replace(pattern, () => {
          carbonation.add(kind);
          return ' ';
        });
      }
      if (carbonation.size > 1) {
        return null;
      }
      details.carbonation = carbonation.values().next().value;
    }
    // Wine: "B.v. Doppio Passo Pinot Grigio" / "Vīns DOPPIO PASSO PINOT GRIG", "Mucho Mas White" / "MUCHO MAS balts".
    if (this.wineWords.test(name)) {
      const colours = new Set<string>();
      for (const [pattern, colour] of this.wineColours) {
        name = name.replace(pattern, (word) => {
          colours.add(colour);
          return /^(?:balts|baltais|white|wht|sarkans|sarkanais|red)$/.test(word) ? ' ' : 'vins';
        });
      }
      if (colours.size > 1) {
        return null;
      }
      details.wineColour = colours.values().next().value;
    }
    // Toiletries for men or women: "Dušas želeja vīr. Nivea Men Total Relax" / "NIVEA Men Total Relax".
    if (this.toiletries.test(name)) {
      const genders = new Set<string>();
      name = name
        .replace(/\b(?:for men|men|vir|virie\p{L}*)\b/gu, () => {
          genders.add('men');
          return ' ';
        })
        .replace(/\b(?:for women|women|siev\p{L}*)\b/gu, () => {
          genders.add('women');
          return ' ';
        });
      if (genders.size > 1) {
        return null;
      }
      details.gender = genders.values().next().value;
    }
    if (this.cookingOil.test(name)) {
      const refinement = new Set<'yes' | 'no'>();
      for (const [pattern, refined] of this.oilRefinement) {
        name = name.replace(pattern, () => {
          refinement.add(refined);
          return ' ';
        });
      }
      if (refinement.size > 1) {
        return null;
      }
      details.refined = refinement.values().next().value;
    }
    if (this.sausageWords.test(name)) {
      const methods = new Set<string>();
      for (const [pattern, method] of this.sausageProcessing) {
        name = name.replace(pattern, () => {
          if (method) {
            methods.add(method);
          }
          return ' ';
        });
      }
      if (methods.size > 1) {
        return null;
      }
      details.processing = methods.values().next().value;
      name = name.replace(/\b(?:skeles|skel)\b/g, () => {
        details.sliced = 'yes';
        return ' ';
      });
      // "Puskūpināta Dāņu Salami desa": the sausage type already says "desa".
      if (/\b(?:salami|servelade|fuet\p{L}*)\b/u.test(name)) {
        name = name.replace(/\bdesa\b/g, ' ');
      }
    }
    // Herring fillets in a sauce are marinated whether or not the shop says so.
    if (/\bsilk\p{L}*\b/u.test(name)) {
      name = name.replace(/\bmarin(?:et\p{L}*)?\b/gu, ' ');
    }
    // "Gardmaize" already says it is bread: "Maize Gardmaize senču".
    if (/\b\p{L}{3,}maize\b/u.test(name)) {
      name = name.replace(/\bmaize\b/g, ' ');
    }

    const additional = packs.length === 2 && pack
      ? this.readAdditionalMeasure(packTitle, name, pack, packs)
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
    const weighed = !pack && this.isWeighedGrocery(product, name);
    // A toothbrush is one item whether or not the shop adds "1gab.".
    const onePiece = pack?.unit === 'pieces' && pack.count === 1 && pack.amount === 1000;
    const singleItem = (!pack || onePiece) && this.grocerySingleItems.test(name);
    if (!pack && !weighed && !singleItem) {
      return null;
    }

    const packaging = new Set<string>();
    if (weighed) {
      name = name.replace(/\b(?:kg|sver(?:ams|ama|ami)?|sv)\b/g, ' ')
        .replace(this.weighedPackaging, () => {
          packaging.add('prepacked');
          return ' ';
        });
    }
    // Maxima marks bottles with a deposit: "Ledus tēja NESTEA persiku 1,5L D".
    if (pack?.unit === 'ml') {
      name = name.replace(/\s+d\s*$/, '');
    }
    if (pack?.unit === 'ml' && this.groceryBeverages.test(name)) {
      name = name
        .replace(/\b(?:sk|skd|skard(?:a|ene)?)\b/g, () => {
          packaging.add('tin');
          return ' ';
        })
        .replace(/\bpet\b/g, () => {
          packaging.add('pet');
          return ' ';
        })
        .replace(/\b(?:stikla\b(?!\s+pud)|st\b)/g, () => {
          packaging.add('glass');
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
    let percentage = percentages.length === 1 ? percentages[0][1] : undefined;
    if (percentage !== undefined) {
      name = name.replace(this.percentage, ' ');
    }
    // Fat-free and skimmed: "Beztauku kefīrs 0,08%" / "Kefīrs beztauku 0%", "Vājpiena biezpiens 0,5%" / "Biezpiens 0,5%".
    if (percentage !== undefined && Number(percentage) <= 0.5) {
      percentage = 'up to 0.5';
      name = name.replace(/\b(?:beztauku|vajpiena)\b/g, ' ');
    }
    // "Alus Leffe Blonde 0%" is "Alus LEFFE Blonde bezalk. 0%".
    if (percentage === 'up to 0.5' && /\b(?:alus|medalus|sidrs|vins|kokteilis)\b/.test(name)
      && !/\bbezalkoholiskais\b/.test(name)) {
      name = `${name} bezalkoholiskais`;
    }
    if (percentage === '9' && /\bbiezpiens\b/.test(name)) {
      name = name.replace(/\bpilnpiena\b/g, ' ');
    }
    const numbers = /\bolas\b/.test(name) ? [] : Array.from(name.matchAll(this.productNumber));
    const productNumber = numbers.length === 1 ? numbers[0][1] : undefined;
    if (productNumber !== undefined) {
      name = name.replace(this.productNumber, ' ');
      // Italpasta numbers its shapes, which shops name in Italian or Latvian ("Nr.51 Chifferini" / "Nr.51 Radziņi").
      if (/\bitalpasta\b/.test(name)) {
        name = `makaroni italpasta nr${productNumber}${/\bpilngraudu\b/.test(name) ? ' pilngraudu' : ''}`;
      }
    }

    const nameWords: string[] = name.match(/\p{L}+/gu) ?? [];
    const hasSpecificName = nameWords.some((word) => word.length > 2 && !this.descriptiveWords.has(word))
      || (nameWords.includes('baltais') && (nameWords.includes('piens') || nameWords.includes('kefirs')));
    if (nameWords.length < 2 || !hasSpecificName) {
      return null;
    }
    const tokens = this.nameTokens(name);
    const basis = additional?.pack ?? (singleItem ? undefined : pack) ?? (weighed ? 'perKg' : 'perPiece');
    return {
      product,
      key: JSON.stringify(['product', tokens, basis]),
      kind: 'product',
      tokens,
      similarityKey: JSON.stringify(['product', basis]),
      brandWords: grocery ? this.brandWords(product.name) : undefined,
      unitPrice: this.unitPrice(product),
      variant: {
        ...details,
        packaging: packaging.values().next().value,
        volume: additional?.volume,
        pieces: additional?.pieces,
        drainedWeight: additional?.drainedWeight,
        percentage,
        productNumber,
        babyAgeMonths: ages?.values().next().value,
        layers: household?.layers,
        washes: household?.washes,
      },
    };
  }

  private isWeighedGrocery(product: ProductDto, name: string): boolean {
    const unitPrice = typeof product.pricePerUnit === 'string' ? product.pricePerUnit.trim() : '';
    const pricePerKg = /\/\s*kg\s*$/i.test(unitPrice);
    return this.weighedGroceryTypes.test(name) && this.weighedGroceryBrands.test(name)
      && (/\bkg\b/.test(name)
        ? !unitPrice || pricePerKg
        : (this.weighedPackaging.test(name) || this.weighedMarker.test(name)) && pricePerKg);
  }

  private normalizeBabyFood(name: string): string {
    if (!/\bbez\b/.test(name)) {
      name = name.replace(/\b(?:ar|un)\b/g, ' ');
    }
    // "Biezenis Rūdolfs Brokoļu zīd. no 4m.", "Biezenis burciņā", "Rīsu putra Holle mazuļiem", "Smūtijs SEMPER".
    name = name.replace(/\b(?:zid|zidainiem|vecuma|mazuliem|burcina)\b/g, ' ')
      .replace(/\bsmutijs\b/g, 'biezsula');
    // Milupa porridge is made with milk unless it says otherwise.
    if (/\bmilupa\b/.test(name)) {
      name = name.replace(/\bpiena (?=.*\bputra\b)|(?<=\bputra\b.*)\bpiena\b/g, ' ');
    }
    if (/\brudolfs\b/.test(name)) {
      name = name.replace(/\bbiezsula\b/g, 'sula')
        .replace(/\b(jera|cala|liellopa) g\b/g, '$1 gala');
    }
    return name.replace(/\bstrogonovs\b/g, 'stroganovs');
  }

  private readHouseholdPack(title: string): { title: string; layers?: number; washes?: number } | null | undefined {
    if (this.paperProducts.test(title)) {
      const layers = new Set(Array.from(title.matchAll(this.paperLayers), ([, count]) => Number(count)));
      if (layers.size > 1) {
        return null;
      }
      return {
        title: title.replace(this.paperLayers, ' ').replace(this.paperRolls, ' $1 gab '),
        layers: layers.values().next().value,
      };
    }
    if (!this.washingProducts.test(title)) {
      return undefined;
    }
    const washes = new Set(Array.from(title.matchAll(this.washingCount), ([, count]) => Number(count)));
    if (washes.size > 1) {
      return null;
    }
    const [count] = washes;
    const cleaned = title.replace(this.washingCount, ' ').replace(/(?<=\p{L})(\d+\s*(?:gab|gb)\b)/gu, ' $1');
    const solidDoses = /\b(?:kapsulas|kaps|tabletes|tab)\b/.test(cleaned);
    const packs = solidDoses ? Array.from(cleaned.matchAll(this.pack), (match) => this.readPack(match)) : [];
    const [listedPack] = packs;
    if (count !== undefined && listedPack?.unit === 'pieces' && listedPack.count * listedPack.amount !== count * 1000) {
      return null;
    }
    return {
      title: count !== undefined && solidDoses && !packs.length ? `${cleaned} ${count}gab` : cleaned,
      washes: count,
    };
  }

  private identifyDiaper(product: ProductDto, title: string): ProductMatchCandidate | null {
    const weights = Array.from(title.matchAll(this.diaperWeight));
    if (weights.length > 1) {
      return null;
    }
    const packTitle = title.replace(this.diaperWeight, ' ');
    const packs = Array.from(packTitle.matchAll(this.pack));
    const pack = packs[0] && this.readPack(packs[0]);
    if (packs.length !== 1 || pack?.unit !== 'pieces') {
      return null;
    }

    const name = this.normalizeNameWords(packTitle.replace(this.pack, ' ').replace(/(\d)\s*\+/g, '$1 plus'))
      .replace(this.diaperWord, (word) => word.startsWith('autin') ? 'autinbiksites' : 'biksites')
      .replace(/\b(?:s|izmers) (?=\d\b)/g, '')
      .replace(/\bpampers (?:prem|pc)\b/g, 'pampers premium care');
    if (!/\b(?:[0-9]|midi|maxi|mini|xl|xxl|newborn)\b/.test(name)) {
      return null;
    }

    const weight = weights[0];
    const sizeRange = weight ? {
      minimum: Number(weight[1] ?? weight[3]),
      maximum: weight[2] ? Number(weight[2]) : null,
    } : undefined;
    if (sizeRange && (!Number.isFinite(sizeRange.minimum)
      || (sizeRange.maximum !== null && (!Number.isFinite(sizeRange.maximum) || sizeRange.maximum < sizeRange.minimum)))) {
      return null;
    }
    const valuePack = /\b(?:vp|value pack)\b/;
    const titleWithoutPackType = name.replace(valuePack, ' ');
    return {
      product,
      key: JSON.stringify(['diaper', this.nameTokens(titleWithoutPackType), pack]),
      kind: 'product',
      sizeRange,
      variant: { packaging: valuePack.test(name) ? 'value' : undefined },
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
    if (/\b(?:long drink|gin (?:ar |un |and )?tonic)\b/.test(name)) {
      types.add('cocktail');
    }
    let flavourOnly = false;
    for (const [pattern, type] of this.drinkTypes) {
      // In a cocktail name, a spirit such as gin can identify the recipe.
      if (types.has('cocktail') && !flavourOnly && type !== 'cocktail') {
        continue;
      }
      // A spirit named in a light drink is its flavour: "MIX ORIGINAL Gin & Mango 4%".
      if (strength < 15 && this.spiritTypes.has(type)) {
        if (name.search(pattern) >= 0 && !types.has('cocktail')) {
          types.add('cocktail');
          flavourOnly = true;
        }
        continue;
      }
      name = name.replace(pattern, () => {
        types.add(type);
        return ' ';
      });
    }
    // "Salitos Tequila alus": a named beer or cider with a spirit flavour is that beer or cider.
    if (flavourOnly && types.size > 1) {
      types.delete('cocktail');
    }
    // "Liķieris Shanky's Whip Black Whiskey", "Cherry Vodka Liqueur": a liqueur made with a spirit.
    if (types.size === 2 && types.has('liqueur') && [...types].some((type) => this.spiritTypes.has(type))) {
      types.clear();
      types.add('liqueur');
    }
    const packages = new Set<string>();
    for (const [pattern, format] of this.alcoholPackaging) {
      name = name.replace(pattern, () => {
        packages.add(format);
        return ' ';
      });
    }
    const giftBoxMaterials = new Set<string>();
    // Keep gift-box and plain-bottle identities distinct.
    name = name.replace(this.alcoholGiftBox, (_match, material: string | undefined) => {
      if (material) {
        giftBoxMaterials.add(material);
      }
      return ' giftbox ';
    });
    if (types.size > 1 || packages.size > 1 || giftBoxMaterials.size > 1) {
      return null;
    }

    name = name.trim().replace(/\s+/g, ' ');
    for (const [pattern, replacement] of this.alcoholNameAliases) {
      name = name.replace(pattern, replacement).trim();
    }
    // Jim Beam Black at 45% carries the seven-year age statement.
    if (strength === 45 && name === 'jim beam black') {
      name = 'jim beam black 7 yo';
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
      variant: {
        drinkType: types.values().next().value,
        packaging: packages.values().next().value,
        giftBoxMaterial: giftBoxMaterials.values().next().value,
      },
    };
  }

  /** Match the branded product and pack while preserving strength and formulation details. */
  private identifyPharmacy(product: ProductDto, title: string): ProductMatchCandidate | null {
    for (const [pattern, replacement] of this.pharmacyTitleAliases) {
      title = title.replace(pattern, replacement);
    }

    const strengths = [...title.matchAll(this.pharmacyStrength)];
    if (strengths.some(([, , , per]) => per !== undefined && Number(per) === 0)) {
      return null;
    }
    const doses = strengths.map(([, amount, unit, per, perUnit, dose, doseUnit, part]) => {
      if (perUnit) {
        return `${this.pharmacyMilligrams(amount, unit) / Number(per ?? 1)}mg/${perUnit}`;
      }
      return `${this.pharmacyMilligrams(dose, doseUnit)}mg${part ? ` ${part}` : ''}`;
    });
    const text = title.replace(this.pharmacyStrength, ' ');
    const volumes = Array.from(text.matchAll(this.pack)).filter((match) => this.readPack(match)?.unit !== 'pieces');
    const explicitCounts = Array.from(text.matchAll(this.pharmacyCount), ([, n, pieces]) => Number(n ?? pieces));
    const itemCount = !explicitCounts.length;
    const counts = itemCount ? Array.from(text.matchAll(this.pharmacyItemCount), ([, items]) => Number(items)) : explicitCounts;
    const forms = new Set<string>();
    for (const [pattern, form] of this.pharmacyForms) {
      if (pattern.test(text)) {
        forms.add(form);
      }
      pattern.lastIndex = 0;
    }
    // Combined packs ("28 tabletes un 28 kapsulas") and unclear sizes stay on their own.
    if (volumes.length > 1 || counts.length > 1 || forms.size > 1) {
      return null;
    }
    const volume = volumes[0] && this.readPack(volumes[0]);
    // These named devices are sold individually. An inferred count requires an exact name match.
    const singleDevice = !counts.length && !volume && this.pharmacyDevice.test(text) && this.pharmacyDeviceModel.test(text);
    const [count = singleDevice ? 1 : undefined] = counts;
    let pack: ProductPack;
    if (volume) {
      if (count !== undefined && volume.count !== 1) {
        return null;
      }
      pack = { ...volume, count: count ?? volume.count };
    } else if (count) {
      pack = { unit: 'pieces', count: 1, amount: count * 1000 };
    } else {
      return null;
    }

    let name = text.replace(this.pack, ' ');
    name = itemCount ? name.replace(this.pharmacyItemCount, ' $2 ') : name.replace(this.pharmacyCount, ' ');
    if (forms.has('drops') || forms.has('spray')) {
      name = name.replace(/\b((?:pilieni|aerosols|sprejs)[\s,]*(?:iekskigai lietosanai[\s,]*)?)skidums\b/g, '$1');
    }
    const flavors = new Set(Array.from(name.matchAll(this.pharmacyFlavor), ([, words]) => words
      .split(/[\s-]+/)
      .filter((word) => word !== 'un')
      .map((word) => word.replace(/(?:as|us|is|es|a|u|i|e|s|o)$/, (ending) => word.length - ending.length >= 3 ? '' : ending))
      .sort()
      .join(' ')));
    name = name
      .replace(this.pharmacyFlavor, ' ')
      .replace(/\b(?:lemon|orange)\b/g, (word) => {
        flavors.add(this.pharmacyEnglishFlavors.get(word)!);
        return ' ';
      })
      .replace(this.pharmacyFlavorWords, (word) => {
        flavors.add(word.slice(0, -1));
        return ' ';
      });
    if (flavors.size > 1) {
      return null;
    }
    let fishOil: 'yes' | undefined;
    name = name.replace(this.pharmacyFishOil, () => {
      fishOil = 'yes';
      return ' ';
    });
    const containers = new Set<string>();
    name = name.replace(this.pharmacyContainer, (container) => {
      containers.add(container.startsWith('ampul') ? 'ampoule' : 'bottle');
      return ' ';
    });
    if (containers.size > 1) {
      return null;
    }
    for (const [pattern] of this.pharmacyForms) {
      name = name.replace(pattern, ' ');
    }
    // "Magne B6 (magnijs)": the active substance that some shops add in brackets.
    name = name.replace(/\((?:magnijs|magnija)(?:\s+b6)?\)/g, ' ');
    name = name
      .replace(this.pharmacyNoise, ' ')
      // International units: "4000SV", "SV4000", "2000 IU" all keep just the number.
      .replace(/\b(?:sv|iu|tv)\s*(?=\d)/g, ' ')
      .replace(/(?<=\d)\s*(?:sv|iu|tv)\b/g, ' ');
    // Keep vitamin names, stated percentages and SPF grades together.
    name = (name.match(/\bspf\s*\d+(?:\s*\+)?|(?<!\p{L})[a-z]\d{1,2}(?!\d)|\p{L}+|\d+(?:\.\d+)?(?:\s*%)?/gu) ?? [])
      .map((word) => word.replace(/\s+/g, ''))
      .join(' ');
    for (const [pattern, replacement] of this.pharmacyNameAliases) {
      name = name.replace(pattern, replacement);
    }
    // "Magnijs ar B6" / "Magnijs B6": "ar" (with) adds nothing here, while "bez" (without) stays.
    name = name.replace(/\bar\b/g, ' ').trim();

    const words = name.split(/\s+/).filter(Boolean);
    // A medicine is often just its brand with a dose or form ("NUROFEN 200 mg tabletes N12").
    if ((this.pharmacyNeedsStrength.test(name) && (!doses.length || !forms.size))
      || (words.length < 2 && !doses.length && !forms.size)
      || !words.some((word) => word.length > 2 && /^\p{L}+$/u.test(word) && !this.pharmacyDescriptiveWords.has(word))) {
      return null;
    }
    const tokens = this.nameTokens(name);
    return {
      product,
      key: JSON.stringify(['pharmacy', tokens, pack]),
      kind: 'pharmacy',
      tokens,
      similarityKey: singleDevice ? undefined : JSON.stringify(['pharmacy', pack]),
      variant: {
        form: forms.values().next().value,
        dose: doses.length ? doses.join(' + ') : undefined,
        flavor: flavors.values().next().value,
        fishOil,
        packaging: containers.values().next().value,
      },
    };
  }

  private pharmacyMilligrams(amount: string, unit: string): number {
    const value = Number(amount);
    if (unit === 'g') {
      return value * 1000;
    }
    return unit === 'mg' ? value : value / 1000;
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

    // Bakery packs such as "Burgeru maizītes 4gab. 300g": the weight is the pack, the count is a detail
    // only some shops give. Elsewhere (coffee capsules) a count with a weight stays ambiguous.
    const pieces = first.unit === 'pieces' ? first : second.unit === 'pieces' ? second : undefined;
    const weight = pieces === first ? second : first;
    const bakery = /\b(?:maiz\p{L}*|bulcin\p{L}*|baget\p{L}*|panini|rikas|kruasan\p{L}*|virtul\p{L}*|pita)\b/u.test(name);
    if (bakery && pieces && (weight.unit === 'g' || weight.unit === 'ml') && ['', '.', ','].includes(separator)) {
      return { pack: weight, pieces: pieces.amount / 1000 };
    }

    const preservedVegetable = /\b(?:gurki|gurkisi|tomati|kaposti|bietes|olivas|pupinas|zirnisi|kukuruza|pipari|peperoni|paprika|jalapeno|senes|sampinjoni|kabaci)\b/.test(name)
      && /\b(?:marineti|marinetas|skabeti|saliti|konserveti|konserveta)\b/.test(name);
    const preservedFish = /\b(?:silku|bretlinu) filej(?:a|as)\b/.test(name)
      || (/\b(?:tuncis|tunca|sardines)\b/.test(name) && /\b(?:sava sula|ella|konserveti|konservets)\b/.test(name));
    if ((preservedVegetable || preservedFish) && separator === '/' && first.unit === 'g' && second.unit === 'g'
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
      .replace(/\bkirbji\b/g, 'kirbis')
      .replace(/\bkaposts\b/g, 'kaposti')
      .replace(/\bkalis\b/g, 'kali')
      .replace(/\bseleriju\b/g, 'selerijas')
      .replace(/\bsakne\b/g, 'saknes')
      // Synonyms one shop adds: "Koriandrs Kinza", "Hurma Persimon".
      .replace(/\b(?:kinza|persimon)\b/g, ' ')
      .replace(/\blaims\b/g, 'laimi')
      .replace(/\bmelone\b/g, 'melones')
      .replace(/\bananass\b/g, 'ananasi')
      .replace(/\bfizalis\b/g, 'fizali')
      .replace(/\bkumkvats\b/g, 'kumkvati')
      .replace(/\bvinog\b/g, 'vinogas')
      .replace(/\b(?:mazie|mazas|mazs)\b/g, 'mini')
      .replace(/\b(?:asorti|maisijums)\b/g, 'mix')
      .replace(/\b(?:saldie kartupeli )?batates\b/g, 'kartupeli saldie')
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
      .replace(/\b(?:rimi|well done|extra line|kg|gab|gb|sveram(?:i|ie)|sver|kalibrs|faseti)\b/g, ' ')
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

  private readProduceSize(measure?: RegExpMatchArray, minimum?: RegExpMatchArray): ProductSizeRange | undefined {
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
    // Some shops always name the drink ("Pilsner Urquell, Alus") and others never do, so the
    // drink type separates offers only when two of them name different ones.
    const drinkTypes = new Set(bucket.map(({ variant }) => variant.drinkType).filter((type) => type !== undefined));
    for (const candidate of bucket) {
      if (candidate.sizeRange) {
        minimumSize = Math.max(minimumSize, candidate.sizeRange.minimum);
        maximumSize = Math.min(maximumSize, candidate.sizeRange.maximum ?? Infinity);
      }
      const details = Object.entries(candidate.variant).filter(([, value]) => value !== undefined);
      for (const [attribute, value] of details) {
        const previous = knownDetails.get(attribute);
        if (previous !== undefined && previous !== value) {
          detailsAgree = false;
        }
        knownDetails.set(attribute, value);
      }
      const key = JSON.stringify([
        details.filter(([attribute]) => attribute !== 'drinkType' || drinkTypes.size > 1),
        candidate.sizeRange,
      ]);
      const sameVariant = byVariant.get(key) ?? [];
      sameVariant.push(candidate);
      byVariant.set(key, sameVariant);
    }

    // Missing details can match only when every shop has one candidate and the
    // details that are present agree. Otherwise offers with the same details
    // (or with none at all) still match each other.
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
    // When a shop lists the same name with and without a detail ("izsmidzināms"), an offer with that
    // detail pairs with the one that has it.
    const inShop = (candidate: ProductMatchCandidate, shop: number) => {
      const all = similar.get(candidate)!.filter((other) => other.product.id === shop);
      const same = all.filter((other) => this.sameDetails(candidate, other, true));
      return all.length > 1 && same.length === 1 ? same : all;
    };
    const unmatched = () => bucket.filter((candidate) => !matches.has(candidate.product));

    // New groups among offers the first pass left on their own.
    const linked = new Map<ProductMatchCandidate, ProductMatchCandidate[]>();
    for (const candidate of unmatched()) {
      for (const other of similar.get(candidate)!) {
        const onlyEachOther = !matches.has(other.product)
          && inShop(candidate, other.product.id).length === 1
          && inShop(candidate, other.product.id)[0] === other
          && inShop(other, candidate.product.id).length === 1
          && inShop(other, candidate.product.id)[0] === candidate;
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
    if (a.strength !== b.strength) {
      if (a.strength === undefined || b.strength === undefined) {
        return false;
      }
      // Shops round wine to the half percent and beer to a few tenths. A light drink that neither
      // shop names (beer or wine: "Guinness Draught 4,1%" / "4.2%") gets the same rounding.
      const type = a.variant.drinkType ?? b.variant.drinkType;
      const wine = type === 'champagne' || type?.endsWith(' wine');
      const light = a.kind === 'alcohol' && type === undefined && Math.max(a.strength, b.strength) < 15;
      // A spirit at 37.5% is sometimes listed rounded to 38%.
      const rounded = a.kind === 'alcohol' && Math.min(a.strength, b.strength) >= 15
        && Math.round(a.strength) === Math.round(b.strength) && [a.strength, b.strength].some(Number.isInteger)
        && [a.strength, b.strength].some((strength) => strength % 1 === 0.5);
      // Wine may also be listed at another vintage's strength ("Frontera Cabernet Sauvignon 12%" / "13%").
      const [weaker, stronger] = [Math.min(a.strength, b.strength), Math.max(a.strength, b.strength)];
      const tolerance = wine || light
        ? (weaker >= 8 ? 1 : stronger >= 8 ? 0.5 : 0.3)
        : type === 'beer' || type === 'cider'
          ? (weaker >= 8 ? 0.5 : 0.3)
          : rounded ? 0.5 : 0;
      if (Math.abs(a.strength - b.strength) > tolerance + 1e-9) {
        return false;
      }
    }
    if (!this.variantsAgree(a, b)) {
      return false;
    }
    if (a.kind !== 'product') {
      // Alcohol flavours take Latvian endings too: "Koskenkorva Rabarberu" / "Rabarbers".
      return this.sameNameWords(a.tokens, b.tokens, a.kind === 'pharmacy', a.kind === 'alcohol');
    }
    if (this.sameNameWords(this.comparableWords(a.tokens, true), this.comparableWords(b.tokens, true), false, true)) {
      return true;
    }
    // "Pupiņu maisījums" / "Konservētas pupiņas": each drops a different kind of type word.
    const kindsA = new Set(a.tokens.map((token) => this.groceryFillerWords.get(token)).filter(Boolean));
    const kindsB = new Set(b.tokens.map((token) => this.groceryFillerWords.get(token)).filter(Boolean));
    if (kindsA.size && kindsB.size && ![...kindsA].some((kind) => kindsB.has(kind))) {
      return false;
    }
    const wordsA = this.comparableWords(a.tokens);
    const wordsB = this.comparableWords(b.tokens);
    if (this.sameNameWords(wordsA, wordsB, false, true)) {
      return true;
    }
    // One listing may add "Classic", "Premium" or "Original"; two different ones are different products.
    const [restA, describedA] = this.splitDescriptors(wordsA);
    const [restB, describedB] = this.splitDescriptors(wordsB);
    return describedA.length + describedB.length > 0 && (!describedA.length || !describedB.length)
      && restA.length >= 2 && restB.length >= 2
      && this.sameNameWords(restA, restB, false, true);
  }

  private splitDescriptors(words: readonly string[]): [string[], string[]] {
    const rest: string[] = [];
    const described: string[] = [];
    // "Piena šokolāde MILKA Choco Jelly" / "Šokolāde Milka Choco Jelly": dark and white chocolate say so.
    const chocolate = words.some((word) => /^sok(?:olad\p{L}*)?$/u.test(word));
    for (const word of words) {
      const descriptor = chocolate && word === 'piena'
        ? 'milk'
        : this.optionalDescriptors.find(([pattern]) => pattern.test(word))?.[1];
      if (descriptor) {
        described.push(descriptor);
      } else {
        rest.push(word);
      }
    }
    return [rest, described];
  }

  /** With `namedDrink`, a drink type only one of the two listings names does not count. */
  private sameDetails(a: ProductMatchCandidate, b: ProductMatchCandidate, namedDrink = false): boolean {
    const unnamed = namedDrink && (a.variant.drinkType === undefined || b.variant.drinkType === undefined);
    const details = (candidate: ProductMatchCandidate) => JSON.stringify(Object.entries(candidate.variant)
      .filter(([attribute, value]) => value !== undefined && !(unnamed && attribute === 'drinkType'))
      .sort(([x], [y]) => x.localeCompare(y)));
    return details(a) === details(b);
  }

  private variantsAgree(a: ProductMatchCandidate, b: ProductMatchCandidate): boolean {
    const variant = b.variant as Record<string, unknown>;
    return Object.entries(a.variant).every(([attribute, value]) =>
      value === undefined || variant[attribute] === undefined || variant[attribute] === value);
  }

  /** Grocery names compared loosely: "ar ķiršiem" / "ķiršu", and no "un". */
  private comparableWords(tokens: readonly string[], keepFiller = false): string[] {
    const words = [...new Set(tokens
      .filter((token) => token !== 'un' && token !== 'ar' && token !== 'and')
      .map((token) => token.startsWith('ar_') ? token.slice(3) : token))];
    if (keepFiller) {
      return words;
    }
    const named = words.filter((word) => !this.groceryFillerWords.has(word));
    return named.length >= 2 ? named : words;
  }

  /** A Latvian word without its ending: "kausēts" / "kausētais", "zemeņu" / "zemenēm". */
  private wordStem(word: string): string {
    return word.replace(/(?:ajiem|ajam|ajai|ajas|iem|ais|ajs|am|em|im|um|os|as|es|is|us|ai|ie|a|e|i|u|s|o)$/, '');
  }

  /** Listings that differ only by a producer one shop leaves out, with the same unit price or a known producer. */
  private matchMissingBrand(
    bucket: ProductMatchCandidate[],
    matches: Map<ProductDto, ProductMatchCandidate[]>,
  ): void {
    const open = bucket.filter((candidate) => candidate.kind === 'product' && candidate.tokens
      && !matches.has(candidate.product));
    if (open.length < 2) {
      return;
    }
    const withoutBrand = (branded: ProductMatchCandidate, plain: ProductMatchCandidate) => {
      const brand = branded.brandWords ?? [];
      const brandName = brand.join(' ');
      if (!brand.length || this.privateLabels.test(brandName) || brand.some((word) => plain.tokens!.includes(word))) {
        return false;
      }
      const rest = this.comparableWords(branded.tokens!.filter((token) => !brand.includes(token)));
      const plainWords = this.comparableWords(plain.tokens!);
      if (!this.variantsAgree(branded, plain) || !this.sameNameWords(plainWords, rest, false, true)) {
        return false;
      }
      const samePrice = branded.unitPrice !== undefined && plain.unitPrice !== undefined
        && Math.abs(branded.unitPrice - plain.unitPrice) <= Math.max(0.011, 0.015 * Math.max(branded.unitPrice, plain.unitPrice));
      // Otherwise the rest must still name the product (three words or a capitalised product line such as
      // "Saldskābmaize Kuršu"), and the producer must be one that shops leave out or the price close.
      const named = plainWords.length >= 3 || this.hasProductLine(plain.product.name);
      const closePrice = branded.unitPrice !== undefined && plain.unitPrice !== undefined
        && Math.abs(branded.unitPrice - plain.unitPrice) <= 0.2 * Math.max(branded.unitPrice, plain.unitPrice);
      return samePrice || (named && (this.omittedSuppliers.has(brandName) || closePrice));
    };
    const fits = (a: ProductMatchCandidate, b: ProductMatchCandidate) =>
      a.product.id !== b.product.id && (withoutBrand(a, b) || withoutBrand(b, a));
    const partners = (candidate: ProductMatchCandidate, shop: number) =>
      open.filter((other) => other.product.id === shop && fits(candidate, other));
    for (const candidate of open) {
      if (matches.has(candidate.product)) {
        continue;
      }
      for (const shop of new Set(open.map((other) => other.product.id))) {
        const [other, ...more] = partners(candidate, shop);
        if (other && !more.length && !matches.has(other.product)
          && partners(other, candidate.product.id).length === 1) {
          this.linkOffers([candidate, other], matches);
          break;
        }
      }
    }
  }

  /** A capitalised word after the first one, such as the product line in "Saldskābmaize Kuršu 375g". */
  private hasProductLine(name: string): boolean {
    const [, ...rest] = name.match(/[\p{L}][\p{L}'’.-]*/gu) ?? [];
    return rest.some((word) => /^\p{Lu}\p{Ll}{2,}/u.test(word));
  }

  /** Words in capitals that name the producer, as one shop writes them: "Torte Roko STABURADZE 750g". */
  private brandWords(name: string): string[] {
    const words = name.match(/[\p{L}\d'’&.-]+/gu) ?? [];
    const brand = words
      .filter((word) => /\p{L}{2}/u.test(word) && word === word.toUpperCase() && word !== word.toLowerCase())
      .map((word) => word.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '').replace(/['’]/g, ''))
      .flatMap((word) => word.match(/\p{L}+/gu) ?? [])
      .filter((word) => !this.brandStopWords.has(word))
      .flatMap((word) => word === 'sn' ? ['siera', 'nams'] : [word]);
    return [...new Set(brand)];
  }

  private unitPrice(product: ProductDto): number | undefined {
    const listed = typeof product.pricePerUnit === 'string' ? product.pricePerUnit.match(/(\d+(?:[.,]\d+)?)/) : null;
    const value = listed ? Number(listed[1].replace(',', '.')) : NaN;
    return Number.isFinite(value) && value > 0 ? value : undefined;
  }

  /**
   * True when every word pairs up with one word of the other name, either
   * equal or one starting with the other ("prod" / "produkts"). Numbers and
   * words under three letters must be equal, and at least one brand-like
   * word must be spelled the same in both.
   */
  private sameNameWords(a: readonly string[], b: readonly string[], pharmacy = false, grocery = false): boolean {
    if (a.length !== b.length) {
      return false;
    }
    const isGeneric = (word: string) => pharmacy
      ? this.pharmacyDescriptiveWords.has(word)
      : this.descriptiveWords.has(word) || this.alcoholDescriptiveWords.has(word);
    const sharesSpecificWord = a.some((word) => word.length > 2 && !isGeneric(word) && !/\d/.test(word)
      && (b.includes(word) || (grocery && word.length >= 4 && b.some((other) => other.length >= 4
        && this.wordStem(other) === this.wordStem(word) && this.wordStem(word).length >= 3))));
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
      if (qualifierX !== qualifierY || /\d/.test(longer)) {
        return false;
      }
      if (shorter.length >= 3 && longer.startsWith(shorter)) {
        return true;
      }
      const stem = this.wordStem(shorter);
      return grocery && shorter.length >= 4 && stem.length >= 3 && stem === this.wordStem(longer);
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
