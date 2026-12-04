## build using :

docker build -t price-front .

## run using

docker run -p 80:80 price-front

## Experimental product grouping

On a grocery, alcohol or pharmacy search or category page, turn on **Group matching products (beta)** to see possible matches in the current results. Each group shows the original shop listings and prices. Select a listing to open its details. The switch starts off on first use and remembers your choice across groceries, alcohol and pharmacy in this browser.

Fresh fruit and vegetables appear as **Comparable produce** when the variety and selling unit match and any stated attributes are compatible. When both listings give a size range, those ranges must overlap. Groups show each shop’s unit price when available.

Grocery grouping recognizes branded deli products sold by weight, deposit labels on drinks, and net and drained weights on preserved foods. It also reads baby food ages, diaper sizes and counts, paper rolls and layers, and detergent wash counts as part of the listing details.

Ice cream listings can match on their shared weight when one shop also lists millilitres. When both shops provide a volume, the volumes must agree.

Alcohol grouping compares the product edition, alcohol strength, bottle or can volume, pack count, and stated packaging. Labels such as “GB” and “Papīra kaste” describe a gift box, which has a separate identity from a plain bottle. Wine and beer can match with small differences in reported strength. Groups show each shop’s price per litre when available.

Pharmacy grouping compares the branded product, pack size, and stated strength, form, flavour, and container. It reads equivalent count labels such as “kapsulas N60” and “60 kapsulas”. Selected medicine labels use confirmed strength equivalents, and products such as Fluditec require a known strength and form. Equipment from recognized brands can match by model even when a shop omits the single-unit count. Different SPF grades stay separate. Generic drug names, plain fish oil, and combined packs such as “28 tabletes un 28 kapsulas” appear individually.

Names can also match when they differ only by shop abbreviations or word endings (“Raudzēts piena prod.” / “produkts”, “Degv.” / “degvīns”, “Valmiermuižas” / “Valmiermuiža”), when only one shop gives a percentage or a product number (“Sviests Cesvaine 82% 180g”, “Spaghetti Nr.15”), or when a wine or beer strength is rounded differently (10.5% / 11%). Such a listing joins a group only when it fits exactly one listing in each other shop. Within a group the cheapest offer comes first and is marked.
