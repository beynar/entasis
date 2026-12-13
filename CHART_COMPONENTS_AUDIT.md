# Revue des graphiques Entasis face aux projets open source

13 décembre 2026 · Copie de travail locale d’Entasis 0.30.7, basée sur `ee67aa69`, avec les composants en cours de développement. Les constats portent sur cette copie. Ils ne décrivent pas nécessairement la version publiée.

## Mise en œuvre après la revue

Les sections à partir de « Décision proposée » conservent les observations initiales. Les changements ci-dessous sont présents dans la copie de travail. La procédure de mesure en fin de document produit désormais les résultats de la colonne « Après ».

| Composant                                                        | Comportement livré et exemple interactif dans la documentation                                                                                       |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| [BulletChart](src/routes/components/bullet-chart/+page.svelte)   | Valeurs réelles, dépassements localisés, seuils nommés, `showDelta` par rapport à la cible et comparaison de deux temps de réponse.                  |
| [HeatMap](src/routes/components/heat-map/+page.svelte)           | Légende de saturation, `center` et `belowColor`, statuts textuels, surbrillance croisée et fenêtre glissante de six mois avec une colonne manquante. |
| [RadialBar](src/routes/components/radial-bar/+page.svelte)       | Plage explicite, lien visuel avec la légende et `centerMode="active"` pour suivre l’anneau inspecté. Le centre reste fixe par défaut.                |
| [Waterfall](src/routes/components/waterfall/+page.svelte)        | Totaux inconnus jusqu’à une nouvelle valeur absolue, connecteurs interrompus, `showBalance` et exemple de dépenses.                                  |
| [Funnel](src/routes/components/funnel/+page.svelte)              | Surface vide à zéro, référence du taux nommée, écarts signés entre étapes et `showDelta` pour garder l’écart d’effectif visible.                     |
| [Gauge](src/routes/components/gauge/+page.svelte)                | Curseur absent si la mesure manque, plages nommées, lecture réelle au-delà des limites.                                                              |
| [NumberTicker](src/routes/components/number-ticker/+page.svelte) | Compteur à volets ou à défilement, avec une seule valeur affichée et lue. Le compteur ne reçoit pas le focus et ne montre pas d’infobulle.           |

Les valeurs `null` ou non finies sont indisponibles. Un effectif négatif dans Funnel suit cette convention. Pour les jauges, les positions restent bornées et les pourcentages reflètent la mesure réelle, même en dehors de 0–100 %. Le formateur vocal de Gauge reçoit la valeur réelle. Les textes de l’interface utilisent les huit catalogues de langue.

Un appui tactile sur une cellule, un anneau ou une étape avec détail activé affiche la lecture sous le composant. Un second appui sur la même donnée la masque. Les [tests communs](src/lib/components/chartReview.browser.test.ts) vérifient les gestes simulés, le clavier et des largeurs de 240, 360 et 720 px, avec des exemples en français, les deux directions de lecture et les thèmes clair et sombre. La vérification sur téléphone physique et avec lecteur d’écran reste à faire.

### Mesures de HeatMap après modification

Le [composant](src/lib/components/HeatMap/HeatMap.svelte) prépare l’infobulle de la cellule active à partir des événements de la grille. Le nom accessible est porté par la cellule. Le [thème](src/lib/components/HeatMap/heatMap.theme.ts) applique les transitions depuis le conteneur. Le tableau HTML et les SVG sont conservés.

| HTML seul       |            Avant |            Après |
| --------------- | ---------------: | ---------------: |
| 50 × 50, brut   | 1 282 538 octets |   920 772 octets |
| 50 × 50, gzip   |    45 780 octets |    40 512 octets |
| 100 × 100, brut | 5 125 379 octets | 3 676 113 octets |
| 100 × 100, gzip |   174 261 octets |   155 493 octets |

