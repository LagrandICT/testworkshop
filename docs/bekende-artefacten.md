## Bekende artefacten (geen fout)

Deze verschijnselen horen bij de opzet van de oefenwebshop en zijn geen fout. Teams die ze melden krijgen er geen punten voor.

- **Bewerkbare opslag:** de data van de nepserver staat in de browseropslag (`server:*`) en kan daar met de ontwikkelaarstools worden aangepast.
- **Eigen opslag van de shop:** ook de eigen opslag van de shop (`shop:*`) aanpassen met de ontwikkelaarstools is toegestaan en geen bevinding, net als `server:*`.
- **Data per browser:** bestellingen en mandje zijn per browser. Twee laptops van hetzelfde team delen geen bestellingen.
- **Gesimuleerde wachttijd:** acties duren bewust even, zoals bij een echte server.
- **Bankpagina:** de betaalpagina van de bank maakt deel uit van dezelfde site en heeft dus hetzelfde adres als de shop.
- **Gewicht bij kleding:** bij elk product staat onder Specificaties het gewicht, ook bij jassen, truien en shirts. Dat hoort bij een outdoorwinkel en is geen fout.
- **Verzoeken aan de server:** de winkel praat met zijn server via verzoeken aan `api/...`. Die zijn zichtbaar in het tabblad Netwerk van de ontwikkelaarstools en kunnen daar worden gekopieerd, aangepast en opnieuw verstuurd. Dat mag en is op zich geen bevinding; het wordt pas een bevinding als de server iets onjuists accepteert. De service worker die deze verzoeken afhandelt, hoort bij de oefenwebshop.
- **Prijs bij de bestelling:** de winkel stuurt bij het plaatsen van een bestelling per artikel een stukprijs (`unitPrice`) mee. Die aanpassen is alleen een bevinding als het totaalbedrag van de bestelling de aangepaste prijs volgt.
- **E-mailadres:** het e-mailadres wordt niet streng gecontroleerd; ook een adres met een spatie wordt geaccepteerd.
- **Terug vanaf het overzicht:** wie met de knop Terug van de browser van Overzicht en betalen naar Bezorging gaat, ziet lege bezorgvelden.
- **Verder winkelen in de afrekenstap:** Overzicht en betalen heeft geen knop Verder winkelen. Antwoord van de PO: "Bewust: in de afrekenstap houden we de klant bij het betalen; via het logo kom je terug in de winkel."
- **Bestellingen en mandje na de omschakeling:** na de overgang naar de tweede versie van de winkel blijven bestellingen en mandje uit de eerste versie bestaan en houden ze wat de eerste versie ermee deed, bijvoorbeeld een geannuleerde betaling die als betaald is opgeslagen. Dat is geen nieuwe fout in de tweede versie.
- **Nieuw en Populair:** dit zijn labels die de shop aan een product geeft; ze volgen niet uit een datum of verkoopcijfers.
- **Tien producten per pagina:** een pagina toont tien producten, de laatste pagina eventueel minder. Hoeveel producten er naast elkaar passen, hangt af van de breedte van het scherm. Daardoor is de laatste rij van een pagina soms niet vol, terwijl de volgende pagina nog producten heeft. Dat is geen fout.
- **Zoeken in de beschrijving:** zoeken vindt ook producten waarvan alleen de beschrijving de zoekterm bevat, zoals Sjaal Noord (van lamswol) bij "lam".
