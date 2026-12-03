## build using :

docker build -t price-front .

## run using

docker run -p 80:80 price-front

## Experimental product grouping

On a grocery or alcohol search or category page, turn on **Group matching products (beta)** to see possible matches in the current results. Each group shows the original shop listings and prices. Select a listing to open its details. The switch starts off on first use and remembers your choice across groceries and alcohol in this browser.

Fresh fruit and vegetables appear as **Comparable produce** when the variety and selling unit match and any stated attributes are compatible. When both listings give a size range, those ranges must overlap. Groups show each shop’s unit price when available.

Ice cream listings can match on their shared weight when one shop also lists millilitres. When both shops provide a volume, the volumes must agree.

Alcohol listings can match when the product and edition, alcohol strength, bottle volume, and pack count agree. Groups show each shop’s price per litre when available.

Names can also match when they differ only by shop abbreviations or word endings (“Raudzēts piena prod.” / “produkts”, “Degv.” / “degvīns”, “Valmiermuižas” / “Valmiermuiža”), when only one shop gives a percentage or a product number (“Sviests Cesvaine 82% 180g”, “Spaghetti Nr.15”), or when a wine or beer strength is rounded differently (10.5% / 11%). Such a listing joins a group only when it fits exactly one listing in each other shop. Within a group the cheapest offer comes first and is marked.