| Navigateur et matrice | Hydratation avant → après | Mise à jour avant → après | Regroupement avant → après |
| --------------------- | ------------------------: | ------------------------: | -------------------------: |
| Chromium, 50 × 50     |               109 → 63 ms |                15 → 16 ms |               365 → 248 ms |
| WebKit, 50 × 50       |               138 → 72 ms |                14 → 12 ms |               464 → 303 ms |
| Chromium, 100 × 100   |              564 → 229 ms |                59 → 48 ms |             1 818 → 949 ms |
| WebKit, 100 × 100     |              732 → 279 ms |                69 → 40 ms |           2 112 → 1 282 ms |

Sondes Vitest locales sur ordinateur avec thème clair et mouvement réduit. Médianes de trois passages par navigateur pour 50 × 50, un passage pour 100 × 100. Les temps sont indicatifs. Le HTML est injecté avant le chronométrage de `hydrate` et `flushSync`. Après cinq images, toutes les valeurs sont remplacées en ajoutant 3 modulo 101. Le regroupement est chronométré du passage de 360 à 720 px jusqu’à l’image qui suit le changement du nombre de tables. La cellule de la deuxième ligne et de la quinzième colonne a conservé le focus dans les deux versions.

À 10 000 cases, le regroupement reste coûteux. L’exemple de fenêtre temporelle borne le nombre de cellules créées et conserve une échelle commune. Aucune donnée n’est écartée automatiquement.

## Décision proposée

Conserver les cinq composants spécialisés. Leur intérêt tient à la combinaison d’une API métier courte, d’une mise en page qui suit le conteneur, de couleurs sémantiques et d’une lecture au clavier. **La première série de changements devrait rendre les chiffres fiables quand la plage, la référence ou une donnée manque.** Les variantes visuelles peuvent attendre.

