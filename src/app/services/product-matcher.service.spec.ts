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
    const ginVynoteka = offer(12, 'Hedonya London Green Dry Gin 0,7 l, 43%');
    const beer = offer(12, 'Užavas Gaišais 0,5L, 4.7%');
    const strongerBeer = offer(13, 'Alus Užavas Gaišais 5.2%, 0.5l, 5.2%');

    expect(groupedOffers([wine, gin, beer, wineVynoteka, ginVynoteka, wineSuperAlko, strongerBeer]))
      .toEqual([[wine, wineVynoteka, wineSuperAlko], [gin], [beer], [ginVynoteka], [strongerBeer]]);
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
});
