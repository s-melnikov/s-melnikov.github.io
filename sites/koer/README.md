# Návrh webu KOER.cz

[Otevřít demo](index.html)

Nová úvodní stránka spojuje katalog pro domácnosti s poptávkou pro montážní firmy, projektanty a prodejce. Demo je v češtině a obsahuje jedenáct modelů z nabídky KOER.cz. Stačí otevřít `index.html`. Stránka využívá místní soubory a nepotřebuje server ani sestavení.

## Co jsme zjistili na současném webu

- Úvodní stránka zobrazuje opakovaný obsah úvodního banneru a kombinuje české a anglické názvy. Demo nabízí jeden krátký úvod a kategorie podle toho, jak zákazníci produkty hledají. [Úvodní stránka KOER.cz](https://www.koer.cz/)
- Obchod uvádí stovky položek. Část sortimentu má parametry v technických článcích a část na produktových stránkách. V demu mají karty stejnou strukturu s názvem, kódem a hlavními parametry. [Obchod KOER.cz](https://www.koer.cz/shop/) · [Příklad produktové stránky](https://www.koer.cz/product/mosazne-prime-sroubeni-s-plochym-tesnenim-koer-kr-343-1-2/) · [Příklad technického článku](https://www.koer.cz/pp-rc/polipropilenovaya-truba-pn-20-kr-pps/)
- Stránka o firmě zmiňuje zázemí pro partnery. V demu na tuto nabídku navazuje vstup pro firmy s vlastním pracovním postupem. [O společnosti KOER](https://www.koer.cz/company/)

## Tři scénáře k vyzkoušení

1. **Vyhledání výrobku.** Zadejte `zlab 600`, `ventil 1/2` nebo `kb7200105`. Našeptávač nabízí výrobky, kategorie a poradnu. Vyhledávání zohledňuje běžné zápisy kódů, diakritiku a rozměry. Výsledky lze zúžit podle kategorie, materiálu nebo povrchu.
2. **Výběr pro domácnost.** Otevřete kategorii, prohlédněte parametry a uložte si zajímavý výrobek. Poradna shrnuje, co před výběrem změřit. Z detailu lze přejít k původnímu výrobku KOER.
3. **Poptávka pro firmu.** Uložte několik položek, upravte množství a vytvořte souhrn. Souhrn jde stáhnout jako text nebo otevřít v poštovním programu. Údaje z formuláře zůstávají na stránce do zavření nebo obnovení, seznam výrobků se ukládá v prohlížeči.

## Doporučení pro ostrý web

1. **Sjednotit produktová data.** Napojit katalog na WooCommerce, sjednotit české názvy a strukturovat kódy, rozměry, povrchy a varianty. Na začátku pokrýt nejčastěji hledané kategorie a změřit podíl hledání bez výsledků.
2. **Přidat cestu k nákupu podle prodejního modelu KOER.** Ke konkrétnímu výrobku doplnit dostupnost a cenu, pokud je KOER zveřejňuje, případně odkaz na prodejce. U variant ukázat jejich rozdíly přímo v detailu.
3. **Ulehčit opakované nákupy firmám.** Přidat import seznamu kódů a množství z CSV, možnost sdílet seznam s kolegou a odeslání poptávky do obchodního systému s potvrzením přijetí.
4. **Zpřístupnit podklady u konkrétních variant.** Připojit montážní návody, výkresy a certifikáty k příslušným kódům. U položek s kompatibilními doplňky doporučit vhodný sifon, spojku nebo náhradní díl.

Demo používá logo, produktové fotky a výkres z KOER.cz. Dvě ilustrační fotografie vznikly vestavěným nástrojem ImageGen. Publikaci ostrého webu předchází potvrzení sortimentu, podkladů a prodejních údajů firmou KOER.

| Soubor | Zadání ilustrace |
| --- | --- |
| [assets/bathroom.webp](assets/bathroom.webp) | Fotorealistická koupelna s travertinem, oválným bílým umyvadlem a vysokou kartáčovanou baterií. Měkké denní světlo zprava a kompozice pro úvodní banner. |
| [assets/trade.webp](assets/trade.webp) | Detail mosazných ventilů a závitových spojek na tmavé pracovní ploše. Tlumená vínová páčka, boční světlo a důraz na povrch materiálu. |