| Composant                     | Ce qui fonctionne bien                                                          | Premier changement proposé                                                | Priorité                |
| ----------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ----------------------- |
| [BulletChart](#bulletchart)   | Une mesure et une cible restent distinctes sans grosse barre centrale           | Signaler les dépassements et conserver les deux chiffres réels            | Haute                   |
| [HeatMap](#heatmap)           | Regroupement des colonnes, maintien du focus, distinction entre zéro et absence | Faire correspondre la légende aux cases quand une seule borne est imposée | Haute                   |
| [RadialBar](#radialbar)       | Bornes propres à chaque anneau, relevés accessibles même sans légende visible   | Donner la plage qui explique le pourcentage                               | Haute                   |
| [Waterfall](#waterfall)       | Soldes, sous-totaux, remises à zéro et changement d’orientation                 | Distinguer une variation inconnue d’une variation nulle                   | Haute                   |
| [Funnel](#funnel)             | Ordre métier conservé, plusieurs bases de conversion, libellés adaptatifs       | Interrompre la forme à zéro et nommer la référence du taux                | Haute                   |
| [Gauge](#gauge)               | Curseur discret, seuils et adaptation des grands nombres                        | Partager la gestion des mesures indisponibles et hors échelle             | Haute, avec BulletChart |
| [NumberTicker](#numberticker) | Réutilisation des chiffres animés et du formatage localisé                      | Distinguer précision du détail et notation compacte                       | Secondaire              |

### Méthode et limites

J’ai comparé les sept composants à **18 projets**. Pour chaque famille, j’ai cherché une implémentation proche et des alternatives qui résolvent différemment un problème concret. Les comparaisons portent sur le sens des données, la géométrie, le redimensionnement, l’accès aux valeurs, les options utiles et le coût de rendu. Les liens ci-dessous renvoient au code ou à la documentation des projets. Les recommandations sont des choix proposés pour Entasis.

- **Composants et moteurs de graphiques** — Carbon Charts, Nivo, Plotly.js, LayerChart, Ant Design Charts, Recharts, Apache ECharts et Chart.js.
- **Grammaires et primitives** — Vega-Lite, D3, Observable Plot et seaborn.
- **Cas spécialisés et produit** — Metabase, FunnelGraph.js, d3-funnel, JustGage, NumberFlow et CountUp.js. Pour Metabase, seuls les fichiers du [frontend ouvert](https://github.com/metabase/metabase/blob/5e1e69aa717d3b14d9193f505ee5176c39cdc289/LICENSE.txt#L1-L7) sont pris comme référence.

Échantillon raisonné, sans prétention d’exhaustivité. J’ai exécuté les composants Entasis et étudié les exemples et le code des autres projets. Je n’ai pas comparé leurs performances en conditions identiques. Les tests de structure et de clavier ne remplacent ni un essai sur appareil tactile ni une session avec lecteur d’écran.

## BulletChart

**À conserver.** La [variante par défaut](src/lib/components/BulletChart/BulletChart.svelte#L47-L145) place un petit repère au-dessus de la piste. La cible a sa propre forme. Une personne peut choisir entre repère, bande et remplissage, puis régler la peinture et les coins séparément. Les [seuils](src/lib/utils/chartRange.ts) acceptent des entrées non triées. La dernière couleur gagne en cas de doublon. Le [test de mise en page](src/lib/components/chartSizing.browser.test.ts) vérifie que le titre cède la place à un grand nombre.

**Ce que les autres apportent.** [Carbon Charts](https://github.com/carbon-design-system/carbon-charts/blob/549bdc8316cc39a3997f42ae66b9621e318ca104/packages/core/src/model/bullet.ts#L17-L55) nomme la plage atteinte et sait [inclure la cible dans le calcul du domaine](https://github.com/carbon-design-system/carbon-charts/blob/549bdc8316cc39a3997f42ae66b9621e318ca104/packages/core/src/services/scales-cartesian.ts#L577-L590). [Nivo](https://nivo.rocks/bullet/) accepte plusieurs mesures et repères. [Vega-Lite](https://vega.github.io/vega-lite/examples/facet_bullet.html) montre comment répéter les indicateurs avec des échelles indépendantes. [Plotly](https://plotly.com/javascript/reference/indicator/) distingue la cible graphique de la référence servant à calculer un écart.

**Cas reproduit.** Sur 0–100 avec une mesure à 120 et une cible à 130, les deux repères sont à 100 % et le texte accessible dit « 100, Target 130 ». Le [contrat actuel](src/lib/components/BulletChart/bulletChart.props.ts) prévoit de borner la mesure. L’asymétrie fait perdre la mesure réelle et peut suggérer que l’objectif est atteint.

**Proposition.** Conserver l’échelle de l’auteur, surtout pour comparer plusieurs lignes. Borner la position et `aria-valuenow` selon le [modèle WAI-ARIA meter](https://www.w3.org/WAI/ARIA/apg/patterns/meter/). Conserver le chiffre reçu pour le texte visible, l’infobulle et `aria-valuetext`. Signaler le sens du débordement à côté de la valeur et de la cible. Exemple de lecture attendue, « 120 · cible 130 · toutes deux au-dessus de 100 ». Un repère de bord discret suffit. Vérifier aussi les dépassements par le bas et l’égalité exacte à 100.

**Ensuite.** Ajouter un libellé facultatif aux seuils, par exemple « dans le délai ». Montrer dans la documentation un groupe de lignes avec une échelle commune et un exemple de latence où une baisse est favorable. Attendre un cas d’usage précis avant d’ajouter plusieurs mesures par ligne.

## HeatMap

**À conserver.** La [grille](src/lib/components/HeatMap/HeatMap.svelte#L69-L161) mesure les intitulés dans leur police, répartit le reste des colonnes entre les groupes et retrouve la cellule active après redimensionnement. `wrap={false}` permet de garder une chronologie continue. Les [tables](src/lib/components/HeatMap/HeatMap.svelte#L195-L279) conservent leurs en-têtes et un texte par cellule. Les valeurs absentes ont un tiret distinct de zéro. Les [tests de redimensionnement](src/lib/components/chartSizing.browser.test.ts) couvrent le passage d’un groupe à l’autre au clavier.

**Ce que les autres apportent.** [Nivo](https://nivo.rocks/heatmap/) propose SVG et Canvas, ainsi qu’un [repérage simultané de la ligne et de la colonne](https://github.com/plouc/nivo/blob/master/packages/heatmap/src/defaults.ts). [seaborn](https://seaborn.pydata.org/generated/seaborn.heatmap.html) sépare centre, bornes, masquage et annotations. Son [mode robuste](https://github.com/mwaskom/seaborn/blob/c1cb287835852406691aed60ea0c62710f2c6b18/seaborn/matrix.py#L192-L208) utilise les centiles 2 et 98 pour les bornes automatiques. [D3](https://d3js.org/d3-scale/diverging) formalise une plage à trois points. [Observable Plot](https://github.com/observablehq/plot/blob/fddb8ce10b4a7dc459038321178d02ffa53dc2e8/docs/marks/cell.md#L125-L147) montre comment préserver les périodes manquantes sur l’axe.

**Cas reproduits.** Le [calcul des bornes](src/lib/components/HeatMap/HeatMap.svelte#L43-L68) et la [légende](src/lib/components/HeatMap/HeatMap.svelte#L282-L299) donnent deux situations différentes.

| Entrée                                            | Observation                                                                                    | Décision proposée                                                                                                                                                                                                                          |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `[[10, 20, 30]]`, `min={80}`, maximum automatique | Les trois cases ont une opacité de 0,12. La légende présente uniquement 80 à pleine intensité. | Conserver la borne explicite. Afficher une clé de faible intensité « < 80 » et les valeurs brutes dans le détail. Tester aussi le cas symétrique avec `max`.                                                                               |
| `[[0, 0, null]]`, domaine automatique             | Les deux zéros ont l’intensité maximale. La légende indique 0. La dernière case est un tiret.  | Distinguer une série constante d’une série saturée. Documenter la convention actuelle, déjà [testée](src/lib/components/HeatMap/heatMap.ssr.test.ts), et montrer comment réserver une intensité faible au zéro avec des bornes explicites. |

**Ensuite.** Pour des écarts de −2 à +20, proposer une palette divergente centrée sur zéro avec des rôles de couleur choisis par l’auteur. Montrer les valeurs de saturation. Un jeu de seuils explicites permet déjà une version discrète. Ajouter un repère de ligne et de colonne au focus comme au survol, et un détail consultable au toucher. Pour les dates, documenter l’insertion d’une colonne de `null` pour février manquant entre janvier et mars. Ajouter le seul intitulé de février déplacerait la lecture de mars.

### Coût du rendu serveur

Le regroupement règle la largeur. Le nombre de cellules générées reste égal au nombre de lignes multiplié par le nombre de colonnes.

| Matrice   | Cellules `td` | HTML brut en octets | HTML gzip en octets |
| --------- | ------------: | ------------------: | ------------------: |
| 7 × 24    |           168 |              87 409 |               4 108 |
| 7 × 52    |           364 |             187 421 |               7 536 |
| 50 × 50   |         2 500 |           1 282 538 |              45 780 |
| 100 × 100 |        10 000 |           5 125 379 |             174 261 |

Mesures du corps HTML seul avec le rendu serveur Svelte, sans thème ni intitulés d’axes. Elles ne mesurent ni le JavaScript livré, ni la mémoire, ni le temps d’hydratation. Chaque case présente contient notamment un texte, un SVG et un rectangle. La compression réduit le transfert, le navigateur doit toujours construire les éléments.

**Décision.** Garder les tables pour les petites matrices. Proposer d’abord un exemple de regroupement temporel ou de fenêtre de dates. Pour les grands volumes, mesurer ensuite l’hydratation, le redimensionnement et la navigation avec le thème actif sur mobile. Évaluer un rendu alternatif seulement si ces mesures le justifient et maintenir une lecture tabulaire équivalente.

## RadialBar

**À conserver.** Les [anneaux](src/lib/components/RadialBar/RadialBar.svelte#L47-L99) gardent leur identité lors d’un tri, chacun peut avoir ses bornes et chaque mesure reste [accessible](src/lib/components/RadialBar/RadialBar.svelte#L179-L209) lorsque la légende est masquée. Les variantes cercle et arc, l’épaisseur, le profil et l’indicateur couvrent déjà les usages courants.

**Ce que les autres apportent.** [LayerChart pour Svelte](https://github.com/techniq/layerchart/blob/6c36292a5a181a4859459dd82593303a64175b80/docs/src/examples/components/ArcChart/series-labels.svelte#L4-L33) annote trois séries de maxima 1 000, 30 et 12 directement sur les arcs. [Ant Design Charts](https://ant-design-charts.antgroup.com/en/components/plots/radial-bar) illustre la composition de pistes et l’empilement. [Nivo](https://github.com/plouc/nivo/blob/master/packages/radial-bar/src/types.ts) expose les angles, les grilles et les axes. [Recharts](https://recharts.github.io/en-US/api/RadialBarChart/) permet de régler la taille des barres et l’espace entre catégories.

**Cas reproduit.** Le premier anneau vaut 25. Au clavier, une flèche vers le bas sélectionne le deuxième, qui vaut 60 sur une plage de 20 à 100. L’infobulle affiche « Second · 60 / 100 · 50% ». Le calcul `(60 − 20) / (100 − 20) = 50 %` est juste. La fraction écrite suggère 60 %. Le centre reste à 25, conformément au [contrat de showValue](src/lib/components/RadialBar/radialBar.props.ts).

**Proposition.** Afficher « Second · 60 · 50 % de la plage 20–100 » quand le minimum est non nul. Utiliser la même description pour la lecture accessible. Tester aussi −40 à +40 avec une valeur de 0. Relier visuellement l’anneau actif à sa ligne de légende au clavier et au survol, même si deux anneaux ont la même couleur. Garder le centre fixe par défaut. Un centre qui suit la sélection peut venir ensuite, avec retour à la valeur principale à la sortie.

**Limite de densité.** À 160 px de diamètre et 12 anneaux en épaisseur normale, la [formule du trait](src/lib/components/RadialBar/RadialBar.svelte#L120-L126) donne environ 2,27 px par anneau, soit `46 / 12 × 0,74 × 160 / 200`. C’est un calcul géométrique. Pour comparer une longue liste ou des valeurs absolues sur des plages différentes, montrer aussi une liste de barres avec les unités. Éviter de masquer des séries automatiquement.

## Waterfall

**À conserver.** Le [modèle de calcul](src/lib/components/Waterfall/waterfall.ts) ouvre le solde avec la première valeur par défaut. Une variation modifie le solde, un total le relit et une valeur absolue le redéfinit. Les [connecteurs](src/lib/components/Waterfall/Waterfall.svelte#L73-L127) s’interrompent avant une nouvelle valeur absolue. La disposition automatique passe en lignes sous 72 px disponibles par étape. Un passage sous zéro est déjà couvert par les [tests de calcul et de rendu](src/lib/components/Waterfall/waterfall.ssr.test.ts).

**Ce que les autres apportent.** [Plotly](https://plotly.com/javascript/reference/waterfall/) distingue également variation, valeur absolue et total, avec une première valeur relative par défaut. La [recette Apache ECharts](https://echarts.apache.org/handbook/en/how-to/chart-types/bar/waterfall/) compose des barres empilées avec une série auxiliaire. Entasis évite cette préparation à l’utilisateur. [Vega-Lite](https://vega.github.io/vega-lite/examples/waterfall_chart.html) inscrit la variation dans la barre et le solde à son extrémité. [Ant Design Charts](https://ant-design-charts.antgroup.com/en/components/plots/waterfall) distingue les totaux et expose le style des connecteurs.

**Cas reproduits.** Au rendu serveur, la séquence `30 → NaN → total` annonce « missing · 0 · 30 → 30 » puis « total · 30 ». La [normalisation](src/lib/components/Waterfall/waterfall.ts#L6-L13) transforme toute valeur non finie en zéro. Une donnée absente peut ainsi produire un total d’apparence certaine. Pour une vraie variation nulle dans `10 → +0 → −12`, la barre mesure 1 px en orientation verticale en raison du [minimum visuel](src/lib/components/Waterfall/waterfall.theme.ts#L62-L70). Ce second comportement peut servir de repère de continuité.

**Proposition.** Définir un cas « inconnu » explicite. [Chart.js](https://www.chartjs.org/docs/latest/general/data-structures.html) emploie `null` pour une valeur sautée. Dans un cumul, une variation absente rend également le solde incertain. Accepter une lacune explicite, interrompre les connecteurs et signaler l’indisponibilité des soldes dérivés jusqu’à la prochaine valeur absolue connue. Préserver la variation affichable si elle est connue. Toute stratégie qui traite une lacune comme zéro devrait être un choix documenté de l’application.

**Test de décision.** Avec `30 → inconnu → total → absolute 12 → −2 → total`, le premier total est indisponible et le second vaut 10. Avec `30 → 0 → total`, le total vaut bien 30. Un second libellé de solde, si la place suffit, clarifierait aussi la différence entre une variation de −120 et un solde final de −20 après un départ à 100. Pour des dépenses, un exemple peut déjà inverser `increaseColor` et `decreaseColor`.

## Funnel

**À conserver.** Le [calcul](src/lib/components/Funnel/Funnel.svelte#L42-L70) respecte l’ordre fourni même si le volume remonte. Il sépare largeur relative au maximum et taux relatif au départ ou à l’étape précédente. Une division par zéro donne un tiret. Les [options existantes](src/lib/components/Funnel/funnel.props.ts) permettent d’aligner les étapes, de choisir les barres plates ou arrondies et de déplacer les textes au-dessus en espace réduit.

**Ce que les autres apportent.** [Plotly](https://plotly.com/javascript/reference/funnel/) distingue les pourcentages du départ, de l’étape précédente et du total. [Metabase](https://github.com/metabase/metabase/blob/5e1e69aa717d3b14d9193f505ee5176c39cdc289/frontend/src/metabase/visualizations/components/FunnelNormal.tsx#L168-L181) associe au taux global une variation signée. [FunnelGraph.js](https://github.com/greghub/funnel-graph-js/blob/d8537ef1f26850d8db157fe972af3c04f3a3c9d1/src/js/main.js#L299-L331) illustre une autre convention en rapportant la valeur au maximum. [Apache ECharts](https://github.com/apache/echarts/blob/master/src/chart/funnel/FunnelSeries.ts) expose tri, orientation et alignement. [d3-funnel](https://github.com/jakezatecky/d3-funnel) rend la hauteur et la pente configurables. [Nivo](https://nivo.rocks/funnel/) permet de séparer le calcul du rendu.

**Cas reproduit.** Avec `100 → 0 → 50`, `rate="previous"` et la forme par défaut, le texte de la deuxième étape indique correctement 0 %. Son [polygone](src/lib/components/Funnel/Funnel.svelte#L90-L110) va de 0 % de largeur en haut à 50 % en bas. Le triangle remplit un quart du rectangle réservé à cette étape. La forme décrit une transition vers la suivante, mais peut être lue comme un effectif positif. Le [test de remontée après zéro](src/lib/components/Funnel/funnel.browser.test.ts#L43-L60) utilise actuellement `shape="flat"`.

**Proposition.** Pour une étape à zéro, garder le libellé et laisser la zone de mesure vide. Faire repartir l’étape suivante à sa propre largeur. Étendre le test à la forme par défaut. Pour les séries qui remontent fréquemment, documenter dès maintenant `shape="flat"` et `align="start"`. Ne pas trier les volumes, ce qui changerait la séquence métier.

| Séquence      | Dernière étape par rapport au départ | Par rapport à la précédente | Variation depuis la précédente |
| ------------- | -----------------------------------: | --------------------------: | -----------------------------: |
| 100 → 80 → 60 |                                 60 % |                        75 % |      −20 personnes, soit −25 % |
| 80 → 100      |                                125 % |                       125 % |      +20 personnes, soit +25 % |
| 100 → 0 → 50  |                                 50 % |                    Indéfini |   +50 personnes, taux indéfini |

**Ensuite.** Nommer le dénominateur dans le détail, par exemple « 60 achats · 75 % des 80 paniers · 20 de moins ». Garder un seul taux dans la vue compacte. Le rapport au total de toutes les étapes est rarement utile pour un parcours où une même personne peut apparaître plusieurs fois.

## Gauge

[JustGage](https://github.com/toorshia/justgage) est une référence pour une jauge autonome et adaptative. [Apache ECharts](https://github.com/apache/echarts/blob/master/src/chart/gauge/GaugeSeries.ts) sépare progression, aiguille et graduations. Les [options Entasis](src/lib/components/Gauge/gauge.props.ts) couvrent déjà ces besoins avec un curseur discret, des plages colorées et une lecture centrale animée. Le [texte](src/lib/components/Gauge/Gauge.svelte#L230-L256) peut se compacter quand la place manque.

**Cas reproduit.** Avec `value={NaN}`, `min={20}` et `max={100}`, la jauge annonce 20. Le [repli sur le minimum](src/lib/components/Gauge/Gauge.svelte#L43-L45) confond une absence de mesure avec la borne basse. Prévoir une lecture « indisponible » sans curseur et sans mesure numérique fictive. Réutiliser la distinction entre valeur reçue et position bornée de BulletChart. Reporter les réglages fins de l’aiguille.

## NumberTicker

[NumberFlow pour Svelte](https://number-flow.barvian.me/svelte) propose entre autres le sens de rotation, le mouvement continu et des maxima par chiffre pour les horloges. [CountUp.js](https://github.com/inorganik/countUp.js/blob/master/src/countUp.ts#L138-L175) peut démarrer à l’entrée dans le champ visible. Entasis dispose déjà de [chiffres animés partagés](src/lib/components/AnimatedNumber/animatedNumber.mcp.ts), du mouvement réduit, de [valeurs bigint](src/lib/components/NumberTicker/numberTicker.props.ts) et de [tests sur les changements rapides](src/lib/components/NumberTicker/numberTicker.browser.test.ts).

**Cas reproduit.** En anglais avec `1234567.89`, notation compacte, zéro décimale et infobulle activée, le compteur affiche « 1M » et le détail « 1,234,568 ». Le [détail](src/lib/components/NumberTicker/NumberTicker.svelte#L39-L55) rétablit la notation standard tout en conservant l’arrondi demandé. Ce comportement est cohérent. Si le détail doit afficher les centimes, permettre une précision distincte ou documenter une composition avec un texte exact. Ne pas promettre une précision supérieure à celle des données. Tester aussi un `bigint` au-delà des entiers sûrs de JavaScript et une mise à jour pendant l’animation.

## Plan de travail commun

| Ordre | Travail                                                                                                                      | Critère de sortie                                                                                                                                                  |
| ----- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1     | Corriger les lectures ambiguës de RadialBar, HeatMap et Funnel. Ces cas ont des entrées finies et des reproductions courtes. | Une même donnée donne le même message dans le dessin, le détail et le texte accessible. Tests avec les valeurs de cette revue, y compris les formes par défaut.    |
| 2     | Définir comment chaque composant traite une absence et un dépassement. Séparer valeur d’origine, état et position graphique. | Une mesure absente ne ressemble plus à zéro ou au minimum. Un dépassement n’est pas assimilé à une égalité. Un total incertain est identifiable.                   |
| 3     | Ajouter les exemples métier et un accès tactile au détail essentiel.                                                         | Utilisable à 240, 360 et 720 px, avec nombres longs, clavier, tactile, texte agrandi, thèmes clair et sombre, réduction des animations et lecture droite à gauche. |
| 4     | Prototyper les ajouts utiles et mesurer les grandes matrices.                                                                | Comparer le temps d’hydratation, le coût d’une mise à jour et la conservation du focus avant de choisir un autre rendu.                                            |

Les étapes 1 et 2 sont prioritaires. La deuxième mérite une décision de compatibilité explicite. Plusieurs replis sont déjà documentés ou vérifiés par les [tests BulletChart](src/lib/components/BulletChart/bulletChart.ssr.test.ts), [Funnel](src/lib/components/Funnel/funnel.props.ts) et [NumberTicker](src/lib/components/NumberTicker/numberTicker.ssr.test.ts). Ajouter les nouveaux cas aux suites des composants. Éviter de modifier globalement [clampRange et toPercent](src/lib/utils/range.ts), qui servent aussi à d’autres contrôles.

### Accessibilité et cohérence visuelle

- **Préserver le clavier.** La [navigation partagée](src/lib/components/chartSteps.svelte.ts) suit les identifiants de Funnel et Waterfall. Les [tests d’infobulles](src/lib/components/chartHints.browser.test.ts) vérifient notamment les flèches et Échap. Le parcours enrichi dépend du thème et de l’activation des infobulles. Vérifier également l’accès aux chiffres lorsque celles-ci sont désactivées.
- **Rendre les valeurs consultables au toucher.** L’[infobulle Entasis](src/lib/components/Tooltip/tooltip.attachment.svelte.ts#L95-L106) ignore volontairement le tactile. Pour HeatMap en priorité, essayer un détail persistant sous la grille après sélection explicite, sans gêner le défilement. Conserver les infobulles existantes pour la souris et le clavier.
- **Donner un autre indice que la couleur.** Associer un texte aux seuils significatifs, une valeur à la case active et un libellé aux séries de même couleur. La légende actuelle de HeatMap est masquée aux technologies d’assistance. Si un seuil représente un statut métier, ce statut doit aussi accompagner la valeur. Voir les recommandations W3C sur [l’usage de la couleur](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) et [la description de graphiques complexes](https://www.w3.org/WAI/tutorials/images/complex/).
- **Préserver les conventions Entasis.** Conserver les rôles `Colors`, `size` pour la géométrie, et la [densité issue du thème](src/lib/components/Theme/theme.state.svelte.ts#L365-L367) pour les composants qui l’exposent. Localiser les nouveaux textes, y compris ceux des lecteurs d’écran. Pour les compositions à plusieurs axes, matrices enrichies ou séries polaires, montrer aussi ce que permet déjà [Chart](src/lib/components/Chart/chart.mcp.ts#L61-L79).

## Vérifications et reproduction

**Suite existante** — 90 tests réussis, répartis sur 27 exécutions de fichiers entre le serveur, Chromium et WebKit. Commande exécutée depuis la racine sous zsh.

```sh
npm run test:unit -- --run --no-file-parallelism src/lib/components/{BulletChart,HeatMap,RadialBar,Waterfall,Funnel,Gauge,NumberTicker,chartHints.browser.test.ts,chartSteps.browser.test.ts,chartSizing.browser.test.ts}
```

**Sondes exploratoires** — un scénario exécuté dans chacun des deux navigateurs et un scénario serveur. Les deux navigateurs ont donné les mêmes lectures rapportées ici. Thème clair, animations réduites, largeur de 360 px et `locale="en"`. Les sondes relevaient le texte, les attributs ARIA, les positions et les formes. Elles n’ont pas été ajoutées aux tests permanents. Les mesures de la matrice peuvent être reproduites avec cet extrait dans un test SSR du dépôt.

```ts
import { render } from 'svelte/server';
import { gzipSync } from 'node:zlib';
import { HeatMap } from 'entasis/heat-map';

for (const [rows, cols] of [
	[7, 24],
	[7, 52],
	[50, 50],
	[100, 100]
]) {
	const data = Array.from({ length: rows }, (_, i) =>
		Array.from({ length: cols }, (_, j) => (i * cols + j) % 101)
	);
	const { body } = render(HeatMap, { props: { label: 'Grid', data, locale: 'en' } });
	console.log(rows, cols, Buffer.byteLength(body), gzipSync(body).length);
}
```
