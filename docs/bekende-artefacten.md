## Bekende artefacten (geen fout)

Deze verschijnselen horen bij de opzet van de oefenwebshop en zijn geen fout. Teams die ze melden krijgen er geen punten voor.

- **Bewerkbare opslag:** de data van de nepserver staat in de browseropslag (`server:*`) en kan daar met de ontwikkelaarstools worden aangepast.
- **Eigen opslag van de shop:** ook de eigen opslag van de shop (`shop:*`) aanpassen met de ontwikkelaarstools is toegestaan en geen bevinding, net als `server:*`.
- **Data per browser:** bestellingen en mandje zijn per browser. Twee laptops van hetzelfde team delen geen bestellingen.
- **Gesimuleerde wachttijd:** acties duren bewust even, zoals bij een echte server.
- **Bankpagina:** de betaalpagina van de bank maakt deel uit van dezelfde site en heeft dus hetzelfde adres als de shop.
- **Gewicht bij kleding:** bij elk product staat onder Specificaties het gewicht, ook bij jassen, truien en shirts. Dat hoort bij een outdoorwinkel en is geen fout.
- **Verzoeken aan de server:** de winkel praat met zijn server via verzoeken aan `api/...`. Die zijn zichtbaar in het tabblad Netwerk van de ontwikkelaarstools en kunnen daar worden gekopieerd, aangepast en opnieuw verstuurd. Dat mag en is op zich geen bevinding; het is er alleen een als de server iets onjuists accepteert. De service worker die deze verzoeken afhandelt hoort bij de oefenwebshop.
- **Prijs bij de bestelling:** de winkel stuurt bij het plaatsen van een bestelling per artikel een stukprijs (`unitPrice`) mee. Die aanpassen is alleen een bevinding als het totaalbedrag van de bestelling de aangepaste prijs volgt.
