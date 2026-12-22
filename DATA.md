# Data

Where the numbers about ropes and webbings come from, and what is not here.

## In this repository

| Data | File | Source |
|---|---|---|
| Averages `avg:flat`, `avg:tub`, `avg:soft`, `avg:hard`, `avg:dy` | `model/data.json` | our medians of 4, 8, 3, 5 and 2 models, from tables and charts published by Spider, Balance Community and Slacktivity. Weight, width and strength are medians too |
| Averages by fibre: `avg:nylon`, `avg:polyester` and five others, [below](#averages-by-fibre) | `model/averages.json` | our medians of 3 to 22 models, made from the catalogue of the calculator |
| `avg:static` | `model/data.json` | our median of three PMI static ropes, tests of the [ITRS 2001 report](https://web.mit.edu/sp255/www/reference_vault/ITRS_01_FF_report.pdf) |
| `avg:dyn` | `model/data.json` | PMI 10.6 mm, slow pull, same report. For a jerk the models use `dyn` |
| `dyn`, `dynSoft` | `model/phys.js`, `model/rj/materials.js` | two coefficients each: Edelrid Cobra 10.3 and Beal Joker 9.1, U. Leuthäusser 2017 |
| `htp` | `model/rj/materials.js` | two published points of [Sterling HTP 9 mm](https://www.treestuff.com/sterling-htp-static-9mm-rope/), the rest is an estimate |
| `hmpe` | `model/rj/materials.js` | three published points of Samson AmSteel-Blue 1/4″ |
| Shock absorbers `bun:s1` to `bun:s3`, `bun:v1`, `bun:v2` | `model/data.json` | points from the Spider manual; the course beyond them is an estimate |
| `bun:t4`, `bun:t6` | `model/data.json` | points published by Slacktivity |
| `bun:b3`, `bun:bv` | `model/data.json` | an estimate, scaled from the Spider ones to the loads [published by Balance Community](https://www.balancecommunity.com/products/bc-bungees) |
| Loss of energy on unloading | `model/rj/materials.js` | estimates |
| Tracking in the air | `model/phys.js`, `model/rj/studies/track_gps.js` | medians and quartiles of 55 public GPS tracks of BASE jumps on [skyderby.io](https://skyderby.io/tracks). Only these summaries by height: no tracks, names, places or record numbers |

Names of makers and products are used only to say where a number comes from. None of them has checked or approved this model.

## Averages by fibre

For a webbing of which only the fibre is known. In rope jumping their ids begin with `web:` instead of `avg:`, and the rope is `semistatic`. The last column is the least and the greatest elongation among the models: it shows how far a single product can be from the average.

| Id | Material | Models | Makers | Median at 4 kN, % | From to, % |
|---|---|---|---|---|---|
| `avg:nylon` | Nylon, any weave | 22 | 5 | 8.9 | 5.2 to 17.1 |
| `avg:polyester` | Polyester, any | 22 | 3 | 2.8 | 1.1 to 5.5 |
| `avg:nylonPolyester` | Nylon and polyester | 3 | 2 | 2.9 | 2.7 to 3.1 |
| `avg:dyneema` | Dyneema | 4 | 2 | 1.4 | 1.1 to 3.1 |
| `avg:dyneemaPolyester` | Dyneema and polyester | 3 | 3 | 3.1 | 0.8 to 4.0 |
| `avg:vectran` | Dyneema and Vectran | 3 | 2 | 2.0 | 1.1 to 2.2 |
| `avg:semistatic` | Semi-static rope 10-13 mm | 5 | 3 | 9.4 | 7.3 to 10.6 |

Each is the median elongation at 2 kN plus the medians of the steps between 1 and 12 kN, the same rule as for the averages of the calculator. A step counts only the models whose table goes that far. Models with fewer than three published points are left out, and there is no average of fewer than three models or of a single maker. The elongations come from the tables and charts of Spider, Balance Community, Slacktivity, Equilibrium and Raed; those of the ropes from the ITRS 2001 report (PMI, Blue Water) and the data sheet of New England KM III. Weight, width and strength are medians too. The published strength of the semi-static ropes is that of the three KM III.

These seven are not in the calculator, only here.

## Not in this repository

- The catalogue of the calculator: stretch tables of 63 webbings and 10 ropes, copied from makers' pages. Whether such tables may be published again as a set is unclear. Only averages made from them are here. Give the curve of your webbing in `materials`; the tables are at [Spider](https://spider-slacklines.com/shop/en/content/72-webbing-stretch), [Balance Community](https://www.balancecommunity.com/collections/stretch) and other makers.
- The table of the measurements used in the comparison, and the test reports themselves.
- GPS tracks, photos, PDF files, recordings of load cells and phones.

## Measurements

The published highline tests the model was compared with:

- ISA, [backup fall tests](https://data.slacklineinternational.org/publications/highline/forces/highline-backup-fall-experiment-and-simulation-2024_v1_en.pdf/), 2023
- SlackLab, [Forces in Highlines](https://data.slacklineinternational.org/publications/highline/forces/forces-in-highlines-%E2%80%94-english.pdf/), 2015
- Slacktivity, [Forces in highlining](https://slacktivity.com/forces-in-highlining/), 2021
- HowNOT2: [Taft Point 292 m](https://www.youtube.com/watch?v=u_OL3j_fS88), [Rostrum 35 m](https://www.youtube.com/watch?v=6sdQNsmMC4w), [leash test 30 m](https://www.youtube.com/watch?v=gzHNB_s2Rrs)
- [Highline Mainline Failure](https://www.youtube.com/watch?v=7bMjvqUZkh0), 34 m
- slack.fr: [155 m](https://www.paperblog.fr/8424303/), 2017; [Petzl V.Access hall](https://www.paperblog.fr/7938955/chutes-et-force-engendrees-en-highline/), 2016
- Mercier, Highline, état de l'art, 2008
- Katlein and Miller, [Highlinekräfte](https://katlein.de/media/dokumente/slackline/highlinekraefte.pdf), 2010
