import { ProductDto } from '../models/products.dto';
import { ProductMatcherService } from './product-matcher.service';

describe('ProductMatcherService', () => {
  const matcher = new ProductMatcherService();

  function offer(id: number, name: string, details: Partial<Pick<ProductDto, 'productCode' | 'pricePerUnit'>> = {}): ProductDto {
    return { id, name, imgURL: '', originalPrice: 1, pricePerUnit: '', ...details };
  }

  function groupedOffers(products: ProductDto[], visible?: ProductDto[]): ProductDto[][] {
    return matcher.group(products, visible).map((group) => group.offers);
  }

  it('matches different store names for the same coffee pack', () => {
    const rimi = offer(1, 'Kaf. pup. Lavazza Qualita Oro Dark Roast 1kg');
    const maxima = offer(2, 'Kafijas pupiņas LAVAZZA Oro Dark Roast 1000 g');
    const regular = offer(2, 'Kafijas pupiņas LAVAZZA Oro 1kg');

    expect(groupedOffers([rimi, regular, maxima])).toEqual([[rimi, maxima], [regular]]);
  });

  it('matches reordered pasta names without merging wholegrain and regular variants', () => {
    const rimi = offer(1, 'Makaroni Barilla Nr.5 Spaghetti 500g');
    const maxima = offer(2, 'Makaroni Spaghetti Nr.5 BARILLA 500g');
    const wholegrain = offer(1, 'Pilngr. makaroni Barilla Nr.5 Spaghetti 500g');

    expect(groupedOffers([rimi, wholegrain, maxima])).toEqual([[rimi, maxima], [wholegrain]]);
  });

  it('matches an abbreviated chocolate variety while preserving white chocolate and sizes', () => {
    const rimi = offer(1, 'Piena šokolāde Milka Oreo 100g');
    const maxima = offer(2, 'Šokolāde MILKA Oreo 100g');
    const white = offer(2, 'Baltā šokolāde ar Oreo MILKA 100g');
    const large = offer(2, 'Šokolāde MILKA Oreo 300g');

    expect(groupedOffers([rimi, white, maxima, large])).toEqual([[rimi, maxima], [white], [large]]);
  });

  it('matches store naming, decimal and unit differences while preserving fat content', () => {
    const rimi = offer(1, 'Piens Limbažu 2,5% 1l');
    const maxima = offer(2, 'Piens LIMBAŽU PIENS 2.50 % 1000 ml');
    const otherFat = offer(2, 'Piens LIMBAŽU PIENS 3,5% 1L');

    expect(groupedOffers([maxima, otherFat, rimi])).toEqual([[maxima, rimi], [otherFat]]);
  });

  it('preserves caffeine and flavor differences after expanding abbreviated titles', () => {
    const rimi = offer(1, 'Gāz.dz. Coca Cola Zero ar sald.,bez kof. 0,33l');
    const maxima = offer(2, 'Gāzēts dzēriens COCA-COLA Zero-Zero 330ml D');
    const zero = offer(2, 'Gāzēts dzēriens COCA-COLA ZERO 0,33L skārdenē D');
    const cherry = offer(2, 'Gāzēts dzēriens COCA-COLA Cherry 0,33L skārda D');

    expect(groupedOffers([rimi, zero, maxima, cherry])).toEqual([[rimi, maxima], [zero], [cherry]]);
  });

  it('matches equivalent multipack measurements and preserves the pack count', () => {
    const rimi = offer(1, 'Gāzēts dzēriens Coca-Cola Zero 4x0,33l');
    const maxima = offer(2, 'Gāzēts dzēriens COCA-COLA Zero 4 × 330ml D');
    const single = offer(2, 'Gāzēts dzēriens COCA-COLA Zero 1,32L');
    const two = offer(2, 'Gāzēts dzēriens COCA-COLA Zero 2x0,66L');

    expect(groupedOffers([rimi, single, maxima, two])).toEqual([[rimi, maxima], [single], [two]]);
  });

  it('matches an explicit packaging variant without guessing which other packaging was meant', () => {
    const rimi = offer(1, 'Gāzēts dzēriens Coca Cola 0,33l');
    const rimiGlass = offer(1, 'Gāzēts dzēriens Coca-Cola stikla pud. 0,33l');
    const maximaCan = offer(2, 'Gāzēts dzēriens COCA-COLA 0,33L sk');
    const maximaGlass = offer(2, 'Gāzēts dzēriens COCA-COLA 0,33L stikls D');

    expect(groupedOffers([rimi, maximaCan, rimiGlass, maximaGlass]))
      .toEqual([[rimi], [maximaCan], [rimiGlass, maximaGlass]]);
    expect(groupedOffers([rimiGlass, maximaCan])).toEqual([[rimiGlass], [maximaCan]]);
  });

  it('uses the full result set to resolve ambiguity before applying filters', () => {
    const rimi = offer(1, 'Piens LIMBAŽU 2,5% 1L');
    const duplicate = offer(1, 'Piens Limbažu 2,5% 1l');
    const maxima = offer(2, 'Piens LIMBAŽU PIENS 2,5% 1l');

    expect(groupedOffers([rimi, duplicate, maxima], [rimi, maxima])).toEqual([[rimi], [maxima]]);
    expect(groupedOffers([rimi, maxima], [maxima])).toEqual([[maxima]]);
  });

  it('preserves the visible offer order when the results are sorted', () => {
    const rimi = offer(1, 'Piens LIMBAŽU 2,5% 1L');
    const maxima = offer(2, 'Piens LIMBAŽU PIENS 2,5% 1l');
    const other = offer(2, 'Piens RASĒNS 1,5% 200ml');

    expect(groupedOffers([rimi, maxima, other], [other, maxima, rimi]))
      .toEqual([[other], [maxima, rimi]]);
  });

  it('leaves generic, ambiguous and unsupported-shop listings as individual offers', () => {
    const offers = [
      offer(1, 'Piens 2% 1l'),
      offer(2, 'Piens 2% 1l'),
      offer(1, 'Piens BALTAIS 2%'),
      offer(2, 'Piens BALTAIS 2%'),
      offer(1, 'Kafijas kapsulas Lavazza Oro 10 gab. 55g'),
      offer(2, 'Kafijas kapsulas Lavazza Oro 10 gab. 55g'),
      // A switched-off shop (LB) and an unknown one.
      offer(11, 'Rasēns šokolādes 200ml'),
      offer(99, 'Rasēns šokolādes 200ml'),
    ];

    expect(groupedOffers(offers)).toEqual(offers.map((product) => [product]));
    expect(groupedOffers([])).toEqual([]);
  });

  it('links Zemnieku and Oluksne cartons and Balticovo egg whites by their verified descriptions', () => {
    const rimiEggs = offer(1, 'Olas Zemnieku A/LM No.2,10 gab.');
    const maximaEggs = offer(2, 'Kūtī dētas olas ZEMNIEKU A kategorija 10gab.');
    const rimiOluksne = offer(1, 'Olas Oluksne kūtī dētas A/LM Nr.2 10gab.');
    const maximaOluksne = offer(2, 'Olas OLUKSNE A/LM 10gab.', { productCode: 'olas-oluksne-a-lm-10-gab' });
    const rimiWhites = offer(1, 'Olu baltums Balticovo Premium 500g');
    const maximaWhites = offer(2, 'Vistu olu baltums BALTICOVO 500g');

    expect(groupedOffers([rimiEggs, maximaEggs, rimiOluksne, maximaOluksne, rimiWhites, maximaWhites]))
      .toEqual([[rimiEggs, maximaEggs], [rimiOluksne, maximaOluksne], [rimiWhites, maximaWhites]]);
  });

  it('keeps egg size, count, housing method and private labels distinct', () => {
    const barn = offer(2, 'Kūtī dētas olas ZEMNIEKU A kategorija 10gab.');
    const variants = [
      offer(1, 'Olas Zemnieku A/L Nr.2 10gab.'),
      offer(1, 'Olas Zemnieku A/LM Nr.2 15gab.'),
      offer(1, 'Olas Zemnieku A/LM Nr.1 10gab.'),
      offer(1, 'Olas Rimi kūtī dētas A/LM Nr.2 10gab.'),
      barn,
    ];

    expect(groupedOffers(variants)).toEqual(variants.map((product) => [product]));
  });

  it('matches the Fazer and Rīgas Klaips bread packs from the two shop listings', () => {
    const seed = offer(1, 'Sēklu tostermaize bagātīgā 450g', { productCode: '948041' });
    const seedFazer = offer(2, 'Tostermaize FAZER sēklu bagātīgā 450g');
    const kefir = offer(1, 'Baltmaize Fazer kefīra 350g');
    const kefirFazer = offer(2, 'Baltmaize FAZER ar kefīru un kalciju 350g');
    const rye = offer(1, 'Rupjmaize Rīgas Klaips formas, sagriezta 600g');
    const ryeMaxima = offer(2, 'Rudzu maize Rīgas klaips Latvijā cepts! LATVIJAS MAIZNIEKS 600g');
    const smaller = offer(2, 'Tostermaize FAZER sēklu bagātīgā 400g');

    expect(groupedOffers([seed, seedFazer, kefir, kefirFazer, rye, ryeMaxima, smaller]))
      .toEqual([[seed, seedFazer], [kefir, kefirFazer], [rye, ryeMaxima], [smaller]]);
  });

  it('uses the verified Dobele pasta numbers while leaving uncertain numbers and packs separate', () => {
    const fusilli = offer(1, 'Makaroni Dobele Nr.133 Fusilli 500g');
    const otherFusilli = offer(1, 'Makaroni Dobele Nr.495 Fusilli 500g');
    const cornetti = offer(1, 'Makaroni Dobele Nr.150 Cornetti Rigati 500g');
    const penne = offer(1, 'Makaroni Dobele Nr.122 Penne Rigate 500g');
    const maximaFusilli = offer(2, 'Makaroni DOBELE Fusilli 500g', { productCode: 'makaroni-dobele-fusilli-500-g' });
    const unknownFusilli = offer(2, 'Makaroni DOBELE Fusilli 500g');
    const biggerFusilli = offer(2, 'Makaroni DOBELE Fusilli 1kg', { productCode: 'makaroni-dobele-fusilli-500-g' });
    const maximaCornetti = offer(2, 'Makaroni DOBELE Cornetti Rigati 500g', { productCode: 'makaroni-dobele-cornetti-rigati-500-g' });
    const maximaPenne = offer(2, 'Makaroni DOBELE Penne Rigate 500g', { productCode: 'makaroni-dobele-penne-rigate-500-g' });

    expect(groupedOffers([fusilli, otherFusilli, maximaFusilli, unknownFusilli, biggerFusilli, cornetti, maximaCornetti, penne, maximaPenne]))
      .toEqual([[fusilli, maximaFusilli], [otherFusilli], [unknownFusilli], [biggerFusilli], [cornetti, maximaCornetti], [penne, maximaPenne]]);
  });

  it('compares loose and packaged carrots separately and keeps organic produce distinct', () => {
    const loose = offer(1, 'Burkāni sverami kg', { pricePerUnit: '0.69€/kg' });
    const looseMaxima = offer(2, 'Burkāni kg', { pricePerUnit: '0.29€/kg' });
    const bag = offer(1, 'Burkāni Rimi 1kg');
    const bagMaxima = offer(2, 'Burkāni 1000g');
    const mini = offer(1, 'Burkāni Rimi mini 200g');
    const miniMaxima = offer(2, 'Burkāni Mini 200g');
    const organic = offer(1, 'Burkāni mini 200g RIMI ECO');
    const prepared = offer(2, 'Burkāni Mini Korejiešu gaumē 200g');

    expect(matcher.group([loose, bag, looseMaxima, bagMaxima, mini, organic, miniMaxima, prepared]))
      .toEqual([
        { offers: [loose, looseMaxima], kind: 'produce' },
        { offers: [bag, bagMaxima], kind: 'produce' },
        { offers: [mini, miniMaxima], kind: 'produce' },
        { offers: [organic], kind: 'product' },
        { offers: [prepared], kind: 'product' },
      ]);
  });

  it('compares vegetable varieties while respecting stated grade, origin, colour and selling unit', () => {
    const rimiMix = offer(1, 'Tomātu mix Latvijas 1.šķ., kg', { pricePerUnit: '5.99€/kg' });
    const maximaMix = offer(2, 'Tomātu asorti Latvijas kg', { pricePerUnit: '5.79€/kg' });
    const otherGrade = offer(2, 'Tomātu asorti Latvijas 2. šķira kg', { pricePerUnit: '5.79€/kg' });
    const otherOrigin = offer(2, 'Tomāti mix Spānija kg', { pricePerUnit: '5.79€/kg' });
    const orange = offer(1, 'Tomāti Rimi plūmju mini oranži 250g');
    const orangeMaxima = offer(2, 'Tomāti plūmes Mini WELL DONE oranži 250g');
    const red = offer(2, 'Tomāti plūmes mini sarkanie 250g');
    const cucumbers = offer(1, 'Gurķi mini Stars Latvija 250g');
    const cucumbersMaxima = offer(2, 'Gurķi Mini Stars 250g');
    const perPiece = offer(2, 'Gurķi Mini Stars gab.', { pricePerUnit: '1.29€/gab.' });

    expect(groupedOffers([rimiMix, maximaMix, orange, red, orangeMaxima, cucumbers, cucumbersMaxima, perPiece]))
      .toEqual([[rimiMix, maximaMix], [orange, orangeMaxima], [red], [cucumbers, cucumbersMaxima], [perPiece]]);
    expect(groupedOffers([rimiMix, otherGrade])).toEqual([[rimiMix], [otherGrade]]);
    expect(groupedOffers([rimiMix, otherOrigin])).toEqual([[rimiMix], [otherOrigin]]);
  });

  it('compares Cavendish bananas and Conference pears across different title details', () => {
    const bananas = offer(1, 'Banāni Cavendish, 20+cm , 1. šķira, kg');
    const bananasMaxima = offer(2, 'Banāni CAVENDISH kg', { pricePerUnit: '1.19€/kg' });
    const pears = offer(1, 'Bumbieri Conference 65-75 mm Rimi 1.šķira kg', { pricePerUnit: '1.49€/kg' });
    const pearsMaxima = offer(2, 'Bumbieri CONFERENCE lielie kg', { pricePerUnit: '1.39€/kg' });

    expect(matcher.group([bananas, pears, bananasMaxima, pearsMaxima])).toEqual([
      { offers: [bananas, bananasMaxima], kind: 'produce' },
      { offers: [pears, pearsMaxima], kind: 'produce' },
    ]);
  });

  it('keeps fruit grades, organic labels, and different selling units separate', () => {
    const loose = offer(1, 'Banāni Cavendish, 20+cm , 1. šķira, kg');
    const bag = offer(2, 'Banāni Cavendish 1kg');
    const organic = offer(2, 'Banāni BIO CAVENDISH kg');
    const byPiece = offer(2, 'Banāni Cavendish gab.', { pricePerUnit: '0.49€/gab.' });
    const ambiguousUnit = offer(2, 'Banāni Cavendish kg/gab.');
    const conflictingPriceUnit = offer(2, 'Banāni Cavendish kg', { pricePerUnit: '0.49€/gab.' });
    const secondGrade = offer(2, 'Banāni Cavendish 2. šķira kg');

    for (const variant of [bag, organic, byPiece, ambiguousUnit, conflictingPriceUnit, secondGrade]) {
      expect(groupedOffers([loose, variant])).withContext(variant.name).toEqual([[loose], [variant]]);
    }
  });

  it('compares overlapping fruit sizes and preserves different cultivars and disjoint sizes', () => {
    const rimi = offer(1, 'Āboli Royal Gala 75-80 mm, 1.šķira, kg');
    const maxima = offer(2, 'Āboli ROYAL GALA 75+ kg');
    const centimetres = offer(2, 'Āboli Royal Gala 7,5–8cm kg');
    const bigger = offer(2, 'Āboli Royal Gala 85+ mm kg');
    const grannySmith = offer(2, 'Āboli GRANNY SMITH kg');

    expect(groupedOffers([rimi, maxima, grannySmith])).toEqual([[rimi, maxima], [grannySmith]]);
    expect(groupedOffers([rimi, centimetres])).toEqual([[rimi, centimetres]]);
    expect(groupedOffers([rimi, bigger])).toEqual([[rimi], [bigger]]);
  });

  it('recognizes alternative fruit cultivar names and distinguishes plums from plum tomatoes', () => {
    const apples = offer(1, 'Āboli Red Jonaprince 80-90 mm 1.šķira kg');
    const applesMaxima = offer(2, 'Āboli RED PRINCE 75+mm kg');
    const plums = offer(1, 'Plūmes tumšās 500g');
    const plumsMaxima = offer(2, 'Plūmes tumšās 500g');
    const tomatoes = offer(2, 'Tomāti plūmes tumšie 500g');

    expect(matcher.group([apples, plums, applesMaxima, plumsMaxima, tomatoes])).toEqual([
      { offers: [apples, applesMaxima], kind: 'produce' },
      { offers: [plums, plumsMaxima], kind: 'produce' },
      { offers: [tomatoes], kind: 'product' },
    ]);
  });

  it('matches Hellmann’s mayonnaise when only one shop gives the percentage', () => {
    const original = offer(1, "Majonēze Hellmann's original 405ml");
    const originalMaxima = offer(2, 'Majonēze HELLMANNS Original 76% 405ml');
    const light = offer(1, "Majonēze Hellmann's light 405ml");
    const lightMaxima = offer(2, 'Majonēze HELLMANNS Light 27% 405ml');
    const differentPercentage = offer(1, "Majonēze Hellmann's Original 80% 405ml");

    expect(groupedOffers([original, light, originalMaxima, lightMaxima]))
      .toEqual([[original, originalMaxima], [light, lightMaxima]]);
    expect(groupedOffers([differentPercentage, originalMaxima])).toEqual([[differentPercentage], [originalMaxima]]);
  });

  it('matches the Spilva Street Food line and keeps regular Provansas separate', () => {
    const rimi = offer(1, 'Majonēze Spilva street food provansas 250g');
    const maxima = offer(2, 'Majonēze Street Food SPILVA 250g');
    const regular = offer(2, 'Majonēze SPILVA Provansas 250g');

    expect(groupedOffers([rimi, regular, maxima])).toEqual([[rimi, maxima], [regular]]);
  });

  it('matches Dansukker spellings while keeping Jelgava and other sugars separate', () => {
    const rimi = offer(1, 'Cukurs Dansukker Jelgavas 1kg');
    const maxima = offer(2, 'Cukurs DAN SUKKER Jelgava 1kg');
    const regular = offer(2, 'Cukurs DAN SUKKER baltais 1kg');
    const jam = offer(1, 'Cukurs Dansukker ievārījuma 1kg');
    const jamMaxima = offer(2, 'Ievārījuma cukurs DAN SUKKER 1kg');

    expect(groupedOffers([rimi, regular, jam, maxima, jamMaxima])).toEqual([[rimi, maxima], [regular], [jam, jamMaxima]]);
  });

  it('expands Greek yogurt abbreviations without merging Baltais flavours', () => {
    const apple = offer(1, 'Grieķu jog. Baltais ar auz.,ābol.,kanēl. 180g');
    const appleMaxima = offer(2, 'Jogurts Grieķu ar auzām, āboliem un kanēli BALTAIS 180g');
    const strawberry = offer(1, 'Grieķu jogurts Baltais ar auzām, zemen. 180g');
    const strawberryMaxima = offer(2, 'Jogurts Grieķu ar auzām un zemenēm BALTAIS 180g');
    const withoutOats = offer(2, 'Grieķu jogurts Baltais ar zemenēm bez auzām 180g');

    expect(groupedOffers([apple, strawberry, strawberryMaxima, appleMaxima, withoutOats]))
      .toEqual([[apple, appleMaxima], [strawberry, strawberryMaxima], [withoutOats]]);
  });

  it('handles net and drained weights on preserved vegetables without merging conflicting weights', () => {
    const rimi = offer(1, 'Marinēti gurķi Spilva 6-9cm 670g/360g');
    const maxima = offer(2, 'Marinēti gurķi 6-9cm SPILVA 670g');
    const differentDrainedWeight = offer(2, 'Marinēti gurķi 6-9cm SPILVA 670g/340g');
    const wrongOrder = offer(1, 'Marinēti gurķi Spilva 6-9cm 360g/670g');

    expect(groupedOffers([rimi, maxima])).toEqual([[rimi, maxima]]);
    expect(groupedOffers([rimi, differentDrainedWeight])).toEqual([[rimi], [differentDrainedWeight]]);
    expect(groupedOffers([wrongOrder, maxima])).toEqual([[wrongOrder], [maxima]]);
  });

  it('matches Rūjiena chocolate, raisin and plombīrs cups at the shared net weight', () => {
    const chocolate = offer(1, 'Saldējums Rūjiena šokolādes 125ml/75g');
    const chocolateCup = offer(2, 'Saldējums RŪJIENA šokolādes vafeļu glāzītē 75g');
    const raisins = offer(1, 'Plombīra saldējums Rūjiena ar roz. 125ml/75g');
    const raisinsCup = offer(2, 'Saldējums RŪJIENA ar rozīnēm 75g');
    const plain = offer(1, 'Saldējums Rūjiena plombīra 125ml/75g');
    const plainCup = offer(2, 'Saldējums RŪJIENA plombīra vafeļu glāzītē 75g');
    const cone = offer(2, 'Saldējums RŪJIENA šokolādes konuss 75g');

    expect(groupedOffers([chocolate, chocolateCup, raisins, raisinsCup, plain, plainCup, cone]))
      .toEqual([[chocolate, chocolateCup], [raisins, raisinsCup], [plain, plainCup], [cone]]);
  });

  it('matches labelled ice cream cones through title abbreviations', () => {
    const raspberry = offer(1, 'Saldējums Rūjienas aveņu konuss 110ml/60g');
    const raspberryCone = offer(2, 'Saldējums RŪJIENA aveņu konuss 60g');
    const strawberry = offer(1, 'Sald. Rūjienas meža zemeņu vaf. kon.110ml/65g');
    const strawberryCone = offer(2, 'Saldējums RŪJIENA meža zemeņu konuss 65g');
    const cranberry = offer(1, 'Saldējums Rūjiena dzērveņu, konusā 110ml/65g');
    const cranberryCone = offer(2, 'Saldējums RŪJIENA ar dzērvenēm konuss 65g');

    expect(groupedOffers([raspberry, raspberryCone, strawberry, strawberryCone, cranberry, cranberryCone]))
      .toEqual([[raspberry, raspberryCone], [strawberry, strawberryCone], [cranberry, cranberryCone]]);
  });

  it('matches TIO caramel cups and tubs to their own pack sizes', () => {
    const cup = offer(1, 'Saldējums Tio piena karamele 120ml/80g');
    const cupMaxima = offer(2, 'Saldējums karameļu TIO 80g');
    const tub = offer(1, 'Saldējums Tio piena karameles g. 460ml/220g');
    const tubMaxima = offer(2, 'Saldējums piena karamele TIO 220g');
    const salted = offer(2, 'Saldējums TIO sāļā karamele 80g');

    expect(groupedOffers([cup, tub, cupMaxima, salted, tubMaxima]))
      .toEqual([[cup, cupMaxima], [tub, tubMaxima], [salted]]);
  });

  it('recognizes TIO vanilla wording without merging the portion and family packs', () => {
    const cup = offer(1, 'Plombīra saldējums Tio ar vaniļas garšu 75g');
    const cupMaxima = offer(2, 'Saldējums TIO vaniļas 75g');
    const familyPack = offer(1, 'Saldējums Tio plombīrs 1000ml/450g');
    const familyPackMaxima = offer(2, 'Saldējums TIO vaniļas 450g');
    const otherPack = offer(2, 'Saldējums TIO vaniļas 240g');

    expect(groupedOffers([cup, cupMaxima, familyPack, otherPack, familyPackMaxima]))
      .toEqual([[cup, cupMaxima], [familyPack, familyPackMaxima], [otherPack]]);
  });

  it('accepts ice cream weight and volume in either order without discarding conflicting volumes', () => {
    const mixed = offer(1, 'Saldējums Karlsons aveņu 75g/100ml');
    const same = offer(2, 'Saldējums KARLSONS aveņu 100ml (75g)');
    const differentVolume = offer(2, 'Saldējums KARLSONS aveņu 120ml/75g');
    const weightOnly = offer(2, 'Saldējums KARLSONS aveņu 75g');

    expect(groupedOffers([mixed, same])).toEqual([[mixed, same]]);
    expect(groupedOffers([mixed, differentVolume])).toEqual([[mixed], [differentVolume]]);
    expect(groupedOffers([mixed, weightOnly])).toEqual([[mixed, weightOnly]]);
  });

  it('keeps different pack counts, weights and flavours apart', () => {
    const cup = offer(1, 'Saldējums Karlsons aveņu 100ml/75g');
    const volumeOnly = offer(1, 'Saldējums Karlsons aveņu 75ml');
    const twoCups = offer(1, 'Saldējums Karlsons aveņu 2x50ml/75g');
    const cranberry = offer(1, 'Saldējums Karlsons dzērveņu 100ml/75g');
    const cupMaxima = offer(2, 'Saldējums KARLSONS aveņu 75g');
    const bigger = offer(2, 'Saldējums KARLSONS aveņu 90g');
    const generic = offer(1, 'Saldējums šokolādes 125ml/75g');
    const genericMaxima = offer(2, 'Saldējums šokolādes 75g');

    expect(groupedOffers([cup, volumeOnly, twoCups, cranberry, cupMaxima, bigger, generic, genericMaxima]))
      .toEqual([[cup, cupMaxima], [volumeOnly], [twoCups], [cranberry], [bigger], [generic], [genericMaxima]]);
  });

  it('normalizes whisky apostrophes and equivalent bottle sizes while preserving strength and gift sets', () => {
    const standard = offer(1, 'Viskijs Jack Daniels 40% 0,7l');
    const standardMaxima = offer(2, "Viskijs JACK DANIEL'S 40% 700ml");
    const litre = offer(1, 'Viskijs Jack Daniels 40% 1l');
    const litreMaxima = offer(2, 'Viskijs JACK DANIEL’S 40% 1L');
    const guitar = offer(1, 'Viskijs Jack Daniels 40% 0,7l ģitāras somā');
    const differentStrength = offer(2, "Viskijs JACK DANIEL'S 43% 0,7L");

    expect(groupedOffers([guitar, litre, standardMaxima, standard, differentStrength, litreMaxima]))
      .toEqual([[guitar], [litre, litreMaxima], [standardMaxima, standard], [differentStrength]]);
  });

  it('matches the named Jack Daniel’s variants without combining apple, honey or cola', () => {
    const apple = offer(1, 'Viskijs Jack Daniels Tennessee Apple 35% 0,7l');
    const appleMaxima = offer(2, "Viskijs JACK DANIEL'S APPLE 35% 0,7L");
    const honey = offer(1, "Viskijs JACK DANIEL'S Honey, 35%, 0,7l");
    const honeyMaxima = offer(2, "Stiprs alkoholiskais dzēriens JACK DANIEL'S HONEY 35%0,7L");
    const cola = offer(1, 'Alk. kokteilis Jack Daniels & Cola 5% 0,33l');

    expect(groupedOffers([apple, honey, appleMaxima, honeyMaxima, cola]))
      .toEqual([[apple, appleMaxima], [honey, honeyMaxima], [cola]]);
  });

  it('matches additional whisky names while retaining the named edition', () => {
    const finest = offer(1, 'Viskijs Ballantines Finest 40% 0,7l');
    const finestMaxima = offer(2, "Viskijs BALLANTINE'S FINEST 40% 0,7L");
    const aged = offer(2, "Viskijs BALLANTINE'S 12YO 40% 0,7L");
    const jameson = offer(1, 'Viskijs Jameson Irish 40% 1l');
    const jamesonMaxima = offer(2, 'Viskijs JAMESON 40% 1l');

    expect(groupedOffers([finest, aged, finestMaxima, jameson, jamesonMaxima]))
      .toEqual([[finest, finestMaxima], [aged], [jameson, jamesonMaxima]]);
  });

  it('groups standard Jack Daniel’s bottles across alcohol shops by their equivalent volume and strength', () => {
    const regular = offer(10, 'Jack Daniels, Viskijs, 40%, 0.7L');
    const regularOutlet = offer(13, 'Viskijs Jack Daniels 40%, 0.7l, 40%');
    const litre = offer(10, 'Jack Daniels, Viskijs, 40%, 1L');
    const litreVynoteka = offer(12, "Jack Daniel's 1 L, 40%");
    const litreOutlet = offer(13, 'Viskijs Jack Daniels 40%, 1l, 40%');
    const litreSuperAlko = offer(14, 'Jack Daniels Tennessee Whiskey 40% 100cl');
    const higherStrength = offer(14, 'Jack Daniels Black Label 43% 100cl');

    expect(matcher.group([regular, litre, litreVynoteka, regularOutlet, higherStrength, litreOutlet, litreSuperAlko]))
      .toEqual([
        { offers: [regular, regularOutlet], kind: 'alcohol' },
        { offers: [litre, litreVynoteka, litreOutlet, litreSuperAlko], kind: 'alcohol' },
        { offers: [higherStrength], kind: 'product' },
      ]);
  });

  it('preserves whisky editions, glass sets, and single bottle versus multipack sizes', () => {
    const regular = offer(10, 'Jack Daniels, Viskijs, 40%, 0.7L');
    const variants = [
      offer(12, "Jack Daniel's viskijs + 2 glāzes 0,7L 40%, 40%"),
      offer(12, 'Jack Daniels Blackberry viskijs 0,7L, 35%'),
      offer(13, 'Viskijs Gentleman Jack 40%, 0.7l, 40%'),
      offer(13, 'Viskijs Jack Daniels Bonded Rye 50%, 0.7l, 50%'),
      offer(14, 'Jack Daniels Black Label 40% 175cl'),
    ];
    const twoBottles = offer(14, 'Jack Daniels Twinset 40% 2 x 100cl');
    const largeBottle = offer(10, 'Jack Daniels Twinset, Viskijs, 40%, 2L');

    for (const variant of variants) {
      expect(groupedOffers([regular, variant])).withContext(variant.name).toEqual([[regular], [variant]]);
    }
    expect(groupedOffers([twoBottles, largeBottle])).toEqual([[twoBottles], [largeBottle]]);
  });

  it('matches different gift-box labels and keeps plain bottles and conflicting box materials separate', () => {
    const gift = offer(10, 'Torres 10 GB, Brendijs, 38%, 0.7L');
    const paper = offer(12, 'Torres 10 0,7 L, Papīra kaste, 38%');
    const plain = offer(14, 'Torres 10 38% 70cl');
    const metal = offer(13, 'Brendijs Torres 10 metāla kastē 38%, 0.7l, 38%');

    expect(groupedOffers([gift, paper, plain])).toEqual([[gift, paper], [plain]]);
    expect(groupedOffers([paper, metal])).toEqual([[paper], [metal]]);
  });

  it('recognizes glass counts in gift sets and preserves the number of glasses', () => {
    const single = offer(14, 'Glenfiddich 12YO 40% 70cl GB+1glass');
    const singleOther = offer(12, 'Glenfiddich 12YO + 1 glāze 0,7 L, Papīra kaste, 40%');
    const double = offer(13, 'Viskijs Glenfiddich 12YO + 2 glāzes kastē 40%, 0.7l, 40%');

    expect(groupedOffers([single, singleOther, double])).toEqual([[single, singleOther], [double]]);
  });

  it('recognizes whisky cask finishes and cognac regions', () => {
    const whisky = offer(10, 'Grangestone Rum Cask, Viskijs, 40%, 0.7L');
    const whiskyOutlet = offer(13, 'Viskijs Grangestone Rum Cask Finish 40%, 0.7l, 40%');
    const otherFinish = offer(13, 'Viskijs Grangestone Sherry Cask Finish 40%, 0.7l, 40%');
    const cognac = offer(10, 'Hine Rare VSOP, Konjaks, 40%, 0.7L');
    const cognacOther = offer(14, 'Hine Rare Fine Champagne Cognac 40% 70cl');
    const cognacGift = offer(12, 'Hine Rare Fine Champagne box konjaks 0,7L, Papīra kaste, 40%');

    expect(groupedOffers([whisky, cognac, whiskyOutlet, otherFinish, cognacOther, cognacGift]))
      .toEqual([[whisky, whiskyOutlet], [cognac, cognacOther], [otherFinish], [cognacGift]]);
  });

  it('normalizes age and grade abbreviations and preserves explicit age and grade differences', () => {
    const bourbon = offer(12, 'Jim Beam Black 0,7 L, 45%');
    const sevenYear = offer(13, 'Viskijs Jim Beam Black 7Y 45%, 0.7l, 45%');
    const eightYear = offer(14, 'Jim Beam Black 8YO 45% 70cl');
    const cognac = offer(10, 'Camus Borderies XO, Konjaks, 40%, 0.7L');
    const dotted = offer(13, 'Konjaks Camus X.O. Borderies 40%, 0.7l, 40%');
    const vsop = offer(14, 'Camus Borderies V.S.O.P. 40% 70cl');

    expect(groupedOffers([bourbon, sevenYear, eightYear, cognac, dotted, vsop]))
      .toEqual([[bourbon, sevenYear], [eightYear], [cognac, dotted], [vsop]]);
  });

  it('matches verified agave wording within tequila lines and keeps the tequila editions distinct', () => {
    const reposado = offer(10, 'Campo Azul Selecto Reposado, Tekila, 40%, 0.7L');
    const reposadoVynoteka = offer(12, 'Campo Azul Selecto Reposado 100% Agave 0,7 l, 40%');
    const blanco = offer(10, 'Campo Azul Selecto Blanco, Tekila, 40%, 0.7L');
    const blancoVynoteka = offer(12, 'Campo Azul Selecto Blanco 100% de Agave 0,7 l, 40%');
    const clasico = offer(12, 'Campo Azul Clásico Reposado 0,7 l, 40%');
    const rooster = offer(13, 'Tekila Rooster Rojo Anejo 38%, 0.7l, 38%');
    const roosterSpiritsAndWine = offer(10, 'Rooster Rojo Anejo 100% Agave, Tekila, 38%, 0.7L');

    expect(groupedOffers([reposado, blanco, reposadoVynoteka, clasico, blancoVynoteka, rooster, roosterSpiritsAndWine]))
      .toEqual([[reposado, reposadoVynoteka], [blanco, blancoVynoteka], [clasico], [rooster, roosterSpiritsAndWine]]);
  });

  it('matches cocktail recipes while preserving flavour, strength and can count', () => {
    const orange = offer(10, 'Hartwall Original Long Drink Orange, Kokteiļi, 5.5%, 0.33L');
    const ginOrange = offer(12, 'Hartwall Original Long Drink Gin & Orange 0,33 L, 5.5%');
    const whiteLabel = offer(14, 'Hartwall Original Long Drink White Label Orange 5,5% 33cl');
    const many = offer(14, 'Hartwall Original Long Drink Orange 5,5% 24x33cl');
    const anotherStrength = offer(14, 'Hartwall Original Long Drink Orange 5,3% 33cl');
    const tonic = offer(12, 'Dins Gin&Tonic alk. kokteilis 0,275L, 14%');
    const tonicOther = offer(14, 'Dins Gin&Tonic 14% 27,5cl');
    const grapefruit = offer(14, 'Dins Grapefruit 14% 27,5cl');

    expect(groupedOffers([orange, ginOrange, whiteLabel, many, anotherStrength, tonic, tonicOther, grapefruit]))
      .toEqual([[orange, ginOrange], [whiteLabel], [many], [anotherStrength], [tonic, tonicOther], [grapefruit]]);
  });

  it('matches different wording for cans and preserves a conflicting bottle format', () => {
    const can = offer(14, 'Birra Moretti 4,6% 50cl CAN');
    const canOutlet = offer(13, 'Alus Birra Moretti Skārd. 4.6%, 0.5l, 4.6%');
    const bottle = offer(12, 'Birra Moretti stikla pudele 0,5 L, 4.6%');

    expect(groupedOffers([can, canOutlet, bottle])).toEqual([[can, canOutlet], [bottle]]);
  });

  it('recognizes cider label spelling at Spirits & Wine and Vynoteka', () => {
    const magners = offer(10, 'Magners Original, Sidrs, 4.5%, 0.5L');
    const irish = offer(12, 'Magners Original Irish 0,5 L, 4.5%');
    const watermelon = offer(10, 'Rekorderlig Watermelon Citrus, Sidrs, 4.5%, 0.33L');
    const waterlemon = offer(12, 'Rekorderlig Waterlemon Citrus 0,33 L, 4.5%');
    const pear = offer(12, 'Rekorderlig Pear 0,33 L, 4.5%');

    expect(groupedOffers([magners, watermelon, irish, pear, waterlemon]))
      .toEqual([[magners, irish], [watermelon, waterlemon], [pear]]);
  });

  it('matches the Jack Daniel’s cola cans and preserves the zero-sugar recipe and packaging', () => {
    const spiritsAndWine = offer(10, 'Jack Daniels & Coca - Cola, Kokteiļi, 5%, 0.33L');
    const outlet = offer(13, 'Alk.kokt. Jack Daniels ar kolu 5% CAN, 0.33l, 5%');
    const zero = offer(12, 'Jack Daniel’s Coca-Cola Zero Sugar kokteilis 0,33L, 5%');
    const glass = offer(12, 'Jack Daniel’s Coca-Cola kokteilis stikla pudelē 0,33L, 5%');

    expect(groupedOffers([spiritsAndWine, zero, outlet])).toEqual([[spiritsAndWine, outlet], [zero]]);
    expect(groupedOffers([outlet, glass])).toEqual([[outlet], [glass]]);
  });

  it('matches the two Bacardi rum names at Spirits & Wine and Vynoteka', () => {
    const cartaBlanca = offer(10, 'Bacardi Carta Blanca, Rums, 37.5%, 1L');
    const superiorBlanco = offer(12, 'Bacardi Superior Blanco 1 L, 37.5%');
    const caribbeanSpiced = offer(10, 'Bacardi Caribbean Spiced, Rums, 40%, 0.7L');
    const caribeanSpiced = offer(12, 'Bacardi Caribean Spiced 0,7 L, 40%');
    const spiced = offer(12, 'Bacardi Spiced 1 L, 35%');
    const cartaNegra = offer(12, 'Bacardi Carta Negra 1 l, 37.5%');

    expect(groupedOffers([cartaBlanca, caribbeanSpiced, spiced, cartaNegra, superiorBlanco, caribeanSpiced]))
      .toEqual([[cartaBlanca, superiorBlanco], [caribbeanSpiced, caribeanSpiced], [spiced], [cartaNegra]]);
  });

  it('matches Jameson’s standard label and miniature across shops while retaining the named editions', () => {
    const litre = offer(10, 'Jameson, Viskijs, 40%, 1L');
    const litreVynoteka = offer(12, 'Jameson Irish 1 L, 40%');
    const miniature = offer(10, 'Jameson, Suvenīri, 40%, 0.05L');
    const miniatureVynoteka = offer(12, 'Jameson 0,05 L, 40%');
    const miniatureSuperAlko = offer(14, 'Jameson 40% 5cl');
    const stout = offer(10, 'Jameson Caskmates Stout Edition, Viskijs, 40%, 1L');

    expect(groupedOffers([litre, miniature, stout, litreVynoteka, miniatureVynoteka, miniatureSuperAlko]))
      .toEqual([[litre, litreVynoteka], [miniature, miniatureVynoteka, miniatureSuperAlko], [stout]]);
  });

  it('matches wine wording and bottle units while preserving vintages and colour', () => {
    const wine = offer(10, 'Example Chateau 2021 D.O.C., Sarkanvīns, 12.5%, 0.75L');
    const same = offer(12, 'Sarkanais vīns Example Chateau 2021 DOC 75cl, 12,5%');
    const otherYear = offer(12, 'Example Chateau 2022 DOC sarkanvīns 75cl, 12.5%');
    const otherColour = offer(12, 'Example Chateau 2021 DOC baltvīns 75cl, 12.5%');

    expect(groupedOffers([wine, same, otherYear])).toEqual([[wine, same], [otherYear]]);
    expect(groupedOffers([wine, otherColour])).toEqual([[wine], [otherColour]]);
  });

  it('recognizes alternative whisky and gin labels in category results', () => {
    const proper = offer(12, 'Proper No.12 viskijs 1L, 40%');
    const properSuperAlko = offer(14, 'Proper Twelve 40% 100cl');
    const glenfiddich = offer(10, 'Glenfiddich 15YO, Viskijs, 40%, 0.7L');
    const glenfiddichOutlet = offer(13, 'Viskijs Glenfiddich Solera Reserva 15YO 40%, 0.7l, 40%');
    const yuzu = offer(14, 'Saaremaa Yuzu 37,5% 50cl');
    const yuz = offer(13, 'Džins Saaremaa Yuz 37.5%, 0.5l, 37.5%');
    const regular = offer(12, 'Saaremaa 0,5 L, 37.5%');

    expect(groupedOffers([proper, glenfiddich, yuzu, regular, properSuperAlko, glenfiddichOutlet, yuz]))
      .toEqual([[proper, properSuperAlko], [glenfiddich, glenfiddichOutlet], [yuzu, yuz], [regular]]);
  });

  it('keeps alcohol listings with ambiguous same-shop bottles or conflicting details as individual offers', () => {
    const spiritsAndWine = offer(10, 'Jack Daniels, Viskijs, 40%, 0.7L');
    const first = offer(12, "Jack Daniel's 0,7 l, 40%");
    const second = offer(12, "Jack Daniel's 0,7 L, 40%");
    const conflicting = offer(13, 'Viskijs Jack Daniels 40%, 0.7l, 43%');
    const missingStrength = offer(12, 'Jack Daniel’s 0,7 L');
    const missingVolume = offer(12, 'Jack Daniel’s 40%');

    expect(groupedOffers([spiritsAndWine, first, second], [spiritsAndWine, first]))
      .toEqual([[spiritsAndWine], [first]]);
    for (const unknown of [conflicting, missingStrength, missingVolume]) {
      expect(groupedOffers([spiritsAndWine, unknown])).withContext(unknown.name).toEqual([[spiritsAndWine], [unknown]]);
    }
  });

  it('ignores a listed agave percentage when comparing tequila strength and leaves zero-percent offers separate', () => {
    const tequila = offer(10, 'Rooster Rojo Blanco 100% Agave, Tekila, 38%, 0.7L');
    const tequilaVynoteka = offer(12, 'Rooster Rojo Blanco 100% Agave tekila 0,7L, 38%');
    const energy = offer(10, '28 Black Acai, Enerģijas dzērieni, 0%, 0.25L');
    const energyVynoteka = offer(12, '28 Black Acai enerģijas dzērieni 250ml, 0%');

    expect(groupedOffers([tequila, energy, tequilaVynoteka, energyVynoteka]))
      .toEqual([[tequila, tequilaVynoteka], [energy], [energyVynoteka]]);
  });

  it('matches a fat or juice percentage that only one shop gives and keeps different percentages apart', () => {
    const butter = offer(1, 'Sviests Cesvaine saldkrējuma 82% 180g');
    const butterMaxima = offer(2, 'Sviests saldkrējuma CESVAINE 180g');
    const juice = offer(1, 'Sula Cido ābolu 1l');
    const juiceMaxima = offer(2, 'Sula CIDO ābolu 100% 1L');
    const yogurt = offer(2, 'Jogurts VALMIERA bez laktozes 7% 350g');
    const otherFat = offer(1, 'Jogurts Valmiera bez laktozes 3% 350g');

    expect(groupedOffers([butter, juice, butterMaxima, yogurt, juiceMaxima, otherFat]))
      .toEqual([[butter, butterMaxima], [juice, juiceMaxima], [yogurt], [otherFat]]);
  });

  it('leaves a listing without a percentage alone when the other shop has two', () => {
    const plain = offer(1, 'Sviests Cesvaine saldkrējuma 180g');
    const fat82 = offer(2, 'Sviests CESVAINE saldkrējuma 82% 180g');
    const fat72 = offer(2, 'Sviests CESVAINE saldkrējuma 72% 180g');

    expect(groupedOffers([plain, fat82, fat72])).toEqual([[plain], [fat82], [fat72]]);
  });

  it('matches a pasta number that only one shop gives and keeps different numbers apart', () => {
    const spaghetti = offer(1, 'Makaroni LA MOLISANA SPAGHETTI 500 g');
    const spaghettiMaxima = offer(2, 'Makaroni LA MOLISANA Spaghetti Nr.15 500g');
    const dobele = offer(1, 'Makaroni Dobele Nr.7 Spaghetti 500g');
    const dobeleMaxima = offer(2, 'Makaroni DOBELE Spaghetti Nr.5 500g');

    expect(groupedOffers([spaghetti, dobele, spaghettiMaxima, dobeleMaxima]))
      .toEqual([[spaghetti, spaghettiMaxima], [dobele], [dobeleMaxima]]);
  });

  it('matches abbreviated words and Latvian word endings but not extra words', () => {
    const lakto = offer(1, 'Raudzēts piena prod. Lakto bez laktozes 200g');
    const laktoMaxima = offer(2, 'Raudzēts piena produkts LAKTO bez laktozes 200g');
    const beer = offer(14, 'Užavas gaišais alus "Puskrēsla" 4.7% 50cl');
    const beerOutlet = offer(13, 'Alus Užavas Gaišais Puskrēslas 4.7%, 0.5l, 4.7%');
    const klostera = offer(10, 'Valmiermuižas Klostera alus, Alus, 6.7%, 0.5L');
    const klosteraSuperAlko = offer(14, 'Valmiermuiža Klostera alus 6,7% 50cl');
    const flavour = offer(2, 'Piena olbaltumvielu dzēriens PIENA SPĒKS šokolādes 460g');
    const plain = offer(1, 'Olbaltumvielu dzēriens Piena Spēks 460g');

    expect(groupedOffers([lakto, beer, klostera, flavour, laktoMaxima, beerOutlet, klosteraSuperAlko, plain]))
      .toEqual([[lakto, laktoMaxima], [beer, beerOutlet], [klostera, klosteraSuperAlko], [flavour], [plain]]);
  });

  it('matches branded cheese sold by weight and preserves fixed packs and fat content', () => {
    const rimi = offer(1, 'Siers Smiltene Klasiskais 50% kg', { pricePerUnit: '7.99€/kg' });
    const maxima = offer(2, 'Siers Klasiskais SMILTENE 50% kg', { pricePerUnit: '9.99€/kg' });
    const fixedPack = offer(2, 'Siers Klasiskais SMILTENE 50% 200g');
    const otherFat = offer(2, 'Siers Smiltene Klasiskais 45% kg', { pricePerUnit: '9.99€/kg' });
    const pricePerPiece = offer(2, 'Siers Klasiskais SMILTENE 50% fas.', { pricePerUnit: '2.99€/gab.' });

    expect(groupedOffers([rimi, maxima, fixedPack])).toEqual([[rimi, maxima], [fixedPack]]);
    expect(groupedOffers([rimi, otherFat])).toEqual([[rimi], [otherFat]]);
    expect(groupedOffers([rimi, pricePerPiece])).toEqual([[rimi], [pricePerPiece]]);
  });

  it('compares produce with slash-separated calibres and fresh herb names', () => {
    const onions = offer(1, 'Sīpoli 50/70 mm, kg');
    const onionsMaxima = offer(2, 'Sīpoli 45+ kg');
    const largeOnions = offer(2, 'Sīpoli 80+ kg');
    const dill = offer(1, 'Dilles Rimi 100g');
    const dillMaxima = offer(2, 'Dilles 100g');

    expect(matcher.group([onions, dill, onionsMaxima, dillMaxima])).toEqual([
      { offers: [onions, onionsMaxima], kind: 'produce' },
      { offers: [dill, dillMaxima], kind: 'produce' },
    ]);
    expect(groupedOffers([onions, largeOnions])).toEqual([[onions], [largeOnions]]);
  });

  it('keeps canned fish and vegetables comparable by net weight with an optional drained weight', () => {
    const herring = offer(1, 'Siļķu filejas Kaija mājas gaumē 480g/283g');
    const herringMaxima = offer(2, 'Siļķu filejas gabaliņi marinādē KAIJA Mājas gaumē 480g');
    const conflictingWeight = offer(2, 'Siļķu filejas gabaliņi marinādē KAIJA Mājas gaumē 480g/280g');
    const peas = offer(1, 'Konservēti zaļie zirnīši Bonduelle 400g/265g');
    const peasMaxima = offer(2, 'Konservēti zaļie zirnīši BONDUELLE 400g');

    expect(groupedOffers([herring, peas, herringMaxima, peasMaxima]))
      .toEqual([[herring, herringMaxima], [peas, peasMaxima]]);
    expect(groupedOffers([herring, conflictingWeight])).toEqual([[herring], [conflictingWeight]]);
  });

  it('normalizes deposit markers on grocery drinks and preserves carbonation and beer strength', () => {
    const sparkling = offer(1, 'Dzeramais ūdens Everest gāzēts 1,5l');
    const sparklingMaxima = offer(2, 'Dzeramais ūdens EVEREST gāzēts 1,5L D');
    const still = offer(2, 'Dzeramais ūdens EVEREST negāzēts 1,5L D');
    const beer = offer(1, 'Alus Piebalgas gaišais 5,6% 0,5l');
    const beerMaxima = offer(2, 'Alus PIEBALGAS gaišais 5,6% 0,5L D');
    const weaker = offer(2, 'Alus PIEBALGAS gaišais 4,6% 0,5L D');

    expect(groupedOffers([sparkling, beer, still, sparklingMaxima, beerMaxima, weaker]))
      .toEqual([[sparkling, sparklingMaxima], [beer, beerMaxima], [still], [weaker]]);
  });

  it('reads baby food ages and ingredient abbreviations while preserving ages and formula stages', () => {
    const puree = offer(1, 'Biezenis Rūdolfs dārz.ar rīs.jēra g. BIO 190g');
    const pureeMaxima = offer(2, 'Biezenis RŪDOLFS BIO dārzeņi-rīsi-jēra gaļa 8+ 190g');
    const firstStage = offer(1, 'Piena maisījums Aptamil Comfort 1 0M+ 400g');
    const firstStageMaxima = offer(2, 'Piena maisījums APTAMIL COMFORT1 0+ 400g');
    const otherStage = offer(2, 'Piena maisījums APTAMIL COMFORT2 6+ 400g');
    const stew = offer(1, 'Biezenis Semper stroganovs no 12m. 235g');
    const otherAge = offer(2, 'Biezenis SEMPER strogonovs 8+ 235g');

    expect(groupedOffers([puree, pureeMaxima, firstStage, otherStage, firstStageMaxima]))
      .toEqual([[puree, pureeMaxima], [firstStage, firstStageMaxima], [otherStage]]);
    expect(groupedOffers([stew, otherAge])).toEqual([[stew], [otherAge]]);
  });

  it('reads wearer weight separately from diaper size and pack count', () => {
    const diapers = offer(1, 'Autiņbiksīt. Huggies Extra Care 3 6-10kg 72gb');
    const same = offer(2, 'Autiņbiksītes HUGGIES Extra Care S3 6-10kg72gab');
    const different = [
      offer(2, 'Autiņbiksītes HUGGIES Extra Care S3 6-10kg 48gab'),
      offer(2, 'Autiņbiksītes HUGGIES Extra Care S4 8-14kg 72gab'),
      offer(2, 'Autiņbiksītes HUGGIES Extra Care S3 12-15kg 72gab'),
      offer(2, 'Autiņbiksītes HUGGIES Extra Care S3+ 6-10kg 72gab'),
      offer(2, 'Biksītes HUGGIES Extra Care S3 6-10kg 72gab'),
    ];

    expect(groupedOffers([diapers, same])).toEqual([[diapers, same]]);
    for (const variant of different) {
      expect(groupedOffers([diapers, variant])).withContext(variant.name).toEqual([[diapers], [variant]]);
    }
  });

  it('interprets roll and layer abbreviations while preserving both counts', () => {
    const rimi = offer(1, 'Tual. papīrs Zewa Deluxe Pure White 3sl., 8r.');
    const maxima = offer(2, 'Tualetes papīrs ZEWA Deluxe Pure White 3kārtas 8ruļļi');
    const moreLayers = offer(2, 'Tualetes papīrs ZEWA Deluxe Pure White 4k.8r.');
    const moreRolls = offer(2, 'Tualetes papīrs ZEWA Deluxe Pure White 3kārtas 24ruļļi');

    expect(groupedOffers([rimi, maxima, moreRolls])).toEqual([[rimi, maxima], [moreRolls]]);
    expect(groupedOffers([rimi, moreLayers])).toEqual([[rimi], [moreLayers]]);
  });

  it('matches laundry capsules listed by wash count or by pieces and keeps different counts apart', () => {
    const capsules = offer(1, 'Veļas kapsulas Mayeri Sensitive32gab');
    const washCount = offer(2, 'Veļas mazgāšanas kapsulas MAYERI Sensitive 32m.r.');
    const fewerCapsules = offer(2, 'Veļas mazgāšanas kapsulas MAYERI Sensitive 28m.r.');
    const liquid = offer(1, 'Veļ. mīkst. Silan Sensitive 130MR 2,86L');
    const fewerWashes = offer(2, 'Veļas mīkstinātājs SILAN Sensitive 125m.r.2,86L');

    expect(groupedOffers([capsules, washCount, fewerCapsules])).toEqual([[capsules, washCount], [fewerCapsules]]);
    expect(groupedOffers([liquid, fewerWashes])).toEqual([[liquid], [fewerWashes]]);
  });

  it('groups known single-item toothbrush listings and preserves bristle stiffness', () => {
    const soft = offer(1, 'Z.birste Jordan clean smile,mīksta');
    const softMaxima = offer(2, 'Zobu birste JORDAN Clean Smile soft');
    const medium = offer(2, 'Zobu birste JORDAN Clean Smile medium');

    expect(groupedOffers([soft, medium, softMaxima])).toEqual([[soft, softMaxima], [medium]]);
  });

  it('reads shop abbreviations for vodka, beer drinks and bottles, and repeated words', () => {
    const tabasco = offer(12, 'Absolut Tabasco degvīns 0,7L, 38%');
    const tabascoOutlet = offer(13, 'Degv. Absolut Tabasco 38%, 0.7l, 38%');
    const medalus = offer(13, 'Alus dz. Iļģuciema Medalus Oriģinālais 5.5%, 1l, 5.5%');
    const medalusSuperAlko = offer(14, 'Iļģuciema Medalus Oriģinālais 5,5% 100cl');
    const bralis = offer(12, 'Brālis Senču alus pud 0,5L 4%, 4%');
    const bralisOutlet = offer(13, 'Alus Brālis Senču 4%, 0.5l, 4%');
    const triple = offer(12, 'Jameson Triple viskijs 0,7L, 40%');
    const tripleOutlet = offer(13, 'Viskijs Jameson Triple Triple 40%, 0.7l, 40%');

    expect(groupedOffers([tabasco, medalus, bralis, triple, tabascoOutlet, medalusSuperAlko, bralisOutlet, tripleOutlet]))
      .toEqual([[tabasco, tabascoOutlet], [medalus, medalusSuperAlko], [bralis, bralisOutlet], [triple, tripleOutlet]]);
  });

  it('allows a rounded strength for wine and beer but not a different spirit strength', () => {
    const wine = offer(10, 'Felicita Prosecco Demi Sec, Dzirkstošais vīns, 11%, 0.75L');
    const wineVynoteka = offer(12, 'Felicita Prosecco Demi Sec dzirkstošais vīns 0,75L, 11%');
    const wineSuperAlko = offer(14, 'Felicita Prosecco Demi Sec 10,5% 75cl');
    const gin = offer(10, 'Hedonya Green London Dry Gin, Džins, 40%, 0.7L');
    const ginVynoteka = offer(12, 'Hedonya London Green Dry Gin 0,7 l, 40.3%');
    const beer = offer(12, 'Užavas Gaišais 0,5L, 4.7%');
    const roundedBeer = offer(10, 'Užavas Gaišais, Alus, 4.6%, 0.5L');
    const strongerBeer = offer(13, 'Alus Užavas Gaišais 5.2%, 0.5l, 5.2%');

    expect(groupedOffers([wine, gin, beer, wineVynoteka, ginVynoteka, wineSuperAlko, roundedBeer, strongerBeer]))
      .toEqual([[wine, wineVynoteka, wineSuperAlko], [gin], [beer, roundedBeer], [ginVynoteka], [strongerBeer]]);
  });

  it('reads every apostrophe style the shops use, including the acute accent', () => {
    const blackberry = offer(14, 'Jack Daniel´s Blackberry 35% 70cl');
    const blackberryVynoteka = offer(12, 'Jack Daniels Blackberry viskijs 0,7L, 35%');
    const tennessee = offer(14, 'Jack Daniel´s Tennessee Whiskey 40% 70cl');
    const plain = offer(10, 'Jack Daniels, Viskijs, 40%, 0.7L');
    const quote = offer(13, 'Viskijs Jack Daniel‘s 40%, 0.7l, 40%');

    expect(groupedOffers([blackberry, tennessee, blackberryVynoteka, plain, quote]))
      .toEqual([[blackberry, blackberryVynoteka], [tennessee, plain, quote]]);
  });

  it('ignores the word Tennessee in Jack Daniel’s names, which only some shops add', () => {
    const singleBarrel = offer(14, 'Jack Daniel´s Single Barrel Tennessee Whiskey 45% 70cl');
    const singleBarrelVynoteka = offer(12, "Jack Daniel's Single Barrel 0,7 L, 45%");
    const singleBarrelOutlet = offer(13, 'Viskijs Jack Daniels Single Barrel 45%, 0.7l, 45%');
    const rye = offer(13, 'Viskijs Jack Daniels Straight Rye 45%, 0.7l, 45%');

    expect(groupedOffers([singleBarrel, rye, singleBarrelVynoteka, singleBarrelOutlet]))
      .toEqual([[singleBarrel, singleBarrelVynoteka, singleBarrelOutlet], [rye]]);
  });
  it('groups pharmacy listings by brand, product words and capsule count, however the shop writes the count', () => {
    const benu = offer(21, 'ICONFIT Omega 3-6-9 mīkstās kapsulas N90');
    const euroaptieka = offer(23, 'ICONFIT Omega 3-6-9 Taukskābes, 90 kapsulas');
    const meness = offer(20, 'ICONFIT Omega 3-6-9 mīkstās kapsulas, 90 gab.');
    const omega3 = offer(23, 'ICONFIT Omega 3, 60 kapsulas');
    const smaller = offer(20, 'OSTROVIT Omega 3 kapsulas, 30 gab.');
    const larger = offer(20, 'OSTROVIT Omega 3 kapsulas, 90 gab.');

    expect(groupedOffers([benu, omega3, euroaptieka, smaller, meness, larger]))
      .toEqual([[benu, euroaptieka, meness], [omega3], [smaller], [larger]]);
  });

  it('treats a dose, flavour, form or "zivju eļļa" that only one pharmacy gives as an optional detail', () => {
    const cardio = offer(21, 'MOLLERS Omega-3 Cardio zivju eļļa kapsulas N60');
    const cardioMeness = offer(20, 'MOLLERS Omega-3 Cardio kapsulas, 60 gab.');
    const cardioEuroaptieka = offer(23, 'MOLLERS Omega-3 Cardio, 60 kapsulas');
    const premium = offer(21, 'ICONFIT Omega 3 Premium (500mg EPA/250mg DHA) mīkstās kapsulas N90');
    const premiumEuroaptieka = offer(23, 'ICONFIT Premium Omega-3 Taukskābes, 90 kapsulas');
    const krill = offer(20, 'LYL KIDS IQ Krill Oil košļājamas pastilas ar augļu garšu, 30 gab.');
    const krillEuroaptieka = offer(23, 'LYL KIDS IQ Krill Oil, 30 košļājamas pastilas');

    expect(groupedOffers([cardio, premium, krill, cardioMeness, premiumEuroaptieka, krillEuroaptieka, cardioEuroaptieka]))
      .toEqual([[cardio, cardioMeness, cardioEuroaptieka], [premium, premiumEuroaptieka], [krill, krillEuroaptieka]]);
  });

  it('keeps pharmacy flavours and doses apart when shops give different ones', () => {
    const natural = offer(20, 'MOLLERS zivju eļļa (dabīga garša), 250 ml');
    const lemon = offer(20, 'MOLLERS Ar Citrona Garšu zivju eļļa, 250 ml');
    const naturalInternet = offer(22, 'Möller′s Omega-3 zivju eļļa ar dabīgu garšu, 250 ml');
    const lemonInternet = offer(22, 'Möller′s zivju eļļa OMEGA-3 ar citronu garšu, 250 ml');
    const fruit = offer(22, 'Möller′s Omega-3 zivju eļļa ar augļu garšu, 250 ml');
    const tablets = offer(20, 'NUROFEN 200 mg tabletes, 12 gab.');
    const coated = offer(23, 'NUROFEN 200 mg apvalkotās tabletes, N12');
    const stronger = offer(21, 'NUROFEN 400 mg tabletes N12');
    const chewable = offer(20, 'NUROFEN ORANGE 100 mg košļājamās kapsulas, 12 gab.');

    expect(groupedOffers([natural, lemon, naturalInternet, lemonInternet, fruit, tablets, coated, stronger, chewable]))
      .toEqual([[natural, naturalInternet], [lemon, lemonInternet], [fruit], [tablets, coated], [stronger], [chewable]]);
  });

  it('reads medicine strengths per ml and sachet counts, and leaves combined packs and unbranded listings alone', () => {
    const syrup = offer(20, 'NUROFEN For Children Orange 200 mg/5 ml suspensija, 100 ml');
    const syrupEuroaptieka = offer(23, 'NUROFEN FOR CHILDREN ORANGE 200 mg/5 ml apelsīnu suspensija, 100 ml');
    const syrupBenu = offer(21, 'NUROFEN for Children Orange 200mg/5 ml suspensija iekšķīgai lietošanai 100 ml');
    const sachets = offer(22, 'Magnesium Diasporal 300 direkt (magnijs) ar citronu garšu, 20 paciņas');
    const sachetsBenu = offer(21, 'MAGNESIUM Diasporal 300 direkt N20');
    const combined = offer(23, 'PREGNACARE PLUS OMEGA 3, 28 tabletes un 28 kapsulas');
    const capsules = offer(22, 'Pregnacare plus Omega-3, 56 kapsulas');
    const fishOil = offer(23, 'ZIVJU EĻĻA Omega-3 1000 mg, 30 gab.');
    const fishOilInternet = offer(22, 'Zivju eļļa Omega-3, 1000mg, 30 kapsulas');
    const generic = offer(21, 'PARACETAMOL 125 mg supozitoriji N10');
    const ratiopharm = offer(22, 'Paracetamols Ratiopharm 125mg, 10 supozitoriji');
    const ratiopharmEuroaptieka = offer(23, 'PARACETAMOL-RATIOPHARM 125 mg supozitoriji, N10');

    expect(groupedOffers([syrup, sachets, combined, fishOil, generic, ratiopharm, syrupEuroaptieka, sachetsBenu,
      capsules, fishOilInternet, syrupBenu, ratiopharmEuroaptieka]))
      .toEqual([[syrup, syrupEuroaptieka, syrupBenu], [sachets, sachetsBenu], [combined], [fishOil], [generic],
        [ratiopharm, ratiopharmEuroaptieka], [capsules], [fishOilInternet]]);
  });

  it('reads pharmacy brand spellings, international units and numbers that are part of the name', () => {
    const olimp = offer(21, 'OLIMPLABS Gold Omega-3 D3+K2 kapsulas N30');
    const olimpEuroaptieka = offer(23, 'OLIMP LABS GOLD OMEGA 3 D3 + K2, kapsulas, 30 gab.');
    const olimpInternet = offer(22, 'Olimp Labs Gold Omega 3 D3+K2, 30 kapsulas');
    const nateo = offer(20, 'NATEO D3 Plus Omega-3 SV4000 kapsulas, 60 gab.');
    const nateoInternet = offer(22, 'Nateo D3 Plus SV4000 Omega-3, 60 kapsulas');
    const daleron = offer(20, 'DALERON COLD 3 tabletes, 12 gab.');
    const daleronBenu = offer(21, 'DALERON Cold3 apvalkotās tabletes N12');
    const zentiva = offer(22, 'Ibuprofen ZTV 400 mg, 10 tabletes');
    const zentivaEuroaptieka = offer(23, 'IBUPROFEN Zentiva 400 mg tabletes, N10');

    expect(groupedOffers([olimp, nateo, daleron, zentiva, olimpEuroaptieka, nateoInternet, daleronBenu, olimpInternet,
      zentivaEuroaptieka]))
      .toEqual([[olimp, olimpEuroaptieka, olimpInternet], [nateo, nateoInternet], [daleron, daleronBenu],
        [zentiva, zentivaEuroaptieka]]);
  });

  it('matches confirmed percentage labels and keeps different medicine strengths separate', () => {
    const fluditec = offer(22, 'Fluditec sīrups 5%, 125 ml');
    const same = offer(20, 'FLUDITEC 50 mg/ml sīrups, 125 ml');
    const lower = offer(22, 'Fluditec sīrups 2%, 125 ml');
    const unknown = offer(21, 'FLUDITEC sīrups 125 ml');
    const fenistil = offer(22, 'Fenistil gels 0.1%, 30 g');
    const fenistilSame = offer(21, 'FENISTIL 1 mg/g gels 30g');
    const diclac = offer(20, 'DICLAC 1 % gels, 100 g');
    const strongerDiclac = offer(23, 'DICLAC 23,2 mg/g gels, 100 g');

    expect(groupedOffers([fluditec, same, lower, unknown, fenistil, fenistilSame, diclac, strongerDiclac]))
      .toEqual([[fluditec, same], [lower], [unknown], [fenistil, fenistilSame], [diclac], [strongerDiclac]]);
  });

  it('recognizes shortened descriptions of the same spray or drops', () => {
    const nasalSpray = offer(22, 'Otrivin deguna aerosols 0,1%, 10 ml');
    const nasalSpraySame = offer(21, 'OTRIVIN 1 mg/ml deguna aerosols, šķīdums 10ml');
    const nasalDrops = offer(23, 'OTRIVIN 0,1% deguna pilieni, 10 ml');
    const lowStrength = offer(20, 'OTRIVIN 0,5 mg/ml deguna pilieni, 10 ml');
    const eye = offer(23, 'ALLERGODIL 0,05% acu pilieni, 6 ml');
    const eyeSame = offer(21, 'ALLERGODIL 0,05% acu pilieni, šķīdums 6 ml');
    const unknown = offer(20, 'OTRIVIN deguna aerosols, 10 ml');

    expect(groupedOffers([nasalSpray, nasalSpraySame, nasalDrops, lowStrength, eye, eyeSame, unknown]))
      .toEqual([[nasalSpray, nasalSpraySame], [nasalDrops], [lowStrength], [eye, eyeSame], [unknown]]);
  });

  it('compares explicit concentrations per unit and preserves the order of combined strengths', () => {
    const flavamed = offer(22, 'Flavamed 30mg/5 ml šķīdums iekšķīgai lietošanai, 100 ml');
    const flavamedSame = offer(21, 'FLAVAMED 6 mg/ml sīrups 100 ml');
    const flavamedLower = offer(20, 'FLAVAMED 15 mg/5 ml sīrups, 100 ml');
    const duo = offer(22, 'Example Duo 5 mg/10 mg tabletes N20');
    const sameDuo = offer(20, 'Example Duo 5mg/10mg tabletes, 20 gab.');
    const otherDuo = offer(21, 'Example Duo 10 mg/5 mg tabletes N20');

    expect(groupedOffers([flavamed, flavamedSame, flavamedLower, duo, sameDuo, otherDuo]))
      .toEqual([[flavamed, flavamedSame], [flavamedLower], [duo, sameDuo], [otherDuo]]);
  });

  it('reads counts before form descriptions and distinguishes powder from effervescent tablets', () => {
    const powder = offer(23, 'ACC 200 mg pulveris, N20');
    const sachets = offer(22, 'ACC 200 pulveris iekšķīgi lietojama šķīduma pagatavošanai, 20 paciņas');
    const tablet = offer(20, 'ACC 200 mg putojošās tabletes, 20 gab.');
    const alkaSeltzer = offer(22, 'Alka-Seltzer, 10 putojošās tabletes');
    const alkaSeltzerSame = offer(20, 'ALKA-SELTZER 324 mg putojošās tabletes, 10 gab.');
    const sachetPowder = offer(23, 'LIVEO KIDS pulveris, 8 maisiņi');
    const sachetPowderSame = offer(20, 'LIVEO Kids paciņas, 8 gab.');

    expect(groupedOffers([powder, sachets, tablet, alkaSeltzer, alkaSeltzerSame, sachetPowder, sachetPowderSame]))
      .toEqual([[powder, sachets], [tablet], [alkaSeltzer, alkaSeltzerSame], [sachetPowder, sachetPowderSame]]);
  });

  it('matches the same single device model and keeps model numbers and pack counts distinct', () => {
    const thermometer = offer(22, 'B.WELL MED-3000 Bezkontakta infrasarkanais termometrs');
    const one = offer(21, 'B.WELL MED-3000 Bezkontakta infrasarkanais termometrs N1');
    const two = offer(23, 'B.WELL MED-3000 Bezkontakta infrasarkanais termometrs, 2 gab.');
    const otherModel = offer(20, 'B.WELL WF-4000 Bezkontakta infrasarkanais termometrs');
    const monitor = offer(22, 'B.Well PRO-22 automātiskais asinsspiediena mērītājs');
    const monitorSame = offer(23, 'B.WELL PRO-22 automātiskais asinsspiediena mērītājs, 1 gab.');
    const unnamed = offer(22, 'OMRON asinsspiediena mērītājs');
    const unnamedOther = offer(21, 'OMRON asinsspiediena mērītājs N1');

    expect(groupedOffers([thermometer, one, two, otherModel, monitor, monitorSame, unnamed, unnamedOther]))
      .toEqual([[thermometer, one], [two], [otherModel], [monitor, monitorSame], [unnamed], [unnamedOther]]);
  });

  it('compares both the volume and number of pharmacy containers and recognizes explicit container types', () => {
    const bottles = offer(20, 'RFF C 1000 Max Shots Ar Kurkumu Un Ingveru 25 ml pudelītes, 7 gab.');
    const same = offer(23, 'RFF C 1000 MAX SHOTS ar kurkumu un ingveru 25ml, 7 gab.');
    const ampoules = offer(22, 'RFF C 1000 MAX SHOTS ar kurkumu un ingveru 25 ml ampulas, 7 gab.');
    const largerPack = offer(21, 'RFF C 1000 MAX SHOTS ar kurkumu un ingveru 25 ml, 14 gab.');

    expect(groupedOffers([bottles, same, largerPack])).toEqual([[bottles, same], [largerPack]]);
    expect(groupedOffers([bottles, ampoules])).toEqual([[bottles], [ampoules]]);
  });

  it('recognizes pharmacy skincare label wording and preserves SPF grades', () => {
    const oil = offer(21, 'BIODERMA Atoderm Huile de douche attīroša eļļa 1000 ml');
    const oilOther = offer(22, 'BIODERMA Atoderm Huile de douche dušas eļļa, 1 L');
    const smallOil = offer(23, 'BIODERMA Atoderm Huile de douche dušas eļļa, 200 ml');
    const spf = offer(21, 'BABE Sun SPF 50 fluīds 50ml');
    const spfPlus = offer(22, 'Babē SUN SPF50+ fluīds, 50 ml');
    const spotAge = offer(20, 'BIODERMA Photoderm SPOT-AGE SPF 50+ saules aizsarglīdzeklis, 40 ml');
    const spotAgeSame = offer(23, 'BIODERMA saules aizsargkrēms PHOTODERM SPOT-AGE SPF 50+, 40 ml');

    expect(groupedOffers([oil, oilOther, smallOil, spf, spfPlus, spotAge, spotAgeSame]))
      .toEqual([[oil, oilOther], [smallOil], [spf], [spfPlus], [spotAge, spotAgeSame]]);
  });

  it('matches shortened labels for the same test kit and orthopedic size', () => {
    const test = offer(22, 'Testera Tests laima IgG_IgM ātrai noteikšanai, 1 gb.');
    const testSame = offer(23, 'TESTERA Laima IgG/IgM ātrais noteikšanas tests, 1 gab.');
    const otherTest = offer(21, 'TESTERA D Vitamīna noteikšanas tests N1');
    const belt = offer(22, 'Lauma Medical saturoša josta mugurai XL, 1 gb.');
    const beltSame = offer(23, 'LAUMA MEDICAL saturoša josta mugurai (mod.111), XL izmērs, 1 gab.');
    const otherSize = offer(23, 'LAUMA MEDICAL saturoša josta mugurai (mod.111), L izmērs, 1 gab.');

    expect(groupedOffers([test, testSame, otherTest, belt, beltSame, otherSize]))
      .toEqual([[test, testSame], [otherTest], [belt, beltSame], [otherSize]]);
  });

  it('matches a Classic, Premium or Original that only one shop adds but not two different ones', () => {
    const rimi = offer(1, 'Šķīstošā kafija Nescafe Strong 250g');
    const maxima = offer(2, 'Šķīstošā kafija NESCAFE Classic Strong 250g');
    const original = offer(1, 'Trifeles Pergale Original 200g');
    const classic = offer(2, 'Trifeles PERGALE Classic 200g');

    expect(groupedOffers([rimi, maxima, original, classic])).toEqual([[rimi, maxima], [original], [classic]]);
  });

  it('treats packaging, oil refinement and roasting that only one shop gives as optional details', () => {
    const jam = offer(1, 'Ievārījums Pūre aveņu 410g');
    const jamBucket = offer(2, 'Ievārījums PŪRE aveņu 410g spainītī');
    const oil = offer(1, 'Rapšu eļļa Floriol pirmā spieduma 1l');
    const oilPlain = offer(2, 'Rapšu eļļa FLORIOL 1l');
    const seeds = offer(1, 'Saulespuķu sēklas Fishka grauzd. ar sāli 100g');
    const seedsPlain = offer(2, 'Saulespuķu sēklas FISHKA ar sāli 100g');

    expect(groupedOffers([jam, jamBucket, oil, oilPlain, seeds, seedsPlain]))
      .toEqual([[jam, jamBucket], [oil, oilPlain], [seeds, seedsPlain]]);
  });

  it('still matches two plain listings when one shop also sells a variant with a detail', () => {
    const rimi = offer(1, 'Saulespuķu eļļa Bionaturalis BIO 1l');
    const maxima = offer(2, 'BIO saulespuķu eļļa BIONATURALIS 1L');
    const unrefined = offer(2, 'BIO saulespuķu eļļa nerafinēta BIONATURALIS 1L');
    const spray = offer(1, 'Kondic. Gliss Full Hair Wonder izsmidz. 200ml');
    const spraySame = offer(2, 'Izsmidzināms kondicionieris GLISS Full Hair Wonder 200ml');
    const conditioner = offer(2, 'Kondicionieris GLISS Full Hair Wonder 200ml');

    expect(groupedOffers([rimi, maxima, unrefined, spray, spraySame, conditioner]))
      .toEqual([[rimi, maxima], [unrefined], [spray, spraySame], [conditioner]]);
  });

  it('lets one shop leave out a type word but not two shops each leave out a different one', () => {
    const peas = offer(1, 'Zaļie zirnīši Kronis 460g');
    const cannedPeas = offer(2, 'Konservēti zaļie zirnīši KRONIS 460g');
    const beanMix = offer(1, 'Pupiņu maisījums Heinz tomātu mērcē 415g');
    const cannedBeans = offer(2, 'Konservētas pupiņas tomātu mērcē HEINZ 415g');

    expect(groupedOffers([peas, cannedPeas, beanMix, cannedBeans]))
      .toEqual([[peas, cannedPeas], [beanMix], [cannedBeans]]);
  });

  it('reads deposit marks, wine abbreviations and alcohol-free beer while keeping strong beer apart', () => {
    const tea = offer(1, 'Ledus tēja Nestea persiku 1,5l');
    const teaDeposit = offer(2, 'Ledus tēja NESTEA persiku 1,5L D');
    const wine = offer(1, 'B.v. Doppio Passo Pinot Grigio 12,5% 0,75l');
    const wineSame = offer(2, 'Vīns DOPPIO PASSO PINOT GRIG 12,5% 0,75L');
    const alcoholFree = offer(1, 'Alus Leffe Blonde 0% 0,33l');
    const alcoholFreeSame = offer(2, 'Alus LEFFE Blonde bezalk.0% 330ml sk.D');
    const strong = offer(2, 'Alus LEFFE Blonde 6,6% 0,33L D');

    expect(groupedOffers([tea, teaDeposit, wine, wineSame, alcoholFree, alcoholFreeSame, strong]))
      .toEqual([[tea, teaDeposit], [wine, wineSame], [alcoholFree, alcoholFreeSame], [strong]]);
  });

  it('matches loose sweets sold by weight and boxes of chocolates', () => {
    const loose = offer(1, 'Konfektes Laima Sarkanā magone kg', { pricePerUnit: '18.99€/kg' });
    const looseSame = offer(2, 'Konfektes Sarkanā Magone LAIMA sver.', { pricePerUnit: '15.99€/kg' });
    const box = offer(1, 'Konfektes Raffaello 150g');
    const boxSame = offer(2, 'Konfekšu kārba RAFFAELLO 150g');

    expect(groupedOffers([loose, looseSame, box, boxSame])).toEqual([[loose, looseSame], [box, boxSame]]);
  });

  it('matches hair dye by its line and shade and keeps other shades apart', () => {
    const palette = offer(1, 'Matu krāsa Palette 1-0 melns (N1)');
    const paletteSame = offer(2, 'Palette ICC matu krāsa 1-0 melns');
    const olia = offer(1, 'Matu krāsa Garnier Olia 5.0 brūna 1gab.');
    const oliaSame = offer(2, 'Matu krāsa GARNIER OLIA 5.0');
    const otherShade = offer(2, 'Matu krāsa GARNIER OLIA 6.0');

    expect(groupedOffers([palette, paletteSame, olia, oliaSame, otherShade]))
      .toEqual([[palette, paletteSame], [olia, oliaSame], [otherShade]]);
  });

  it('reads baby formula ages written as month ranges and keeps formula stages apart', () => {
    const rimi = offer(1, 'Piena maisījums Aptamil 2 6-12 mēnešiem 800g');
    const maxima = offer(2, 'Piena maisījums APTAMIL 2 6+ 800g');
    const nextStage = offer(2, 'Piena maisījums APTAMIL 3 12+ 800g');

    expect(groupedOffers([rimi, maxima, nextStage])).toEqual([[rimi, maxima], [nextStage]]);
  });

  it('treats "for men" and the deodorant form as details that only one shop may give', () => {
    const gel = offer(1, 'Dušas želeja Old Spice Deep Sea vīr. 400ml');
    const gelSame = offer(2, 'Dušas želeja OLD SPICE Deep Sea 400ml');
    const stick = offer(1, 'Dezodorants Old Spice Tiger Claw 50ml');
    const stickSame = offer(2, 'Dezodorants OLD SPICE Tiger Claw zīmuļveida 50ml');

    expect(groupedOffers([gel, gelSame, stick, stickSame])).toEqual([[gel, gelSame], [stick, stickSame]]);
  });

  it('reads Wine Outlet wine abbreviations and allows another vintage strength for wine only', () => {
    const outlet = offer(13, 'Baltv. Roche Mazet Sauvignon Blanc 11.5%, 0.75l, 11.5%');
    const vynoteka = offer(12, 'Roche Mazet Sauvignon blanc 0,75L, 12%');
    const red = offer(13, 'Sarkanv. Frontera Cabernet Sauvignon 12.5%, 0.75l, 12.5%');
    const redVynoteka = offer(12, 'Frontera Cabernet Sauvignon 0,75 L, 12%');
    const redSuperAlko = offer(14, 'Frontera Cabernet Sauvignon 13% 75cl');
    const sparkling = offer(13, 'Dz.vīns Zonin Prosecco Cuvee 1821 11%, 0.75l, 11%');
    const sparklingVynoteka = offer(12, 'Zonin Prosecco Cuvee 1821 0,75 L, 11%');
    const stronger = offer(14, 'Daos Chardonnay 14% 75cl');
    const weaker = offer(12, 'Daos Chardonnay 0,75 L, 12%');

    expect(groupedOffers([outlet, red, sparkling, stronger, vynoteka, redVynoteka, redSuperAlko, sparklingVynoteka, weaker]))
      .toEqual([[outlet, vynoteka], [red, redVynoteka, redSuperAlko], [sparkling, sparklingVynoteka], [stronger], [weaker]]);
  });

  it('matches beer whether or not the shop names the drink, and keeps the can or bottle another listing names', () => {
    const urquell = offer(10, 'Pilsner Urquell, Alus, 4.4%, 0.5L');
    const urquellSuperAlko = offer(14, 'Pilsner Urquell  4,4% 50cl');
    const urquellBottle = offer(14, 'Pilsner Urquell 4,4% 50cl Pud.');
    const guinness = offer(12, 'Guinness Draught 0,44 L, 4.2%');
    const guinnessSuperAlko = offer(14, 'Guinness Draught 4,1% 44cl');
    const jever = offer(10, 'Jever Pilsener, Alus, 4.9%, 0.5L');
    const jeverSuperAlko = offer(14, 'Jever Pilsner 4,9% 50cl');
    const multipack = offer(12, 'Valmiermuiža Gaišais 4*0,5 L, 5.2%');
    const multipackSuperAlko = offer(14, 'Valmiermuiža Gaišais 5.2% 4 x 50cl');

    expect(groupedOffers([urquell, guinness, jever, multipack, urquellSuperAlko, urquellBottle, guinnessSuperAlko,
      jeverSuperAlko, multipackSuperAlko]))
      .toEqual([[urquell, urquellSuperAlko], [guinness, guinnessSuperAlko], [jever, jeverSuperAlko],
        [multipack, multipackSuperAlko], [urquellBottle]]);
  });

  it('reads brandy stars, a rounded spirit strength, liqueur endings and whisky malt wording', () => {
    const metaxa = offer(13, 'Alk.dz. Metaxa 5 zv. 38%, 0.7l, 38%');
    const metaxaSuperAlko = offer(14, 'Metaxa 5* 38% 70cl');
    const nemiroff = offer(10, 'Nemiroff Wild Cranberry De Luxe, Degvīns, 37.5%, 0.7L');
    const nemiroffVynoteka = offer(12, 'Nemiroff Wild Cranberry De Luxe 0,7 L, 38%');
    const rhubarb = offer(13, 'Liķieris Koskenkorva Rabarberu 21%, 0.5l, 21%');
    const rhubarbSuperAlko = offer(14, 'Koskenkorva Rabarbers 21% 50cl');
    const malt = offer(10, 'Glenfiddich 12YO, Viskijs, 40%, 0.7L');
    const maltSuperAlko = offer(14, 'Glenfiddich 12YO Single Malt 40% 70cl');
    const scotch = offer(13, 'Viskijs Back to Black Scotch Whiskey 40%, 0.7l, 40%');
    const scotchSuperAlko = offer(14, 'Back to Black Blended Scotch 40% 70cl');
    const irish = offer(14, 'Back to Black Irish Whiskey 40% 70cl');

    expect(groupedOffers([metaxa, nemiroff, rhubarb, malt, scotch, metaxaSuperAlko, nemiroffVynoteka, rhubarbSuperAlko,
      maltSuperAlko, scotchSuperAlko, irish]))
      .toEqual([[metaxa, metaxaSuperAlko], [nemiroff, nemiroffVynoteka], [rhubarb, rhubarbSuperAlko],
        [malt, maltSuperAlko], [scotch, scotchSuperAlko], [irish]]);
  });
});
