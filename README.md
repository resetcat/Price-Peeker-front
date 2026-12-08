## build using :

docker build -t price-front .

## run using

docker run -p 80:80 price-front

## Product pages

Rimi and Barbora product titles link to shareable pages with the shop's price and nutrition when available. Grouped cards provide one link per supported shop. The backend renders the page and its JSON-LD in the initial response.

With the local backend running, open a product such as [Rimi sēklu tostermaize](http://localhost:3080/products/rimi/948041). The production frontend uses the same routes through its existing `/api` prefix.

The backend serves the grocery price index and sitemap on port 3080 during local development. [Grocery price index](http://localhost:3080/cenas) · [Sitemap](http://localhost:3080/sitemap.xml)

## Experimental product grouping

On a grocery, alcohol or pharmacy search or category page, turn on **Group matching products (beta)** to see possible matches in the current results. Each group shows the original shop listings and prices. Select a listing to open its details. The switch starts off on first use and remembers your choice across groceries, alcohol and pharmacy in this browser.

Fresh fruit and vegetables appear as **Comparable produce** when the variety and selling unit match and any stated attributes are compatible. When both listings give a size range, those ranges must overlap. Groups show each shop’s unit price when available.

Grocery grouping recognizes branded deli products, sausages and loose sweets sold by weight, deposit labels on drinks, and net and drained weights on preserved foods. It also reads baby food ages (including ranges such as “6-12 mēn.”), diaper sizes and counts, paper rolls and layers, and detergent wash counts as part of the listing details. Details that only one shop gives are optional: packaging (“spainītī”, “stiklā”, “izsmidzināms”, “zīmuļveida”), oil refinement, roasted nuts, carbonation, wine colour (“B.v.”, “S.v.”) and toiletries “for men”. When a shop sells the same name with and without such a detail, a listing pairs with the one that gives the same detail. Hair dye matches by its line and shade (“Palette 1-0”), and toothbrushes and magazines match as single items.

Ice cream listings can match on their shared weight when one shop also lists millilitres. When both shops provide a volume, the volumes must agree.

Alcohol grouping compares the product edition, alcohol strength, bottle or can volume, pack count, and stated packaging. Labels such as “GB” and “Papīra kaste” describe a gift box, which has a separate identity from a plain bottle. Grouping also reads the shops’ own wording: wine abbreviations (“Baltv.”, “Sarkanv.”, “Dz.vīns”), brandy stars (“Metaxa 5*” / “5 zv.”), whisky ages with or without “Single Malt”, and a drink type that only some shops name (“Pilsner Urquell, Alus”). Wine can match with up to one percentage point of difference in reported strength (another vintage), beer and other light drinks with a few tenths, and a spirit only when a shop rounds 37.5% to 38%. Groups show each shop’s price per litre when available.

Pharmacy grouping compares the branded product, pack size, and stated strength, form, flavour, and container. It reads equivalent count labels such as “kapsulas N60” and “60 kapsulas”. Selected medicine labels use confirmed strength equivalents, and products such as Fluditec require a known strength and form. Equipment from recognized brands can match by model even when a shop omits the single-unit count. Different SPF grades stay separate. Generic drug names, plain fish oil, and combined packs such as “28 tabletes un 28 kapsulas” appear individually.

Names can also match when they differ only by shop abbreviations or word endings (“Raudzēts piena prod.” / “produkts”, “Degv.” / “degvīns”, “Valmiermuižas” / “Valmiermuiža”), when only one shop gives a percentage or a product number (“Sviests Cesvaine 82% 180g”, “Spaghetti Nr.15”), or when a wine or beer strength is rounded differently (10.5% / 11%). Names can also match when one shop adds “Classic”, “Premium” or “Original”, or a type word such as “Konservēti”, “Saldēti” or “Zāļu tēja”, but not when the two shops each add a different one. A producer that one shop leaves out (“Cepumi Cirks” / “Cepumi Cirks SELGA”) is accepted when the unit price agrees or the producer is a known one; shops’ own brands never match another brand. Such a listing joins a group only when it fits exactly one listing in each other shop. Within a group the cheapest offer comes first and is marked.
